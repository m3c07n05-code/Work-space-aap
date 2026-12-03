import {
  getOrCreateBackupFolder,
  getOrCreateSubfolder,
  uploadFilesInBatches,
  guessMimeType,
} from './google-drive';
import {
  WORK_CONFIGS,
  WORK_BLUEPRINTS,
  getWorkStoreSnapshot,
} from './crd-work-store';

export const DRIVE_ROOT_FOLDER_NAME = 'CRD_WORK1_9_BACKUP';

export const WORK_FOLDER_NAMES = {
  1: '01_WORK1_รับเรื่องและมติพ้นสมาชิกภาพ',
  2: '02_WORK2_ติดตามพ้นจริงและผิดนัด',
  3: '03_WORK3_ติดตามหนี้ระยะยาว',
  4: '04_WORK4_ระบบจดหมาย_EMS',
  5: '05_WORK5_พักไว้_ON_HOLD',
  6: '06_WORK6_AIตรวจPDF_Checklist',
  7: '07_WORK7_อนุมัติผ่อนผัน_ExcelDATA',
  8: '08_WORK8_ส่งหักนอกระบบ_ธนาคาร',
  9: '09_WORK9_พิมพ์จดหมายเฉพาะราย',
};

export const ARCHIVES_FOLDER_NAME = '10_ARCHIVES_คลังเอกสารและแบบฟอร์มกลาง';
export const URGENT_FOLDER_NAME = '11_URGENT_DOSSIER_แฟ้มงานด่วนและติดตาม';

export const PROJECT_CATEGORY_FOLDERS = {
  config: '12_PROJECT_ROOT_CONFIG_AND_DOCS',
  pages: '13_PROJECT_SRC_PAGES_AND_CORE',
  components: '14_PROJECT_SRC_COMPONENTS_UI',
  lib: '15_PROJECT_SRC_STORES_AND_SERVICES',
  assets: '16_PROJECT_PUBLIC_AND_ASSETS',
};

const sanitizeFileName = (raw = 'untitled') => {
  return String(raw)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 72)
    .replace(/^_+|_+$/g, '') || 'document';
};

/**
 * Generate a comprehensive Markdown document describing the full project structure.
 */
export const generateProjectStructureMarkdown = (files = []) => {
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  const tree = {};
  files.forEach((f) => {
    const parts = f.path.split('/');
    let curr = tree;
    parts.forEach((p, idx) => {
      if (idx === parts.length - 1) {
        curr[p] = f.size || 0;
      } else {
        if (!curr[p]) curr[p] = {};
        curr = curr[p];
      }
    });
  });

  const renderTree = (obj, indent = '') => {
    const lines = [];
    const keys = Object.keys(obj).sort((a, b) => {
      const aIsDir = typeof obj[a] === 'object';
      const bIsDir = typeof obj[b] === 'object';
      if (aIsDir && !bIsDir) return -1;
      if (!aIsDir && bIsDir) return 1;
      return a.localeCompare(b);
    });

    keys.forEach((key, i) => {
      const isLast = i === keys.length - 1;
      const marker = isLast ? '└── ' : '├── ';
      const nextIndent = indent + (isLast ? '    ' : '│   ');
      const val = obj[key];
      if (typeof val === 'object') {
        lines.push(`${indent}${marker}${key}/`);
        lines.push(renderTree(val, nextIndent));
      } else {
        const sizeKb = (val / 1024).toFixed(1);
        lines.push(`${indent}${marker}${key} (${sizeKb} KB)`);
      }
    });
    return lines.filter(Boolean).join('\n');
  };

  const treeText = renderTree(tree);

  return `# โครงสร้างและสถาปัตยกรรมเว็บไซต์ NATEE / CRD Platform
**วันเวลาที่สำรองข้อมูล**: ${timestamp} (Asia/Bangkok GMT+7)
**โครงสร้างการจัดเก็บบน Google Drive**: โฟลเดอร์หลัก \`${DRIVE_ROOT_FOLDER_NAME}\` แยกหมวดหมู่รายไฟล์โดยตรง (ไม่ใช้ไฟล์ ZIP)

---

## 1. โครงสร้างโฟลเดอร์หมวดหมู่ใน Google Drive (${DRIVE_ROOT_FOLDER_NAME})
- \`01_WORK1_...\`: เอกสารแฟ้มงาน WORK 1 (JSON, CSV, Markdown และไฟล์รายเรื่อง)
- \`02_WORK2_...\` ถึง \`09_WORK9_...\`: เอกสารแฟ้มงาน WORK 2 ถึง WORK 9 แยกหมวดหมู่
- \`10_ARCHIVES_...\`: คลังเอกสารและแบบฟอร์มกลาง (Archives Glass Folder)
- \`11_URGENT_DOSSIER_...\`: แฟ้มงานด่วนและติดตาม (Urgent Dossier Glass Folder)
- \`12_PROJECT_ROOT_CONFIG_AND_DOCS\` ถึง \`16_PROJECT_PUBLIC_AND_ASSETS\`: ไฟล์ซอร์สโค้ดและทรัพยากรโปรเจกต์แยกตามรายไฟล์จริง

---

## 2. ผังโครงสร้างไดเรกทอรีและไฟล์ทั้งหมด (Project Directory Tree)

\`\`\`text
.
${treeText}
\`\`\`

---
*เอกสารนี้ถูกสร้างและอัปโหลดโดยตรงไปยัง Google Drive โดยระบบสำรองข้อมูลแยกหมวดหมู่ของ NATEE*
`;
};

/**
 * Fetch project files from backend Vite middleware (/api/project-export)
 */
export const fetchProjectFiles = async () => {
  try {
    const res = await fetch('/api/project-export');
    if (!res.ok) {
      throw new Error(`API returned ${res.status}`);
    }
    const data = await res.json();
    const rawFiles = data.files || [];
    // Never include .zip bundles or separate standalone export archives in direct Drive sync
    return rawFiles.filter(
      (f) =>
        !f.path.toLowerCase().endsWith('.zip') &&
        !f.path.startsWith('standalone_modern_showcase/') &&
        !f.path.startsWith('public/downloads/')
    );
  } catch (err) {
    console.warn('Could not fetch via /api/project-export, returning empty list', err);
    return [];
  }
};

/**
 * Build individual categorized files for a specific WORK 1–9 stage
 */
export const buildWorkCategoryFiles = (workId) => {
  const id = Number(workId);
  const snapshot = getWorkStoreSnapshot();
  const config = WORK_CONFIGS.find((w) => w.id === id) || WORK_CONFIGS[0];
  const blueprint = WORK_BLUEPRINTS[id] || null;
  const items = snapshot.workData[id] || [];
  const simKey = `work${id}`;
  const simData = snapshot.sim?.[simKey] || null;
  const folderName = WORK_FOLDER_NAMES[id] || `0${id}_WORK${id}`;
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  const files = [];

  // 1. CSV Table (UTF-8 BOM for clean opening in Google Sheets / Excel)
  const csvHeaders = ['เลขที่เอกสาร', 'ชื่อเรื่องเอกสาร', 'หน่วยงาน/ผู้รับผิดชอบ', 'วันเวลา', 'สถานะ', 'ความสำคัญ'];
  const csvLines = [
    csvHeaders.join(','),
    ...items.map(
      (row) =>
        `"${row.id}","${String(row.title || '').replace(/"/g, '""')}","${String(row.requester || '').replace(/"/g, '""')}","${row.date || ''}","${row.status || ''}","${row.priority || ''}"`
    ),
  ];
  files.push({
    categoryKey: `work-${id}`,
    folderName,
    name: `WORK${id}_Items_Table.csv`,
    mimeType: 'text/csv',
    content: '\uFEFF' + csvLines.join('\n'),
    description: `ตารางข้อมูลรายการงาน ${config.name} (อัปเดต ${timestamp})`,
  });

  // 2. Structured JSON Data
  files.push({
    categoryKey: `work-${id}`,
    folderName,
    name: `WORK${id}_Structured_Data.json`,
    mimeType: 'application/json',
    content: JSON.stringify(
      {
        exportedAt: timestamp,
        workId: id,
        name: config.name,
        status: config.status,
        blueprintStatus: config.blueprintStatus,
        processFlow: config.processFlow,
        itemsCount: items.length,
        items,
        simulationState: simData,
      },
      null,
      2
    ),
    description: `ข้อมูลโครงสร้าง JSON ของ ${config.name}`,
  });

  // 3. Markdown Blueprint & Summary
  const mdRows = items.length
    ? items
        .map(
          (row, idx) =>
            `| ${idx + 1} | \`${row.id}\` | ${row.title} | ${row.requester} | ${row.priority} | ${row.status} | ${row.date} |`
        )
        .join('\n')
    : '| - | - | ไม่มีรายการในหมวดนี้ | - | - | - | - |';

  const blueprintFns = blueprint?.functions?.length
    ? blueprint.functions
        .map(
          (fn, idx) =>
            `${idx + 1}. **${fn.fn}** — Trigger: ${fn.trigger} | Source: ${fn.source} | Output: ${fn.output}`
        )
        .join('\n')
    : '- ยังไม่มีฟังก์ชันจำลองในหมวดนี้';

  const summaryMd = `# ${config.name}
**วันเวลาที่สำรองข้อมูล**: ${timestamp} (Asia/Bangkok)
**สถานะหมวดงาน**: ${config.status} (${config.blueprintStatus})
**กระบวนการหลัก**: ${config.processFlow}
**ข้อมูลนำเข้า**: ${config.inputSpec}
**ผลลัพธ์ปลายทาง**: ${config.outputSpec}

## กฎสำคัญ (Core Rule)
> ${blueprint?.coreRule || config.desc}

## รายการเอกสารในแฟ้ม (${items.length} รายการ)
| ลำดับ | เลขที่เอกสาร | ชื่อเรื่อง | ผู้รับผิดชอบ | ความสำคัญ | สถานะ | วันเวลา |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
${mdRows}

## ฟังก์ชันมาตรฐานตาม Blueprint
${blueprintFns}
`;
  files.push({
    categoryKey: `work-${id}`,
    folderName,
    name: `WORK${id}_Blueprint_Summary.md`,
    mimeType: 'text/markdown',
    content: summaryMd,
    description: `สรุปขั้นตอนและข้อมูลรายการของ ${config.name}`,
  });

  // 4. Individual Markdown file per document item inside this WORK Glass Folder
  items.forEach((item) => {
    const safeTitle = sanitizeFileName(item.title).slice(0, 36);
    const itemDoc = `# เอกสาร ${item.id}: ${item.title}

- **หมวดงาน**: ${config.name}
- **เลขที่เอกสาร**: \`${item.id}\`
- **หน่วยงาน / ผู้รับผิดชอบ**: ${item.requester}
- **ระดับความสำคัญ**: ${item.priority}
- **สถานะปัจจุบัน**: ${item.status}
- **วันเวลาบันทึก**: ${item.date}
- **อัปโหลดขึ้น Google Drive เมื่อ**: ${timestamp} (Asia/Bangkok)

---

## รายละเอียดกระบวนการที่เกี่ยวข้อง
${config.processFlow}

> กฎควบคุม: ${blueprint?.coreRule || config.desc}
`;
    files.push({
      categoryKey: `work-${id}`,
      folderName,
      name: `${sanitizeFileName(item.id)}_${safeTitle}.md`,
      mimeType: 'text/markdown',
      content: itemDoc,
      description: `แฟ้มเอกสารรายเรื่อง ${item.id} (${config.shortTitle})`,
    });
  });

  return files;
};

/**
 * Build individual files for the Archives Glass Folder
 */
export const buildArchivesCategoryFiles = () => {
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
  return [
    {
      categoryKey: 'archives',
      folderName: ARCHIVES_FOLDER_NAME,
      name: 'คู่มือระเบียบงาน.md',
      mimeType: 'text/markdown',
      content: `# คู่มือระเบียบการปฏิบัติงาน WORK 1–9\n\nอัปเดตล่าสุด: ${timestamp} (Asia/Bangkok)\n\n## หลักเกณฑ์มาตรฐานกลาง\n1. แยกเลขสมาชิก (5 หลัก) และเลขสัญญาออกจากกันเสมอ ห้ามรวมยอดต่างสัญญา\n2. รักษากฎ มีมติพ้น ≠ พ้นจริง ในการส่งต่อ WORK 1 → WORK 2\n3. ใช้ข้อมูลจำลองสังเคราะห์ (Synthetic Data) ในการทดสอบระบบ\n`,
      description: 'คู่มือระเบียบงานกลางจากแฟ้มกระจก 3D (Archives)',
    },
    {
      categoryKey: 'archives',
      folderName: ARCHIVES_FOLDER_NAME,
      name: 'Checklist_ตรวจ_2_หน้า.md',
      mimeType: 'text/markdown',
      content: `# Checklist ตรวจเอกสาร 2 หน้า (WORK 6 Standard)\n\nอัปเดตล่าสุด: ${timestamp} (Asia/Bangkok)\n\n- [ ] หน้า 1: แบบคำขอและลายมือชื่อผู้ยื่นคำขอครบถ้วน\n- [ ] หน้า 1: ข้อมูลเลขสมาชิก 5 หลักตรงกับทะเบียน\n- [ ] หน้า 2: ตารางแสดงภาระผูกพันแยกตามเลขสัญญาชัดเจน\n- [ ] หน้า 2: เอกสารยินยอมผู้ค้ำประกัน / หลักฐานแนบท้ายครบถ้วน\n`,
      description: 'แบบฟอร์ม Checklist ตรวจเอกสาร 2 หน้า',
    },
    {
      categoryKey: 'archives',
      folderName: ARCHIVES_FOLDER_NAME,
      name: 'แบบฟอร์มขออนุมัติ.csv',
      mimeType: 'text/csv',
      content:
        '\uFEFFลำดับ,รหัสแบบฟอร์ม,รายการเอกสาร,เวอร์ชัน,สถานะ\n1,FRM-01,แบบคำขอพ้นสมาชิกภาพและตรวจสอบสัญญา,2569.1,ใช้งานจริง\n2,FRM-02,แบบฟอร์มติดตามหนี้และบันทึกคำมั่น,2569.1,ใช้งานจริง\n3,FRM-03,แบบฟอร์มอนุมัติผ่อนผัน_Sheet_DATA,2569.1,ใช้งานจริง\n',
      description: 'แม่แบบตารางขออนุมัติ (CSV UTF-8 BOM)',
    },
    {
      categoryKey: 'archives',
      folderName: ARCHIVES_FOLDER_NAME,
      name: 'ระเบียบจัดซื้อจัดจ้าง.md',
      mimeType: 'text/markdown',
      content: `# สรุประเบียบการจัดซื้อจัดจ้างและเอกสารประกอบ\n\nอัปเดตล่าสุด: ${timestamp} (Asia/Bangkok)\n\n- เอกสารประกอบการจัดเก็บเข้าคลัง Archives ประจำปีงบประมาณ 2569\n- ซิงก์แยกไฟล์โดยตรงจากระบบ 3D Glass Folder Cards\n`,
      description: 'เอกสารสรุประเบียบจัดซื้อจัดจ้าง (Archives)',
    },
  ];
};

/**
 * Build individual files for the Urgent Dossier Glass Folder
 */
export const buildUrgentDossierCategoryFiles = () => {
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
  const urgentItems = [
    {
      id: 'DOC-2026-0103',
      title: 'DOC-2026-0103 งานด่วนที่สุด',
      owner: 'สารบรรณกลาง',
      priority: 'ด่วนที่สุด',
      workRef: 'WORK 1',
      detail: 'ตรวจสอบรายชื่อมติพ้นสมาชิกภาพหลายสัญญา (SYN-M00104 แยก 3 สัญญา)',
    },
    {
      id: 'DOC-2026-0601',
      title: 'DOC-2026-0601 ตรวจ Checklist',
      owner: 'คณะกรรมการตรวจรับ',
      priority: 'ด่วนพิเศษ',
      workRef: 'WORK 6',
      detail: 'ตรวจ PDF ตาม Checklist 2 หน้า: คำขอผ่อนผันและเอกสารประกอบชุดที่ 12 (รอ Completion Gate)',
    },
    {
      id: 'DOC-2026-0801',
      title: 'DOC-2026-0801 ติดตามบันทึก',
      owner: 'งานการเงินและบัญชี',
      priority: 'Overdue',
      workRef: 'WORK 8',
      detail: 'เตรียมไฟล์ส่งหักธนาคาร (ล็อกชีตตัวอย่าง / เขียนเฉพาะชีตส่งหัก) และตรวจยอดรวม',
    },
  ];

  const files = [
    {
      categoryKey: 'urgent',
      folderName: URGENT_FOLDER_NAME,
      name: 'URGENT_DOSSIER_SUMMARY.csv',
      mimeType: 'text/csv',
      content:
        '\uFEFFเลขที่เอกสาร,หัวข้อ,ผู้รับผิดชอบ,ระดับเร่งด่วน,หมวดงาน,รายละเอียด\n' +
        urgentItems
          .map((u) => `"${u.id}","${u.title}","${u.owner}","${u.priority}","${u.workRef}","${u.detail}"`)
          .join('\n'),
      description: 'สรุปแฟ้มงานด่วนและรายการติดตาม (Urgent Dossier)',
    },
  ];

  urgentItems.forEach((u) => {
    files.push({
      categoryKey: 'urgent',
      folderName: URGENT_FOLDER_NAME,
      name: `${sanitizeFileName(u.id)}_${sanitizeFileName(u.workRef)}.md`,
      mimeType: 'text/markdown',
      content: `# แฟ้มงานด่วน: ${u.title}\n\n- **เลขที่เอกสาร**: \`${u.id}\`\n- **หมวดงานที่เกี่ยวข้อง**: ${u.workRef}\n- **ผู้รับผิดชอบ**: ${u.owner}\n- **สถานะความเร่งด่วน**: ${u.priority}\n- **วันเวลาอัปโหลด**: ${timestamp} (Asia/Bangkok)\n\n## รายละเอียด\n${u.detail}\n`,
      description: `เอกสารเร่งด่วน ${u.id}`,
    });
  });

  return files;
};

/**
 * Build a single file payload when user triggers single-file upload from a 3D Glass Folder Card
 */
export const buildSingleGlassFileTasks = ({
  categoryKey,
  folderName,
  workId,
  fileItem,
  workItem,
}) => {
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  if (categoryKey === 'archives') {
    const archiveFiles = buildArchivesCategoryFiles();
    const matched = archiveFiles.find(
      (f) => f.name.replace(/\.[^.]+$/, '') === String(fileItem?.name || '').replace(/\.[^.]+$/, '')
    );
    if (matched) return [matched];
  }

  if (categoryKey === 'urgent') {
    const urgentFiles = buildUrgentDossierCategoryFiles();
    const fileIdPrefix = String(fileItem?.name || '').split(' ')[0];
    const matched = urgentFiles.find((f) => f.name.startsWith(sanitizeFileName(fileIdPrefix)));
    if (matched) return [matched];
  }

  // Default: build individual Markdown + JSON pair or single MD document for the clicked item
  const config = WORK_CONFIGS.find((w) => w.id === Number(workId));
  const safeBase = workItem
    ? `${sanitizeFileName(workItem.id)}_${sanitizeFileName(workItem.title).slice(0, 36)}`
    : sanitizeFileName(fileItem?.name || 'document');

  const content = `# ${fileItem?.name || workItem?.title || 'เอกสารแฟ้มกระจก 3D'}

- **หมวดหมู่**: ${config ? config.name : folderName}
- **รหัสอ้างอิง**: ${workItem?.id || fileItem?.meta || '-'}
- **ผู้รับผิดชอบ**: ${workItem?.requester || '-'}
- **ความสำคัญ**: ${workItem?.priority || fileItem?.meta || 'ปกติ'}
- **สถานะ**: ${workItem?.status || 'ซิงก์จากแฟ้มกระจก 3D'}
- **เวลาอัปโหลดขึ้น Google Drive**: ${timestamp} (Asia/Bangkok)

---
*อัปโหลดรายไฟล์โดยตรงจากระบบ 3D Glass Folder Cards (ไม่รวม ZIP)*
`;

  return [
    {
      categoryKey: categoryKey || `work-${workId || 1}`,
      folderName: folderName || WORK_FOLDER_NAMES[Number(workId)] || WORK_FOLDER_NAMES[1],
      name: `${safeBase}.md`,
      mimeType: 'text/markdown',
      content,
      description: `อัปโหลดรายไฟล์โดยตรง: ${fileItem?.name || safeBase}`,
    },
  ];
};

/**
 * Categorize raw project files from /api/project-export into organized folders (no ZIP)
 */
export const categorizeProjectFiles = (projectFiles = []) => {
  const tasks = [];
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  // Always add PROJECT_STRUCTURE.md into config folder
  const structureMarkdown = generateProjectStructureMarkdown(projectFiles);
  tasks.push({
    categoryKey: 'project-config',
    folderName: PROJECT_CATEGORY_FOLDERS.config,
    name: 'PROJECT_STRUCTURE.md',
    mimeType: 'text/markdown',
    content: structureMarkdown,
    description: `ผังโครงสร้างโปรเจกต์ NATEE (${timestamp})`,
  });

  const usedNamesPerFolder = new Map();
  const makeUniqueName = (folderName, relPath) => {
    if (!usedNamesPerFolder.has(folderName)) {
      usedNamesPerFolder.set(folderName, new Set());
    }
    const used = usedNamesPerFolder.get(folderName);
    const parts = relPath.split('/');
    let candidate = parts[parts.length - 1];
    if (parts.length > 2) {
      // Preserve parent folder context to prevent collisions (e.g., ui/modal-shell.tsx vs crd/index.ts)
      candidate = `${parts.slice(1, -1).join('__')}__${candidate}`;
    } else if (used.has(candidate)) {
      candidate = parts.join('__');
    }
    while (used.has(candidate)) {
      candidate = `copy_${candidate}`;
    }
    used.add(candidate);
    return candidate;
  };

  projectFiles.forEach((f) => {
    const p = f.path;
    let folderName = PROJECT_CATEGORY_FOLDERS.config;
    let categoryKey = 'project-config';

    if (p.startsWith('src/components/')) {
      folderName = PROJECT_CATEGORY_FOLDERS.components;
      categoryKey = 'project-components';
    } else if (p.startsWith('src/lib/') || p.startsWith('src/data/') || p.startsWith('components/')) {
      folderName = PROJECT_CATEGORY_FOLDERS.lib;
      categoryKey = 'project-lib';
    } else if (p.startsWith('src/assets/') || p.startsWith('public/')) {
      folderName = PROJECT_CATEGORY_FOLDERS.assets;
      categoryKey = 'project-assets';
    } else if (p.startsWith('src/')) {
      folderName = PROJECT_CATEGORY_FOLDERS.pages;
      categoryKey = 'project-pages';
    }

    const fileName = makeUniqueName(folderName, p);
    const mimeType = guessMimeType(p);

    tasks.push({
      categoryKey,
      folderName,
      name: fileName,
      mimeType,
      content: f.isBinary ? { base64: f.content } : f.content,
      description: `ซอร์สไฟล์ต้นฉบับ: ${p}`,
    });
  });

  return tasks;
};

/**
 * Compute an exact preview of folders and individual files for confirmation dialog & UI
 */
export const getBackupPlanPreview = ({ mode = 'full', target = null, projectFiles = [] } = {}) => {
  let tasks = [];

  if (mode === 'file' && target) {
    tasks = buildSingleGlassFileTasks({
      categoryKey: target.categoryKey,
      folderName: target.folderName,
      workId: target.workId,
      fileItem: target.fileItem,
      workItem: target.workItem,
    });
  } else if (mode === 'category' && target) {
    if (target.categoryKey === 'archives') {
      tasks = buildArchivesCategoryFiles();
    } else if (target.categoryKey === 'urgent') {
      tasks = buildUrgentDossierCategoryFiles();
    } else if (target.workId) {
      tasks = buildWorkCategoryFiles(target.workId);
    }
  } else {
    // Full backup: WORK 1-9 + Archives + Urgent Dossier + Project Source Files (all individual, zero ZIP)
    for (let id = 1; id <= 9; id++) {
      tasks.push(...buildWorkCategoryFiles(id));
    }
    tasks.push(...buildArchivesCategoryFiles());
    tasks.push(...buildUrgentDossierCategoryFiles());
    if (projectFiles && projectFiles.length > 0) {
      tasks.push(...categorizeProjectFiles(projectFiles));
    }
  }

  const folderSummaryMap = new Map();
  tasks.forEach((t) => {
    if (!folderSummaryMap.has(t.folderName)) {
      folderSummaryMap.set(t.folderName, { folderName: t.folderName, count: 0, sampleFiles: [] });
    }
    const entry = folderSummaryMap.get(t.folderName);
    entry.count += 1;
    if (entry.sampleFiles.length < 4) {
      entry.sampleFiles.push(t.name);
    }
  });

  return {
    rootFolderName: DRIVE_ROOT_FOLDER_NAME,
    mode,
    totalFiles: tasks.length,
    folders: Array.from(folderSummaryMap.values()),
    tasks,
  };
};

/**
 * Direct Categorized Export to Google Drive (No ZIP compression, individual files into subfolders)
 */
export const exportCategorizedToGoogleDrive = async ({
  token,
  mode = 'full',
  target = null,
  onProgress,
}) => {
  if (!token) {
    throw new Error('จำเป็นต้องมี Google Drive Access Token ก่อนดำเนินการ');
  }

  if (onProgress) {
    onProgress({
      step: 'gathering',
      percent: 5,
      message: 'กำลังจัดเตรียมเอกสารแยกหมวดหมู่ (ไม่รวมไฟล์ ZIP)...',
    });
  }

  let projectFiles = [];
  if (mode === 'full') {
    projectFiles = await fetchProjectFiles();
  }

  const plan = getBackupPlanPreview({ mode, target, projectFiles });
  if (!plan.tasks || plan.tasks.length === 0) {
    throw new Error('ไม่พบรายการไฟล์สำหรับอัปโหลดไปยัง Google Drive');
  }

  // 1. Create or find root folder CRD_WORK1_9_BACKUP
  if (onProgress) {
    onProgress({
      step: 'root_folder',
      percent: 10,
      message: `กำลังเตรียมโฟลเดอร์หลัก "${DRIVE_ROOT_FOLDER_NAME}" บน Google Drive...`,
    });
  }
  const rootFolder = await getOrCreateBackupFolder(token, DRIVE_ROOT_FOLDER_NAME);

  // 2. Create or find every needed categorized subfolder inside CRD_WORK1_9_BACKUP
  const uniqueFolders = plan.folders.map((f) => f.folderName);
  const folderMap = new Map();
  const createdCategoryFolders = [];

  for (let i = 0; i < uniqueFolders.length; i++) {
    const subName = uniqueFolders[i];
    const pct = 12 + Math.floor(((i + 1) / uniqueFolders.length) * 18);
    if (onProgress) {
      onProgress({
        step: 'subfolders',
        percent: pct,
        message: `กำลังสร้างโฟลเดอร์หมวดหมู่ (${i + 1}/${uniqueFolders.length}): ${subName}`,
        currentFolder: subName,
      });
    }
    const subFolder = await getOrCreateSubfolder(token, rootFolder.id, subName);
    folderMap.set(subName, subFolder);
    createdCategoryFolders.push(subFolder);
  }

  // 3. Attach target folderId to every individual upload task
  const uploadTasks = plan.tasks.map((t) => ({
    ...t,
    folderId: folderMap.get(t.folderName)?.id || rootFolder.id,
  }));

  // 4. Upload every individual file directly in controlled concurrent batches
  if (onProgress) {
    onProgress({
      step: 'uploading',
      percent: 32,
      message: `กำลังอัปโหลดไฟล์แยก ${uploadTasks.length} รายการขึ้น Google Drive โดยตรง...`,
    });
  }

  const { results, errors } = await uploadFilesInBatches({
    token,
    tasks: uploadTasks,
    concurrency: 5,
    onProgress: ({ completed, total, currentFile, currentFolder }) => {
      if (onProgress) {
        const pct = 32 + Math.floor((completed / total) * 66);
        onProgress({
          step: 'uploading',
          percent: Math.min(98, pct),
          completed,
          total,
          currentFile,
          currentFolder,
          message: `กำลังอัปโหลด (${completed}/${total}): ${currentFile}`,
        });
      }
    },
  });

  if (onProgress) {
    onProgress({
      step: 'done',
      percent: 100,
      completed: results.length,
      total: uploadTasks.length,
      message: `สร้างโฟลเดอร์ ${createdCategoryFolders.length} หมวดหมู่ และอัปโหลดรายไฟล์สำเร็จ ${results.length}/${uploadTasks.length} ไฟล์!`,
    });
  }

  return {
    rootFolder,
    rootFolderName: DRIVE_ROOT_FOLDER_NAME,
    categoryFolders: createdCategoryFolders,
    uploadedFiles: results,
    errors,
    totalFiles: results.length,
    requestedFiles: uploadTasks.length,
    mode,
  };
};
