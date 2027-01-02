//! Finds the edge around a list of triangles. Filling the edge in one go leaves none of the thin
//! white lines that show between triangles that are filled one by one.

use std::collections::HashMap;

pub type Point = [f64; 2];

/// The loops around the triangles, or nothing when they don't fit together.
pub fn outline(triangles: &[Point]) -> Option<Vec<Vec<Point>>> {
    let mut ids: HashMap<[u64; 2], u32> = HashMap::new();
    let mut points: Vec<Point> = Vec::new();
    let mut id_of = |point: Point| {
        // Adding 0 makes -0 and 0 the same.
        let key = [(point[0] + 0.0).to_bits(), (point[1] + 0.0).to_bits()];
        *ids.entry(key).or_insert_with(|| {
            points.push(point);
            points.len() as u32 - 1
        })
    };
    // Edges that two triangles share run both ways, and cancel out.
    let mut edges: HashMap<(u32, u32), i32> = HashMap::new();
    for corner in triangles.chunks_exact(3) {
        let area = cross(corner[0], corner[1], corner[2]);
        if area == 0.0 { continue; }
        let mut ring = [id_of(corner[0]), id_of(corner[1]), id_of(corner[2])];
        if area < 0.0 { ring.swap(1, 2); }
        for side in 0..3 {
            let (from, to) = (ring[side], ring[(side + 1) % 3]);
            match edges.get_mut(&(to, from)) {
                Some(count) if *count > 0 => *count -= 1,
                _ => *edges.entry((from, to)).or_insert(0) += 1,
            }
        }
    }
    let mut next: HashMap<u32, Vec<u32>> = HashMap::new();
    let mut starts: Vec<u32> = Vec::new();
    let mut left: Vec<_> = edges.into_iter().filter(|(_, count)| *count > 0).collect();
    left.sort_unstable();
    for ((from, to), count) in left {
        for _ in 0..count {
            next.entry(from).or_default().push(to);
            starts.push(from);
        }
    }
    let mut loops = Vec::new();
    for start in starts {
        let Some(mut at) = next.get_mut(&start).and_then(Vec::pop) else { continue };
        let mut ring = vec![points[start as usize]];
        while at != start {
            ring.push(points[at as usize]);
            at = next.get_mut(&at).and_then(Vec::pop)?;
        }
        loops.push(ring);
    }
    Some(loops)
}

fn cross(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_two_triangles_to_a_square() {
        let square = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 0.0], [0.0, 1.0], [1.0, 1.0]];
        let loops = outline(&square).unwrap();
        assert_eq!(loops.len(), 1);
        assert_eq!(loops[0].len(), 4);
    }

    #[test]
    fn keeps_shapes_that_touch_in_a_corner() {
        let touching = [[0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [0.0, 0.0], [-1.0, 0.0], [0.0, -1.0]];
        let loops = outline(&touching).unwrap();
        assert_eq!(loops.iter().map(Vec::len).sum::<usize>(), 6);
    }
}
