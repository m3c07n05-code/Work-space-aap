import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { WORK_CONFIGS } from '@/lib/crd-work-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import GlassFolder from "@/components/ui/glass-folder-cards";
import { motion, AnimatePresence } from 'framer-motion';

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const results =
    query.trim().length > 0
      ? WORK_CONFIGS.filter((w) => {
          const q = query.trim().toLowerCase();
          return (
            w.name.toLowerCase().includes(q) ||
            (w.shortTitle || '').toLowerCase().includes(q) ||
            (w.desc || '').toLowerCase().includes(q) ||
            `work ${w.id}`.includes(q)
          );
        }).slice(0, 9)
      : [];

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSelectWork = (workId) => {
    onClose();
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId,
          source: 'search-overlay',
          scrollTarget: 'active-work-control-panel',
        });
      }, 120);
    } else {
      dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
        workId,
        source: 'search-overlay',
        scrollTarget: 'active-work-control-panel',
      });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-background/90 backdrop-blur-2xl"
          onClick={onClose}
        >
          <div className="max-w-2xl mx-auto px-4 pt-24" onClick={(e) => e.stopPropagation()}>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาขั้นตอนงาน WORK 1–9, มติพ้น, EMS, Checklist..."
                className="pl-12 pr-12 h-14 text-lg rounded-2xl bg-card border-border shadow-lg"
              />
              <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="ปิดการค้นหา"
              >
                <X className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
              </button>
            </div>

            {results.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 bg-card rounded-2xl border border-border shadow-xl overflow-hidden"
              >
                {results.map((work) => (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => handleSelectWork(work.id)}
                    className="w-full flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors text-left cursor-pointer"
                  >
                    <img
                      src={work.image}
                      alt={work.name}
                      className="w-12 h-12 object-cover rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{work.name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{work.desc}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-primary shrink-0">
                      WORK {work.id}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </motion.div>
            )}

            {query.trim().length > 0 && results.length === 0 && (
              <div className="mt-8 text-center text-muted-foreground">
                <p>ไม่พบขั้นตอนงานที่ตรงกับ &quot;{query}&quot;</p>
              </div>
            )}

            {query.trim().length === 0 && (
              <div className="mt-8 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    คำค้นหายอดนิยม (WORK 1–9)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['WORK 1', 'WORK 2', 'WORK 3', 'EMS', 'Checklist', 'Excel DATA', 'ปิดงาน'].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3.5 py-1.5 rounded-xl bg-card border border-border text-xs font-medium hover:bg-muted/70 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Glass Folder Cards right below the Search Bar */}
                <div className="pt-2 border-t border-border/50">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    แฟ้มค้นหาด่วน 3D (CRD Quick Dossiers)
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-6 py-2">
                    <GlassFolder
                      label="WORK 1–3 Dossier"
                      art="aurora"
                      width={270}
                      files={[
                        { name: 'WORK 1', meta: 'รายงานมติพ้น 13 คอลัมน์', art: 'aurora' },
                        { name: 'WORK 2', meta: 'ติดตามพ้นจริง / ผิดนัด', art: 'verdant' },
                        { name: 'WORK 3', meta: 'ติดตามหนี้ระยะยาว', art: 'dusk' },
                      ]}
                      onFileSelect={(file) => setQuery(file.name)}
                    />
                    <GlassFolder
                      label="WORK 4–9 Dossier"
                      tone="dark"
                      art="dusk"
                      width={270}
                      files={[
                        { name: 'WORK 4', meta: 'จดหมาย / EMS เดิม', art: 'dusk' },
                        { name: 'WORK 6', meta: 'AI Checklist ตรวจ PDF', art: 'ember' },
                        { name: 'WORK 9', meta: 'ปิดงาน / จัดเก็บ', art: 'verdant' },
                      ]}
                      onFileSelect={(file) => setQuery(file.name)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
