import { handleCrdGatewayGet, handleCrdGatewayPost } from './_lib/crdGateway.js';

export async function GET(): Promise<Response> {
  return handleCrdGatewayGet();
}

export async function POST(request: Request): Promise<Response> {
  return handleCrdGatewayPost(request);
}
