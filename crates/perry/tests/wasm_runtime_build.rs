//! Measurement only: runs the WASI build check on this version and on the one below it.
use std::process::Command;

#[test]
fn the_wasm_runtime_builds() {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
    let script = r#"
set -euo pipefail
ROOT="$PWD"
unset CARGO_TARGET_X86_64_UNKNOWN_LINUX_GNU_RUSTFLAGS PERRY_RUNTIME_DIR
rustup target add wasm32-wasip2 wasm32-wasip1
eval "$(./scripts/wasi_toolchain.sh "$PWD/target/wasi")"
export WASI_SDK_PATH WASMTIME CC_wasm32_wasip2 AR_wasm32_wasip2 CFLAGS_wasm32_wasip2 CC_wasm32_wasip1 AR_wasm32_wasip1 CFLAGS_wasm32_wasip1 CC_SHELL_ESCAPED_FLAGS
git worktree add -f --detach target/below 033cf3b3a7ac3ca5eee4d80191ffe707d2dd0ea3
for dir in . target/below; do
  for target in wasm32-wasip2 wasm32-wasip1; do
    (cd "$dir" && CARGO_TARGET_DIR="$ROOT/target/wasi-check" ./scripts/wasi_check.sh "$target")
    echo "CHECKED $(git -C "$dir" rev-parse HEAD) $target"
  done
done
"#;
    let out = Command::new("bash")
        .args(["-c", script])
        .current_dir(root)
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout).into_owned();
    println!("{text}\n{}", String::from_utf8_lossy(&out.stderr));
    assert!(out.status.success() && text.matches("CHECKED ").count() == 4);
}
