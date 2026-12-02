# Visualizer Lab — Roadmap

Active work is Phase 9, the Python Visualizer. Phase 8 Frontend learning
features are deployed from commit `ed30645`. Compact share links remain optional.

## Phase 1 — Frontend Foundation
Shell, Sidebar, Editor/Preview layout, resize/collapse behavior, theme, Preview controls, Visualized page, routing, selector, SPA fallback, UI cleanup, lint/build.

## Phase 1.5 — Testing Foundation
Vitest, React Testing Library, meaningful unit/component tests, Playwright, E2E smoke test, CI validation.

## Phase 2 — Deployment Pipeline
GitHub Pages, custom domain, HTTPS, production route verification, GitHub Actions build/deploy, pull-request CI.

## Phase 3 — Real Frontend Editor
CodeMirror, HTML/CSS/JavaScript editors, editor state ownership, tests.

## Phase 4 — Live Preview
Editor state to preview document, CSS/JS toggles, debouncing/update strategy, iframe isolation, reload behavior, integration/E2E tests.

## Phase 5 — Local Projects
Current Work, Saved Work, naming, local-first project model, IndexedDB or appropriate storage, stored-data migration/version strategy.

## Phase 6 — Templates
Template format, starter templates, template loading, overwrite/confirmation behavior.

## Phase 7 — Portability and Sharing
Export/import, versioned project format, compact share URL where practical, validation/security of imported data, optional cloud share IDs later.

- Export the live Current Work draft or an individual Saved Work snapshot as a versioned JSON file with its name and all three source documents.
- Validate the file before asking for confirmation. A successful import replaces Current Work and starts fresh undo history while preserving Saved Work.
- Invalid files, cancellation, and failed writes leave the editor session and Saved Work intact. The same export can be imported in a fresh browser profile and restored after reload.
- Imported source follows the existing Live Preview settings and iframe isolation after confirmation.

## Phase 8 — Frontend Learning Features
Richer Help/Format behavior and visual explanations of HTML/CSS/JavaScript relationships.

- Provide editor Help with a small example that connects all three tabs to Preview.
- Format the active document on demand. Keep formatting in the editor's undo history and preserve the original source when formatting fails.
- Inspect a rendered element's box model in workspace Preview and update the measurements after CSS edits without changing the source.

## Phase 9 — Python Visualizer
Run Python in the browser. Step through source lines and function calls, inspect
parameter values and collections, and read a plain-language execution timeline.
Teach Big O with worked examples and compare observed line visits across inputs.
See [Python Visualizer behavior and architecture](development/PYTHON_VISUALIZER.md).

## Phase 10 — JavaScript Visualizer
Editor/runtime, Run/Step/Reset, console, variable state, arrays/objects, scope, call stack, function calls, visual sharing/export.

## Phase 11 — Deep Learning Visualizations
Recursion, data structures, algorithms, execution timeline, references, teaching/export modes.

## Optional later phase — Cloud
Accounts, synced projects, public/private cloud shares, backend persistence only if product needs justify it.
