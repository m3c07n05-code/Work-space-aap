import { Link } from 'react-router-dom';
import { Cloud, Sparkles, BookOpen, Map } from 'lucide-react';
import { openDriveModal } from '@/lib/drive-store';
import { openAiCopilot } from '@/lib/workspace-ui-store';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-[#F4F7FB]/80 dark:bg-slate-950/60 pt-10 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-12">
      <div className="max-w-[min(94vw,2240px)] mx-auto px-4 sm:px-6 lg:px-10 min-w-0">
        <div className="bento-card p-5 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 min-w-0">
          <div className="space-y-2 max-w-2xl xl:max-w-3xl min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-display font-extrabold text-sm shrink-0">
                C
              </div>
              <span className="font-display font-bold text-base md:text-lg text-foreground">
                CRD WEB · Operational & AI Suite
              </span>
            </div>
            <p className="text-xs sm:text-sm md:text-[15px] text-muted-foreground leading-relaxed">
              ระบบศูนย์กลางปฏิบัติงาน WORK 1–9, ตาราง 13 คอลัมน์, WORK 4 Print Studio, สำรอง 16 โฟลเดอร์ขึ้น Google Drive โดยไม่บีบ ZIP, Google Apps Script Gateway, Gemini AI Copilot และ Google Workspace 11 แอป
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <Link
              to="/work/1/plan"
              className="bento-pill-btn h-9 md:h-10 px-4 text-xs md:text-sm font-semibold text-foreground inline-flex items-center gap-1.5"
            >
              <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4 text-indigo-600 dark:text-indigo-400" />
              <span>แผนงาน WORK 1–9</span>
            </Link>
            <Link
              to="/site-map"
              className="bento-pill-btn h-9 md:h-10 px-4 text-xs md:text-sm font-semibold text-foreground inline-flex items-center gap-1.5"
            >
              <Map className="h-3.5 w-3.5 md:h-4 md:w-4 text-slate-600 dark:text-slate-300" />
              <span>โครงสร้างระบบ</span>
            </Link>
            <button
              type="button"
              onClick={() => openDriveModal({ mode: 'full' })}
              className="bento-pill-btn h-9 md:h-10 px-4 text-xs md:text-sm font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="h-3.5 w-3.5 md:h-4 md:w-4 text-blue-600 dark:text-blue-400" />
              <span>สำรอง 16 โฟลเดอร์ Drive</span>
            </button>
            <button
              type="button"
              onClick={() => openAiCopilot({ open: true })}
              className="bento-pill-primary h-9 md:h-10 px-4 text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span>Gemini AI Copilot</span>
            </button>
          </div>
        </div>

        <div className="mt-5 px-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs md:text-sm text-muted-foreground">
          <span>© 2026 CRD WEB Operational Center · Zero Real PII Policy (Synthetic 00001–00003)</span>
          <span className="font-mono">Asia/Bangkok (GMT+7)</span>
        </div>
      </div>
    </footer>
  );
}
