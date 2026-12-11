import { handleGatewayDispatchPost } from '../_lib/gatewaySession.js';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayDispatchPost(request);
}
