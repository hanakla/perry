//! Measurement only: runs the public programs of this repository and prints how
//! many method calls reach the by-name dispatcher, by the receiver's kind. It
//! always fails, so that the log holds the lines.
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

fn sources(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().into_owned();
        if path.is_dir() {
            if !matches!(
                name.as_str(),
                "node_modules" | "fixtures" | "_fixtures" | "results"
            ) {
                sources(&path, out);
            }
        } else if (name.ends_with(".ts") || name.ends_with(".cjs"))
            && !name.ends_with(".d.ts")
            && !name.starts_with('_')
        {
            out.push(path);
        }
    }
}

/// Whether the command ended by itself, with what code.
fn finish(mut cmd: Command, limit: Duration) -> String {
    let Ok(mut child) = cmd
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
    else {
        return "not started".into();
    };
    let started = Instant::now();
    loop {
        if let Some(status) = child.try_wait().unwrap() {
            return status.code().map_or("signal".into(), |c| c.to_string());
        }
        if started.elapsed() > limit {
            let _ = child.kill();
            let _ = child.wait();
            return "timeout".into();
        }
        std::thread::sleep(Duration::from_millis(20));
    }
}

fn count(root: &Path, group: &str, program: &Path, tmp: &Path) -> String {
    let shown = program.strip_prefix(root).unwrap().display().to_string();
    let (exe, counts) = (tmp.join("program"), tmp.join("counts"));
    let _ = std::fs::remove_file(&exe);
    let _ = std::fs::remove_file(&counts);
    let mut compile = Command::new(env!("CARGO_BIN_EXE_perry"));
    compile
        .current_dir(root)
        .env("PERRY_NO_CACHE", "1")
        .env("PERRY_NO_AUTO_OPTIMIZE", "1")
        .args(["compile"])
        .arg(program)
        .arg("-o")
        .arg(&exe);
    let compiled = finish(compile, Duration::from_secs(240));
    if !exe.exists() {
        return format!("PROGRAM\t{group}\t{shown}\tcompile {compiled}\n");
    }
    let mut run = Command::new(&exe);
    run.current_dir(program.parent().unwrap())
        .env("PERRY_BY_NAME_COUNTS", &counts);
    let ran = finish(run, Duration::from_secs(45));
    let text = std::fs::read_to_string(&counts).unwrap_or_default();
    format!("PROGRAM\t{group}\t{shown}\texit {ran}\n{text}")
}

#[test]
fn count_the_by_name_calls_of_the_public_programs() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"))
        .ancestors()
        .nth(2)
        .unwrap()
        .to_path_buf();
    for dir in [root.clone(), root.join("benchmarks/packages")] {
        let _ = Command::new("npm")
            .current_dir(&dir)
            .args(["ci", "--ignore-scripts", "--no-audit", "--no-fund"])
            .stdout(Stdio::null())
            .status();
    }
    let mut programs = Vec::new();
    for (group, dir) in [("npm", "tests/parity/npm"), ("benchmarks", "benchmarks")] {
        let mut files = Vec::new();
        sources(&root.join(dir), &mut files);
        files.sort();
        programs.extend(files.into_iter().map(|f| (group, f)));
    }
    let (next, found) = (AtomicUsize::new(0), Mutex::new(String::new()));
    let started = Instant::now();
    let tmp = tempfile::tempdir().unwrap();
    std::thread::scope(|scope| {
        for worker in 0..4 {
            let (next, found, programs, root, tmp) = (&next, &found, &programs, &root, tmp.path());
            scope.spawn(move || {
                let tmp = tmp.join(worker.to_string());
                std::fs::create_dir_all(&tmp).unwrap();
                while let Some((group, program)) =
                    programs.get(next.fetch_add(1, Ordering::Relaxed))
                {
                    let lines = if started.elapsed() > Duration::from_secs(60 * 60) {
                        format!("SKIPPED\t{group}\t{}\n", program.display())
                    } else {
                        count(root, group, program, &tmp)
                    };
                    found.lock().unwrap().push_str(&lines);
                }
            });
        }
    });
    panic!("{}", found.into_inner().unwrap());
}
