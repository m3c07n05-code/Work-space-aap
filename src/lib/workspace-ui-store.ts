import { useEffect, useState } from 'react';

const AI_EVENT = 'crd-ai-copilot-event';
const NAV_EVENT = 'crd-dock-navigate-event';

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

export function useDockActiveSection() {
  const [activeKey, setActiveKey] = useState<'hub' | 'work1' | 'work4' | 'workspace' | 'ai'>('hub');
  return { activeKey, setActiveKey };
}

