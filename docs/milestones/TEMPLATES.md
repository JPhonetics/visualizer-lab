# Templates — Phase 6

## Scope and acceptance

Provide sixteen bundled starters through a Templates button above Current Work. Saved Projects search sits directly above Saved Projects. The button opens a native modal dialog with a responsive grid and its own
search over template names/descriptions. Sidebar search filters Saved Projects only.

- Opening focuses template search. Close and Escape dismiss the dialog and restore
  focus to its launcher. Keyboard navigation stays in the modal content; long lists
  scroll independently. Search resets on reopening and is not persisted.
- Loading requires confirmation that Current Work and its history will be replaced.
  Cancel leaves text, names, saved link and history unchanged and keeps the picker open.
- Successful loading closes the picker, replaces all three documents together,
  sets the starter name, clears the saved-copy link and starts fresh undo history.
  Pending Current Work rename/Save As forms close. Saved Projects remains intact.
- Persist the new draft before switching the editor. Failed writes retain the
  original session/library, keep the picker open and show an accessible error.
- Refresh restores the loaded draft. Save creates a new entry rather than
  overwriting the saved project that was open before loading a template.
- Preview uses the existing document builder and sandbox. CSS/JS controls, Reload,
  device sizing and zoom retain their behavior.
- Saved Projects remains collapsible with a persisted preference. Sidebar-width and
  editor/Preview resizing retain pointer capture, rAF updates and end-of-drag writes.
- No external assets, new dependencies, imports, export/sharing, cloud or new visualizers.

## Architecture

`templateCatalog.js` defines immutable `{id, name, description, sources}` starters;
`sources` contains HTML, CSS and JavaScript strings. The catalog is versioned with
source and does not add another persistence schema.

Sidebar composes `TemplatePicker`, which owns modal lifecycle and transient search.
`TemplateList` owns an accessible in-app warning dialog, replacement confirmation
and load-failure feedback. The existing
workspace controller resolves known IDs and persists before creating a fresh session.
Its transient sessionRevision scopes naming forms to the current document. Editor
and Preview remain responsible for editing and execution.

Saved-copy and standalone-snapshot IDs prefer `crypto.randomUUID()` and fall back to
`crypto.getRandomValues()` on ordinary HTTP LAN origins, where some browsers restrict
`randomUUID`. The fallback retains UUID version/variant bits and does not use
weak randomness.

The user replaced the earlier resizable Templates dock with this dialog. Obsolete
dock handlers/styles are removed; old template height/expanded preference keys are
left untouched in storage and are no longer read or written. Other resize handlers
retain their architecture. A native dialog is used consistently with Editor Help.

This branch starts from Local Projects commit 690a35e, whose remote branch remains
unmerged into `main`.
No merge or deployment is implied by this checkpoint.

## Catalog

HTML basics, Responsive cards, Interactive counter, Profile card, Expandable FAQ,
Greeting form, Pricing plans, Data table, Article layout, Dashboard stats, Color
playground, Task checklist, Arithmetic calculator, Temperature converter, Text
counter and Theme switcher.

Examples use native semantic controls. Greeting handles its button locally because
Preview blocks form navigation. Calculator uses explicit arithmetic without eval
and handles division by zero and nonfinite results. Text counter documents Unicode
code-point counting. Theme changes affect only the example inside Preview.

## Browser review

1. Open Templates. Search a name or description; check a nonmatch, then clear it.
   Close with Escape and verify focus returns. Reopen: search should be empty.
   Confirm that Saved Projects search is independent.
2. Save a copy of current work. Choose HTML basics and cancel: edits remain and the
   picker stays open. Confirm next: picker closes, all documents change, Current Work
   gets the starter name without a saved row number, and Undo cannot restore old work.
3. Refresh: the starter remains. Your saved copy still opens unchanged. Load another
   starter and Save: a new saved row is created.
4. Try Interactive counter/JS toggle/Reload, Responsive cards/device sizes, FAQ
   keyboard expansion, Greeting form click/Enter, Color playground, Task checklist,
   calculator operations/division by zero, converter blank input, Text counter Clear,
   and Theme switcher/Reload. Profile email links may be restricted by the sandbox.
5. Check both themes, narrow windows, list scrolling and keyboard navigation in the
   picker. Saved Projects collapse/expand should persist without affecting the launcher.

Human acceptance was recorded November 30, 2026. Initial review confirmed tab
switching, draft refresh, Preview controls and collapsed-panel retention, while
exposing saved-copy and standalone Preview failures on LAN HTTP plus a request for
an in-app replacement warning. The fixes passed manual recheck. Merge and
deployment need separate approval. Build retains a Vite bundle-size advisory
above 500kB; no warning threshold was changed.

## Editor toolbar refinement in this milestone

The user requested icon Format/Help, adjustable editor text size and a concise Help
reference. Format remains disabled. Font size is a validated browser preference
(10–24px, default 15px), applied with CSS and CodeMirror remeasurement without changing
text/history. Help uses a native modal. FontSizeControl uses a Preview-style popover
with value, slider and Reset. Enter/blur/click-away commit; Escape discards pending
input and restores focus. Clearer 28px symbols stay inside shared button dimensions.

Help documents bracket indentation, Tab focus traversal, saved-copy semantics,
local storage/conflicts, Preview controls and template replacement.

## Validation

Current checkpoint: lint, 75 unit/component tests, production build, all 33
Chromium browser checks and three Pages route checks passed. Chromium now simulates
an HTTP origin without `randomUUID` and verifies both Save and standalone Preview.
Self-review found no blockers. Coverage includes confirmation cancellation, preserved
history/saved copies, failed-load modal feedback, separate searches, focus return,
responsive bounds, long-list reachability and unchanged saved-work ordering.
The existing bundle-size advisory remains.
