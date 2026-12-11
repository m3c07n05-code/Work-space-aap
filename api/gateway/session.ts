import { handleGatewaySessionGet } from '../_lib/gatewaySession.js';

export async function GET(request: Request): Promise<Response> {
  return handleGatewaySessionGet(request);
}
