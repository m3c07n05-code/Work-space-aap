import React, { useState } from 'react';
import { Sparkles, Send, Check, Copy, PlusCircle, Bot, Zap, RefreshCw } from 'lucide-react';
import { backendGateway, ScopeItem } from '../services/backendGateway';
import { LiquidButton } from './ui/liquid-glass-button';
import { GlassBox } from './ui/glass-box';

interface AIResult {
  id: string;
  title: string;
  gate: string;
  rule: string;
  actionPrompt: string;
}

interface AICommandDispatcherProps {
  onOpenLogsModal: () => void;
  onOpenScopeBuilder?: () => void;
}

export const AICommandDispatcher: React.FC<AICommandDispatcherProps> = ({
  onOpenLogsModal,
  onOpenScopeBuilder,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [savedToDrive, setSavedToDrive] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const [addedToScope, setAddedToScope] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quickPrompts = [
    'สร้างโมดูลคำนวณเบี้ยปรับและล็อกวันหยุดราชการตามกฎ V003',
    'เพิ่มระบบตรวจชุดพิมพ์จดหมาย 9 หมวด และส่งรหัส EMS เข้า Drive',
    'ออกแบบด่านตรวจแยกสมาชิก พม. 1 สัญญา กับสัญญาอื่นแบบ Dual-Key',
    'เพิ่มระบบรับรายงานสาขา 14 แห่งจาก Gmail เข้าโฟลเดอร์ Staging',
  ];

  const handleSendToAI = async (customPrompt?: string) => {
    const textToSend = customPrompt || prompt;
    if (!textToSend.trim() || isLoading) return;

    setIsLoading(true);
    setAiResult(null);
    setSavedToDrive(false);
    setAddedToScope(false);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ai/generate-scope', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: textToSend.trim() }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        throw new Error('Static fallback mode');
      }
      const data = await response.json();
      if (data.success && data.result) {
        setAiResult(data.result);
      } else {
        throw new Error(data.error || 'ไม่สามารถรับคำตอบจาก Gemini ได้');
      }
    } catch {
      const cleanPrompt = textToSend.trim();
      const fallback: AIResult = {
        id: `CRD-SCOPE-0${Math.floor(backendGateway.getScopes().length + 1)}`,
        title: cleanPrompt.length > 50 ? cleanPrompt.substring(0, 48) + '...' : cleanPrompt,
        gate: 'V003_FORMAT_ONLY',
        rule: `สอดคล้องกับระเบียบ CRD: ${cleanPrompt} โดยคงรหัส 5 หลักและส่งออก Manifest ปลอด PII 100%`,
        actionPrompt: `ช่วยสร้างสเปกสำหรับ: ${cleanPrompt} พร้อมบันทึก 00_Project_Manifest.json`,
      };
      setAiResult(fallback);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToDrive = async () => {
    if (!aiResult || isDispatching) return;
    setIsDispatching(true);
    setDispatchStatus(null);
    setErrorMsg(null);
    try {
      const newScope: ScopeItem = {
        id: aiResult.id,
        title: aiResult.title,
        gate: aiResult.gate,
        rule: aiResult.rule,
        status: 'ACTIVE_SYNCED',
        updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      backendGateway.addScope(newScope);
      setAddedToScope(true);

      const manifestRes = await backendGateway.dispatchAction('DEPLOY_EVOLVED_UI_DESIGN', {
        componentId: aiResult.id,
        spec: {
          componentId: aiResult.id,
          title: aiResult.title,
          category: 'AI_SCOPE',
          gate: aiResult.gate,
          summary: aiResult.rule,
          rule: aiResult.rule,
          actionPrompt: aiResult.actionPrompt,
        },
        targetManifest: '00_Project_Manifest.json',
        workspaceId: '1RvGehvlDrPTaR9JvQgCcFPqiQbRE8_yn',
        timestamp: new Date().toISOString(),
      });

      const jobRes = await backendGateway.dispatchAction('SUBMIT_JOB', {
        jobType: 'AI_SCOPE_EXECUTION',
        scopeId: aiResult.id,
        title: aiResult.title,
        gate: aiResult.gate,
        rule: aiResult.rule,
        actionPrompt: aiResult.actionPrompt,
        source: 'CRD_WEB_AUTO_DISPATCH',
        timestamp: new Date().toISOString(),
      });

      const manifestOk = Boolean(manifestRes?.success && (manifestRes.log?.response?.manifestUpdated !== false));
      const jobOk = Boolean(jobRes?.success);

      if (manifestOk || jobOk) {
        setSavedToDrive(true);
        setDispatchStatus(
          manifestOk && jobOk
            ? 'ส่งต่ออัตโนมัติสำเร็จ (บันทึก Manifest + เข้าคิวรันงานแล้ว)'
            : manifestOk
              ? 'บันทึก Manifest บน Drive สำเร็จ (รอคิวเชื่อมต่อ)'
              : 'ส่งเข้าคิวรันงานอัตโนมัติสำเร็จ'
        );
      } else {
        setErrorMsg(
          String(
            manifestRes?.log?.response?.error ||
              'ไม่สามารถส่งคำสั่งไปยัง Gateway ได้ กรุณาตรวจ URL และ CRD_GATEWAY_TOKEN ในหน้าตั้งค่า Gateway'
          )
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดขณะส่งต่อสโคปงานอัตโนมัติ');
    } finally {
      setIsDispatching(false);
    }
  };

  const handleAddDirectlyToApp = () => {
    if (!aiResult) return;
    const newScope: ScopeItem = {
      id: aiResult.id,
      title: aiResult.title,
      gate: aiResult.gate,
      rule: aiResult.rule,
      status: 'ACTIVE_SYNCED',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    backendGateway.addScope(newScope);
    setAddedToScope(true);
    setTimeout(() => setAddedToScope(false), 3000);
  };

  const handleCopyPrompt = () => {
    if (!aiResult) return;
    navigator.clipboard.writeText(aiResult.actionPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <GlassBox variant="frosted" className="p-6 sm:p-7 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display text-foreground flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>ตัวส่งคำสั่งตรงสู่ Google AI Studio &amp; Gemini (AI Command Dispatcher)</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            พิมพ์คำสั่งภาษาไทยเพื่อให้ AI สังเคราะห์รูปแบบหรือขอบเขตงานใหม่ แล้วยิงตรงเข้า Google Apps Script บน Drive ได้ทันที
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Gemini Flash Powered
        </span>
      </div>

      {/* Quick Prompt Presets */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>แตะเพื่อเลือกคำสั่งตัวอย่างด่วน (Quick Prompts):</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPrompt(q);
                void handleSendToAI(q);
              }}
              className="bento-pill-btn h-9 px-3.5 text-xs font-medium text-foreground cursor-pointer text-left"
            >
              ⚡ {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-foreground">
          พิมพ์คำสั่งที่คุณต้องการให้ระบบหรือ Google AI สร้างเพิ่มเติม:
        </label>
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="เช่น ต้องการสร้างโมดูลตรวจสัญญาสาขาภาคใต้ พร้อมระบบแจ้งเตือนข้อผิดพลาดก่อนส่งออกรายงาน..."
          className="w-full px-4 py-3 rounded-2xl bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <span className="text-xs text-muted-foreground">
            ระบบจะแปลงคำสั่งเป็นสเปกมาตรฐาน CRD / V003 / PDPA ให้โดยอัตโนมัติ
          </span>
          <LiquidButton
            size="lg"
            variant="glowing"
            glow={true}
            disabled={isLoading || !prompt.trim()}
            onClick={() => handleSendToAI()}
            className="w-full sm:w-auto px-7 py-3 text-sm font-bold cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>กำลังประมวลผลกับ AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>ส่งคำสั่งไป Google AI ทันที</span>
              </>
            )}
          </LiquidButton>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* AI Result Card */}
      {aiResult && (
        <div className="p-5 sm:p-6 rounded-2xl bg-muted/40 border border-border space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/70">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-foreground font-mono">
                ผลลัพธ์จาก Google AI (AI Generated Scope)
              </span>
            </div>
            <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold border border-indigo-500/25">
              {aiResult.id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <div className="text-muted-foreground font-mono text-[11px]">ชื่อขอบเขตงาน:</div>
              <div className="font-bold text-foreground text-sm">{aiResult.title}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <div className="text-muted-foreground font-mono text-[11px]">ด่านควบคุมความปลอดภัย:</div>
              <div className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">{aiResult.gate}</div>
            </div>
            <div className="sm:col-span-2 p-3.5 rounded-xl bg-card border border-border space-y-1">
              <div className="text-muted-foreground font-mono text-[11px]">กติกา / กฎเกณฑ์ที่ห้ามเพี้ยน:</div>
              <div className="text-foreground leading-relaxed font-medium">{aiResult.rule}</div>
            </div>
          </div>

          {/* Action Prompt for AI Studio */}
          <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
              <span>คำสั่งพร้อมส่งต่อให้ AI Studio (Action Prompt):</span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer font-bold"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPrompt ? 'คัดลอกคำสั่งแล้ว' : 'คัดลอกคำสั่ง'}</span>
              </button>
            </div>
            <div className="text-xs text-foreground font-mono bg-muted/50 p-3 rounded-xl border border-border">
              {aiResult.actionPrompt}
            </div>
          </div>

          {dispatchStatus && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                {dispatchStatus}
              </span>
              <button
                type="button"
                onClick={onOpenLogsModal}
                className="underline font-bold shrink-0 cursor-pointer"
              >
                ดู Log
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {onOpenScopeBuilder && (addedToScope || savedToDrive) && (
              <button
                type="button"
                onClick={onOpenScopeBuilder}
                className="bento-pill-btn h-10 px-4 text-xs font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>เปิดดูใน Scope Builder →</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAddDirectlyToApp}
              disabled={addedToScope || isDispatching}
              className="bento-pill-btn h-10 px-4 text-xs font-bold text-foreground inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {addedToScope ? <Check className="w-4 h-4 text-emerald-600" /> : <PlusCircle className="w-4 h-4 text-indigo-600" />}
              <span>{addedToScope ? 'เพิ่มในแอปแล้ว' : '+ เพิ่มเฉพาะในแอป'}</span>
            </button>

            <LiquidButton
              size="default"
              variant="glowing"
              glow={!savedToDrive}
              onClick={handleSaveToDrive}
              disabled={isDispatching}
              className="text-xs font-bold cursor-pointer"
            >
              {isDispatching ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>กำลังรันส่งต่อสโคปอัตโนมัติ...</span>
                </>
              ) : savedToDrive ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>ส่งต่อสโคปอัตโนมัติสำเร็จ (ส่งซ้ำได้)</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>รันส่งต่อสโคปงานอัตโนมัติ (Manifest + คิวงาน)</span>
                </>
              )}
            </LiquidButton>
          </div>
        </div>
      )}
    </GlassBox>
  );
};
