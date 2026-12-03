import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Check,
  RefreshCw,
  FolderGit2,
  Layers,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { backendGateway } from '../services/backendGateway';
import { PayloadLog, ManifestModule } from '../types';
import { ModalShell } from './ui/modal-shell';

interface PayloadLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  manifestModules?: ManifestModule[];
}

export const PayloadLogsModal: React.FC<PayloadLogsModalProps> = ({
  isOpen,
  onClose,
  manifestModules: propModules,
}) => {
  const [activeTab, setActiveTab] = useState<'modules' | 'logs'>('modules');
  const [logs, setLogs] = useState<PayloadLog[]>(backendGateway.getLogs());
  const [modules, setModules] = useState<ManifestModule[]>(
    propModules || backendGateway.getManifest()?.modules || []
  );
  const [selectedLog, setSelectedLog] = useState<PayloadLog | null>(logs[0] || null);
  const [selectedModule, setSelectedModule] = useState<ManifestModule | null>(
    modules[0] || null
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (propModules && propModules.length > 0) {
      setModules(propModules);
      if (!selectedModule) setSelectedModule(propModules[0]);
    }
  }, [propModules]);

  useEffect(() => {
    const unsubLogs = backendGateway.onLog((newLogs) => {
      setLogs(newLogs);
      if (!selectedLog && newLogs.length > 0) {
        setSelectedLog(newLogs[0]);
      }
    });

    const unsubManifest = backendGateway.onManifestChange((manifest) => {
      if (manifest?.modules) {
        setModules(manifest.modules);
        if (!selectedModule && manifest.modules.length > 0) {
          setSelectedModule(manifest.modules[0]);
        }
      }
    });

    if (isOpen && modules.length === 0) {
      void handleRefreshManifest();
    }

    return () => {
      unsubLogs();
      unsubManifest();
    };
  }, [isOpen]);

  const handleRefreshManifest = async () => {
    setIsRefreshing(true);
    try {
      const res = await backendGateway.readManifest();
      if (res.success && res.manifest?.modules) {
        setModules(res.manifest.modules);
        if (!selectedModule && res.manifest.modules.length > 0) {
          setSelectedModule(res.manifest.modules[0]);
        }
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopy = (content: any) => {
    if (!content) return;
    navigator.clipboard.writeText(JSON.stringify(content, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    backendGateway.clearLogs();
    setSelectedLog(null);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="ศูนย์ข้อมูลกลาง (Live Manifest & Payloads)"
      panelClassName="w-[calc(100vw-2rem)] max-w-2xl lg:max-w-4xl max-h-[85vh] overflow-hidden"
      titleArea={
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold font-display text-foreground truncate">
                ศูนย์ข้อมูลกลาง (Live Manifest &amp; Payloads)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Drive: 00_Project_Manifest.json
              </span>
            </div>
            <p className="text-xs font-mono text-muted-foreground truncate">
              {modules.length} modules ตรวจสอบได้จริง | {logs.length} gateway logs
            </p>
          </div>
        </div>
      }
      headerActions={
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={handleRefreshManifest}
            disabled={isRefreshing}
            className="bento-pill-btn h-8 px-2.5 sm:px-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1.5 cursor-pointer"
            title="ดึงข้อมูลล่าสุดจาก 00_Project_Manifest.json บน Google Drive"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">รีเฟรช Drive</span>
          </button>

          {activeTab === 'logs' && logs.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="bento-pill-btn h-8 px-2.5 sm:px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ล้างประวัติ</span>
            </button>
          )}
        </div>
      }
    >
      {/* Tab Switcher */}
      <div className="px-4 sm:px-6 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-border flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('modules')}
          className={`h-8 px-3.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'modules'
              ? 'bento-pill-primary'
              : 'bento-pill-btn text-muted-foreground hover:text-foreground'
          }`}
        >
          <FolderGit2 className="w-4 h-4" />
          <span>Modules บน Drive ({modules.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`h-8 px-3.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'logs'
              ? 'bento-pill-primary'
              : 'bento-pill-btn text-muted-foreground hover:text-foreground'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>ประวัติคำสั่ง ({logs.length})</span>
        </button>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-y-auto sm:overflow-hidden grid grid-cols-1 sm:grid-cols-12 min-w-0 min-h-0">
        {activeTab === 'modules' ? (
          <>
            <div className="sm:col-span-5 min-w-0 border-b sm:border-b-0 sm:border-r border-border overflow-y-auto max-h-48 sm:max-h-none divide-y divide-border/60 p-2 space-y-1">
              {modules.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-medium">
                  {isRefreshing ? 'กำลังดึงข้อมูลโมดูลจาก Drive...' : 'ไม่พบโมดูลใน 00_Project_Manifest.json'}
                </div>
              ) : (
                modules.map((mod, idx) => {
                  const isSelected = selectedModule?.componentId === mod.componentId;
                  return (
                    <button
                      type="button"
                      key={mod.componentId || idx}
                      onClick={() => setSelectedModule(mod)}
                      className={`w-full text-left p-3 rounded-2xl transition-all font-mono text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-500/12 border border-indigo-500/35 text-indigo-700 dark:text-indigo-300 font-bold'
                          : 'hover:bg-muted/60 text-foreground'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="px-2 py-0.5 rounded-full font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                          {mod.componentId}
                        </span>
                        <span className="text-muted-foreground text-[10px]">
                          {mod.updatedAtIso
                            ? new Date(mod.updatedAtIso).toLocaleTimeString('th-TH')
                            : mod.syncedAt
                              ? new Date(mod.syncedAt).toLocaleTimeString('th-TH')
                              : 'SYNCED'}
                        </span>
                      </div>
                      <div className="font-bold text-foreground truncate">
                        {mod.title || mod.name || 'ไม่มีชื่อโมดูล'}
                      </div>
                      {mod.category && (
                        <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                          หมวดหมู่: {mod.category}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="sm:col-span-7 min-w-0 p-4 sm:p-5 overflow-y-auto bg-muted/25 font-mono text-xs space-y-4">
              {selectedModule ? (
                <>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-border min-w-0">
                    <span className="text-[11px] text-muted-foreground font-bold truncate">
                      MODULE SPECIFICATION ({selectedModule.componentId})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedModule)}
                      className="bento-pill-btn h-8 px-3 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก JSON'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs bg-card p-3.5 rounded-2xl border border-border min-w-0">
                    <div>
                      <span className="text-muted-foreground font-medium">Component ID:</span>{' '}
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">{selectedModule.componentId}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium">ชื่อ/Title:</span>{' '}
                      <span className="text-foreground font-bold break-words">{selectedModule.title || selectedModule.name || '-'}</span>
                    </div>
                    {selectedModule.category && (
                      <div>
                        <span className="text-muted-foreground font-medium">หมวดหมู่ (Category):</span>{' '}
                        <span className="text-foreground font-semibold">{selectedModule.category}</span>
                      </div>
                    )}
                    {selectedModule.summary && (
                      <div>
                        <span className="text-muted-foreground font-medium">สรุปการทำงาน:</span>{' '}
                        <span className="text-foreground break-words">{selectedModule.summary}</span>
                      </div>
                    )}
                    {selectedModule.rule && (
                      <div>
                        <span className="text-muted-foreground font-medium">กฎความปลอดภัย (Rule):</span>{' '}
                        <span className="text-amber-700 dark:text-amber-400 font-medium break-words">{selectedModule.rule}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground font-medium">สถานะในระบบ:</span>{' '}
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {selectedModule.status || 'SYNCED_ACTIVE'}
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 text-xs font-bold mb-1.5">
                      <Layers className="w-4 h-4 shrink-0" /> Full Manifest Spec Record (JSON)
                    </div>
                    <pre className="w-full max-w-full p-3.5 rounded-2xl bg-card border border-border text-xs text-foreground overflow-x-auto leading-relaxed">
                      {JSON.stringify(selectedModule, null, 2)}
                    </pre>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-xs font-medium py-8">
                  เลือกโมดูลทางซ้ายเพื่อดูรายละเอียด
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="sm:col-span-5 min-w-0 border-b sm:border-b-0 sm:border-r border-border overflow-y-auto max-h-48 sm:max-h-none divide-y divide-border/60 p-2 space-y-1">
              {logs.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-medium">
                  ยังไม่มีประวัติการส่งคำสั่ง
                  <br />
                  (กดส่งคำสั่งหรือบันทึกขอบเขตงานเพื่อดูผลลัพธ์)
                </div>
              ) : (
                logs.map((log) => {
                  const isSelected = selectedLog?.id === log.id;
                  const isFailed = log.status >= 400 || log.status === 0 || log.response?.success === false;
                  return (
                    <button
                      type="button"
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className={`w-full text-left p-3 rounded-2xl transition-all font-mono text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-500/12 border border-indigo-500/35 text-indigo-700 dark:text-indigo-300 font-bold'
                          : 'hover:bg-muted/60 text-foreground'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold border ${
                            isFailed
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                          }`}
                        >
                          {log.status} {log.method}
                        </span>
                        <span className="text-muted-foreground text-[10px]">{log.timestamp}</span>
                      </div>
                      <div className="font-bold text-foreground truncate">{log.action}</div>
                      <div className="text-[10px] text-muted-foreground truncate mt-0.5">{log.endpoint}</div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="sm:col-span-7 min-w-0 p-4 sm:p-5 overflow-y-auto bg-muted/25 font-mono text-xs space-y-4">
              {selectedLog ? (
                <>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-border min-w-0">
                    <span className="text-[11px] text-muted-foreground font-bold truncate">PAYLOAD DETAIL</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedLog)}
                      className="bento-pill-btn h-8 px-3 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก JSON'}</span>
                    </button>
                  </div>

                  <div className="space-y-1 text-xs min-w-0">
                    <div>
                      <span className="text-muted-foreground font-medium">Action:</span>{' '}
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">{selectedLog.action}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium">Target:</span>{' '}
                      <span className="text-foreground break-all select-all font-semibold">{selectedLog.endpoint}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground font-medium">Latency:</span>{' '}
                      <span className="text-foreground font-bold">{selectedLog.latencyMs}ms</span>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 text-xs font-bold mb-1.5">
                      <ArrowUpRight className="w-4 h-4 shrink-0" /> Outbound Request Body (JSON)
                    </div>
                    <pre className="w-full max-w-full p-3.5 rounded-2xl bg-card border border-border text-xs text-foreground overflow-x-auto leading-relaxed">
                      {JSON.stringify(selectedLog.payload, null, 2)}
                    </pre>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-bold mb-1.5">
                      <ArrowDownLeft className="w-4 h-4 shrink-0" /> Response Acknowledged (HTTP {selectedLog.status})
                    </div>
                    <pre className="w-full max-w-full p-3.5 rounded-2xl bg-card border border-border text-xs text-foreground overflow-x-auto leading-relaxed">
                      {JSON.stringify(selectedLog.response, null, 2)}
                    </pre>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-xs font-medium">
                  เลือกคำสั่งทางซ้ายเพื่อตรวจสอบรายละเอียด
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </ModalShell>
  );
};
