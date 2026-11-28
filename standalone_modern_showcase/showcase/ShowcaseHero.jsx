import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Server, 
  Settings, 
  Activity, 
  FileCheck2, 
  Database,
  Terminal,
  Zap
} from 'lucide-react';
import HighImpactPrimaryButton from '@/components/ui/HighImpactPrimaryButton';
import { sendToUserBackend, getUserBackendConfig } from '@/lib/user-backend-service';
import { toast } from '@/components/ui/toaster';

export default function ShowcaseHero({ onOpenConfigModal, onScrollToSection }) {
  const [isDispatching, setIsDispatching] = useState(false);
  const [lastDispatchedId, setLastDispatchedId] = useState(null);

  const handleHeroPrimaryAction = async () => {
    setIsDispatching(true);
    const config = getUserBackendConfig();

    const payload = {
      action: 'HERO_PRIMARY_ACTION_EXECUTE',
      targetModule: 'NATEE_ENTERPRISE_CORE',
      userIntent: 'START_FULL_PIPELINE',
      sessionSource: 'SHOWCASE_HERO'
    };

    const res = await sendToUserBackend('/api/action/dispatch', payload);
    setIsDispatching(false);

    if (res.success) {
      const actId = res.data?.actionId || `ACT-${Date.now().toString().slice(-6)}`;
      setLastDispatchedId(actId);
      toast.success(
        <div>
          <p className="font-bold">ส่งคำสั่งไปยังระบบหลังบ้านของคุณสำเร็จ!</p>
          <p className="text-xs opacity-90 font-mono">Action Ref: {actId} · เป้าหมาย: {res.targetUrl}</p>
        </div>
      );
      if (onScrollToSection) {
        setTimeout(() => onScrollToSection('pricing'), 800);
      }
    } else {
      toast.error(
        <div>
          <p className="font-bold">เชื่อมต่อไปยังหลังบ้านของคุณไม่สำเร็จ</p>
          <p className="text-xs opacity-90">{res.error}</p>
        </div>
      );
    }
  };

  const currentBackend = getUserBackendConfig();
  const backendLabel = currentBackend.baseUrl || currentBackend.webhookUrl 
    ? (currentBackend.baseUrl || currentBackend.webhookUrl) 
    : 'Local Gateway (/api/action/dispatch)';

  return (
    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8">
      
      {/* Background Radial Glow & Sub-surface Lighting */}
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] sm:w-[1000px] h-[450px] bg-gradient-to-tr from-cyan-600/15 via-blue-600/20 to-indigo-600/15 blur-[120px] rounded-full" />
      <div className="pointer-events-none absolute -top-10 right-10 w-72 h-72 bg-fuchsia-600/10 blur-[90px] rounded-full" />

      <div className="relative z-10 max-w-5xl mx-auto text-center space-y-7">
        
        {/* Backend Connected Indicator Pill */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/80 border border-cyan-500/30 text-xs text-slate-300 backdrop-blur-xl shadow-lg shadow-cyan-950/40">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
          </span>
          <span className="font-mono text-cyan-400 font-bold">หลังบ้านของคุณ:</span>
          <span className="font-mono text-slate-300 truncate max-w-[220px] sm:max-w-xs">{backendLabel}</span>
          <button
            type="button"
            onClick={onOpenConfigModal}
            className="text-cyan-400 hover:text-cyan-300 font-bold underline text-[11px] cursor-pointer ml-1"
          >
            แก้ไข
          </button>
        </div>

        {/* Hero Main Headline */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.12]">
          ระบบบริหารจัดการเอกสารอัจฉริยะ <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
            เชื่อมตรงสู่ระบบหลังบ้านของคุณ
          </span>
        </h1>

        {/* Value Proposition Description */}
        <p className="max-w-3xl mx-auto text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed font-normal">
          ประมวลผลกระบวนการเอกสารสหกรณ์และสินเชื่อ WORK 1 ถึง 9 แบบอัตโนมัติ รักษากฎ <span className="text-cyan-300 font-semibold">Zero-PII</span> พร้อมระบบส่งคำสั่ง <span className="text-indigo-300 font-semibold">Real-time Dispatch</span> ตรงไปยังคลาวด์หรือเซิร์ฟเวอร์ส่วนตัวของคุณทันทีด้วยคลิกเดียว
        </p>

        {/* Action Button Strip with High-Impact Primary Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
          
          {/* THE PROMINENT PRIMARY BUTTON */}
          <HighImpactPrimaryButton
            label="ส่งคำสั่งเริ่มระบบสู่หลังบ้านทันที"
            onClick={handleHeroPrimaryAction}
            isLoading={isDispatching}
            size="lg"
            variant="cyan-indigo"
            className="w-full sm:w-auto"
          />

          {/* Secondary Action: Configure Backend */}
          <button
            type="button"
            onClick={onOpenConfigModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-14 sm:h-16 px-8 rounded-2xl border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800/80 text-slate-200 font-bold text-sm sm:text-base backdrop-blur-xl transition-all duration-200 cursor-pointer shadow-sm hover:border-cyan-500/40"
          >
            <Settings className="h-4 w-4 text-cyan-400" />
            <span>ตั้งค่า URL หลังบ้านของคุณ</span>
          </button>
        </div>

        {/* Quantitative Trust Strip (Clean Typographic Metric Row - No pill clutter) */}
        <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono block">100%</span>
            <span className="text-xs text-slate-400 font-medium">เชื่อมตรงหลังบ้านคุณ</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md">
            <span className="text-2xl sm:text-3xl font-extrabold text-cyan-400 font-mono block">&lt; 0.8s</span>
            <span className="text-xs text-slate-400 font-medium">ความเร็วการส่งคำขอ</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md">
            <span className="text-2xl sm:text-3xl font-extrabold text-indigo-400 font-mono block">9 Stages</span>
            <span className="text-xs text-slate-400 font-medium">WORK 1–9 Pipeline</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono block">Zero-PII</span>
            <span className="text-xs text-slate-400 font-medium">ความปลอดภัยข้อมูลสูงสุด</span>
          </div>
        </div>

      </div>
    </section>
  );
}
