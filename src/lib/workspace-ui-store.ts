import { useCallback, useEffect, useState } from 'react';
import { backendGateway } from '@/services/backendGateway';
import {
  CONFIRM_GATE_STATUSES,
  getBackendTelemetry,
  getLiveManifestState,
  getUserBackendConfig,
  resolveBackendTarget,
} from './user-backend-service';

const AI_EVENT = 'crd-ai-copilot-event';
const NAV_EVENT = 'crd-dock-navigate-event';
const OPEN_GATEWAY_MODAL_EVENT = 'crd-open-gateway-modal';

export interface AiCopilotTriggerPayload {
  open?: boolean;
  prompt?: string;
  mode?: 'auto' | 'fast' | 'smart' | 'deep';
  workId?: number;
}

export function openAiCopilot(payload: AiCopilotTriggerPayload = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(AI_EVENT, {
      detail: { open: true, ...payload },
    })
  );
}

export function closeAiCopilot() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AI_EVENT, { detail: { open: false } }));
}

export function dispatchOpenGatewayModal() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_GATEWAY_MODAL_EVENT));
}

export function useOpenGatewayModalEvent(onOpen: () => void) {
  useEffect(() => {
    const handler = () => onOpen();
    window.addEventListener(OPEN_GATEWAY_MODAL_EVENT, handler);
    return () => window.removeEventListener(OPEN_GATEWAY_MODAL_EVENT, handler);
  }, [onOpen]);
}

export function dispatchWorkStageJump(workId: number, scrollTargetId = 'active-work-control-panel') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(NAV_EVENT, {
      detail: { workId, scrollTargetId },
    })
  );
}

export function useAiCopilotTrigger(onTrigger: (payload: AiCopilotTriggerPayload) => void) {
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<AiCopilotTriggerPayload>;
      if (custom?.detail) onTrigger(custom.detail);
    };
    window.addEventListener(AI_EVENT, handler);
    return () => window.removeEventListener(AI_EVENT, handler);
  }, [onTrigger]);
}

export function useWorkStageJump(onJump: (workId: number, scrollTargetId: string) => void) {
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ workId: number; scrollTargetId: string }>;
      if (custom?.detail?.workId) {
        onJump(custom.detail.workId, custom.detail.scrollTargetId || 'active-work-control-panel');
      }
    };
    window.addEventListener(NAV_EVENT, handler);
    return () => window.removeEventListener(NAV_EVENT, handler);
  }, [onJump]);
}

export type CrdGatewayCategory = 'frontend' | 'backend' | 'security';

const CATEGORY_EVENT = 'crd-gateway-category-change';

export function dispatchGatewayCategoryChange(
  category: CrdGatewayCategory,
  options: { scrollToWorkspace?: boolean; subSectionId?: string } = {}
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(CATEGORY_EVENT, {
      detail: { category, ...options },
    })
  );
}

export function useGatewayCategoryEvent(
  onCategoryEvent: (payload: {
    category: CrdGatewayCategory;
    scrollToWorkspace?: boolean;
    subSectionId?: string;
  }) => void
) {
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{
        category: CrdGatewayCategory;
        scrollToWorkspace?: boolean;
        subSectionId?: string;
      }>;
      if (custom?.detail?.category) {
        onCategoryEvent(custom.detail);
      }
    };
    window.addEventListener(CATEGORY_EVENT, handler);
    return () => window.removeEventListener(CATEGORY_EVENT, handler);
  }, [onCategoryEvent]);
}

export type CrdGateLockReason = 'NONE' | 'GATEWAY_UNCONFIGURED' | 'OWNER_CONFIRM_REQUIRED';

export interface CrdGateSyncSnapshot {
  gatewayReady: boolean;
  hasUrl: boolean;
  hasToken: boolean;
  isSimulation: boolean;
  gateStatus: string;
  isGateApproved: boolean;
  isUnlocked: boolean;
  lockReason: CrdGateLockReason;
  lockBadgeText: string;
  statusPillText: string;
  latencyMs: number | null;
  lastSyncTime: string | null;
}

function readCrdGateSnapshot(): CrdGateSyncSnapshot {
  const userCfg = getUserBackendConfig();
  const target = resolveBackendTarget();
  const telemetry = getBackendTelemetry();
  const liveManifest = getLiveManifestState();
  const gwConfig = backendGateway.getConfig();
  const gwManifest = backendGateway.getManifest();

  const hasUrl = Boolean(
    backendGateway.hasGatewayUrl() ||
      (target.isExternal && target.url) ||
      userCfg.webhookUrl?.trim() ||
      userCfg.baseUrl?.trim()
  );
  const hasToken = Boolean(backendGateway.hasGatewayToken() || userCfg.apiKey?.trim());
  const isSimulation = Boolean(gwConfig?.isSimulationMode);
  const gatewayReady = hasUrl && hasToken && !isSimulation;

  const liveGate = liveManifest?.gateStatus;
  const gwGate = gwManifest?.gateStatus;
  let effectiveGate = CONFIRM_GATE_STATUSES.WAITING;
  if (liveGate === CONFIRM_GATE_STATUSES.APPROVED || gwGate === CONFIRM_GATE_STATUSES.APPROVED) {
    if (liveManifest?.lastUpdated && gwManifest?.lastUpdated) {
      effectiveGate =
        new Date(gwManifest.lastUpdated).getTime() > new Date(liveManifest.lastUpdated).getTime()
          ? gwGate === CONFIRM_GATE_STATUSES.APPROVED
            ? CONFIRM_GATE_STATUSES.APPROVED
            : CONFIRM_GATE_STATUSES.WAITING
          : liveGate === CONFIRM_GATE_STATUSES.APPROVED
          ? CONFIRM_GATE_STATUSES.APPROVED
          : CONFIRM_GATE_STATUSES.WAITING;
    } else {
      effectiveGate =
        liveGate === CONFIRM_GATE_STATUSES.APPROVED || gwGate === CONFIRM_GATE_STATUSES.APPROVED
          ? CONFIRM_GATE_STATUSES.APPROVED
          : CONFIRM_GATE_STATUSES.WAITING;
    }
  }

  const isGateApproved = gatewayReady && effectiveGate === CONFIRM_GATE_STATUSES.APPROVED;
  const isUnlocked = gatewayReady && isGateApproved;
  const lockReason: CrdGateLockReason = !gatewayReady
    ? 'GATEWAY_UNCONFIGURED'
    : !isGateApproved
    ? 'OWNER_CONFIRM_REQUIRED'
    : 'NONE';

  const lockBadgeText =
    lockReason === 'GATEWAY_UNCONFIGURED'
      ? '🔒 ตั้งค่า Gateway'
      : lockReason === 'OWNER_CONFIRM_REQUIRED'
      ? '🔒 รอยืนยันสิทธิ์'
      : 'พร้อมใช้';

  const statusPillText = !gatewayReady
    ? 'ล็อกอยู่'
    : isGateApproved
    ? 'พร้อมใช้'
    : 'รอยืนยัน';

  return {
    gatewayReady,
    hasUrl,
    hasToken,
    isSimulation,
    gateStatus: effectiveGate,
    isGateApproved,
    isUnlocked,
    lockReason,
    lockBadgeText,
    statusPillText,
    latencyMs: typeof telemetry?.lastLatencyMs === 'number' ? telemetry.lastLatencyMs : null,
    lastSyncTime: telemetry?.lastSyncTime || liveManifest?.lastUpdated || null,
  };
}

export function resolveGateLockAction(lockReason: CrdGateLockReason) {
  if (lockReason === 'GATEWAY_UNCONFIGURED') {
    dispatchOpenGatewayModal();
    return;
  }
  dispatchGatewayCategoryChange('security', { scrollToWorkspace: false });
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useCrdGateSync(): CrdGateSyncSnapshot {
  const [snapshot, setSnapshot] = useState<CrdGateSyncSnapshot>(() => readCrdGateSnapshot());

  const refresh = useCallback(() => {
    setSnapshot(readCrdGateSnapshot());
  }, []);

  useEffect(() => {
    refresh();
    const unsubConfig = backendGateway.onConfigChange(refresh);
    const unsubManifest = backendGateway.onManifestChange(refresh);
    window.addEventListener('crd:backend-config-updated', refresh);
    window.addEventListener('crd:manifest-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      unsubConfig();
      unsubManifest();
      window.removeEventListener('crd:backend-config-updated', refresh);
      window.removeEventListener('crd:manifest-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [refresh]);

  return snapshot;
}

export function useDockActiveSection() {
  const [activeKey, setActiveKey] = useState<'hub' | 'work1' | 'work4' | 'workspace' | 'ai'>('hub');
  return { activeKey, setActiveKey };
}

