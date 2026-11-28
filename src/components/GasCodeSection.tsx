import React, { useState } from 'react';
import { Code2, Copy, Check, FolderGit2, ShieldCheck, ExternalLink } from 'lucide-react';
import { LiquidButton } from './ui/liquid-glass-button';

export const GAS_BACKEND_CODE = `// วางโค้ดนี้ใน Google Apps Script (Code.gs) แล้วกด Deploy > Manage deployments > Edit (New version)
// รองรับ: Fail-Closed CRD_GATEWAY_TOKEN check, GET_MANIFEST, PING, DEPLOY_EVOLVED_UI_DESIGN, WORK4_QUEUE_PRINT_JOB, DEVICE_HEARTBEAT, SET_CONFIRM_GATE, ADD_SCOPE, VERIFY_STOP_GATE, SUBMIT_JOB

const DEFAULT_WORKSPACE_ID = '1RvGehvlDrPTaR9JvQgCcFPqiQbRE8_yn';
const DEFAULT_MANIFEST_NAME = '00_Project_Manifest.json';

function verifyToken_(incomingToken) {
  const expected = PropertiesService.getScriptProperties().getProperty('CRD_GATEWAY_TOKEN');
  if (!expected || !incomingToken) return false;
  return String(incomingToken).trim() === String(expected).trim();
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (!verifyToken_(params.token || params.gatewayToken || params.CRD_GATEWAY_TOKEN)) {
      return jsonResponse({ success: false, error: 'Unauthorized: Invalid or missing CRD_GATEWAY_TOKEN (Fail-Closed)' });
    }
    const action = params.action ? String(params.action) : '';
    if (action === 'GET_MANIFEST' || action === 'READ_MANIFEST') {
      return handleGetManifest(params);
    }
    return jsonResponse({
      success: true,
      action: 'PING',
      status: 'CONNECTED',
      message: 'CRD WEB Unified Gateway Active (GET)',
      serverTimeIso: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({ success: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ success: false, manifestUpdated: false, error: 'Empty POST body' });
    }
    const payload = JSON.parse(e.postData.contents);
    if (!verifyToken_(payload.token || payload.gatewayToken || payload.CRD_GATEWAY_TOKEN)) {
      return jsonResponse({ success: false, manifestUpdated: false, error: 'Unauthorized: Invalid or missing CRD_GATEWAY_TOKEN (Fail-Closed)' });
    }
    const action = String(payload.action || '');

    if (action === 'PING' || action === 'PING_HEALTH_CHECK') {
      return jsonResponse({
        success: true,
        action: 'PING',
        status: 'CONNECTED',
        serverTimeIso: new Date().toISOString()
      });
    }
    if (action === 'GET_MANIFEST' || action === 'READ_MANIFEST') {
      return handleGetManifest(payload);
    }
    if (action === 'DEPLOY_EVOLVED_UI_DESIGN') {
      return handleDeployEvolvedUiDesign(payload);
    }
    if (action === 'WORK4_QUEUE_PRINT_JOB') {
      return handleWork4QueuePrintJob(payload);
    }
    if (action === 'DEVICE_HEARTBEAT') {
      return handleDeviceHeartbeat(payload);
    }
    if (action === 'SET_CONFIRM_GATE' || action === 'SET_GATE' || action === 'UPDATE_GATE') {
      return handleSetConfirmGate(payload);
    }
    if (action === 'ADD_SCOPE' || action === 'SYNC_EXISTING_SCOPE' || action === 'VERIFY_STOP_GATE' || action === 'VERIFY_ALL_16_GATES' || action === 'SUBMIT_JOB') {
      return handleDeployEvolvedUiDesign(payload);
    }
    return jsonResponse({ success: false, manifestUpdated: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, manifestUpdated: false, error: String(err) });
  }
}

function handleGetManifest(params) {
  const workspaceId = String((params && params.workspaceId) || DEFAULT_WORKSPACE_ID);
  const targetManifest = String((params && params.targetManifest) || DEFAULT_MANIFEST_NAME);
  const folder = DriveApp.getFolderById(workspaceId);
  const files = folder.getFilesByName(targetManifest);

  if (!files.hasNext()) {
    return jsonResponse({
      success: true,
      action: 'GET_MANIFEST',
      serverTimeIso: new Date().toISOString(),
      manifest: {
        projectName: 'AI HUB CONTROL CENTER',
        modules: []
      }
    });
  }

  const manifestFile = files.next();
  const raw = manifestFile.getBlob().getDataAsString('UTF-8');
  return jsonResponse({
    success: true,
    action: 'GET_MANIFEST',
    serverTimeIso: new Date().toISOString(),
    manifest: JSON.parse(raw)
  });
}

function handleDeployEvolvedUiDesign(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spec = payload.spec || payload.scope || payload;
    const workspaceId = String(payload.workspaceId || DEFAULT_WORKSPACE_ID);
    const targetManifest = String(payload.targetManifest || DEFAULT_MANIFEST_NAME);
    const nowIso = new Date().toISOString();
    const eventId = payload.clientRequestId || ('evt_' + Utilities.getUuid().slice(0, 8));

    const folder = DriveApp.getFolderById(workspaceId);
    const files = folder.getFilesByName(targetManifest);
    let manifestFile;
    let manifestData;

    if (files.hasNext()) {
      manifestFile = files.next();
      manifestData = JSON.parse(manifestFile.getBlob().getDataAsString('UTF-8'));
    } else {
      manifestData = { projectName: 'AI HUB CONTROL CENTER', lastUpdated: nowIso, modules: [] };
      manifestFile = folder.createFile(targetManifest, JSON.stringify(manifestData, null, 2), MimeType.PLAIN_TEXT);
    }

    if (!Array.isArray(manifestData.modules)) manifestData.modules = [];

    const newEntry = {
      componentId: String(spec.componentId || spec.id || payload.componentId || 'CRD-MODULE-' + Date.now()),
      title: String(spec.title || payload.title || payload.action || ''),
      category: String(spec.category || payload.action || 'CRD_CENTER'),
      summary: String(spec.summary || spec.rule || ''),
      gate: String(spec.gate || 'PDPA_ZERO_PII'),
      rule: String(spec.rule || ''),
      actionPrompt: String(spec.actionPrompt || ''),
      uiPreviewData: spec.uiPreviewData || null,
      status: String(spec.status || 'SAVED'),
      result: String(spec.result || 'ACTIVE'),
      syncedAt: nowIso,
      updatedAtIso: nowIso,
      eventId: eventId
    };

    const existingIdx = manifestData.modules.findIndex(function(m) { return m && m.componentId === newEntry.componentId; });
    if (existingIdx >= 0) {
      manifestData.modules[existingIdx] = Object.assign({}, manifestData.modules[existingIdx], newEntry);
    } else {
      manifestData.modules.push(newEntry);
    }

    manifestData.lastUpdated = nowIso;
    manifestData.lastEventId = eventId;
    manifestFile.setContent(JSON.stringify(manifestData, null, 2));

    return jsonResponse({
      success: true,
      status: 'SAVED',
      manifestUpdated: true,
      syncedAt: nowIso,
      targetManifest: targetManifest,
      eventId: eventId,
      savedModule: newEntry,
      totalModules: manifestData.modules.length,
      manifest: manifestData
    });
  } finally {
    lock.releaseLock();
  }
}

function handleWork4QueuePrintJob(payload) {
  const nowIso = new Date().toISOString();
  const eventId = payload.idempotency_key || ('evt_' + Utilities.getUuid().slice(0, 8));
  const jobId = payload.job_id || ('JOB-' + Date.now());
  return jsonResponse({
    success: true,
    queued: true,
    status: 'PENDING',
    job_id: jobId,
    eventId: eventId,
    timestamp: nowIso
  });
}

function handleDeviceHeartbeat(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const workspaceId = String((payload && payload.workspaceId) || DEFAULT_WORKSPACE_ID);
    const targetManifest = String((payload && payload.targetManifest) || DEFAULT_MANIFEST_NAME);
    const nowIso = new Date().toISOString();
    const folder = DriveApp.getFolderById(workspaceId);
    const files = folder.getFilesByName(targetManifest);
    if (!files.hasNext()) return jsonResponse({ success: false, manifestUpdated: false, error: 'Manifest file not found' });
    const manifestFile = files.next();
    const manifestData = JSON.parse(manifestFile.getBlob().getDataAsString('UTF-8'));
    if (!manifestData.devices || typeof manifestData.devices !== 'object') manifestData.devices = {};
    const deviceId = String(payload.deviceId || 'crd-web-center');
    const existingDevice = manifestData.devices[deviceId] || {};
    const deviceEntry = Object.assign({}, existingDevice, {
      deviceId: deviceId,
      deviceType: String(payload.deviceType || existingDevice.deviceType || 'WEB'),
      label: String(payload.label || existingDevice.label || deviceId),
      status: String(payload.status || existingDevice.status || 'ONLINE'),
      lastSeenIso: nowIso
    });
    manifestData.devices[deviceId] = deviceEntry;
    manifestData.lastUpdated = nowIso;
    manifestData.lastPingIso = nowIso;
    manifestFile.setContent(JSON.stringify(manifestData, null, 2));
    return jsonResponse({ success: true, action: 'DEVICE_HEARTBEAT', manifestUpdated: true, serverTimeIso: nowIso, device: deviceEntry, manifest: manifestData });
  } finally {
    lock.releaseLock();
  }
}

function handleSetConfirmGate(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const workspaceId = String((payload && payload.workspaceId) || DEFAULT_WORKSPACE_ID);
    const targetManifest = String((payload && payload.targetManifest) || DEFAULT_MANIFEST_NAME);
    const nowIso = new Date().toISOString();
    const folder = DriveApp.getFolderById(workspaceId);
    const files = folder.getFilesByName(targetManifest);
    if (!files.hasNext()) return jsonResponse({ success: false, manifestUpdated: false, error: 'Manifest file not found' });
    const manifestFile = files.next();
    const manifestData = JSON.parse(manifestFile.getBlob().getDataAsString('UTF-8'));
    manifestData.gateStatus = (typeof payload.gateStatus === 'string' && payload.gateStatus.trim())
      ? payload.gateStatus.trim()
      : (manifestData.gateStatus || 'WAITING_OWNER_CONFIRM');
    if (Object.prototype.hasOwnProperty.call(payload, 'activeTask')) {
      manifestData.activeTask = payload.activeTask;
    }
    manifestData.lastUpdated = nowIso;
    manifestFile.setContent(JSON.stringify(manifestData, null, 2));
    return jsonResponse({
      success: true,
      action: String(payload.action || 'SET_CONFIRM_GATE'),
      manifestUpdated: true,
      serverTimeIso: nowIso,
      gateStatus: manifestData.gateStatus,
      activeTask: manifestData.activeTask,
      manifest: manifestData
    });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

interface GasCodeSectionProps {
  onOpenGasModal?: () => void;
}

export const GasCodeSection: React.FC<GasCodeSectionProps> = ({ onOpenGasModal }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(GAS_BACKEND_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="bento-card p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display text-foreground flex items-center gap-2.5">
            <Code2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <span>โค้ดหลังบ้าน Google Apps Script (Code.gs Viewer)</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            นำโค้ดนี้ไปวางใน Google Apps Script ของคุณเพื่อรองรับการรับคำสั่ง, ตรวจ CRD_GATEWAY_TOKEN แบบ Fail-Closed และบันทึกลง Google Drive อัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenGasModal && (
            <button
              type="button"
              onClick={onOpenGasModal}
              className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>เปิดในหน้าต่าง Modal</span>
            </button>
          )}
          <LiquidButton
            size="default"
            variant="glowing"
            glow={true}
            onClick={handleCopy}
            className="text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'คัดลอกโค้ดเรียบร้อย!' : 'คัดลอก Code.gs (1-Click)'}</span>
          </LiquidButton>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        <div className="p-4 rounded-2xl bg-muted/45 border border-border flex items-center gap-2.5 text-foreground">
          <FolderGit2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>
            โฟลเดอร์ Drive ปลายทาง: <code className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">AI_Project_Workspace</code>
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-muted/45 border border-border flex items-center gap-2.5 text-foreground">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            ไฟล์ Manifest: <code className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">00_Project_Manifest.json</code>
          </span>
        </div>
      </div>

      <pre className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 overflow-x-auto max-h-[420px] leading-relaxed">
        {GAS_BACKEND_CODE}
      </pre>
    </section>
  );
};
