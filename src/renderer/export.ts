import { copyFile, lstat, mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
export function safeArtifactName(value: string, fallback = 'diagram') {
    let name = value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/\s+/g, '-').trim().slice(0, 120).replace(/[. ]+$/, '');
    if (!name)
        name = fallback;
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))
        name = `_${name}`;
    return name;
}
export async function writeDiagramOutputs(options: {
    output_dir?: string;
    filename?: string;
    output_format: 'both' | 'svg' | 'html';
}, title: string, svg: string, html: string) {
    const dir = path.resolve(options.output_dir ?? process.cwd()), base = safeArtifactName(options.filename ?? title);
    await mkdir(dir, { recursive: true });
    const entries: {file:string;content:string;staged:string;backup?:string;exists:boolean;committed:boolean;retainBackup:boolean}[] = [];
    // Preflight every selected destination before touching any existing artifact.
    for (const [extension, content] of [['svg', svg], ['html', html]] as const) {
        if (options.output_format !== 'both' && options.output_format !== extension) continue;
        const file = path.resolve(dir, `${base}.${extension}`);
        if (path.dirname(file) !== dir) throw new Error('Artifact filename escaped the selected output directory.');
        let exists = false;
        try {
            const stat = await lstat(file);
            if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('Refusing to overwrite a symbolic link or non-file artifact target.');
            exists = true;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
        }
        entries.push({file,content,staged:path.join(dir,`.${base}.${randomUUID()}.${extension}.tmp`),exists,committed:false,retainBackup:false});
    }
    try {
        // Stage complete content and recoverable backups before committing the pair.
        for (const entry of entries) {
            await writeFile(entry.staged,entry.content,{encoding:'utf8',flag:'wx'});
            if (entry.exists) {
                entry.backup = `${entry.staged}.bak`;
                await copyFile(entry.file,entry.backup,constants.COPYFILE_EXCL);
            }
        }
        for (const entry of entries) {
            await rename(entry.staged,entry.file);
            entry.committed = true;
        }
    } catch (error) {
        const failures:unknown[] = [];
        for (const entry of [...entries].reverse()) {
            if (!entry.committed) continue;
            try {
                if (entry.backup) await rename(entry.backup,entry.file);
                else await unlink(entry.file);
            } catch (rollbackError) {
                entry.retainBackup = true;
                failures.push(rollbackError);
            }
        }
        if (failures.length) throw new AggregateError([error,...failures],`Export failed and rollback was incomplete. Recover existing artifacts from: ${entries.filter(e=>e.retainBackup).map(e=>e.backup??e.file).join(', ')}`);
        throw error;
    } finally {
        // Leave a backup in place only if restoration itself failed.
        for (const entry of entries) for (const temporary of [entry.staged,...(entry.backup&&!entry.retainBackup?[entry.backup]:[])]) {
            try { await unlink(temporary); } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== 'ENOENT') process.stderr.write(`Could not remove temporary export file: ${temporary}\n`);
            }
        }
    }
    return entries.map(entry=>entry.file);
}
