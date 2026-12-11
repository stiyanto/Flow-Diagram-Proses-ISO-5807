import type { PageSize } from '../schema/flowchart.js';

const PAPER = {
  'A4-landscape': [297, 210], 'A4-portrait': [210, 297],
  'A3-landscape': [420, 297], 'A3-portrait': [297, 420],
  'F4-landscape': [330, 215], 'F4-portrait': [215, 330],
} as const;

export function resolvePageSize(widthPx: number, heightPx: number, pageSize: PageSize) {
  const resolved: Exclude<PageSize, 'auto'> = pageSize === 'auto'
    ? heightPx > widthPx * 1.15 ? 'A4-portrait' : widthPx <= 1350 ? 'A4-landscape' : 'A3-landscape'
    : pageSize;
  const [width_mm, height_mm] = PAPER[resolved];
  const scale_factor = Math.min(width_mm * 96 / 25.4 / widthPx, height_mm * 96 / 25.4 / heightPx);
  return { page_size: resolved, width_mm, height_mm, scale_factor, ...(scale_factor < .62 ? { density_warning: 'Diagram may be dense at this paper size; consider A3 or splitting the process.' } : {}) };
}
