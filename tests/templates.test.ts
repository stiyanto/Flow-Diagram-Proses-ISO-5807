import { describe, expect, it } from 'vitest';
import { FlowchartSpecSchema, TemplateNameSchema } from '../src/schema/flowchart.js';
import { getFlowchartTemplate } from '../src/templates/presets.js';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';

describe('starter templates', () => {
  it('parses and validates every template in strict ISO mode without errors', () => {
    for (const name of TemplateNameSchema.options) {
      const spec = FlowchartSpecSchema.parse(getFlowchartTemplate(name));
      const result = validateAndNormalizeSpec(spec, { strict_iso: true });
      expect(result.errors, name).toEqual([]);
      expect(result.valid, name).toBe(true);
    }
  });
});
