# Changelog

## [Unreleased]

### Fixed
- Draft renames stay in Current Work until Save updates the linked Saved Projects project.

### Testing
- Add Vitest/React Testing Library regressions and Chromium production-build smoke tests.
- Add coverage reporting and read-only pull-request validation CI.
- Update compatible locked development dependencies to resolve setup audit findings.

### Deployment
- Prepare GitHub Pages hosting on visualizerlab.dev with clean direct-route URLs.
- Add static route/404 entries, Pages-style browser checks, a custom-domain target guard and manual-only publication workflow.

### Added
- A Python Visualizer with browser execution, rewindable steps, a call stack, written explanations, worked Big O examples, and input-size comparisons.
- Format the active HTML, CSS, or JavaScript tab with one-step undo. Editor Help explains how the three layers work together in Preview.
- Toggle word wrap and fold code blocks from the editor gutter.
- Inspect and try 1 px box-model adjustments in Preview without changing the CSS editor.
- Link Box Model selections across Preview, full HTML elements, and matching CSS rules.
- Open the resizable Console from the Preview toolbar to see logs and JavaScript errors.
- Keep both Preview toolbar groups accessible from overflow menus when the pane gets narrow.
- Toggle the editor command bar from the editor header and format code from the command bar.
- Move editor commands into the header wrench menu when the editor gets narrow, preserving toolbar visibility when it widens.
- Keep Box Model and Console available when user JavaScript is disabled in Preview.
- Add a movable editor color picker with a color wheel, RGB sliders, copyable color codes, and a named-color dropdown with swatches.
- Show active-document line and character counts in the editor command bar.
- Delete multiple saved projects together after confirmation while preserving Current Work.
- Add editor toolbar buttons for undo, redo, indent, outdent, commenting whole lines, find and replace, and jumping to a line in the active language.
- Export Current Work or individual saved projects as versioned JSON files and import them into Current Work with confirmation.
- Sixteen bundled starters spanning layouts, typography, tables, calculator/converter and native/JavaScript interactions; persisted Saved Projects collapse control.
- Editor text-size preference and icon Help with keyboard shortcuts and saving/Preview facts.
- Clear drag insertion markers, moved-row highlights/position feedback and a move-to-top action for saved projects.
- Numbered, scrollable Saved Projects with persisted drag/keyboard reordering and a reachable Templates launcher.
- Save creates or updates a linked saved project; Save As creates a named copy.
- Compact Save/Save As/New and folder/trash icons, double-click/keyboard renaming, and visible draft/saved edit timestamps.
- Current Work autosave and refresh restoration with named local saved copies, search, rename, open and delete.
- Versioned bounded project storage, explicit save failures and observed multi-tab conflict detection.
- Live HTML/CSS/JavaScript Preview with debounced updates, immediate Reload and sandboxed script execution.
- Standalone in-memory snapshots with explicit unavailable feedback and no source in URLs/storage.
- Editable CodeMirror HTML, CSS and JavaScript documents with separate session undo/selection state.
- Editor state survives tab changes and collapse without source persistence.
- Load the editor workspace separately from standalone Preview.
- React/Vite Frontend workspace shell with resizable and collapsible layout,
  persisted layout preferences, theme control and Frontend selector.
- Modular Preview with viewport, zoom, reload and standalone Visualized view.

### Changed
- Move Templates into a searchable native dialog; sidebar search filters only Saved Projects.
- Show template replacement details in an accessible in-app warning dialog instead of a browser confirmation prompt.
- Use native system interface typography, preferring Segoe UI on Windows.
- Use charcoal dark surfaces, teal-green accents and softer shell dividers.
- Replace device emoji with consistent monitor, tablet and phone outline icons.

### Fixed
- Allow saved-copy IDs and standalone Preview snapshots on ordinary LAN HTTP origins where `crypto.randomUUID()` is restricted.
- Keep editor selections visible on the active line and strengthen Light/Dark highlight colors.
- Use inline project rename fields in browsers that suppress native prompts.
- Use distinct blue keywords and red strings in the Light editor palette, with theme/contrast browser regression checks.
- Announce Preview device selections through a dedicated screen-reader status.
- Add keyboard resizing and accessible separator values for layout controls.
- Complete Editor tab navigation/panel relationships and selector Escape dismissal.
- Remove redundant zoom input synchronization that failed React hooks lint.
- Route root visits to Frontend instead of restoring unimplemented visualizers.
- Keep theme selection usable when browser storage is unavailable.

### Documentation
- Record the Foundation audit, open blockers and testing/CI/release sequence.
- Document current development commands, placeholder behavior and hosting limits.
