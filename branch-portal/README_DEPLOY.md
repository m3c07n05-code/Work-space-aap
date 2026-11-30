# คู่มือติดตั้งและใช้งาน — CRD Branch Reporting Portal (1-Link LINE-Ready) + CMS-2 Cross-Check Engine

เอกสารหน้าเดียวสำหรับการติดตั้ง **ระบบส่งรายงานประจำเดือน 10 ศูนย์ประสานงาน (FTC)** บน Google Apps Script และการรัน **CMS-2 Cross-Check Engine** (`coord_form_crosscheck.py`)

---

## ส่วนที่ 1: ขั้นตอน Deploy ระบบ Google Apps Script Web App (ทำครั้งเดียว)

### 1. สร้างโปรเจกต์ Google Apps Script และวางไฟล์ทั้ง 4 ไฟล์
1. เปิด [script.google.com](https://script.google.com/) → กด **New Project (โครงการใหม่)** → ตั้งชื่อโปรเจกต์ว่า `CRD_Branch_Reporting_Portal_FTC`
2. วางโค้ดจากโฟลเดอร์ `branch-portal/gas/` ลงในโปรเจกต์ดังนี้:
   - **`Code.gs`**: คัดลอกเนื้อหาจาก `branch-portal/gas/Code.gs` ไปวางทับในไฟล์ `Code.gs`
   - **`Index.html`**: กดปุ่ม `+` (เพิ่มไฟล์) → เลือก **HTML** → ตั้งชื่อว่า `Index` (ไม่ต้องพิมพ์ `.html` ซ้ำ) → วางเนื้อหาจาก `branch-portal/gas/Index.html`
   - **`Styles.html`**: กดปุ่ม `+` → เลือก **HTML** → ตั้งชื่อว่า `Styles` → วางเนื้อหาจาก `branch-portal/gas/Styles.html`
   - **`App.html`**: กดปุ่ม `+` → เลือก **HTML** → ตั้งชื่อว่า `App` → วางเนื้อหาจาก `branch-portal/gas/App.html`
3. กด **Save (Ctrl+S)**

> **อัปเกรดจากเวอร์ชันก่อนหน้า (ฟอร์ม 7 หมวดใหม่):** วางไฟล์ `Code.gs`, `Index.html`, `App.html`, `Styles.html` ทับของเดิม → รัน `setupDatabase()` อีกครั้ง (ข้อมูลเดิมไม่หาย ระบบเพิ่มคอลัมน์ `category_notes_json` ให้อัตโนมัติ) → Deploy → Manage deployments → New version

### 2. รัน `setupDatabase()` ครั้งเดียวเพื่อสร้างฐานข้อมูล Private Google Sheet (5 แท็บ)
1. บนแถบเครื่องมือด้านบนของ Apps Script Editor เลือกฟังก์ชัน **`setupDatabase`** จากเมนู Dropdown
2. กดปุ่ม **Run (เรียกใช้)** → กดอนุญาตสิทธิ์ (Review Permissions → Allow)
3. ระบบจะสร้างไฟล์ Google Sheet ส่วนตัวชื่อ `CRD_Branch_Reporting_Portal_DB` พร้อมผูก `SPREADSHEET_ID` เข้ากับ `ScriptProperties` อัตโนมัติ และสร้าง 5 แท็บมาตรฐาน:
   - `Branches_Master` (ลงทะเบียนครบ 10 ศูนย์ประสานงาน `PK, CB, SK, YST, NK, CM, SR, KK, KJP, NST` + บัญชี `ADMIN` ของผู้รันสคริปต์อัตโนมัติ)
   - `Period_Control` (ควบคุมวันตัดรอบวันที่ 20 และสถานะล็อกงวด `is_locked`)
   - `Submissions_Summary` (สรุปยอดส่งรายงาน 7 หมวดมาตรฐานแยกตามงวดและสาขา)
   - `Submission_Details` (บังคับฟอร์แมต `@` Plain Text บนคอลัมน์ `mem_id` รักษาเลข 0 นำหน้า 5 หลัก เช่น `'00123`)
   - `Audit_Log` (บันทึกประวัติการใช้งานแบบ Zero-PII 100%)
4. *(ทางเลือก)* หากต้องการตั้งรหัส PIN สำรองให้สาขาใด สามารถรันคำสั่ง `setBranchPin('PK', '123456')` ใน Apps Script เพื่อเก็บรหัสแบบ Salted SHA-256 Hash ลงคอลัมน์ `pin_hash` ได้ทันที

### 3. Deploy เป็นลิงก์เดียว (1-Link LINE-Ready)
1. กดปุ่ม **Deploy (ทำให้ใช้งานได้)** มุมขวาบน → เลือก **New deployment (การทำให้ใช้งานได้รายการใหม่)**
2. เลือกประเภท (Select type) เป็น **Web app (เว็บแอป)**
3. ตั้งค่าดังนี้:
   - **Description**: `CRD Branch Reporting Portal v1 (10 FTC Centers)`
   - **Execute as (ดำเนินการในฐานะ)**: **`Me` (ฉัน — เจ้าของบัญชี)**
   - **Who has access (ผู้ที่มีสิทธิ์เข้าถึง)**: **`Anyone` (ทุกคน)** *(เพื่อให้เปิดลิงก์ในแอป LINE ได้ทันทีโดยไม่ติดหน้าต่าง Google OAuth 403 `disallowed_useragent` ส่วนการยืนยันตัวตนจะถูกบังคับด้วยรหัส OTP 6 หลักทางอีเมลของสาขาฝั่งเซิร์ฟเวอร์)*
4. กด **Deploy** → คัดลอกลิงก์ **Web App URL (`/exec`)** เพียงลิงก์เดียวนี้ไปปักหมุดในกลุ่ม LINE ศูนย์ประสานงาน 10 แห่งได้เลย (ทั้งเจ้าหน้าที่สาขาและ Admin ใช้ลิงก์เดียวกัน ระบบแยกหน้าจออัตโนมัติตามสิทธิ์อีเมล)

---

## ส่วนที่ 2: คำสั่ง PowerShell บรรทัดเดียวสำหรับรัน CMS-2 Cross-Check Engine

หลังจาก Admin กดปุ่ม **Download Summary CSV** (`portal_summary_2026-11.csv`) และ **Download Details CSV (CMS-2 Ready)** (`portal_details_2026-11.csv`) จากหน้า Admin Backoffice แล้ว ให้รันคำสั่ง PowerShell บรรทัดเดียวบนเครื่อง **CMS-2** ดังนี้:

### 1. คำสั่งรันตรวจสอบจริงกับฐานข้อมูล `FTCPrg_TK_01.xlsm` (Read-Only 100% + Write-Gate)
```powershell
python .\branch-portal\cms2_crosscheck\coord_form_crosscheck.py --portal-summary "C:\Users\$env:USERNAME\Downloads\portal_summary_2026-11.csv" --portal-details "C:\Users\$env:USERNAME\Downloads\portal_details_2026-11.csv" --master-db "D:\COOP\VIEWREPORT\00_MASTER_SOURCE\FTCPrg_TK_01.xlsm" --report-month "2026-11" --out-dir "C:\Users\$env:USERNAME\OneDrive\CRD PROJECT\AI_OUTPUT\STAGING_WAIT_REVIEW\CROSSCHECK_2026-11"
```

*(หากมีไฟล์ทะเบียนรับเมลจาก `coord_01_gmail_intake.py` สามารถต่อท้ายด้วย `--intake-registry "C:\path\to\intake_registry_2026-11.json"` ได้ทันที)*

### 2. คำสั่งรันโหมดทดสอบสังเคราะห์ในตัว (`--synthetic` · ไม่แตะไฟล์ฐานข้อมูลจริง)
```powershell
python .\branch-portal\cms2_crosscheck\coord_form_crosscheck.py --synthetic --report-month "2026-11" --out-dir "C:\Users\$env:USERNAME\OneDrive\CRD PROJECT\AI_OUTPUT\STAGING_WAIT_REVIEW\CROSSCHECK_2026-11"
```

### ไฟล์ผลลัพธ์ที่ได้ในโฟลเดอร์ `STAGING_WAIT_REVIEW\CROSSCHECK_YYYY-MM\`
1. **`crosscheck_report_YYYY-MM.xlsx`** (4 แท็บมาตรฐาน บังคับ `@` Text บน `Mem_ID` 5 หลัก, `NewLoanID`, `Loan_ID_Detial`):
   - `01_Branch_3Way_Summary` (กระทบยอด 3 ทางครบ 10 ศูนย์ประสานงาน)
   - `02_Focus_05_Termination_Check` (ตรวจสอบหมวด 5.1 พม. vs 5.2 พม.+สัญญาอื่น ระดับรายสัญญา พร้อมป้ายกำกับ `"มีมติพ้น ≠ พ้นจริง (PENDING_ACTUAL_TERMINATION_CHECK)"`)
   - `03_Focus_04_Interest_Check` (ขยายรายการสัญญาสมาชิกหมวด 4 ปรับดอกเบี้ยผิดนัด และ Lookup `S_Data_Loan!I` เทียบ `Ref!BC`)
   - `04_All_Exceptions_Review` (รวมรายการที่ต้องตรวจสอบทั้งหมดในหน้าเดียว)
2. **`crosscheck_summary_zero_pii_YYYY-MM.json`** (สรุปยอดสถิติและจำนวน Flag แบบ Zero-PII 100% พร้อมนำไปแสดงผลบนแดชบอร์ด `CRD WEB`)
