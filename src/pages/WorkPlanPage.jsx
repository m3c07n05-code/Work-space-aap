import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen, CheckCircle2, AlertTriangle, ShieldCheck, FileText,
  ArrowLeft, ExternalLink, Layers, Play, Download
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
  WORK_CONFIGS,
  WORK_BLUEPRINTS,
  SHARED_CROSS_WORK_CHECKS,
  IMPLEMENTATION_SEQUENCING_GATES,
  INCONSISTENCY_REGISTER,
  REVIEW_SIGNOFF_CHECKLIST,
  openWorkWindow
} from '@/lib/crd-work-store';

const Work6ChecklistStudio = React.lazy(
  () => import('@/components/crd/Work6ChecklistStudio')
);

const Work9IndividualLetterStudio = React.lazy(
  () => import('@/components/work/Work9IndividualLetterStudio')
);

export default function WorkPlanPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const numericId = Math.min(9, Math.max(1, Number(id) || 1));
  const workConfig = WORK_CONFIGS.find(w => w.id === numericId) || WORK_CONFIGS[0];
  const blueprint = WORK_BLUEPRINTS[numericId] || WORK_BLUEPRINTS[1];

  return (
    <div className="min-h-screen pt-24 pb-20 bg-background">
      <div className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        
        {/* Top Breadcrumb & Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Link to="/" className="hover:text-primary inline-flex items-center gap-1">
                <ArrowLeft className="h-3.5 w-3.5" /> กลับหน้าหลัก NATEE
              </Link>
              <span>·</span>
              <span>Google AI Implementation Blueprint (2026-10-23)</span>
              <span>·</span>
              <span className="font-mono text-primary font-semibold">/work/{numericId}/plan</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
              แผนงานและตารางฟังก์ชันรายขั้นตอน: {blueprint.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              อ้างอิงตามเอกสาร Google AI Implementation Blueprint ครบทั้ง 15 หน้า (Member ID ≠ Contract ID · ห้ามรวมยอดต่างสัญญา)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/assets/aistudio/CRD_Google_AI_Implementation_Blueprint_2026-10-23_823ab35e.pdf"
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 text-xs font-semibold gap-2 cursor-pointer">
                <Download className="h-4 w-4 text-primary" />
                เปิดไฟล์ PDF ต้นฉบับ (15 หน้า)
              </Button>
            </a>
            <Button
              size="sm"
              onClick={() => openWorkWindow(numericId)}
              className="rounded-xl h-10 px-4 text-xs font-semibold gap-2 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              เปิดหน้าต่างปฏิบัติงาน WORK {numericId}
            </Button>
          </div>
        </div>

        {/* WORK 1 – 9 Plan Switcher Tabs */}
        <div
          role="tablist"
          aria-label="แผนงาน WORK 1 ถึง 9"
          className="crd-waterdrop-track crd-waterdrop-track-fill xl:w-fit"
        >
          {WORK_CONFIGS.map(w => {
            const isCurrent = w.id === numericId;
            const Icon = w.icon;
            return (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => navigate(`/work/${w.id}/plan`)}
                className="crd-waterdrop-pill tabular-nums"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>WORK {w.id}</span>
                <span className="opacity-75 hidden sm:inline">· {w.shortTitle?.replace(`WORK ${w.id} `, '')}</span>
              </button>
            );
          })}
        </div>

        {/* Active WORK Specification Summary Card */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-5">
            <div className="flex items-start gap-4">
              {workConfig.image && (
                <img
                  src={workConfig.image}
                  alt={workConfig.name}
                  className="w-20 h-20 rounded-2xl object-cover border border-border shrink-0"
                />
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap text-xs font-mono text-primary font-semibold">
                  <span>WORK {numericId} SPECIFICATION</span>
                  <span>·</span>
                  <span>STATUS: {blueprint.status}</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground mt-1">
                  {blueprint.title}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {blueprint.coreRule}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
              <span className="font-bold text-foreground block mb-1">1. ลำดับกระบวนการ (Process)</span>
              <p className="text-muted-foreground leading-relaxed">{blueprint.process}</p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
              <span className="font-bold text-foreground block mb-1">2. ข้อมูลนำเข้า (Input)</span>
              <p className="text-muted-foreground leading-relaxed">{blueprint.input}</p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
              <span className="font-bold text-foreground block mb-1">3. ผลลัพธ์ (Output)</span>
              <p className="text-muted-foreground leading-relaxed">{blueprint.output}</p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60">
              <span className="font-bold text-foreground block mb-1">4. ประตูอนุมัติ & หลักฐาน (Approval Gate)</span>
              <p className="text-muted-foreground leading-relaxed">{blueprint.approvalGate}</p>
            </div>
          </div>
        </div>

        {numericId === 6 && (
          <React.Suspense
            fallback={
              <div className="bento-card p-6 text-sm text-muted-foreground">
                กำลังโหลด WORK 6 Document Checklist Studio (Local-Only Zero-PII)...
              </div>
            }
          >
            <Work6ChecklistStudio />
          </React.Suspense>
        )}

        {numericId === 9 && (
          <React.Suspense
            fallback={
              <div className="bento-card p-6 text-sm text-muted-foreground">
                กำลังโหลด WORK 9 พิมพ์จดหมายเฉพาะราย (Standalone PM-Only · Zero-PII)...
              </div>
            }
          >
            <Work9IndividualLetterStudio embedded />
          </React.Suspense>
        )}

        {/* Detailed Function-by-Function Implementation Matrix */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6 border-b border-border bg-muted/30">
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              ตารางแจกแจงรายฟังก์ชัน (Function-by-Function Implementation Map — WORK {numericId})
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              ระบุ Trigger, Source, Validation, Decision Rule, Action, Output, Persistence, Handoff และหลักฐานตรวจสอบครบทุกฟังก์ชัน
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/60 text-muted-foreground uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="px-3.5 py-3">Function</th>
                  <th className="px-3.5 py-3">Trigger</th>
                  <th className="px-3.5 py-3">Confirmed Source</th>
                  <th className="px-3.5 py-3">Validation</th>
                  <th className="px-3.5 py-3">Decision Rule</th>
                  <th className="px-3.5 py-3">Output & Persistence</th>
                  <th className="px-3.5 py-3">Handoff & Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {blueprint.functions.map((f, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 align-top">
                    <td className="px-3.5 py-3 font-bold text-primary whitespace-nowrap">{f.fn}</td>
                    <td className="px-3.5 py-3">{f.trigger}</td>
                    <td className="px-3.5 py-3">{f.source}</td>
                    <td className="px-3.5 py-3">{f.validation}</td>
                    <td className="px-3.5 py-3 font-medium text-foreground">{f.decision}</td>
                    <td className="px-3.5 py-3">
                      <div><strong>Output:</strong> {f.output}</div>
                      <div className="text-muted-foreground mt-0.5"><strong>Persist:</strong> {f.persistence}</div>
                    </td>
                    <td className="px-3.5 py-3">
                      <div><strong>Handoff:</strong> {f.handoff}</div>
                      <div className="text-muted-foreground mt-0.5"><strong>Evidence:</strong> {f.evidence}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 12 & 13: Shared Cross-WORK Functions & 6 Stop Gates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-foreground">
              ฟังก์ชันกลางที่ใช้ร่วมกันทุกขั้นตอน (Shared Cross-WORK Functions)
            </h3>
            <div className="space-y-3">
              {SHARED_CROSS_WORK_CHECKS.map(cw => (
                <div key={cw.id} className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-foreground">
                    <span>{cw.id} · {cw.functionName}</span>
                    <span className="font-mono text-emerald-600">{cw.status}</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{cw.rule}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-foreground">
              ลำดับการพัฒนาและจุดตรวจสอบ (Implementation Sequencing & 6 Stop Gates)
            </h3>
            <div className="space-y-3">
              {IMPLEMENTATION_SEQUENCING_GATES.map(g => (
                <div key={g.gate} className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-foreground">
                    <span>{g.gate}: {g.title}</span>
                    <span className="font-mono text-emerald-600">{g.status}</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{g.criteria}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 15: Inconsistency Register (I-01 to I-10) */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6 border-b border-border bg-muted/30">
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              ทะเบียนคุมข้อควรระวังและความไม่สอดคล้อง (Inconsistency Register I-01 ถึง I-10)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/60 text-muted-foreground uppercase border-b border-border">
                <tr>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ขอบเขตงาน</th>
                  <th className="px-4 py-3">ประเด็นความเสี่ยงที่พบ</th>
                  <th className="px-4 py-3">แนวทางควบคุมตาม Blueprint</th>
                  <th className="px-4 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {INCONSISTENCY_REGISTER.map(row => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-bold text-primary">{row.id}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{row.area}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.issue}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{row.resolution}</td>
                    <td className="px-4 py-3 font-mono text-emerald-600 whitespace-nowrap">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 16: 16-Item Review & Sign-Off Checklist */}
        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6 border-b border-border bg-muted/30">
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              ตารางตรวจรับรองขั้นสุดท้าย 16 ข้อ (Review & Sign-Off Checklist — PASS / FAIL / UNCONFIRMED)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/60 text-muted-foreground uppercase border-b border-border">
                <tr>
                  <th className="px-4 py-3">ข้อที่</th>
                  <th className="px-4 py-3">รายการตรวจสอบตามเอกสาร Blueprint</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3">หลักฐานการตรวจสอบ (Evidence)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {REVIEW_SIGNOFF_CHECKLIST.map(chk => (
                  <tr key={chk.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-bold">#{chk.id}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{chk.item}</td>
                    <td className="px-4 py-3 font-mono font-bold">
                      <span className={chk.status === 'PASS' ? 'text-emerald-600' : 'text-amber-600'}>
                        {chk.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{chk.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
