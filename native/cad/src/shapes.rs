//! Turns the display list of acadrust into flat shapes, and packs them for the page.

use std::collections::{BTreeMap, HashMap};

use acadrust::render::{curve_bounds, Curve, DrawPath, Fill, GlyphRun, Scene, Stroke, Style};
use acadrust::types::Vector3;
use acadrust::{CadDocument, EntityType};

use crate::outline::{outline, Point};

/// How a path is painted. `reader.ts` has the same numbers.
const STROKE: u32 = 0;
const FILL: u32 = 1;
/// Filled with the color of the paper, to hide what is below.
const COVER: u32 = 2;
/// Filled, with a hairline around it so that no gaps show between neighbors.
const MESH: u32 = 3;
const DOT: u32 = 4;
/// The inside of a hatch. It stays gray when everything else turns black.
const AREA: u32 = 5;

const MOVE: u8 = 0;
const LINE: u8 = 1;
const CURVE: u8 = 2;
const CLOSE: u8 = 3;

#[derive(Clone, Copy, PartialEq)]
struct Look { rgb: [u8; 3], contrast: bool, opacity: f32, millimeters: f32 }

pub struct Shapes {
    origin: Point,
    low: Point,
    high: Point,
    looks: Vec<Look>,
    /// Paint, look and number of steps of each path.
    paths: Vec<u32>,
    steps: Vec<u8>,
    coords: Vec<f32>,
    fonts: Vec<String>,
    left_out: BTreeMap<String, u32>,
    full: bool,
}

fn flat(point: Vector3) -> Point { [point.x, point.y] }

enum Item<'a> { Stroke(&'a Stroke), Fill(&'a Fill), Words(&'a GlyphRun) }

impl Shapes {
    pub fn new(doc: &CadDocument, scene: &Scene, font: &[u8], fonts: Vec<String>, full: bool) -> Self {
        let mut low = [f64::INFINITY; 2];
        let mut high = [f64::NEG_INFINITY; 2];
        let mut reach = |point: Vector3| {
            if !(point.x.is_finite() && point.y.is_finite()) { return; }
            for (side, value) in flat(point).into_iter().enumerate() {
                low[side] = low[side].min(value);
                high[side] = high[side].max(value);
            }
        };
        for stroke in scene.strokes.iter().filter(|stroke| stroke.path != DrawPath::Infinite) {
            stroke.points.iter().copied().for_each(&mut reach);
            for curve in &stroke.curves {
                let (a, b) = curve_bounds(curve);
                reach(a);
                reach(b);
            }
        }
        scene.fills.iter().filter(|fill| !fill.background).flat_map(|fill| &fill.triangles).copied().for_each(&mut reach);
        for run in &scene.glyphs {
            reach(run.anchor);
        }
        let origin = if low[0] <= high[0] { [(low[0] + high[0]) / 2.0, (low[1] + high[1]) / 2.0] } else { [0.0; 2] };

        let mut left_out = BTreeMap::new();
        for entry in &scene.skipped {
            // Layers that are off are left out by AutoCAD too, so nobody misses them.
            if entry.reason.contains("image") || entry.reason.contains("xref") || entry.reason.contains("picture") || entry.kind.contains("Image") || entry.kind.contains("Underlay") || entry.kind.contains("Ole") {
                let hidden = ["layer", "invisible", "frozen", "off"].iter().any(|word| entry.reason.contains(word));
                if !hidden { *left_out.entry(entry.kind.clone()).or_insert(0) += 1; }
            }
        }
        let mut shapes = Shapes {
            origin, low, high, looks: Vec::new(), paths: Vec::new(), steps: Vec::new(), coords: Vec::new(), fonts, left_out, full,
        };
        let face = ttf_parser::Face::parse(font, 0).ok();

        let mut items: Vec<(u32, u8, Item)> = Vec::with_capacity(scene.strokes.len() + scene.fills.len());
        items.extend(scene.fills.iter().map(|fill| (fill.order, 0, Item::Fill(fill))));
        items.extend(scene.strokes.iter().map(|stroke| (stroke.order, 1, Item::Stroke(stroke))));
        items.extend(scene.glyphs.iter().map(|run| (run.order, 2, Item::Words(run))));
        items.sort_by_key(|(order, kind, _)| (*order, *kind));
        for (_, _, item) in items {
            match item {
                Item::Stroke(stroke) => shapes.stroke(stroke),
                Item::Fill(fill) => {
                    let hatch = matches!(doc.get_entity(fill.source.handle), Some(EntityType::Hatch(_)));
                    shapes.fill(fill, hatch);
                }
                Item::Words(run) => if let Some(face) = &face { shapes.words(run, face) },
            }
        }
        // Words are wider than their starting points, so their real size is known only now.
        if !scene.glyphs.is_empty() { shapes.measure_words(); }
        shapes
    }

    fn look(&mut self, look: Look) -> u32 {
        // The last ones are the most likely.
        let found = self.looks.iter().rposition(|known| *known == look);
        found.unwrap_or_else(|| {
            self.looks.push(look);
            self.looks.len() - 1
        }) as u32
    }
    fn look_of(&mut self, style: &Style) -> u32 {
        self.look(Look {
            rgb: style.rgb, contrast: style.aci7, opacity: style.opacity,
            millimeters: if style.cosmetic { 0.0 } else { style.lineweight_mm as f32 },
        })
    }

    /// Starts a path. Lines that look the same go on in the path before.
    fn path(&mut self, paint: u32, look: u32) {
        let last = self.paths.len().wrapping_sub(3);
        let same = self.paths.get(last..).is_some_and(|path| path.len() == 3 && path[0] == paint && path[1] == look && path[2] < 20_000);
        // See-through lines would look different where they cross.
        if !(same && matches!(paint, STROKE | DOT) && self.looks[look as usize].opacity >= 1.0) {
            self.paths.extend([paint, look, 0]);
        }
    }
    fn step(&mut self, step: u8, points: &[Point]) {
        self.steps.push(step);
        *self.paths.last_mut().unwrap() += 1;
        for point in points {
            self.coords.extend([(point[0] - self.origin[0]) as f32, (point[1] - self.origin[1]) as f32]);
        }
    }
    fn ring(&mut self, points: &[Point]) {
        for (index, point) in points.iter().enumerate() {
            self.step(if index == 0 { MOVE } else { LINE }, &[*point]);
        }
        self.step(CLOSE, &[]);
    }

    fn stroke(&mut self, stroke: &Stroke) {
        if stroke.points.iter().any(|point| !(point.x.is_finite() && point.y.is_finite())) { return; }
        let look = self.look_of(&stroke.style);
        let Some(first) = stroke.points.first() else { return };
        if stroke.dot || (stroke.points.len() == 1 && stroke.curves.is_empty()) {
            self.path(DOT, look);
            return self.step(MOVE, &[flat(*first)]);
        }
        self.path(STROKE, look);
        if stroke.curves.is_empty() {
            for (index, point) in stroke.points.iter().enumerate() {
                self.step(if index == 0 { MOVE } else { LINE }, &[flat(*point)]);
            }
            if stroke.closed { self.step(CLOSE, &[]); }
            return;
        }
        let mut at: Option<Point> = None;
        for curve in &stroke.curves {
            let start = flat(match curve {
                Curve::Line { start, .. } => *start,
                Curve::Elliptic { center, u, v, start, .. } => *center + *u * start.cos() + *v * start.sin(),
                Curve::Cubic { p0, .. } => *p0,
            });
            if !at.is_some_and(|at| close(at, start)) { self.step(MOVE, &[start]); }
            at = Some(self.curve(curve));
        }
        if stroke.closed { self.step(CLOSE, &[]); }
    }

    /// Draws a curve from its start, and says where it ends.
    fn curve(&mut self, curve: &Curve) -> Point {
        match curve {
            Curve::Line { end, .. } => {
                self.step(LINE, &[flat(*end)]);
                flat(*end)
            }
            Curve::Elliptic { center, u, v, start, sweep } => {
                // One cubic for each quarter at most stays within 0.03 % of the curve.
                let parts = (sweep.abs() / std::f64::consts::FRAC_PI_2).ceil().max(1.0);
                let angle = sweep / parts;
                let handle = 4.0 / 3.0 * (angle / 4.0).tan();
                let place = |t: f64| *center + *u * t.cos() + *v * t.sin();
                let slope = |t: f64| *v * t.cos() - *u * t.sin();
                let mut from = *start;
                for _ in 0..parts as usize {
                    let to = from + angle;
                    self.step(CURVE, &[flat(place(from) + slope(from) * handle), flat(place(to) - slope(to) * handle), flat(place(to))]);
                    from = to;
                }
                flat(place(from))
            }
            Curve::Cubic { p0, p1, p2, p3, weights } => {
                if weights.iter().all(|weight| (weight - weights[0]).abs() < 1e-9) {
                    self.step(CURVE, &[flat(*p1), flat(*p2), flat(*p3)]);
                } else {
                    const PIECES: u32 = 24;
                    for piece in 1..=PIECES {
                        let t = f64::from(piece) / f64::from(PIECES);
                        let s = 1.0 - t;
                        let share = [s * s * s * weights[0], 3.0 * s * s * t * weights[1], 3.0 * s * t * t * weights[2], t * t * t * weights[3]];
                        let sum: f64 = share.iter().sum();
                        self.step(LINE, &[flat((*p0 * share[0] + *p1 * share[1] + *p2 * share[2] + *p3 * share[3]) * (1.0 / sum))]);
                    }
                }
                flat(*p3)
            }
        }
    }

    fn fill(&mut self, fill: &Fill, hatch: bool) {
        if fill.triangles.iter().any(|point| !(point.x.is_finite() && point.y.is_finite())) { return; }
        let points: Vec<Point> = fill.triangles.iter().copied().map(flat).collect();
        let plain = self.look_of(&fill.style);
        if fill.vertex_rgb.len() == points.len() && !fill.background {
            return self.gradient(&points, fill);
        }
        let paint = if fill.background { COVER } else if hatch { AREA } else { FILL };
        match outline(&points) {
            Some(loops) => {
                if loops.is_empty() { return; }
                self.path(paint, plain);
                for ring in &loops { self.ring(ring); }
            }
            None => {
                self.path(if fill.background { COVER } else { MESH }, plain);
                for triangle in points.chunks_exact(3) { self.ring(triangle); }
            }
        }
    }

    /// Triangles in close shades are painted together.
    fn gradient(&mut self, points: &[Point], fill: &Fill) {
        let mut shades: HashMap<[u8; 3], Vec<&[Point]>> = HashMap::new();
        for (triangle, colors) in points.chunks_exact(3).zip(fill.vertex_rgb.chunks_exact(3)) {
            let mean = |channel: usize| {
                let sum: u32 = colors.iter().map(|color| u32::from(color[channel])).sum();
                (sum / 3) as u8 & 0xFC
            };
            shades.entry([mean(0), mean(1), mean(2)]).or_default().push(triangle);
        }
        let mut shades: Vec<_> = shades.into_iter().collect();
        shades.sort_unstable_by_key(|(rgb, _)| *rgb);
        for (rgb, triangles) in shades {
            let look = self.look(Look { rgb, contrast: false, opacity: fill.style.opacity, millimeters: 0.0 });
            self.path(MESH, look);
            for triangle in triangles { self.ring(triangle); }
        }
    }

    fn words(&mut self, run: &GlyphRun, face: &ttf_parser::Face) {
        let look = self.look(Look { rgb: run.rgb, contrast: run.aci7, opacity: run.opacity, millimeters: 0.0 });
        let em = run.height / f64::from(face.units_per_em());
        let wide = em * run.width_factor.abs();
        let glyphs: Vec<_> = run.text.chars().map(|letter| face.glyph_index(letter).unwrap_or_default()).collect();
        let advance = |glyph| f64::from(face.glyph_hor_advance(glyph).unwrap_or(0)) * wide;
        let width: f64 = glyphs.iter().map(|glyph| advance(*glyph)).sum();
        // The same places as in the renderer of acadrust.
        let mut pen = match run.horizontal { 1 | 4 => -width / 2.0, 2 => -width, _ => 0.0 };
        let base = match run.vertical { 2 | 4 => -run.height / 2.0, 3 => -run.height, _ => 0.0 };
        let (axis_x, axis_y) = if run.axis_x.length_squared() > 1e-12 && run.axis_y.length_squared() > 1e-12 {
            (run.axis_x, run.axis_y)
        } else {
            let (sin, cos) = run.rotation.sin_cos();
            (Vector3::new(cos, sin, 0.0), Vector3::new(-sin, cos, 0.0))
        };
        self.path(FILL, look);
        for glyph in glyphs {
            let place = |x: f32, y: f32| {
                let mut x = f64::from(x) * wide + pen;
                let mut y = f64::from(y) * em + base;
                if run.backward { x = -x; }
                if run.upside_down { y = -y; }
                x += y * run.oblique.tan();
                flat(run.anchor + axis_x * x + axis_y * y)
            };
            face.outline_glyph(glyph, &mut Letter { shapes: self, place: &place, at: (0.0, 0.0) });
            pen += advance(glyph);
        }
    }

    fn measure_words(&mut self) {
        for point in self.coords.chunks_exact(2) {
            for side in 0..2 {
                let value = f64::from(point[side]) + self.origin[side];
                // Endless lines are far longer than anything else.
                let reach = (self.high[side] - self.low[side]).max(1e-9);
                if value < self.low[side] && self.low[side] - value < reach { self.low[side] = value; }
                if value > self.high[side] && value - self.high[side] < reach { self.high[side] = value; }
            }
        }
    }

    /// The length of the description, the description, then the numbers, each on a multiple of four.
    pub fn to_bytes(&self) -> Vec<u8> {
        let looks: Vec<String> = self.looks.iter().map(|look| {
            format!("[{},{},{},{},{},{}]", look.rgb[0], look.rgb[1], look.rgb[2], u8::from(look.contrast), look.opacity, look.millimeters)
        }).collect();
        let empty = self.low[0] > self.high[0];
        let side = |point: Point, at: usize| if empty { 0.0 } else { point[at] - self.origin[at] };
        let fonts: Vec<String> = self.fonts.iter().map(|name| text(name)).collect();
        let left_out: Vec<String> = self.left_out.iter().map(|(kind, count)| format!("{}:{count}", text(kind))).collect();
        let mut words = format!(
            r#"{{"empty":{empty},"full":{},"bounds":[{},{},{},{}],"looks":[{}],"fonts":[{}],"leftOut":{{{}}},"sizes":[{},{},{}]}}"#,
            self.full, side(self.low, 0), side(self.low, 1), side(self.high, 0), side(self.high, 1),
            looks.join(","), fonts.join(","), left_out.join(","), self.paths.len(), self.coords.len(), self.steps.len(),
        ).into_bytes();
        while words.len() % 4 != 0 { words.push(b' '); }
        let mut bytes = Vec::with_capacity(4 + words.len() + 4 * (self.paths.len() + self.coords.len()) + self.steps.len());
        bytes.extend((words.len() as u32).to_le_bytes());
        bytes.extend(words);
        self.paths.iter().for_each(|number| bytes.extend(number.to_le_bytes()));
        self.coords.iter().for_each(|number| bytes.extend(number.to_le_bytes()));
        bytes.extend(&self.steps);
        bytes
    }
}

fn close(a: Point, b: Point) -> bool {
    let size = a[0].abs().max(a[1].abs()).max(1.0);
    (a[0] - b[0]).abs() < size * 1e-9 && (a[1] - b[1]).abs() < size * 1e-9
}

struct Letter<'a, F: Fn(f32, f32) -> Point> { shapes: &'a mut Shapes, place: &'a F, at: (f32, f32) }
impl<F: Fn(f32, f32) -> Point> ttf_parser::OutlineBuilder for Letter<'_, F> {
    fn move_to(&mut self, x: f32, y: f32) {
        self.at = (x, y);
        self.shapes.step(MOVE, &[(self.place)(x, y)]);
    }
    fn line_to(&mut self, x: f32, y: f32) {
        self.at = (x, y);
        self.shapes.step(LINE, &[(self.place)(x, y)]);
    }
    fn quad_to(&mut self, x1: f32, y1: f32, x: f32, y: f32) {
        let (from_x, from_y) = self.at;
        let near = |from: f32, to: f32| from + (to - from) * 2.0 / 3.0;
        self.curve_to(near(from_x, x1), near(from_y, y1), near(x, x1), near(y, y1), x, y);
    }
    fn curve_to(&mut self, x1: f32, y1: f32, x2: f32, y2: f32, x: f32, y: f32) {
        self.at = (x, y);
        self.shapes.step(CURVE, &[(self.place)(x1, y1), (self.place)(x2, y2), (self.place)(x, y)]);
    }
    fn close(&mut self) { self.shapes.step(CLOSE, &[]); }
}

/// A JSON string.
pub fn text(value: &str) -> String {
    let mut out = String::from("\"");
    for letter in value.chars() {
        match letter {
            '"' | '\\' => out.extend(['\\', letter]),
            _ if (letter as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", letter as u32)),
            _ => out.push(letter),
        }
    }
    out.push('"');
    out
}
