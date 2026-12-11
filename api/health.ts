import { handleHealthGet } from './_lib/healthService.js';

export async function GET(request: Request): Promise<Response> {
  return handleHealthGet(request);
}
