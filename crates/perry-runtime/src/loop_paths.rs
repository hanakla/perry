//! Counts the way of every for-of step, for a review. Each printed line of the
//! program ends a row of `result/paths/<program>-<build>-<schedule>.txt`.
use std::io::Write;
use std::sync::atomic::{AtomicU32, Ordering::Relaxed};

#[unsafe(no_mangle)]
pub static PERRY_LOOP_PATHS: [AtomicU32; 16] = [const { AtomicU32::new(0) }; 16];
static PRINTED: [AtomicU32; 16] = [const { AtomicU32::new(0) }; 16];
static COLLECTED: [AtomicU32; 16] = [const { AtomicU32::new(0) }; 16];
static LINE: AtomicU32 = AtomicU32::new(0);

/// The pair being made is one of a collection step: collect while it is made.
pub static IN_STEP: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

pub const ENTERED: usize = 0;
pub const ITERATOR_MADE: usize = 1;
pub const COLLECTION_STEP: usize = 2;
pub const ITERATOR_STEP: usize = 3;
pub const PAIR_COLLECTED: usize = 4;
pub const RUNTIME_ENTRY: usize = 5;
pub const INLINE_MAP: usize = 6;
pub const INLINE_SET: usize = 7;
pub const INLINE_ENTRY: usize = 8;
/// A collection ran after a step of that way and before the next collection.
pub const GC_AFTER_COLLECTION_STEP: usize = 9;
pub const GC_AFTER_INLINE_MAP: usize = 10;
pub const GC_AFTER_INLINE_SET: usize = 11;

pub fn count(path: usize) {
    PERRY_LOOP_PATHS[path].fetch_add(1, Relaxed);
}

pub fn collected() {
    for (path, after) in [
        (COLLECTION_STEP, GC_AFTER_COLLECTION_STEP),
        (INLINE_MAP, GC_AFTER_INLINE_MAP),
        (INLINE_SET, GC_AFTER_INLINE_SET),
    ] {
        let now = PERRY_LOOP_PATHS[path].load(Relaxed);
        if COLLECTED[path].swap(now, Relaxed) != now {
            count(after);
        }
    }
}

pub fn printed() {
    let Ok(root) = std::env::var("GITHUB_WORKSPACE") else {
        return;
    };
    let exe = std::env::current_exe().unwrap_or_default();
    let build = exe.file_name().unwrap_or_default().to_string_lossy().into_owned();
    let program = exe.parent().and_then(|p| p.file_name()).unwrap_or_default();
    let program = program.to_string_lossy().into_owned();
    let of = |name: &str| std::env::var(name).unwrap_or_default();
    let folder = format!("{root}/result/paths");
    let _ = std::fs::create_dir_all(&folder);
    let path = format!(
        "{folder}/way{program}-{build}-{}{}.txt",
        of("PERRY_GC_SCHEDULE_SEED"),
        if of("PERRY_GC_SCHEDULE_RATE").is_empty() { "" } else { "every" }
    );
    let line = LINE.fetch_add(1, Relaxed) + 1;
    let row: Vec<String> = PERRY_LOOP_PATHS
        .iter()
        .zip(&PRINTED)
        .map(|(now, printed)| {
            let now = now.load(Relaxed);
            now.wrapping_sub(printed.swap(now, Relaxed)).to_string()
        })
        .collect();
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).append(true).open(path) {
        let _ = writeln!(file, "{line} {}", row.join(" "));
    }
}
