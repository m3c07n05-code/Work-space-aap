import fs from 'node:fs';
import path from 'node:path';

export interface CollectedProjectFile {
  path: string;
  content: string;
  isBinary: boolean;
  size: number;
}

const IGNORED_NAMES = new Set([
  'node_modules',
  '.git',
  'dist',
  '.aistudio',
  '.vercel',
  'bun.lock',
  'scripts',
  'runtime',
  '__pycache__',
  '.venv',
  '___vc',
]);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
]);

const SENSITIVE_EXTENSIONS = new Set(['.pem', '.key', '.pfx', '.p12', '.p8', '.encrypted']);

export function shouldExcludeProjectEntry(name: string, relPath: string): boolean {
  const lower = name.toLowerCase();
  const normalizedRel = relPath.replace(/\\/g, '/').toLowerCase();

  if (IGNORED_NAMES.has(name) || IGNORED_NAMES.has(lower)) return true;
  if (lower.startsWith('___')) return true;
  if (lower === '.env' || lower.startsWith('.env.')) return true;
  if (lower.startsWith('test_') || lower === 'natee_transparent_v1.png') return true;
  if (normalizedRel === 'docs/doc_b_sync_queue.md') return true;

  const ext = path.extname(lower);
  if (SENSITIVE_EXTENSIONS.has(ext)) return true;
  if (/(service[-_]?account|credentials|secret).*\.json$/i.test(lower)) return true;

  return false;
}

export function collectProjectFiles(dir: string, base = ''): CollectedProjectFile[] {
  if (!fs.existsSync(dir)) return [];

  const results: CollectedProjectFile[] = [];
  const list = fs.readdirSync(dir);

  for (const item of list) {
    const fullPath = path.join(dir, item);
    const relPath = base ? path.join(base, item).replace(/\\/g, '/') : item;
    if (shouldExcludeProjectEntry(item, relPath)) continue;

    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(fullPath);
    } catch {
      continue;
    }

    if (stat.isSymbolicLink()) continue;

    if (stat.isDirectory()) {
      results.push(...collectProjectFiles(fullPath, relPath));
    } else if (stat.isFile()) {
      const ext = path.extname(item).toLowerCase();
      const isBinary = BINARY_EXTENSIONS.has(ext);
      const content = isBinary
        ? fs.readFileSync(fullPath).toString('base64')
        : fs.readFileSync(fullPath, 'utf8');
      results.push({ path: relPath, content, isBinary, size: stat.size });
    }
  }

  return results;
}
