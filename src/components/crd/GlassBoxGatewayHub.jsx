import React, { useEffect, useState } from 'react';
import {
  Wifi,
  RefreshCw,
  SlidersHorizontal,
  Copy,
  Check,
  CheckCircle2,
  Download,
  X,
  Code2,
  ShieldCheck,
  ShieldAlert,
  FileJson,
  Send,
  Trash2,
  Clock,
  Activity,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { useWorkStore } from '@/lib/crd-work-store';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import { dispatchOpenGatewayModal, useCrdGateSync } from '@/lib/workspace-ui-store';
import {
  CONFIRM_GATE_STATUSES,
  SYNCED_REPO_META,
  DEFAULT_GAS_WEB_APP_URL,
  WORKSPACE_FOLDER_ID,
  MANIFEST_FILE_NAME,
  useBackendGatewayState,
  resolveBackendTarget,
  syncWork4Manifest,
  sendToUserBackend,
  setConfirmGate,
  sendDeviceHeartbeat,
  clearLivePayloads,
} from '@/lib/user-backend-service';

const GOOGLE_APPS_SCRIPT_RECEIVER = `// GitHub Baseline: ${SYNCED_REPO_META.repo} (${SYNCED_REPO_META.branch} @ ${SYNCED_REPO_META.commit})
// วางโค้ดนี้ใน Google Apps Script (Code.gs) แล้วกด Deploy > Manage deployments > Edit (New version)
// รองรับ: GET_MANIFEST, PING, DEPLOY_EVOLVED_UI_DESIGN, WORK4_QUEUE_PRINT_JOB, DEVICE_HEARTBEAT, SET_CONFIRM_GATE

const DEFAULT_WORKSPACE_ID = '${WORKSPACE_FOLDER_ID}';
const DEFAULT_MANIFEST_NAME = '${MANIFEST_FILE_NAME}';

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';
    if (action === 'GET_MANIFEST' || action === 'READ_MANIFEST') {
      return handleGetManifest(e.parameter);
    }
    if (action === 'PING') {
      return jsonResponse({
        success: true,
        action: 'PING',
        status: 'CONNECTED',
        message: 'CRD WEB x NexusLedger Gateway Active (GET)',
        serverTimeIso: new Date().toISOString()
      });
    }
    return jsonResponse({
      status: 'ONLINE',
      service: 'CRD CENTER V2 x NexusLedger Manifest Gateway (${SYNCED_REPO_META.commit})',
      timestamp: new Date().toISOString()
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
      manifest: { projectName: 'AI HUB CONTROL CENTER', gateStatus: 'WAITING_OWNER_CONFIRM', modules: [] }
    });
  }
  const raw = files.next().getBlob().getDataAsString('UTF-8');
  return jsonResponse({
    success: true,
    action: 'GET_MANIFEST',
    serverTimeIso: new Date().toISOString(),
    manifest: JSON.parse(raw)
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
    const prev = manifestData.devices[deviceId] || {};
    const deviceEntry = Object.assign({}, prev, {
      deviceId: deviceId,
      deviceType: String(payload.deviceType || prev.deviceType || 'WEB'),
      label: String(payload.label || prev.label || deviceId),
      status: String(payload.status || prev.status || 'ONLINE'),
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

function handleDeployEvolvedUiDesign(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const workspaceId = String((payload && payload.workspaceId) || DEFAULT_WORKSPACE_ID);
    const targetManifest = String((payload && payload.targetManifest) || DEFAULT_MANIFEST_NAME);
    const nowIso = new Date().toISOString();
    const eventId = payload.clientRequestId || ('evt_' + Utilities.getUuid().slice(0, 8));
    const folder = DriveApp.getFolderById(workspaceId);
    const files = folder.getFilesByName(targetManifest);
    if (!files.hasNext()) return jsonResponse({ success: false, manifestUpdated: false, error: 'Manifest file not found' });
    const manifestFile = files.next();
    const manifestData = JSON.parse(manifestFile.getBlob().getDataAsString('UTF-8'));
    if (!Array.isArray(manifestData.modules)) manifestData.modules = [];
    const spec = payload.spec || {};
    const newEntry = {
      componentId: String(spec.componentId || payload.componentId || 'CRD-MODULE'),
      title: String(spec.title || payload.title || ''),
      category: String(spec.category || 'CRD_CENTER'),
      gate: String(spec.gate || 'PDPA_ZERO_PII'),
      summary: String(spec.summary || ''),
      status: String(spec.status || 'SAVED'),
      result: String(spec.result || 'ACTIVE'),
      uiPreviewData: spec.uiPreviewData || null,
      syncedAt: nowIso,
      updatedAtIso: nowIso,
      eventId: eventId
    };
    const idx = manifestData.modules.findIndex(function(m) { return m && m.componentId === newEntry.componentId; });
    if (idx >= 0) manifestData.modules[idx] = Object.assign({}, manifestData.modules[idx], newEntry);
    else manifestData.modules.push(newEntry);
    manifestData.lastUpdated = nowIso;
    manifestData.lastEventId = eventId;
    manifestFile.setContent(JSON.stringify(manifestData, null, 2));
    return jsonResponse({ success: true, status: 'SAVED', manifestUpdated: true, syncedAt: nowIso, targetManifest: targetManifest, eventId: eventId, totalModules: manifestData.modules.length, manifest: manifestData });
  } finally {
    lock.releaseLock();
  }
}

function handleWork4QueuePrintJob(payload) {
  return jsonResponse({
    success: true,
    queued: true,
    status: 'PENDING',
    job_id: payload.job_id || ('JOB-' + Date.now()),
    eventId: payload.idempotency_key || ('evt_' + Utilities.getUuid().slice(0, 8)),
    timestamp: new Date().toISOString()
  });
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

export default function GlassBoxGatewayHub({ onSelectWork: _onSelectWork, onOpenLogsModal }) {
  const { tone } = useThemeTone();
  const gateSync = useCrdGateSync();
  const { config, telemetry, livePayloads = [], manifestState } = useBackendGatewayState();
  const { workData, workConfigs } = useWorkStore();
  const [isSyncingManifest, setIsSyncingManifest] = useState(false);
  const [isDispatchingWork4, setIsDispatchingWork4] = useState(false);
  const [isTogglingGate, setIsTogglingGate] = useState(false);
  const [isSendingHeartbeat, setIsSendingHeartbeat] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copiedGasCode, setCopiedGasCode] = useState(false);

  const target = resolveBackendTarget();
  const hasConfiguredUrl = Boolean(target.isExternal && target.url) || gateSync.hasUrl;
  const hasToken = Boolean(config.apiKey?.trim()) || gateSync.hasToken;
  const isGatewayReady = hasConfiguredUrl && hasToken && !gateSync.isSimulation;
  const displayUrl =
    config.webhookUrl?.trim() || config.baseUrl?.trim() || DEFAULT_GAS_WEB_APP_URL;

  const currentGate =
    manifestState?.gateStatus === CONFIRM_GATE_STATUSES.APPROVED
      ? CONFIRM_GATE_STATUSES.APPROVED
      : CONFIRM_GATE_STATUSES.WAITING;
  const isGateApproved = currentGate === CONFIRM_GATE_STATUSES.APPROVED;
  const devicesCount = manifestState?.devices ? Object.keys(manifestState.devices).length : 0;

  const isErrorState = telemetry.lastStatus === 'error' || !isGatewayReady;
  const connectionLabel = !isGatewayReady
    ? 'ล็อกอยู่'
    : telemetry.lastStatus === 'error'
    ? 'ขาดการเชื่อม'
    : isGateApproved
    ? 'พร้อมใช้'
    : 'เชื่อมต่อแล้ว';

  const latencyDisplay =
    typeof telemetry.lastLatencyMs === 'number' ? `${telemetry.lastLatencyMs} ms` : '-- ms';
  const syncTimeDisplay = telemetry.lastSyncTime || 'รอซิงค์';

  // Fail-Closed 60s visibility-aware auto-poll ONLY when Gateway is configured & tab visible
  useEffect(() => {
    if (!isGatewayReady || typeof document === 'undefined') return undefined;

    const pollIfVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncWork4Manifest();
      }
    };

    const intervalId = window.setInterval(pollIfVisible, 60000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [isGatewayReady]);

  const handleSyncWork4Manifest = async () => {
    if (!isGatewayReady) {
      dispatchOpenGatewayModal();
      return;
    }
    setIsSyncingManifest(true);
    const res = await syncWork4Manifest();
    setIsSyncingManifest(false);

    if (res.success) {
      const gateText = res.manifestState?.gateStatus || currentGate;
      toast.success(`CORS JSON ACK · ${gateText} (${res.latencyMs ?? telemetry.lastLatencyMs ?? 0}ms)`);
    } else {
      toast.error(`Ping ไม่สำเร็จ: ${res.error}`);
    }
  };

  const handleToggleConfirmGate = async (targetGate) => {
    if (isTogglingGate) return;
    if (!isGatewayReady) {
      dispatchOpenGatewayModal();
      return;
    }
    setIsTogglingGate(true);
    const res = await setConfirmGate(targetGate, {
      source: 'CRD_WEB_GATEWAY_BAR',
      repoCommit: SYNCED_REPO_META.commit,
      physicalPaper: 0,
      zeroPii: true,
    });
    setIsTogglingGate(false);

    if (res.success && res.manifestUpdated) {
      toast.success(`${res.gateStatus || targetGate} (${res.latencyMs}ms)`);
    } else {
      toast.error(`สลับสิทธิ์ไม่สำเร็จ: ${res.error}`);
    }
  };

  const handleSendHeartbeat = async () => {
    if (isSendingHeartbeat) return;
    if (!isGatewayReady) {
      dispatchOpenGatewayModal();
      return;
    }
    setIsSendingHeartbeat(true);
    const res = await sendDeviceHeartbeat({
      deviceId: 'crd-web-center',
      deviceType: 'WEB',
      label: 'CRD WEB',
      status: 'ONLINE',
    });
    setIsSendingHeartbeat(false);

    if (res.success && res.manifestUpdated) {
      toast.success(`Heartbeat OK (${res.latencyMs}ms)`);
    } else {
      toast.error(`Heartbeat ล้มเหลว: ${res.error}`);
    }
  };

  const handleDispatchWork4ToGateway = async () => {
    if (!isGatewayReady) {
      dispatchOpenGatewayModal();
      return;
    }
    if (!isGateApproved) {
      toast.error('กรุณาสลับด่าน Confirm Gate เป็น APPROVED ก่อนส่ง');
      return;
    }
    setIsDispatchingWork4(true);
    const work4Config = (workConfigs || []).find((w) => w.id === 4) || {};
    const work4Items = workData?.[4] || [];

    const res = await sendToUserBackend('', {
      action: 'DEPLOY_EVOLVED_UI_DESIGN',
      event: 'UPDATE_WORK4_MANIFEST',
      componentId: 'CRD-WORK-4',
      workId: 4,
      title: `WORK 4 Print Studio (${work4Config.status || 'กำลังทำ'})`,
      status: work4Config.status || 'กำลังทำ',
      count: `${work4Items.length} รายการ`,
      desc: 'Zero-PII aggregate status sync · Physical Paper = 0',
      gate: 'PDPA_ZERO_PII',
      spec: {
        componentId: 'CRD-WORK-4',
        title: `WORK 4 Print Studio (${work4Config.status || 'กำลังทำ'})`,
        category: 'WORK_4',
        gate: 'PDPA_ZERO_PII',
        summary: `จำนวนรายการรวม ${work4Items.length} รายการ (Zero-PII · Physical Paper = 0)`,
        status: work4Config.status || 'กำลังทำ',
        result: currentGate,
        uiPreviewData: {
          workId: 4,
          totalItems: work4Items.length,
          gateStatus: currentGate,
          physicalPaper: 0,
          zeroPiiVerified: true,
        },
      },
    });
    setIsDispatchingWork4(false);

    if (res.success && res.manifestUpdated) {
      toast.success(`ซิงก์ WORK 4 สำเร็จ (${res.latencyMs ?? 0}ms)`);
    } else {
      toast.error(`ซิงก์ล้มเหลว: ${res.error}`);
    }
  };

  const handleCopyUrl = () => {
    if (!hasConfiguredUrl) {
      toast.error('ยังไม่ได้ตั้งค่า Gateway URL');
      return;
    }
    navigator.clipboard.writeText(displayUrl);
    setCopiedUrl(true);
    toast.success('คัดลอก URL แล้ว');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyGasCode = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_RECEIVER);
    setCopiedGasCode(true);
    toast.success('คัดลอก Code.gs แล้ว');
    setTimeout(() => setCopiedGasCode(false), 2000);
  };

  const handleDownloadGasCode = () => {
    const blob = new Blob([GOOGLE_APPS_SCRIPT_RECEIVER], {
      type: 'application/javascript;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Code-${SYNCED_REPO_META.commit}.gs`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div id="crd-gateway-control-bar" className="bento-card p-5 sm:p-6 space-y-4 min-w-0 overflow-hidden">
      {/* Top Hero Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center bg-white/90 dark:bg-slate-800/85 border border-slate-200/85 dark:border-slate-700/70 shadow-2xs">
            <Wifi
              className={`h-5 w-5 ${
                isErrorState ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-foreground text-base sm:text-lg">
                ศูนย์ควบคุม Gateway
              </h2>
              <span
                data-gateway-connection-pill
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  !isGatewayReady
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35'
                    : telemetry.lastStatus === 'error'
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35'
                    : isGateApproved
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    !isGatewayReady || telemetry.lastStatus === 'error'
                      ? 'bg-rose-500'
                      : isGateApproved
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                />
                <span>{connectionLabel}</span>
              </span>
              <span
                data-gateway-latency-pill
                className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 font-mono tabular-nums text-[11px] font-semibold"
              >
                {latencyDisplay}
              </span>
            </div>

            {/* Compact Status Chips for Manifest & Heartbeat */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/70 border border-border/70 font-mono tabular-nums">
                <FileJson className="h-3 w-3 text-indigo-500 shrink-0" />
                <span>00_Project_Manifest.json · {manifestState?.modulesCount ?? 0}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/70 border border-border/70 font-mono tabular-nums">
                <Activity className="h-3 w-3 text-sky-500 shrink-0" />
                <span>Heartbeat · {devicesCount} · {syncTimeDisplay}</span>
              </span>
              {telemetry.lastError && (
                <span className="text-rose-600 dark:text-rose-400 font-medium truncate max-w-xs">
                  {telemetry.lastError}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Crisp Action Strip */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-gateway-ping-btn
            onClick={handleSyncWork4Manifest}
            disabled={isSyncingManifest}
            className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 ${
                isSyncingManifest ? 'animate-spin' : ''
              }`}
            />
            <span>{isSyncingManifest ? 'กำลัง Ping...' : 'ทดสอบ Ping'}</span>
          </button>

          <button
            type="button"
            onClick={handleSendHeartbeat}
            disabled={isSendingHeartbeat}
            className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Activity
              className={`h-3.5 w-3.5 text-sky-600 dark:text-sky-400 ${
                isSendingHeartbeat ? 'animate-pulse' : ''
              }`}
            />
            <span>ส่ง Heartbeat</span>
          </button>

          {onOpenLogsModal && (
            <button
              type="button"
              onClick={onOpenLogsModal}
              className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-indigo-500" />
              <span>ดู Payload</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCodeModal(true)}
            className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
            <span>Code.gs</span>
          </button>

          <button
            type="button"
            onClick={dispatchOpenGatewayModal}
            className="bento-pill-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>ตั้งค่า Gateway</span>
          </button>
        </div>
      </div>

      {/* Owner Confirmation Gate Toggle Bar (WAITING_OWNER_CONFIRM <-> APPROVED) */}
      <div className="rounded-2xl bg-muted/45 dark:bg-slate-900/70 border border-border/80 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border ${
              isGateApproved
                ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/12 border-amber-500/30 text-amber-600 dark:text-amber-400'
            }`}
          >
            {isGateApproved ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-foreground">สิทธิ์อนุมัติงาน</span>
            <code
              data-confirm-gate-badge
              className={`font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                isGateApproved
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {currentGate}
            </code>
          </div>
        </div>

        <div
          role="group"
          aria-label="สลับด่านยืนยัน WAITING_OWNER_CONFIRM หรือ APPROVED"
          className="inline-flex items-center gap-3 px-3.5 py-2 rounded-full bg-card/85 border border-border/90 shadow-xs shrink-0 self-start md:self-auto"
        >
          <button
            type="button"
            disabled={isTogglingGate}
            onClick={() => handleToggleConfirmGate(CONFIRM_GATE_STATUSES.WAITING)}
            className={`text-xs font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              !isGateApproved
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            WAITING_OWNER_CONFIRM
          </button>

          <LiquidToggle
            size={34}
            tone={tone}
            checked={isGateApproved}
            disabled={isTogglingGate}
            onCheckedChange={(nextApproved) =>
              handleToggleConfirmGate(
                nextApproved
                  ? CONFIRM_GATE_STATUSES.APPROVED
                  : CONFIRM_GATE_STATUSES.WAITING
              )
            }
            icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
            label="สลับด่านยืนยันเจ้าของงาน WAITING_OWNER_CONFIRM หรือ APPROVED"
          />

          <button
            type="button"
            disabled={isTogglingGate}
            onClick={() => handleToggleConfirmGate(CONFIRM_GATE_STATUSES.APPROVED)}
            className={`text-xs font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              isGateApproved
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            APPROVED
          </button>
        </div>
      </div>

      {/* Compact Endpoint & Work4 Sync Strip */}
      <div className="rounded-2xl bg-muted/45 dark:bg-slate-950/65 border border-border/75 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs font-mono min-w-0">
          <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-foreground truncate select-all" title={displayUrl}>
            {displayUrl || 'ยังไม่ได้ตั้งค่า /exec'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {hasConfiguredUrl && (
            <button
              type="button"
              onClick={handleCopyUrl}
              className="bento-pill-btn h-8 px-3 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              <span>{copiedUrl ? 'คัดลอกแล้ว' : 'คัดลอก URL'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDispatchWork4ToGateway}
            disabled={isDispatchingWork4 || !isGatewayReady || !isGateApproved}
            className="bento-pill-btn h-8 px-3 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>ซิงก์ WORK 4</span>
          </button>
        </div>
      </div>

      {/* Verified Live Payloads Table */}
      <div className="rounded-2xl bg-muted/40 dark:bg-slate-950/55 border border-border/75 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <FileJson className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h4 className="font-bold text-foreground">
              Verified Live Payloads ({MANIFEST_FILE_NAME})
            </h4>
            <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              · {livePayloads.length} รายการยืนยันแล้ว
            </span>
          </div>

          {livePayloads.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearLivePayloads();
                toast.info('ล้างประวัติตาราง Live Payloads แล้ว');
              }}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>ล้างตาราง</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border/70 bg-card">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/70 bg-muted/45 text-muted-foreground">
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">เวลาซิงค์ (syncedAt)</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">งาน / Action</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ไฟล์ปลายทาง</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">สถานะยืนยัน</th>
                <th className="py-2.5 px-3 font-semibold">รายละเอียด JSON (Zero-PII)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {livePayloads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 px-4 text-center text-muted-foreground">
                    ยังไม่มีรายการในตาราง Live Payloads — ระบบจะบันทึกเฉพาะเมื่อได้รับ JSON ยืนยัน{' '}
                    <code className="font-mono text-foreground">success === true</code> และ{' '}
                    <code className="font-mono text-foreground">manifestUpdated === true</code> จริงเท่านั้น
                  </td>
                </tr>
              ) : (
                livePayloads.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/35 transition-colors">
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                        <span>{item.syncedAt}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                      {item.workId ? `WORK ${item.workId} · ` : ''}
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">
                        {item.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap text-muted-foreground">
                      {item.targetFile || MANIFEST_FILE_NAME}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-emerald-600 dark:text-emerald-400">
                      manifestUpdated: true
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground max-w-xs truncate font-mono">
                      {item.summary || JSON.stringify(item.serverResponse)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apps Script Receiver Code Modal (Synced with commit d2afdb7) */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-md">
          <div className="relative w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] rounded-3xl bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_24px_64px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-border flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-800/60 shrink-0 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 shrink-0">
                  <Code2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-base text-foreground truncate">
                    โค้ด Google Apps Script ({SYNCED_REPO_META.repo} @ {SYNCED_REPO_META.commit})
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">
                    รองรับ GET_MANIFEST, SET_CONFIRM_GATE, DEVICE_HEARTBEAT, DEPLOY_EVOLVED_UI_DESIGN, WORK4_QUEUE_PRINT_JOB
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCodeModal(false)}
                className="rounded-full h-8 w-8 p-0 cursor-pointer shrink-0"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-4 text-xs min-w-0">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 shrink-0" /> ขั้นตอนการผสานโค้ดแบบ Additive Merge (สาขา {SYNCED_REPO_META.branch}):
                </div>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground pl-1">
                  <li>เปิด Google Apps Script แล้วเพิ่มเฉพาะฟังก์ชันที่ยังไม่มีแบบ Additive ลงใน <code className="font-mono">Code.gs</code> เดิม (ห้ามเขียนทับทั้งไฟล์)</li>
                  <li>กด <strong>Deploy → Manage deployments → Edit (New version)</strong> (Who has access: Anyone)</li>
                  <li>นำ Web App URL (<code className="font-mono">/exec</code>) และ <code className="font-mono">CRD_GATEWAY_TOKEN</code> ของคุณมากรอกในหน้าต่าง Gateway Setup</li>
                </ol>
              </div>
              <div className="rounded-2xl bg-[#0b101d] border border-slate-800 p-4 font-mono text-xs text-slate-200 max-h-80 overflow-y-auto overflow-x-auto max-w-full min-w-0">
                <pre className="max-w-full overflow-x-auto leading-relaxed">{GOOGLE_APPS_SCRIPT_RECEIVER}</pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground font-mono">
                Code-{SYNCED_REPO_META.commit}.gs
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadGasCode}
                  className="bento-pill-btn h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>ดาวน์โหลด .gs</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyGasCode}
                  className="bento-pill-primary h-9 px-5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedGasCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedGasCode ? 'คัดลอกสำเร็จ!' : 'คัดลอกโค้ด'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
