import { handleGatewaySessionGet } from '../_lib/gatewaySession';

export async function GET(request: Request): Promise<Response> {
  return handleGatewaySessionGet(request);
}
