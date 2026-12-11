import { handleHealthGet } from './_lib/healthService';

export async function GET(request: Request): Promise<Response> {
  return handleHealthGet(request);
}
