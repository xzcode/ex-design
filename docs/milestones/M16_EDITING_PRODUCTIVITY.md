# M16 — professional editing productivity

Version 0.17.0-rc.1. Branch milestone/m16-editing-productivity.
Base: accepted RC4 commit 234dacf5365f454eeacddcc959654d4501ab14dc,
whose CI 47972875560 and desktop matrix 47972875549 passed.

## Competitive reference and implemented scope

- Photoshop layer selection: contiguous Shift range and Ctrl/Command toggle.
  The layer list uses the actual displayed document order, independent of
  which virtual rows are mounted. Existing canvas selection behavior is
  unchanged. Locked/hidden ancestors prevent edits.
  https://helpx.adobe.com/uk/photoshop/desktop/create-manage-layers/transform-manipulate-layers/select-layers.html
- Figma select matching layers: current-page type, vector fill (including
  gradients and equivalent hex notation), stroke color and width, or text
  base font. Hidden/locked layers are excluded. Mixed rich-text runs are
  not inspected as a per-character query. Not a cross-document search.
  https://help.figma.com/hc/en-us/articles/360040449873-Select-layers-and-objects
- Penpot-style layer filtering by shapes, text, image/pixel, containers,
  hidden and locked. Combine with existing search. Preserve parent paths.
  Expand/collapse all; collapse keeps selected ancestors expanded.
  https://help.penpot.app/user-guide/designing/workspace-basics/
- Figma-style bulk rename dialog: literal find/replace, name template with
  current-name and numbered tokens ($name, $n), starting number and
  zero-padding, preview before commit, keyboard F2 or Ctrl/Command+R.
  Use stable panel stacking order and preserve existing node IDs.
  https://help.figma.com/hc/en-us/articles/360039958934-Rename-Layers
- Vector appearance copy/paste: Ctrl/Command+Alt+C/V and Edit/context menu.
  In-window clipboard only, not the system object clipboard. Apply fill,
  gradient, stroke, width, opacity, blend and compatible corner radius
  to selected vector roots. Do not copy names, dimensions, transforms,
  text, raster content, bindings or object IDs. Explicit literal paint
  edits follow existing binding and component-override rules.
  https://help.figma.com/hc/en-us/sections/15330116720791-Work-with-layers

These are independent implementations on the existing editor core, not
claimed feature parity. Preserve the RC4 four-theme workbench, 33px
virtualized rows, all existing document formats, schema 11, and local-only
operation. All new UI strings have 13 translations.

## Acceptance

The local M16 unit scenarios passed (5/5), covering inherited layer state,
canonical colors, range selection, rename validation/numbering, a 1,000-layer
batch with one document revision/undo, rollback of invalid edits, and
appearance paste with unchanged geometry/text. Actual browser scenarios
passed (2/2) for the new menus, filter, selection, collapse, rename preview,
literal replacement, appearance and undo. Actual screenshot:
[batch rename](../screenshots/m16/batch-rename.png).

The core validates batch patches before one document graph change,
preserving existing component synchronization, design binding semantics,
history and reflow. No per-layer complete graph copies during the batch.

## Next competitive feature candidates

M17: professional document/workspace organization (multi-document tabs,
recent files, document-level undo history navigation, customizable
workspace/panel visibility). Evaluate native single-instance and
recovery isolation before implementing multiple documents.
M18: reusable export workflow (per-layer/frame export presets, naming,
multiple scales/formats and batch export queue).
M19: precision design and image editing (outline view, distance measuring,
repeat transform, crop workflow, additional editable filter/effect controls).
M20: workflow integration (shared libraries, improved import/export and
prototype delivery; verify independent target applications).
These are a proposed sequence, not completed features. Prioritize real
editing needs and don't advertise Photoshop/Figma compatibility beyond
validated contracts. No public release or default-branch merge.

Final local validation after version alignment: 198/198 unit tests,
typecheck and all three builds, MCP stdio, release audit (262 offline
assets), and 5/5 existing M15 stability scenarios passed, including
10,000-layer virtualization and recovery. Full M16 cloud CI and native
installer verification are separately pending. Existing RC4 installers
remain available as the tested baseline. No signature or notarization
claim for the new version.
