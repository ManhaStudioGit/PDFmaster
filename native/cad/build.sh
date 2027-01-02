#!/bin/sh
# Builds the drawing reader and puts it where the website loads it from. Needs Rust with the
# wasm32-unknown-unknown target. Vercel doesn't run this, so commit app/lib/cad/reader.wasm.
set -e
cd "$(dirname "$0")"

# acadrust from crates.io with three changes, acadrust.patch: triangles of 3D solids that are never
# drawn are not computed (they took minutes), cropped blocks (XCLIP) are cropped in the right place,
# and fills follow the curves of their border.
if [ ! -d acadrust ]; then
  mkdir -p target
  curl -fsSL -o target/acadrust.crate https://static.crates.io/crates/acadrust/acadrust-0.7.0.crate
  echo "1026488fb50e8c08052784dcfd193729d1321b894bd36ce5e90d7492d0ae2a9e  target/acadrust.crate" | sha256sum -c -
  mkdir acadrust
  tar xzf target/acadrust.crate -C acadrust --strip-components=1
  for file in tess compile curves; do
    tr -d '\r' < acadrust/src/render/$file.rs > target/$file.rs
    mv target/$file.rs acadrust/src/render/$file.rs
  done
  patch -p1 -d acadrust < acadrust.patch
fi

cargo build --release --lib --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/manhatools_cad.wasm ../../app/lib/cad/reader.wasm
