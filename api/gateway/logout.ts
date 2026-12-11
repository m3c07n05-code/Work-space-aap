import { handleGatewayLogoutPost } from '../_lib/gatewaySession.js';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayLogoutPost(request);
}
