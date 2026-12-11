# Component Architecture Implementation Plan

**Goal:** Add Component view and generate a scoped CRM example.

**Architecture:** Extend schema/intake, reuse compound boundary layout and geometry checks, explicitly label a container boundary and in-process dependencies.

**Spec:** ../specs/2026-12-11-component-architecture.md

- [x] Create a CRM input and tests that fail before the new level exists.
- [x] Validate single-container scope, component membership and descriptive technologies; adapt group labels/key and intake.
- [x] Add stdio generation test and user documentation.
- [x] Generate, inspect and refine the example; run build/full tests, XML/link verification and diff review.

Verified: build and 81 tests pass. New component tests were first observed failing for the unsupported level. Final example generated via MCP with geometry_ok and no warnings, parsed as SVG XML/JSON, linked documentation checked, and Chrome preview inspected. Component corridors are separated by 24px; a redundant multi-corridor route was reduced while preserving attachment points and global geometry. Diagram names are conceptual responsibility groups, not verified CRM class names.

Review focus: component versus independent service, scope of one container, static dependency versus chronology, customer-data boundaries, path/text escaping, no unsupported CRM class-name claims, readable labels and geometry.
