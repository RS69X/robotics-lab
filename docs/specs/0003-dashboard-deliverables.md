# 0003 — Deliverables in the dashboard

- **Status:** draft written on 2027-01-01. Not approved. Nothing is implemented from this file
  until the owner has reviewed it, stated the acceptance criteria he keeps and given his
  prediction.
- **Depends on:** 0002.

## Intent

The repository is the single source of truth and the dashboard is a view generated from it.
A deliverable saved in a project folder appears, at the next build, in the sheet of its project
and of its sub-project. Progress is read from the repository, not ticked in a browser.

## Current state

`app/build.py` compiles `parcours/parcours.txt` and `parcours/fiches/*.txt` into `site/data.js`.
`app/app.js` draws the graph and the sheets. The "Livrables" section of a project sheet is free
text. A sub-project is marked done by hand, and that mark lives in the browser.

## Scope

1. **Declaration.** Each deliverable has an identifier, a kind (document, schema, program, data,
   object), the sub-project that produces it, and a path inside its project folder. The path is a
   file or a folder. `projets/V01-veilleuse/README.md` lists the 18 paths of the first project.
2. **Resolution at build time.** For each declared deliverable the build records whether the
   path exists and the date of its last commit.
3. **Display.** The sheet of a project lists its deliverables by kind with their state. The sheet
   of a sub-project shows its own deliverables. An existing deliverable can be opened in the
   dashboard: Markdown is rendered, SVG, PNG and JPEG are displayed, source code is shown as text,
   CSV is shown as a table, other files are linked.
4. **Progress.** Two facts are kept apart. "Evidence present" is derived: every deliverable of
   the sub-project exists. "Validated" is a decision of the owner, recorded in a file of the
   repository with its date. The dashboard never turns the first into the second.
5. **Exit tests.** Each exit test of a project can carry a measured value, its unit, the verdict
   and the path of the evidence, recorded in a file of the repository by the owner.
6. **No hosted-page parts.** The `<claude-header>` element and the `window.claude` storage are
   removed. Nothing the dashboard shows depends on data kept only in the browser.

## Out of scope, candidates for later lots

- A journal per project with time spent, to compare real and estimated durations.
- Bill of materials and costs, estimated against actual.
- A photo gallery, a 3D viewer, editing files from the dashboard.
- Written sheets for the other projects and sub-projects.

## Proposed acceptance criteria

The owner keeps, changes or replaces them before implementation.

- **A1.** With `projets/V01-veilleuse/docs/cadrage.md` present, the sheet of "Le besoin et trois
  exigences" shows its rendered content. After deleting the file and rebuilding, the sheet shows
  the deliverable as missing.
- **A2.** The 18 deliverables of V1 are declared. The sheet of the project shows the count of
  those present, and that count equals the number of declared paths that exist.
- **A3.** The build exits with an error when a declared path leaves its project folder, when a
  declaration names an unknown sub-project, or when two deliverables share an identifier.
- **A4.** A sub-project whose deliverables all exist is shown as "evidence present" and not as
  validated. It is shown as validated only when the validation file says so.
- **A5.** After the browser's site data is cleared, the dashboard shows the same state.
- **A6.** `site/index.html` opened from disk works without a server. Only the fonts need the
  network.
- **A7.** The coverage rules of the build are unchanged, and the counts of 0002 (326 notions,
  291 sub-projects) are reproduced.
- **A8.** The build has tests for the declaration parser and for A3, and they run in CI.

## Open questions

1. **Where declarations live.** In the sheet file next to each line of the "Livrables" section,
   or in one file per project folder.
2. **Stack.** Keep plain JavaScript without dependencies, or move to TypeScript with a build step.
   A Markdown renderer is needed either way: written by hand for a subset, or a vendored library.
3. **Language of the code.** Rename the French identifiers of `app/` in English as part of this
   lot, or in a lot of its own.
4. **Large files.** Photos and videos: size limit, or Git LFS.
5. **Hosting.** Local only, or also a static host.

## Prediction

To be stated by the owner before anything runs.
