//! Measurement only: builds the WASI runtime of this commit and of its parent.
use std::process::Command;

#[test]
fn the_wasm_runtime_builds() {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
    let script = r#"
set -euo pipefail
unset CARGO_TARGET_X86_64_UNKNOWN_LINUX_GNU_RUSTFLAGS PERRY_RUNTIME_DIR
rustup target add wasm32-wasip2 wasm32-wasip1
eval "$(./scripts/wasi_toolchain.sh "$PWD/target/wasi")"
export WASI_SDK_PATH WASMTIME CC_wasm32_wasip2 AR_wasm32_wasip2 CFLAGS_wasm32_wasip2 CC_wasm32_wasip1 AR_wasm32_wasip1 CFLAGS_wasm32_wasip1 CC_SHELL_ESCAPED_FLAGS
python3 scripts/wasi_build_runtime.py wasm32-wasip2 2>&1 | tail -15
python3 scripts/wasi_build_runtime.py wasm32-wasip1 2>&1 | tail -15
echo "BUILT the receiver-kind version"
git worktree add -f --detach target/below 033cf3b3a7ac3ca5eee4d80191ffe707d2dd0ea3
cd target/below
CARGO_TARGET_DIR="$PWD/../wasi-below" python3 scripts/wasi_build_runtime.py wasm32-wasip2 2>&1 | tail -15
echo "BUILT the version below"
"#;
    let out = Command::new("bash")
        .args(["-c", script])
        .current_dir(root)
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout).into_owned();
    println!("{text}\n{}", String::from_utf8_lossy(&out.stderr));
    assert!(out.status.success() && text.contains("BUILT the version below"));
}
