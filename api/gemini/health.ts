import { handleGeminiHealthGet } from '../_lib/geminiService';

export async function GET(request: Request): Promise<Response> {
  return handleGeminiHealthGet(request);
}
