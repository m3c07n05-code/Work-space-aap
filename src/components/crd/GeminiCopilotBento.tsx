import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Zap,
  Brain,
  MessageSquare,
  Send,
  Trash2,
  X,
  Database,
  Loader2,
  Wand2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import { WORK_CONFIGS, WORK_BLUEPRINTS, useWorkStore } from '@/lib/crd-work-store';
import { subscribeWorkspaceAuth, googleSignIn } from '@/lib/google-drive';
import {
  ensureUserProfile,
  subscribeAiMessages,
  saveAiMessage,
  deleteAiMessage,
  type FirestoreAiMessage,
} from '@/lib/firestore-service';
import { useAiCopilotTrigger, type AiCopilotTriggerPayload } from '@/lib/workspace-ui-store';
import { LiquidToggle, NimbusToggleIcons } from '@/components/ui/liquid-glass-toggle';
import { useThemeTone } from '@/lib/use-theme-tone';

type AiMode = 'auto' | 'fast' | 'smart' | 'deep';

interface LocalMessage {
  id: string;
  role: 'user' | 'assistant';
  mode: AiMode;
  model: string;
  workId: number;
  content: string;
  latencyMs?: number;
}

const MODE_OPTIONS: Array<{
  id: AiMode;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'auto', label: 'Auto Smart', sublabel: 'เลือกโมเดลอัตโนมัติ', icon: Wand2 },
  { id: 'fast', label: 'Fast', sublabel: 'Flash-Lite ความหน่วงต่ำ', icon: Zap },
  { id: 'smart', label: 'Chat', sublabel: 'Gemini 4 ตามบริบท', icon: MessageSquare },
  { id: 'deep', label: 'Deep Think', sublabel: 'วิเคราะห์เชิงลึก HIGH', icon: Brain },
];

const QUICK_PROMPTS = [
  {
    label: 'ตรวจกฎ WORK 1 (13 คอลัมน์)',
    mode: 'deep' as AiMode,
    prompt: 'สรุปกฎการแยกตารางที่ 1 (พม. ล้วน) กับตารางที่ 2 (พม. + สัญญาอื่น 1 แถว = 1 สัญญา ครบ 13 คอลัมน์) และหลัก "มีมติพ้น ≠ พ้นจริง" ของ WORK 1 ให้สั้นกระชับสำหรับตรวจสอบก่อนส่งต่อ WORK 2',
  },
  {
    label: 'ตรวจเงื่อนไข WORK 4 เลข ก.2',
    mode: 'fast' as AiMode,
    prompt: 'สรุปกฎสำคัญของ WORK 4 เรื่องการเรียงเลข ก.2 และข้อห้ามเรื่องการแก้ไขวันที่ต้นทางใน 4 ข้อสั้นๆ',
  },
  {
    label: 'ร่างหนังสือแจ้งมติ (จำลอง)',
    mode: 'smart' as AiMode,
    prompt: 'ช่วยร่างโครงร่างหนังสือแจ้งมติพ้นสมาชิกภาพโดยใช้รหัสจำลอง 00001 (ห้ามใส่ข้อมูลส่วนบุคคลจริง) ให้สุภาพและถูกต้องตามมาตรฐานสารบรรณ',
  },
  {
    label: 'แผนการทำงาน WORK 1–9',
    mode: 'auto' as AiMode,
    prompt: 'ช่วยสรุปภาพรวมความเชื่อมโยงของกระบวนการ WORK 1 ถึง WORK 9 และจุดที่ต้องระวังเป็นพิเศษในแต่ละขั้น',
  },
];

interface GeminiCopilotBentoProps {
  selectedWorkId?: number;
  isDrawer?: boolean;
}

export default function GeminiCopilotBento({
  selectedWorkId = 1,
  isDrawer = false,
}: GeminiCopilotBentoProps) {
  const { workConfigs = WORK_CONFIGS } = useWorkStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<AiMode>('auto');
  const [attachContext, setAttachContext] = useState(true);
  const [input, setInput] = useState('');
  const { tone } = useThemeTone();
  const [isSending, setIsSending] = useState(false);
  const [authUser, setAuthUser] = useState<any>(null);
  const [firestoreMessages, setFirestoreMessages] = useState<FirestoreAiMessage[]>([]);
  const [localMessages, setLocalMessages] = useState<LocalMessage[]>([
    {
      id: 'welcome-crd-ai',
      role: 'assistant',
      mode: 'smart',
      model: 'gemini-4-hydrogen',
      workId: selectedWorkId,
      content:
        'สวัสดีครับ ผมคือ Gemini AI Copilot ประจำศูนย์ CRD WEB พร้อมช่วยตรวจสอบกฎ WORK 1–9, ร่างหนังสือสารบรรณจำลอง, วิเคราะห์เชิงลึก (Deep Reasoning), และสรุปข้อมูลจาก Google Workspace เลือกโหมดหรือพิมพ์คำถามด้านล่างได้เลยครับ',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeWork =
    workConfigs.find((w: any) => w.id === selectedWorkId) || workConfigs[0];
  const activeBlueprint = (WORK_BLUEPRINTS as Record<number, any>)[selectedWorkId];

  useEffect(() => {
    const unsub = subscribeWorkspaceAuth(({ user }: { user: any }) => {
      setAuthUser(user);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authUser?.uid) {
      setFirestoreMessages([]);
      return;
    }
    let unsub: (() => void) | undefined;
    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark');

    ensureUserProfile(authUser, isDark ? 'dark' : 'light')
      .then(() => {
        unsub = subscribeAiMessages(
          authUser.uid,
          (msgs) => setFirestoreMessages(msgs),
          () => {
            // Keep UI working smoothly with local fallback if rules reject unverified accounts
          }
        );
      })
      .catch(() => {
        // Non-blocking fallback
      });

    return () => {
      if (unsub) unsub();
    };
  }, [authUser]);

  const displayedMessages: LocalMessage[] =
    authUser?.uid && firestoreMessages.length > 0
      ? firestoreMessages.map((m) => ({
          id: m.id,
          role: m.role,
          mode: m.mode,
          model: m.model,
          workId: m.workId,
          content: m.content,
        }))
      : localMessages;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [displayedMessages.length, isSending, drawerOpen]);

  const sendPrompt = useCallback(
    async (promptText: string, overrideMode?: AiMode) => {
      const cleanPrompt = promptText.trim();
      if (!cleanPrompt || isSending) return;

      const activeMode = overrideMode || mode;
      setInput('');
      setIsSending(true);

      const userLocal: LocalMessage = {
        id: `local-u-${Date.now()}`,
        role: 'user',
        mode: activeMode,
        model: 'user',
        workId: selectedWorkId,
        content: cleanPrompt,
      };

      setLocalMessages((prev) => [...prev, userLocal]);

      if (authUser?.uid) {
        try {
          await saveAiMessage(authUser.uid, {
            role: 'user',
            mode: activeMode,
            model: 'user',
            workId: selectedWorkId,
            content: cleanPrompt,
          });
        } catch {
          // Continue even if cloud save fails
        }
      }

      try {
        const historyPayload = displayedMessages.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: cleanPrompt,
            mode: activeMode,
            history: historyPayload,
            workContext: attachContext
              ? {
                  workId: activeWork?.id,
                  workName: activeWork?.name,
                  status: activeWork?.status,
                  rule: activeBlueprint?.coreRule || '',
                  summary: activeWork?.desc || '',
                }
              : null,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `HTTP ${res.status}`);
        }

        const assistantLocal: LocalMessage = {
          id: `local-a-${Date.now()}`,
          role: 'assistant',
          mode: (data.resolvedMode as AiMode) || activeMode,
          model: data.model || 'gemini-4-hydrogen',
          workId: selectedWorkId,
          content: data.reply,
          latencyMs: data.latencyMs,
        };

        setLocalMessages((prev) => [...prev, assistantLocal]);

        if (authUser?.uid) {
          try {
            await saveAiMessage(authUser.uid, {
              role: 'assistant',
              mode: (data.resolvedMode as AiMode) || activeMode,
              model: data.model || 'gemini-4-hydrogen',
              workId: selectedWorkId,
              content: data.reply,
            });
          } catch {
            // Non-blocking
          }
        }
      } catch (err: any) {
        toast.error(`Gemini AI ไม่สามารถตอบได้: ${err?.message || 'Unknown error'}`);
        setLocalMessages((prev) => [
          ...prev,
          {
            id: `local-err-${Date.now()}`,
            role: 'assistant',
            mode: activeMode,
            model: 'system',
            workId: selectedWorkId,
            content: `ขออภัย เกิดข้อผิดพลาดในการเชื่อมต่อ Gemini AI: ${err?.message || 'โปรดลองใหม่อีกครั้ง'}`,
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      mode,
      selectedWorkId,
      authUser,
      displayedMessages,
      attachContext,
      activeWork,
      activeBlueprint,
    ]
  );

  const handleTrigger = useCallback(
    (payload: AiCopilotTriggerPayload) => {
      if (isDrawer) {
        if (typeof payload.open === 'boolean') {
          setDrawerOpen(payload.open);
        }
        if (payload.mode) {
          setMode(payload.mode);
        }
        if (payload.prompt) {
          setDrawerOpen(true);
          sendPrompt(payload.prompt, payload.mode);
        }
      }
    },
    [isDrawer, sendPrompt]
  );

  useAiCopilotTrigger(handleTrigger);

  const handleClearHistory = async () => {
    setLocalMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        mode: 'smart',
        model: 'gemini-4-hydrogen',
        workId: selectedWorkId,
        content: 'ล้างประวัติสนทนาเรียบร้อยแล้ว พร้อมเริ่มคำถามใหม่ครับ',
      },
    ]);
    if (authUser?.uid && firestoreMessages.length > 0) {
      try {
        await Promise.all(
          firestoreMessages.map((m) => deleteAiMessage(authUser.uid, m.id))
        );
        toast.success('ล้างประวัติแชท AI บน Cloud Firestore แล้ว');
      } catch {
        toast.info('ล้างหน้าจอแชทเรียบร้อยแล้ว');
      }
    } else {
      toast.info('ล้างหน้าจอแชทเรียบร้อยแล้ว');
    }
  };

  const handleQuickSignIn = async () => {
    try {
      await googleSignIn();
      toast.success('ลงชื่อเข้าใช้ Google สำเร็จ — เปิดใช้งานการบันทึกประวัติแชทบน Cloud Firestore แล้ว');
    } catch (err: any) {
      toast.error(err?.message || 'ลงชื่อเข้าใช้ไม่สำเร็จ');
    }
  };

  const panelBody = (
    <div
      className={`bento-card flex flex-col overflow-hidden ${
        isDrawer
          ? expanded
            ? 'h-[82vh] w-full max-w-3xl'
            : 'h-[72vh] w-full max-w-xl'
          : 'p-5 sm:p-6'
      }`}
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          isDrawer ? 'px-5 py-4 border-b border-border/70 bg-muted/30' : 'pb-4 border-b border-border/60'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
                Gemini AI Copilot
              </h3>
              <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                Fast · Context Chat · Deep Reasoning
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {authUser
                ? `ซิงค์ Cloud Firestore · ${authUser.email}`
                : 'พร้อมใช้งานทันที · ลงชื่อเข้าใช้ Google เพื่อบันทึกประวัติถาวร'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!authUser && (
            <button
              type="button"
              onClick={handleQuickSignIn}
              className="bento-pill-btn px-3 py-1.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
              title="ลงชื่อเข้าใช้เพื่อบันทึกประวัติแชท AI ลง Cloud Firestore"
            >
              <Database className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>ซิงค์ Firestore</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClearHistory}
            className="bento-pill-btn h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 cursor-pointer"
            title="ล้างประวัติแชท"
            aria-label="ล้างประวัติแชท"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {isDrawer && (
            <>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="bento-pill-btn h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                title={expanded ? 'ย่อขนาด' : 'ขยายเต็มจอ'}
                aria-label="สลับขนาดหน้าต่าง"
              >
                {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="bento-pill-btn h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                title="ปิดหน้าต่าง"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode Switcher Bar */}
      <div className={`${isDrawer ? 'px-5 pt-3' : 'pt-4'} space-y-2.5`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-2 rounded-2xl text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/25'
                    : 'bg-muted/50 hover:bg-muted text-foreground border-border/70'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </div>
                <div
                  className={`text-[10px] mt-0.5 truncate ${
                    active ? 'text-indigo-100' : 'text-muted-foreground'
                  }`}
                >
                  {opt.sublabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* Context & Quick Prompt Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2.5 text-muted-foreground select-none">
            <LiquidToggle
              size={26}
              tone={tone}
              checked={attachContext}
              onCheckedChange={setAttachContext}
              icons={{ off: NimbusToggleIcons.close, on: NimbusToggleIcons.check }}
              label={`แนบบริบท WORK ${selectedWorkId} อัตโนมัติ`}
            />
            <span>
              แนบบริบท <strong className="text-foreground">WORK {selectedWorkId}</strong> อัตโนมัติ
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.slice(0, isDrawer ? 2 : 4).map((qp) => (
              <button
                key={qp.label}
                type="button"
                disabled={isSending}
                onClick={() => sendPrompt(qp.prompt, qp.mode)}
                className="bento-pill-btn px-3 py-1 text-[11px] font-semibold text-foreground cursor-pointer disabled:opacity-50"
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Conversation Feed */}
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto space-y-3 my-4 pr-1 ${
          isDrawer ? 'px-5 min-h-0' : 'max-h-[340px] min-h-[220px]'
        }`}
      >
        {displayedMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-muted/65 dark:bg-slate-800/75 text-foreground border border-border/60'
                }`}
              >
                <div>{msg.content}</div>
                {!isUser && (
                  <div className="mt-2 pt-1.5 border-t border-border/50 flex flex-wrap items-center gap-2 text-[10px] font-mono text-muted-foreground">
                    <span>{msg.model}</span>
                    <span>·</span>
                    <span className="uppercase">{msg.mode}</span>
                    {msg.latencyMs ? (
                      <>
                        <span>·</span>
                        <span>{msg.latencyMs}ms</span>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 bg-muted/65 border border-border/60 text-xs text-muted-foreground inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              <span>
                {mode === 'deep'
                  ? 'กำลังวิเคราะห์เชิงลึก (High Thinking)...'
                  : mode === 'fast'
                  ? 'กำลังตอบด่วนด้วย Gemini 3.1 Flash-Lite...'
                  : 'กำลังประมวลผลคำตอบ...'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className={`flex items-center gap-2 ${
          isDrawer ? 'px-5 pb-5 pt-2 border-t border-border/60' : 'pt-2 border-t border-border/60'
        }`}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ถาม Gemini เกี่ยวกับ WORK 1–9, กฎตาราง 13 คอลัมน์, ร่างเอกสาร หรือสรุปงาน..."
          className="flex-1 h-11 rounded-full bg-muted/60 border border-border/80 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="bento-pill-primary h-11 px-5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">ส่ง</span>
        </button>
      </form>
    </div>
  );

  if (isDrawer) {
    if (!drawerOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-slate-950/45 backdrop-blur-sm">
        {panelBody}
      </div>
    );
  }

  return <div id="crd-ai-copilot-section">{panelBody}</div>;
}
