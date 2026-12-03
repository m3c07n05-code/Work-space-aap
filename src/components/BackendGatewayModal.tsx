import React, { useState, useEffect } from 'react';
import { Server, Key, Globe, Check, AlertCircle, RefreshCw, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import {
  backendGateway,
  sanitizeGatewayToken,
} from '../services/backendGateway';
import { GatewayConfig } from '../types';
import { LiquidButton } from './ui/liquid-glass-button';
import { ModalShell } from './ui/modal-shell';

interface BackendGatewayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLogsDrawer: () => void;
}

function normalizeModalConfig(raw: GatewayConfig): GatewayConfig {
  const isSim = Boolean(raw.isSimulationMode);
  return {
    ...raw,
    baseUrl: String(raw.baseUrl || '').trim(),
    apiKey: sanitizeGatewayToken(raw.apiKey, isSim),
  };
}

export const BackendGatewayModal: React.FC<BackendGatewayModalProps> = ({
  isOpen,
  onClose,
  onOpenLogsDrawer,
}) => {
  const [config, setConfig] = useState<GatewayConfig>(() =>
    normalizeModalConfig(backendGateway.getConfig())
  );
  const [showBaseUrl, setShowBaseUrl] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfig(normalizeModalConfig(backendGateway.getConfig()));
      setTestResult(null);
      setIsSaving(false);
      setIsTesting(false);
    }
  }, [isOpen]);

  const buildCleanedConfig = (): GatewayConfig => {
    const isSim = Boolean(config.isSimulationMode);
    const cleanUrl = String(config.baseUrl || '').trim();
    const cleanKey = sanitizeGatewayToken(config.apiKey, isSim);
    return {
      ...config,
      baseUrl: cleanUrl,
      apiKey: cleanKey,
      isSimulationMode: isSim,
    };
  };

  const handleSave = async () => {
    if (isSaving || isTesting) return;
    const cleaned = buildCleanedConfig();
    setConfig(cleaned);
    setTestResult(null);
    backendGateway.updateConfig(cleaned);

    if (cleaned.isSimulationMode) {
      backendGateway.updateConfig({ status: 'simulated' });
      onClose();
      return;
    }

    if (!backendGateway.hasGatewayUrl()) {
      setTestResult({
        success: false,
        message: 'กรุณาวางค่า Gateway URL ในช่อง URL ก่อนเชื่อมต่อ (เก็บเฉพาะใน localStorage)',
        latencyMs: 0,
      });
      return;
    }

    if (!backendGateway.hasGatewayToken()) {
      setTestResult({
        success: false,
        message: 'Fail-Closed Security: กรุณาวางค่า CRD_GATEWAY_TOKEN ในช่อง Token ก่อนเชื่อมต่อ',
        latencyMs: 0,
      });
      return;
    }

    setIsSaving(true);
    try {
      const syncRes = await backendGateway.verifyAndSync();
      if (syncRes.ping.success) {
        onClose();
      } else {
        setTestResult({
          success: false,
          message: syncRes.ping.message,
          latencyMs: syncRes.ping.latencyMs,
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (isSaving || isTesting) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const cleaned = buildCleanedConfig();
      setConfig(cleaned);
      backendGateway.updateConfig(cleaned);
      const syncRes = await backendGateway.verifyAndSync();
      const extraMsg = syncRes.manifestSuccess
        ? ` • ซิงก์ Live Payloads (${syncRes.modulesCount} modules) แล้ว`
        : syncRes.manifestError && syncRes.ping.success
          ? ` • Manifest: ${syncRes.manifestError}`
          : '';
      setTestResult({
        success: syncRes.ping.success,
        message: `${syncRes.ping.message}${extraMsg}`,
        latencyMs: syncRes.ping.latencyMs,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handlePresetSimulator = () => {
    setConfig({
      baseUrl: '',
      webhookEndpoint: '/webhooks/contract-dispatch',
      apiKey: 'SIMULATOR_LOCAL_MODE',
      isSimulationMode: true,
      status: 'simulated',
      latencyMs: 14,
    });
    setTestResult(null);
  };

  const isBusy = isTesting || isSaving;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="ตั้งค่า Google Apps Script Gateway"
      overlayClassName="p-4"
      panelClassName="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
      headerClassName="px-4 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/60 border-b border-border"
      titleArea={
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-500/12 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-xl font-bold font-display text-foreground truncate">
              ตั้งค่า Google Apps Script Gateway
            </h3>
            <p className="text-xs text-muted-foreground truncate">
              เชื่อมต่อปลายทางส่วนตัวเพื่ออัปเดต Manifest และส่งคำสั่งสู่ Drive (เก็บเฉพาะในเบราว์เซอร์)
            </p>
          </div>
        </div>
      }
      footer={
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <LiquidButton
              size="sm"
              onClick={handleTestConnection}
              disabled={isBusy}
              className="flex-1 sm:flex-none text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'กำลังทดสอบ...' : 'ทดสอบ Ping / Sync'}</span>
            </LiquidButton>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogsDrawer();
              }}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer px-2"
            >
              ดู Live Payloads
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="bento-pill-btn h-9 px-4 text-xs font-semibold text-foreground cursor-pointer"
            >
              ยกเลิก
            </button>

            <LiquidButton
              variant="glowing"
              glow={true}
              size="sm"
              disabled={isBusy}
              onClick={handleSave}
              className="text-xs font-bold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'กำลังเชื่อมต่อ...' : 'บันทึกและเชื่อมต่อทันที'}</span>
            </LiquidButton>
          </div>
        </div>
      }
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 min-w-0">
        {/* Simulation Toggle Banner */}
        <div className="p-4 rounded-2xl bg-muted/50 border border-border flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>โหมดจำลองออฟไลน์ (Offline Simulator)</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              ปิดการส่ง HTTP จริงสู่ Google Apps Script และใช้ตัวจำลองสถานะภายในแทน
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={config.isSimulationMode}
              onChange={(e) => {
                const nextSim = e.target.checked;
                setConfig((prev) => ({
                  ...prev,
                  isSimulationMode: nextSim,
                  apiKey: sanitizeGatewayToken(prev.apiKey, nextSim),
                }));
                setTestResult(null);
              }}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
          </label>
        </div>

        {/* Quick Presets (Zero-Secret: No hardcoded GAS URL) */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground font-medium">โหมดด่วน:</span>
          <button
            type="button"
            onClick={handlePresetSimulator}
            className="bento-pill-btn h-8 px-3.5 text-xs font-semibold text-foreground cursor-pointer"
          >
            Internal Simulator
          </button>
        </div>

        {/* Gateway URL (Stored exclusively in localStorage) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-foreground flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Gateway URL (Apps Script Endpoint ส่วนตัว)</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
              Local Browser Only (localStorage)
            </span>
          </label>
          <div className="relative">
            <input
              type={showBaseUrl ? 'text' : 'password'}
              value={config.baseUrl}
              onChange={(e) => setConfig({ ...config, baseUrl: e.target.value.trim() })}
              autoComplete="off"
              spellCheck={false}
              placeholder="วาง Gateway URL ของคุณ (เก็บเฉพาะใน localStorage เครื่องนี้)"
              className="w-full px-4 py-3 rounded-2xl bg-background border border-border text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all pr-10"
            />
            <button
              type="button"
              onClick={() => setShowBaseUrl(!showBaseUrl)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showBaseUrl ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            ปลายทางบันทึกโฟลเดอร์ Drive: <code className="font-bold text-indigo-600 dark:text-indigo-400">AI_Project_Workspace</code> | ไฟล์: <code className="font-bold text-indigo-600 dark:text-indigo-400">00_Project_Manifest.json</code> (ไม่ฝัง URL ในโค้ดสาธารณะ)
          </p>
        </div>

        {/* Secret / CRD_GATEWAY_TOKEN */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-foreground flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Key className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Gateway Token (CRD_GATEWAY_TOKEN · Fail-Closed)</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
              Local Browser Only (localStorage)
            </span>
          </label>
          <div className="relative">
            <input
              type={showApiKey ? 'text' : 'password'}
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value.trim() })}
              autoComplete="off"
              spellCheck={false}
              placeholder="วางค่า CRD_GATEWAY_TOKEN ของคุณ (ตัดช่องว่างให้อัตโนมัติ)"
              className="w-full px-4 py-3 rounded-2xl bg-background border border-border text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all pr-10"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            รหัสยืนยันสิทธิ์ <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400">CRD_GATEWAY_TOKEN</code> ต้องตรงกับ Script Properties บน GAS และเก็บไว้เฉพาะใน <code className="font-mono">localStorage</code> ของเบราว์เซอร์เครื่องนี้เท่านั้น (Zero-Secret 100%)
          </p>
        </div>

        {/* Test Result Message */}
        {testResult && (
          <div
            className={`p-3.5 rounded-2xl border flex items-center gap-2 text-xs font-medium ${
              testResult.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
            }`}
          >
            {testResult.success ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <div className="flex-1">
              <span className="font-bold">{testResult.message}</span>
              {testResult.latencyMs > 0 && (
                <span className="ml-2 font-mono">({testResult.latencyMs}ms)</span>
              )}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
