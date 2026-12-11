# System Architecture Implementation Plan

> Execute tasks in order; user has authorized implementation and the review artifact.

**Goal:** Add Context/Container architecture generation and deliver one CRM Container example.

**Architecture:** Separate architecture schema and MCP tool, ELK compound layout with shared label/geometry checks, existing SVG/HTML renderer adapted to typed rectangular architecture elements.

**Tech Stack:** Existing TypeScript, Zod, ELK, MCP SDK and Vitest; no added dependencies.

**Spec:** ../specs/2026-12-11-system-architecture.md

## Tasks

- [x] Add schema/reference validation and focused tests for malformed IDs, boundary references, diagram levels and text escaping.
- [x] Add compound layout/export module and generate_system_architecture registration; verify labels, endpoints and boundaries.
- [x] Add third interview choice, Context/Container follow-up, README and stdio integration tests.
- [x] Generate CRM example through MCP, render in Chrome, inspect and refine; run build/full tests and review diff.

## Review result

- [x] Remove unnecessary automatic-port doglegs with geometry-checked endpoint alignment; regenerate and inspect the same CRM example.

Compound edges use their ELK `container` coordinate offset. Boundary titles and relationship labels avoid routes and boundary strokes. The example uses A3 portrait after a landscape density comparison. Inputs and vector exports are UTF-8; SVG text is escaped. Full suite and MCP integration checks cover both existing flowcharts and architecture. CRM source is a design specification, so the artifact is labeled as a preview.

## Review focus

Compound coordinate offsets, boundary header clearance, cross-boundary edge labels, unsafe filenames/text, stale or invented CRM topology. Preserve existing flowchart requests and tests. Commit only when requested.
