//! Prints the result of each `npm/better-sqlite3` parity case.
use std::path::Path;
use std::process::Command;

#[test]
fn the_better_sqlite3_cases() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..").canonicalize().unwrap();
    let built = root.join("target/perry-dev");
    let script = "set -x
npm ci --ignore-scripts --no-audit --no-fund 2>&1 | tail -3
npm rebuild better-sqlite3 2>&1 | tail -3
cargo build --profile perry-dev -p perry -p perry-runtime-static -p perry-stdlib-static -p perry-ext-better-sqlite3 2>&1 | tail -3
scripts/gc_call_effects/sidecars.sh target/perry-dev 2>&1 | tail -3
python3 scripts/parity.py run npm/better-sqlite3 --mode fast 2>&1";
    let output = Command::new("bash")
        .args(["-c", script])
        .current_dir(&root)
        .env("PERRY_BIN", built.join("perry"))
        .env("PERRY_RUNTIME_DIR", &built)
        .output()
        .unwrap();
    panic!("{}{}", String::from_utf8_lossy(&output.stderr), String::from_utf8_lossy(&output.stdout));
}
