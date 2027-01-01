# robotics-lab

A learning-in-public monorepo: a first robot arm, then a quadruped, then a humanoid.
Rust on the robot, Python in the lab.

## Status

Phase 0, setup. The repository holds its layout, its build configuration and its checks.
It holds no robot code yet.

## Roadmap

No dates: an order, and one milestone project per phase. A phase is finished when its
milestone project works, and that is shown by a measurement.

| Phase | Subject | Milestone project |
| --- | --- | --- |
| 0 | Setup | This repository and a logbook |
| 1 | Mathematics | A 3D geometry library |
| 2 | Electronics and embedded Rust | Closed-loop control of a motor |
| 3 | Robotics and a first arm | A digital twin and a pick-and-place task |
| 4 | Deep learning | Train in Python, deploy in Rust |
| 5 | Robot learning | A robust policy and its Rust runtime |
| 6 | Electronics design | An integrated actuator |
| 7 | Mechatronics | A test leg on a bench |
| 8 | Learned locomotion | Transfer to a real platform |
| 9 | Quadruped | First steps |
| 10 | Humanoid and production | A biped that walks on its own |
| S (optional) | FPGAs and chips | A first chip |

## Layout

```
crates/     Rust libraries shared by host programs and firmware
sim/        simulation programs and MuJoCo models
firmware/   embedded crates, one per board, outside the root Cargo workspace
ml/         Python project managed by uv: training and evaluation
hardware/   KiCad projects, CAD files, bills of materials
docs/       specs/ (one per task) and decisions/ (one per architecture decision)
parcours/   the learning path: themes, notions, projects, sub-projects and their sheets
app/        the dashboard generated from parcours/
projets/    one folder per project of the learning path, for the owner's deliverables
commun/     code shared between projects of the learning path
```

The root Cargo workspace holds the host crates: `crates/*` and `sim/*`. A firmware crate
targets a microcontroller and carries its own target configuration, so each one is its own
workspace.

## Learning path and dashboard

`parcours/` holds a learning path in French: 10 themes, 326 notions, 18 projects and 9 final
objects, each project cut into sub-projects by theme. `app/` turns it into a dashboard, a graph
of the projects with a sheet for each theme, project and sub-project.

```
uv run app/build.py parcours/parcours.txt site site
```

Then open `site/index.html` in a browser. How this path relates to the roadmap above is an open
decision, listed in [specification 0002](docs/specs/0002-learning-path-and-dashboard-import.md).

## Working method

The code in this repository is written by a coding agent (Claude Code). The owner designs,
specifies and verifies. Delegating the writing never delegates the understanding.

Every piece of code goes through the same cycle:

1. **Specification.** A spec in `docs/specs/`, written or approved by the owner: interfaces,
   units, frames, rates, limits.
2. **Acceptance criteria and a prediction.** Checkable statements with thresholds, and the
   result the owner expects, both stated before anything runs.
3. **Implementation.** The agent writes the code and makes it pass locally and in CI.
4. **Kernel review.** The owner reads the kernels: control loops, safety limits, estimators,
   reward functions, numerical cores.
5. **Measurement.** A criterion is met by a measurement in simulation, on the bench or on
   the robot. Not by an opinion.
6. **Explanation without AI.** The owner explains the design in his own words. What he
   cannot explain is not finished.

The agent's instructions are in [`CLAUDE.md`](CLAUDE.md), with its hard rules about
actuators, tests and spending.

## Checks

Install [rustup](https://rustup.rs) and [uv](https://docs.astral.sh/uv/). The Rust and
Python versions are pinned in the repository, and each tool installs the one it needs.

```
rustup toolchain install
```

Run without argument from the repository, it installs the toolchain named in
`rust-toolchain.toml`. Then run the checks from the repository root. CI runs the same
three on every push.

```
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

The Python project is in `ml/`. uv downloads the pinned Python and creates the environment.

```
cd ml
uv sync --locked
uv run python --version
```

## License

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE))
- MIT license ([LICENSE-MIT](LICENSE-MIT))

at your option. The SPDX expression is `MIT OR Apache-2.0`.

Unless you explicitly state otherwise, any contribution intentionally submitted for
inclusion in this repository by you, as defined in the Apache-2.0 license, shall be dual
licensed as above, without any additional terms or conditions.
