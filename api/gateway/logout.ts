import { handleGatewayLogoutPost } from '../_lib/gatewaySession';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayLogoutPost(request);
}
