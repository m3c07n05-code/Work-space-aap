import { handleCrdGatewayGet } from './crdGateway.js';
import { getGatewaySessionStatus } from './gatewaySession.js';
import { getGeminiCapabilities } from './geminiService.js';
import { jsonResponse } from './http.js';

export async function handleHealthGet(request?: Request): Promise<Response> {
  const [aiCaps, crdRes] = await Promise.all([
    getGeminiCapabilities(request),
    handleCrdGatewayGet(),
  ]);
  const crdData = (await crdRes.json()) as { configured?: boolean };
  const sessionStatus = getGatewaySessionStatus();

  return jsonResponse({
    ok: true,
    service: 'crd-work-space-aap',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'express-node',
    timestamp: new Date().toISOString(),
    integrations: {
      aiGateway: {
        configured: aiCaps.aiGatewayConfigured,
        authMode: aiCaps.aiGatewayAuthMode,
        defaultModels: {
          fast: process.env.AI_GATEWAY_FAST_MODEL || 'google/gemini-3.1-flash-lite',
          smart:
            process.env.AI_GATEWAY_SMART_MODEL ||
            process.env.AI_GATEWAY_MODEL ||
            'google/gemini-4-hydrogen',
          deep:
            process.env.AI_GATEWAY_DEEP_MODEL ||
            process.env.AI_GATEWAY_MODEL ||
            'google/gemini-4-hydrogen',
        },
      },
      geminiDirect: {
        configured: aiCaps.geminiDirectConfigured,
      },
      crdGateway: {
        configured: Boolean(crdData.configured),
        endpoint: '/api/crd-gateway',
      },
      gatewaySession: sessionStatus,
      firebaseClient: {
        buildTimeApiKeyConfigured: Boolean(process.env.VITE_FIREBASE_API_KEY),
      },
    },
  });
}
