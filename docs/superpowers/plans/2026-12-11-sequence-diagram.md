# Sequence Diagram Implementation Plan

**Goal:** Add a basic UML-inspired Sequence generator and deliver one CRM submission trace.

**Architecture:** Dedicated schema/trace validation, deterministic column/row geometry, SVG renderer with editable groups, shared theme and HTML export, new MCP tool and interview choice.

**Spec:** ../specs/2026-12-11-sequence-diagram.md

- [x] Define trace schema and focused semantic validation tests.
- [x] Add deterministic layout, geometry checks, message glyphs and legend.
- [x] Register tool and Sequence intake; verify through stdio and update documentation.
- [x] Generate CRM artifact, inspect browser preview, run build/full tests and XML/link/diff checks.

Verified: build succeeds and 89 tests pass. Stdio test confirms Sequence intake, generation, SVG/HTML and contained filenames. Semantic tests reject unmatched/misdirected replies and continuation by a blocked caller. Geometry tests detect detached endpoints and label/arrow collisions. Final CRM artifact generated with geometry_ok/no warnings, SVG XML and JSON parsed, local links checked, Chrome preview inspected. Example uses synchronous queue adapter acknowledgement; actual background email delivery is outside the scenario.

Review focus: synchronous reply pairing, no fake email delivery promise, queue adapter versus infrastructure, timeline ordering versus elapsed time, label clearance, vector/text/path safety, compatibility of earlier diagram types.
