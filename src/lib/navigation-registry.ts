import { BackOfficeCategoryId, BackOfficeViewType } from '../types';

export interface FrontOfficeNavItem {
  id: string;
  name: string;
  mode: 'anchor' | 'route';
  target: string;
  description: string;
}

export interface RouteRegistryEntry {
  path: string;
  componentName: string;
  section: 'Front Office' | 'Back Office';
  description: string;
}

export interface BackOfficeControlButton {
  id: string;
  label: string;
  sublabel: string;
  categoryId: BackOfficeCategoryId;
  categoryTitle: string;
  targetComponent: string;
  actionType: 'action' | 'modal' | 'view';
  viewId?: BackOfficeViewType;
  modalId?: 'gateway' | 'logs' | 'gascode' | 'export';
  actionDescription: string;
}

export interface BackOfficeCategoryDefinition {
  id: BackOfficeCategoryId;
  code: string;
  title: string;
  subtitle: string;
  controls: BackOfficeControlButton[];
}

export const ROUTE_REGISTRY: RouteRegistryEntry[] = [
  {
    path: '/',
    componentName: 'Home (Front Office WORK 1–9 + Unified Back Office Hub)',
    section: 'Front Office',
    description: 'หน้าหลัก Front Office (Hero, WORK 1–9 Grid, Workspace Hub) พร้อม Unified Back Office Hub ด้านล่าง',
  },
  {
    path: '/backend',
    componentName: 'BackendControlPage (BackOfficeAdminHub + Live Operations)',
    section: 'Back Office',
    description: 'ศูนย์ควบคุมระบบหลังบ้านครบวงจร 4 หมวดหมู่ พร้อม Live Operations & GAS Pipeline',
  },
  {
    path: '/admin',
    componentName: 'BackendControlPage (Alias Route)',
    section: 'Back Office',
    description: 'ทางเข้าสำรองสำหรับศูนย์ควบคุมระบบหลังบ้าน (/admin -> BackendControlPage)',
  },
  {
    path: '/work/:id/plan',
    componentName: 'WorkPlanPage',
    section: 'Front Office',
    description: 'หน้าแผนผังขั้นตอนปฏิบัติงาน WORK 1–9 รายโมดูล (Interactive Step Flow & GAS Script)',
  },
  {
    path: '/work/plan',
    componentName: 'WorkPlanPage (Default WORK 1)',
    section: 'Front Office',
    description: 'หน้าแผนผังขั้นตอนปฏิบัติงานเริ่มต้น',
  },
  {
    path: '/about',
    componentName: 'About',
    section: 'Front Office',
    description: 'ข้อมูลสถาปัตยกรรมระบบ Dual-Key & 16 PDPA Stop Gates',
  },
  {
    path: '/site-map',
    componentName: 'SiteStructurePage',
    section: 'Front Office',
    description: 'ผังโครงสร้างเว็บไซต์และสารบัญปุ่มสั่งการทั้งหมด',
  },
];

export const FRONT_OFFICE_NAV_ITEMS: FrontOfficeNavItem[] = [
  {
    id: 'home-top',
    name: 'ศูนย์กลาง',
    mode: 'anchor',
    target: 'crd-top-hero',
    description: 'เลื่อนไปยังส่วนหัว Hero และภาพรวมระบบ',
  },
  {
    id: 'work-grid',
    name: 'Work',
    mode: 'anchor',
    target: 'crd-work-section',
    description: 'เลื่อนไปยังแผงควบคุมสายงานหลัก WORK 1–9',
  },
  {
    id: 'branch-onedrive',
    name: '10 สาขา & OneDrive',
    mode: 'anchor',
    target: 'crd-branch-onedrive-hub',
    description: 'เลื่อนไปยังศูนย์ติดตาม 10 สาขา และแผนผังโครงสร้าง OneDrive (Zero-PII)',
  },
  {
    id: 'workspace-hub',
    name: 'Workspace',
    mode: 'anchor',
    target: 'crd-workspace-hub',
    description: 'เลื่อนไปยังศูนย์ปฏิบัติการ Google Drive, Sheets, Docs และ GAS',
  },
  {
    id: 'work-plan',
    name: 'Work Plan',
    mode: 'route',
    target: '/work/1/plan',
    description: 'เปิดหน้าแผนผังขั้นตอนการทำงาน WORK 1–9 (/work/:id/plan)',
  },
  {
    id: 'site-structure',
    name: 'โครงสร้าง',
    mode: 'route',
    target: '/site-map',
    description: 'เปิดหน้าผังโครงสร้างเว็บไซต์ (/site-map)',
  },
  {
    id: 'back-office',
    name: 'โหมดหลังบ้าน',
    mode: 'route',
    target: '/backend',
    description: 'เข้าสู่หน้าศูนย์ควบคุมระบบหลังบ้าน 4 หมวดหมู่ (/backend)',
  },
];

export const BACK_OFFICE_CATEGORIES: BackOfficeCategoryDefinition[] = [
  {
    id: 'connection-status',
    code: 'Category 1: Connection & Status',
    title: 'การเชื่อมต่อและสถานะเกตเวย์ (Connection & Status)',
    subtitle: 'ตรวจสอบสัญญาณ CORS ACK, ตั้งค่า CRD_GATEWAY_TOKEN แบบ Fail-Closed และดูประวัติ Payload Manifest',
    controls: [
      {
        id: 'quick-ping-test',
        label: 'Quick Ping Test',
        sublabel: 'ทดสอบสัญญาณ CORS ACK จริง',
        categoryId: 'connection-status',
        categoryTitle: 'Category 1: Connection & Status',
        targetComponent: 'backendGateway.ping()',
        actionType: 'action',
        actionDescription: 'ยิงทดสอบสัญญาณไปยัง GAS /exec Endpoint พร้อมตรวจ CRD_GATEWAY_TOKEN แบบ Fail-Closed และอ่าน CORS ACK จริง',
      },
      {
        id: 'gateway-settings',
        label: 'Gateway Settings',
        sublabel: 'ตั้งค่า URL & CRD_GATEWAY_TOKEN',
        categoryId: 'connection-status',
        categoryTitle: 'Category 1: Connection & Status',
        targetComponent: 'BackendGatewayModal',
        actionType: 'modal',
        modalId: 'gateway',
        actionDescription: 'เปิดหน้าต่างตั้งค่า Web App URL (/exec), CRD_GATEWAY_TOKEN และ Drive Folder IDs ลงใน localStorage',
      },
      {
        id: 'payload-logs-manifest',
        label: 'Payload Logs & Manifest',
        sublabel: 'บันทึกการส่งข้อมูล & 00_Project_Manifest',
        categoryId: 'connection-status',
        categoryTitle: 'Category 1: Connection & Status',
        targetComponent: 'PayloadLogsModal',
        actionType: 'modal',
        modalId: 'logs',
        actionDescription: 'เปิดหน้าต่างตรวจสอบประวัติการส่งข้อมูล (Payload Logs), สถานะ HTTP/ACK และล้างบันทึกในเครื่อง',
      },
    ],
  },
  {
    id: 'ai-scope-operations',
    code: 'Category 2: AI & Scope Operations',
    title: 'ปฏิบัติการ AI และการออกแบบขอบเขตงาน (AI & Scope Operations)',
    subtitle: 'สั่งการ AI Command Dispatcher, ห้องปฏิบัติการออกแบบพัฒนาตนเอง และสร้างผังงาน Scope Builder',
    controls: [
      {
        id: 'ai-command-self-evolving-studio',
        label: 'AI Command & Self-Evolving Studio',
        sublabel: 'AICommandDispatcher + SelfEvolvingDesignStudio',
        categoryId: 'ai-scope-operations',
        categoryTitle: 'Category 2: AI & Scope Operations',
        targetComponent: 'AICommandDispatcher + SelfEvolvingDesignStudio',
        actionType: 'view',
        viewId: 'ai-studio',
        actionDescription: 'เปิดแผงสั่งการ AI Dispatcher, ทดสอบสำรองข้อมูล WORK 1 CSV (Zero-PII), ทดสอบคิวพิมพ์ WORK 4 A6 และสตูดิโอออกแบบพัฒนาตนเอง',
      },
      {
        id: 'scope-builder',
        label: 'Scope Builder',
        sublabel: 'สร้างขอบเขตงานอัตโนมัติ (ScopeBuilderClean)',
        categoryId: 'ai-scope-operations',
        categoryTitle: 'Category 2: AI & Scope Operations',
        targetComponent: 'ScopeBuilderClean',
        actionType: 'view',
        viewId: 'scope-builder',
        actionDescription: 'เปิดเครื่องมือสร้างขอบเขตงาน (Project Scope) ด้วย Gemini AI พร้อมซิงก์ Manifest เข้าสู่ Google Drive',
      },
    ],
  },
  {
    id: 'audit-architecture',
    code: 'Category 3: Audit & Architecture',
    title: 'ตรวจสอบความปลอดภัยและสถาปัตยกรรม (Audit & Architecture)',
    subtitle: 'ตรวจสอบด่านนิรภัย 16 PDPA Stop Gates และสำรวจโครงสร้าง 3 มิติ Dual-Key Ledger Core',
    controls: [
      {
        id: 'pdpa-stop-gates',
        label: '16 PDPA Stop Gates',
        sublabel: 'ตรวจสอบด่านนิรภัยข้อมูล (StopGatesAuditClean)',
        categoryId: 'audit-architecture',
        categoryTitle: 'Category 3: Audit & Architecture',
        targetComponent: 'StopGatesAuditClean',
        actionType: 'view',
        viewId: 'stop-gates',
        actionDescription: 'เปิดตารางตรวจสอบด่านนิรภัย 16 Stop Gates (Dual-Key, 5-Digit Leading Zero, Zero-PII, Idempotency) พร้อมซิงก์ผลตรวจ',
      },
      {
        id: 'architecture-3d-view',
        label: '3D Architecture View',
        sublabel: 'ผังสถาปัตยกรรม 3 มิติ (CrdArchitecture3DView)',
        categoryId: 'audit-architecture',
        categoryTitle: 'Category 3: Audit & Architecture',
        targetComponent: 'CrdArchitecture3DView',
        actionType: 'view',
        viewId: '3d-view',
        actionDescription: 'เปิดมุมมอง 3 มิติ WebGL แสดงแกนกลาง Dual-Key Core, สถานีงาน WORK 1–9 และวงแหวน 16 Stop Gates แบบแยกชั้นได้',
      },
    ],
  },
  {
    id: 'code-export',
    code: 'Category 4: Code & Export',
    title: 'สคริปต์ระบบและการส่งออกโค้ด (Code & Export)',
    subtitle: 'ตรวจสอบและคัดลอกสคริปต์ Google Apps Script (Code.gs V7.2) และส่งออกชุดโค้ดโปรเจกต์ (.ZIP)',
    controls: [
      {
        id: 'gas-code-viewer-inline',
        label: 'GAS Code.gs Viewer (Section)',
        sublabel: 'เปิดดูสคริปต์ Code.gs V7.2 ในหน้า',
        categoryId: 'code-export',
        categoryTitle: 'Category 4: Code & Export',
        targetComponent: 'GasCodeSection',
        actionType: 'view',
        viewId: 'gascode',
        actionDescription: 'แสดงโค้ด Google Apps Script (Code.gs V7.2 Fail-Closed CRD_GATEWAY_TOKEN) แบบเต็มหน้าพร้อมปุ่มคัดลอก',
      },
      {
        id: 'gas-code-viewer-modal',
        label: 'GAS Code.gs Modal',
        sublabel: 'เปิดหน้าต่างป๊อปอัป Code.gs',
        categoryId: 'code-export',
        categoryTitle: 'Category 4: Code & Export',
        targetComponent: 'GasCodeModal',
        actionType: 'modal',
        modalId: 'gascode',
        actionDescription: 'เปิดหน้าต่าง Modal สำหรับดูและคัดลอกโค้ด Google Apps Script (Code.gs V7.2) อย่างรวดเร็ว',
      },
      {
        id: 'export-code-modal',
        label: 'Export Code (.ZIP)',
        sublabel: 'ดาวน์โหลดซอร์สโค้ดและสรุปโครงสร้าง AI',
        categoryId: 'code-export',
        categoryTitle: 'Category 4: Code & Export',
        targetComponent: 'ExportCodeModal',
        actionType: 'modal',
        modalId: 'export',
        actionDescription: 'เปิดหน้าต่างส่งออกชุดซอร์สโค้ดทั้งหมดเป็นไฟล์ .ZIP พร้อมตัวเลือกสร้างรายงานสรุปสถาปัตยกรรมด้วย AI',
      },
    ],
  },
];
