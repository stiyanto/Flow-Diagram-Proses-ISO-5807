# `iso-flowchart-mcp` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and globally register a TypeScript MCP server (`iso-flowchart-mcp`) that validates ISO 5807:1985 & ISO 9001:2015 flowcharts, computes strictly orthogonal 90° layouts (swimlane and free/technical modes), renders Figma-ready `.svg` + self-contained `.html` files, and installs into local AI clients.

**Architecture:** Dual-engine layout (`elkjs` topological column pass + deterministic Swimlane Grid + Orthogonal Channel Router for swimlanes; `elkjs` `layered` + `ORTHOGONAL` + `0x0 FIXED_POS` ports for free/technical charts) feeding a Figma-safe SVG/HTML renderer with corporate monochrome-first default theming and `@modelcontextprotocol/sdk` stdio transport.

**Tech Stack:** Node.js v24+, TypeScript (ESM), `@modelcontextprotocol/sdk` (`^1.32.2`), `elkjs` (`^0.12.2`), `zod`, `vitest`.

**Spec:** `docs/superpowers/specs/2026-12-10-iso-flowchart-mcp-design.md`

## Global Constraints

- Windows local environment, Node.js v24+, TypeScript compiled to ESM (`dist/`), zero external OS binaries required at runtime.
- Never write logs or debug output to `stdout`; all diagnostic logging must go to `stderr` so MCP `stdio` JSON-RPC is never corrupted.
- Keep existing root files (`International Standard ISO 5807-1985 (E) Flowchart.pdf`, `International Standard ISO 5807-1985 (OR) Flowchart.pdf`, `process-flow-diagram.skill v1.0.0.skill`) untouched.
- Figma SVG contract: explicit `xmlns="http://www.w3.org/2000/svg"`, integer `width`/`height`/`viewBox`, explicit inline presentation attributes on every primitive, explicit `<polygon>` arrowheads with `<path>` pulled back `8px`, semantic `<g id="...">` layer hierarchy, and zero `<foreignObject>`, `<marker>`, `<filter>`, `<style>`, or `rotate(`.
- Default theme is `corporate` (monochrome-first `#FFFFFF` nodes, `#1E293B` strokes, `#F1F5F9`/`#1E3A5F` header & terminators); `iso-monochrome` and `colorful` are explicit presets.

## Review Focus

1. **Long multi-line labels inside narrow non-rectangular shapes (`decision`, `manual_operation`, `data`, `display`)**: labels must wrap into `<tspan>` lines within safe inner bounds without overflowing shape edges (pinned in Task 2 & Task 6).
2. **Dense swimlane cell (2+ nodes in same `(lane, col)`) + multiple cross-lane edges sharing a corridor**: parallel track spacing (`14px`) must prevent overlapping edge segments (pinned in Task 4).
3. **XML special characters (`&`, `<`, `>`, `"`, `'`) in SOP titles, Doc IDs, node/edge labels, and annotations**: both `.svg` and `.html` must escape cleanly and parse as valid XML with zero XSS/parse errors (pinned in Task 6).
4. **`symbol: "annotation"` placed inside `nodes[]` & conflicting `swimlane_orientation` + `direction`**: `annotation` with edges auto-normalizes into `annotations[]`, `annotation` with 0 edges fails validation, and conflicting `direction` normalizes to `swimlane_orientation` with an advisory warning (pinned in Task 3).
5. **`register-global-mcp.mjs` config merging & backups**: must preserve all existing `mcpServers` entries, create `.bak` backups, and handle missing target config files gracefully without corrupting JSON (pinned in Task 7).

---

### Task 1: Project Scaffolding, Zod Schemas, ISO 5807 25-Symbol Catalog & Clause 11 Matrix

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`
- Create: `src/schema/flowchart.ts`
- Create: `src/iso/symbols.ts`
- Create: `src/iso/matrix.ts`
- Test: `tests/symbols.test.ts`

**Interfaces:**
- Consumes: none (foundation task).
- Produces:
  - `src/schema/flowchart.ts`: `IsoSymbolKeySchema`, `ChartTypeSchema`, `PageSizeSchema`, `ThemeNameSchema`, `TemplateNameSchema`, `CustomThemeSchema`, `FlowchartSpecSchema`, `GenerateOptionsSchema`, exported TS types (`IsoSymbolKey`, `ChartType`, `PageSize`, `ThemeName`, `TemplateName`, `CustomTheme`, `FlowchartSpec`, `FlowchartNode`, `FlowchartEdge`, `GenerateOptions`).
  - `src/iso/symbols.ts`: `ISO_SYMBOLS: Record<IsoSymbolKey, IsoSymbolDef>`, `listIsoSymbols(chartType?: ChartType): IsoSymbolDef[]`.
  - `src/iso/matrix.ts`: `CLAUSE_11_MATRIX`, `isSymbolAllowed(symbol: IsoSymbolKey, chartType: ChartType): "yes" | "no" | "warn"`.

- [ ] **Step 1: Initialize git repo (if absent), `.gitignore`, `package.json`, `tsconfig.json`, `vitest.config.ts`, and install deps**

Create `.gitignore` ignoring `node_modules/`, `dist/`, `spike/`, `*.pdf`, `*.skill` so reference PDFs/skill stay untouched and untracked. Create `package.json` (`"type": "module"`, `"main": "dist/index.js"`, scripts `build`, `test`, `register`), `tsconfig.json` (`NodeNext`, `strict: true`, `outDir: "dist"`, `rootDir: "src"`), and `vitest.config.ts`. Install `elkjs`, `@modelcontextprotocol/sdk`, `zod` and devDeps `typescript`, `vitest`, `@types/node`.

- [ ] **Step 2: Write the failing test `tests/symbols.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { ISO_SYMBOLS, listIsoSymbols } from '../src/iso/symbols.js';
import { isSymbolAllowed } from '../src/iso/matrix.js';
import { FlowchartSpecSchema, GenerateOptionsSchema } from '../src/schema/flowchart.js';

describe('ISO 5807 catalog & schemas', () => {
  it('registers all 25 ISO 5807 symbol definitions (including loop_start/loop_end)', () => {
    const keys = Object.keys(ISO_SYMBOLS);
    expect(keys.length).toBeGreaterThanOrEqual(25);
    expect(ISO_SYMBOLS.decision.clause).toBe('9.2.2.4');
    expect(ISO_SYMBOLS.terminator.clause).toBe('9.4.2');
    expect(ISO_SYMBOLS.parallel_mode.clause).toBe('9.2.2.5');
  });

  it('enforces Clause 11 matrix compatibility per chart type', () => {
    expect(isSymbolAllowed('decision', 'program_flowchart')).toBe('yes');
    expect(isSymbolAllowed('decision', 'data_flowchart')).toBe('no');
    expect(isSymbolAllowed('document', 'program_flowchart')).toBe('no');
    expect(isSymbolAllowed('document', 'business_process')).toBe('yes');
    expect(isSymbolAllowed('card', 'business_process')).toBe('warn');
  });

  it('defaults theme to corporate and page_size to auto', () => {
    const opts = GenerateOptionsSchema.parse({});
    expect(opts.theme).toBe('corporate');
    expect(opts.page_size).toBe('auto');
    expect(opts.output_format).toBe('both');
  });

  it('parses minimal valid FlowchartSpec', () => {
    const parsed = FlowchartSpecSchema.parse({
      chart_type: 'business_process',
      title: 'SOP-01',
      nodes: [{ id: 'a', symbol: 'terminator', label: 'Mulai' }],
      edges: [],
    });
    expect(parsed.direction).toBe('RIGHT');
    expect(listIsoSymbols('program_flowchart').some((s) => s.key === 'loop_start')).toBe(true);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/symbols.test.ts`
Expected: FAIL (cannot find modules `../src/iso/symbols.js`, `../src/iso/matrix.js`, `../src/schema/flowchart.js`).

- [ ] **Step 4: Implement `src/schema/flowchart.ts`, `src/iso/symbols.ts`, and `src/iso/matrix.ts`**

Define all Zod schemas in `src/schema/flowchart.ts` matching Section 5.2 & 5.3 of the spec; populate all 25 ISO 5807 symbols (10 Data, 7 Process with `loop_start`/`loop_end`, 4 Line, 4 Special) in `src/iso/symbols.ts`; implement the Clause 11 matrix in `src/iso/matrix.ts`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/symbols.test.ts`
Expected: PASS (4 passed).

- [ ] **Step 6: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json vitest.config.ts src/schema/flowchart.ts src/iso/symbols.ts src/iso/matrix.ts tests/symbols.test.ts
git commit -m "feat: scaffold project, Zod schemas, ISO 5807 catalog, and Clause 11 matrix"
```

---

### Task 2: Exact Symbol Geometry, `0x0` Boundary Ports & Theme Presets

**Files:**
- Create: `src/iso/geometry.ts`
- Create: `src/themes/presets.ts`
- Test: `tests/geometry-themes.test.ts`

**Interfaces:**
- Consumes: `IsoSymbolKey`, `ThemeName`, `CustomTheme` from `src/schema/flowchart.js`.
- Produces:
  - `src/iso/geometry.ts`: `getDefaultSize(symbol: IsoSymbolKey, direction?: "RIGHT" | "DOWN"): { width: number; height: number }`, `getSymbolPorts(symbol: IsoSymbolKey, x: number, y: number, w: number, h: number, direction?: "RIGHT" | "DOWN"): Record<"N" | "S" | "E" | "W", { x: number; y: number }>`, `wrapLabelLines(text: string, maxWidthPx: number, fontSize?: number): string[]`, `renderSymbolShape(symbol: IsoSymbolKey, x: number, y: number, w: number, h: number, style: NodeThemeStyle, direction?: "RIGHT" | "DOWN"): string`.
  - `src/themes/presets.ts`: `resolveTheme(theme: ThemeName, custom?: CustomTheme): ResolvedTheme`.

- [ ] **Step 1: Write the failing test `tests/geometry-themes.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { ISO_SYMBOLS } from '../src/iso/symbols.js';
import { getDefaultSize, getSymbolPorts, renderSymbolShape, wrapLabelLines } from '../src/iso/geometry.js';
import { resolveTheme } from '../src/themes/presets.js';

describe('ISO 5807 geometry & themes', () => {
  it('computes valid shape SVG and W/E/N/S boundary ports for every node symbol', () => {
    const nodeSymbols = Object.values(ISO_SYMBOLS).filter((s) => s.category !== 'Line' && s.key !== 'annotation');
    for (const sym of nodeSymbols) {
      const { width, height } = getDefaultSize(sym.key, 'RIGHT');
      const ports = getSymbolPorts(sym.key, 100, 200, width, height, 'RIGHT');
      expect(ports.W.x).toBeGreaterThanOrEqual(100);
      expect(ports.E.x).toBeLessThanOrEqual(100 + width);
      expect(ports.N.y).toBeGreaterThanOrEqual(200);
      expect(ports.S.y).toBeLessThanOrEqual(200 + height);
      const svg = renderSymbolShape(sym.key, 100, 200, width, height, { fill: '#FFFFFF', stroke: '#1E293B', text: '#0F172A' }, 'RIGHT');
      expect(svg).not.toContain('rotate(');
      expect(svg).not.toContain('<foreignObject');
    }
  });

  it('orients parallel_mode perpendicular to flow direction', () => {
    const rightSize = getDefaultSize('parallel_mode', 'RIGHT');
    const downSize = getDefaultSize('parallel_mode', 'DOWN');
    expect(rightSize.height).toBeGreaterThan(rightSize.width);
    expect(downSize.width).toBeGreaterThan(downSize.height);
  });

  it('wraps long Indonesian labels into bounded lines for narrow decision/manual_operation shapes (Review Focus #1)', () => {
    const lines = wrapLabelLines('Verifikasi Kelengkapan Dokumen Kontrak Vendor Tahap Akhir', 96, 11);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.every((l) => l.length <= 20)).toBe(true);
  });

  it('provides monochrome-first corporate default theme and supports custom overrides', () => {
    const corp = resolveTheme('corporate');
    expect(corp.nodeStyles.process.fill).toBe('#FFFFFF');
    expect(corp.nodeStyles.decision.fill).toBe('#FFFFFF');
    expect(corp.nodeStyles.terminator.stroke).toBe('#1E3A5F');
    const mono = resolveTheme('iso-monochrome');
    expect(mono.nodeStyles.process.stroke).toBe('#000000');
    const custom = resolveTheme('corporate', { accent: '#0B4F6C' });
    expect(custom.nodeStyles.terminator.stroke).toBe('#0B4F6C');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/geometry-themes.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/iso/geometry.ts` and `src/themes/presets.ts`**

Implement exact SVG primitives (`<rect>`, `<polygon>`, `<path>`, `<circle>`, `<line>`) and exact W/E/N/S boundary ports for all 25 symbols per Section 5.4, including the unfilled right-pointing `control_transfer` triangle (vertical left side, two diagonals meeting at the right vertex) specified by ISO 5807:1985 Clause 9.3.2.1. Preserve the jagged `communication_link` glyph. Also implement `wrapLabelLines` and the 3 theme presets (`corporate`, `iso-monochrome`, `colorful`) + `custom_theme` merging per Section 5.7.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/geometry-themes.test.ts`
Expected: PASS (4 passed).

- [ ] **Step 5: Commit**

```bash
git add src/iso/geometry.ts src/themes/presets.ts tests/geometry-themes.test.ts
git commit -m "feat: implement ISO 5807 symbol geometry, boundary ports, and corporate/mono/colorful themes"
```

---

### Task 3: Preprocessor & ISO 5807/9001 Validator

**Files:**
- Create: `src/validator/validate.ts`
- Test: `tests/validator.test.ts`

**Interfaces:**
- Consumes: `FlowchartSpec`, `ChartType` (`src/schema/flowchart.js`), `isSymbolAllowed` (`src/iso/matrix.js`).
- Produces:
  - `src/validator/validate.ts`: `ValidationIssue`, `ValidationResult`, `validateAndNormalizeSpec(spec: FlowchartSpec, options?: { strict_iso?: boolean }): ValidationResult & { normalizedSpec: FlowchartSpec }`.

- [ ] **Step 1: Write the failing test `tests/validator.test.ts`**

Test:
1. Valid `business_process` spec returns `valid: true, errors: []`.
2. Duplicate `node.id` or dangling `edge.source`/`target` returns `valid: false` with hard error.
3. Clause 11 incompatibility (`decision` in `data_flowchart`) returns `warning` when `strict_iso: false`, and `error` (`valid: false`) when `strict_iso: true`.
4. `loop_start` without matching `loop_end` (paired by `identifier` or trimmed `label`) returns hard error; matching pair passes without requiring a loop-back edge.
5. `connector` N:1 pairing (2 out-connectors + 1 in-connector sharing `identifier`) passes `strict_iso: true`; unpaired connector fails `strict_iso: true`.
6. **Review Focus #4:** `symbol: "annotation"` in `nodes[]` with incident edges auto-normalizes into `normalizedSpec.annotations[]` and is removed from `normalizedSpec.nodes[]`; `symbol: "annotation"` with 0 edges returns hard error. Conflicting `swimlane_orientation: "horizontal"` + `direction: "DOWN"` normalizes `direction` to `"RIGHT"` and emits an advisory warning.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/validator.test.ts`
Expected: FAIL (`validateAndNormalizeSpec` not found).

- [ ] **Step 3: Implement `src/validator/validate.ts`**

Implement normalization (`annotation` extraction, `swimlane_orientation` vs `direction` sync, edge ID auto-generation) and all structural, Clause 11, Clause 4 data-flow, `loop_start`/`loop_end`, `connector`, `decision`, and ISO 9001 advisory checks.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/validator.test.ts`
Expected: PASS (6 passed).

- [ ] **Step 5: Commit**

```bash
git add src/validator/validate.ts tests/validator.test.ts
git commit -m "feat: add ISO 5807/9001 spec normalizer and validator"
```

---

### Task 4: Engine A — Swimlane Grid, Orthogonal Channel Router & Geometry Verifier

**Files:**
- Create: `src/layout/types.ts`
- Create: `src/layout/swimlane-grid.ts`
- Create: `src/layout/channel-router.ts`
- Create: `src/layout/verify-geometry.ts`
- Test: `tests/layout-swimlane.test.ts`

**Interfaces:**
- Consumes: `FlowchartSpec` (`src/schema/flowchart.js`), `getDefaultSize`, `getSymbolPorts` (`src/iso/geometry.js`).
- Produces:
  - `src/layout/types.ts`: `PositionedNode`, `RoutedEdge`, `PositionedLane`, `PositionedAnnotation`, `LayoutResult`.
  - `src/layout/swimlane-grid.ts`: `layoutSwimlaneGrid(spec: FlowchartSpec): Promise<SwimlaneGridResult>`.
  - `src/layout/channel-router.ts`: `routeSwimlaneEdges(grid: SwimlaneGridResult): LayoutResult`.
  - `src/layout/verify-geometry.ts`: `verifyLayoutGeometry(layout: LayoutResult): { ok: boolean; warnings: string[] }`.

- [ ] **Step 1: Write the failing test `tests/layout-swimlane.test.ts`**

Test:
1. Horizontal 2-lane SOP (`Pemohon` + `Approver`, `Decision`, loop-back `Tidak` → `Revisi` → `Kirim Ulang`) passes `verifyLayoutGeometry` with `ok: true`, exact port snap `<= 0.5px`, strict 90° segments, zero node/lane/label overlaps.
2. Vertical swimlane orientation (`swimlane_orientation: "vertical"`) stacks lanes side-by-side (`x` disjoint, `y` aligned) and passes `verifyLayoutGeometry`.
3. **Review Focus #2:** Dense swimlane cell with 2+ nodes in the same `(lane, col)` AND 3+ cross-lane edges sharing the same vertical corridor — assert `verifyLayoutGeometry(layout).ok === true` and zero overlapping parallel edge segments (distinct corridor X coordinates separated by `>= 14px`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/layout-swimlane.test.ts`
Expected: FAIL (layout modules not found).

- [ ] **Step 3: Implement `src/layout/types.ts`, `src/layout/swimlane-grid.ts`, `src/layout/channel-router.ts`, and `src/layout/verify-geometry.ts`**

Port and generalize the proven spike algorithm: ELK Pass 1 topological column/row assignment + feedback-node compactness pass; deterministic horizontal/vertical swimlane grid with uniform row/col centerlines; orthogonal channel router with `14px` parallel track offsets, obstacle avoidance, and collision-free label placement; plus `verifyLayoutGeometry` checking all 6 geometric invariants.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/layout-swimlane.test.ts`
Expected: PASS (3 passed).

- [ ] **Step 5: Commit**

```bash
git add src/layout/types.ts src/layout/swimlane-grid.ts src/layout/channel-router.ts src/layout/verify-geometry.ts tests/layout-swimlane.test.ts
git commit -m "feat: implement Engine A swimlane grid, orthogonal channel router, and geometry verifier"
```

---

### Task 5: Engine B — Free/Technical ELK Layout & Unified Layout Entrypoint

**Files:**
- Create: `src/layout/elk-free.ts`
- Create: `src/layout/index.ts`
- Test: `tests/layout-free.test.ts`

**Interfaces:**
- Consumes: `LayoutResult`, `verifyLayoutGeometry` (`src/layout/types.js`, `src/layout/verify-geometry.js`), `getDefaultSize`, `getSymbolPorts` (`src/iso/geometry.js`).
- Produces:
  - `src/layout/elk-free.ts`: `layoutFreeFlowchart(spec: FlowchartSpec): Promise<LayoutResult>`.
  - `src/layout/index.ts`: `layoutFlowchart(spec: FlowchartSpec): Promise<LayoutResult & { geometry_ok: boolean; geometry_warnings: string[] }>`.

- [ ] **Step 1: Write the failing test `tests/layout-free.test.ts`**

Test:
1. `program_flowchart` (`DOWN`) with `decision`, `loop_start`/`loop_end`, and `parallel_mode` (2 incoming + 2 outgoing edges distributed evenly along `parallel_mode` bar) passes `verifyLayoutGeometry` with `geometry_ok: true` and distinct `parallel_mode` port X positions.
2. `system_flowchart` (`RIGHT`) with `data`, `document`, `direct_storage`, `connector`, and `annotations[]` (`9.4.3`) positions the annotation cleanly outside node bounding boxes with `geometry_ok: true`.
3. `layoutFlowchart` dispatches to Engine A when `swimlanes` are present and Engine B when absent, and runs the 1-retry spacing fallback if an initial pass reports a collision.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/layout-free.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/layout/elk-free.ts` and `src/layout/index.ts`**

Use `elkjs` (`layered`, `ORTHOGONAL`, `BRANDES_KOEPF`, `0x0 FIXED_POS` ports, dynamic evenly-spaced ports on `parallel_mode`), resolve `edge.container` coordinates, place `annotations[]` cleanly adjacent to target node(s) outside flow boxes, and wire `layoutFlowchart` with 1 automatic spacing-multiplier retry (`1.35x`) if `verifyLayoutGeometry` reports any warning.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/layout-free.test.ts`
Expected: PASS (3 passed).

- [ ] **Step 5: Commit**

```bash
git add src/layout/elk-free.ts src/layout/index.ts tests/layout-free.test.ts
git commit -m "feat: implement Engine B ELK free/technical layout and unified layout entrypoint"
```

---

### Task 6: Page-Size Resolver, Figma-Safe SVG Renderer, HTML Wrapper & Templates

**Files:**
- Create: `src/renderer/page-size.ts`
- Create: `src/renderer/svg.ts`
- Create: `src/renderer/html.ts`
- Create: `src/templates/presets.ts`
- Test: `tests/renderer-figma.test.ts`

**Interfaces:**
- Consumes: `LayoutResult` (`src/layout/types.js`), `ResolvedTheme` (`src/themes/presets.js`), `PageSize`, `FlowchartSpec` (`src/schema/flowchart.js`), `renderSymbolShape`, `wrapLabelLines` (`src/iso/geometry.js`).
- Produces:
  - `src/renderer/page-size.ts`: `resolvePageSize(widthPx: number, heightPx: number, pageSize: PageSize): { page_size: Exclude<PageSize, "auto">; width_mm: number; height_mm: number; scale_factor: number; density_warning?: string }`.
  - `src/renderer/svg.ts`: `renderSvg(spec: FlowchartSpec, layout: LayoutResult, theme: ResolvedTheme, options: { show_iso_codes?: boolean }): string`.
  - `src/renderer/html.ts`: `renderHtml(spec: FlowchartSpec, svg: string, pageInfo: ReturnType<typeof resolvePageSize>, theme: ResolvedTheme): string`.
  - `src/templates/presets.ts`: `getFlowchartTemplate(name: TemplateName): FlowchartSpec`.

- [ ] **Step 1: Write the failing test `tests/renderer-figma.test.ts`**

Test:
1. `resolvePageSize` maps `auto` to `A4-landscape` (`297x210`), `A4-portrait` (`210x297`), or `A3-landscape` (`420x297`), supports `F4-landscape` (`330x215`), and emits `density_warning` when `scale_factor < 0.62`.
2. `renderSvg` produces valid XML with `xmlns="http://www.w3.org/2000/svg"`, integer `width`/`height`/`viewBox`, semantic `<g id="layer-background">`, `<g id="layer-header">`, `<g id="layer-swimlanes">`, `<g id="layer-edges">`, `<g id="layer-nodes">`, explicit `<polygon>` arrowheads, Clause 10 `identifier`/`descriptor`/`detailed_ref` stripe/`repetitive` overlay, and **zero** `<foreignObject>`, `<marker>`, `<filter>`, `<style>`, or `rotate(`.
3. **Review Focus #3:** Special characters (`&`, `<`, `>`, `"`, `'`) in `iso9001.title`, `doc_id`, node `label`, edge `label`, and `annotations[].text` are properly XML-escaped in both SVG and HTML.
4. `renderHtml` embeds `@page { size: ... }`, pinned SRI `html2canvas@1.4.1` and `jspdf@2.5.2`, `Download SVG` button, and ISO 9001 metadata cards.
5. All 6 templates from `getFlowchartTemplate` pass `FlowchartSpecSchema` and `validateAndNormalizeSpec`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/renderer-figma.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/renderer/page-size.ts`, `src/renderer/svg.ts`, `src/renderer/html.ts`, and `src/templates/presets.ts`**

Implement paper size resolution + density warning, Figma-safe SVG rendering (with `8px` path pullback before `<polygon>` arrowheads, Clause 10 conventions, and `corporate`/`iso-monochrome`/`colorful` styling), self-contained HTML template with `@page` + `jsPDF` page-size wiring, and all 6 ISO 9001/5807 templates.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/renderer-figma.test.ts`
Expected: PASS (5 passed).

- [ ] **Step 5: Commit**

```bash
git add src/renderer/page-size.ts src/renderer/svg.ts src/renderer/html.ts src/templates/presets.ts tests/renderer-figma.test.ts
git commit -m "feat: implement page-size resolver, Figma-safe SVG renderer, HTML exporter, and 6 ISO templates"
```

---

### Task 7: MCP Server Entrypoint, Safe Global Registration, E2E Test & Spike Cleanup

**Files:**
- Create: `src/index.ts`
- Create: `scripts/register-global-mcp.mjs`
- Test: `tests/mcp-e2e.test.ts`
- Delete: `spike/` (throwaway directory after all tests pass)

**Interfaces:**
- Consumes: `listIsoSymbols`, `validateAndNormalizeSpec`, `layoutFlowchart`, `resolveTheme`, `resolvePageSize`, `renderSvg`, `renderHtml`, `getFlowchartTemplate`, Zod schemas.
- Produces:
  - `dist/index.js` (compiled MCP stdio server exposing `list_iso_symbols`, `validate_flowchart`, `generate_flowchart`, `get_flowchart_template`).
  - `scripts/register-global-mcp.mjs`: `registerMcpConfigs(targets?: string[], serverPath?: string): { updated: string[], skipped: string[] }`.

- [ ] **Step 1: Write the failing test `tests/mcp-e2e.test.ts`**

Test:
1. Spawns `node dist/index.js` over stdio using `@modelcontextprotocol/sdk/client/index.js` + `StdioClientTransport`, calls `listTools()` (expects all 4 tools), calls `get_flowchart_template` (`iso9001_sop_swimlane`), calls `validate_flowchart`, and calls `generate_flowchart` writing `.svg` + `.html` to a temp dir (`page_size: "A4-landscape"`, `theme: "corporate"`), asserting files exist on disk and SVG has no `<foreignObject>`/`rotate(`.
2. **Review Focus #5:** Tests `registerMcpConfigs` on temp mock config files (existing server entries, empty file, missing file) and verifies existing `mcpServers` are preserved, `.bak` backup is created, and `"iso-flowchart"` points to `dist/index.js`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/mcp-e2e.test.ts`
Expected: FAIL (`dist/index.js` and `scripts/register-global-mcp.mjs` not found).

- [ ] **Step 3: Implement `src/index.ts` and `scripts/register-global-mcp.mjs`, then build**

Implement MCP server (`McpServer` + `StdioServerTransport`, `stderr`-only logging) and safe idempotent config registrar targeting Antigravity, Gemini CLI, Claude Code, and Claude Desktop. Run `npm run build`.

- [ ] **Step 4: Run full test suite & remove throwaway `spike/`**

Run: `npx vitest run`
Expected: PASS (all test files green). Remove `spike/` directory once all tests pass, then re-run `npm run build && npx vitest run`.

- [ ] **Step 5: Run `node scripts/register-global-mcp.mjs` to install globally and verify configs**

Run: `node scripts/register-global-mcp.mjs`
Expected: Reports updated paths with `.bak` backups created.

- [ ] **Step 6: Commit**

```bash
git add src/index.ts scripts/register-global-mcp.mjs tests/mcp-e2e.test.ts
git commit -m "feat: add MCP stdio server, global MCP registration script, and E2E tests"
```
