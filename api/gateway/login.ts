import { handleGatewayLoginPost } from '../_lib/gatewaySession';

export async function POST(request: Request): Promise<Response> {
  return handleGatewayLoginPost(request);
}
