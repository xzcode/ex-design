# M15 visual refinement — 0.16.0-rc.4

Candidate branch: milestone/m15-ui-polish. The already accepted RC3
source commit and installer artifacts remain unchanged. This is a visual
and interaction refinement, not another feature milestone or a public release.

## Design decisions

- Keep the same canvas-first three-column workbench, viewport geometry
  and 33-pixel virtualized layer rows. Adopt the approved EX Brand V2.4
  icon's purple family for primary actions, active tools, inspector modes,
  selected pages/layers, focus and the canvas selection outline.
- Rebalance the four existing black, gray, white and soft-white themes:
  readable foregrounds, distinct field surfaces, restrained separators
  and less distracting canvas grid. UI changes do not recolor artwork.
- Group the toolbar visually. Give the sidebar tabs bounded labels and
  full localized tooltips. Preserve actual button semantics and keyboard
  focus. Inspector modes remain visible when scrolling.
- Show the selected object identity at the top, then alignment/geometry
  and appearance, fill and stroke before advanced conversion, component,
  layout and binding controls. Preserve all original commands/test IDs.
- Unify menus, controls, settings, empty states, zoom and modal surfaces.
  No new fake controls, network dependency or asset redesign.

## Actual screenshots

Captured from the running Chromium workbench (software GPU adapter),
1440 x 940, same editable example and selected rectangle; not mockups.

| View | Screenshot |
|---|---|
| RC3 before | [Original](../screenshots/m15-ui-polish/before-rc3.png) |
| RC4 Gray | [Gray](../screenshots/m15-ui-polish/workbench-gray.png) |
| RC4 Black | [Black](../screenshots/m15-ui-polish/workbench-black.png) |
| RC4 White | [White](../screenshots/m15-ui-polish/workbench-white.png) |
| RC4 Soft | [Soft white](../screenshots/m15-ui-polish/workbench-soft.png) |

## Executed local checks

- 193/193 unit tests, typecheck, desktop frontend, collaboration and Web
  builds, MCP stdio and release audit passed.
- Two visual workbench scenarios passed: four theme foreground/background,
  muted text, selected state and primary-button contrast ratios at least
  4.5:1; actual selected tool/row, inspector property order; theme changes
  preserve the document; export/settings dialogs; 980px German and RTL
  Arabic layouts, reachable toolbar, sticky inspector and mode switching.
- Five existing M15 stability scenarios passed, including optimized
  renderer pixel equality, 10,000-layer virtualization, rename/search,
  recovery behavior, modal focus, all 13 locale titles and legacy input.
- Visual screenshots are archived from the actual successful test run.
  This is not exhaustive WCAG conformance, physical GPU or native UI QA.

RC4 version is distinct from RC3 (MSI ProductVersion 0.16.2). The native
matrix upgrades from the accepted RC3 Windows MSI, retains the existing
Linux migration check, and incorporates the previous macOS repair's
explicit internal ad-hoc signing config and strict resource-seal gates.
These changed native packaging gates require new CI evidence. Developer ID,
notarization, Windows signing and remaining distribution review stay open.
RC3's release manifest must not be reused for the RC4 bits.
