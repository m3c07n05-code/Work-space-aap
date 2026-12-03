import React, { useState } from 'react';
import { Code2, Copy, Check, FolderGit2, ShieldCheck } from 'lucide-react';
import { LiquidButton } from './ui/liquid-glass-button';
import { ModalShell } from './ui/modal-shell';
import { GAS_BACKEND_CODE } from './GasCodeSection';

interface GasCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GasCodeModal: React.FC<GasCodeModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(GAS_BACKEND_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="โค้ดหลังบ้าน Google Apps Script (Code.gs)"
      overlayClassName="p-4"
      panelClassName="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] overflow-y-auto p-5 sm:p-7 space-y-5 block"
      headerClassName="px-0 pt-0 pb-4 bg-transparent border-border"
      titleArea={
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-bold font-display text-foreground">
              โค้ดหลังบ้าน Google Apps Script (Code.gs)
            </h3>
            <p className="text-xs text-muted-foreground">
              ซิงก์ตรงกับ AI_Project_Workspace · บังคับตรวจ CRD_GATEWAY_TOKEN แบบ Fail-Closed
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-2xl bg-muted/50 border border-border flex items-center gap-2.5 text-foreground">
          <FolderGit2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>
            โฟลเดอร์ Drive: <code className="font-bold text-indigo-600 dark:text-indigo-400">AI_Project_Workspace</code>
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-muted/50 border border-border flex items-center gap-2.5 text-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            ไฟล์ Manifest: <code className="font-bold text-indigo-600 dark:text-indigo-400">00_Project_Manifest.json</code>
          </span>
        </div>
      </div>

      <pre className="w-full max-w-full p-5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 overflow-x-auto max-h-[380px] leading-relaxed">
        {GAS_BACKEND_CODE}
      </pre>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
        <span className="text-xs text-muted-foreground">
          ตั้งค่า Script Property <code className="font-mono font-bold text-foreground">CRD_GATEWAY_TOKEN</code> บน GAS แล้ว Deploy เป็น Web App
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
          <LiquidButton
            variant="glowing"
            glow={true}
            size="default"
            onClick={handleCopy}
            className="text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'คัดลอกโค้ดเรียบร้อย!' : 'คัดลอก Code.gs (1-Click)'}</span>
          </LiquidButton>
        </div>
      </div>
    </ModalShell>
  );
};
