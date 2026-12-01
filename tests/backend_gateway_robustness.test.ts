import http from 'node:http';
import { backendGateway, DEFAULT_GAS_URL } from '../src/services/backendGateway';
import { work4Service, resolveCms2StatusFromManifest } from '../src/services/work4Service';

async function runRobustnessTests() {
  console.log('===============================================================');
  console.log('🧪 Starting Backend Gateway & Work4 Robustness Test Suite');
  console.log('===============================================================\n');

  let serverMode: 'HTML_500' | 'EMPTY_404' | 'GAS_UNAUTHORIZED' | 'GAS_AUTHORIZED' | 'OK' = 'HTML_500';

  const server = http.createServer((req, res) => {
    if (serverMode === 'HTML_500') {
      res.writeHead(500, { 'Content-Type': 'text/html' });
      res.end('<html><body>500 Internal Server Error</body></html>');
    } else if (serverMode === 'EMPTY_404') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    } else if (serverMode === 'GAS_UNAUTHORIZED') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: 'Unauthorized: Invalid gateway token' }));
    } else if (serverMode === 'GAS_AUTHORIZED') {
      if (req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            manifest: {
              modules: [
                { componentId: 'MOD-1', title: 'Mock Module 1' },
                { componentId: 'MOD-2', title: 'Mock Module 2' },
              ],
            },
          })
        );
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, action: 'PING', status: 'CONNECTED' }));
      }
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, manifest: { modules: [] } }));
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as { port: number };
  const mockUrl = `http://127.0.0.1:${address.port}/exec?script.google.com=true`;
  const nonGasUrl = `http://127.0.0.1:${address.port}/api/gateway`;

  try {
    backendGateway.updateConfig({
      isSimulationMode: false,
      baseUrl: mockUrl,
      apiKey: 'real_secret_token_123',
    });

    // Test 1: readManifest with HTML 500
    console.log('[Test 1/10] Probing readManifest with HTTP 500 HTML error...');
    serverMode = 'HTML_500';
    const manifestRes = await backendGateway.readManifest(mockUrl);
    if (manifestRes.success !== false) {
      throw new Error(`Expected success: false, got: ${manifestRes.success}`);
    }
    const lastLog = backendGateway.getLogs()[0];
    if (lastLog.status !== 500) {
      throw new Error(`Expected log.status to be 500, got: ${lastLog.status}`);
    }
    if (
      typeof (lastLog.response as Record<string, unknown>)?.raw !== 'string' ||
      !String((lastLog.response as Record<string, unknown>).raw).includes('500 Internal Server Error')
    ) {
      throw new Error(`Expected raw HTML preserved in log.response, got: ${JSON.stringify(lastLog.response)}`);
    }
    console.log('  ✓ Test 1 Passed: readManifest preserved HTTP 500 and captured raw HTML.\n');

    // Test 2: dispatchAction (GAS mode) with HTML 500
    console.log('[Test 2/10] Probing dispatchAction (GAS mode) with HTTP 500 HTML error...');
    const dispatchRes = await backendGateway.dispatchAction('TEST_ACTION', { foo: 'bar' });
    if (dispatchRes.success !== false || dispatchRes.log.status !== 500) {
      throw new Error(`Expected failure status 500, got: ${JSON.stringify(dispatchRes.log)}`);
    }
    console.log('  ✓ Test 2 Passed: dispatchAction preserved HTTP 500 without stream crash.\n');

    // Test 3: testConnection on GAS mode with HTTP 500 HTML error
    console.log('[Test 3/10] Probing testConnection with HTTP 500 HTML error...');
    const pingErr = await backendGateway.testConnection();
    if (pingErr.success !== false || pingErr.status !== 500) {
      throw new Error(`Expected pingErr status 500, got: ${JSON.stringify(pingErr)}`);
    }
    console.log('  ✓ Test 3 Passed: testConnection surfaced HTTP 500 cleanly.\n');

    // Test 4: non-GAS endpoint with HTTP 404 plain text
    console.log('[Test 4/10] Probing non-GAS dispatchAction with HTTP 404 plain text...');
    backendGateway.updateConfig({ baseUrl: nonGasUrl });
    serverMode = 'EMPTY_404';
    const nonGasDispatch = await backendGateway.dispatchAction('TEST_NON_GAS', {});
    if (nonGasDispatch.log.status !== 404 || (nonGasDispatch.log.response as Record<string, unknown>)?.raw !== 'Not Found') {
      throw new Error(`Expected 404 Not Found, got: ${JSON.stringify(nonGasDispatch.log)}`);
    }
    console.log('  ✓ Test 4 Passed: non-GAS dispatchAction preserved HTTP 404 and raw text.\n');

    // Test 5: Placeholder token stripping and whitespace trimming
    console.log('[Test 5/10] Verifying placeholder token stripping & whitespace trimming...');
    backendGateway.updateConfig({
      baseUrl: `  ${mockUrl}  `,
      apiKey: 'SIMULATOR_LOCAL_MODE',
      isSimulationMode: false,
    });
    if (backendGateway.getConfig().apiKey !== '') {
      throw new Error(`Expected SIMULATOR_LOCAL_MODE stripped, got: ${backendGateway.getConfig().apiKey}`);
    }
    backendGateway.updateConfig({ apiKey: 'PLACEHOLDER_TOKEN', isSimulationMode: false });
    if (backendGateway.getConfig().apiKey !== '' || backendGateway.hasGatewayToken() !== false) {
      throw new Error('Expected PLACEHOLDER_TOKEN stripped and hasGatewayToken false');
    }
    if (backendGateway.getConfig().baseUrl !== mockUrl) {
      throw new Error(`Expected trimmed baseUrl, got: "${backendGateway.getConfig().baseUrl}"`);
    }
    backendGateway.updateConfig({ apiKey: '  real_secret_token_123  ' });
    if (backendGateway.getConfig().apiKey !== 'real_secret_token_123') {
      throw new Error(`Expected trimmed apiKey, got: "${backendGateway.getConfig().apiKey}"`);
    }
    console.log('  ✓ Test 5 Passed: Placeholders stripped and whitespace trimmed.\n');

    // Test 6: GAS Unauthorized error surfacing & Zero-Secret PING log
    console.log('[Test 6/10] Probing testConnection with GAS Unauthorized response...');
    serverMode = 'GAS_UNAUTHORIZED';
    const unauthRes = await backendGateway.testConnection();
    if (unauthRes.success !== false || !unauthRes.message.includes('Unauthorized: Invalid gateway token')) {
      throw new Error(`Expected Unauthorized message surfaced, got: ${JSON.stringify(unauthRes)}`);
    }
    const pingLog = backendGateway.getLogs()[0];
    if (pingLog.action !== 'PING' || 'token' in pingLog.payload) {
      throw new Error(`Expected Zero-Secret PING log without raw token, got: ${JSON.stringify(pingLog)}`);
    }
    console.log('  ✓ Test 6 Passed: Unauthorized error surfaced cleanly and Zero-Secret maintained.\n');

    // Test 7: verifyAndSync refreshes status & Live Payloads modules
    console.log('[Test 7/10] Verifying verifyAndSync updates status to connected and syncs modules...');
    serverMode = 'GAS_AUTHORIZED';
    const syncRes = await backendGateway.verifyAndSync();
    if (!syncRes.ping.success || !syncRes.manifestSuccess || syncRes.modulesCount !== 2) {
      throw new Error(`Expected verifyAndSync to succeed with 2 modules, got: ${JSON.stringify(syncRes)}`);
    }
    if (backendGateway.getConfig().status !== 'connected') {
      throw new Error(`Expected status connected, got: ${backendGateway.getConfig().status}`);
    }
    console.log('  ✓ Test 7 Passed: verifyAndSync transitioned to connected and synced 2 modules.\n');

    // Test 8: readManifest guard when in Simulation Mode
    console.log('[Test 8/10] Verifying readManifest returns early cleanly in Simulation Mode...');
    backendGateway.updateConfig({ isSimulationMode: true });
    const simManifestRes = await backendGateway.readManifest();
    if (simManifestRes.success !== false || !simManifestRes.error?.includes('โหมดจำลอง')) {
      throw new Error(`Expected simulation guard error, got: ${JSON.stringify(simManifestRes)}`);
    }
    console.log('  ✓ Test 8 Passed: readManifest cleanly guarded in Simulation Mode.\n');

    // Test 9: Zero-Hardcoded-URL default & missing URL guard
    console.log('[Test 9/10] Verifying no hardcoded GAS URL default and empty URL fails closed...');
    if (DEFAULT_GAS_URL !== '') {
      throw new Error(`Expected DEFAULT_GAS_URL to be empty string, got: "${DEFAULT_GAS_URL}"`);
    }
    backendGateway.updateConfig({ isSimulationMode: false, baseUrl: '', apiKey: 'real_secret_token_123' });
    const emptyUrlConn = await backendGateway.testConnection();
    if (emptyUrlConn.success !== false || backendGateway.getConfig().status !== 'offline') {
      throw new Error(`Expected empty URL to fail closed as offline, got: ${JSON.stringify(emptyUrlConn)}`);
    }
    console.log('  ✓ Test 9 Passed: Zero hardcoded GAS URL and empty URL fails closed cleanly.\n');

    // Test 10: work4Service resolves CMS2_LIVE / OFFLINE_MOCK from Manifest devices["CMS-2"]
    console.log('[Test 10/10] Verifying work4Service resolves CMS-2 status from Manifest...');
    const freshIso = new Date(Date.now() - 30_000).toISOString();
    const staleIso = new Date(Date.now() - 8 * 60_000).toISOString();
    const freshCheck = resolveCms2StatusFromManifest({
      modules: [],
      devices: { 'CMS-2': { deviceId: 'CMS-2', status: 'ONLINE', lastSeenIso: freshIso, printGate: 'LOCKED_ZERO_PAPER' } },
    });
    const staleCheck = resolveCms2StatusFromManifest({
      modules: [],
      devices: { 'CMS-2': { deviceId: 'CMS-2', status: 'ONLINE', lastSeenIso: staleIso } },
    });
    if (!freshCheck.isOnline || staleCheck.isOnline) {
      throw new Error(`Unexpected CMS-2 freshness check: fresh=${JSON.stringify(freshCheck)}, stale=${JSON.stringify(staleCheck)}`);
    }

    let cms2ManifestIso = freshIso;
    const cms2Server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: true,
          manifest: {
            devices: {
              'CMS-2': { deviceId: 'CMS-2', status: 'ONLINE', lastSeenIso: cms2ManifestIso, printGate: 'LOCKED_ZERO_PAPER' },
            },
            modules: [],
          },
        })
      );
    });
    await new Promise<void>((resolve) => cms2Server.listen(0, '127.0.0.1', () => resolve()));
    try {
      const cms2Port = (cms2Server.address() as { port: number }).port;
      backendGateway.updateConfig({
        isSimulationMode: false,
        baseUrl: `http://127.0.0.1:${cms2Port}/exec?script.google.com=true`,
        apiKey: 'real_secret_token_123',
      });
      await backendGateway.readManifest(undefined, { background: true });
      work4Service.clearManualOverride();
      const liveStatus = await work4Service.getStatus('2026', '11');
      if (liveStatus.mode !== 'CMS2_LIVE' || !liveStatus.printer_status.is_ready) {
        throw new Error(`Expected CMS2_LIVE from fresh Manifest, got: ${JSON.stringify(liveStatus)}`);
      }
      cms2ManifestIso = staleIso;
      await backendGateway.readManifest(undefined, { background: true });
      const offlineStatus = await work4Service.getStatus('2026', '11');
      if (offlineStatus.mode !== 'OFFLINE_MOCK' || offlineStatus.printer_status.is_ready) {
        throw new Error(`Expected OFFLINE_MOCK from stale Manifest, got: ${JSON.stringify(offlineStatus)}`);
      }
    } finally {
      cms2Server.close();
    }
    console.log('  ✓ Test 10 Passed: work4Service dynamically switches CMS2_LIVE/OFFLINE_MOCK cleanly.\n');

    console.log('===============================================================');
    console.log('🎉 ALL 10 ROBUSTNESS TESTS PASSED CLEANLY (Zero Stream / Fail-Closed Verified)');
    console.log('===============================================================');
  } finally {
    server.close();
  }
}

runRobustnessTests().catch((err) => {
  console.error('Robustness test failed:', err);
  process.exit(1);
});
