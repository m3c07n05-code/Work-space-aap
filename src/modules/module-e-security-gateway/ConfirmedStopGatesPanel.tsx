import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { LiquidAccordion } from '@/components/ui/liquid-glass-accordion';
import { CONFIRMED_STOP_GATES } from '@/guards/crd-guards';
import { useThemeTone } from '@/lib/use-theme-tone';

export default function ConfirmedStopGatesPanel() {
  const { tone } = useThemeTone();

  return (
    <section
      id="module-e-confirmed-gates"
      data-module-e-confirmed-gates
      className="bento-card rounded-2xl p-4 sm:p-6 space-y-3 min-w-0"
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
            Confirmed Stop Gates (GATE-01 – GATE-04)
          </h3>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-mono font-bold shrink-0">
          4 / 4 ENFORCED
        </span>
      </div>

      <LiquidAccordion
        fullWidth
        tone={tone}
        defaultOpen={null}
        collapsible={true}
        items={[
          {
            id: 'confirmed-stop-gates-1-to-4',
            question: 'รายละเอียดเกณฑ์บังคับที่ยืนยันแล้ว (GATE-01 ถึง GATE-04)',
            answer: (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {CONFIRMED_STOP_GATES.map((gate) => (
                  <div
                    key={gate.code}
                    data-confirmed-gate-card={gate.code}
                    className="rounded-xl border border-border/80 bg-card/90 p-3 space-y-1.5 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold">
                        {gate.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{gate.status}</span>
                      </span>
                    </div>
                    <div className="text-xs font-bold text-foreground">{gate.titleTh}</div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {gate.ruleSummary}
                    </p>
                  </div>
                ))}
              </div>
            ),
          },
        ]}
      />
    </section>
  );
}
