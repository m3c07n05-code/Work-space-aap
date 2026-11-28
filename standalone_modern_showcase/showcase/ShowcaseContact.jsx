import React, { useState } from 'react';
import { 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Mail, 
  Building, 
  User, 
  MessageSquare, 
  Database, 
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import HighImpactPrimaryButton from '../ui/HighImpactPrimaryButton';
import { sendToUserBackend, getUserBackendConfig } from '../../lib/user-backend-service';

export default function ShowcaseContact() {
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    email: '',
    volume: '1,000 - 10,000 รายการ / เดือน',
    message: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(null);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'กรุณาระบุชื่อ-นามสกุล';
    if (!formData.organization.trim()) newErrors.organization = 'กรุณาระบุชื่อหน่วยงานหรือบริษัท';
    if (!formData.email.trim()) {
      newErrors.email = 'กรุณาระบุอีเมลสำหรับติดต่อ';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'รูปแบบอีเมลไม่ถูกต้อง';
    }
    if (!formData.message.trim()) newErrors.message = 'กรุณาระบุรายละเอียดหรือข้อสอบถามเพิ่มเติม';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmissionSuccess(null);

    try {
      const payload = {
        ...formData,
        submittedAt: new Date().toISOString(),
        clientOrigin: window.location.origin
      };

      const response = await sendToUserBackend('/api/contact', payload);

      if (response.ok) {
        setSubmissionSuccess({
          ok: true,
          ticketId: response.data?.ticketId || `INQ-${Math.floor(100000 + Math.random() * 900000)}`,
          targetUrl: response.targetUrl,
          message: response.message || 'ข้อมูลของคุณถูกส่งไปยังระบบหลังบ้านเรียบร้อยแล้ว'
        });
        // Reset form
        setFormData({
          name: '',
          organization: '',
          email: '',
          volume: '1,000 - 10,000 รายการ / เดือน',
          message: ''
        });
      } else {
        setSubmissionSuccess({
          ok: false,
          message: response.message || 'ไม่สามารถส่งข้อมูลไปยังระบบหลังบ้านได้'
        });
      }
    } catch (err) {
      setSubmissionSuccess({
        ok: false,
        message: err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const backendConfig = getUserBackendConfig();

  return (
    <section id="contact" className="relative py-28 bg-[#070a13] border-t border-slate-800/80">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Context & Contact Info */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-cyan-400 mb-3">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              03 / INQUIRY & INTEGRATION
            </div>
            
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              เชื่อมต่อการทำงาน <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400">
                ส่งตรงถึงเซิร์ฟเวอร์ของคุณ
              </span>
            </h2>

            <p className="mt-4 text-slate-400 text-sm sm:text-base leading-relaxed">
              กรอกแบบฟอร์มเพื่อส่งคำขอรับคำปรึกษาทางเทคนิค บัญชีทดสอบ Sandbox หรือการติดตั้ง Private On-Premise 
              ข้อมูลทุกชุดจะถูกเข้ารหัสและส่งเข้า Endpoint หลังบ้านของคุณโดยตรง
            </p>

            {/* Backend target indicator box */}
            <div className="mt-8 p-5 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-mono font-bold text-slate-400">ENDPOINT DESTINATION</div>
                  <div className="text-xs font-semibold text-white truncate max-w-[240px]">
                    {backendConfig.baseUrl || 'Internal Vite Proxy Gateway'}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-slate-800/60 font-mono">
                <div className="flex justify-between">
                  <span>METHOD:</span>
                  <span className="text-cyan-400">POST /api/contact</span>
                </div>
                <div className="flex justify-between">
                  <span>PAYLOAD TYPE:</span>
                  <span className="text-sky-300">application/json</span>
                </div>
                <div className="flex justify-between">
                  <span>SECURITY:</span>
                  <span className="text-emerald-400">TLS 1.3 / Bearer Auth</span>
                </div>
              </div>
            </div>

            {/* Direct support points */}
            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white">การติดตั้งและเชื่อมต่อแบบไร้สะดุด</div>
                  <div className="text-slate-400 text-xs mt-0.5">วิศวกรผู้เชี่ยวชาญพร้อมให้คำแนะนำตั้งแต่วันแรกที่ทดสอบ</div>
                </div>
              </div>

              <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white">ทดสอบในสภาพแวดล้อม Sandbox ฟรี</div>
                  <div className="text-slate-400 text-xs mt-0.5">จำลองการประมวลผล 13 คอลัมน์และ 16 Gates แบบไม่จำกัด</div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7">
            <div className="p-8 sm:p-10 rounded-3xl bg-slate-900/70 border border-slate-800 shadow-2xl shadow-cyan-950/20 backdrop-blur-md">
              
              {submissionSuccess && submissionSuccess.ok ? (
                <div className="py-8 text-center animate-in fade-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">ส่งข้อมูลสำเร็จเรียบร้อย!</h3>
                  <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
                    {submissionSuccess.message}
                  </p>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 max-w-sm mx-auto font-mono text-xs text-left mb-6 space-y-1.5">
                    <div className="text-slate-500">หมายเลขติดตาม (Ticket ID):</div>
                    <div className="text-emerald-400 font-bold text-base">{submissionSuccess.ticketId}</div>
                    <div className="text-slate-500 pt-1 border-t border-slate-900">ปลายทาง:</div>
                    <div className="text-slate-300 truncate">{submissionSuccess.targetUrl}</div>
                  </div>

                  <button
                    onClick={() => setSubmissionSuccess(null)}
                    className="px-6 py-2.5 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
                  >
                    ส่งข้อความหรือคำขออื่นเพิ่มเติม
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                    <h3 className="text-xl font-bold text-white">แบบฟอร์มขอข้อมูลและเชื่อมต่อระบบ</h3>
                    <span className="text-[11px] font-mono text-cyan-400">ENCRYPTED TRANSMISSION</span>
                  </div>

                  {submissionSuccess && !submissionSuccess.ok && (
                    <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/50 text-red-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submissionSuccess.message}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-cyan-400" />
                        ชื่อ - นามสกุล *
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="ดร. สมชาย พัฒนารัตน์"
                        className={`w-full px-4 py-3 rounded-2xl bg-slate-950 border text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all ${
                          errors.name ? 'border-red-500/80 bg-red-950/10' : 'border-slate-800 focus:border-cyan-500'
                        }`}
                      />
                      {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
                    </div>

                    {/* Organization */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-cyan-400" />
                        ชื่อหน่วยงาน / องค์กร *
                      </label>
                      <input
                        type="text"
                        name="organization"
                        value={formData.organization}
                        onChange={handleChange}
                        placeholder="กองส่งเสริมโครงการวิจัย CRD"
                        className={`w-full px-4 py-3 rounded-2xl bg-slate-950 border text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all ${
                          errors.organization ? 'border-red-500/80 bg-red-950/10' : 'border-slate-800 focus:border-cyan-500'
                        }`}
                      />
                      {errors.organization && <p className="mt-1 text-xs text-red-400">{errors.organization}</p>}
                    </div>
                  </div>

                  {/* Work Email */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-cyan-400" />
                      อีเมลสำหรับติดต่อ (Work Email) *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="somchai@crd-center.go.th"
                      className={`w-full px-4 py-3 rounded-2xl bg-slate-950 border text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all ${
                        errors.email ? 'border-red-500/80 bg-red-950/10' : 'border-slate-800 focus:border-cyan-500'
                      }`}
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
                  </div>

                  {/* Processing Volume */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      ปริมาณสัญญารายการที่ประมวลผลโดยประมาณ
                    </label>
                    <select
                      name="volume"
                      value={formData.volume}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                    >
                      <option value="น้อยกว่า 1,000 รายการ / เดือน">น้อยกว่า 1,000 รายการ / เดือน</option>
                      <option value="1,000 - 10,000 รายการ / เดือน">1,000 - 10,000 รายการ / เดือน</option>
                      <option value="10,000 - 100,000 รายการ / เดือน">10,000 - 100,000 รายการ / เดือน</option>
                      <option value="มากกว่า 100,000 รายการ / เดือน (ระดับองค์กรใหญ่)">มากกว่า 100,000 รายการ / เดือน (ระดับองค์กรใหญ่)</option>
                    </select>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                      รายละเอียดหรือสิ่งที่ต้องการปรึกษา *
                    </label>
                    <textarea
                      name="message"
                      rows={4}
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="ต้องการทดสอบระบบคัดกรอง 16 Stop Gates และเชื่อมต่อ Webhook ส่งข้อมูลเข้าฐานข้อมูลภายใน..."
                      className={`w-full px-4 py-3 rounded-2xl bg-slate-950 border text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all resize-none ${
                        errors.message ? 'border-red-500/80 bg-red-950/10' : 'border-slate-800 focus:border-cyan-500'
                      }`}
                    />
                    {errors.message && <p className="mt-1 text-xs text-red-400">{errors.message}</p>}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <HighImpactPrimaryButton
                      type="submit"
                      text="ส่งข้อมูลคำขอเข้าสู่ระบบหลังบ้าน"
                      isLoading={isSubmitting}
                      icon={Send}
                      variant="cyan"
                      size="lg"
                      className="w-full"
                    />
                    <div className="mt-3 text-center text-xs text-slate-500">
                      ข้อมูลจะถูกส่งไปยัง Endpoint: <span className="font-mono text-cyan-400/90">{backendConfig.baseUrl || 'Proxy (/api/contact)'}</span>
                    </div>
                  </div>
                </form>
              )}

            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
