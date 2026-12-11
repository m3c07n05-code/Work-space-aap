import { handleGeminiChatPost } from '../_lib/geminiService.js';

export async function POST(request: Request): Promise<Response> {
  return handleGeminiChatPost(request);
}
