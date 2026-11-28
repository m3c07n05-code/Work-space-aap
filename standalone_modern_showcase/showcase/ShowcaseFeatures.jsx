import React from 'react';
import { 
  FileSpreadsheet, 
  ShieldCheck, 
  GitBranch, 
  Terminal, 
  Cpu, 
  Database, 
  CheckCircle2, 
  ArrowUpRight 
} from 'lucide-react';

export default function ShowcaseFeatures() {
  return (
    <section id="features" className="relative py-28 bg-[#070a13] border-t border-slate-800/80">
      {/* Background ambient grid pattern */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)`,
          backgroundSize: '36px 36px'
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-cyan-400 mb-3">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            01 / ARCHITECTURE & CAPABILITIES
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
            ระบบคำนวณและตรวจสอบสัญญา <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400">
              มาตรฐานระดับอุตสาหกรรม
            </span>
          </h2>
          <p className="mt-4 text-slate-400 text-base sm:text-lg leading-relaxed">
            ผสานการอ่านบัญชีแยกประเภทคู่ (Dual-Key Ledger), กลไกคัดกรอง 16 ประตูตรวจสอบ (16 Stop Gates), 
            และการส่งต่อคำสั่งตรงสู่ระบบหลังบ้านของคุณอย่างไร้รอยต่อ
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Large col-span-2 - Dual-Key Ledger Ingestion */}
          <div className="md:col-span-2 relative group rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-cyan-500/40 p-8 sm:p-10 transition-all duration-300 hover:shadow-2xl hover:shadow-cyan-950/40 backdrop-blur-sm overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <FileSpreadsheet className="w-48 h-48 text-cyan-400" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tracking-wider">01 // INGESTION</span>
              </div>

              <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-cyan-300 transition-colors">
                Dual-Key Ledger Ingestion & 13-Column Auto Computation
              </h3>
              <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-xl mb-6">
                รองรับการนำเข้าข้อมูลสัญญาโครงการและบัญชีจัดสรร (Reconciliation Ledger) 
                คำนวณ 13 คอลัมน์ทางบัญชีแบบเรียลไทม์ พร้อมตรวจจับยอดเหลื่อมเวลาและความผิดปกติทางตัวเลขในเสี้ยววินาที
              </p>

              {/* Data metric preview box */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 font-mono text-xs mb-4">
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">VERIFICATION SPEED</div>
                  <div className="text-cyan-400 font-bold text-sm mt-0.5">&lt; 120 ms</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">ACCURACY RATE</div>
                  <div className="text-emerald-400 font-bold text-sm mt-0.5">99.98%</div>
                </div>
                <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">PARALLEL JOBS</div>
                  <div className="text-sky-300 font-bold text-sm mt-0.5">500+ / sec</div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 pt-4 border-t border-slate-800/60">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              <span>ซิงค์ตรงกับโครงสร้างบัญชีหลัก CRD Center และฐานข้อมูลเป้าหมาย</span>
            </div>
          </div>

          {/* Card 2: col-span-1 - 16 Stop Gates Compliance */}
          <div className="relative group rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 p-8 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-950/40 backdrop-blur-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tracking-wider">02 // GATES</span>
              </div>

              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-emerald-300 transition-colors">
                16 Stop Gates & Compliance Audit
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                ระบบกรอง 16 ประตูตรวจสอบความถูกต้อง ป้องกันรายการเบิกจ่ายซ้ำ การส่งข้อมูลผิดโครงการ 
                และตรวจสอบเงื่อนไขทางระเบียบล่วงหน้าก่อนอนุมัติ
              </p>

              <ul className="space-y-2 text-xs text-slate-300 font-mono">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  GATE 01-04: Schema & Structure
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  GATE 05-10: Budgetary Caps
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  GATE 11-16: Dual Signature & Audit
                </li>
              </ul>
            </div>

            <div className="pt-6 border-t border-slate-800/60 text-xs text-slate-400 flex items-center justify-between">
              <span>มาตรฐาน ISO/CRD Compliance</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
            </div>
          </div>

          {/* Card 3: col-span-1 - Timeline Hierarchy */}
          <div className="relative group rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 p-8 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-950/40 backdrop-blur-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <GitBranch className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tracking-wider">03 // TIMELINE</span>
              </div>

              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-indigo-300 transition-colors">
                Contract Hierarchy Sequencer
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">
                จัดลำดับความสัมพันธ์ของสัญญาหลัก สัญญาย่อย และข้อตกลงแก้ไขเพิ่มเติม (Addendum) 
                ติดตามไทม์ไลน์และกำหนดเวลาส่งมอบอัตโนมัติ
              </p>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-400 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">PARENT CONTRACT:</span>
                  <span className="text-indigo-400 font-bold">CRD-2026-HQ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">DEPENDENCIES:</span>
                  <span className="text-slate-300">8 Sub-Orders</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">AUTO RECALC:</span>
                  <span className="text-emerald-400">ACTIVE</span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-800/60 text-xs text-slate-400 flex items-center justify-between">
              <span>Live Timeline Dependency Engine</span>
              <ArrowUpRight className="w-4 h-4 text-indigo-400" />
            </div>
          </div>

          {/* Card 4: col-span-2 - User Backend Direct Dispatch */}
          <div className="md:col-span-2 relative group rounded-3xl bg-slate-900/60 border border-slate-800 hover:border-sky-500/40 p-8 sm:p-10 transition-all duration-300 hover:shadow-2xl hover:shadow-sky-950/40 backdrop-blur-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                  <Terminal className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 tracking-wider">04 // DISPATCH</span>
              </div>

              <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-sky-300 transition-colors">
                Native Webhook & Backend Dispatch Gateway
              </h3>
              <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-xl mb-6">
                ส่งคำสั่งและข้อมูลผลลัพธ์การประมวลผลตรงเข้าสู่ระบบเซิร์ฟเวอร์หรือคลาวด์ของคุณได้ทันที 
                ด้วย REST API และ Webhook พร้อมการเข้ารหัสความปลอดภัยระดับ SHA-256
              </p>

              {/* Code snippet visualization */}
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-4 font-mono text-xs overflow-x-auto text-slate-300">
                <div className="flex items-center justify-between text-slate-500 pb-2 mb-2 border-b border-slate-800 text-[11px]">
                  <span>POST /api/action/dispatch - JSON Payload</span>
                  <span className="text-emerald-400">READY</span>
                </div>
                <div className="text-cyan-400 font-semibold">{`// Auto-transmitted payload to your backend`}</div>
                <div>{`{`}</div>
                <div className="pl-4"><span className="text-sky-300">"action"</span>: <span className="text-amber-300">"EXECUTE_WORKFLOW"</span>,</div>
                <div className="pl-4"><span className="text-sky-300">"source"</span>: <span className="text-amber-300">"ModernDarkShowcase"</span>,</div>
                <div className="pl-4"><span className="text-sky-300">"targetUrl"</span>: <span className="text-emerald-300">"user-backend.custom/webhook"</span>,</div>
                <div className="pl-4"><span className="text-sky-300">"timestamp"</span>: <span className="text-purple-300">1773051537000</span></div>
                <div>{`}`}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-6 border-t border-slate-800/60 text-xs text-slate-400">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>รองรับ Python, Node.js, Go, PHP, หรือ Cloudflare Worker ของคุณ</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
