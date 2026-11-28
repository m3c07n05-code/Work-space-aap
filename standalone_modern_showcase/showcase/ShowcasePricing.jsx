import React, { useState } from 'react';
import { Check, Sparkles, Zap, Shield, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import HighImpactPrimaryButton from '../ui/HighImpactPrimaryButton';
import { sendToUserBackend, getUserBackendConfig } from '../../lib/user-backend-service';

export default function ShowcasePricing() {
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'annual'
  const [loadingTier, setLoadingTier] = useState(null);
  const [dispatchResult, setDispatchResult] = useState(null);

  const plans = [
    {
      id: 'community',
      name: 'Community Developer',
      badge: 'เริ่มต้นใช้งานฟรี',
      description: 'สำหรับนักพัฒนาอิสระและทีมขนาดเล็กที่ต้องการทดสอบการเชื่อมต่อ API',
      priceMonthly: 0,
      priceAnnual: 0,
      period: 'ตลอดชีพ',
      isPopular: false,
      features: [
        'เชื่อมต่อ Webhook หลังบ้านได้ 1 ปลายทาง',
        'จำกัดการยิงคำสั่ง 1,000 ครั้ง / เดือน',
        'ระบบคัดกรอง Stop Gates พื้นฐาน (Gate 01-04)',
        'คู่มือเอกสารและชุมชน Discord',
        'การเข้ารหัส SSL/TLS มาตรฐาน'
      ],
      buttonText: 'เริ่มต้นใช้งานฟรี',
      buttonVariant: 'secondary'
    },
    {
      id: 'professional',
      name: 'Professional Team',
      badge: 'ยอดนิยมสำหรับองค์กร',
      description: 'สำหรับการเชื่อมต่อกระบวนการอัตโนมัติของทีมบริหารและฝ่ายบัญชีเต็มรูปแบบ',
      priceMonthly: 2900,
      priceAnnual: 2320, // 20% discount
      period: 'ต่อเดือน',
      isPopular: true,
      features: [
        'เชื่อมต่อระบบหลังบ้านของคุณแบบไม่จำกัดปลายทาง',
        'ประมวลผลคำสั่งอัตโนมัติสูงสุด 100,000 ครั้ง / เดือน',
        'กลไกตรวจเช็คครบ 16 Stop Gates แบบเรียลไทม์',
        'Dual-Key Ledger Ingestion 13 คอลัมน์อัตโนมัติ',
        'แดชบอร์ดตรวจสอบสถานะและประวัติคำสั่งย้อนหลัง',
        'การสนับสนุนทางอีเมลและโทรศัพท์ระดับพรีเมียม (SLA 4 ชม.)'
      ],
      buttonText: 'ส่งคำสั่งเลือกแพ็กเกจนี้',
      buttonVariant: 'cyan'
    },
    {
      id: 'enterprise',
      name: 'Custom Enterprise',
      badge: 'คลาวด์ส่วนตัว',
      description: 'ติดตั้งบนเซิร์ฟเวอร์ส่วนตัว (On-Premise / Private Cloud) พร้อมความปลอดภัยสูงสุด',
      priceMonthly: 'ติดต่อฝ่ายขาย',
      priceAnnual: 'ติดต่อฝ่ายขาย',
      period: 'กำหนดเอง',
      isPopular: false,
      features: [
        'ติดตั้งบน Infrastructure หรือเซิร์ฟเวอร์ส่วนตัวของคุณ',
        'ไม่จำกัดจำนวนคำสั่งและปริมาณการประมวลผล',
        'Custom Audit Rules & Dedicated Gates',
        'ระบบสิทธิ์ RBAC หลายระดับขั้นสูง',
        'ทีมวิศวกรดูแลเฉพาะรายและกำหนดเวลา SLA 99.99%',
        'สัญญารักษาความลับ NDA & ISO 27001 Certification'
      ],
      buttonText: 'ส่งคำสั่งขอใบเสนอราคา',
      buttonVariant: 'emerald'
    }
  ];

  const handleSelectTier = async (plan) => {
    setLoadingTier(plan.id);
    setDispatchResult(null);

    const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
    const payload = {
      event: 'PLAN_SELECTION_COMMAND',
      tierId: plan.id,
      tierName: plan.name,
      billingCycle,
      effectivePrice: price,
      timestamp: new Date().toISOString()
    };

    try {
      const response = await sendToUserBackend('/api/pricing/select-tier', payload);
      setDispatchResult({
        success: response.ok,
        message: response.message || 'ส่งคำสั่งเลือกแพ็กเกจไปยังระบบหลังบ้านของคุณสำเร็จ',
        data: response.data,
        targetUrl: response.targetUrl,
        planName: plan.name
      });
    } catch (err) {
      setDispatchResult({
        success: false,
        message: err.message || 'ไม่สามารถส่งคำสั่งไปยังระบบหลังบ้านได้',
        planName: plan.name
      });
    } finally {
      setLoadingTier(null);
    }
  };

  const config = getUserBackendConfig();

  return (
    <section id="pricing" className="relative py-28 bg-[#090d1a] border-t border-slate-800/80">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-cyan-400 mb-3">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            02 / PRICING TIERS & PLANS
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
            แผนราคาที่ยืดหยุ่นและโปร่งใส <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400">
              เชื่อมต่อตรงสู่ระบบหลังบ้านทันที
            </span>
          </h2>
          <p className="mt-4 text-slate-400 text-base sm:text-lg">
            เลือกแพ็กเกจที่เหมาะสมกับการดำเนินงาน ทุกปุ่มจะส่งคำสั่งบันทึกการเลือกเข้าสู่ระบบเซิร์ฟเวอร์ของคุณโดยตรง
          </p>

          {/* Billing Toggle */}
          <div className="mt-8 inline-flex items-center p-1 rounded-2xl bg-slate-900 border border-slate-800">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                billingCycle === 'monthly'
                  ? 'bg-slate-800 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              รายเดือน (Monthly)
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`px-5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all duration-200 ${
                billingCycle === 'annual'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              รายปี (Annual)
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 uppercase tracking-wide">
                ลด 20%
              </span>
            </button>
          </div>
        </div>

        {/* Dispatch Feedback Alert */}
        {dispatchResult && (
          <div className={`mb-10 max-w-3xl mx-auto p-4 rounded-2xl border backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-4 duration-300 ${
            dispatchResult.success 
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200' 
              : 'bg-red-950/40 border-red-500/50 text-red-200'
          }`}>
            <div className="flex items-start gap-3">
              {dispatchResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-sm">
                <div className="font-bold flex items-center justify-between">
                  <span>
                    {dispatchResult.success 
                      ? `ส่งคำสั่งเลือกแพ็กเกจ ${dispatchResult.planName} เรียบร้อยแล้ว!` 
                      : `เกิดข้อผิดพลาดในการส่งคำสั่ง (${dispatchResult.planName})`}
                  </span>
                  <button 
                    onClick={() => setDispatchResult(null)}
                    className="text-xs text-slate-400 hover:text-white ml-2"
                  >
                    ปิด
                  </button>
                </div>
                <p className="mt-1 text-xs opacity-90">{dispatchResult.message}</p>
                {dispatchResult.targetUrl && (
                  <div className="mt-2 text-[11px] font-mono text-cyan-300/80">
                    ปลายทาง: {dispatchResult.targetUrl}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan) => {
            const isFeatured = plan.isPopular;
            const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-8 sm:p-10 flex flex-col justify-between transition-all duration-300 ${
                  isFeatured
                    ? 'bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 border-2 border-cyan-500/80 shadow-[0_20px_50px_-10px_rgba(6,182,212,0.25)] lg:-translate-y-3'
                    : 'bg-slate-900/60 border border-slate-800 hover:border-slate-700 shadow-xl'
                }`}
              >
                {/* Popular Glow Highlight & Tag */}
                {isFeatured && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow-lg shadow-cyan-500/30">
                      <Sparkles className="w-3.5 h-3.5 fill-current" />
                      {plan.badge}
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                    {!isFeatured && (
                      <span className="text-xs font-medium text-slate-500">{plan.badge}</span>
                    )}
                  </div>
                  <p className="text-slate-400 text-xs sm:text-sm leading-relaxed mb-6">
                    {plan.description}
                  </p>

                  {/* Price display */}
                  <div className="mb-8 pb-8 border-b border-slate-800">
                    {typeof price === 'number' ? (
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                          ฿{price.toLocaleString()}
                        </span>
                        <span className="text-slate-400 text-sm">
                          / {plan.period}
                        </span>
                      </div>
                    ) : (
                      <div className="text-3xl font-black text-white tracking-tight">
                        {price}
                      </div>
                    )}
                    {billingCycle === 'annual' && typeof plan.priceMonthly === 'number' && plan.priceMonthly > 0 && (
                      <div className="mt-2 text-xs font-mono text-emerald-400">
                        ประหยัด ฿{((plan.priceMonthly * 12) - (plan.priceAnnual * 12)).toLocaleString()} ต่อปี
                      </div>
                    )}
                  </div>

                  {/* Features list */}
                  <div className="space-y-3.5 mb-8">
                    <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                      คุณสมบัติที่รวมในแพ็กเกจ:
                    </div>
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                        <div className={`mt-0.5 rounded-full p-0.5 shrink-0 ${
                          isFeatured ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'
                        }`}>
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Primary Action Button */}
                <div className="pt-4">
                  <HighImpactPrimaryButton
                    text={plan.buttonText}
                    onClick={() => handleSelectTier(plan)}
                    isLoading={loadingTier === plan.id}
                    variant={plan.buttonVariant}
                    icon={isFeatured ? Zap : Shield}
                    size="lg"
                    className="w-full"
                  />
                  <div className="mt-2.5 text-center text-[11px] text-slate-500 font-mono">
                    ส่งข้อมูลผ่าน {config.baseUrl ? 'Custom Server' : 'Vite Proxy Gateway'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Enterprise Bottom Banner */}
        <div className="mt-16 p-8 rounded-3xl bg-slate-900/40 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white">ต้องการข้อกำหนดเฉพาะสำหรับหน่วยงานภาครัฐหรือสถาบันการเงิน?</h4>
              <p className="text-xs text-slate-400 mt-1">
                เรามีแพ็กเกจ On-Premise Air-Gapped และการปรับแต่งกฎเกณฑ์ Stop Gates 100% ตามความต้องการขององค์กรคุณ
              </p>
            </div>
          </div>
          <a
            href="#contact"
            className="px-6 py-3 rounded-2xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-750 border border-slate-700 transition-all shrink-0"
          >
            ติดต่อทีมงานวิศวกรรม
          </a>
        </div>

      </div>
    </section>
  );
}
