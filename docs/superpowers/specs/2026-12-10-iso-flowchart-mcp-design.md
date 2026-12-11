# Design Document: `iso-flowchart-mcp`

**Date:** 2026-12-10  
**Status:** Draft for Builder Check & User Approval  
**Target Workspace:** local project checkout (path intentionally omitted)

---

## 1. Intent & Why

The user needs a **global Model Context Protocol (MCP) server** (`iso-flowchart-mcp`) usable across all local AI clients (Antigravity, Gemini CLI, Claude Code, Claude Desktop) and across arbitrary projects for two recurring diagramming needs:

1. **Office Business Processes & SOPs (ISO 9001:2015 + ISO 5807:1985):** Cross-functional swimlane workflows with formal ISO 9001 Document Control Headers (Clause 7.5: Document ID, Title, Revision, Effective Date, Process Owner, Prepared/Reviewed/Approved by) and Process Metadata cards (Clause 4.4: Inputs, Outputs, Prerequisites/Resources, KPIs, Risks).
2. **Program & System Architecture Flowcharts (ISO 5807:1985 full spec):** Technical flowcharts covering all 5 official ISO 5807 chart types (`data_flowchart`, `program_flowchart`, `system_flowchart`, `program_network`, `system_resources`) using all 25 official symbols and Clause 10 conventions.

Previously, the user relied on `process-flow-diagram.skill v1.0.0.skill`, which required the LLM to manually guess SVG `(x, y)` coordinates, used generic rounded boxes instead of ISO 5807 symbols, lacked ISO validation, and used a multi-colored palette unsuitable for formal corporate SOPs. This MCP server eliminates manual coordinate guessing by performing deterministic ISO validation, topological layout, strictly orthogonal 90° routing, and Figma-editable vector SVG + self-contained HTML generation.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **100% ISO 5807:1985 Fidelity:** Support all 25 official symbols (10 Data, 7 Process, 4 Line, 4 Special) and Clause 10 conventions (text reading order, symbol identifier `10.1.4`, symbol descriptor `10.1.5`, striped detailed representation `10.1.6`, joining lines `10.2.1.4`, connectors `10.2.2`, multiple exits `10.3.1`, repetitive overlay `10.3.2`).
- **Clause 11 Validation:** Validate symbol compatibility per chart type plus structural rules (loop pairs, connector pairs, dangling edges, decision exits).
- **ISO 9001:2015 QMS Wrapper:** Document Control Header inside SVG (`g#layer-header`) and Process Metadata cards in HTML.
- **Strictly Orthogonal 90° Routing:** Every edge consists solely of horizontal and vertical segments with exact geometric port snapping (`<= 0.5px`) and zero collisions with non-incident nodes or labels.
- **Figma / Vector Editor Compatibility:** Standalone `.svg` with explicit inline presentation attributes, vector `<polygon>` arrowheads, semantic `<g id="...">` layer hierarchy, and zero Figma-breaking constructs.
- **Corporate-First Theming:** Restrained monochrome-first `corporate` theme as default for official company documents, `iso-monochrome` for formal audit printing, and `colorful` for personal/presentation use.
- **Self-Contained HTML Output:** Light-themed HTML wrapper with embedded SVG, optional ISO 9001 cards/legend, `@media print` styling, and collapsible `⋯` export toolbar (`Copy PNG`, `Download PNG`, `Download PDF`, `Download SVG`).
- **Global MCP Registration:** Idempotent registration script for Antigravity, Gemini CLI, Claude Code, and Claude Desktop.

### Non-Goals
- Real-time collaborative web editor.
- `.drawio`, `.vsdx`, or Mermaid export formats (the user explicitly selected Option A: HTML+SVG + Figma-editable SVG).
- Server-side headless browser PNG/PDF rendering inside the MCP process (keeps MCP startup fast with zero external binary dependencies; PNG/PDF export runs client-side in HTML via pinned SRI `html2canvas` + `jsPDF`).

### Anti-Goals
- Rainbow/multi-color boxes as the default for official corporate diagrams.
- Crooked/diagonal lines, lines cutting through shapes, or arrowheads detached from shape borders.
- SVG constructs that break Figma/Illustrator/Inkscape (`<foreignObject>`, `<marker>`, `<filter>`, CSS-class-only styling, `transform="rotate(...)"` on shapes or labels).
- Modifying, moving, or deleting the existing reference files (`International Standard ISO 5807-1985 (E) Flowchart.pdf`, `International Standard ISO 5807-1985 (OR) Flowchart.pdf`, `process-flow-diagram.skill v1.0.0.skill`).

---

## 3. Constraints

- **Runtime:** Windows local environment, Node.js v24+, npm, TypeScript compiled to ESM (`dist/`), zero external OS binaries required at runtime.
- **MCP Stdio Discipline:** Never write logs or debug output to `stdout`; all diagnostic logging must go to `stderr` so JSON-RPC over `stdio` is never corrupted.
- **Workspace Hygiene:** Keep existing root PDFs and `.skill` file untouched. Add `.gitignore` covering `node_modules/`, `dist/`, `spike/` (Our call: remove the throwaway `spike/` folder once the real implementation and test suite pass).
- **Figma SVG Compatibility Contract (Verified in Spike):**
  1. Explicit `xmlns="http://www.w3.org/2000/svg"`, integer `width`, `height`, and `viewBox="0 0 W H"`.
  2. Zero `<foreignObject>`, zero `<marker>`, zero `<filter>`, zero `<style>` class-dependent rules, zero `rotate(`.
  3. Explicit inline `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `font-family="Inter, Arial, sans-serif"`, `font-size`, `font-weight` on every primitive.
  4. Explicit `<polygon>` arrowheads computed from final segment direction; `<path>` endpoint pulled back `8px` so the stroke never pokes past the arrowhead tip.
  5. Semantic Figma layer tree: `g#layer-background`, `g#layer-header`, `g#layer-swimlanes` (with `g#swimlane-<id>`), `g#layer-edges` (with `g#edge-<id>`), `g#layer-nodes` (with `g#node-<id>`), `g#layer-annotations` (when annotations exist).

---

## 4. Approaches Considered & Spike Findings

### Evaluated Approaches
1. **TypeScript MCP + `elkjs` + Custom ISO 5807/9001 SVG/HTML Renderer (Selected — evolved into Hybrid Dual-Engine after spike):**
   - Combines `elkjs` (`layered` + `ORTHOGONAL`) with a deterministic Swimlane Grid + Orthogonal Channel Router for swimlane charts and pure `elkjs` for free/technical charts, paired with a custom Figma-safe SVG/HTML renderer.
2. **TypeScript MCP + Pure Custom Grid & Manhattan Router (Rejected):**
   - Good for simple linear SOPs, but brittle on arbitrary non-swimlane program/network graphs with complex cycles and multi-branching.
3. **Python FastMCP + Graphviz `splines=ortho` (Rejected):**
   - Graphviz `ortho` mode has well-known edge-label placement bugs, rigid subgraph swimlanes, messy SVG DOM for Figma, and requires an external Windows Graphviz installation.

### Spike Validation Findings (`spike/generate-prototype.mjs`)
- **Finding 1 (`elkjs` `INCLUDE_CHILDREN` Swimlane Limitation):** Testing `elkjs@0.12.2` with nested compound swimlanes and `elk.hierarchyHandling: "INCLUDE_CHILDREN"` proved that ELK routes cross-lane edges orthogonally, **but** ELK `layered` lays out connected compound swimlanes sequentially along the flow axis (`RIGHT` → side-by-side columns) rather than stacked vertically as horizontal swimlanes—even with `elk.partitioning.activate: true`.
- **Finding 2 (`0x0` Port Sizing):** Setting `width: 1, height: 1` on ELK `FIXED_POS` ports caused `1.12px` edge attachment offsets. Using `width: 0, height: 0` eliminates the offset (`0.00px`).
- **Resolution:** Adopt a **Hybrid Dual-Engine**:
  - **Engine A (Swimlane Mode):** `elkjs` Pass 1 topological column assignment + feedback-node compactness pass → Deterministic Horizontal/Vertical Swimlane Grid → Deterministic Orthogonal Channel Router.
  - **Engine B (Free/Technical Mode):** Pure `elkjs` (`layered`, `ORTHOGONAL`, `BRANDES_KOEPF`, `0x0 FIXED_POS` ports) + coordinate resolution + explicit `<polygon>` arrowheads + collision-free label placement.
- **User Verification:** The spike output (`spike/prototype.svg`) passed all 7 automated geometry/SVG checks, XML parsing, headless Chrome visual inspection, and was confirmed clean in Figma by the user, who also requested a restrained corporate monochrome-first default palette for official company use.

---

## 5. Detailed Architecture & Specifications

### 5.1 Project Structure
```text
MCP ISO 9001/
├── package.json
├── tsconfig.json
├── .gitignore
├── src/
│   ├── index.ts                  # MCP Server entry (stdio transport, tool registration)
│   ├── schema/
│   │   └── flowchart.ts          # Zod schemas & TypeScript types for FlowchartSpec & options
│   ├── iso/
│   │   ├── symbols.ts            # All 25 ISO 5807:1985 symbols, categories, descriptions
│   │   ├── matrix.ts             # Clause 11 compatibility matrix (5 ISO charts + business_process)
│   │   └── geometry.ts           # Exact SVG paths/polygons & W/E/N/S boundary ports per symbol
│   ├── validator/
│   │   └── validate.ts           # Structural, Clause 11, Clause 4-10, and ISO 9001 checks
│   ├── layout/
│   │   ├── elk-free.ts           # Engine B: pure elkjs layered+ORTHOGONAL for non-swimlane charts
│   │   ├── swimlane-grid.ts      # Engine A Pass 1-2: ELK column pass + deterministic swimlane grid
│   │   ├── channel-router.ts     # Engine A Pass 3: orthogonal corridor router + label placement
│   │   └── verify-geometry.ts    # Post-layout assertions (ortho, port snap, collisions)
│   ├── themes/
│   │   └── presets.ts            # corporate (default), iso-monochrome, colorful, custom overrides
│   ├── renderer/
│   │   ├── svg.ts                # Figma-safe standalone SVG generator
│   │   └── html.ts               # Self-contained HTML wrapper + ISO 9001 cards + export toolbar
│   └── templates/
│       └── presets.ts            # 6 ready-to-customize FlowchartSpec templates
├── scripts/
│   └── register-global-mcp.mjs   # Safe idempotent global MCP config installer with backups
└── tests/
    ├── symbols.test.ts
    ├── validator.test.ts
    ├── layout-swimlane.test.ts
    ├── layout-free.test.ts
    ├── renderer-figma.test.ts
    └── mcp-e2e.test.ts
```

### 5.2 MCP Tool Surface (4 Tools, Zod-Validated)

1. **`list_iso_symbols`**
   - Input: `{ chart_type?: ChartType }`
   - Output: JSON list of matching ISO 5807:1985 symbols (`clause`, `key`, `name`, `category`, `description`, `allowed_chart_types`), available `theme` presets (`corporate`, `iso-monochrome`, `colorful`), and supported `iso9001` metadata fields.
2. **`validate_flowchart`**
   - Input: `{ spec: FlowchartSpec, strict_iso?: boolean }` (default `strict_iso: false`)
   - Output: `{ valid: boolean, errors: ValidationIssue[], warnings: ValidationIssue[], summary: { node_count, edge_count, swimlane_count, chart_type } }`, where each `ValidationIssue` has `{ code, severity, clause, message, target_id? }`.
3. **`generate_flowchart`**
   - Input:
     - `spec: FlowchartSpec`
     - `theme?: "corporate" | "iso-monochrome" | "colorful"` (default: `"corporate"`)
     - `custom_theme?: { accent?: string, stroke?: string, text?: string, background?: string, font_family?: string }`
     - `output_format?: "both" | "svg" | "html"` (default: `"both"`)
     - `page_size?: "auto" | "A4-landscape" | "A4-portrait" | "A3-landscape" | "A3-portrait" | "F4-landscape" | "F4-portrait"` (default: `"auto"`)
     - `output_dir?: string` (if provided, writes `<filename>.svg` and/or `<filename>.html`; creates dir if needed)
     - `filename?: string` (default: slugified `spec.iso9001?.doc_id` or `spec.title` or `"flowchart"`)
     - `return_inline?: boolean` (default: `false` when `output_dir` is provided, `true` when `output_dir` is omitted — avoids flooding LLM context with large SVG/HTML strings when files are written to disk)
     - `strict_iso?: boolean` (default: `false`; when `true`, Clause 11 incompatibilities and unpaired connectors become hard errors)
     - `show_iso_codes?: boolean` (default: `false` when `chart_type === "business_process"`, `true` for the 5 technical ISO 5807 chart types)
   - Execution flow: Validate `spec` → if hard errors exist, return structured error response without writing files → Run Engine A (if `swimlanes?.length > 0`) or Engine B → Run `verify-geometry` sanity check (with 1 automatic spacing/corridor fallback pass if a collision is detected; if violations persist, abort when `strict_iso: true` or return best-effort output with `geometry_ok: false` and `geometry_warnings[]` when `strict_iso: false`) *(Our call)* → Resolve `page_size` metadata & density check → Render SVG and/or HTML → Write files if `output_dir` provided → Return `{ valid, warnings, geometry_ok, geometry_warnings, files_written, dimensions: { width, height, page_size, width_mm, height_mm, scale_factor }, svg?, html? }`.
4. **`get_flowchart_template`**
   - Input: `{ template: "iso9001_sop_swimlane" | "program_flowchart" | "system_flowchart" | "data_flowchart" | "program_network" | "system_resources" }`
   - Output: A complete, valid `FlowchartSpec` JSON example ready to customize and pass to `generate_flowchart`.

### 5.3 Input Schema (`FlowchartSpec`)
- `chart_type`: `"business_process" | "data_flowchart" | "program_flowchart" | "system_flowchart" | "program_network" | "system_resources"`
- `title`: `string`
- `direction?`: `"RIGHT" | "DOWN"` (default `"RIGHT"`)
- `swimlanes?`: `Array<{ id: string, title: string, role?: string }>` (optional; when present, triggers Engine A)
- `swimlane_orientation?`: `"horizontal" | "vertical"` (default `"horizontal"`)
- `iso9001?`: `{ doc_id?, title?, subtitle?, revision?, effective_date?, process_owner?, department?, prepared_by?, reviewed_by?, approved_by?, inputs?: string[], outputs?: string[], prerequisites?: string[], kpis?: string[], risks?: string[], references?: string[] }`
- `nodes`: `Array<{ id: string, symbol: IsoSymbolKey, label: string, sublabel?: string, swimlane?: string, identifier?: string, descriptor?: string, media_role?: "input" | "output", detailed_ref?: string, repetitive?: boolean, overlay_labels?: string[], width?: number, height?: number }>`
- `edges`: `Array<{ id?: string, source: string, target: string, label?: string, line_style?: "solid" | "control_transfer" | "communication_link" | "dashed", kind?: "normal" | "yes" | "no" | "loop" | "exception", source_side?: "N" | "S" | "E" | "W", target_side?: "N" | "S" | "E" | "W" }>`
- `annotations?`: `Array<{ id: string, text: string, target_ids: string[] }>` (Clause 9.4.3). *(Our call: `spec.annotations[]` is canonical; if a caller puts `symbol: "annotation"` in `nodes[]` with incident edges, the preprocessor extracts its connected node IDs into `annotations[]` automatically, or emits a validation error if it has no edges.)*

### 5.4 Complete ISO 5807:1985 Symbol Catalog (25 Symbols) & Port Geometry

Every symbol has exact SVG vector geometry (no CSS transforms) and exact `0x0` W/E/N/S boundary ports:

| Clause | Key | Name | Category | Default Size | Shape & Exact Boundary Ports |
|---|---|---|---|---|---|
| 9.1.1.1 | `data` | Data (Basic) | Data | `168x72` | Parallelogram slanted `16px` right at top. Ports: W `(8, h/2)`, E `(w-8, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.1.1.2 | `stored_data` | Stored data (Basic) | Data | `168x72` | Left convex arc (`r=h/2`), right concave arc (`rx=14`). Ports: W `(0, h/2)`, E `(w-14, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.1.2.1 | `internal_storage` | Internal storage | Data | `160x72` | Rectangle with vertical divider at `x=20` & horizontal divider at `y=16`. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.1.2.2 | `sequential_storage` | Sequential access storage | Data | `100x80` | Circle (`r=34`) + horizontal bottom-right tail to `x=w`. Ports: W `(cx-r, cy)`, E `(cx+r, cy)`, N `(cx, cy-r)`, S `(cx, h)` |
| 9.1.2.3 | `direct_storage` | Direct access storage | Data | `160x76` | Horizontal cylinder (right ellipse `rx=12`). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.1.2.4 | `document` | Document | Data | `168x76` | Rectangle with S-wave bottom (`amp=8`). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h-4)` |
| 9.1.2.5 | `manual_input` | Manual input | Data | `168x72` | Sloped top from `(0, 16)` to `(w, 0)`. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 8)`, S `(w/2, h)` |
| 9.1.2.6 | `card` | Card | Data | `160x72` | Rectangle with top-left `18x18` chamfer. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.1.2.7 | `punched_tape` | Punched tape | Data | `168x72` | Wavy top & bottom (`amp=6`). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 3)`, S `(w/2, h-3)` |
| 9.1.2.8 | `display` | Display | Data | `168x72` | Left pointed `<` (`20px` nose), right convex arc. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.1 | `process` | Process (Basic) | Process | `168x72` | Crisp rectangle (`rx=4`). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.2.1 | `predefined_process` | Predefined process | Process | `168x72` | Rectangle with vertical inner bars at `x=14` and `x=w-14`. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.2.2 | `manual_operation` | Manual operation | Process | `168x72` | Inverted trapezoid (bottom inset `14px` each side). Ports: W `(7, h/2)`, E `(w-7, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.2.3 | `preparation` | Preparation | Process | `168x72` | Horizontal hexagon (`18px` side points). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.2.4 | `decision` | Decision | Process | `144x88` | Explicit `<polygon>` diamond. Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.2.2.5 | `parallel_mode` | Parallel mode | Process | `180x14` (`DOWN`) / `14x180` (`RIGHT`) | Two parallel bars (`6px` apart) **perpendicular** to flow direction (horizontal bars for `DOWN` flow, vertical bars for `RIGHT` flow, per ISO 5807 Clause 9.2.2.5). Multiple incident edges distribute evenly along the entry/exit face (`i / (count + 1)`). *(Our call)* |
| 9.2.2.6 | `loop_start` / `loop_end` | Loop limit | Process | `168x64` | Top-chamfered pentagon/hexagon (`loop_start`) & bottom-chamfered (`loop_end`) with matching loop identifier. Ports: W/E/N/S on box edges. |
| 9.3.1 | `line` *(edge)* | Line (Basic) | Line | — | Solid orthogonal path + `<polygon>` arrowhead. |
| 9.3.2.1 | `control_transfer` *(edge)* | Control transfer | Line | — | Unfilled right-pointing triangle with a vertical left side and two diagonal sides meeting at the right vertex, per ISO 5807:1985 Clause 9.3.2.1. |
| 9.3.2.2 | `communication_link` *(edge)* | Communication link | Line | — | Orthogonal path with jagged telecommunication link glyph at midpoint. |
| 9.3.2.3 | `dashed` *(edge)* | Dashed line | Line | — | Orthogonal path with `stroke-dasharray="6,4"`. |
| 9.4.1 | `connector` | Connector | Special | `44x44` | Circle (`r=22`) containing unique identifier (`A`, `1`, `λ1`). Ports: W/E/N/S on circle perimeter. |
| 9.4.2 | `terminator` | Terminator | Special | `116x44` | Pill (`rx=22`). Ports: W `(0, h/2)`, E `(w, h/2)`, N `(w/2, 0)`, S `(w/2, h)` |
| 9.4.3 | `annotation` | Annotation | Special | auto | Open bracket `[` connected by dashed line to target node(s) or group bounding box. |
| 9.4.4 | `ellipsis` | Ellipsis | Special | `60x36` | Three evenly spaced solid dots (`r=3.5`) inline between flow lines. |

*(Our call: `9.2.2.6 Loop limit` is exposed as `loop_start` and `loop_end` keys in the schema so users/LLMs can specify both halves unambiguously while counting as the 17th/25th ISO 5807 symbol family.)*

### 5.5 Clause 10 Conventions Supported
- **10.1.3 Text Reading Order:** Multi-line `<text>` + `<tspan>` centered inside symbols, wrapped to fit width, always left-to-right and top-to-bottom.
- **10.1.4 Symbol Identifier:** Optional `identifier` placed above-left of symbol (`x, y - 6`).
- **10.1.5 Symbol Descriptor:** Optional `descriptor` placed above-right (`x + w, y - 6`) by default/output, or bottom-right (`x + w, y + h + 14`) when `media_role === "input"`.
- **10.1.6 Detailed Representation (Striped Symbol):** When `detailed_ref` is set on a Process/Data node, draws an internal horizontal stripe `16px` below the top edge with `detailed_ref` centered in the top band.
- **10.3.2 Repetitive Representation:** When `repetitive: true` or `overlay_labels` is set, renders 3 offset stacked copies (back-to-front) with `6px` X/Y offsets.

### 5.6 ISO 5807 Clause 11 Compatibility Matrix & Validator Rules

| Symbol | `data_flowchart` | `program_flowchart` | `system_flowchart` | `program_network` | `system_resources` | `business_process` |
|---|---|---|---|---|---|---|
| Data (`data`, `stored_data`, `internal_storage`, `sequential_storage`, `direct_storage`, `document`, `manual_input`, `card`, `punched_tape`, `display`) | Yes | No | Yes | Yes | Yes | Practical subset* |
| `process` | Yes | Yes | Yes | Yes | Yes | Yes |
| `predefined_process`, `manual_operation`, `parallel_mode` | Yes | Yes | Yes | Yes | No | Yes |
| `preparation`, `decision` | No | Yes | Yes | No | No | Yes |
| `loop_start` / `loop_end` | No | Yes | No | No | No | Optional (warn) |
| `control_transfer` line | No | Yes | Yes | Yes | Yes | Yes |
| `communication_link` line | Yes | No | Yes | Yes | Yes | Yes |
| `line`, `dashed`, `connector`, `terminator`, `annotation`, `ellipsis` | Yes | Yes | Yes | Yes | Yes | Yes |

*\*In `business_process` (ISO 9001 hybrid mode), `document`, `data`, `stored_data`, `direct_storage`, `manual_input`, `display` are allowed cleanly without warnings; legacy punched-media (`card`, `punched_tape`, `sequential_storage`) emit a gentle warning.*

**Validation Severity:**
- **Hard Errors (always fail):** Unknown `symbol` key, duplicate `node.id`, dangling `edge.source`/`edge.target` or `annotation.target_ids`, unknown `swimlane` reference, `annotation` node in `nodes[]` with zero edges, `loop_start` without matching `loop_end` (paired by `node.identifier` if set, else trimmed `node.label`; per ISO 5807 Clause 9.2.2.6, `loop_start`/`loop_end` are linear loop-boundary symbols and do not require an explicit loop-back edge). *(Our call)*
- **Strict-Mode Errors (`strict_iso: true` -> Error; `strict_iso: false` -> Warning):** Clause 11 matrix incompatibility, `connector` without matching partner (paired by `node.identifier` if set, else trimmed `node.label`; supports both 1:1 and N:1 where >=1 incoming-only out-connectors match 1 outgoing-only in-connector) *(Our call)*, `data_flowchart` process not preceded/followed by data symbol (Clause 4).
- **Warnings (advisory):** `decision` with `< 2` outgoing edges or unlabeled exits (Clause 10.3.1.2), missing ISO 9001 `doc_id` / `process_owner` / `approved_by` on `business_process` charts, conflicting `direction` vs `swimlane_orientation` (normalized to `swimlane_orientation`).

### 5.7 Theme System (Corporate-First Default)

1. **`corporate` (Default — Resmi Perusahaan):**
   - **Philosophy:** Monochrome-first, formal, audit-ready, zero rainbow distraction.
   - **Canvas:** `#FFFFFF` background.
   - **Header & Terminators:** `#F1F5F9` fill, `#1E3A5F` (corporate navy-slate) `1.75px` stroke, `#0F172A` text.
   - **All Standard Nodes (Process, Manual Op, Decision, Data, Document, Storage, etc.):** `#FFFFFF` fill, `#1E293B` `1.75px` stroke, `#0F172A` text. Shapes remain instantly distinguishable by their ISO 5807 geometry rather than loud colors.
   - **Swimlanes:** Alternating `#FFFFFF` / `#F8FAFC` rows, `#EEF2F6` label column, `#CBD5E1` `1.5px` borders, `#1E293B` lane titles.
   - **Edges:** `#334155` `1.75px` orthogonal paths + arrowheads; loop-back dashed `#1E3A5F`; exception dashed `#64748B`. Edge labels: `#FFFFFF` pill with `#94A3B8` border and `#0F172A` text.
2. **`iso-monochrome` (Cetak Formal / Audit ISO 5807):**
   - Pure `#FFFFFF` fills, `#000000` strokes & text, `#000000` arrows, `#F8FAFC` subtle header/lane-label shading only.
3. **`colorful` (Keperluan Pribadi / Presentasi Visual):**
   - Desaturated corporate-pastel fills & strokes per category (Terminator `#E8F4FB`/`#1A8DB5`, Manual Op `#EAF5EE`/`#2D8B57`, Process `#EEF2FF`/`#3B5BDB`, Decision `#FDE9EC`/`#C03A4A`, Data/Doc `#FEF7E8`/`#C4891A`, Storage `#EEE8F8`/`#7B4FBF`).
4. **`custom_theme`:** Optional override object `{ accent, stroke, text, background, font_family }` layered onto the selected preset.

### 5.8 Dual Layout Engine Details

- **Engine A (`swimlanes` present):**
  - Supports `swimlane_orientation: "horizontal"` (default, L→R flow, lanes stacked vertically with horizontal left label column `140px`) and `"vertical"` (T→B flow, lanes side-by-side with top label bar `48px`). If a caller passes a conflicting `direction` (e.g. `horizontal` + `DOWN`), `swimlane_orientation` takes precedence and the validator emits a warning *(Our call)*.
  - Pass 1: Flat `elkjs` (`layered`, `cycleBreaking.strategy: "MODEL_ORDER"`) assigns topological columns (`horizontal`) or rows (`vertical`), plus feedback-node compactness refinement.
  - Pass 2: Deterministic Swimlane Grid aligns all nodes in the same row/column to exact shared centerlines (`cy` in horizontal, `cx` in vertical) so straight flows have `0px` micro-jogs.
  - Pass 3: Deterministic Orthogonal Channel Router routes same-line direct segments, adjacent-column Z-elbows, unblocked Decision L-elbows, and corridor-tracked loop-backs (`14px` parallel track spacing) guaranteed not to intersect non-incident nodes. Label placement tests candidate positions along segments and picks the clearest spot free of node and label collisions.
- **Engine B (no `swimlanes`):**
  - Uses `elkjs` (`layered`, `ORTHOGONAL`, `BRANDES_KOEPF`, `direction`, `0x0 FIXED_POS` boundary ports).
  - Recursively resolves coordinates, attaches explicit `<polygon>` arrowheads (with `8px` path pullback), and runs collision-free edge label placement.
  - Positions `9.4.3 Annotation` brackets cleanly adjacent to their target node(s) outside the main flow, linked by orthogonal dashed lines.
- **Post-Layout Geometry Verifier (`verify-geometry.ts`):**
  - Runs on every generated diagram before returning: verifies strict orthogonality, port snap `<= 0.5px`, zero node overlaps, zero edge-through-node collisions, zero swimlane overlaps, and zero forbidden Figma SVG constructs.

### 5.9 HTML Output & Export Toolbar
- Self-contained `.html` embedding the exact SVG, optional ISO 9001 bottom metadata cards (Inputs/Outputs, Prerequisites/Resources, KPIs/Risks, Sign-off table) and compact ISO symbol legend.
- `@media print` stylesheet (hides `.toolbar`, sets clean page margins).
- Collapsible `⋯` toolbar in top-right header with 4 actions:
  - `Copy PNG` (clipboard, scale 2)
  - `Download PNG` (scale 2)
  - `Download PDF` (1-page fitted PDF)
  - `Download SVG` (100% offline Blob download of the exact Figma-ready SVG)
- Uses the pinned SRI-verified `html2canvas@1.4.1` and `jspdf@2.5.2` CDN scripts from `process-flow-diagram.skill`.

#### Paper / Sheet Size (`page_size`)
- **Physical dimensions (mm) & 96-DPI reference canvas (`10mm` print margin):**
  - `A4-landscape`: `297 x 210 mm` (`1123 x 794 px`) — ideal default for standard corporate SOPs / horizontal swimlanes (4–7 steps, 2–4 lanes).
  - `A4-portrait`: `210 x 297 mm` (`794 x 1123 px`) — ideal for vertical swimlanes (2–4 columns) or top-to-bottom Program Flowcharts.
  - `A3-landscape`: `420 x 297 mm` (`1587 x 1123 px`) — ideal for complex multi-department Bispro (8–14 steps, 4–7 lanes) or large System/Network Architecture diagrams.
  - `A3-portrait`: `297 x 420 mm` (`1123 x 1587 px`).
  - `F4-landscape`: `330 x 215 mm` (`1247 x 813 px`) & `F4-portrait`: `215 x 330 mm` (`813 x 1247 px`) — Indonesian Folio/F4 office standard.
  - `auto` *(default)*: SVG canvas fits content naturally with crisp readable typography; HTML `@page` and `jsPDF` auto-pick `A4-portrait` when `height > width * 1.15`, `A4-landscape` when `width <= 1350`, and `A3-landscape` when `width > 1350`.
- **Advisory density check:** When an explicit paper size would require scaling below `0.62` to fit within printable margins (`width - 20mm`, `height - 20mm` at 96 DPI), emit a `PAGE_DENSITY_WARNING` recommending `A3-landscape` or splitting with ISO 5807 `9.4.1` connectors.
- **Wiring:** Return resolved `{ page_size, width_mm, height_mm, scale_factor }` in `generate_flowchart`'s `dimensions` metadata and wire `@page { size: <W>mm <H>mm; margin: 10mm; }` + `jsPDF({ orientation, unit: "mm", format: [W, H] })` in `src/renderer/html.ts`.

### 5.10 Global MCP Registration
- `scripts/register-global-mcp.mjs` resolves supported client configuration locations from the current user environment at install time.
- Existing MCP entries are preserved; existing configuration files are backed up before changes.

---

## 6. Verification Strategy

Automated `vitest` suite covering:
1. All 25 ISO 5807 symbols render valid SVG primitives with exact `0x0` W/E/N/S boundary ports.
2. Validator catches structural errors, Clause 11 violations in strict vs lenient mode, unpaired loops/connectors, and ISO 9001 warnings.
3. Engine A (horizontal & vertical swimlanes, multi-subrow, decision branches, loop-backs) and Engine B (all 5 ISO 5807 chart types, parallel sync bar, annotations) pass all `verify-geometry` invariants.
4. All 3 themes (`corporate`, `iso-monochrome`, `colorful`) produce valid XML with zero Figma-forbidden constructs (`<foreignObject>`, `<marker>`, `<filter>`, `<style>`, `rotate(`).
5. End-to-end MCP stdio smoke test spawning `dist/index.js` and calling `list_iso_symbols`, `validate_flowchart`, `get_flowchart_template`, and `generate_flowchart`.

---

## 7. What's Left to the Builder

- Exact TypeScript module/helper decomposition inside `src/layout/` and `src/iso/`.
- Exact `tsconfig.json` compiler options and `package.json` scripts (`build`, `test`, `register`).
- CSS polish for HTML metadata cards and legend layout.
- Specific test fixture contents in `tests/`.
