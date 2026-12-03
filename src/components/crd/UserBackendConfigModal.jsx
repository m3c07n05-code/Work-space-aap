import React, { useState, useEffect } from 'react';
import {
  Server,
  Check,
  AlertCircle,
  Save,
  RotateCcw,
  X,
  Activity,
  Key,
  Globe,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import {
  DEFAULT_GAS_WEB_APP_URL,
  getUserBackendConfig,
  saveUserBackendConfig,
  resetUserBackendConfigToDefault,
  testUserBackendConnection,
} from '@/lib/user-backend-service';

export default function UserBackendConfigModal({ isOpen, onClose }) {
  const [config, setConfig] = useState({
    baseUrl: '',
    webhookUrl: DEFAULT_GAS_WEB_APP_URL,
    apiKey: '',
    timeoutMs: 15000,
  });

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const current = getUserBackendConfig();
      setConfig({
        baseUrl: current.baseUrl || '',
        webhookUrl: current.webhookUrl || DEFAULT_GAS_WEB_APP_URL,
        apiKey: current.apiKey || '',
        timeoutMs: current.timeoutMs || 15000,
      });
      setTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    if (e) e.preventDefault();
    saveUserBackendConfig(config);
    toast.success('บันทึกการเชื่อมต่อระบบหลังบ้านของคุณเรียบร้อยแล้ว');
    onClose();
  };

  const handleTest = async () => {
    saveUserBackendConfig(config);
    setIsTesting(true);
    setTestResult(null);

    const res = await testUserBackendConnection();
    setIsTesting(false);
    setTestResult(res);

    if (res.success) {
      toast.success(`เชื่อมต่อหลังบ้านสำเร็จ (${res.latencyMs}ms)`);
    } else {
      toast.error(`เชื่อมต่อไม่สำเร็จ: ${res.error}`);
    }
  };

  const handleReset = () => {
    const restored = resetUserBackendConfigToDefault();
    setConfig({
      baseUrl: restored?.baseUrl || '',
      webhookUrl: restored?.webhookUrl || DEFAULT_GAS_WEB_APP_URL,
      apiKey: restored?.apiKey || '',
      timeoutMs: restored?.timeoutMs || 15000,
    });
    setTestResult(null);
    toast.info('รีเซ็ตกลับเป็น Google Apps Script Web App URL (/exec) ค่าเริ่มต้นแล้ว');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-[calc(100vw-2rem)] max-w-2xl bg-white/92 dark:bg-slate-900/92 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_24px_64px_rgba(15,23,42,0.18)] rounded-3xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                ตั้งค่า Gateway เชื่อมต่อหลังบ้านของคุณ
              </h3>
              <p className="text-xs text-muted-foreground">
                กำหนด Google Apps Script Web App หรือ REST API เพื่อรับข้อมูลจาก WORK 1–9 อัตโนมัติ
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/20 text-xs text-cyan-700 dark:text-cyan-300 space-y-1">
            <span className="font-bold flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
              <ShieldCheck className="h-4 w-4" /> การเชื่อมต่อ Google Apps Script Web App (/exec) จริง:
            </span>
            <p className="text-muted-foreground leading-relaxed">
              ระบบยกเลิกโหมดจำลอง (<code className="font-mono">no-cors</code> / fake 200) แล้ว โดยจะยิง{' '}
              <code className="font-mono">HTTP POST</code> ไปยัง Web App URL (<code className="font-mono">/exec</code>) ที่ตั้งค่าไว้ และตรวจสอบ JSON ตอบกลับจากเซิร์ฟเวอร์จริง (<code className="font-mono">success === true</code> และ{' '}
              <code className="font-mono">manifestUpdated === true</code>) สำหรับไฟล์{' '}
              <code className="font-mono">00_Project_Manifest.json</code> เท่านั้น
            </p>
          </div>

          {/* Webhook URL (Google Apps Script / Cloud Function) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5 text-emerald-500" />
              Google Apps Script Web App URL (/exec):
            </label>
            <Input
              type="url"
              placeholder="https://script.google.com/macros/s/[GAS_DEPLOYMENT_ID]/exec"
              value={config.webhookUrl}
              onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              ระบุลิงก์ที่ลงท้ายด้วย <code className="font-mono">/exec</code> เพื่อใช้อัปเดตและดึงสถานะ WORK 4 จากไฟล์ <code className="font-mono">00_Project_Manifest.json</code>
            </p>
          </div>

          {/* Base URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-cyan-500" />
              Custom Backend Base URL (กรณีใช้ REST API ส่วนตัว):
            </label>
            <Input
              type="url"
              placeholder="https://api.yourdomain.com"
              value={config.baseUrl}
              onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              ใช้เมื่อไม่ระบุ Webhook URL โดยระบบจะต่อท้ายเส้นทางเช่น{' '}
              <code className="font-mono">/api/action/dispatch</code> และ{' '}
              <code className="font-mono">/api/ping</code>
            </p>
          </div>

          {/* CRD_GATEWAY_TOKEN / API Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-amber-500" />
              CRD_GATEWAY_TOKEN / API Key (Fail-Closed Security):
            </label>
            <Input
              type="password"
              placeholder="ระบุ CRD_GATEWAY_TOKEN ที่ตรงกับ Script Property บน GAS"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              แนบใน Payload <code className="font-mono">token</code> (สำหรับ GAS <code className="font-mono">CRD_GATEWAY_TOKEN</code>) และ Header <code className="font-mono">Authorization: Bearer &lt;TOKEN&gt;</code>
            </p>
          </div>

          {/* Test Connection Output */}
          {testResult && (
            <div
              className={`p-4 rounded-2xl border text-xs font-mono space-y-1.5 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              <div className="font-bold flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  {testResult.success ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                  <span>
                    {testResult.success ? 'สถานะ: เชื่อมต่อหลังบ้านสำเร็จ' : 'สถานะ: เชื่อมต่อไม่สำเร็จ'}
                  </span>
                </span>
                <span className="tabular-nums opacity-80">Latency: {testResult.latencyMs}ms</span>
              </div>
              <div className="truncate">
                เป้าหมาย: <span className="opacity-90">{testResult.targetUrl}</span>
              </div>
              {testResult.error && <div>ข้อผิดพลาด: {testResult.error}</div>}
              {testResult.data && (
                <div className="truncate">ผลตอบรับ: {JSON.stringify(testResult.data)}</div>
              )}
            </div>
          )}

          {/* Footer Controls */}
          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="rounded-xl h-10 px-3 text-xs gap-1.5 border-border hover:bg-muted text-muted-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ล้างการตั้งค่า</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={isTesting}
                className="rounded-xl h-10 px-4 text-xs font-bold gap-2 border-cyan-500/40 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer disabled:opacity-40"
              >
                <Activity className={`h-4 w-4 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'กำลังทดสอบ...' : 'ทดสอบ Ping'}</span>
              </Button>

              <Button
                type="submit"
                size="sm"
                className="rounded-xl h-10 px-5 text-xs font-bold gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>บันทึกการตั้งค่า</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
