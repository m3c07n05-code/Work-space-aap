> **[PARKED / HISTORICAL REFERENCE ONLY — DO NOT USE AS ACTIVE SPEC]**  
> เอกสารฉบับนี้เป็นผังโครงสร้างยุคเก่า (`Nexora V2`, ต.ค. 2026) ของระบบเดิมก่อนการรวมศูนย์และปรับสถาปัตยกรรม  
> **Active Canonical Repository**: `m3c07n05-code/Work-space-aap` (`branch: main`) · ดูสถานะจริงล่าสุดใน `STATUS.md`, `CHANGELOG.md` และ `PendulumWipeHero` (`src/components/ui/pendulum-wipe-hero.tsx` + `src/components/gateway/CrdCategoryWorkspace.tsx`)

# โครงสร้างและสถาปัตยกรรมเว็บไซต์ Nexora CRD Center Platform (V2)

**วันเวลาที่จัดทำเอกสาร**: 2026-10-23 03:00:00 Asia/Bangkok (GMT+7)  
**โปรโตคอลการกำกับดูแล**: CRD-SYNC-20261019  
**เทคโนโลยีหลัก**: React 19, Vite 6, Tailwind CSS v4, Lucide React, Framer Motion, Firebase Auth, Google Drive v3 REST API  
**ผู้พัฒนาและดูแลระบบ**: นธี อย่างเจริญ (Natee Yangcharoen) & CRD Center Operational Engine  

> ⚠️ **ข้อควรทราบสำคัญสำหรับการกู้คืน / ย้ายไปยัง Google AI Studio บัญชีใหม่ (Gemini Pro)**:
> - ไฟล์นี้ (`PROJECT_STRUCTURE.md` หรือ `โครงสร้างโครงการ.md`) เป็นเพียง **ผังโครงสร้างและสารบัญรายชื่อไฟล์** ไม่ใช่โค้ด JSX หรือภาพ Artwork
> - หากนำไฟล์นี้เพียงไฟล์เดียวไปแนบให้ AI ตัวใหม่ AI จะอ่านแค่ชื่อหัวข้อและ **จินตนาการเขียนโค้ดขึ้นมาใหม่เองทั้งหมด** ทำให้ได้หน้าเว็บแบบอื่นที่ไม่เหมือนต้นแบบ
> - **วิธีทำซ้ำให้เหมือนเดิม 100%**: ต้องใช้ไฟล์ซอร์สโค้ดและแอสเซทตัวเต็ม `Nexora-CRD-Web-Source-Code.zip` ที่ดาวน์โหลดจากระบบ (หรือแตกไฟล์ใส่โปรเจกต์ใหม่) แล้วสั่ง AI ว่า:  
>   *"นี่คือไฟล์ซอร์สโค้ดของ Nexora CRD Center ให้แตกไฟล์ ZIP นี้และแทนที่โค้ดลงในโปรเจกต์ให้ครบถ้วน รัน npm install / compile ให้เหมือนต้นแบบ 100% ห้ามออกแบบโครงสร้างหรือดีไซน์ใหม่"*

---

## 1. แผนผังโครงสร้างโฟลเดอร์และไฟล์ทั้งหมด (Project Directory Tree)

```text
/ (workspace root)
├── AGENTS.md                                # หลักการทำงาน คำสั่ง และระเบียบปฏิบัติการ Agent
├── AUDIT_REPORT_CRD_WORK_SYSTEM.md          # รายงานการตรวจสอบระบบงาน CRD
├── CHANGELOG.md                             # บันทึกประวัติการเปลี่ยนแปลงตามเวลา Asia/Bangkok
├── ISSUE_57_GOOGLE_AI_HANDOFF.md            # บันทึกส่งมอบงานฉบับสมบูรณ์ Issue #57
├── PLAN.md                                  # แผนการพัฒนาและสถาปัตยกรรม
├── PROJECT_STRUCTURE.md                     # ผังโครงสร้างและสถาปัตยกรรมระบบฉบับนี้
├── STATUS.md                                # บันทึกสถานะการตรวจเทียบข้อกำหนด (Requirements Matrix)
├── TASK_STATUS_NUMBERED.md                  # สรุปขั้นตอนงานตามลำดับหมายเลข
├── firebase-applet-config.json              # การตั้งค่า Firebase Applet และ OAuth Client
├── index.html                               # Entry HTML จุดเริ่มต้นของแอปพลิเคชัน
├── metadata.json                            # เมตาดาต้าและสิทธิ์ของแอปพลิเคชัน
├── package.json                             # รายการ Dependencies และ Scripts ของ Node.js
├── tsconfig.json                            # การตั้งค่า TypeScript Compiler
├── vite.config.ts                           # การตั้งค่า Vite 6, Tailwind v4 และ Export Middleware Plugin
│
├── public/                                  # ไฟล์ Static Assets ที่เข้าถึงได้โดยตรง
│   └── assets/
│       └── aistudio/
│           ├── ChatGPT_Image_22...png       # ภาพต้นแบบลายเส้นมังงะคอมมิคคู่มือการทำงาน
│           ├── Gemini_Generated_Image...jpg # ภาพต้นแบบแสงสะท้อนนีออนโลโก้
│           ├── image_df44142a.png           # ภาพอ้างอิงโลโก้
│           ├── natee_logo_clean.png         # โลโก้ Natee PNG แท้ โปร่งใส คมชัดสูง
│           └── natee_transparent_v1.png     # ไฟล์โลโก้ตัดขอบแบบโปร่งใส
│
├── src/                                     # ซอร์สโค้ดหลักของแอปพลิเคชัน
│   ├── main.tsx                             # จุดเริ่มต้นการ Render ของ React 19
│   ├── App.jsx                              # การกำหนดเส้นทางหน้าเว็บ (Routing) ด้วย React Router v7
│   ├── index.css                            # นำเข้า Tailwind CSS v4 และการตั้งค่าสีธีมระดับ Global
│   │
│   ├── assets/
│   │   └── images/                          # ชุดภาพการ์ตูนอนิเมะคอมมิค 9 ขั้นตอน
│   │       ├── work1_anime_intake_*.jpg     # WORK 1: รับเรื่อง / ตรวจสอบ
│   │       ├── work2_anime_data_prep_*.jpg  # WORK 2: จัดเตรียมข้อมูล
│   │       ├── work3_anime_doc_create_*.jpg # WORK 3: สร้างร่างเอกสาร
│   │       ├── work4_anime_audit_verify_*.jpg# WORK 4: ตรวจสอบ & Audit
│   │       ├── work5_anime_pause_hold_*.jpg # WORK 5: พักเรื่อง / ชะลอ
│   │       ├── work6_anime_checklist_doc_*.jpg# WORK 6: Checklist ตรวจทาน
│   │       ├── work7_anime_send_forward_*.jpg# WORK 7: ส่งเรื่องต่อ
│   │       ├── work8_anime_tracking_status_*.jpg# WORK 8: ติดตามสถานะ
│   │       └── work9_anime_archive_close_*.jpg# WORK 9: ปิดงาน / จัดเก็บ
│   │
│   ├── components/
│   │   ├── cart/
│   │   │   └── CartDrawer.jsx               # แถบลิ้นชักด้านข้างสำหรับจัดการตะกร้าสินค้า
│   │   ├── common/
│   │   │   └── NateeLogo.jsx                # โลโก้ 3D Crystal Glassmorphism แสงปริซึมและประกายดาว
│   │   ├── crd/
│   │   │   ├── WorkProcessSection.jsx       # เซกชันกระบวนการ WORK 1–9 บนหน้าแรกพร้อมตารางและปุ่ม Export
│   │   │   └── WorkWindowModal.jsx          # หน้าต่าง Pop-up แสดงรายละเอียดขั้นตอน ป้ายการ์ตูน และการจัดการ
│   │   ├── drive/
│   │   │   └── GoogleDriveExportModal.jsx   # หน้าต่างส่งออกและสำรองโค้ดและโครงสร้างไปยัง Google Drive
│   │   ├── home/
│   │   │   ├── HeroCarousel.jsx             # สไลด์แบนเนอร์หลักพร้อมตัวหมุนสลับงาน WORK 1–9
│   │   │   ├── CollectionsGrid.jsx          # กริดแสดงหมวดหมู่คอลเลกชัน
│   │   │   ├── EditorialBento.jsx           # การจัดวาง Bento Box ไฮไลต์ฟีเจอร์เด่น
│   │   │   ├── FeaturesStrip.jsx            # แถบแสดงจุดเด่นระบบ (ความเร็ว ความปลอดภัย คลาวด์)
│   │   │   ├── HomeMarqueeStats.jsx         # สถิติและแถบข้อความวิ่ง Marquee
│   │   │   ├── PremiumProductGrid.jsx       # กริดแสดงสินค้าและบัตรผ่านระดับพรีเมียม
│   │   │   ├── PromoSection.jsx             # แบนเนอร์โปรโมชันและข้อเสนอพิเศษ
│   │   │   └── TestimonialsSection.jsx      # ส่วนเสียงตอบรับและความคิดเห็นผู้ใช้งาน
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx                # โครงสร้างหลัก (Navbar, Outlet, Footer, Modals)
│   │   │   ├── Footer.jsx                   # ส่วนท้ายเว็บพร้อมลิงก์สำรอง Google Drive และลิขสิทธิ์
│   │   │   └── Navbar.jsx                   # แถบนำทางด้านบน โลโก้ Natee ปุ่มลัด WORK 1-9 และคลาวด์
│   │   ├── products/
│   │   │   ├── ProductCard.jsx              # การ์ดแสดงรายการสินค้า/งาน
│   │   │   └── ProductCarousel.jsx          # สไลด์แสดงสินค้าที่เกี่ยวข้อง
│   │   ├── search/
│   │   │   └── SearchOverlay.jsx            # หน้าต่างค้นหาข้อมูลแบบเต็มหน้าจอพร้อม Glass Folder Cards
│   │   └── ui/                              # ชุด UI Components
│   │       ├── badge.jsx                    # ป้ายสถานะ
│   │       ├── button.jsx                   # ปุ่มกดมาตรฐาน
│   │       ├── glass-folder-cards.tsx       # การ์ดโฟลเดอร์กระจกใส Glassmorphism 3 มิติ
│   │       ├── input.jsx                    # กล่องข้อความกรอกข้อมูล
│   │       ├── label.jsx                    # ป้ายข้อความฟอร์ม
│   │       ├── radio-group.jsx              # ตัวเลือกแบบ Radio
│   │       ├── select.jsx                   # เมนูเลือกแบบ Dropdown
│   │       ├── separator.jsx                # เส้นคั่นแบ่งสัดส่วน
│   │       ├── sheet.jsx                    # แผ่นโมดอลเปิดจากด้านข้าง
│   │       ├── tabs.jsx                     # แท็บสลับหน้าจอ
│   │       ├── toaster.jsx                  # ระบบแจ้งเตือนข้อความป๊อปอัป (Toast Notifications)
│   │       └── use-toast.jsx                # Hook จัดการคิวแจ้งเตือน
│   │
│   ├── lib/                                 # คลังฟังก์ชันและจัดการ State
│   │   ├── crd-work-store.js                # จัดการสถานะ WORK 1–9 ข้อมูลจำลอง และการเปิดปิดโมดอล
│   │   ├── drive-store.js                   # Hook และ Store ควบคุมการเปิดปิดหน้าต่าง Google Drive Backup
│   │   ├── google-drive.js                  # เชื่อมต่อ Google Drive v3 REST API และ Firebase Auth
│   │   ├── logo-store.js                    # จัดการธีมโหมดของโลโก้ Natee (Crystal Glass / Neon / Transparent)
│   │   ├── project-bundler.js               # รวมไฟล์ทั้งโปรเจกต์ สร้าง ZIP และอัปโหลดไปยัง Google Drive
│   │   ├── query-client.js                  # การตั้งค่า TanStack React Query Client
│   │   ├── store.js                         # ฐานข้อมูล PRODUCTS (WORK 1–9) และระบบตะกร้าสินค้า
│   │   └── utils.js                         # ฟังก์ชันอรรถประโยชน์รวมคลาส (clsx + tailwind-merge)
│   │
│   └── pages/                               # หน้าเว็บตาม URL Routes
│       ├── About.jsx                        # หน้าเกี่ยวกับ CRD Center และวิสัยทัศน์
│       ├── Account.jsx                      # หน้าบัญชีผู้ใช้ คำร้อง ประวัติ และตัวเลือก Google Drive
│       ├── Cart.jsx                         # หน้าตรวจสอบรายการในตะกร้า
│       ├── Checkout.jsx                     # หน้าดำเนินการชำระเงินและยืนยันคำสั่ง
│       ├── Collections.jsx                  # หน้าคอลเลกชันแยกตามหมวดหมู่
│       ├── Deals.jsx                        # หน้าข้อเสนอพิเศษและบัตรผ่าน
│       ├── Home.jsx                         # หน้าแรก (Hero, CRD Work Section, Bento, Grid)
│       ├── ProductDetail.jsx                # หน้าแสดงรายละเอียดของงาน/สินค้า
│       ├── Shop.jsx                         # หน้ารวมงานและอีเวนต์พร้อมระบบค้นหาและกรอง
│       ├── SiteMap.jsx                      # หน้าแผนผังเว็บไซต์
│       └── Wishlist.jsx                     # หน้ารายการงานที่บันทึกไว้เป็นรายการโปรด
```

---

## 2. ขั้นตอนการนำขึ้น Google Drive (Google Drive Integration Workflow)

1. **การขอสิทธิ์ (OAuth Consent)**:
   - ผ่านการยืนยันสิทธิ์ OAuth Scope: `https://www.googleapis.com/auth/drive.file`
   - รหัสโครงการ: `gen-lang-client-0743616737`
2. **การทำงานของปุ่ม Google Drive ในหน้าเว็บ**:
   - ผู้ใช้สามารถกดปุ่มไอคอนก้อนเมฆ (Cloud) บน Navbar, ปุ่ม `[สำรอง Google Drive]` ในส่วน WORK 1-9, ในหน้า Account หรือ Footer
   - ระบบจะเปิดหน้าต่าง `GoogleDriveExportModal`
   - หากยังไม่ได้ล็อกอิน จะแสดงปุ่ม "ลงชื่อเข้าใช้ด้วย Google (Sign in with Google)" มาตรฐาน
   - มีระบบถามยืนยันผู้ใช้ (User Confirmation Dialog) ก่อนสร้างไฟล์ในไดรฟ์อย่างปลอดภัย
   - ระบบจะสร้างโฟลเดอร์ชื่อ **"Nexora-CRD-Center-Codebase-Backup"** ใน Google Drive
   - อัปโหลดเอกสาร **PROJECT_STRUCTURE.md** สำหรับเปิดอ่านผังได้ทันทีบน Drive
   - อัปโหลดไฟล์ **Nexora-CRD-Web-Source-Code.zip** บรรจุซอร์สโค้ดทั้งระบบ
   - แสดงลิงก์ตรงให้ผู้ใช้สามารถคลิกเปิดโฟลเดอร์ใน Google Drive ได้ทันที

---

## 3. วิธีการนำโค้ดไปรันต่อในเครื่องคอมพิวเตอร์ของคุณ

1. แตกไฟล์ ZIP ที่ได้จาก Google Drive
2. ติดตั้งโมดูลด้วย:
   ```bash
   npm install
   ```
3. เริ่มต้นระบบทดสอบ (Dev Server):
   ```bash
   npm run dev
   ```
   เปิดเบราว์เซอร์ที่ `http://localhost:3000`
4. ทำการ Build สำหรับ Production:
   ```bash
   npm run build
   ```
