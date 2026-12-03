import { useState, useEffect } from 'react';
import { applyWork4ManifestData } from '@/lib/crd-work-store';

/**
 * NATEE / CRD WEB Backend Gateway Service
 * Canonical Repository: `m3c07n05-code/Work-space-aap` (branch `main`)
 * Reference Mirrors: `njnatee99-ops/Work-space-aap` (upstream @ `d2afdb7`), `m3c07n05-code/CRD-WEB`
 *
 * กฎการทำงาน (Strict Real-Server Verification & Zero-PII 100%):
 * 1. ตั้งค่าเริ่มต้น Google Apps Script Web App URL (/exec) ผ่านผู้ใช้/Env เท่านั้น
 * 2. ยกเลิกโหมดจำลอง (no-cors / fake status 200) ทั้งหมด ใช้ CORS-safe `text/plain;charset=utf-8`
 * 3. รองรับคำสั่งจริงตาม Code.gs:
 *    - GET_MANIFEST / READ_MANIFEST
 *    - SET_CONFIRM_GATE (WAITING_OWNER_CONFIRM / APPROVED)
 *    - DEVICE_HEARTBEAT
 *    - DEPLOY_EVOLVED_UI_DESIGN
 *    - WORK4_QUEUE_PRINT_JOB
 *    - PING
 * 4. Zero-PII 100%: ตัด/กรองฟิลด์ข้อมูลส่วนบุคคลทุกชนิดก่อนส่งออก Gateway เสมอ
 */

export const DEFAULT_GAS_WEB_APP_URL = '';
export const WORKSPACE_FOLDER_ID = '';
export const MANIFEST_FILE_NAME = '00_Project_Manifest.json';
export const SYNCED_REPO_META = {
  repo: 'm3c07n05-code/Work-space-aap',
  branch: 'main',
  commit: 'main',
  canonicalUrl: 'https://github.com/m3c07n05-code/Work-space-aap',
  mirrorRefs: ['njnatee99-ops/Work-space-aap', 'm3c07n05-code/CRD-WEB'],
};

export const CONFIRM_GATE_STATUSES = {
  WAITING: 'WAITING_OWNER_CONFIRM',
  APPROVED: 'APPROVED',
};

const STORAGE_KEY_BACKEND_CONFIG = 'user_custom_backend_config';
const STORAGE_KEY_NEXUS_GATEWAY = 'nexus_gateway_config';
const STORAGE_KEY_BACKEND_TELEMETRY = 'user_custom_backend_telemetry_v2';
const STORAGE_KEY_LIVE_PAYLOADS = 'crd_verified_live_payloads_v2';
const STORAGE_KEY_MANIFEST_STATE = 'crd_live_manifest_state_v3';

const DEFAULT_CONFIG = {
  baseUrl: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_URL) || '',
  apiKey: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_KEY) || '',
  webhookUrl:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GAS_WEB_APP_URL) ||
    DEFAULT_GAS_WEB_APP_URL,
  workspaceId: WORKSPACE_FOLDER_ID,
  targetManifest: MANIFEST_FILE_NAME,
  headers: {
    'X-Client-Platform': 'CRD-WEB-Center-V2',
  },
  timeoutMs: 15000,
};

const DEFAULT_MANIFEST_STATE = {
  projectName: 'AI HUB CONTROL CENTER',
  gateStatus: CONFIRM_GATE_STATUSES.WAITING,
  activeTask: null,
  lastUpdated: null,
  lastPingIso: null,
  devices: {},
  modulesCount: 0,
  updateLogsCount: 0,
  modulesPreview: [],
};

// Keys strictly prohibited from leaving the client under PDPA / Zero-PII 100% policy
const FORBIDDEN_PII_KEY_PATTERN =
  /(member_?name|full_?name|first_?name|last_?name|national_?id|citizen_?id|id_?card|passport|phone|mobile|tel|email|address|bank_?account|account_?no|salary|debt_?amount|loan_?balance|principal|interest_?amount|requester)/i;

/**
 * Zero-PII 100% Outbound Sanitizer:
 * Strips any personal identifying fields recursively before transmitting to Apps Script Gateway.
 */
export function sanitizeZeroPiiPayload(input, depth = 0) {
  if (depth > 5 || input == null) return input;
  if (typeof input === 'string') {
    return input
      .replace(/\b\d{13}\b/g, '[REDACTED_ID]')
      .replace(/\b0\d{8,9}\b/g, '[REDACTED_TEL]');
  }
  if (typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.slice(0, 25).map((item) => sanitizeZeroPiiPayload(item, depth + 1));
  }
  const clean = {};
  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_PII_KEY_PATTERN.test(key)) {
      continue;
    }
    clean[key] = sanitizeZeroPiiPayload(value, depth + 1);
  }
  return clean;
}

let configListeners = [];

function notifyListeners() {
  const current = getUserBackendConfig();
  const telemetry = getBackendTelemetry();
  const livePayloads = getLivePayloads();
  const manifestState = getLiveManifestState();
  configListeners.forEach((fn) =>
    fn({ config: current, telemetry, livePayloads, manifestState })
  );
}

export function getUserBackendConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND_CONFIG);
    const nexusSaved = localStorage.getItem(STORAGE_KEY_NEXUS_GATEWAY);
    const parsed = saved ? JSON.parse(saved) : {};
    const nexusParsed = nexusSaved ? JSON.parse(nexusSaved) : {};
    const merged = {
      ...DEFAULT_CONFIG,
      ...parsed,
      webhookUrl:
        parsed.webhookUrl?.trim() ||
        nexusParsed.baseUrl?.trim() ||
        nexusParsed.gasWebAppUrl?.trim() ||
        DEFAULT_CONFIG.webhookUrl,
      apiKey:
        parsed.apiKey?.trim() ||
        nexusParsed.apiKey?.trim() ||
        nexusParsed.gatewayToken?.trim() ||
        DEFAULT_CONFIG.apiKey,
      workspaceId:
        parsed.workspaceId?.trim() ||
        nexusParsed.driveFolderId?.trim() ||
        WORKSPACE_FOLDER_ID,
      targetManifest: parsed.targetManifest?.trim() || MANIFEST_FILE_NAME,
    };
    return merged;
  } catch (e) {
    console.warn('Could not read user backend config from storage:', e);
  }
  return { ...DEFAULT_CONFIG };
}

export function getBackendTelemetry() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND_TELEMETRY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    // ignore storage read error
  }
  return {
    lastLatencyMs: null,
    lastSyncTime: null,
    lastStatus: 'ready',
    lastError: null,
    lastManifestSyncedAt: null,
  };
}

function saveBackendTelemetry(partial) {
  try {
    const next = { ...getBackendTelemetry(), ...partial };
    localStorage.setItem(STORAGE_KEY_BACKEND_TELEMETRY, JSON.stringify(next));
    notifyListeners();
    return next;
  } catch (e) {
    return null;
  }
}

export function getLiveManifestState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MANIFEST_STATE);
    if (saved) {
      return { ...DEFAULT_MANIFEST_STATE, ...JSON.parse(saved) };
    }
  } catch (e) {
    // ignore storage read error
  }
  return { ...DEFAULT_MANIFEST_STATE };
}

function saveLiveManifestState(manifestObj, overrides = {}) {
  try {
    const prev = getLiveManifestState();
    const manifest = manifestObj && typeof manifestObj === 'object' ? manifestObj : {};
    const modules = Array.isArray(manifest.modules) ? manifest.modules : null;
    const updateLogs = Array.isArray(manifest.updateLogs) ? manifest.updateLogs : null;
    const rawGate = overrides.gateStatus || manifest.gateStatus || prev.gateStatus;
    const normalizedGate =
      rawGate === CONFIRM_GATE_STATUSES.APPROVED
        ? CONFIRM_GATE_STATUSES.APPROVED
        : CONFIRM_GATE_STATUSES.WAITING;

    const next = {
      ...prev,
      projectName: manifest.projectName || manifest.project || prev.projectName,
      gateStatus: normalizedGate,
      activeTask:
        Object.prototype.hasOwnProperty.call(overrides, 'activeTask')
          ? overrides.activeTask
          : Object.prototype.hasOwnProperty.call(manifest, 'activeTask')
          ? manifest.activeTask
          : prev.activeTask,
      lastUpdated:
        overrides.lastUpdated || manifest.lastUpdated || manifest.updatedAt || prev.lastUpdated,
      lastPingIso: overrides.lastPingIso || manifest.lastPingIso || prev.lastPingIso,
      devices:
        manifest.devices && typeof manifest.devices === 'object'
          ? sanitizeZeroPiiPayload(manifest.devices)
          : prev.devices,
      modulesCount: modules ? modules.length : prev.modulesCount,
      updateLogsCount: updateLogs ? updateLogs.length : prev.updateLogsCount,
      modulesPreview: modules
        ? modules.slice(0, 20).map((m) => ({
            componentId: String(m?.componentId || 'MODULE'),
            title: String(m?.title || m?.name || m?.componentId || ''),
            category: String(m?.category || 'CRD_CENTER'),
            summary: String(m?.summary || ''),
            status: String(m?.status || 'ACTIVE'),
            syncedAt: m?.syncedAt || m?.updatedAtIso || null,
            uiPreviewData: m?.uiPreviewData || null,
          }))
        : prev.modulesPreview,
    };
    localStorage.setItem(STORAGE_KEY_MANIFEST_STATE, JSON.stringify(next));
    notifyListeners();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('crd:manifest-updated'));
    }
    return next;
  } catch (e) {
    return getLiveManifestState();
  }
}

export function getLivePayloads() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LIVE_PAYLOADS);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item) => item && item.verified === true && item.manifestUpdated === true
        );
      }
    }
  } catch (e) {
    // ignore read error
  }
  return [];
}

function appendVerifiedLivePayload(entry) {
  if (!entry || entry.success !== true || entry.manifestUpdated !== true) {
    return getLivePayloads();
  }
  try {
    const current = getLivePayloads();
    const record = {
      id: entry.id || `PAYLOAD-${Date.now()}`,
      action: entry.action || 'DEPLOY_EVOLVED_UI_DESIGN',
      event: entry.event || entry.action || 'MANIFEST_WRITE',
      workId: entry.workId ?? null,
      targetFile: entry.targetFile || MANIFEST_FILE_NAME,
      verified: true,
      success: true,
      manifestUpdated: true,
      syncedAt: entry.syncedAt,
      latencyMs: entry.latencyMs ?? null,
      summary: entry.summary || '',
      payload: sanitizeZeroPiiPayload(entry.payload || {}),
      serverResponse: sanitizeZeroPiiPayload(entry.serverResponse || {}),
    };
    const updated = [record, ...current].slice(0, 50);
    localStorage.setItem(STORAGE_KEY_LIVE_PAYLOADS, JSON.stringify(updated));
    notifyListeners();
    return updated;
  } catch (e) {
    console.error('Failed to save verified live payload:', e);
    return getLivePayloads();
  }
}

export function clearLivePayloads() {
  try {
    localStorage.removeItem(STORAGE_KEY_LIVE_PAYLOADS);
    notifyListeners();
  } catch (e) {
    // ignore
  }
}

export function saveUserBackendConfig(newConfig) {
  try {
    const merged = { ...getUserBackendConfig(), ...newConfig };
    localStorage.setItem(STORAGE_KEY_BACKEND_CONFIG, JSON.stringify(merged));
    try {
      const existingNexus = localStorage.getItem(STORAGE_KEY_NEXUS_GATEWAY);
      const parsedNexus = existingNexus ? JSON.parse(existingNexus) : {};
      const nextUrl = merged.webhookUrl?.trim() || merged.baseUrl?.trim() || '';
      const nextToken =
        merged.apiKey?.trim() || parsedNexus.apiKey || parsedNexus.gatewayToken || '';
      localStorage.setItem(
        STORAGE_KEY_NEXUS_GATEWAY,
        JSON.stringify({
          ...parsedNexus,
          baseUrl: nextUrl,
          apiKey: nextToken,
          gasWebAppUrl: nextUrl,
          gatewayToken: nextToken,
          driveFolderId: merged.workspaceId?.trim() || parsedNexus.driveFolderId || '',
          isSimulationMode: false,
          status: nextUrl && nextToken ? 'connected' : 'offline',
          isConnected: Boolean(nextUrl && nextToken),
        })
      );
      window.dispatchEvent(new CustomEvent('crd:backend-config-updated'));
    } catch {
      // ignore cross-store sync error
    }
    const hasUrl = Boolean(merged.webhookUrl?.trim() || merged.baseUrl?.trim());
    saveBackendTelemetry({
      lastStatus: hasUrl ? 'ready' : 'unconfigured',
      lastError: null,
    });
    notifyListeners();
    return merged;
  } catch (e) {
    console.error('Failed to save backend config:', e);
    return null;
  }
}

export function resetUserBackendConfigToDefault() {
  return saveUserBackendConfig({
    baseUrl: '',
    webhookUrl: DEFAULT_GAS_WEB_APP_URL,
    apiKey: '',
    workspaceId: WORKSPACE_FOLDER_ID,
    targetManifest: MANIFEST_FILE_NAME,
    timeoutMs: 15000,
  });
}

export function useBackendGatewayState() {
  const [state, setState] = useState(() => ({
    config: getUserBackendConfig(),
    telemetry: getBackendTelemetry(),
    livePayloads: getLivePayloads(),
    manifestState: getLiveManifestState(),
  }));

  useEffect(() => {
    configListeners.push(setState);
    const onStorage = () => {
      setState({
        config: getUserBackendConfig(),
        telemetry: getBackendTelemetry(),
        livePayloads: getLivePayloads(),
        manifestState: getLiveManifestState(),
      });
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('crd:backend-config-updated', onStorage);
    return () => {
      configListeners = configListeners.filter((fn) => fn !== setState);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('crd:backend-config-updated', onStorage);
    };
  }, []);

  return state;
}

/**
 * คืนค่า URL ปลายทางของ Google Apps Script Web App (/exec) หรือ Custom Backend ที่ตั้งค่าไว้จริงเท่านั้น
 */
export function resolveBackendTarget(endpoint = '') {
  const config = getUserBackendConfig();
  if (config.webhookUrl && config.webhookUrl.trim()) {
    const rawUrl = config.webhookUrl.trim();
    return {
      url: rawUrl,
      mode:
        rawUrl.includes('script.google.com') || rawUrl.endsWith('/exec')
          ? 'apps-script'
          : 'webhook',
      isExternal: true,
    };
  }
  if (config.baseUrl && config.baseUrl.trim()) {
    const base = config.baseUrl.trim().replace(/\/+$/, '');
    if (base.includes('script.google.com') || base.endsWith('/exec')) {
      return {
        url: base,
        mode: 'apps-script',
        isExternal: true,
      };
    }
    const path = endpoint ? (endpoint.startsWith('/') ? endpoint : `/${endpoint}`) : '';
    return {
      url: `${base}${path}`,
      mode: 'custom-rest',
      isExternal: true,
    };
  }
  return {
    url: DEFAULT_GAS_WEB_APP_URL,
    mode: 'apps-script',
    isExternal: false,
  };
}

/**
 * แปลงข้อความตอบกลับจากเซิร์ฟเวอร์เป็น JSON จริง (Single-stream read: response.text() -> JSON.parse)
 */
async function parseRealServerJson(response) {
  const rawText = await response.text();
  if (!rawText || !rawText.trim()) {
    throw new Error(`เซิร์ฟเวอร์ตอบกลับค่าว่าง (HTTP ${response.status}) ไม่พบ JSON ยืนยันผล`);
  }
  try {
    return JSON.parse(rawText);
  } catch (err) {
    throw new Error(
      `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON ที่ถูกต้อง (HTTP ${response.status}): ${rawText.slice(0, 140)}`
    );
  }
}

function formatBangkokTime(isoOrDate = new Date()) {
  try {
    const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
    if (Number.isNaN(d.getTime())) return String(isoOrDate);
    return d.toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour12: false,
    });
  } catch {
    return new Date().toLocaleString('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour12: false,
    });
  }
}

/**
 * แปลง Payload ให้ตรงกับ Contract ของ Code.gs
 * และบังคับกฎ Zero-PII 100% + Fail-Closed CRD_GATEWAY_TOKEN ทุกฟิลด์ก่อนส่งออก
 */
function buildAppsScriptPayload(rawPayload, config) {
  const sanitized = sanitizeZeroPiiPayload(rawPayload || {});
  const workspaceId = config.workspaceId || WORKSPACE_FOLDER_ID;
  const targetManifest = config.targetManifest || MANIFEST_FILE_NAME;
  const token = (config.apiKey || '').trim();

  const requestedAction = String(sanitized.action || 'DEPLOY_EVOLVED_UI_DESIGN');
  const knownGasActions = new Set([
    'PING',
    'PING_HEALTH_CHECK',
    'GET_MANIFEST',
    'READ_MANIFEST',
    'DEPLOY_EVOLVED_UI_DESIGN',
    'WORK4_QUEUE_PRINT_JOB',
    'LOG_UPDATE',
    'DEVICE_HEARTBEAT',
    'SET_CONFIRM_GATE',
    'SET_GATE',
    'UPDATE_GATE',
    'GET_TASKS',
    'UPDATE_TASK',
    'SUBMIT_JOB',
    'GET_PENDING_JOBS',
    'COMPLETE_JOB',
  ]);

  if (knownGasActions.has(requestedAction)) {
    return {
      ...sanitized,
      token,
      action: requestedAction,
      workspaceId,
      targetManifest,
      zeroPiiPolicy: 'STRICT_100_PERCENT',
    };
  }

  const workId = sanitized.workId ?? null;
  const componentId =
    sanitized.componentId ||
    (workId ? `CRD-WORK-${workId}` : sanitized.event || 'CRD-WEB-MODULE');
  const itemCount = Array.isArray(sanitized.items) ? sanitized.items.length : undefined;

  return {
    action: 'DEPLOY_EVOLVED_UI_DESIGN',
    token,
    workspaceId,
    targetManifest,
    componentId,
    clientRequestId: `crd_${Date.now()}`,
    spec: {
      componentId,
      title: sanitized.title || (workId ? `WORK ${workId} Operational Sync` : 'CRD WEB Sync'),
      category: workId ? `WORK_${workId}` : 'CRD_CENTER',
      gate: sanitized.gate || 'PDPA_ZERO_PII',
      summary:
        sanitized.desc ||
        sanitized.title ||
        `Zero-PII status sync (${sanitized.count || (itemCount != null ? `${itemCount} รายการ` : 'aggregate')})`,
      rule: 'Zero-PII 100% · Aggregate Metadata Only · Physical Paper = 0',
      status: sanitized.status || 'ACTIVE',
      result: sanitized.event || 'SYNCED',
      uiPreviewData: {
        workId,
        count: sanitized.count || (itemCount != null ? `${itemCount} รายการ` : undefined),
        stage: sanitized.stage,
        totalStages: sanitized.totalStages,
        membersProcessed: sanitized.membersProcessed,
        summary: sanitized.summary,
        zeroPiiVerified: true,
        repoBaseline: `${SYNCED_REPO_META.repo}@${SYNCED_REPO_META.commit}`,
      },
    },
    zeroPiiPolicy: 'STRICT_100_PERCENT',
  };
}

/**
 * 1. ส่งคำสั่ง HTTP POST ไปยัง Google Apps Script Web App URL (/exec)
 * - Fail-Closed CRD_GATEWAY_TOKEN check
 * - ใช้ `Content-Type: text/plain;charset=utf-8` เพื่อเลี่ยง OPTIONS preflight บน Apps Script
 * - อ่าน JSON จริงและบังคับตรวจสอบ `success === true` + `manifestUpdated === true`
 */
export async function sendToUserBackend(endpoint, payload = {}) {
  const config = getUserBackendConfig();
  const timestamp = formatBangkokTime();
  const target = resolveBackendTarget(endpoint);
  const targetUrl = target.url;
  const gatewayToken = (config.apiKey || '').trim();

  if (!targetUrl || !target.isExternal) {
    const missingUrlError =
      'Fail-Closed: ยังไม่ได้ตั้งค่า Google Apps Script Web App URL (/exec) กรุณากดปุ่ม "ตั้งค่า Gateway & Token"';
    saveBackendTelemetry({
      lastLatencyMs: null,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: missingUrlError,
    });
    return {
      success: false,
      manifestUpdated: false,
      targetUrl: '',
      mode: 'unconfigured',
      timestamp,
      error: missingUrlError,
    };
  }

  if (!gatewayToken) {
    const missingTokenError =
      'Fail-Closed Security: ยังไม่ได้ตั้งค่า CRD_GATEWAY_TOKEN กรุณาตั้งค่ารหัสผ่านโทเคนใน Gateway Settings ก่อนส่งข้อมูล';
    saveBackendTelemetry({
      lastLatencyMs: null,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: missingTokenError,
    });
    return {
      success: false,
      manifestUpdated: false,
      targetUrl,
      mode: 'fail-closed-missing-token',
      timestamp,
      error: missingTokenError,
    };
  }

  const isAppsScript = target.mode === 'apps-script';
  const outboundPayload = isAppsScript
    ? buildAppsScriptPayload(payload, config)
    : sanitizeZeroPiiPayload({
        action: payload.action || 'DEPLOY_EVOLVED_UI_DESIGN',
        token: gatewayToken,
        targetManifest: MANIFEST_FILE_NAME,
        ...payload,
        zeroPiiPolicy: 'STRICT_100_PERCENT',
      });

  const headers = isAppsScript
    ? { 'Content-Type': 'text/plain;charset=utf-8' }
    : {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gatewayToken}`,
        ...(config.headers || {}),
      };

  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs || 15000);

    const response = await fetch(targetUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers,
      body: JSON.stringify(outboundPayload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(endedAt - startedAt));

    if (response.type === 'opaque') {
      throw new Error(
        'ถูกบล็อกด้วย opaque response (ห้ามใช้ no-cors) กรุณาตรวจสอบสิทธิ์ Web App เป็น Anyone'
      );
    }

    const responseData = await parseRealServerJson(response);

    if (!response.ok) {
      throw new Error(
        responseData?.error || responseData?.message || `HTTP ${response.status} ${response.statusText}`
      );
    }

    const isServerSuccess = responseData?.success === true;
    const isManifestUpdated = responseData?.manifestUpdated === true;
    const isQueueAccepted =
      outboundPayload.action === 'WORK4_QUEUE_PRINT_JOB' && responseData?.queued === true;

    if (!isServerSuccess || (!isManifestUpdated && !isQueueAccepted)) {
      const serverRejectMsg =
        responseData?.error ||
        responseData?.message ||
        `เซิร์ฟเวอร์ไม่ได้ยืนยันการเขียนลงไฟล์ ${MANIFEST_FILE_NAME} (success=${String(
          responseData?.success
        )}, manifestUpdated=${String(responseData?.manifestUpdated)})`;
      throw new Error(serverRejectMsg);
    }

    const syncedAt = formatBangkokTime(
      responseData.syncedAt ||
        responseData.serverTimeIso ||
        responseData.updatedAt ||
        responseData.timestamp ||
        new Date()
    );

    if (responseData.manifest || responseData.gateStatus || responseData.device) {
      saveLiveManifestState(responseData.manifest || {}, {
        gateStatus: responseData.gateStatus,
        activeTask: responseData.activeTask,
        lastUpdated: responseData.serverTimeIso || responseData.syncedAt,
        lastPingIso:
          outboundPayload.action === 'DEVICE_HEARTBEAT' ? responseData.serverTimeIso : undefined,
      });
    }

    if (isManifestUpdated) {
      appendVerifiedLivePayload({
        id: responseData.eventId || responseData.payloadId || `MANIFEST-${Date.now()}`,
        action: outboundPayload.action,
        event: payload.event || outboundPayload.action,
        workId: payload.workId ?? null,
        targetFile: responseData.targetManifest || responseData.fileName || MANIFEST_FILE_NAME,
        success: true,
        manifestUpdated: true,
        syncedAt,
        latencyMs,
        summary:
          responseData.gateStatus
            ? `ตั้งค่าด่านยืนยันเป็น ${responseData.gateStatus}`
            : responseData.device
            ? `Heartbeat อุปกรณ์ ${responseData.device.deviceId} (${responseData.device.status || 'ONLINE'})`
            : payload.title ||
              `อัปเดต ${MANIFEST_FILE_NAME} สำเร็จ (${outboundPayload.action})`,
        payload: outboundPayload,
        serverResponse: {
          success: responseData.success,
          action: responseData.action || outboundPayload.action,
          manifestUpdated: responseData.manifestUpdated,
          gateStatus: responseData.gateStatus,
          eventId: responseData.eventId,
          totalModules: responseData.totalModules,
          serverTimeIso: responseData.serverTimeIso || responseData.syncedAt,
        },
      });
    }

    if (payload.workId === 4 || responseData.work4 || responseData.manifest?.works?.WORK_4) {
      try {
        applyWork4ManifestData(responseData.manifest || responseData, syncedAt);
      } catch {
        // ignore if manifest does not carry legacy works.WORK_4 rows
      }
    }

    saveBackendTelemetry({
      lastLatencyMs: latencyMs,
      lastSyncTime: syncedAt,
      lastManifestSyncedAt: syncedAt,
      lastStatus: 'connected',
      lastError: null,
    });

    return {
      success: true,
      manifestUpdated: isManifestUpdated,
      queued: isQueueAccepted,
      statusCode: response.status,
      latencyMs,
      targetUrl,
      mode: target.mode,
      timestamp,
      syncedAt,
      gateStatus: responseData.gateStatus || responseData.manifest?.gateStatus || null,
      data: responseData,
    };
  } catch (error) {
    const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(endedAt - startedAt));
    const errorMsg =
      error?.name === 'AbortError'
        ? 'หมดเวลารอการตอบกลับจาก Google Apps Script Web App (/exec)'
        : error.message || 'ไม่สามารถยืนยันการบันทึกจาก Google Apps Script Web App (/exec) ได้';

    saveBackendTelemetry({
      lastLatencyMs: latencyMs,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: errorMsg,
    });

    return {
      success: false,
      manifestUpdated: false,
      latencyMs,
      targetUrl,
      mode: target.mode,
      timestamp,
      error: errorMsg,
    };
  }
}

/**
 * 2. ดึงสถานะงานล่าสุด (GET_MANIFEST) จากไฟล์ 00_Project_Manifest.json บน Apps Script Gateway (d2afdb7)
 * อัปเดตทั้ง `gateStatus` (WAITING_OWNER_CONFIRM / APPROVED), `devices`, `modules`, และ WORK 4
 */
export async function syncWork4Manifest() {
  const config = getUserBackendConfig();
  const timestamp = formatBangkokTime();
  const target = resolveBackendTarget();
  const targetUrl = target.url;
  const gatewayToken = (config.apiKey || '').trim();

  if (!targetUrl || !target.isExternal) {
    const missingUrlError =
      'Fail-Closed: ยังไม่ได้ตั้งค่า Google Apps Script Web App URL (/exec) กรุณากดปุ่ม "ตั้งค่า Gateway & Token"';
    saveBackendTelemetry({
      lastLatencyMs: null,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: missingUrlError,
    });
    return {
      success: false,
      error: missingUrlError,
      targetUrl: '',
    };
  }

  if (!gatewayToken) {
    const missingTokenError =
      'Fail-Closed Security: ยังไม่ได้ตั้งค่า CRD_GATEWAY_TOKEN กรุณาตั้งค่ารหัสผ่านโทเคนใน Gateway Settings ก่อนดึงข้อมูล Manifest';
    saveBackendTelemetry({
      lastLatencyMs: null,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: missingTokenError,
    });
    return {
      success: false,
      error: missingTokenError,
      targetUrl,
    };
  }

  const workspaceId = config.workspaceId || WORKSPACE_FOLDER_ID;
  const targetManifest = config.targetManifest || MANIFEST_FILE_NAME;
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs || 15000);

    let response;
    let responseData;

    try {
      response = await fetch(targetUrl, {
        method: 'POST',
        mode: 'cors',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'GET_MANIFEST',
          token: gatewayToken,
          workspaceId,
          targetManifest,
          requestedAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });
      responseData = await parseRealServerJson(response);
    } catch (postErr) {
      const separator = targetUrl.includes('?') ? '&' : '?';
      const getUrl = `${targetUrl}${separator}action=GET_MANIFEST&token=${encodeURIComponent(
        gatewayToken
      )}&workspaceId=${encodeURIComponent(
        workspaceId
      )}&targetManifest=${encodeURIComponent(targetManifest)}`;
      response = await fetch(getUrl, {
        method: 'GET',
        mode: 'cors',
        redirect: 'follow',
        signal: controller.signal,
      });
      responseData = await parseRealServerJson(response);
    }

    clearTimeout(timeoutId);
    const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(endedAt - startedAt));

    if (!response.ok || responseData?.success === false) {
      throw new Error(
        responseData?.error ||
          responseData?.message ||
          `ไม่สามารถอ่านไฟล์ ${targetManifest} จากเซิร์ฟเวอร์ได้ (HTTP ${response.status})`
      );
    }

    const syncedAt = formatBangkokTime(
      responseData.serverTimeIso ||
        responseData.syncedAt ||
        responseData.updatedAt ||
        new Date()
    );

    const manifestObj = responseData.manifest || responseData.data || {};
    const liveManifest = saveLiveManifestState(manifestObj, {
      lastUpdated: manifestObj.lastUpdated || responseData.serverTimeIso,
    });

    // Apply WORK 4 state if present, or synthesize summary from live manifest modules (Zero-PII)
    let appliedWork4 = null;
    try {
      const work4Module = Array.isArray(manifestObj.modules)
        ? manifestObj.modules.find((m) => /work.?4/i.test(String(m?.componentId || m?.category || '')))
        : null;
      const work4Payload = manifestObj.works?.WORK_4 || responseData.work4 || (work4Module
        ? {
            workId: 4,
            status: work4Module.status || 'กำลังทำ',
            count: work4Module.uiPreviewData?.count || `${manifestObj.modules.length} โมดูล`,
            desc: work4Module.summary || work4Module.title || 'ซิงค์จาก 00_Project_Manifest.json',
          }
        : {
            workId: 4,
            status: liveManifest.gateStatus === CONFIRM_GATE_STATUSES.APPROVED ? 'อนุมัติแล้ว' : 'รอเจ้าของงานยืนยัน',
            count: `${liveManifest.modulesCount} โมดูลใน Manifest`,
            desc: `Gate: ${liveManifest.gateStatus} · อัปเดตจาก 00_Project_Manifest.json (Zero-PII)`,
          });
      appliedWork4 = applyWork4ManifestData(work4Payload, syncedAt);
    } catch {
      appliedWork4 = {
        status: liveManifest.gateStatus,
        count: `${liveManifest.modulesCount} โมดูล`,
      };
    }

    saveBackendTelemetry({
      lastLatencyMs: latencyMs,
      lastSyncTime: syncedAt,
      lastManifestSyncedAt: syncedAt,
      lastStatus: 'connected',
      lastError: null,
    });

    return {
      success: true,
      latencyMs,
      targetUrl,
      syncedAt,
      work4: appliedWork4,
      manifestState: liveManifest,
      data: responseData,
    };
  } catch (error) {
    const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(endedAt - startedAt));
    const errorMsg =
      error?.name === 'AbortError'
        ? `หมดเวลารอการดึงไฟล์ ${targetManifest} จาก Apps Script Gateway`
        : error.message || `ดึงข้อมูลจากไฟล์ ${targetManifest} ไม่สำเร็จ`;

    saveBackendTelemetry({
      lastLatencyMs: latencyMs,
      lastSyncTime: timestamp,
      lastStatus: 'error',
      lastError: errorMsg,
    });

    return {
      success: false,
      latencyMs,
      targetUrl,
      timestamp,
      error: errorMsg,
    };
  }
}

/**
 * 3. สลับด่านยืนยัน `WAITING_OWNER_CONFIRM` / `APPROVED` (SET_CONFIRM_GATE จาก commit d2afdb7)
 * บันทึกตรงลงไฟล์ `00_Project_Manifest.json` และตรวจสอบ `success === true && manifestUpdated === true`
 */
export async function setConfirmGate(gateStatus, activeTask = undefined) {
  const nextGate =
    gateStatus === CONFIRM_GATE_STATUSES.APPROVED
      ? CONFIRM_GATE_STATUSES.APPROVED
      : CONFIRM_GATE_STATUSES.WAITING;

  const payload = {
    action: 'SET_CONFIRM_GATE',
    event: `SET_CONFIRM_GATE_${nextGate}`,
    gateStatus: nextGate,
    title: `สลับด่านยืนยันเป็น ${nextGate}`,
    ...(activeTask !== undefined ? { activeTask: sanitizeZeroPiiPayload(activeTask) } : {}),
  };

  return await sendToUserBackend('', payload);
}

/**
 * 4. ส่งสัญญาณชีพอุปกรณ์ `DEVICE_HEARTBEAT` (commit d2afdb7) ลง `00_Project_Manifest.json`
 * Zero-PII 100%: ส่งเฉพาะรหัสอุปกรณ์ ประเภท และสถานะ ONLINE
 */
export async function sendDeviceHeartbeat({
  deviceId = 'crd-web-center',
  deviceType = 'WEB',
  label = 'CRD WEB Minimal 3D',
  status = 'ONLINE',
} = {}) {
  return await sendToUserBackend('', {
    action: 'DEVICE_HEARTBEAT',
    event: 'DEVICE_HEARTBEAT',
    deviceId,
    deviceType,
    label,
    status,
    title: `Device Heartbeat (${deviceId})`,
  });
}

/**
 * ทดสอบการเชื่อมต่อกับ Google Apps Script Web App URL (/exec) จริง
 */
export async function testUserBackendConnection() {
  return await syncWork4Manifest();
}
