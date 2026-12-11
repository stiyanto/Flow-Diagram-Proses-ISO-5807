# README Procurement Process Example

## Purpose

Replace the tiny purchase approval illustration with a clearly labeled dummy procure-to-pay process package that demonstrates corporate swimlanes, ISO 5807 symbols, decision outcomes, document outputs, and orthogonal routing.

## Scope

- One end-to-end overview plus three focused phase maps, each with input JSON and MCP-generated SVG/HTML.
- Use fictional roles, document IDs, organizations, and data; label all maps as illustrative, not as an approved company procedure or compliance claim.
- Cover request and budget authorization, procurement review and sourcing, purchase order, goods receipt/inspection, invoice matching, discrepancy handling, and payment across focused maps.
- Use the corporate theme. Do not change renderer/layout behavior, add dependencies, or modify ISO/skill reference files.

## Acceptance criteria

- Each detailed phase generated in strict mode returns `valid: true`, `geometry_ok: true`, and no validation or geometry warnings.
- Detailed phase maps fit A3 without a density warning.
- The README embeds the overview SVG and links to each detailed SVG, source JSON, and printable HTML.
- All JSON parses and SVG files are well-formed XML; the sample is clearly marked as dummy data.
