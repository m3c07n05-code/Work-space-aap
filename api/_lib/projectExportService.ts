import { jsonResponse } from './http.js';
import { collectProjectFiles } from './projectFiles.js';

export async function handleProjectExportGet(): Promise<Response> {
  try {
    const files = collectProjectFiles(process.cwd());
    return jsonResponse({
      ok: true,
      files,
      total: files.length,
      source: process.env.VERCEL ? 'vercel-serverless' : 'local-fs',
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Project export failed';
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
