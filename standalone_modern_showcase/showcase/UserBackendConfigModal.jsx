import React, { useState, useEffect } from 'react';
import { 
  Server, 
  Check, 
  AlertCircle, 
  ExternalLink, 
  Save, 
  RotateCcw, 
  X, 
  Activity, 
  Key, 
  Globe, 
  Send,
  ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { 
  getUserBackendConfig, 
  saveUserBackendConfig, 
  testUserBackendConnection 
} from '@/lib/user-backend-service';

export default function UserBackendConfigModal({ isOpen, onClose }) {
  const [config, setConfig] = useState({
    baseUrl: '',
    webhookUrl: '',
    apiKey: '',
    timeoutMs: 10000
  });

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const current = getUserBackendConfig();
      setConfig({
        baseUrl: current.baseUrl || '',
        webhookUrl: current.webhookUrl || '',
        apiKey: current.apiKey || '',
        timeoutMs: current.timeoutMs || 10000
      });
      setTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    if (e) e.preventDefault();
    saveUserBackendConfig(config);
    toast.success('บันทึกการเชื่อมต่อระบบหลังบ้านของคุณเรียบร้อยแล้ว!');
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
      toast.success('เชื่อมต่อระบบหลังบ้านของคุณสำเร็จ!');
    } else {
      toast.error(`เชื่อมต่อไม่สำเร็จ: ${res.error}`);
    }
  };

  const handleReset = () => {
    setConfig({
      baseUrl: '',
      webhookUrl: '',
      apiKey: '',
      timeoutMs: 10000
    });
    saveUserBackendConfig({
      baseUrl: '',
      webhookUrl: '',
      apiKey: ''
    });
    setTestResult(null);
    toast.info('รีเซ็ตการตั้งค่ากลับเป็นเกตเวย์มาตรฐานของโปรเจกต์');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-card border border-border shadow-2xl rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                ตั้งค่าเชื่อมต่อระบบหลังบ้านของคุณ (Your Custom Backend)
              </h3>
              <p className="text-xs text-muted-foreground">
                กำหนด URL หรือ Webhook เพื่อให้ปุ่มหลักส่งคำสั่งตรงไปยังเซิร์ฟเวอร์ส่วนตัวของคุณ
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl h-8 w-8 p-0 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 text-sm">
          
          <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/20 text-xs text-cyan-600 dark:text-cyan-300 space-y-1">
            <span className="font-bold flex items-center gap-1.5 text-cyan-500">
              <ShieldCheck className="h-4 w-4" /> สิทธิ์การเป็นเจ้าของข้อมูล 100%:
            </span>
            <p className="text-muted-foreground">
              เมื่อคุณระบุ URL หลังบ้าน ข้อมูลฟอร์มติดต่อ (Contact), การเลือกแพ็กเกจ (Pricing), และคำสั่งปุ่มหลักทั้งหมดจะถูกส่ง <code>POST</code> ตรงไปยังเซิร์ฟเวอร์หรือคลาวด์ของคุณทันที
            </p>
          </div>

          {/* Base URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-cyan-500" />
              Custom Backend Base URL (เซิร์ฟเวอร์หลักของคุณ):
            </label>
            <Input
              type="url"
              placeholder="https://api.yourdomain.com หรือ https://your-server.app"
              value={config.baseUrl}
              onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              ระบบจะต่อท้าย Endpoint เช่น <code>/api/contact</code> และ <code>/api/pricing/select-tier</code> อัตโนมัติ
            </p>
          </div>

          {/* Webhook URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5 text-indigo-500" />
              Webhook URL (เฉพาะกิจ หรือ Google Apps Script / Discord / Cloud Function):
            </label>
            <Input
              type="url"
              placeholder="https://script.google.com/macros/s/... หรือ https://hooks.zapier.com/..."
              value={config.webhookUrl}
              onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              หากระบุช่องนี้ คำสั่งทั้งหมดจะถูกยิงไปยัง Webhook นี้โดยตรง (แทน Base URL)
            </p>
          </div>

          {/* API Key / Bearer Token */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-amber-500" />
              API Key / Bearer Token (ถ้ามี):
            </label>
            <Input
              type="password"
              placeholder="Bearer secret_token_xyz หรือ API Key ส่วนตัว"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              className="h-11 rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              จะถูกแนบใน Header <code>Authorization: Bearer &lt;TOKEN&gt;</code> เมื่อส่งคำขอ
            </p>
          </div>

          {/* Test Connection Output */}
          {testResult && (
            <div className={`p-4 rounded-2xl border text-xs font-mono space-y-1 ${
              testResult.success 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}>
              <div className="font-bold flex items-center gap-1.5">
                {testResult.success ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <span>{testResult.success ? 'สถานะ: เชื่อมต่อหลังบ้านสำเร็จ' : 'สถานะ: เชื่อมต่อไม่สำเร็จ'}</span>
              </div>
              <div>เป้าหมาย: <span className="text-slate-300">{testResult.targetUrl}</span></div>
              {testResult.error && <div>ข้อผิดพลาด: <span className="text-rose-300">{testResult.error}</span></div>}
              {testResult.data && <div>ผลตอบรับ: <span className="text-slate-300">{JSON.stringify(testResult.data)}</span></div>}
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
                disabled={isTesting || (!config.baseUrl && !config.webhookUrl)}
                className="rounded-xl h-10 px-4 text-xs font-bold gap-2 border-cyan-500/40 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer disabled:opacity-40"
              >
                <Activity className={`h-4 w-4 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}</span>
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
