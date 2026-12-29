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
    componentName: 'CrdCategoryWorkspace (Front-End · Operations & Work)',
    section: 'Front Office',
    description: 'เข้าสู่พื้นที่ปฏิบัติการ 3 กระดานโดยตรง (WORK 1–9, WORK 4 A6 Preview, 10 สาขา & Workspace Hub)',
  },
  {
    path: '/forms',
    componentName: 'BranchFormsPortalPage',
    section: 'Front Office',
    description: 'พอร์ทัลรับแจ้งยอดรายงานประจำเดือน 10 ศูนย์ประสานงาน (Zero-PII · Mobile-First · LINE LIFF Ready)',
  },
  {
    path: '/backend',
    componentName: 'CrdCategoryWorkspace (Back-End · Engine & Scripts)',
    section: 'Back Office',
    description: 'กระดาน Back-End: Smart First Script, Live Script Runner Studio และ Code.gs (Additive Merge)',
  },
  {
    path: '/admin',
    componentName: 'CrdCategoryWorkspace (Alias Route)',
    section: 'Back Office',
    description: 'ทางเข้าสำรองสำหรับกระดาน Back-End และ Security (/admin -> CrdCategoryWorkspace)',
  },
  {
    path: '/work/9',
    componentName: 'Work9IndividualLetterStudio',
    section: 'Front Office',
    description: 'หน้าหลัก Canonical WORK 9 พิมพ์จดหมายเฉพาะราย (Standalone PM-Only · 3-Output Preview · Zero-PII)',
  },
  {
    path: '/work/:id/plan',
    componentName: 'WorkPlanPage',
    section: 'Front Office',
    description: 'หน้าแผนผังขั้นตอนปฏิบัติงาน WORK 1–9 รายโมดูล (Function Map & Stop Gates)',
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
    target: 'crd-category-workspace',
    description: 'เลื่อนไปยังส่วนบนของพื้นที่ปฏิบัติการ 3 กระดาน',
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
    id: 'branch-forms-portal',
    name: 'ฟอร์ม 10 ศปง.',
    mode: 'route',
    target: '/forms',
    description: 'เปิดหน้าแจ้งยอดส่งรายงานประจำเดือน 10 ศูนย์ประสานงาน (/forms · Zero-PII)',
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
    description: 'เข้าสู่กระดาน Back-End Engine & Scripts (/backend)',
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
        targetComponent: 'backendGateway.testConnection()',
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
        actionDescription: 'เปิดหน้าต่างตั้งค่า Web App URL (/exec), CRD_GATEWAY_TOKEN และ Drive Folder IDs ลงในเบราว์เซอร์',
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
    code: 'Category 2: Engine & Scripts',
    title: 'วิเคราะห์สคริปต์และตัวรันแซนด์บ็อกซ์ (Engine & Scripts)',
    subtitle: 'Smart First Script Flow และ Live Script Runner Studio',
    controls: [
      {
        id: 'smart-first-script',
        label: 'Smart First Script Flow',
        sublabel: 'วิเคราะห์อินพุตก่อนสร้างหรืออัปเดตสคริปต์',
        categoryId: 'ai-scope-operations',
        categoryTitle: 'Category 2: Engine & Scripts',
        targetComponent: 'SmartFirstScriptFlow',
        actionType: 'view',
        viewId: 'ai-studio',
        actionDescription: 'วิเคราะห์ความต้องการและตรวจ Zero-PII ก่อนเลือก Create หรือ Additive Update',
      },
      {
        id: 'live-script-runner',
        label: 'Live Script Runner Studio',
        sublabel: 'Sandbox Runner (เริ่มต้นว่างเปล่า)',
        categoryId: 'ai-scope-operations',
        categoryTitle: 'Category 2: Engine & Scripts',
        targetComponent: 'LiveScriptRunnerStudio',
        actionType: 'view',
        viewId: 'scope-builder',
        actionDescription: 'รันสคริปต์ใน sandbox iframe แบบแยกส่วนและบันทึกเฉพาะเมื่อผ่านเกณฑ์ความปลอดภัย',
      },
    ],
  },
  {
    id: 'audit-architecture',
    code: 'Category 3: Audit & Stop Gates',
    title: 'ตรวจสอบความปลอดภัยและด่าน PDPA (Audit & Stop Gates)',
    subtitle: 'ตรวจสอบด่านนิรภัย 16 PDPA Stop Gates และ GlassBox Gateway Hub',
    controls: [
      {
        id: 'pdpa-stop-gates',
        label: '16 PDPA Stop Gates',
        sublabel: 'ตรวจสอบด่านนิรภัยข้อมูล (StopGatesAuditClean)',
        categoryId: 'audit-architecture',
        categoryTitle: 'Category 3: Audit & Stop Gates',
        targetComponent: 'StopGatesAuditClean',
        actionType: 'view',
        viewId: 'stop-gates',
        actionDescription: 'เปิดตารางตรวจสอบด่านนิรภัย 16 Stop Gates (Dual-Key, 5-Digit Leading Zero, Zero-PII, Idempotency)',
      },
    ],
  },
  {
    id: 'code-export',
    code: 'Category 4: Code & Export',
    title: 'สคริปต์ระบบและการส่งออกโค้ด (Code & Export)',
    subtitle: 'ตรวจสอบสคริปต์ Google Apps Script (Additive Merge) และส่งออกชุดโค้ดโปรเจกต์',
    controls: [
      {
        id: 'gas-code-viewer-inline',
        label: 'GAS Code.gs Viewer (Section)',
        sublabel: 'เปิดดูแนวทาง Additive Merge Code.gs',
        categoryId: 'code-export',
        categoryTitle: 'Category 4: Code & Export',
        targetComponent: 'GasCodeSection',
        actionType: 'view',
        viewId: 'gascode',
        actionDescription: 'แสดงโค้ด Google Apps Script แบบ Additive Merge พร้อมปุ่มคัดลอก',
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
        actionDescription: 'เปิดหน้าต่าง Modal สำหรับดูและคัดลอกโค้ด Google Apps Script',
      },
      {
        id: 'export-code-modal',
        label: 'Export Code',
        sublabel: 'ดาวน์โหลดซอร์สโค้ดและสำรอง Drive',
        categoryId: 'code-export',
        categoryTitle: 'Category 4: Code & Export',
        targetComponent: 'ExportCodeModal',
        actionType: 'modal',
        modalId: 'export',
        actionDescription: 'เปิดหน้าต่างส่งออกชุดซอร์สโค้ดและสำรองแยก 16 โฟลเดอร์ขึ้น Google Drive',
      },
    ],
  },
];
