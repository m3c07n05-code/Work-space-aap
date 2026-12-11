import { handleProjectExportGet } from './_lib/projectExportService.js';

export async function GET(): Promise<Response> {
  return handleProjectExportGet();
}
