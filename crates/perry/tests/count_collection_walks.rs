//! Counts the for-of loops over a `Map` or a `Set` in the public programs of
//! this repository, and those the facts prove (`# collection_walk` in the
//! facts dump). It always fails, so that the log holds the lines.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{
    atomic::{AtomicUsize, Ordering},
    Mutex,
};
use std::time::{Duration, Instant};

fn sources(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().into_owned();
        if path.is_dir() {
            if !matches!(name.as_str(), "node_modules" | "fixtures" | "_fixtures") {
                sources(&path, out);
            }
        } else if name.ends_with(".ts") && !name.ends_with(".d.ts") && !name.starts_with('_') {
            out.push(path);
        }
    }
}

/// The lines of one program: `WALK group program module line index text`.
fn walks(root: &Path, group: &str, program: &Path, dump: &Path) -> String {
    let shown = program.strip_prefix(root).unwrap().display().to_string();
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_perry"));
    for (key, _) in std::env::vars() {
        if key.starts_with("PERRY_") && key != "PERRY_RUNTIME_DIR" || key == "NODE_OPTIONS" {
            cmd.env_remove(key);
        }
    }
    let _ = std::fs::remove_file(dump);
    let mut child = cmd
        .current_dir(root)
        .env("PERRY_FACTS_DUMP", dump)
        .env("PERRY_FACTS_ONLY", "1")
        .env("PERRY_NO_CACHE", "1")
        .arg("compile")
        .arg(program)
        .arg("-o")
        .arg(dump.with_extension("bin"))
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .expect("run perry");
    let started = Instant::now();
    loop {
        if child.try_wait().unwrap().is_some() {
            break;
        }
        if started.elapsed() > Duration::from_secs(240) {
            let _ = child.kill();
            let _ = child.wait();
            return format!("NODUMP\t{group}\t{shown}\ttimeout\n");
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    let Ok(text) = std::fs::read_to_string(dump) else {
        return format!("NODUMP\t{group}\t{shown}\tno facts\n");
    };
    let mut modules = BTreeMap::new();
    let mut out = format!("PROGRAM\t{group}\t{shown}\n");
    for line in text.lines() {
        if let Some((i, path)) = line.strip_prefix("M ").and_then(|l| l.split_once(' ')) {
            modules.insert(i.to_string(), path.to_string());
        }
    }
    for line in text.lines().filter(|l| l.starts_with("# collection_walk ")) {
        let field = |name: &str| {
            line.split(' ')
                .find_map(|f| f.strip_prefix(name))
                .unwrap_or("?")
                .to_string()
        };
        let path = modules.get(&field("module=")).cloned().unwrap_or_default();
        let at: usize = field("at=").parse().unwrap_or(0);
        let source = std::fs::read_to_string(root.join(&path)).unwrap_or_default();
        let from = at.saturating_sub(1).min(source.len());
        let text: String = String::from_utf8_lossy(&source.as_bytes()[from..])
            .chars()
            .take(90)
            .map(|c| if c.is_control() { ' ' } else { c })
            .collect();
        let row = source.as_bytes()[..from]
            .iter()
            .filter(|b| **b == b'\n')
            .count()
            + 1;
        let path = path.replace(&format!("{}/", root.display()), "");
        out.push_str(&format!(
            "WALK\t{group}\t{shown}\t{path}\t{row}\t{}\t{text}\n",
            field("index=")
        ));
    }
    out
}

#[test]
fn count_the_walks_of_the_public_programs() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"))
        .ancestors()
        .nth(2)
        .unwrap()
        .to_path_buf();
    let npm = Command::new("npm")
        .current_dir(&root)
        .args(["ci", "--ignore-scripts", "--no-audit", "--no-fund"])
        .stdout(Stdio::null())
        .status();
    let mut programs = Vec::new();
    for (group, dir) in [
        ("npm", "tests/parity/npm"),
        ("benchmarks", "benchmarks"),
        ("typescript", "tests/parity/typescript"),
        ("language", "tests/parity/language"),
    ] {
        let mut files = Vec::new();
        sources(&root.join(dir), &mut files);
        files.sort();
        if matches!(group, "typescript" | "language") {
            // A test of one feature; only those with a for-of can hold a walk.
            files.retain(|f| {
                std::fs::read_to_string(f)
                    .is_ok_and(|s| s.contains(" of ") && (s.contains("Map") || s.contains("Set")))
            });
        }
        programs.extend(files.into_iter().map(|f| (group, f)));
    }
    let (next, found) = (
        AtomicUsize::new(0),
        Mutex::new(format!("npm ci: {npm:?}\n")),
    );
    let started = Instant::now();
    let tmp = tempfile::tempdir().unwrap();
    std::thread::scope(|scope| {
        for worker in 0..4 {
            let (next, found, programs, root, tmp) = (&next, &found, &programs, &root, tmp.path());
            scope.spawn(move || {
                let dump = tmp.join(format!("dump{worker}"));
                while let Some((group, program)) =
                    programs.get(next.fetch_add(1, Ordering::Relaxed))
                {
                    let lines = if started.elapsed() > Duration::from_secs(70 * 60) {
                        format!("SKIPPED\t{group}\t{}\n", program.display())
                    } else {
                        walks(root, group, program, &dump)
                    };
                    found.lock().unwrap().push_str(&lines);
                }
            });
        }
    });
    panic!("{}", found.into_inner().unwrap());
}
