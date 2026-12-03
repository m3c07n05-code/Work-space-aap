import React, { useState } from 'react';
import { Github, Download, Copy, Check, Terminal, FileCode, Sparkles, Folder, Cloud } from 'lucide-react';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import { LiquidButton } from './ui/liquid-glass-button';
import { ModalShell } from './ui/modal-shell';

interface ExportCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenGasModal: () => void;
}

export const ExportCodeModal: React.FC<ExportCodeModalProps> = ({
  isOpen,
  onClose,
  onOpenGasModal,
}) => {
  const [activeTab, setActiveTab] = useState<'quick' | 'github' | 'local'>('quick');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="วิธีนำโค้ดและโปรเจกต์ออกไปใช้งาน (Export & Run)"
      panelClassName="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
      titleArea={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold font-display text-foreground">
              วิธีนำโค้ดและโปรเจกต์ออกไปใช้งาน (Export &amp; Run)
            </h3>
            <p className="text-xs text-muted-foreground">
              เลือกวิธีที่สะดวกที่สุดในการนำโค้ด m3c07n05-code/Work-space-aap ไปเปิดบนคอมพิวเตอร์ของคุณ
            </p>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-muted-foreground text-[11px]">
            Repository หลัก: <strong>m3c07n05-code/Work-space-aap</strong> (branch <code>main</code>) · Mirror Refs: njnatee99-ops/Work-space-aap, m3c07n05-code/CRD-WEB
          </span>
          <LiquidButton
            size="default"
            onClick={onClose}
            className="text-xs font-bold cursor-pointer"
          >
            <span>เข้าใจแล้ว ปิดหน้าต่าง</span>
          </LiquidButton>
        </>
      }
    >
      {/* Tab Selector */}
      <div className="px-4 sm:px-6 pt-4 pb-2 border-b border-border flex items-center gap-2 overflow-x-auto max-w-full min-w-0 text-xs font-semibold shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('quick')}
          className={`h-8 px-4 rounded-full transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'quick'
              ? 'bento-pill-primary'
              : 'bento-pill-btn text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>1. ส่งออกทาง GitHub (แนะนำ)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('local')}
          className={`h-8 px-4 rounded-full transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'local'
              ? 'bento-pill-primary'
              : 'bento-pill-btn text-muted-foreground hover:text-foreground'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>2. คำสั่งรันบนคอมพิวเตอร์</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('github')}
          className={`h-8 px-4 rounded-full transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'github'
              ? 'bento-pill-primary'
              : 'bento-pill-btn text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>3. คัดลอกแยกไฟล์ / Code.gs</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs leading-relaxed min-w-0">
        {activeTab === 'quick' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-muted/50 border border-border flex items-start gap-3.5">
              <Github className="w-6 h-6 text-foreground shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-foreground">
                  วิธีที่ 1: โคลนหรือส่งออกผ่าน GitHub (m3c07n05-code/Work-space-aap)
                </h4>
                <p className="text-muted-foreground">
                  ซอร์สโค้ดหลักรวมศูนย์ไว้ที่ Repository <code className="font-mono font-bold text-foreground">m3c07n05-code/Work-space-aap</code> (Mirror/Reference: <code>njnatee99-ops/Work-space-aap</code>, <code>m3c07n05-code/CRD-WEB</code>)
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-foreground font-medium">
                  <li>เปิด GitHub Repository <strong>m3c07n05-code/Work-space-aap</strong> (branch <code>main</code>)</li>
                  <li>สามารถกด <strong>Code → Download ZIP</strong> หรือรัน <code>git clone</code> ลงเครื่องได้ทันที</li>
                  <li>รองรับทั้ง Front-End, Back-End และ Security &amp; Others ครบจบใน Gateway เดียว</li>
                </ol>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Folder className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>วิธีที่ 2: สำรองแยก 16 โฟลเดอร์ขึ้น Google Drive โดยตรง</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_DRIVE_BACKUP, {
                      source: 'export-code-modal',
                      modalOptions: { mode: 'full' },
                    });
                  }}
                  className="bento-pill-primary h-8 px-3.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>สำรอง 16 โฟลเดอร์ขึ้น Drive ทันที</span>
                </button>
              </div>
              <p className="text-muted-foreground">
                คุณสามารถกดปุ่ม <strong>สำรอง 16 โฟลเดอร์ขึ้น Drive ทันที</strong> เพื่อส่งออกไฟล์โปรเจกต์และข้อมูลจำลองแยกตามหมวดหมู่ขึ้น Google Drive โดยไม่บีบอัด ZIP
              </p>
            </div>
          </div>
        )}

        {activeTab === 'local' && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>ขั้นตอนการรันโปรเจกต์บนเครื่องของคุณ (Localhost)</span>
            </h4>

            <div className="space-y-2">
              <span className="text-muted-foreground font-medium">1. ติดตั้ง Dependencies:</span>
              <div className="relative">
                <pre className="w-full max-w-full p-3.5 rounded-xl bg-slate-950 text-indigo-200 font-mono text-xs overflow-x-auto">
                  npm install
                </pre>
                <button
                  type="button"
                  onClick={() => copyToClipboard('npm install', 'npm-install')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1 border border-slate-700"
                >
                  {copiedCmd === 'npm-install' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCmd === 'npm-install' ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-muted-foreground font-medium">2. เริ่มรันโปรเจกต์ (พอร์ต 3000):</span>
              <div className="relative">
                <pre className="w-full max-w-full p-3.5 rounded-xl bg-slate-950 text-indigo-200 font-mono text-xs overflow-x-auto">
                  npm run dev
                </pre>
                <button
                  type="button"
                  onClick={() => copyToClipboard('npm run dev', 'npm-run-dev')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1 border border-slate-700"
                >
                  {copiedCmd === 'npm-run-dev' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCmd === 'npm-run-dev' ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-muted-foreground font-medium">3. สั่ง Build สำหรับใช้งานจริง (Production):</span>
              <div className="relative">
                <pre className="w-full max-w-full p-3.5 rounded-xl bg-slate-950 text-indigo-200 font-mono text-xs overflow-x-auto">
                  npm run build
                </pre>
                <button
                  type="button"
                  onClick={() => copyToClipboard('npm run build', 'npm-build')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1 border border-slate-700"
                >
                  {copiedCmd === 'npm-build' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCmd === 'npm-build' ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'github' && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>ตำแหน่งไฟล์สำคัญที่คุณสามารถคัดลอกไปใช้ได้</span>
            </h4>

            <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-bold text-foreground">
                  1. ศูนย์ปฏิบัติการ 3 กระดานหลัก (3-Board Workspace)
                </div>
                <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-lg border border-indigo-500/20">
                  /src/components/gateway/CrdCategoryWorkspace.tsx
                </span>
              </div>
              <p className="text-muted-foreground">
                รวมศูนย์ปฏิบัติการทั้ง 3 กระดาน (Front-End · Operations &amp; Work, Back-End · Engine &amp; Scripts, Security &amp; Gateway) พร้อมโมดอลและแผงควบคุมครบทุกส่วน
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-bold text-foreground">
                  2. โค้ดหลังบ้าน Google Apps Script (Code.gs)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGasModal();
                  }}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  เปิดดูและคัดลอก 1-Click →
                </button>
              </div>
              <p className="text-muted-foreground">
                โค้ด Google Apps Script Web App สำหรับรับคำสั่ง, ตรวจ CRD_GATEWAY_TOKEN แบบ Fail-Closed และเขียนไฟล์ Manifest ลงโฟลเดอร์ Google Drive (AI_Project_Workspace)
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
