import { wrapLabelLines } from '../iso/geometry.js';

/** Coordinates use the same centered text blocks as the SVG renderer. */
export function laneHeaderMetrics(title: string, role: string | undefined, width: number) {
  const titleLines = wrapLabelLines(title, width - 24, 13).length;
  const roleLines = role ? wrapLabelLines(role, width - 24, 11).length : 0;
  const titleY = 20 + (titleLines - 1) * 16.25 / 2;
  const titleBottomCenter = 20 + (titleLines - 1) * 16.25;
  const roleY = titleBottomCenter + 20 + Math.max(0, roleLines - 1) * 13.75 / 2;
  const height = Math.max(56, roleLines ? roleY + (roleLines - 1) * 13.75 / 2 + 16 : titleBottomCenter + 16);
  return { titleY, roleY, height };
}
