import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  handleCrdGatewayGet,
  handleCrdGatewayPost,
} from '../api/_lib/crdGateway.js';
import {
  GATEWAY_COOKIE_NAME,
  handleGatewayDispatchPost,
  handleGatewayLoginPost,
  handleGatewayLogoutPost,
  handleGatewaySessionGet,
} from '../api/_lib/gatewaySession.js';
import {
  handleGeminiChatPost,
  handleGeminiHealthGet,
} from '../api/_lib/geminiService.js';
import { handleHealthGet } from '../api/_lib/healthService.js';
import { handleProjectExportGet } from '../api/_lib/projectExportService.js';
import { collectProjectFiles } from '../api/_lib/projectFiles.js';

function buildSyntheticMod11Id(prefix12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(prefix12[i]) * (13 - i);
  }
  const check = (11 - (sum % 11)) % 10;
  return `${prefix12}${check}`;
}

function extractCookiePair(setCookieHeader: string | null): string {
  assert.ok(setCookieHeader, 'Expected Set-Cookie header');
  const firstSemi = setCookieHeader.indexOf(';');
  return firstSemi > 0 ? setCookieHeader.slice(0, firstSemi) : setCookieHeader;
}

async function runTests() {
  console.log('===============================================================');
  console.log('🧪 Vercel API Routes, AI Gateway & Security Test Suite');
  console.log('===============================================================\n');

  // 1. /api/health Zero-Secret contract
  {
    const res = await handleHealthGet(new Request('https://work-space-aap.vercel.app/api/health'));
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.ok, true);
    assert.ok(data.integrations?.aiGateway);
    assert.ok(data.integrations?.crdGateway);
    assert.ok(data.integrations?.gatewaySession);
    console.log('✅ Test 1: /api/health returns Zero-Secret readiness metadata');
  }

  // 2. /api/gemini/health modes & auth detection
  {
    const reqWithOidc = new Request('https://work-space-aap.vercel.app/api/gemini/health', {
      headers: { 'x-vercel-oidc-token': 'synthetic_oidc_token_abc' },
    });
    const res = await handleGeminiHealthGet(reqWithOidc, {
      aiGatewayApiKey: '',
      geminiApiKey: '',
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as Record<string, any>;
    assert.equal(data.configured, true);
    assert.equal(data.providers.aiGateway.configured, true);
    assert.equal(data.providers.aiGateway.authMode, 'oidc');

    const placeholderRes = await handleGeminiHealthGet(
      new Request('https://work-space-aap.vercel.app/api/gemini/health'),
      { aiGatewayApiKey: '', oidcToken: '', geminiApiKey: 'MY_GEMINI_API_KEY' }
    );
    const placeholderData = (await placeholderRes.json()) as Record<string, any>;
    assert.equal(placeholderData.configured, false);
    console.log('✅ Test 2: /api/gemini/health detects OIDC header auth and ignores placeholder keys');
  }

  // 3. /api/gemini/chat validation, unconfigured 503, AI Gateway routing, and direct failover
  {
    const emptyReq = new Request('https://work-space-aap.vercel.app/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '   ' }),
    });
    const emptyRes = await handleGeminiChatPost(emptyReq, {
      aiGatewayApiKey: 'test_gw_key',
    });
    assert.equal(emptyRes.status, 400);

    const noAuthReq = new Request('https://work-space-aap.vercel.app/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'สรุป WORK 4' }),
    });
    const noAuthRes = await handleGeminiChatPost(noAuthReq, {
      aiGatewayApiKey: '',
      oidcToken: '',
      geminiApiKey: '',
    });
    assert.equal(noAuthRes.status, 503);

    const gwReq = new Request('https://work-space-aap.vercel.app/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'ช่วยวิเคราะห์ความเสี่ยงโครงสร้าง 13 คอลัมน์ WORK 1',
        mode: 'auto',
      }),
    });
    const gwRes = await handleGeminiChatPost(gwReq, {
      aiGatewayApiKey: 'synthetic_gw_key',
      oidcToken: '',
      geminiApiKey: '',
      generateViaGateway: async ({ route }) => {
        assert.equal(route.resolvedMode, 'deep');
        assert.equal(route.gatewayModel, 'google/gemini-4-hydrogen');
        assert.equal(route.reasoning, 'high');
        return { text: 'OK_GATEWAY_REPLY', usage: { totalTokens: 42 } };
      },
    });
    assert.equal(gwRes.status, 200);
    const gwJson = (await gwRes.json()) as Record<string, any>;
    assert.equal(gwJson.ok, true);
    assert.equal(gwJson.provider, 'vercel-ai-gateway');
    assert.equal(gwJson.reply, 'OK_GATEWAY_REPLY');

    const failoverReq = new Request('https://work-space-aap.vercel.app/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'สถานะ WORK 1', mode: 'fast' }),
    });
    const failoverRes = await handleGeminiChatPost(failoverReq, {
      aiGatewayApiKey: 'synthetic_gw_key',
      oidcToken: '',
      geminiApiKey: 'synthetic_direct_key',
      generateViaGateway: async () => {
        throw new Error('Synthetic gateway timeout');
      },
      generateViaDirect: async ({ route }) => {
        assert.equal(route.resolvedMode, 'fast');
        assert.equal(route.directModel, 'gemini-3.1-flash-lite');
        return { text: 'OK_DIRECT_FAILOVER' };
      },
    });
    assert.equal(failoverRes.status, 200);
    const failoverJson = (await failoverRes.json()) as Record<string, any>;
    assert.equal(failoverJson.provider, 'google-genai-failover');
    assert.equal(failoverJson.reply, 'OK_DIRECT_FAILOVER');
    console.log('✅ Test 3: /api/gemini/chat verified AI Gateway routing and direct Gemini failover');
  }

  // 4. /api/crd-gateway GET + fail-closed POST guards + Zero-PII + Mock upstream
  {
    const getRes = await handleCrdGatewayGet({ gasExecUrl: '' });
    assert.equal(getRes.status, 200);
    const getJson = (await getRes.json()) as Record<string, any>;
    assert.equal(getJson.ok, true);
    assert.equal(getJson.configured, false);
    assert.equal(getJson.code, 'GATEWAY_ENV_UNCONFIGURED');

    const unconfRes = await handleCrdGatewayPost(
      new Request('https://work-space-aap.vercel.app/api/crd-gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'PING', token: 'UNIT_TOKEN_1234' }),
      }),
      { gasExecUrl: 'https://127.0.0.1/macros/s/abc/exec' }
    );
    assert.equal(unconfRes.status, 503);

    const syntheticCid = buildSyntheticMod11Id('110070234567');
    const piiRes = await handleCrdGatewayPost(
      new Request('https://work-space-aap.vercel.app/api/crd-gateway', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-crd-gateway-token': 'UNIT_TOKEN_1234',
        },
        body: JSON.stringify({
          action: 'PING',
          payload: { note: `cid ${syntheticCid}` },
        }),
      }),
      { gasExecUrl: 'https://mock-gas-gateway.example.com/exec' }
    );
    assert.equal(piiRes.status, 400);
    const piiJson = (await piiRes.json()) as Record<string, any>;
    assert.equal(piiJson.code, 'ZERO_PII_VIOLATION');

    const okRes = await handleCrdGatewayPost(
      new Request('https://work-space-aap.vercel.app/api/crd-gateway', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-crd-gateway-token': 'UNIT_TOKEN_1234',
        },
        body: JSON.stringify({
          action: 'PING',
          payload: { Mem_ID: '00001' },
        }),
      }),
      {
        gasExecUrl: 'https://mock-gas-gateway.example.com/exec',
        fetchImpl: async () =>
          new Response(JSON.stringify({ ok: true, ackId: 'ACK-SYNTH-01' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      }
    );
    assert.equal(okRes.status, 200);
    const okJson = (await okRes.json()) as Record<string, any>;
    assert.equal(okJson.ok, true);
    assert.equal(okJson.ackId, 'ACK-SYNTH-01');
    console.log('✅ Test 4: /api/crd-gateway GET/POST Fail-Closed & Zero-PII guards passed');
  }

  // 5. /api/gateway/* AES-256-GCM stateless cookie lifecycle & serverless fallback
  {
    const serverlessFallbackSession = await handleGatewaySessionGet(
      new Request('https://work-space-aap.vercel.app/api/gateway/session'),
      { isServerless: true, sessionSecret: '' }
    );
    assert.equal(serverlessFallbackSession.status, 200);
    const fbSessJson = (await serverlessFallbackSession.json()) as Record<string, any>;
    assert.equal(fbSessJson.authenticated, false);
    assert.equal(fbSessJson.fallback, true);

    const serverlessFallbackLogin = await handleGatewayLoginPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: 'UNIT_TOKEN_1234',
          endpointUrl: 'https://mock-gas-gateway.example.com/exec',
        }),
      }),
      { isServerless: true, sessionSecret: '' }
    );
    assert.equal(serverlessFallbackLogin.status, 503);
    const fbLoginJson = (await serverlessFallbackLogin.json()) as Record<string, any>;
    assert.equal(fbLoginJson.fallback, true);

    const secretDeps = {
      isServerless: true,
      sessionSecret: 'synthetic-stateless-session-secret-key-32bytes!',
    };

    const ssrfLogin = await handleGatewayLoginPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: 'UNIT_TOKEN_1234',
          endpointUrl: 'https://169.254.169.254/latest/meta-data',
        }),
      }),
      secretDeps
    );
    assert.equal(ssrfLogin.status, 400);

    const loginRes = await handleGatewayLoginPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: 'UNIT_TOKEN_1234',
          endpointUrl: 'https://mock-gas-gateway.example.com/exec',
          rememberDevice: true,
        }),
      }),
      {
        ...secretDeps,
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              ok: true,
              status: 'CONNECTED',
              eventId: 'EVT-LOGIN-1',
              syncedAt: '2026-12-11T00:00:00.000Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          ),
      }
    );
    assert.equal(loginRes.status, 200);
    const cookiePair = extractCookiePair(loginRes.headers.get('set-cookie'));
    assert.ok(cookiePair.startsWith(`${GATEWAY_COOKIE_NAME}=v1.`));

    const sessRes = await handleGatewaySessionGet(
      new Request('https://work-space-aap.vercel.app/api/gateway/session', {
        headers: { cookie: cookiePair },
      }),
      secretDeps
    );
    assert.equal(sessRes.status, 200);
    const sessJson = (await sessRes.json()) as Record<string, any>;
    assert.equal(sessJson.authenticated, true);
    assert.equal(sessJson.endpointHost, 'mock-gas-gateway.example.com');
    assert.equal(sessJson.endpointUrl, undefined);

    const tamperedSessRes = await handleGatewaySessionGet(
      new Request('https://work-space-aap.vercel.app/api/gateway/session', {
        headers: { cookie: `${cookiePair}tampered` },
      }),
      secretDeps
    );
    assert.equal(((await tamperedSessRes.json()) as Record<string, any>).authenticated, false);

    const dispatchRes = await handleGatewayDispatchPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/dispatch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: cookiePair,
        },
        body: JSON.stringify({ action: 'PING', Mem_ID: '00001' }),
      }),
      {
        ...secretDeps,
        fetchImpl: async (_url, init) => {
          const parsedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
          assert.equal(parsedBody.gatewayToken, 'UNIT_TOKEN_1234');
          return new Response(
            JSON.stringify({
              ok: true,
              eventId: 'EVT-DISP-1',
              syncedAt: '2026-12-11T00:01:00.000Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        },
      }
    );
    assert.equal(dispatchRes.status, 200);
    const dispJson = (await dispatchRes.json()) as Record<string, any>;
    assert.equal(dispJson.success, true);
    assert.equal(dispJson.eventId, 'EVT-DISP-1');

    const logoutRes = await handleGatewayLogoutPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/logout', {
        method: 'POST',
        headers: { cookie: cookiePair },
      }),
      secretDeps
    );
    assert.equal(logoutRes.status, 200);
    assert.ok((logoutRes.headers.get('set-cookie') || '').includes('Max-Age=0'));

    const postLogoutDispatch = await handleGatewayDispatchPost(
      new Request('https://work-space-aap.vercel.app/api/gateway/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', cookie: cookiePair },
        body: JSON.stringify({ action: 'PING' }),
      }),
      secretDeps
    );
    assert.equal(postLogoutDispatch.status, 401);
    console.log('✅ Test 5: /api/gateway/* encrypted HttpOnly cookie lifecycle & SSRF guards passed');
  }

  // 6. projectFiles secret exclusion
  {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'crd-export-test-'));
    try {
      fs.writeFileSync(path.join(tmpRoot, '.env'), 'SECRET=nope');
      fs.writeFileSync(path.join(tmpRoot, '.env.local'), 'AI_GATEWAY_API_KEY=nope');
      fs.writeFileSync(path.join(tmpRoot, 'private.pem'), 'KEY');
      fs.writeFileSync(path.join(tmpRoot, 'service-account.json'), '{}');
      fs.mkdirSync(path.join(tmpRoot, 'scripts'));
      fs.writeFileSync(path.join(tmpRoot, 'scripts', 'local.ps1'), 'echo 1');
      fs.mkdirSync(path.join(tmpRoot, 'docs'));
      fs.writeFileSync(path.join(tmpRoot, 'docs', 'DOC_B_SYNC_QUEUE.md'), 'pending');
      fs.mkdirSync(path.join(tmpRoot, '___vc'));
      fs.writeFileSync(path.join(tmpRoot, '___vc', '__env.encrypted'), 'ENCRYPTED');
      fs.writeFileSync(path.join(tmpRoot, 'foo.encrypted'), 'ENCRYPTED');
      fs.mkdirSync(path.join(tmpRoot, 'src'));
      fs.writeFileSync(path.join(tmpRoot, 'src', 'App.tsx'), 'export default function App() {}');

      const collected = collectProjectFiles(tmpRoot);
      const paths = collected.map((f) => f.path);
      assert.deepEqual(paths, ['src/App.tsx']);

      const prevVercel = process.env.VERCEL;
      try {
        process.env.VERCEL = '1';
        const serverlessRes = await handleProjectExportGet();
        assert.equal(serverlessRes.status, 200);
        const serverlessData = (await serverlessRes.json()) as {
          ok: boolean;
          files: Array<{ path: string }>;
          source: string;
        };
        assert.equal(serverlessData.ok, true);
        assert.equal(serverlessData.files.length, 0);
        assert.equal(serverlessData.source, 'vercel-serverless');
      } finally {
        if (prevVercel === undefined) delete process.env.VERCEL;
        else process.env.VERCEL = prevVercel;
      }

      const exportRes = await handleProjectExportGet();
      assert.equal(exportRes.status, 200);
      const exportData = (await exportRes.json()) as { ok: boolean; files: Array<{ path: string }> };
      assert.equal(exportData.ok, true);
      assert.ok(Array.isArray(exportData.files) && exportData.files.length > 0);
      assert.ok(!exportData.files.some((f) => f.path.includes('.env') || f.path.includes('___vc')));
      console.log('✅ Test 6: projectFiles strictly excludes .env*, ___vc, keys, scripts/, and serverless cwd');
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  }

  console.log('\n🎉 ALL 6 VERCEL API ROUTE TESTS PASSED!\n');
}

runTests().catch((err) => {
  console.error('❌ Test failure:', err);
  process.exit(1);
});
