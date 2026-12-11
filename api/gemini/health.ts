import { handleGeminiHealthGet } from '../_lib/geminiService.js';

export async function GET(request: Request): Promise<Response> {
  return handleGeminiHealthGet(request);
}
