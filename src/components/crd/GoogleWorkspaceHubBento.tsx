import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  FileSpreadsheet,
  FileText,
  Presentation,
  Calendar,
  Mail,
  Video,
  MessageSquareText,
  CheckSquare,
  ClipboardList,
  StickyNote,
  RefreshCw,
  ExternalLink,
  Plus,
  Sparkles,
  LogOut,
  ShieldAlert,
  CheckCircle2,
  Pin,
  Trash2,
  Loader2,
  CloudUpload,
} from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  subscribeWorkspaceAuth,
  googleSignIn,
  logout,
} from '@/lib/google-drive';
import { openDriveModal } from '@/lib/drive-store';
import { openAiCopilot } from '@/lib/workspace-ui-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import {
  listDriveFiles,
  listGoogleSheets,
  createGoogleSheet,
  listGoogleDocs,
  createGoogleDoc,
  listGoogleSlides,
  createGoogleSlideDeck,
  listCalendarEvents,
  createCalendarEvent,
  listGmailMessages,
  createGmailDraft,
  createGoogleMeetSpace,
  listGoogleChatSpaces,
  listGoogleChatMessages,
  listGoogleTasks,
  createGoogleTask,
  listGoogleForms,
  createGoogleForm,
  getGoogleFormResponses,
} from '@/lib/google-workspace-service';
import {
  ensureUserProfile,
  subscribeWorkNotes,
  createWorkNote,
  updateWorkNoteStatus,
  deleteWorkNote,
  type FirestoreWorkNote,
} from '@/lib/firestore-service';

type WorkspaceAppId =
  | 'drive'
  | 'sheets'
  | 'docs'
  | 'slides'
  | 'calendar'
  | 'gmail'
  | 'meet'
  | 'chat'
  | 'tasks'
  | 'forms'
  | 'keep';

interface PendingConfirmation {
  title: string;
  description: string;
  actionLabel: string;
  onConfirm: () => Promise<void>;
}

const WORKSPACE_APPS: Array<{
  id: WorkspaceAppId;
  name: string;
  shortDesc: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'drive', name: 'Google Drive', shortDesc: 'ไฟล์ & สำรอง 16 โฟลเดอร์', accent: 'text-blue-600 bg-blue-500/10', icon: HardDrive },
  { id: 'docs', name: 'Google Docs', shortDesc: 'ร่างหนังสือ & เอกสาร', accent: 'text-sky-600 bg-sky-500/10', icon: FileText },
  { id: 'slides', name: 'Google Slides', shortDesc: 'สร้างสไลด์สรุปผล', accent: 'text-amber-600 bg-amber-500/10', icon: Presentation },
  { id: 'calendar', name: 'Google Calendar', shortDesc: 'นัดหมาย & เดดไลน์', accent: 'text-indigo-600 bg-indigo-500/10', icon: Calendar },
  { id: 'gmail', name: 'Gmail', shortDesc: 'อ่าน & ร่างอีเมลแจ้ง', accent: 'text-rose-600 bg-rose-500/10', icon: Mail },
  { id: 'meet', name: 'Google Meet', shortDesc: 'สร้างห้องประชุมทันที', accent: 'text-teal-600 bg-teal-500/10', icon: Video },
  { id: 'chat', name: 'Google Chat', shortDesc: 'อ่าน & สรุปห้องแชท', accent: 'text-emerald-700 bg-emerald-500/10', icon: MessageSquareText },
  { id: 'tasks', name: 'Google Tasks', shortDesc: 'รายการติดตามงาน', accent: 'text-violet-600 bg-violet-500/10', icon: CheckSquare },
  { id: 'forms', name: 'Google Forms', shortDesc: 'แบบฟอร์ม & คำตอบ', accent: 'text-purple-600 bg-purple-500/10', icon: ClipboardList },
  { id: 'keep', name: 'Google Keep Notes', shortDesc: 'โน้ตช่วยจำ Firestore', accent: 'text-amber-700 bg-amber-500/10', icon: StickyNote },
];

export default function GoogleWorkspaceHubBento({
  selectedWorkId = 1,
}: {
  selectedWorkId?: number;
}) {
  const [activeApp, setActiveApp] = useState<WorkspaceAppId>('drive');
  const [authState, setAuthState] = useState<{ user: any; accessToken: string | null }>({
    user: null,
    accessToken: null,
  });
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);

  // Per-app data states
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [sheets, setSheets] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [slides, setSlides] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [emails, setEmails] = useState<any[]>([]);
  const [meetRoom, setMeetRoom] = useState<any>(null);
  const [chatSpaces, setChatSpaces] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [tasksState, setTasksState] = useState<{ listId: string; listTitle: string; items: any[] }>({
    listId: '@default',
    listTitle: 'My Tasks',
    items: [],
  });
  const [forms, setForms] = useState<any[]>([]);
  const [formResponsesCount, setFormResponsesCount] = useState<Record<string, number>>({});
  const [keepNotes, setKeepNotes] = useState<FirestoreWorkNote[]>([]);

  // Form inputs for creating items
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [emailToInput, setEmailToInput] = useState('');
  const [noteColor, setNoteColor] = useState<FirestoreWorkNote['color']>('indigo');

  useEffect(() => {
    return subscribeWorkspaceAuth((state: { user: any; accessToken: string | null }) => {
      setAuthState(state);
    });
  }, []);

  // Subscribe to Firestore Keep Notes when authenticated
  useEffect(() => {
    if (!authState.user?.uid) {
      setKeepNotes([]);
      return;
    }
    let unsub: (() => void) | undefined;
    ensureUserProfile(authState.user, 'light')
      .then(() => {
        unsub = subscribeWorkNotes(authState.user.uid, (notes) => {
          setKeepNotes(notes);
        });
      })
      .catch(() => {});

    return () => {
      if (unsub) unsub();
    };
  }, [authState.user]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg('');
    try {
      const res = await googleSignIn();
      if (res?.user) {
        await ensureUserProfile(res.user, 'light').catch(() => {});
        toast.success(`เชื่อมต่อ Google Workspace & Firestore สำเร็จ (${res.user.email})`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'ไม่สามารถลงชื่อเข้าใช้ได้');
      toast.error(err?.message || 'ลงชื่อเข้าใช้ไม่สำเร็จ');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setDriveFiles([]);
    setSheets([]);
    setDocs([]);
    setSlides([]);
    setEvents([]);
    setEmails([]);
    setMeetRoom(null);
    setChatSpaces([]);
    setChatMessages([]);
    setForms([]);
    toast.info('ออกจากระบบ Google Workspace แล้ว (ล้างโทเคนในหน่วยความจำเรียบร้อย)');
  };

  const loadActiveAppData = async (appId: WorkspaceAppId = activeApp) => {
    if (appId === 'keep') return; // Handled live by Firestore onSnapshot
    if (!authState.accessToken) {
      setErrorMsg('โหมดเชื่อมต่อ Google OAuth ถูกปิดใช้งาน — สามารถจัดการการซิงค์ผ่านหน้าโหมดหลังบ้าน (/backend) ได้โดยตรง');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      switch (appId) {
        case 'drive':
          setDriveFiles(await listDriveFiles());
          break;
        case 'sheets':
          setSheets(await listGoogleSheets());
          break;
        case 'docs':
          setDocs(await listGoogleDocs());
          break;
        case 'slides':
          setSlides(await listGoogleSlides());
          break;
        case 'calendar':
          setEvents(await listCalendarEvents());
          break;
        case 'gmail':
          setEmails(await listGmailMessages());
          break;
        case 'chat':
          setChatSpaces(await listGoogleChatSpaces());
          break;
        case 'tasks':
          setTasksState(await listGoogleTasks());
          break;
        case 'forms':
          setForms(await listGoogleForms());
          break;
        case 'meet':
          // Meet creates spaces on demand
          break;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'ไม่สามารถดึงข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const runConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setMutating(true);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err: any) {
      toast.error(err?.message || 'ดำเนินการไม่สำเร็จ');
    } finally {
      setMutating(false);
    }
  };

  // Confirmed Mutating Actions (ALL wrapped in explicit confirmation modal)
  const requestCreateSheet = () => {
    const title = titleInput.trim() || `CRD_WORK${selectedWorkId}_Export_${new Date().toISOString().slice(0, 10)}`;
    setPendingConfirm({
      title: 'ยืนยันการสร้าง Google Sheet ใหม่',
      description: `ระบบจะสร้างสเปรดชีตชื่อ "${title}" พร้อมชุดข้อมูลจำลอง WORK ${selectedWorkId} (รหัส 00001–00003 ไม่มี PII จริง) ลงใน Google Drive ของคุณ`,
      actionLabel: 'ยืนยันสร้าง Google Sheet',
      onConfirm: async () => {
        const res = await createGoogleSheet(title, [
          ['รหัสจำลอง', 'กระบวนการ', 'สถานะ', 'หมายเหตุ'],
          ['00001', `WORK ${selectedWorkId}`, 'มีมติพ้น (ยังไม่พ้นจริง)', 'พม. ล้วน · ข้อมูลจำลอง'],
          ['00002', `WORK ${selectedWorkId}`, 'มีมติพ้น (แยกสัญญา)', 'พม. + สัญญาอื่น · 1 แถว = 1 สัญญา'],
          ['00003', `WORK ${selectedWorkId}`, 'รอตรวจเอกสาร', 'ข้อมูลจำลอง CRD WEB'],
        ]);
        setTitleInput('');
        toast.success(`สร้าง Google Sheet "${title}" สำเร็จแล้ว`);
        if (res?.spreadsheetUrl) {
          setSheets((prev) => [{ id: res.spreadsheetId, name: title, webViewLink: res.spreadsheetUrl }, ...prev]);
        }
      },
    });
  };

  const requestCreateDoc = () => {
    const title = titleInput.trim() || `บันทึกข้อความ_WORK${selectedWorkId}_${new Date().toISOString().slice(0, 10)}`;
    const content =
      bodyInput.trim() ||
      `เอกสารร่างจากศูนย์ CRD WEB (WORK ${selectedWorkId})\nหมายเหตุ: ใช้รหัสจำลอง 00001–00003 เพื่อความปลอดภัยของข้อมูลส่วนบุคคล\nวันที่สร้าง: ${new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}`;
    setPendingConfirm({
      title: 'ยืนยันการสร้างเอกสาร Google Docs',
      description: `ระบบจะสร้างไฟล์เอกสารชื่อ "${title}" ใน Google Docs ของคุณพร้อมข้อความที่ระบุ`,
      actionLabel: 'ยืนยันสร้างเอกสาร',
      onConfirm: async () => {
        const res = await createGoogleDoc(title, content);
        setTitleInput('');
        setBodyInput('');
        toast.success(`สร้าง Google Docs "${title}" เรียบร้อยแล้ว`);
        setDocs((prev) => [{ id: res.documentId, name: title, webViewLink: res.webViewLink }, ...prev]);
      },
    });
  };

  const requestCreateSlides = () => {
    const title = titleInput.trim() || `รายงานสรุป_CRD_WORK${selectedWorkId}_${new Date().toISOString().slice(0, 10)}`;
    setPendingConfirm({
      title: 'ยืนยันการสร้างงานนำเสนอ Google Slides',
      description: `ระบบจะสร้างไฟล์สไลด์ใหม่ชื่อ "${title}" ใน Google Slides ของคุณ`,
      actionLabel: 'ยืนยันสร้างสไลด์',
      onConfirm: async () => {
        const res = await createGoogleSlideDeck(title);
        setTitleInput('');
        toast.success(`สร้าง Google Slides "${title}" สำเร็จแล้ว`);
        setSlides((prev) => [{ id: res.presentationId, name: title, webViewLink: res.webViewLink }, ...prev]);
      },
    });
  };

  const requestCreateCalendarEvent = () => {
    const summary = titleInput.trim() || `ติดตามงาน CRD WORK ${selectedWorkId}`;
    const start = new Date(Date.now() + 60 * 60 * 1000);
    const end = new Date(start.getTime() + 45 * 60 * 1000);
    setPendingConfirm({
      title: 'ยืนยันการสร้างนัดหมายใน Google Calendar',
      description: `เพิ่มกิจกรรม "${summary}" ในปฏิทินหลักของคุณ เวลา ${start.toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}`,
      actionLabel: 'ยืนยันเพิ่มนัดหมาย',
      onConfirm: async () => {
        const created = await createCalendarEvent({
          summary,
          description: bodyInput.trim() || `สร้างจาก CRD WEB (WORK ${selectedWorkId})`,
          startIso: start.toISOString(),
          endIso: end.toISOString(),
        });
        setTitleInput('');
        setBodyInput('');
        toast.success(`เพิ่มนัดหมาย "${summary}" ลง Google Calendar แล้ว`);
        setEvents((prev) => [created, ...prev]);
      },
    });
  };

  const requestCreateGmailDraft = () => {
    const to = emailToInput.trim() || authState.user?.email || '';
    const subject = titleInput.trim() || `[CRD WEB] แจ้งความคืบหน้า WORK ${selectedWorkId}`;
    const body = bodyInput.trim() || `เรียนผู้เกี่ยวข้อง\n\nอัปเดตสถานะงาน WORK ${selectedWorkId} จากระบบ CRD WEB (ข้อมูลจำลอง)\n`;
    if (!to) {
      toast.error('กรุณาระบุอีเมลผู้รับก่อนสร้างฉบับร่าง');
      return;
    }
    setPendingConfirm({
      title: 'ยืนยันการสร้างฉบับร่างใน Gmail',
      description: `สร้าง Draft อีเมลถึง "${to}" หัวข้อ "${subject}" (ยังไม่ส่งออกทันที เพื่อให้คุณตรวจทานใน Gmail)`,
      actionLabel: 'ยืนยันสร้าง Draft Gmail',
      onConfirm: async () => {
        await createGmailDraft({ to, subject, body });
        setTitleInput('');
        setBodyInput('');
        toast.success(`บันทึกฉบับร่างอีเมล "${subject}" ใน Gmail เรียบร้อยแล้ว`);
      },
    });
  };

  const requestCreateMeet = () => {
    setPendingConfirm({
      title: 'ยืนยันการสร้างห้องประชุม Google Meet',
      description: 'ระบบจะสร้างห้องประชุมออนไลน์ Google Meet ใหม่ในบัญชีของคุณและคืนค่าลิงก์สำหรับเข้าร่วมทันที',
      actionLabel: 'ยืนยันสร้างห้อง Meet',
      onConfirm: async () => {
        const room = await createGoogleMeetSpace();
        setMeetRoom(room);
        toast.success('สร้างห้องประชุม Google Meet สำเร็จแล้ว');
      },
    });
  };

  const requestCreateTask = () => {
    const title = titleInput.trim() || `ตรวจสอบเอกสาร WORK ${selectedWorkId}`;
    setPendingConfirm({
      title: 'ยืนยันการเพิ่มรายการใน Google Tasks',
      description: `เพิ่มงาน "${title}" ลงในรายการ "${tasksState.listTitle}" ของ Google Tasks`,
      actionLabel: 'ยืนยันเพิ่ม Task',
      onConfirm: async () => {
        const created = await createGoogleTask(tasksState.listId, title, bodyInput.trim());
        setTitleInput('');
        setBodyInput('');
        toast.success(`เพิ่มงาน "${title}" ลง Google Tasks แล้ว`);
        setTasksState((prev) => ({ ...prev, items: [created, ...prev.items] }));
      },
    });
  };

  const requestCreateForm = () => {
    const title = titleInput.trim() || `แบบฟอร์มรับเรื่อง CRD WORK ${selectedWorkId}`;
    setPendingConfirm({
      title: 'ยืนยันการสร้างแบบฟอร์ม Google Forms',
      description: `สร้างแบบฟอร์มใหม่ชื่อ "${title}" ใน Google Forms ของคุณ`,
      actionLabel: 'ยืนยันสร้างแบบฟอร์ม',
      onConfirm: async () => {
        const created = await createGoogleForm(title);
        setTitleInput('');
        toast.success(`สร้าง Google Forms "${title}" สำเร็จแล้ว`);
        setForms((prev) => [
          { id: created.formId, name: title, webViewLink: created.responderUri },
          ...prev,
        ]);
      },
    });
  };

  const handleAddKeepNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authState.user?.uid) {
      toast.error('โหมดบันทึกโน้ตภายนอกถูกปิดชั่วคราว (ไม่มีปุ่มเชื่อมต่อบัญชี Google)');
      return;
    }
    if (!titleInput.trim()) {
      toast.error('กรุณาระบุหัวข้อโน้ต');
      return;
    }
    try {
      await createWorkNote(authState.user.uid, {
        workId: selectedWorkId,
        title: titleInput.trim(),
        body: bodyInput.trim(),
        color: noteColor,
      });
      setTitleInput('');
      setBodyInput('');
      toast.success('บันทึกโน้ตลง Cloud Firestore เรียบร้อยแล้ว');
    } catch (err: any) {
      toast.error(`บันทึกโน้ตไม่สำเร็จ: ${err?.message || 'Permission error'}`);
    }
  };

  const handleSummarizeChatWithGemini = async (space: any) => {
    setLoading(true);
    try {
      const msgs = await listGoogleChatMessages(space.name);
      setChatMessages(msgs);
      const digest = msgs
        .slice(0, 8)
        .map((m: any) => `- ${m.text || '(ไฟล์แนบ)'}`)
        .join('\n');
      openAiCopilot({
        open: true,
        mode: 'smart',
        prompt: `ช่วยสรุปประเด็นสำคัญและรายการที่ต้องทำจากข้อความ Google Chat ห้อง "${space.displayName || space.name}" ต่อไปนี้:\n${digest || '(ไม่มีข้อความล่าสุด)'}`,
      });
    } catch (err: any) {
      toast.error(`ดึงข้อความห้องแชทไม่สำเร็จ: ${err?.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const activeMeta = WORKSPACE_APPS.find((a) => a.id === activeApp) || WORKSPACE_APPS[0];

  return (
    <section id="crd-workspace-hub" className="bento-card p-5 sm:p-7 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
            <span>Google Workspace · 11 Integrated Apps</span>
            <span>·</span>
            <span>Firebase Auth & Firestore</span>
          </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
            ศูนย์รวมเครื่องมือปฏิบัติงาน CRD Workspace
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            เครื่องมือสนับสนุนงานเอกสาร ปฏิทิน การประชุม และบันทึกช่วยจำของระบบ CRD WEB (ปิดปุ่ม Sign in with Google และตัดการซิงค์ Google Sheets ออกตามข้อกำหนด)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {authState.user && authState.accessToken ? (
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-500/25">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[180px] truncate">{authState.user.email}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-muted-foreground hover:text-rose-600 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-muted text-muted-foreground text-xs font-semibold border border-border">
              <span>โหมดปฏิบัติงาน CRD ภายใน · Zero-PII</span>
            </div>
          )}
        </div>
      </div>

      {/* Minimal 3D Bento Tile Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {WORKSPACE_APPS.map((app) => {
          const Icon = app.icon;
          const isSelected = activeApp === app.id;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() =>
                dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORKSPACE_APP, {
                  appId: app.id,
                  workId: selectedWorkId,
                  source: 'workspace-hub-bento',
                  execute: () => {
                    setActiveApp(app.id);
                    setErrorMsg('');
                    if (authState.accessToken && app.id !== 'keep' && app.id !== 'meet') {
                      loadActiveAppData(app.id);
                    }
                  },
                })
              }
              className={`group flex flex-col items-start p-3.5 rounded-2xl text-left transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/25 -translate-y-0.5'
                  : 'bg-muted/40 hover:bg-card text-foreground border-border/70 hover:border-indigo-400/50'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${
                  isSelected ? 'bg-white/20 text-white' : app.accent
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="text-xs font-bold leading-snug truncate w-full">{app.name}</div>
              <div
                className={`text-[10px] mt-0.5 truncate w-full ${
                  isSelected ? 'text-indigo-100' : 'text-muted-foreground'
                }`}
              >
                {app.shortDesc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active App Workspace Panel */}
      <div className="rounded-3xl bg-muted/35 dark:bg-slate-900/55 border border-border/70 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeMeta.accent}`}>
              <activeMeta.icon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm sm:text-base text-foreground">{activeMeta.name}</h4>
              <p className="text-xs text-muted-foreground">{activeMeta.shortDesc}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeApp === 'drive' && (
              <button
                type="button"
                onClick={() => (openDriveModal as (opts?: { mode?: string }) => void)({ mode: 'full' })}
                className="bento-pill-primary h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>สำรองตรง 16 โฟลเดอร์ (ไม่บีบ ZIP)</span>
              </button>
            )}
            {activeApp !== 'keep' && activeApp !== 'meet' && (
              <button
                type="button"
                disabled={loading}
                onClick={() => loadActiveAppData(activeApp)}
                className="bento-pill-btn h-9 px-3.5 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>โหลดข้อมูลจริง</span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3 flex-wrap">
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Per-App Views */}
        {activeApp === 'drive' && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              ไฟล์ล่าสุดใน Google Drive ของคุณ (กด "สำรองตรง 16 โฟลเดอร์" เพื่ออัปโหลดโปรเจกต์แยกหมวดหมู่เข้า CRD_WORK1_9_BACKUP โดยไม่บีบ ZIP)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {driveFiles.length === 0 ? (
                <div className="col-span-full text-center py-6 text-xs text-muted-foreground">
                  {authState.accessToken ? 'กด "โหลดข้อมูลจริง" เพื่อดูรายการไฟล์ล่าสุดใน Google Drive' : 'ลงชื่อเข้าใช้ Google เพื่อเข้าถึง Google Drive'}
                </div>
              ) : (
                driveFiles.map((f) => (
                  <a
                    key={f.id}
                    href={f.webViewLink || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70 hover:border-indigo-400/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">{f.name}</div>
                      <div className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                        {f.modifiedTime ? new Date(f.modifiedTime).toLocaleDateString('th-TH') : 'Drive File'}
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  </a>
                ))
              )}
            </div>
          </div>
        )}

        {activeApp === 'sheets' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`ชื่อสเปรดชีตใหม่ (เช่น CRD_WORK${selectedWorkId}_Report)`}
                className="flex-1 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateSheet}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>ส่งออกตาราง WORK {selectedWorkId} เป็น Sheet ใหม่</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {sheets.map((s) => (
                <a
                  key={s.id}
                  href={s.webViewLink || `https://docs.google.com/spreadsheets/d/${s.id}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70 hover:border-emerald-400/60"
                >
                  <span className="text-xs font-semibold truncate">{s.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'docs' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`ชื่อเอกสาร Google Docs (เช่น หนังสือแจ้ง_WORK${selectedWorkId})`}
                className="h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <input
                type="text"
                value={bodyInput}
                onChange={(e) => setBodyInput(e.target.value)}
                placeholder="ข้อความเริ่มต้นในเอกสาร..."
                className="h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={requestCreateDoc}
              disabled={!authState.accessToken}
              className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>สร้างเอกสาร Google Docs ใหม่</span>
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {docs.map((d) => (
                <a
                  key={d.id}
                  href={d.webViewLink || `https://docs.google.com/document/d/${d.id}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70 hover:border-sky-400/60"
                >
                  <span className="text-xs font-semibold truncate">{d.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'slides' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`ชื่อสไลด์นำเสนอ (เช่น สรุปงาน_CRD_WORK${selectedWorkId})`}
                className="flex-1 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateSlides}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>สร้างงานนำเสนอ Slides</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {slides.map((s) => (
                <a
                  key={s.id}
                  href={s.webViewLink || `https://docs.google.com/presentation/d/${s.id}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70 hover:border-amber-400/60"
                >
                  <span className="text-xs font-semibold truncate">{s.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'calendar' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`หัวข้อนัดหมาย (เช่น นัดตรวจ WORK ${selectedWorkId})`}
                className="flex-1 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateCalendarEvent}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>สร้างนัดหมาย (+1 ชม.)</span>
              </button>
            </div>
            <div className="space-y-2">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">{ev.summary || '(ไม่มีชื่อกิจกรรม)'}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">
                      {ev.start?.dateTime
                        ? new Date(ev.start.dateTime).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })
                        : ev.start?.date || '-'}
                    </div>
                  </div>
                  {ev.htmlLink && (
                    <a href={ev.htmlLink} target="_blank" rel="noreferrer" className="text-indigo-600 shrink-0">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'gmail' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="email"
                value={emailToInput}
                onChange={(e) => setEmailToInput(e.target.value)}
                placeholder="ถึงอีเมล (To)"
                className="h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="หัวข้ออีเมล (Subject)"
                className="h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateGmailDraft}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>สร้างฉบับร่าง Gmail</span>
              </button>
            </div>
            <div className="space-y-2">
              {emails.map((em) => (
                <div key={em.id} className="p-3 rounded-2xl bg-card border border-border/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground truncate">{em.subject}</span>
                    <button
                      type="button"
                      onClick={() =>
                        openAiCopilot({
                          open: true,
                          mode: 'fast',
                          prompt: `ช่วยสรุปอีเมลนี้และแนะนำการตอบกลับ:\nหัวข้อ: ${em.subject}\nผู้ส่ง: ${em.from}\nเนื้อหาย่อ: ${em.snippet}`,
                        })
                      }
                      className="text-[11px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" /> สรุปด้วย Gemini
                    </button>
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate mt-0.5">{em.from}</div>
                  <div className="text-xs text-muted-foreground line-clamp-1 mt-1">{em.snippet}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'meet' && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              สร้างห้องประชุมออนไลน์ Google Meet ใหม่ทันทีเพื่อประชุมติดตามงาน WORK 1–9
            </p>
            <button
              type="button"
              onClick={requestCreateMeet}
              disabled={!authState.accessToken}
              className="bento-pill-primary h-10 px-5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Video className="h-4 w-4" />
              <span>สร้างห้องประชุม Google Meet ใหม่</span>
            </button>
            {meetRoom?.meetingUri && (
              <div className="p-4 rounded-2xl bg-card border border-teal-500/35 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-teal-700 dark:text-teal-300">ห้องประชุมพร้อมใช้งาน</div>
                  <div className="text-xs font-mono text-foreground mt-0.5">{meetRoom.meetingUri}</div>
                </div>
                <a
                  href={meetRoom.meetingUri}
                  target="_blank"
                  rel="noreferrer"
                  className="bento-pill-btn h-9 px-4 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>เปิดห้อง Meet</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {activeApp === 'chat' && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              เลือกห้อง Google Chat เพื่อดึงข้อความล่าสุดและส่งให้ Gemini ช่วยสรุปประเด็นสำคัญ
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {chatSpaces.length === 0 ? (
                <div className="col-span-full text-center py-5 text-xs text-muted-foreground">
                  {authState.accessToken ? 'กด "โหลดข้อมูลจริง" เพื่อดึงรายชื่อห้อง Google Chat' : 'ลงชื่อเข้าใช้ Google เพื่อเชื่อมต่อ Google Chat'}
                </div>
              ) : (
                chatSpaces.map((sp) => (
                  <div
                    key={sp.name}
                    className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{sp.displayName || sp.name}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">{sp.spaceType || 'SPACE'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSummarizeChatWithGemini(sp)}
                      className="bento-pill-btn h-8 px-3 text-[11px] font-semibold text-indigo-600 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Sparkles className="h-3 w-3" /> สรุปแชท
                    </button>
                  </div>
                ))
              )}
            </div>
            {chatMessages.length > 0 && (
              <div className="text-[11px] text-muted-foreground">
                ดึงข้อความล่าสุด {chatMessages.length} รายการส่งเข้า Gemini Copilot แล้ว
              </div>
            )}
          </div>
        )}

        {activeApp === 'tasks' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`ชื่องานใหม่ใน Google Tasks (เช่น ตรวจเลข ก.2 WORK ${selectedWorkId})`}
                className="flex-1 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateTask}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>เพิ่ม Google Task</span>
              </button>
            </div>
            <div className="space-y-2">
              {tasksState.items.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70 text-xs"
                >
                  <span className={t.status === 'completed' ? 'line-through text-muted-foreground' : 'font-semibold'}>
                    {t.title}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">{t.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'forms' && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`ชื่อแบบฟอร์มใหม่ (เช่น ฟอร์มรับเรื่อง CRD WORK ${selectedWorkId})`}
                className="flex-1 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <button
                type="button"
                onClick={requestCreateForm}
                disabled={!authState.accessToken}
                className="bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>สร้าง Google Form</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {forms.map((fm) => (
                <div
                  key={fm.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-card border border-border/70"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{fm.name}</div>
                    {formResponsesCount[fm.id] !== undefined && (
                      <div className="text-[10px] font-mono text-purple-600">
                        {formResponsesCount[fm.id]} คำตอบ
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const resps = await getGoogleFormResponses(fm.id);
                          setFormResponsesCount((prev) => ({ ...prev, [fm.id]: resps.length }));
                          toast.success(`พบคำตอบจำนวน ${resps.length} รายการ`);
                        } catch (err: any) {
                          toast.error(err?.message || 'ดึงคำตอบไม่สำเร็จ');
                        }
                      }}
                      className="bento-pill-btn h-7 px-2.5 text-[11px] font-semibold cursor-pointer"
                    >
                      ดูคำตอบ
                    </button>
                    {fm.webViewLink && (
                      <a href={fm.webViewLink} target="_blank" rel="noreferrer" className="text-purple-600">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeApp === 'keep' && (
          <div className="space-y-4">
            <form onSubmit={handleAddKeepNote} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={`หัวข้อโน้ต Keep (WORK ${selectedWorkId})...`}
                className="sm:col-span-4 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <input
                type="text"
                value={bodyInput}
                onChange={(e) => setBodyInput(e.target.value)}
                placeholder="รายละเอียดโน้ตช่วยจำ (ไม่ใส่ข้อมูล PII จริง)..."
                className="sm:col-span-5 h-10 rounded-full bg-card border border-border px-4 text-xs"
              />
              <select
                value={noteColor}
                onChange={(e) => setNoteColor(e.target.value as FirestoreWorkNote['color'])}
                className="sm:col-span-1 h-10 rounded-full bg-card border border-border px-2 text-xs"
                aria-label="สีโน้ต"
              >
                <option value="indigo">ม่วง</option>
                <option value="emerald">เขียว</option>
                <option value="amber">เหลือง</option>
                <option value="sky">ฟ้า</option>
                <option value="rose">แดง</option>
                <option value="white">ขาว</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 bento-pill-primary h-10 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>จดโน้ต</span>
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {keepNotes.length === 0 ? (
                <div className="col-span-full text-center py-6 text-xs text-muted-foreground">
                  {authState.user
                    ? 'ยังไม่มีโน้ตใน Cloud Firestore — พิมพ์ด้านบนเพื่อจดโน้ต Keep ประจำงาน WORK 1–9 ได้เลย'
                    : 'บันทึกโน้ตปฏิบัติงาน CRD ภายในระบบ'}
                </div>
              ) : (
                keepNotes.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                      n.status === 'done'
                        ? 'bg-muted/50 border-border/60 opacity-70'
                        : 'bg-card border-border/80 shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          WORK {n.workId} · {n.status.toUpperCase()}
                        </span>
                        <div className="flex items-center gap-1">
                          {n.status !== 'done' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  updateWorkNoteStatus(
                                    authState.user.uid,
                                    n.id,
                                    n.status === 'pinned' ? 'open' : 'pinned'
                                  )
                                }
                                className="p-1 text-muted-foreground hover:text-amber-600 cursor-pointer"
                                title="ปักหมุด"
                              >
                                <Pin className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateWorkNoteStatus(authState.user.uid, n.id, 'done')}
                                className="p-1 text-muted-foreground hover:text-emerald-600 cursor-pointer"
                                title="ทำเสร็จแล้ว (ล็อกสถานะ)"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteWorkNote(authState.user.uid, n.id)}
                            className="p-1 text-muted-foreground hover:text-rose-600 cursor-pointer"
                            title="ลบโน้ต"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <h5 className="font-bold text-sm text-foreground mt-1">{n.title}</h5>
                      {n.body && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{n.body}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mandatory Explicit Confirmation Modal for ALL Mutating Workspace API Actions */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm">
          <div className="bento-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-display text-base font-bold text-foreground">
                  {pendingConfirm.title}
                </h4>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                  {pendingConfirm.description}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={mutating}
                onClick={() => setPendingConfirm(null)}
                className="bento-pill-btn h-10 px-4 text-xs font-semibold text-foreground cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={runConfirmedAction}
                className="bento-pill-primary h-10 px-5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {mutating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{pendingConfirm.actionLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
