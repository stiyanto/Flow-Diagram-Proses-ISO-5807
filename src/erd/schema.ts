import { z } from 'zod';
import { DiagramText } from '../schema/text.js';
import { GenerateOptionsSchema } from '../schema/flowchart.js';
const id = DiagramText.trim().min(1).max(80);
const end = z.object({ entity: id, column: id }).strict();
export const ErdSpecSchema = z.object({ title: id, scope: DiagramText.trim().min(1).max(240),
    entities: z.array(z.object({ id, name: id, columns: z.array(z.object({ name: id, type: DiagramText.trim().min(1).max(40), primary_key: z.boolean().default(false), unique: z.boolean().default(false), nullable: z.boolean().default(false), references: end.optional() }).strict()).min(1).max(30) }).strict()).min(1).max(20),
    relationships: z.array(z.object({ id, parent: end, child: end, parent_cardinality: z.enum(['one', 'zero_or_one']), child_cardinality: z.enum(['one', 'zero_or_one', 'zero_or_many', 'one_or_many']), label: DiagramText.trim().max(80).optional(), constraint_note: DiagramText.trim().min(1).max(240).optional() }).strict()).max(60),
}).strict().superRefine((spec, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
    const tables = new Map(spec.entities.map(e => [e.id, e]));
    if (tables.size !== spec.entities.length)
        issue('Duplicate entity ID.');
    for (const e of spec.entities) {
        if (new Set(e.columns.map(c => c.name)).size !== e.columns.length)
            issue(`Duplicate column in ${e.id}.`);
        if (e.columns.filter(c => c.primary_key).length !== 1)
            issue(`Entity ${e.id} requires one single-column primary key; composite keys are not supported.`);
        if (e.columns.some(c => c.primary_key && c.nullable))
            issue('Primary keys cannot be nullable.');
    }
    const relIds = new Set<string>(), foreignKeys = new Set<string>();
    for (const r of spec.relationships) {
        if (relIds.has(r.id))
            issue('Duplicate relationship ID.');
        relIds.add(r.id);
        const parent = tables.get(r.parent.entity)?.columns.find(c => c.name === r.parent.column), child = tables.get(r.child.entity)?.columns.find(c => c.name === r.child.column);
        if (!parent || !child) {
            issue('Unknown relationship entity or column.');
            continue;
        }
        if (!parent.primary_key && !parent.unique)
            issue('Foreign key target must be a single-column primary or unique key.');
        if (parent.type.toUpperCase().replace(/\s+/g, ' ') !== child.type.toUpperCase().replace(/\s+/g, ' '))
            issue('Foreign key and target data types must match in this ERD subset.');
        if (child.references?.entity !== r.parent.entity || child.references?.column !== r.parent.column)
            issue('Relationship must match the child column references.');
        if ((r.parent_cardinality === 'zero_or_one') !== child.nullable)
            issue('Parent optionality must match nullable on the child foreign key.');
        const maxOne = ['one', 'zero_or_one'].includes(r.child_cardinality);
        if (maxOne !== (child.primary_key || child.unique))
            issue('Child maximum cardinality must match a single-column unique/primary foreign key.');
        if (['one', 'one_or_many'].includes(r.child_cardinality) && !r.constraint_note)
            issue('A mandatory child minimum requires an explicit business constraint note; a foreign key alone does not enforce it.');
        const key = `${r.child.entity}\u0000${r.child.column}`;
        if (foreignKeys.has(key))
            issue('A foreign key may have only one relationship.');
        foreignKeys.add(key);
    }
    for (const e of spec.entities)
        for (const c of e.columns)
            if (c.references && !foreignKeys.has(`${e.id}\u0000${c.name}`))
                issue('Every displayed foreign key requires a matching relationship.');
});
export type ErdSpec = z.infer<typeof ErdSpecSchema>;
export const ErdOptionsSchema = GenerateOptionsSchema.omit({ strict_iso: true, show_iso_codes: true }).extend({ page_size: GenerateOptionsSchema.shape.page_size.default('A3-landscape') });
