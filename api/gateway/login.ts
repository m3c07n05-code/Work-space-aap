import { handleGatewayLoginPost } from '../_lib/gatewaySession.js';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayLoginPost(request);
}
