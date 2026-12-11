# Deployment Architecture Implementation Plan

**Goal:** Add a validated Deployment view and generate a CRM example for review.

**Architecture:** Extend architecture schema; build nested deployment groups and extract their absolute positions; reuse route and label checks and SVG/HTML output. Keep existing static views compatible.

**Spec:** ../specs/2026-12-11-deployment-architecture.md

- [x] Add schema and tests for environment, placement, parent/cycle rules and instance references.
- [x] Add reusable group title rendering and nested layout/edge offsets; add visible key.
- [x] Extend interview/tool documentation and integration tests.
- [x] Generate CRM deployment example, inspect Chrome output, run build/tests and review diff.

Verified: build passes, 76 tests pass, Deployment generation over MCP returns geometry_ok with no warnings, SVG XML/JSON and local documentation links parse. Chrome preview checked for straight connections, clear group headers, explicit CLI trigger and visible legend. Hosting placement is explicitly logical; no physical topology is inferred.

Review focus: group nesting and absolute edge coordinates, placement versus communication, trigger versus data connections, unknown physical topology, collision-free labels and headers, preserved static examples.
