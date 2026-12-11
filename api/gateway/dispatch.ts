import { handleGatewayDispatchPost } from '../_lib/gatewaySession';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayDispatchPost(request);
}
