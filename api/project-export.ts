import { handleProjectExportGet } from './_lib/projectExportService';

export async function GET(): Promise<Response> {
  return handleProjectExportGet();
}
