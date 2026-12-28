import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Mail, Copy, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const pages = [
  { path: "/", name: "ศูนย์กลางปฏิบัติงาน CRD WEB", desc: "แบนเนอร์ WORK 1–9, แดชบอร์ดภาพรวมสหกรณ์, การ์ดงาน WORK 1–9, พื้นที่ควบคุมงาน 13 คอลัมน์ และ Gemini AI" },
  { path: "/backend", name: "โหมดหลังบ้าน (Backend Control Center)", desc: "ศูนย์ควบคุมระบบหลังบ้านเฉพาะทาง: Unified Back Office Hub 4 หมวดหมู่, Gateway Control Bar, Live Script Runner Studio และ AI Auto-Pipeline" },
  { path: "/work/9", name: "WORK 9 พิมพ์จดหมายเฉพาะราย", desc: "ศูนย์จัดทำจดหมายเฉพาะราย Standalone PM-Only: OtpInput 5 หลัก, เลือกสัญญาเดี่ยว, พรีวิว 3 เอกสาร (A4/ใบนำส่ง/ใบฟ้า EMS A6), และ Pre-Print Gate (Zero-PII)" },
  { path: "/work/1/plan", name: "แผนงาน WORK 1–9", desc: "รายละเอียดขั้นตอน กฎเหล็ก Stop Gates และพิมพ์เขียวปฏิบัติงานแต่ละขั้นตอน" },
  { path: "/about", name: "เกี่ยวกับระบบ CRD WEB", desc: "ข้อมูลระบบ NATEE CRD WEB หลักการ Zero-PII 100% และมาตรฐานงานสารบรรณ" },
  { path: "/site-map", name: "โครงสร้างเว็บ", desc: "หน้านี้ — แผนผังหน้าเว็บทั้งหมดของระบบ CRD WEB" },
];

const buildText = () =>
  [
    "โครงสร้างเว็บ CRD WEB (NATEE)",
    "",
    ...pages.map((p) => `- ${p.name} (${p.path}) : ${p.desc}`),
    "",
    "ส่วนประกอบหลัก: แถบนำทาง LiquidGlassNavbar, แถบสลับกระดานมือถือ FloatingBottomDock, พื้นที่ปฏิบัติการ 3 กระดาน (Front-End / Back-End / Security & Gateway)",
  ].join("\n");

export default function SiteMap() {
  const [copied, setCopied] = useState(false);

  const mailtoHref = `mailto:?subject=${encodeURIComponent("โครงสร้างเว็บ CRD WEB")}&body=${encodeURIComponent(buildText())}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(buildText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="pt-24 pb-16">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-3">
            <Link
              to="/"
              className="text-xs font-semibold text-muted-foreground hover:text-primary inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> กลับหน้าหลัก CRD WEB
            </Link>
          </div>
          <p className="text-primary font-semibold text-sm tracking-wide uppercase">Site Map</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold mt-2">โครงสร้างระบบ CRD WEB</h1>
          <p className="text-muted-foreground text-lg mt-4 max-w-2xl leading-relaxed">
            รวมทุกหน้าในระบบ CRD WEB ไว้ที่เดียว — ปราศจากส่วนร้านค้า/ตะกร้าสินค้า และแยกหน้าโหมดหลังบ้านอย่างชัดเจน
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            <a href={mailtoHref}>
              <Button className="rounded-2xl h-12 px-6 gap-2 cursor-pointer">
                <Mail className="h-4 w-4" /> ส่งโครงสร้างทางอีเมล
              </Button>
            </a>
            <Button variant="outline" className="rounded-2xl h-12 px-6 gap-2 cursor-pointer" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "คัดลอกแล้ว" : "คัดลอกรายการ"}
            </Button>
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-4 mt-12">
          {pages.map((p, i) => (
            <motion.div
              key={p.path}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              className="bg-card p-5 rounded-3xl border border-border/50 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{p.name}</h3>
                <code className="text-xs bg-muted px-2 py-1 rounded-lg text-muted-foreground">{p.path}</code>
              </div>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{p.desc}</p>
              <Link
                to={p.path}
                className="inline-flex items-center gap-1 text-sm text-primary mt-3 hover:gap-2 transition-all"
              >
                เปิดหน้านี้ <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
