import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ServerCog,
  Wifi,
  Terminal,
  Zap,
  LayoutGrid,
  ShieldCheck,
  ShieldAlert,
  Activity,
  BookOpen,
  Smartphone,
  ExternalLink,
  Building2,
} from 'lucide-react';
import CrdLiveOperationsPanel, {
  CRD_LIVE_OPERATIONS,
  CRD_APPSHEET_SHORTCUT_URL,
} from '@/components/crd/CrdLiveOperationsPanel';
import { backendGateway } from '@/lib/backend-gateway';
import GlassBoxGatewayHub from '@/components/crd/GlassBoxGatewayHub';
import LiveScriptRunnerStudio from '@/components/crd/LiveScriptRunnerStudio';
import AiWorkflowPipelineRunner from '@/components/crd/AiWorkflowPipelineRunner';
import { LiquidAccordion } from '@/components/ui/liquid-glass-accordion';
import { LiquidCard, CardContent } from '@/components/ui/liquid-glass-card';
import { Marquee } from '@/components/ui/marquee';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';
import {
  dispatchCrdJob,
  CRD_JOB_ACTIONS,
} from '@/lib/crd-job-dispatcher';
import {
  CONFIRM_GATE_STATUSES,
  SYNCED_REPO_META,
  MANIFEST_FILE_NAME,
  useBackendGatewayState,
} from '@/lib/user-backend-service';
import BackOfficeAdminHub from '@/components/BackOfficeAdminHub';
import BranchAndOneDriveHub from '@/components/crd/BranchAndOneDriveHub';

type BackendSectionFilter = 'all' | 'branches-onedrive' | 'admin-hub' | 'live-ops' | 'gateway' | 'script' | 'pipeline';

export default function BackendControlPage() {
  const navigate = useNavigate();
  const { tone } = useThemeTone();
  const [sectionFilter, setSectionFilter] = useState<BackendSectionFilter>('all');
  const [showDocsAccordion, setShowDocsAccordion] = useState(true);
  const { manifestState, telemetry } = useBackendGatewayState();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const currentGate =
    manifestState?.gateStatus === CONFIRM_GATE_STATUSES.APPROVED
      ? CONFIRM_GATE_STATUSES.APPROVED
      : CONFIRM_GATE_STATUSES.WAITING;
  const isApproved = currentGate === CONFIRM_GATE_STATUSES.APPROVED;

  const handleReturnToWork = (workId?: number) => {
    if (typeof workId === 'number') {
      navigate('/');
      setTimeout(() => {
        dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId,
          source: 'backend-control-page',
          scrollTarget: 'active-work-control-panel',
        });
      }, 120);
      return;
    }
    dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
      targetId: 'crd-work-section',
      source: 'backend-control-page',
      execute: () => navigate('/'),
    });
  };

  const handleNavigateWorkFromPipeline = (workId: number) => {
    navigate('/');
    setTimeout(() => {
      dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
        workId,
        source: 'backend-ai-pipeline',
      });
    }, 120);
  };

  const handleFocusLiveOps = () => {
    setSectionFilter((prev) => (prev === 'all' ? 'all' : 'live-ops'));
    setTimeout(() => {
      const el = document.getElementById('crd-live-operations-panel');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const filterTabs: Array<{
    key: BackendSectionFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'all', label: 'ทั้งหมด (ครบทุกแผง)', icon: LayoutGrid },
    { key: 'branches-onedrive', label: '10 สาขา & OneDrive', icon: Building2 },
    { key: 'admin-hub', label: 'ศูนย์บัญชาการ 4 หมวด', icon: ServerCog },
    { key: 'live-ops', label: 'CRD Live Operations', icon: Activity },
    { key: 'gateway', label: 'Gateway & Manifest', icon: Wifi },
    { key: 'script', label: 'Script Runner', icon: Terminal },
    { key: 'pipeline', label: 'AI Pipeline', icon: Zap },
  ];

  const backendDocItems = [
    {
      id: 'gas-protocol',
      question: 'มาตรฐานการส่งคำสั่ง POST ไปยัง Google Apps Script (/exec)',
      answer: (
        <div className="space-y-2">
          <p>
            ทุกปุ่มในแผง <strong>CRD Live Operations</strong> ส่งคำสั่งแบบ CORS-safe ตรงไปยัง Endpoint ที่ตั้งค่าไว้:{' '}
            <code className="font-mono text-xs break-all bg-muted/70 px-1.5 py-0.5 rounded">
              {backendGateway.getEndpointUrl() || 'ยังไม่ได้ตั้งค่า (กรอกผ่าน Gateway / LoginGate)'}
            </code>
          </p>
          <p>
            ใช้เฉพาะ Header <code className="font-mono text-xs bg-muted/70 px-1.5 py-0.5 rounded">Content-Type: text/plain;charset=utf-8</code>{' '}
            (ไม่แนบ Custom Header ใด ๆ เพื่อหลีกเลี่ยง Preflight) และอ่านคำตอบด้วย{' '}
            <code className="font-mono text-xs bg-muted/70 px-1.5 py-0.5 rounded">response.text()</code> แล้วแปลงด้วย{' '}
            <code className="font-mono text-xs bg-muted/70 px-1.5 py-0.5 rounded">JSON.parse()</code> ทุกครั้ง
          </p>
        </div>
      ),
    },
    {
      id: 'workstreams-4',
      question: 'รายละเอียด 4 สายงานอิสระ (WORK 1 · WORK 2 · WORK 4 · WORK 6) และ AppSheet มือถือ',
      answer: (
        <div className="space-y-2">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>WORK 1 (WORK1_GMAIL_PULL):</strong> ดึงเมลสาขา 9 แห่ง + 1 ศูนย์กลาง รอบวันที่ 21–5 ประจำเดือน 2026-11
            </li>
            <li>
              <strong>WORK 2 (WORK2_EXPEL_SYNC):</strong> ซิงค์สถานะส่งพ้น & ชำระล่าสุด (ค้างตรวจ 15 ราย · ยึดหลักมีมติพ้น ≠ พ้นจริง)
            </li>
            <li>
              <strong>WORK 4 (WORK4_QUEUE_PRINT_JOB):</strong> สั่งคิวออกไฟล์ PDF จาก .RPT บริษัทครบ 9 หมวด โดยใช้กระดาษเป็นศูนย์ (Paper = 0)
            </li>
            <li>
              <strong>WORK 6 (WORK6_CHECKLIST_VERIFY):</strong> ตรวจเช็คลิสต์เอกสารขอผ่อนผัน 39 ไฟล์อัตโนมัติ
            </li>
          </ul>
          <p className="pt-1">
            สำหรับเจ้าหน้าที่ภาคสนามสามารถเปิดใช้งานผ่านปุ่ม <strong>เปิด AppSheet มือถือ</strong> (เปิดแท็บใหม่ <code className="font-mono text-xs">target=&quot;_blank&quot;</code>) ได้ทันที
          </p>
        </div>
      ),
    },
    {
      id: 'deploy-codegs',
      question: `ขั้นตอนติดตั้งและ Deploy โค้ด Code.gs (${SYNCED_REPO_META.repo} @ ${SYNCED_REPO_META.commit})`,
      answer: (
        <ol className="list-decimal pl-5 space-y-1">
          <li>กดปุ่ม <strong>โค้ด Code.gs</strong> ในแผง Gateway &amp; Manifest ด้านล่างเพื่อคัดลอกหรือดาวน์โหลดไฟล์</li>
          <li>วางโค้ดลงในโปรเจกต์ Google Apps Script ของศูนย์งาน และตรวจสอบสิทธิ์เข้าถึงโฟลเดอร์ Workspace</li>
          <li>กด <strong>Deploy → Manage deployments → Edit (New version)</strong> โดยตั้งค่า Who has access เป็น <strong>Anyone</strong></li>
          <li>ทดสอบการเชื่อมต่อด้วยปุ่ม <strong>Sync Manifest</strong> หรือ <strong>Heartbeat</strong> เพื่อยืนยันสถานะ JSON จริง</li>
        </ol>
      ),
    },
    {
      id: 'security-zeropii',
      question: 'กฎความปลอดภัย PDPA Zero-PII 100%, Paper = 0 และด่านยืนยัน Confirm Gate',
      answer: (
        <div className="space-y-2">
          <p>
            ระบบ CRD WEB ทุกคำสั่งผ่านตัวกรอง <strong>Zero-PII 100%</strong> ไม่ส่งข้อมูลส่วนบุคคลจริง (เลขบัตรประชาชน เบอร์โทร หรือชื่อจริงของสมาชิก) ออกนอกเครื่อง และทำงานแบบไร้กระดาษ (<strong>Paper = 0</strong>)
          </p>
          <p>
            การอนุมัติเปลี่ยนแปลงสถานะสำคัญในไฟล์ <code className="font-mono text-xs bg-muted/70 px-1.5 py-0.5 rounded">{MANIFEST_FILE_NAME}</code>{' '}
            ควบคุมผ่านสวิตช์หยดน้ำ <strong>Confirm Gate</strong> ระหว่าง <code className="font-mono text-xs">WAITING_OWNER_CONFIRM</code> และ{' '}
            <code className="font-mono text-xs">APPROVED</code> โดยไม่มีระบบ Sign in with Google, Google Sheets Sync หรือโค้ดตะกร้าสินค้าใด ๆ ปะปนในระบบ
          </p>
        </div>
      ),
    },
  ];

  return (
    <section
      id="crd-backend-control-page"
      className="min-h-[100dvh] crd-canvas-frost pt-4 sm:pt-6 pb-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean SaaS Breadcrumb & Backend Control Center Header */}
        <div className="crd-glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => handleReturnToWork()}
                  className="hover:text-foreground transition-colors cursor-pointer font-medium"
                >
                  CRD WEB
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  โหมดหลังบ้าน (Backend Control Center)
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {SYNCED_REPO_META.repo} ({SYNCED_REPO_META.commit})
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl shrink-0 bg-indigo-500/12 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <ServerCog className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold text-foreground tracking-tight text-balance">
                    ศูนย์ควบคุมระบบหลังบ้าน CRD WEB
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                    พื้นที่แยกเฉพาะสำหรับผู้ดูแลและผู้พัฒนา: ควบคุม 4 สายงานสด, Apps Script Gateway, สวิตช์ด่านยืนยัน, รันสคริปต์ใน Sandbox และเอกสารคู่มือ Liquid Glass
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={CRD_APPSHEET_SHORTCUT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="crd-btn-secondary whitespace-nowrap"
              >
                <Smartphone className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>AppSheet มือถือ</span>
                <ExternalLink className="h-3 w-3 opacity-75" />
              </a>

              <button
                type="button"
                onClick={() => handleReturnToWork()}
                className="crd-btn-primary whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>กลับหน้างานหลัก (WORK 1–9)</span>
              </button>
            </div>
          </div>

          {/* Unboxed Metadata Bar, Docs LiquidToggle & Client-Side Section Filter Tabs */}
          <div className="pt-4 border-t border-border/70 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isApproved
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isApproved ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="font-mono">{currentGate}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Latency: {telemetry.lastLatencyMs != null ? `${telemetry.lastLatencyMs}ms` : 'พร้อมวัด'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                โมดูลใน Manifest: {manifestState?.modulesCount ?? 0}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-foreground">Zero-PII 100% (Paper = 0)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted/60 border border-border/80">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                  กล่องเอกสารคู่มือ
                </span>
                <LiquidToggle
                  size={24}
                  tone={tone}
                  checked={showDocsAccordion}
                  onCheckedChange={setShowDocsAccordion}
                  icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
                  label="แสดงหรือซ่อนกล่องเอกสารคู่มือโหมดหลังบ้าน"
                />
              </div>

              <div
                role="tablist"
                aria-label="กรองแผงควบคุมหลังบ้าน"
                className="inline-flex items-center gap-1 p-1 rounded-full bg-muted/70 border border-border/80 overflow-x-auto max-w-full"
              >
                {filterTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = sectionFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSectionFilter(tab.key)}
                      className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'liquid-glass-btn text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Liquid Glass Marquee Showcase — Backend Mode Only (4 Live Operations Workstreams + Zero-PII) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              แถบการ์ดสถานะ 4 สายงานสด (LiquidCard Marquee · ชี้เมาส์เพื่อหยุด)
            </span>
            <span className="font-mono text-[11px]">POST · text/plain;charset=utf-8 · Zero-PII</span>
          </div>
          <div className="relative overflow-hidden rounded-3xl py-2">
            <Marquee pauseOnHover speed="normal" repeat={3} className="[--gap:14px]">
              {CRD_LIVE_OPERATIONS.map((op) => {
                const Icon = op.icon;
                return (
                  <LiquidCard
                    key={op.id}
                    onClick={handleFocusLiveOps}
                    className="mx-1 rounded-3xl w-80 h-full py-5 cursor-pointer border-border/75 bg-card/65 dark:bg-slate-900/50 hover:border-indigo-400/70"
                  >
                    <CardContent className="px-5 py-0 space-y-2.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${op.iconBgClass}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate">
                            {op.badge}
                          </div>
                          <h4 className="font-display font-bold text-sm text-foreground truncate">
                            {op.title}
                          </h4>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {op.subtitle}
                      </p>
                      <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1 border-t border-border/50">
                        <span>Zero-PII: true</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                          เปิดแผงรันคำสั่ง →
                        </span>
                      </div>
                    </CardContent>
                  </LiquidCard>
                );
              })}
            </Marquee>
          </div>
        </div>

        {/* LiquidAccordion Documentation & Text Blocks — Backend Mode Only */}
        {showDocsAccordion && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                <span>เอกสารคู่มือและข้อกำหนดระบบหลังบ้าน (LiquidAccordion)</span>
              </span>
              <span className="font-mono text-[11px]">คลิกหัวข้อเพื่อเปิด-ปิดอ่านรายละเอียด</span>
            </div>
            <LiquidAccordion
              items={backendDocItems}
              defaultOpen={0}
              collapsible={true}
              tone={tone}
              sound={false}
              style={{ maxWidth: '100%' }}
              className="w-full"
            />
          </div>
        )}

        {/* Technical Control Modules (Kept mounted via CSS visibility so code editor & pipeline state never reset) */}
        <div className={sectionFilter === 'all' || sectionFilter === 'branches-onedrive' ? 'block' : 'hidden'}>
          <BranchAndOneDriveHub compactHeader />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'admin-hub' ? 'block' : 'hidden'}>
          <BackOfficeAdminHub defaultActiveView="ai-studio" />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'live-ops' ? 'block' : 'hidden'}>
          <CrdLiveOperationsPanel useLiquidCards />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'gateway' ? 'block' : 'hidden'}>
          <GlassBoxGatewayHub onSelectWork={(workId: number) => handleReturnToWork(workId)} />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'script' ? 'block' : 'hidden'}>
          <LiveScriptRunnerStudio />
        </div>

        <div className={sectionFilter === 'all' || sectionFilter === 'pipeline' ? 'block' : 'hidden'}>
          <AiWorkflowPipelineRunner
            onClose={undefined}
            onNavigateWork={handleNavigateWorkFromPipeline}
          />
        </div>
      </div>
    </section>
  );
}
