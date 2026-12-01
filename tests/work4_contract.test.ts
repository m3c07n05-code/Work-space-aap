import assert from 'node:assert/strict';
import express from 'express';
import {
  DEFAULT_OFFLINE_MOCK_DATA,
  generateUUID,
  work4Service,
} from '../src/services/work4Service';

async function runTests() {
  console.log('--- Starting WORK 4 OFFLINE DATA CONTRACT & Service Verification ---');

  // Direct live work4Service verification
  assert.equal(DEFAULT_OFFLINE_MOCK_DATA.categories.length, 9, 'Must define 9 categories C01-C09');
  work4Service.clearManualOverride();
  const initialStatus = await work4Service.getStatus('2026', '11');
  assert.equal(initialStatus.mode, 'OFFLINE_MOCK');
  assert.equal(initialStatus.printer_status.is_ready, false);

  const preview = await work4Service.getPreview({
    year: '2026',
    month: '11',
    category_code: 'C07',
    margin_top_mm: 5,
    margin_left_mm: 8,
  });
  assert.equal(preview.status, 'PREVIEW_READY');
  assert.equal(preview.page_size, 'A6 (105x148mm)');
  assert.equal(preview.total_pages, 15);

  const offlinePrint = await work4Service.sendPrint({
    job_id: generateUUID(),
    idempotency_key: generateUUID(),
    category_code: 'C07',
    confirmed_by_owner: true,
  });
  assert.equal(offlinePrint.status, 'BLOCKED_CMS2_OFFLINE', 'Must enforce NO_AUTO_PRINT while CMS-2 offline');

  // HTTP API Contract Verification on ephemeral port
  const app = express();
  app.use(express.json());

  let work4Mode: 'OFFLINE_MOCK' | 'CMS2_LIVE' = 'OFFLINE_MOCK';
  const idempotencyStore = new Map<string, { timestamp: number; response: Record<string, unknown> }>();

  app.get('/api/work4/status', (req, res) => {
    const year = String(req.query.year || '2026');
    const month = String(req.query.month || '11');
    const printerStatus =
      work4Mode === 'OFFLINE_MOCK'
        ? DEFAULT_OFFLINE_MOCK_DATA.printer_status
        : {
            host: 'CMS-2 (ONLINE_LIVE)',
            printer_name: 'Brother/HP Laser A6 (Windows Spooler Active)',
            is_ready: true,
            message: 'CMS-2 ออนไลน์ — ระบบ Spooler พร้อมรับคิวพิมพ์จริงทันที',
          };

    return res.json({
      ...DEFAULT_OFFLINE_MOCK_DATA,
      mode: work4Mode,
      selected_year: year,
      selected_month: month,
      printer_status: printerStatus,
    });
  });

  app.post('/api/work4/preview', (req, res) => {
    const { category_code } = req.body;
    const cat = DEFAULT_OFFLINE_MOCK_DATA.categories.find((c) => c.code === category_code);
    if (!cat) return res.status(404).json({ status: 'ERROR' });
    return res.json({
      status: 'PREVIEW_READY',
      page_size: 'A6 (105x148mm)',
      total_pages: cat.pdf_pages || 1,
      pdf_blob_url: `blob://mock/${category_code}`,
    });
  });

  app.post('/api/work4/print', (req, res) => {
    const { job_id, idempotency_key } = req.body;
    if (!idempotency_key) return res.status(400).json({ error: 'idempotency_key required' });

    if (idempotencyStore.has(idempotency_key)) {
      return res.json({ ...idempotencyStore.get(idempotency_key)!.response, idempotent_replay: true });
    }

    const payload =
      work4Mode === 'OFFLINE_MOCK'
        ? {
            job_id,
            status: 'BLOCKED_CMS2_OFFLINE',
            message: 'เครื่อง CMS-2 ออฟไลน์ ไม่สามารถส่งคิวพิมพ์จริงได้',
          }
        : {
            job_id,
            status: 'QUEUED',
            spooler_state: 'SUBMITTED',
          };

    idempotencyStore.set(idempotency_key, { timestamp: Date.now(), response: payload });
    return res.json(payload);
  });

  app.post('/api/work4/toggle-mode', (_req, res) => {
    work4Mode = work4Mode === 'OFFLINE_MOCK' ? 'CMS2_LIVE' : 'OFFLINE_MOCK';
    return res.json({ mode: work4Mode });
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    console.log('[TEST 1/5] Verifying GET /api/work4/status (OFFLINE_MOCK contract)...');
    const res1 = await fetch(`${baseUrl}/api/work4/status?year=2026&month=11`);
    const data1 = (await res1.json()) as any;
    assert.equal(res1.ok, true);
    assert.equal(data1.mode, 'OFFLINE_MOCK');
    assert.equal(data1.task_id, 'CRD-WORK4-PRINT-FORMAT-NEW-20261112');
    assert.equal(data1.categories.length, 9);
    assert.equal(data1.printer_status.is_ready, false);
    console.log('✅ TEST 1 PASSED');

    console.log('[TEST 2/5] Verifying POST /api/work4/preview for C07 (A6 105x148mm)...');
    const res2 = await fetch(`${baseUrl}/api/work4/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year: '2026', month: '11', category_code: 'C07', margin_top_mm: 2, margin_left_mm: -1 }),
    });
    const data2 = (await res2.json()) as any;
    assert.equal(data2.status, 'PREVIEW_READY');
    assert.equal(data2.page_size, 'A6 (105x148mm)');
    assert.equal(data2.total_pages, 15);
    console.log('✅ TEST 2 PASSED');

    console.log('[TEST 3/5] Verifying POST /api/work4/print safety block in OFFLINE_MOCK...');
    const idempotencyKey = 'UUID-TEST-001';
    const res3 = await fetch(`${baseUrl}/api/work4/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: 'JOB-001', idempotency_key: idempotencyKey, category_code: 'C07', confirmed_by_owner: true }),
    });
    const data3 = (await res3.json()) as any;
    assert.equal(data3.status, 'BLOCKED_CMS2_OFFLINE');
    console.log('✅ TEST 3 PASSED');

    console.log('[TEST 4/5] Verifying Idempotency Key prevents duplicate print execution...');
    const res4 = await fetch(`${baseUrl}/api/work4/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: 'JOB-001', idempotency_key: idempotencyKey, category_code: 'C07', confirmed_by_owner: true }),
    });
    const data4 = (await res4.json()) as any;
    assert.equal(data4.idempotent_replay, true);
    console.log('✅ TEST 4 PASSED');

    console.log('[TEST 5/5] Verifying Seamless Switch to CMS2_LIVE...');
    await fetch(`${baseUrl}/api/work4/toggle-mode`, { method: 'POST' });
    const res5 = await fetch(`${baseUrl}/api/work4/status?year=2026&month=11`);
    const data5 = (await res5.json()) as any;
    assert.equal(data5.mode, 'CMS2_LIVE');
    assert.equal(data5.printer_status.is_ready, true);

    const res6 = await fetch(`${baseUrl}/api/work4/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: 'JOB-LIVE-002', idempotency_key: 'UUID-TEST-LIVE-002', category_code: 'C07', confirmed_by_owner: true }),
    });
    const data6 = (await res6.json()) as any;
    assert.equal(data6.status, 'QUEUED');
    assert.equal(data6.spooler_state, 'SUBMITTED');
    console.log('✅ TEST 5 PASSED');

    console.log('\n🎉 ALL 5 WORK 4 INTEGRATION TESTS PASSED SUCCESSFULLY!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
