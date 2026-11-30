# 0001 — Repository foundation

- **Status:** approved by the owner on 2026-11-30.
- **Roadmap:** module 0.2 (workstation) and project P0.1 (repository and logbook).
- **Size:** small. About fifteen short files, no robot code.

## Intent

Give every later task a place to land and a net to land on:

- the directory layout of `CLAUDE.md`;
- a Cargo workspace and a uv project that build from a fresh clone, with pinned toolchains;
- a CI run that goes red when a check fails, which is shown rather than assumed.

The lot adds no robot code and takes no design decision about the robots.

## Deliverables

| Path | Content |
| --- | --- |
| `Cargo.toml` | Virtual workspace. `members = ["crates/*", "sim/*"]`, `exclude = ["firmware"]`, resolver 3. Shared package fields: edition 2024, license, repository, `publish = false`. |
| `Cargo.lock` | Committed. |
| `rust-toolchain.toml` | Rust 1.100.1, profile `minimal`, components `rustfmt`, `clippy`, `rust-src`, `rust-analyzer`. |
| `crates/smoke/` | Placeholder `#![no_std]` library: one function, one unit test. It exists so the checks have something to run on, and is deleted in the commit that adds the first real crate. |
| `sim/`, `firmware/`, `hardware/`, `docs/decisions/` | One `.gitkeep` each, so the directories exist in a clone. |
| `ml/pyproject.toml`, `ml/.python-version`, `ml/uv.lock` | uv project `robotics-lab-ml`: Python 3.13, no dependency, no source file, not a package yet. |
| `.github/workflows/ci.yml` | One job that runs the three checks of `CLAUDE.md` on every push. |
| `README.md` | Purpose, roadmap, layout, working method with the agent, how to run the checks, license. |
| `.gitignore` | Build outputs (`target/`, `.venv/`, `__pycache__/`), secrets (`.env`), local agent settings. |
| `LICENSE-MIT`, `LICENSE-APACHE` | Dual license, declared as `MIT OR Apache-2.0` in both manifests and in the README. |

## Out of scope

- Any robot code, and any dependency, Rust or Python.
- Python linting, Python tests and a Python CI job: specified with the first Python code.
- A CI check that shared crates build for a bare-metal target: specified with the first crate that
  firmware uses, once a board is chosen.
- A workspace lint policy beyond `-D warnings`.
- Ignore rules for KiCad files, datasets and model weights: added with the first such files.
- The license of hardware design files. MIT and Apache-2.0 are software licenses; the question is
  decided with the first design.
- Protection of the `main` branch: a repository setting, see the open questions.

## Interfaces

### Checks

Run from the repository root. These are the lines of `CLAUDE.md`, unchanged:

```
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

CI runs these exact command lines and no other check.

The uv project is exercised locally from `ml/` with `uv sync --locked` and `uv run python`. It has
no CI job in this lot.

### Pinned versions

| What | Pin | Where it is written |
| --- | --- | --- |
| Rust | 1.100.1, exact | `rust-toolchain.toml` |
| Python | 3.13, uv-managed interpreter only | `ml/.python-version`; `requires-python = "==3.13.*"` and the uv setting in `ml/pyproject.toml` |
| CI runner | `ubuntu-24.04` | `ci.yml` |
| `actions/checkout` | full commit SHA | `ci.yml` |

### CI workflow

- **Trigger:** every push, on any branch.
- **Job:** one, named `rust`. The name is an interface: a required status check on `main` would
  refer to it.
- **Steps:** checkout; `rustup toolchain install`, which installs the toolchain named in
  `rust-toolchain.toml`, then `rustc --version`; then the three checks. A check runs even when an
  earlier one failed, so one push reports every failing check.
- **Rights:** `permissions: contents: read`. No secret. No third-party action.
- **Cost:** none. Standard GitHub-hosted runners are free for public repositories. This is
  GitHub's documented policy, not a measurement.

### Units, frames, rates

Not applicable: the lot contains no runtime code.

## Limits

- CI job: `timeout-minutes: 10`.
- CI job duration on the green run: 120 s at most (AC8).
- README roadmap: phases and milestone projects only. No budget, no hours, nothing else from the
  private workspace.

## Decisions

Set by the owner, in his request of 2026-11-30 and in `CLAUDE.md`: the layout, the three checks,
uv with a pinned Python, GitHub Actions, the dual license, one branch and one pull request.

Proposed by the agent, for the owner to accept or change:

| Choice | Reason | Cost |
| --- | --- | --- |
| Pin Rust exactly instead of following `stable` | With `-D warnings`, a new Rust release can turn CI red with no change in the repository. A red run should mean that the change is wrong. | One small pull request per Rust release adopted. A second copy of the toolchain on the workstation. |
| `rust-src` and `rust-analyzer` in the pinned toolchain | On the workstation, `rust-analyzer` is the rustup proxy: inside the repository it resolves to the pinned toolchain. | A few seconds of download in CI. |
| Python 3.13 | Highest version accepted by every Python library the roadmap names, read on PyPI on 2026-11-30: torch 2.15.0 (`>=3.11`), lerobot 0.7.0 (`>=3.12`), mujoco 4.0.1 (`>=3.11`), mjlab 1.6.1 (`>=3.10,<3.14`), onnxruntime 1.32.0 (`>=3.11`), rerun-sdk 0.44.0 (`>=3.11`). Not checked: Isaac Lab, transitive dependencies. | To revisit when phase 4 adds PyTorch. |
| uv-managed interpreter only | The workstation has a conda `base` environment active, and it provides a Python 3.13. The project environment must never be built on it. | uv downloads its own CPython 3.13 on the first `uv sync`. |
| CI: Rust only, one job, on `push` | Matches the module ("fmt, clippy and tests on every push") and keeps the kernel near twenty lines. | A pull request from a fork gets no check. |
| No build cache in CI | Nothing to cache yet. | Add one when a measured CI time justifies it. |
| Spec files named `NNNN-title.md` | Short, stable identifiers for pull requests and branches. | None. |

## Approaches considered

- **A. Bare skeleton.** Directories, manifests, a CI that is green. Cheapest, but it leaves the
  question "does the net catch anything?" unanswered.
- **B. Minimal foundation with proof (chosen).** A, plus both toolchains pinned, plus a canary run
  showing that each check can turn CI red.
- **C. Full foundation.** B, plus a bare-metal build check, a lint policy, a Python lint and test
  job, caching and branch protection. Each addition commits to a decision that no code justifies
  yet: target board, lint policy, Python layout.

## Acceptance criteria

Measured on a fresh clone of the task branch, on the workstation, unless stated otherwise.

| # | Statement | Measurement | Threshold |
| --- | --- | --- | --- |
| AC1 | The layout of `CLAUDE.md` exists in a clone. | List `crates/ sim/ firmware/ ml/ hardware/ docs/specs/ docs/decisions/` after `git clone`. | 7 of 7 present. |
| AC2 | The three checks pass, and the test run is not empty. | Run the three commands. | Three exit codes 0. `cargo test` reports at least 1 test run and 0 failed. |
| AC3 | A crate under `crates/` or `sim/` joins the workspace without editing the root manifest. A crate under `firmware/` stays outside. | `cargo metadata --no-deps` before and after adding throwaway crates: `cargo new --lib crates/tmp-a`, `cargo new --lib sim/tmp-b`, and a hand-written crate in `firmware/tmp-c`. Nothing committed. | Members: 1 (`smoke`), then 3. `git diff --quiet Cargo.toml` succeeds. Inside `firmware/tmp-c`, `workspace_root` is `firmware/tmp-c`. |
| AC4 | CI compiles with the compiler of the workstation. | `rustc --version` in the repository and in the CI log. | Identical strings, version 1.100.1. |
| AC5 | The uv project gives Python 3.13 from a uv-managed interpreter, with conda `base` active in the shell. | From `ml/`: `uv sync --locked`, then `uv run python` printing `sys.version_info` and `sys.base_prefix`; `uv python dir`. | Exit 0. Version 3.13.x. `sys.base_prefix` is inside the directory printed by `uv python dir`. |
| AC6 | A push runs the same three checks in CI, and they pass. | Push the task branch; `gh run view`. Compare the `run:` lines of `ci.yml` with the Checks block of `CLAUDE.md`. | Job `rust` concludes `success` on the head commit of the pull request. The three command lines are identical, and `ci.yml` runs no other cargo command. `permissions` is `contents: read`; `actions/checkout` is pinned by a 40-character SHA. |
| AC7 | CI goes red when it should. | Push a throwaway branch `canary/ci-must-fail` whose single commit breaks formatting, adds a clippy warning and makes the test fail. Read the step conclusions with `gh run view`. | In one run, each of the three check steps concludes `failure`. The branch is never merged, and is deleted once the run URL and the canary diff are recorded in the pull request. |
| AC8 | CI is fast enough to run on every push. | Job start to job end on the green run of AC6. | 120 s at most. |
| AC9 | The work leaves no untracked build output, and secrets are ignored. | After AC2 and AC5: `git status --porcelain`; `git check-ignore .env ml/.env`. | Empty output; both paths ignored. |
| AC10 | The dual license is complete and declared. | `sha256sum LICENSE-APACHE` against the text at `https://www.apache.org/licenses/LICENSE-2.0.txt`; `cargo metadata`; read `ml/pyproject.toml` and `LICENSE-MIT`. | Hashes equal. The license field is `MIT OR Apache-2.0` in both manifests. `LICENSE-MIT` carries the copyright line the owner chose. |

### Judged by the owner, not measured

- The README says nothing he would not say in public.
- The agent followed `CLAUDE.md` during the lot. This is the last clause of module 0.2's criterion.

## Predictions

Asked of the owner on 2026-11-30, before implementation started.

| # | Question | Prediction | Measured |
| --- | --- | --- | --- |
| P1 | AC8: how long does the green CI job take, in seconds? | Under 30 s. | 21 s, on the first green run of the repository as first published. In this repository: 15 s on the head commit of the lot (run 46490359460, commit `2c4685c`). |
| P2 | Before the uv-managed-only setting exists, with conda `base` active: what does `uv python find 3.13` return on the workstation? Conda's interpreter, a uv-managed one, or an error? | None. The owner asked for the command to be run instead. | Conda's interpreter: `~/miniconda3/bin/python3`, exit code 0. With `--managed-python` added, the same command fails: uv had no managed 3.13. |

## Measurement

- The agent measures each criterion with the command given. The command and its output go in the
  pull request description, and the owner reruns any of them.
- P2 is measured before the uv setting is written, with a read-only command.
- Verified by the first CI run: `rustup toolchain install` without argument works on the
  `ubuntu-24.04` runner. It needs rustup 1.28 or later; the workstation has 1.29.3.
- Verified against the settings schema of uv 0.11.3, then by AC5: the uv-managed-only setting is
  `python-preference = "only-managed"` under `[tool.uv]`.

## Kernels to review

Project P0.1 names the CI configuration as a kernel. In order:

1. `.github/workflows/ci.yml`, whole file. The owner explains it line by line before the agent
   does.
2. `Cargo.toml` and `rust-toolchain.toml`.
3. `ml/pyproject.toml`.
4. `README.md`: it speaks in public under his name.

The rest can be skimmed: `crates/smoke/`, the license texts, `.gitignore`, the `.gitkeep` files.

## Known limitations

Measured on 2026-11-30 with cargo 1.100.1, in a scratch directory outside the repository.

- **`cargo new` under `firmware/` edits the root manifest.** It adds the new crate to `members`,
  and an explicit member overrides `exclude`: the firmware crate silently joins the host
  workspace. Until a guard exists, a firmware crate is created by hand or the edit is reverted,
  and any change to the root `members` is caught in review. Proposed for the first firmware lot: a
  check that every workspace member lives under `crates/` or `sim/`.
- **`sim/.gitkeep` is load-bearing.** When `sim/` holds no entry, the `sim/*` glob fails and cargo
  cannot load the workspace. The file stays until the first simulation crate exists. For the same
  reason, `crates/smoke` is removed in the commit that adds the first real crate, not before.
- **Pull requests from forks get no CI run**, because the workflow triggers on `push` only.
  Acceptable for a single-owner repository.

## Open questions for the owner

1. **Copyright line of `LICENSE-MIT`.** The name already public in the git history, or another
   wording such as "The robotics-lab contributors"?
   **Answered on 2026-11-30:** the name already public in the git history.
2. **Canary branch (AC7).** It leaves one failed run in the public Actions history. Accepted?
   **No separate answer:** AC7 was approved with this spec on 2026-11-30.
3. **After the merge, protect `main`?** Require a pull request and the `rust` check. It is a
   repository setting, not a file: the agent applies it only on the owner's explicit go.
   **Answered on 2026-11-30, after the merge:** yes. Applied by the agent on the owner's go, as
   a branch protection rule:
   - a pull request is required, with no approving review: pull requests are opened from the
     owner's account, and GitHub does not let an author approve his own pull request;
   - the `rust` check must have passed, reported by GitHub Actions, on a branch that is up to
     date with `main`;
   - administrators are included, so the rule binds the owner's account, which the agent uses;
   - force pushes to `main` and its deletion are refused.

   The question named the pull request and the check. The agent added three settings: the
   up-to-date branch, GitHub Actions as the only source of the check, and administrators
   included. The owner keeps or drops them in the repository settings, under "Branches".

## Changes after approval

Made by the agent during implementation, for the owner to accept or reject in review.

- **AC3, measurement.** Both throwaway host crates were named `tmp`. Cargo refuses two packages
  with the same name in one workspace, so the measurement could not run as written. They are now
  `tmp-a`, `tmp-b` and `tmp-c`. The statement and the threshold are unchanged.
- **CI workflow, steps.** The toolchain step also runs `rustc --version`: `rustup toolchain
  install` does not print the compiler version, and AC4 reads it in the CI log.
- **Measurement.** The two points listed as not verified are now verified.
- **Predictions.** The measured values are filled in.

## After the merge

The repository was recreated on 2026-11-30, on the owner's decision, with rewritten commit
metadata. The files, the commit messages and the dates are unchanged. The commits and the CI runs
of the first repository no longer exist: the acceptance criteria were measured again in this
repository, and the results are in the description of pull request #1.
