import { toast } from '@/components/ui/toaster';
import { focusBoardElement } from '@/lib/board-tabs';
import {
  setActiveWorkId,
  openWorkWindow,
  closeWorkWindow,
} from '@/lib/crd-work-store';
import {
  dispatchWorkStageJump,
  openAiCopilot,
} from '@/lib/workspace-ui-store';
import {
  sanitizeZeroPiiPayload,
  sendToUserBackend,
} from '@/lib/user-backend-service';
import { openDriveModal } from '@/lib/drive-store';

export const CRD_JOB_EVENT = 'crd-central-job-dispatched';

export const CRD_JOB_ACTIONS = {
  SELECT_WORK_STAGE: 'SELECT_WORK_STAGE',
  INSPECT_WORK1_TO_WORK2: 'INSPECT_WORK1_TO_WORK2',
  OPEN_WORK_WINDOW: 'OPEN_WORK_WINDOW',
  CLOSE_WORK_WINDOW: 'CLOSE_WORK_WINDOW',
  DASHBOARD_PERIOD_CHANGE: 'DASHBOARD_PERIOD_CHANGE',
  DASHBOARD_TAB_CHANGE: 'DASHBOARD_TAB_CHANGE',
  DASHBOARD_FILTER_CHANGE: 'DASHBOARD_FILTER_CHANGE',
  DASHBOARD_TOGGLE_EXPAND: 'DASHBOARD_TOGGLE_EXPAND',
  EXPORT_RECONCILIATION_CSV: 'EXPORT_RECONCILIATION_CSV',
  EXPORT_WORK_CSV: 'EXPORT_WORK_CSV',
  PRINT_WORK_DOCUMENT: 'PRINT_WORK_DOCUMENT',
  SAVE_WORK_ITEM: 'SAVE_WORK_ITEM',
  OPEN_AI_COPILOT: 'OPEN_AI_COPILOT',
  OPEN_DRIVE_BACKUP: 'OPEN_DRIVE_BACKUP',
  OPEN_BACKEND_MODE: 'OPEN_BACKEND_MODE',
  OPEN_WORK_PLAN: 'OPEN_WORK_PLAN',
  SCROLL_SECTION: 'SCROLL_SECTION',
  SELECT_WORKSPACE_APP: 'SELECT_WORKSPACE_APP',
  RUN_WORK_SIMULATOR_SWITCH: 'RUN_WORK_SIMULATOR_SWITCH',
} as const;

export interface CrdJobRecord {
  jobId: string;
  action: string;
  params: Record<string, unknown>;
  timestamp: string;
  source: string;
  handled: boolean;
}

export interface CrdJobDispatchResult {
  ok: boolean;
  job: CrdJobRecord;
  gatewayPromise?: Promise<unknown>;
}

const MAX_JOB_HISTORY = 100;
let jobHistory: CrdJobRecord[] = [];
const jobListeners = new Set<(history: CrdJobRecord[]) => void>();

function notifyJobListeners() {
  const snapshot = [...jobHistory];
  jobListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Ignore listener errors
    }
  });
}

function generateJobId(action: string): string {
  const slug = String(action || 'JOB')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 18)
    .toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CRD-${slug}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

function scrollToTargetElement(targetId?: string) {
  if (typeof document === 'undefined') return;
  if (!targetId) return;
  if (!document.getElementById(targetId)) {
    focusBoardElement(targetId);
    return;
  }
  const el = document.getElementById(targetId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/**
 * Centralized CRD Job Dispatcher
 * All operational CRD buttons and dashboard cards invoke dispatchCrdJob(action, params)
 * to ensure consistent Zero-PII governance, audit logging, and unified state routing.
 */
export function dispatchCrdJob(
  action: string,
  params: Record<string, any> = {}
): CrdJobDispatchResult {
  const safeParams = sanitizeZeroPiiPayload(
    Object.fromEntries(
      Object.entries(params || {}).filter(([, v]) => typeof v !== 'function')
    )
  ) as Record<string, unknown>;

  const record: CrdJobRecord = {
    jobId: generateJobId(action),
    action,
    params: safeParams,
    timestamp: new Date().toISOString(),
    source: typeof params?.source === 'string' ? params.source : 'crd-web-ui',
    handled: false,
  };

  let gatewayPromise: Promise<unknown> | undefined;

  switch (action) {
    case CRD_JOB_ACTIONS.INSPECT_WORK1_TO_WORK2:
    case CRD_JOB_ACTIONS.SELECT_WORK_STAGE:
    case CRD_JOB_ACTIONS.RUN_WORK_SIMULATOR_SWITCH: {
      const workId = Number(params?.workId || 1);
      const searchFilter =
        typeof params?.searchFilter === 'string' ? params.searchFilter : '';
      const scrollTarget =
        params?.scrollTarget === false
          ? undefined
          : typeof params?.scrollTarget === 'string'
            ? params.scrollTarget
            : 'active-work-control-panel';

      setActiveWorkId(workId);
      dispatchWorkStageJump(workId, scrollTarget);

      if (typeof params?.onSelectWorkStage === 'function') {
        params.onSelectWorkStage(workId, searchFilter);
      }

      if (typeof params?.toastMessage === 'string' && params.toastMessage) {
        toast.success(params.toastMessage);
      } else if (action === CRD_JOB_ACTIONS.INSPECT_WORK1_TO_WORK2) {
        toast.success(
          `เชื่อมโยงไปยัง WORK ${workId}: ตรวจสอบรายงานมติพ้น (ห้ามรวมเป็นพ้นจริงก่อนผ่าน WORK 2)`
        );
      }

      if (scrollTarget) {
        setTimeout(() => scrollToTargetElement(scrollTarget), 60);
      }

      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.OPEN_WORK_WINDOW: {
      const workId = Number(params?.workId || 1);
      setActiveWorkId(workId);
      openWorkWindow(workId);
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.CLOSE_WORK_WINDOW: {
      closeWorkWindow();
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.DASHBOARD_PERIOD_CHANGE:
    case CRD_JOB_ACTIONS.DASHBOARD_TAB_CHANGE:
    case CRD_JOB_ACTIONS.DASHBOARD_FILTER_CHANGE:
    case CRD_JOB_ACTIONS.DASHBOARD_TOGGLE_EXPAND:
    case CRD_JOB_ACTIONS.EXPORT_RECONCILIATION_CSV:
    case CRD_JOB_ACTIONS.EXPORT_WORK_CSV:
    case CRD_JOB_ACTIONS.SAVE_WORK_ITEM:
    case CRD_JOB_ACTIONS.OPEN_BACKEND_MODE:
    case CRD_JOB_ACTIONS.OPEN_WORK_PLAN:
    case CRD_JOB_ACTIONS.SELECT_WORKSPACE_APP: {
      if (typeof params?.execute === 'function') {
        params.execute();
      }
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.PRINT_WORK_DOCUMENT: {
      if (typeof params?.execute === 'function') {
        params.execute();
      } else if (typeof window !== 'undefined') {
        window.print();
      }
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.OPEN_AI_COPILOT: {
      openAiCopilot({
        open: true,
        workId: typeof params?.workId === 'number' ? params.workId : undefined,
        prompt: typeof params?.prompt === 'string' ? params.prompt : undefined,
      });
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.OPEN_DRIVE_BACKUP: {
      (openDriveModal as (opts?: Record<string, unknown>) => void)(
        (params?.modalOptions as Record<string, unknown>) || { mode: 'full' }
      );
      record.handled = true;
      break;
    }

    case CRD_JOB_ACTIONS.SCROLL_SECTION: {
      if (typeof params?.execute === 'function') {
        params.execute();
      } else if (typeof params?.targetId === 'string') {
        scrollToTargetElement(params.targetId);
      }
      record.handled = true;
      break;
    }

    default: {
      if (typeof params?.execute === 'function') {
        params.execute();
        record.handled = true;
      }
      break;
    }
  }

  if (params?.forwardToGateway === true) {
    gatewayPromise = sendToUserBackend({
      action: String(params?.gatewayAction || action),
      workId: params?.workId,
      jobId: record.jobId,
      payload: safeParams,
    });
  }

  jobHistory = [record, ...jobHistory].slice(0, MAX_JOB_HISTORY);
  notifyJobListeners();

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CRD_JOB_EVENT, { detail: record }));
  }

  return {
    ok: true,
    job: record,
    gatewayPromise,
  };
}

export function getCrdJobHistory(): CrdJobRecord[] {
  return [...jobHistory];
}

export function subscribeCrdJobHistory(
  listener: (history: CrdJobRecord[]) => void
): () => void {
  jobListeners.add(listener);
  listener([...jobHistory]);
  return () => {
    jobListeners.delete(listener);
  };
}

// Expose globally for DevTools / Live Script Runner interoperability
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).dispatchCrdJob = dispatchCrdJob;
}
