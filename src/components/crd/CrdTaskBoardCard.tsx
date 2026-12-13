import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight, Clock, Search, Table2 } from 'lucide-react';

type TaskStatus = 'pending' | 'pulled' | 'blocked' | 'done';

interface BoardTaskItem {
  id: string;
  label: string;
  sourceRef: string;
  dueLabel: string;
  urgent: boolean;
  status: TaskStatus;
  note: string;
}

interface BoardGroup {
  id: string;
  title: string;
  accent: string;
  badgeBg: string;
  items: BoardTaskItem[];
}

const STATUS_META: Record<TaskStatus, { label: string; cls: string; next: TaskStatus }> = {
  done: {
    label: 'ดำเนินการแล้ว ✅',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    next: 'pending',
  },
  pulled: {
    label: 'ดึงข้อมูลแล้ว',
    cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    next: 'done',
  },
  blocked: {
    label: 'รอตรวจยอด',
    cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    next: 'pulled',
  },
  pending: {
    label: 'ยังไม่ทำ',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    next: 'pulled',
  },
};

const INITIAL_GROUPS: BoardGroup[] = [
  {
    id: 'g-meeting16',
    title: 'หมวด 1–2 · ขอพ้นสมาชิกภาพ (เข้าประชุม คณง. ครั้งที่ 16)',
    accent: 'border-l-indigo-500',
    badgeBg: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    items: [
      { id: 'm1-r3-7', label: 'หมวด 1 · พม. อย่างเดียว (5 ราย)', sourceRef: 'S: แถว 3–7', dueLabel: '21 ธ.ค. 69', urgent: false, status: 'done', note: 'ดึงเข้าตารางพ้น พม. และติ๊ก ✅ แล้ว' },
      { id: 'm2-r18-23', label: 'หมวด 2 · พม. + สัญญาอื่น (5 ราย)', sourceRef: 'S: แถว 18–19, 21–23', dueLabel: '21 ธ.ค. 69', urgent: false, status: 'done', note: 'ดึงเข้าตารางพ้น+สัญญาอื่น และติ๊ก ✅ แล้ว' },
      { id: 'm2-r20', label: 'หมวด 2 · ลำดับที่ 3 (1 ราย)', sourceRef: 'S: แถว 20', dueLabel: '21 ธ.ค. 69', urgent: true, status: 'blocked', note: 'นัดชำระ 26/11 มีดอกเบี้ยค้าง — ตรวจยอด FTCPrg_TK_01 ก่อนดึง' },
    ],
  },
  {
    id: 'g-prev-res',
    title: 'หมวด 3 · ส่งพ้นสมาชิกภาพตามมติเดิม',
    accent: 'border-l-violet-500',
    badgeBg: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
    items: [
      { id: 'm3-r29-31', label: 'มติชุด 23 ครั้งที่ 10 และ 13 (3 ราย)', sourceRef: 'S: แถว 29–31', dueLabel: 'ส่งพ้นฯ ได้เลย', urgent: false, status: 'pulled', note: 'พบในฐานข้อมูลสะสมแล้ว เงินใกล้ล้น' },
      { id: 'm3-r32', label: 'มติชุด 23 ครั้งที่ 13 (1 ราย)', sourceRef: 'S: แถว 32', dueLabel: 'ส่งพ้นฯ ได้เลย', urgent: true, status: 'pending', note: 'ผิดนัดรวม 68 งวด — ยังไม่พบในไฟล์สาขา ธ.ค.' },
    ],
  },
  {
    id: 'g-letters',
    title: 'หมวด 4 · ค้นสัญญา / ออกจดหมายเฉพาะราย',
    accent: 'border-l-sky-500',
    badgeBg: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
    items: [
      { id: 'm4-r41', label: 'ติดต่อไม่ได้ เงินเหลือเยอะ (1 ราย)', sourceRef: 'S: แถว 41', dueLabel: 'ภายใน ธ.ค. 69', urgent: false, status: 'pending', note: 'ค้นสัญญา + ออก จม. แจ้งสวัสดิการ' },
      { id: 'm4-r42-44', label: 'ไม่รับสาย เงินเหลือเยอะ (3 ราย)', sourceRef: 'S: แถว 42–44', dueLabel: 'ภายใน ธ.ค. 69', urgent: false, status: 'pulled', note: 'มีข้อมูลในไฟล์สาขากาญจนาภิเษก + ฐานสะสมแล้ว' },
    ],
  },
  {
    id: 'g-deferment',
    title: 'หมวด 6–7 · ส่งปรับค่างวดผ่อนผัน (ก่อน 20/12/69)',
    accent: 'border-l-amber-500',
    badgeBg: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    items: [
      { id: 'm6-r53-55', label: 'หมวด 6 · ครบกำหนด ธ.ค. 69 (3 ราย)', sourceRef: 'S: แถว 53–55', dueLabel: 'ก่อน 20 ธ.ค. 69', urgent: true, status: 'pending', note: 'สัญญา C2+VI, ค4, PF+CF — ส่งพี่ผักปรับ' },
      { id: 'm7-r73', label: 'หมวด 7 · ยกเลิกผ่อนผัน (1 ราย)', sourceRef: 'S: แถว 73', dueLabel: 'ก่อน 20 ธ.ค. 69', urgent: true, status: 'pulled', note: 'มีไฟล์สาขาเชียงใหม่ใน 12_ธันวาคม แล้ว (มีผล ม.ค. 70)' },
    ],
  },
];

const CALENDAR_MILESTONES = [
  { day: '5 และ 7 ธ.ค.', title: 'ดึงเมลศูนย์ประสานงาน (10 สาขา)', detail: 'AutoPull 09:00 น. เข้า D:\CRD_GOOGLE\ศูนย์ประสานงาน', tone: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300' },
  { day: 'ก่อน 20 ธ.ค.', title: 'กำหนดส่งปรับค่างวดผ่อนผัน (หมวด 6–7)', detail: '4 รายการ (แถว 53–55, 73) ยื่นพี่ผักให้มีผล ม.ค. 70', tone: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  { day: '21 ธ.ค. 69', title: 'ประชุม คณง. ชุด 23 ครั้งที่ 16', detail: 'หมวด 1–2 รวม 11 ราย (ติ๊ก ✅ แล้ว 10 · รอตรวจยอด 1)', tone: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300' },
  { day: 'ภายใน ธ.ค. 69', title: 'ส่งพ้นตามมติเดิม & ออก จม. เฉพาะราย', detail: 'หมวด 3 (4 ราย) + หมวด 4 (4 ราย)', tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
];

export default function CrdTaskBoardCard() {
  const [groups, setGroups] = useState<BoardGroup[]>(INITIAL_GROUPS);
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'urgent'>('all');
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleGroup = (id: string) =>
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const cycleStatus = (groupId: string, itemId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              items: g.items.map((it) =>
                it.id !== itemId ? it : { ...it, status: STATUS_META[it.status].next }
              ),
            }
      )
    );
  };

  const counts = useMemo(() => {
    const all = groups.flatMap((g) => g.items);
    return {
      total: all.length,
      pending: all.filter((i) => i.status !== 'done').length,
      urgent: all.filter((i) => i.urgent && i.status !== 'done').length,
    };
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => {
          if (filterMode === 'pending' && it.status === 'done') return false;
          if (filterMode === 'urgent' && !(it.urgent && it.status !== 'done')) return false;
          if (q && !`${it.label} ${it.sourceRef} ${it.note} ${g.title}`.toLowerCase().includes(q)) {
            return false;
          }
          return true;
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, filterMode, query]);

  return (
    <section className="crd-glass-card rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-foreground">
            ตารางติดตามรอบงาน ธ.ค. 69 (Zero-PII)
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            แบ่งกลุ่มพับ/กางได้ · แตะป้ายสถานะเพื่อสลับเช็กลิสต์ชั่วคราว · กรองงานเร่งด่วนก่อน 20–21 ธ.ค.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>ตารางกลุ่ม</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'calendar'
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>ปฏิทินรอบงาน</span>
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filterMode === 'all'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white/70 dark:bg-slate-900/60 text-foreground border-border/80'
                }`}
              >
                ทั้งหมด ({counts.total})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('pending')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filterMode === 'pending'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white/70 dark:bg-slate-900/60 text-foreground border-border/80'
                }`}
              >
                ค้างทำ ({counts.pending})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('urgent')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filterMode === 'urgent'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white/70 dark:bg-slate-900/60 text-rose-700 dark:text-rose-300 border-rose-500/30'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>ใกล้กำหนด ({counts.urgent})</span>
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาหมวด / แถว / สัญญา..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-border/80 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredGroups.map((group) => {
              const isCollapsed = Boolean(collapsed[group.id]);
              const doneCount = group.items.filter((i) => i.status === 'done').length;
              const pct = Math.round((doneCount / group.items.length) * 100);
              return (
                <div
                  key={group.id}
                  className={`rounded-2xl border border-border/80 border-l-4 ${group.accent} bg-white/65 dark:bg-slate-950/45 overflow-hidden`}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/60 dark:hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                        {group.title}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tabular-nums ${group.badgeBg}`}>
                      {doneCount}/{group.items.length} เสร็จ
                    </span>
                  </button>

                  {!isCollapsed && (
                    <>
                      <div className="divide-y divide-border/60">
                        {group.items.map((item) => {
                          const meta = STATUS_META[item.status];
                          return (
                            <div
                              key={item.id}
                              className="px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs sm:text-sm"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-foreground">{item.label}</span>
                                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                    {item.sourceRef}
                                  </span>
                                  {item.urgent && item.status !== 'done' && (
                                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                      • {item.dueLabel}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground">{item.note}</p>
                              </div>

                              <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                                {!item.urgent && (
                                  <span className="text-[11px] text-muted-foreground">{item.dueLabel}</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => cycleStatus(group.id, item.id)}
                                  title="แตะเพื่อสลับสถานะ"
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${meta.cls}`}
                                >
                                  {meta.label}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="px-4 py-2 bg-slate-50/80 dark:bg-slate-900/50 border-t border-border/60 flex items-center justify-between gap-3">
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          ความคืบหน้ากลุ่ม {pct}%
                        </span>
                        <div className="w-28 sm:w-40 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CALENDAR_MILESTONES.map((m) => (
            <div key={m.day} className={`rounded-2xl border p-3.5 space-y-1 ${m.tone}`}>
              <div className="text-xs font-mono font-bold">{m.day}</div>
              <div className="text-sm font-bold text-foreground">{m.title}</div>
              <p className="text-xs text-muted-foreground">{m.detail}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
