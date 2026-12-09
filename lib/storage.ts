import 'server-only';
import { put, get, list, head, BlobNotFoundError } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

// Small JSON store. On Vercel it uses a private Blob store (BLOB_READ_WRITE_TOKEN).
// Without that token (local development) it falls back to files in ./.data.
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const LOCAL = path.join(process.cwd(), '.data');
const localPath = (p: string) => {
  const full = path.join(LOCAL, p);
  if (!full.startsWith(LOCAL + path.sep)) throw new Error('bad path');
  return full;
};

export async function readJSON<T>(p: string): Promise<T | null> {
  if (!useBlob()) {
    try { return JSON.parse(await fs.readFile(localPath(p), 'utf8')) as T; } catch { return null; }
  }
  try {
    const r = await get(p, { access: 'private', useCache: false });
    if (!r || !r.stream) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}

/** Create or replace. */
export async function writeJSON(p: string, data: unknown): Promise<void> {
  const body = JSON.stringify(data);
  if (!useBlob()) {
    await fs.mkdir(path.dirname(localPath(p)), { recursive: true });
    await fs.writeFile(localPath(p), body);
    return;
  }
  await put(p, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
}

/** Create only if nothing is there yet. Returns false if it already existed. This is what makes codes one-time. */
export async function createJSON(p: string, data: unknown): Promise<boolean> {
  const body = JSON.stringify(data);
  if (!useBlob()) {
    await fs.mkdir(path.dirname(localPath(p)), { recursive: true });
    try { await fs.writeFile(localPath(p), body, { flag: 'wx' }); return true; }
    catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false; throw e; }
  }
  try {
    await put(p, body, { access: 'private', allowOverwrite: false, addRandomSuffix: false, contentType: 'application/json' });
    return true;
  } catch (e) {
    // the store refuses to overwrite; confirm the file really exists before treating it as taken
    if (await exists(p)) {
      const current = await readJSON<unknown>(p);
      return JSON.stringify(current) === body;   // a retried request that already wrote our own data still counts as ours
    }
    throw e;
  }
}

export async function exists(p: string): Promise<boolean> {
  if (!useBlob()) { try { await fs.access(localPath(p)); return true; } catch { return false; } }
  try { await head(p); return true; } catch (e) { if (e instanceof BlobNotFoundError) return false; throw e; }
}

/** Pathnames under a prefix, e.g. "orders/". */
export async function listPaths(prefix: string): Promise<string[]> {
  if (!useBlob()) {
    const dir = localPath(prefix.replace(/\/$/, '') || '.');
    try {
      const walk = async (d: string): Promise<string[]> => (await Promise.all((await fs.readdir(d, { withFileTypes: true }))
        .map(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(LOCAL, path.join(d, e.name))]))).flat();
      return (await walk(dir)).map(p => p.split(path.sep).join('/')).sort();
    } catch { return []; }
  }
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs.map(b => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort();
}
