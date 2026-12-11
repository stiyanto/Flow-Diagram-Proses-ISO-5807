import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { resolvePageSize } from '../src/renderer/page-size.js';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { layoutFlowchart } from '../src/layout/index.js';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';

const examples = [
  'purchase-approval.json',
  '01-request-authorization.json',
  '02-sourcing-purchase-order.json',
  '03-receiving-invoice-payment.json',
];

describe('procure-to-pay example diagrams', () => {
  it.each(examples)('%s validates and lays out cleanly for A3 landscape', async (filename) => {
    const raw = JSON.parse(await readFile(new URL(`../examples/${filename}`, import.meta.url), 'utf8'));
    const spec = FlowchartSpecSchema.parse(raw);
    const validation = validateAndNormalizeSpec(spec, { strict_iso: true });
    expect(validation.valid, JSON.stringify(validation.errors)).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.warnings).toEqual([]);

    const layout = await layoutFlowchart(validation.normalizedSpec);
    expect(layout.geometry_ok, JSON.stringify(layout.geometry_warnings)).toBe(true);
    expect(layout.geometry_warnings).toEqual([]);
    expect(resolvePageSize(layout.width, layout.height, 'A3-landscape').density_warning).toBeUndefined();
  });
});
