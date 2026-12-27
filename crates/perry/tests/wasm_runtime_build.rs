//! Measurement only: runs the WASI build check on the commit below this one.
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
git worktree add -f --detach target/subject bada7cec3ccf2b6a6278bad5b44fae1a7539f76a
for target in wasm32-wasip2 wasm32-wasip1; do
  (cd target/subject && CARGO_TARGET_DIR="$ROOT/target/wasi-check" ./scripts/wasi_check.sh "$target")
  echo "CHECKED $(git -C target/subject rev-parse HEAD) $target"
done
"#;
    let out = Command::new("bash")
        .args(["-c", script])
        .current_dir(root)
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout).into_owned();
    println!("{text}\n{}", String::from_utf8_lossy(&out.stderr));
    assert!(
        out.status.success()
            && text
                .matches("CHECKED bada7cec3ccf2b6a6278bad5b44fae1a7539f76a ")
                .count()
                == 2
    );
}
