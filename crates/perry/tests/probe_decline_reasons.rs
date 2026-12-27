//! Measurement only: why the layout probe declines a receiver, and which
//! prototype layouts a program holds. The output is the result.
use std::process::Command;

#[test]
fn the_probe_names_its_reasons() {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
    let script = r#"
set -uo pipefail
PERRY_INSTR_PACKAGES=runtime scripts/build_instr_runtime.sh "" perry-dev >/dev/null 2>&1 || exit 3
P="$PWD/crates/perry/tests/probe_decline_reasons"
W="$PWD/target/probe-reasons"
rm -rf "$W"; mkdir -p "$W"; cd "$W"
export PERRY_RUNTIME_DIR="$OLDPWD/target/perry-dev" PERRY_NO_AUTO_OPTIMIZE=1 PERRY_NO_CACHE=1
PERRY="$PERRY_RUNTIME_DIR/perry"
PERRY_GC_INSTRUMENTS=1 "$PERRY" compile "$P/reasons.ts" -o reasons >compile.txt 2>&1 || { cat compile.txt; exit 4; }
PERRY_PROBE_DIAG=1 timeout 300 ./reasons >stdout.txt 2>stderr.txt
echo "REASONS exit $?"
grep -E '^(AT|THREW|PROBE_DIAG|PROBE_ACC)' stderr.txt | uniq
for f in map map-from-node array bytes-from-encoder promise-from-node date-from-fs bigint; do
  PERRY_KEEP_SYMBOLS=1 "$PERRY" compile "$P/$f.ts" -o "$f" >"$f.txt" 2>&1 || { echo "REACH $f does not compile"; tail -5 "$f.txt"; continue; }
  echo "REACH $f prints $(timeout 60 "./$f" 2>&1 | tail -1); defines $(nm "$f" | grep -oE ' [dDrRbBvV] perry_runtime_layout_[A-Z0-9_]*PROTOTYPE[A-Z_]*' | sed 's/.*layout_//' | sort -u | tr '\n' ' ')"
done
echo "MEASURED"
"#;
    let out = Command::new("bash")
        .args(["-c", script])
        .current_dir(root)
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout).into_owned();
    println!("{text}\n{}", String::from_utf8_lossy(&out.stderr));
    // The output is only in the log of a failing test.
    panic!("measured: {}", text.contains("MEASURED"));
}
