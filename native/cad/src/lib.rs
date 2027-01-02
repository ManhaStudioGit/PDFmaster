//! Reads DWG and DXF drawings in the browser and turns them into plain shapes: lines, curves and
//! filled areas, seen from above. `app/lib/cad/reader.ts` holds the other side of these functions.
//!
//! acadrust (MPL-2.0) does the reading. This crate only flattens what it finds.

mod outline;
mod shapes;

use std::cell::RefCell;
use std::io::Cursor;

use acadrust::io::dwg::DwgReadOptions;
use acadrust::io::dxf::DxfReaderConfiguration;
use acadrust::objects::ObjectType;
use acadrust::render::{
    compile, CompileOptions, DisplaySpace, SolidStyle, StandardVisualStyle, VisualStyleRequest, VERTEX_BUDGET_EXCEEDED,
};
use acadrust::{CadDocument, DwgReader, DxfReader};
use shapes::{text, Shapes};

/// Enough for very large plans, and still within the memory of a phone.
const MOST_VERTICES: usize = 6_000_000;
const MOST_HATCH_LINES: usize = 20_000;

pub fn read(bytes: Vec<u8>) -> Result<CadDocument, String> {
    let dwg = bytes.starts_with(b"AC1") || bytes.starts_with(b"AC2");
    let outcome = if dwg {
        let options = DwgReadOptions::failsafe().without_roundtrip_data().with_max_decompressed_bytes(1 << 30);
        DwgReader::from_stream_with_options(Cursor::new(bytes), options).read_with_stats()
    } else {
        let settings = DxfReaderConfiguration { failsafe: true, ..Default::default() };
        DxfReader::from_reader(Cursor::new(bytes)).and_then(|reader| reader.with_configuration(settings).read_with_stats())
    };
    outcome.map(|outcome| outcome.document).map_err(|error| error.to_string())
}

/// The model and the sheets of a drawing, in the order of their tabs, as JSON.
pub fn describe(doc: &CadDocument) -> String {
    let mut sheets: Vec<_> = doc.objects.values().filter_map(|object| match object {
        ObjectType::Layout(layout) if !layout.name.eq_ignore_ascii_case("model") => Some(layout),
        _ => None,
    }).collect();
    sheets.sort_by(|a, b| a.tab_order.cmp(&b.tab_order).then_with(|| a.name.cmp(&b.name)));
    let sheets: Vec<String> = sheets.iter().map(|layout| {
        format!(r#"{{"name":{},"inches":{}}}"#, text(&layout.name), layout.plot_paper_units == 0)
    }).collect();
    format!(
        r#"{{"version":{},"units":{},"sheets":[{}]}}"#,
        text(&format!("{:?}", doc.version)), doc.header.insertion_units, sheets.join(",")
    )
}

/// The shapes of the model (an empty name) or of one sheet.
pub fn draw(doc: &CadDocument, sheet: &str, font: &[u8]) -> Shapes {
    let mut options = CompileOptions {
        space: if sheet.is_empty() { DisplaySpace::Model } else { DisplaySpace::Layout(sheet.to_string()) },
        visual_style: VisualStyleRequest::Standard(StandardVisualStyle::Wireframe2D),
        solid_style: SolidStyle::Wireframe,
        skip_non_plot_layers: true,
        max_vertices: Some(MOST_VERTICES),
        max_hatch_pattern_lines: Some(MOST_HATCH_LINES),
        linetypes: Some(true),
        curve_samples: false,
        ..Default::default()
    };
    let mut scene = compile(doc, &options);
    // Fonts of Windows can't be read from a web page. Text in them is drawn with our own font,
    // text in the line fonts of AutoCAD with the line font that acadrust has.
    let missing = std::mem::take(&mut scene.missing_fonts);
    let windows: Vec<&String> = missing.iter().filter(|name| !is_line_font(name)).collect();
    if !font.is_empty() && !windows.is_empty() {
        options.font_files = windows.iter().map(|name| {
            let file = if is_outline_font(name) { name.to_string() } else { format!("{name}.ttf") };
            (file, font.to_vec())
        }).collect();
        scene = compile(doc, &options);
    }
    let full = scene.skipped.iter().any(|entry| entry.reason == VERTEX_BUDGET_EXCEEDED);
    Shapes::new(doc, &scene, font, missing, full)
}

fn ends_with(name: &str, endings: &[&str]) -> bool {
    let name = name.to_ascii_lowercase();
    endings.iter().any(|ending| name.ends_with(ending))
}
fn is_outline_font(name: &str) -> bool { ends_with(name, &[".ttf", ".ttc", ".otf"]) }
/// AutoCAD leaves the ending out for its own line fonts, such as "txt" and "romans".
fn is_line_font(name: &str) -> bool {
    const LINE_FONTS: [&str; 10] = ["txt", "simplex", "romans", "romand", "romanc", "romant", "isocp", "isocpeur", "monotxt", "gothice"];
    ends_with(name, &[".shx", ".shp"]) || LINE_FONTS.contains(&name.to_ascii_lowercase().as_str())
}

// The functions the page calls. Results wait in one place until the next call.

#[derive(Default)]
struct Open {
    doc: Option<CadDocument>,
    font: Vec<u8>,
    result: Vec<u8>,
}

thread_local! {
    static OPEN: RefCell<Open> = RefCell::new(Open::default());
}

/// Room for `size` bytes, which the next call takes over.
#[no_mangle]
pub extern "C" fn room(size: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; size].into_boxed_slice()) as *mut u8
}

/// Safety: the page only passes what `room` gave it, once, with the same size.
fn taken(start: *mut u8, size: usize) -> Vec<u8> {
    unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(start, size)) }.into_vec()
}

#[no_mangle]
pub extern "C" fn use_font(start: *mut u8, size: usize) {
    let font = taken(start, size);
    OPEN.with_borrow_mut(|open| open.font = font);
}

/// Opens a drawing. 1 when it worked: the result describes it. 0 when not: the result says why.
#[no_mangle]
pub extern "C" fn open_drawing(start: *mut u8, size: usize) -> u32 {
    let bytes = taken(start, size);
    OPEN.with_borrow_mut(|open| {
        open.doc = None;
        match read(bytes) {
            Ok(doc) => {
                open.result = describe(&doc).into_bytes();
                open.doc = Some(doc);
                1
            }
            Err(problem) => {
                open.result = problem.into_bytes();
                0
            }
        }
    })
}

#[no_mangle]
pub extern "C" fn draw_sheet(start: *mut u8, size: usize) -> u32 {
    let name = String::from_utf8_lossy(&taken(start, size)).into_owned();
    OPEN.with_borrow_mut(|open| {
        let Some(doc) = &open.doc else { return 0 };
        open.result = draw(doc, &name, &open.font).to_bytes();
        1
    })
}

#[no_mangle]
pub extern "C" fn result_start() -> *const u8 { OPEN.with_borrow(|open| open.result.as_ptr()) }
#[no_mangle]
pub extern "C" fn result_size() -> usize { OPEN.with_borrow(|open| open.result.len()) }
