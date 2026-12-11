# Plan: README Procurement Process Example

1. Make `examples/purchase-approval.json` a concise end-to-end overview of a fictional procure-to-pay process.
2. Add three detailed phase inputs under `examples/`: request/authorization, sourcing/purchase order, and receiving/payment. Include role lanes, ISO symbols, decision outcomes, and limited feedback paths.
3. Generate SVG and HTML for all four maps through local MCP `generate_flowchart` using strict ISO validation and the corporate theme.
4. Inspect every MCP validation and geometry result. Adjust detailed maps until they fit A3 without density warnings; do not conceal warnings.
5. Update README to embed the overview and link each detailed SVG, HTML, and JSON input.
6. Parse all JSON and SVG files locally, check README asset links and `git diff --check`, then report exact verification results. No commit or push.
