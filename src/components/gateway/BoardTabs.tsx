import React, { useCallback, useRef } from 'react';
import type { BoardTabDef } from '@/lib/board-tabs';

interface BoardTabsProps {
  tabs: BoardTabDef[];
  active: string;
  onChange: (tabId: string) => void;
  idPrefix: string;
}

/** แท็บจริง (role=tablist) มีป้ายข้อความทั้งมือถือและเดสก์ท็อป รองรับลูกศรซ้าย/ขวา */
export default function BoardTabs({ tabs, active, onChange, idPrefix }: BoardTabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const idx = tabs.findIndex((t) => t.id === active);
      let next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else return;
      e.preventDefault();
      onChange(tabs[next].id);
      refs.current[tabs[next].id]?.focus();
    },
    [tabs, active, onChange]
  );

  return (
    <div
      role="tablist"
      aria-label="เมนูของกระดาน"
      onKeyDown={onKeyDown}
      className="flex max-w-full gap-1.5 overflow-x-auto scrollbar-hide py-0.5"
    >
      {tabs.map((t) => {
        const selected = t.id === active;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={`shrink-0 min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              selected
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-white/80 dark:bg-slate-900/70 text-foreground border-border hover:border-foreground/40'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
