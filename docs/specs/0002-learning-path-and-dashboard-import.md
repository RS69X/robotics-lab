# 0002 — Import the learning path and its dashboard

- **Status:** proposed on 2027-01-01, awaiting the owner's approval.
- **Size:** medium. No robot code. Files are imported as they are.

## Intent

Until now the learning path (themes, notions, projects, sub-projects, sheets) and the page
that displays it lived outside this repository, in a hosted page. This lot brings both in, so
that the repository becomes the single source of the path and of its dashboard.

The lot imports. It does not redesign the dashboard: that is specification 0003.

## Deliverables

| Path | Content |
| --- | --- |
| `parcours/parcours.txt` | Source of the path: 10 themes, 74 concepts, 326 notions, 18 projects, 9 final objects, 291 sub-projects. One line per item; the format is described at the top of the file. |
| `parcours/fiches/V1.txt` | Written sheets of project V1 (La veilleuse) and of its first sub-project. |
| `app/build.py` | Reads `parcours/`, checks the coverage rules, writes `data.js`, `taxonomie.md`, `projets.md` and `stats.json`, and copies the page next to them. Standard library only. |
| `app/index.html`, `app/app.js` | The dashboard: the graph of projects and the sheets of themes, projects and sub-projects. Plain HTML, CSS and JavaScript. |
| `projets/V01-veilleuse/` | Empty folders for the deliverables of the first project, and a README that lists the 18 expected deliverables with their paths. |
| `commun/` | Placeholder for code shared between projects. |
| `.gitignore` | Adds `site/`, the build output. |
| `README.md`, `CLAUDE.md` | Layout lines and the build command. Nothing else is changed. |
| `docs/specs/0003-dashboard-deliverables.md` | Draft of the next lot. |

## Build and checks

```
uv run app/build.py parcours/parcours.txt site site
node --check app/app.js
```

The build fails when a notion is worked in fewer than three sub-projects or fewer than two
projects, when a sub-project lists more than six notions, when a project lacks a theme, or when
a sheet refers to something that does not exist. Open `site/index.html` in a browser to see the
dashboard. These checks are not in CI: the `rust` job and its three lines are untouched.

## Known deviations, inherited from the hosted page

- Identifiers and comments in `app/` are in French, against the rule of `CLAUDE.md`.
- `app/index.html` and `app/app.js` still carry hosted-page parts: a `<claude-header>` element and
  an optional `window.claude` storage. Outside that host they are inert, and progress is kept in
  the browser's local storage.
- Fonts are loaded from Google Fonts.
- `app/build.py` has no tests.

## Out of scope

- Any change to the Cargo workspace, `ml/`, `sim/`, `firmware/`, `hardware/` or CI.
- Showing deliverables in the dashboard and deriving progress from the repository (0003).

## Decisions for the owner

This import sits beside the existing layout without touching it. Each point below is a choice
the import does not make.

1. **Firmware language.** `CLAUDE.md` says "Rust on the robot". On 2027-01-01 the owner chose
   MicroPython for the firmware of the learning path, with a compiled firmware from the plotter
   onwards (C, C++ or Rust, open). Which statement holds, and for which projects?
2. **Two layouts.** The repository is laid out by discipline (`crates/`, `sim/`, `firmware/`,
   `ml/`, `hardware/`); the learning path is laid out by project (`projets/V01-veilleuse/...`).
   Keep both, or fold one into the other?
3. **Roadmap.** The README lists phases 0 to 10 (arm, quadruped, humanoid). The learning path has
   18 projects and 9 final objects, without a humanoid. Does the path replace the phases?
4. **Notion.** `CLAUDE.md` places the roadmap, the journal and the budget in Notion. The stated
   goal is now a dashboard that integrates as much as possible. What stays in Notion?
5. **Language of content and of folder names.** Content under `parcours/` and `projets/` is in
   French, and so are the folder names (`parcours`, `projets`, `commun`, `donnees`, `outils`).
   Keep French for content and rename the folders in English, or keep both in French?
