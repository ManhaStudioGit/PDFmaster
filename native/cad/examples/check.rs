//! Reads drawings and writes each view as SVG, to check the result without a browser.
//! cargo run --release --example check -- <font.ttf> <folder> <drawings...>
use std::io::Write;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let font = std::fs::read(&args[0]).unwrap_or_default();
    for path in &args[2..] {
        let started = std::time::Instant::now();
        let bytes = std::fs::read(path).unwrap();
        let doc = match std::panic::catch_unwind(|| manhatools_cad::read(bytes)) {
            Ok(Ok(doc)) => doc,
            Ok(Err(problem)) => { println!("FAIL {path}: {problem}"); continue; }
            Err(_) => { println!("PANIC {path}"); continue; }
        };
        println!("{path} {} ms, {}", started.elapsed().as_millis(), manhatools_cad::describe(&doc));
        let mut sheets = vec![String::new()];
        sheets.extend(doc.objects.values().filter_map(|object| match object {
            acadrust::objects::ObjectType::Layout(layout) if layout.name != "Model" => Some(layout.name.clone()),
            _ => None,
        }));
        for sheet in sheets {
            let drawn = std::time::Instant::now();
            let bytes = manhatools_cad::draw(&doc, &sheet, &font).to_bytes();
            let size = u32::from_le_bytes(bytes[..4].try_into().unwrap()) as usize;
            let words = String::from_utf8_lossy(&bytes[4..4 + size]).into_owned();
            println!("  [{sheet}] {} bytes, {} ms, {}", bytes.len(), drawn.elapsed().as_millis(), words.chars().take(400).collect::<String>());
            if args[1] == "-" { continue; }
            let stem = std::path::Path::new(path).file_name().unwrap().to_string_lossy().into_owned();
            let mut out = std::fs::File::create(format!("{}/{stem}-{}.bin", args[1], if sheet.is_empty() { "Model" } else { &sheet }.replace(['/', ' '], "_"))).unwrap();
            out.write_all(&bytes).unwrap();
        }
    }
}
