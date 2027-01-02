//! Stands in for the crate of the same name, which would pull the whole of wasm-bindgen into the
//! page. acadrust only asks for the time while it writes DWG files, and this tool never writes them.
#[cfg(not(target_arch = "wasm32"))]
pub use std::time::*;

#[cfg(target_arch = "wasm32")]
mod still {
    pub use std::time::Duration;

    pub const UNIX_EPOCH: SystemTime = SystemTime;

    #[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
    pub struct Instant;
    impl Instant {
        pub fn now() -> Self { Instant }
        pub fn elapsed(&self) -> Duration { Duration::ZERO }
    }

    #[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
    pub struct SystemTime;
    impl SystemTime {
        pub fn now() -> Self { SystemTime }
        pub fn duration_since(&self, _: SystemTime) -> Result<Duration, std::convert::Infallible> { Ok(Duration::ZERO) }
    }
}
#[cfg(target_arch = "wasm32")]
pub use still::*;
