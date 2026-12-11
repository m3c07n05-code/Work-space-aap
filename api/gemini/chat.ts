import { handleGeminiChatPost } from '../_lib/geminiService';

export async function POST(request: Request): Promise<Response> {
  return handleGeminiChatPost(request);
}
