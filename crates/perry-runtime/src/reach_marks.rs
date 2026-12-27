//! Measurement only: how often the steps of the by-name dispatcher run. A line
//! goes to `result/reach.txt` of the checkout that runs on GitHub Actions.
use std::io::Write;
use std::sync::atomic::{AtomicU64, Ordering};

static ENTRIES: AtomicU64 = AtomicU64::new(0);
static HITS: AtomicU64 = AtomicU64::new(0);

fn line(text: &str) {
    let Ok(root) = std::env::var("GITHUB_WORKSPACE") else {
        return;
    };
    let exe = std::env::current_exe().unwrap_or_default();
    let thread = std::thread::current();
    let line = format!(
        "{text}\tpid={}\tthread={}\texe={}\n",
        std::process::id(),
        thread.name().unwrap_or("-"),
        exe.display()
    );
    if let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(format!("{root}/result/reach.txt"))
    {
        let _ = file.write_all(line.as_bytes());
    }
}

extern "C" fn at_exit() {
    line(&format!("ENTRY\t{}", ENTRIES.load(Ordering::Relaxed)));
}

/// Every call that reaches the dispatcher past its name check: the mark that
/// must not stay at zero. Written at powers of two and at the exit, so a
/// program that is killed keeps a lower bound.
#[inline(never)]
pub(crate) fn entry() {
    let count = ENTRIES.fetch_add(1, Ordering::Relaxed) + 1;
    if count == 1 {
        unsafe { libc::atexit(at_exit) };
    }
    if count.is_power_of_two() {
        line(&format!("ENTRY\t{count}"));
    }
}

/// A run of removed step `step` with receiver `value`.
#[inline(never)]
pub(crate) fn hit(step: &str, value: f64, name: &[u8]) {
    if HITS.fetch_add(1, Ordering::Relaxed) < 200 {
        line(&format!(
            "HIT\t{step}\tvalue={:#018x}\tname={}",
            value.to_bits(),
            String::from_utf8_lossy(name).escape_debug()
        ));
    }
}

static BARE: AtomicU64 = AtomicU64::new(0);

/// A receiver that comes to the entry without a tag: `vouched` is false when
/// the entry takes the word for a number.
#[inline(never)]
pub(crate) fn bare(addr: usize, vouched: bool) {
    if BARE.fetch_add(1, Ordering::Relaxed) >= 200 {
        return;
    }
    let kind = unsafe { crate::value::addr_class::try_read_tracked_gc_header(addr) }
        .map(|header| unsafe { header.as_ref() }.obj_type);
    line(&format!(
        "BARE\tvouched={vouched}\ttype={kind:?}\tvalue={addr:#x}"
    ));
}
