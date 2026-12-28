import type { CrdGatewayCategory } from '@/lib/workspace-ui-store';

export interface BoardTabDef {
  id: string;
  label: string;
}

/** แท็บของแต่ละกระดาน — แท็บแรกคือค่าเริ่มต้น */
export const BOARD_TABS: Record<CrdGatewayCategory, BoardTabDef[]> = {
  frontend: [
    { id: 'works', label: 'WORK 1–9' },
    { id: 'a6', label: 'WORK 4 (A6)' },
    { id: 'branches', label: '10 สาขา' },
    { id: 'workspace', label: 'Workspace' },
  ],
  backend: [
    { id: 'gridline', label: 'คุมงานหลังบ้าน' },
    { id: 'cutoff', label: 'ตัดยอด/แมปคอลัมน์' },
    { id: 'script', label: 'สคริปต์ & Sandbox' },
    { id: 'tools', label: 'Code.gs' },
  ],
  security: [
    { id: 'gate', label: 'Gateway' },
    { id: 'audit', label: 'Stop Gates' },
    { id: 'utilities', label: 'Logs & เครื่องมือ' },
  ],
};

export function defaultTab(category: CrdGatewayCategory): string {
  return BOARD_TABS[category][0].id;
}

/** ค่า tab ที่ไม่ถูกต้อง → แท็บเริ่มต้นของกระดาน */
export function resolveTab(category: CrdGatewayCategory, raw: string | null): string {
  const found = BOARD_TABS[category].find((t) => t.id === raw);
  return found ? found.id : defaultTab(category);
}

/** element id ที่โค้ดเดิมเลื่อนไปหา → แท็บที่ต้องเปิดก่อน */
export const ELEMENT_TAB: Record<string, { category: CrdGatewayCategory; tab: string }> = {
  'work-isolated-panel': { category: 'frontend', tab: 'works' },
  'crd-work1-board': { category: 'frontend', tab: 'works' },
  'crd-work6-checklist-studio': { category: 'frontend', tab: 'works' },
  'crd-work9-board': { category: 'frontend', tab: 'works' },
  'active-work-control-panel': { category: 'frontend', tab: 'works' },
  'work4-a6-preview-panel': { category: 'frontend', tab: 'a6' },
  'crd-branch-onedrive-hub': { category: 'frontend', tab: 'branches' },
  'crd-workspace-hub': { category: 'frontend', tab: 'workspace' },
  'crd-backoffice-gridline-board': { category: 'backend', tab: 'gridline' },
  'smart-first-script-flow': { category: 'backend', tab: 'script' },
  'crd-script-runner': { category: 'backend', tab: 'script' },
  'backend-engine-tools': { category: 'backend', tab: 'tools' },
  'security-gateway-hub': { category: 'security', tab: 'gate' },
  'security-audit-panel': { category: 'security', tab: 'audit' },
  'security-utilities': { category: 'security', tab: 'utilities' },
};

export const BOARD_TAB_EVENT = 'crd:board-tab';

export interface BoardTabEventDetail {
  tab: string;
}

export function dispatchBoardTab(tab: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<BoardTabEventDetail>(BOARD_TAB_EVENT, { detail: { tab } }));
}

/**
 * เปิดแท็บที่มี element นั้น (ถ้ายังไม่ render) แล้วเลื่อนไปหา
 * ใช้แทน getElementById(...).scrollIntoView ในทางเข้าเดิมทั้งหมด
 */
export function focusBoardElement(id: string, block: ScrollLogicalPosition = 'start'): void {
  if (typeof document === 'undefined') return;
  const mapped = ELEMENT_TAB[id];
  if (!document.getElementById(id) && mapped) {
    dispatchBoardTab(mapped.tab);
  }
  const run = () => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block });
  };
  if (document.getElementById(id)) run();
  else setTimeout(run, 160);
}
