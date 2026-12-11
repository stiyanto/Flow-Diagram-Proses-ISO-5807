import { z } from 'zod';
/** XML 1.0 excludes these controls, noncharacters and lone UTF-16 surrogates.
 * The Unicode flag leaves well-formed surrogate pairs (including emoji) valid. */
const invalidXml = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF\uD800-\uDFFF]/u;
export const DiagramText = z.string().max(8000).refine(value => !invalidXml.test(value), 'Text contains an invalid XML character or lone surrogate.');
