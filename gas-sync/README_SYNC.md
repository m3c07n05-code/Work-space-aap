# CRD CMS-2 / OneDrive JSON Auto-Sync (Google Apps Script)

สคริปต์ Google Apps Script (`gas-sync/GasSync.gs`) สำหรับดึงข้อมูล JSON จาก **CMS-2** หรือ **OneDrive** แล้วซิงค์ลงฐานข้อมูล **Google Sheets** อัตโนมัติด้วย **Time-Driven Trigger** (เวลาอ้างอิง `Asia/Bangkok`)

> **Collision-Free Design:** ใช้ชื่อไฟล์ `GasSync.gs` และชื่อฟังก์ชัน `doGetSync(e)`, `doPostSync(e)`, `onOpenSyncMenu()` เพื่อไม่ให้ชนกับ `Code.gs` (`doGet` / `doPost` / `onOpen`) เมื่อนำไปวางร่วมในโปรเจกต์ Google Apps Script ที่มีอยู่แล้ว

---

## 1. โครงสร้างฐานข้อมูล (7 แท็บอัตโนมัติ)
เมื่อรัน `setupSyncDatabase()` ครั้งแรก ระบบจะสร้างหรือเชื่อมกับ `SYNC_SPREADSHEET_ID` ใน `ScriptProperties` และสร้าง 7 แท็บมาตรฐาน:
1. `Sync_Metadata` — เก็บ `source_type`, `schema_version`, `host`, `generated_at`, `payload_hash` (SHA-256 สำหรับข้ามการเขียนซ้ำเมื่อข้อมูลไม่เปลี่ยน)
2. `Works_1_To_9` — สถานะงาน `WORK 1` ถึง `WORK 9`
3. `Branch_Receipt_Status` — สถานะการรับรายงาน 10 ศูนย์ประสานงาน (`report_month|branch_id`)
4. `Folder_Directory_Stats` — สถิติโฟลเดอร์ `reviewHub00`, `folder2026`, `coordinationCenter`
5. `Audit_Aggregate_2569` — ยอดรวมและรายเดือนของ `uncompletedWork2569Aggregate`
6. `Raw_JSON_Records` — ตารางสำรองกรณี JSON ที่ดึงมาเป็นรูปแบบทั่วไป (Array/Object)
7. `Sync_Execution_Log` — ประวัติการรันทุกครั้ง (`TIME_DRIVEN`, `MANUAL`, `WEB_APP`)

---

## 2. การตั้งค่า Script Properties (Zero-Secrets)
ไปที่ **Project Settings → Script Properties** ใน Apps Script Editor แล้วเพิ่มคีย์ตามแหล่งข้อมูลที่ใช้:

### ตัวเลือก A: ดึงจาก CMS-2 (HTTPS JSON Endpoint)
| Property Key | ตัวอย่าง / คำอธิบาย |
| :--- | :--- |
| `SYNC_SOURCE_TYPE` | `CMS2` (หรือ `AUTO` เพื่อลอง CMS-2 ก่อนแล้วสลับไป OneDrive) |
| `CMS2_JSON_URL` | `https://your-cms2-host.example/catalog.json` (บังคับ HTTPS) |
| `CMS2_AUTH_TOKEN` | *(ถ้ามี)* Bearer Token หรือ API Key |
| `CMS2_AUTH_HEADER` | *(ถ้ามี, ค่าเริ่มต้น `Authorization`)* |

### ตัวเลือก B: ดึงจาก OneDrive (Direct / Share Link หรือ Microsoft Graph API)
- **แบบ Share / Direct Link**:
  - `SYNC_SOURCE_TYPE` = `ONEDRIVE`
  - `ONEDRIVE_JSON_URL` = `https://onedrive.live.com/...` (สคริปต์เติม `?download=1` ให้อัตโนมัติ)
- **แบบ Microsoft Graph API (OAuth2)**:
  - `SYNC_SOURCE_TYPE` = `ONEDRIVE`
  - `ONEDRIVE_ITEM_ID` (หรือ `ONEDRIVE_SHARE_URL`)
  - `MS_TENANT_ID` (`common` หรือ Tenant ID)
  - `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_REFRESH_TOKEN`

### การตั้งค่า Trigger & ความปลอดภัยเพิ่มเติม
| Property Key | ค่าเริ่มต้น | คำอธิบาย |
| :--- | :--- | :--- |
| `SYNC_INTERVAL_UNIT` | `MINUTES` | `MINUTES`, `HOURS`, หรือ `DAYS` |
| `SYNC_INTERVAL_VALUE` | `15` | นาที (`1,5,10,15,30`) หรือ ชั่วโมง (`1,2,4,6,8,12`) |
| `SYNC_AT_HOUR` | `8` | ชั่วโมง (`0-23`) กรณีเลือก `DAYS` |
| `CRD_GATEWAY_TOKEN` | *(บังคับหากใช้ `doGetSync`/`doPostSync`)* | โทเคนแบบ Fail-Closed |

---

## 3. ขั้นตอนติดตั้งและเปิดใช้งาน Time-Driven Trigger
1. เปิด [script.google.com](https://script.google.com/) → สร้างโปรเจกต์ใหม่ (หรือเพิ่มไฟล์ใหม่ชื่อ `GasSync` ในโปรเจกต์เดิม) → วางเนื้อหาจาก `gas-sync/GasSync.gs` และตั้งค่า `gas-sync/appsscript.json`
2. *(ทางเลือก)* หาก Deploy แบบ Standalone Web App ให้เพิ่ม wrapper สั้นๆ ในไฟล์หลัก:
   ```javascript
   function doGet(e) { return doGetSync(e); }
   function doPost(e) { return doPostSync(e); }
   ```
   และหากต้องการเมนูบน Google Sheets ให้เพิ่ม `onOpen` ที่เรียก `onOpenSyncMenu()`
3. เลือกฟังก์ชัน **`setupSyncDatabase`** แล้วกด **Run** (อนุญาตสิทธิ์ครั้งแรก)
4. เลือกฟังก์ชัน **`manualSyncNow`** แล้วกด **Run** เพื่อทดสอบดึงข้อมูลและเขียนลงฐานข้อมูล
5. เลือกฟังก์ชัน **`setupTimeDrivenTrigger`** แล้วกด **Run** เพื่อติดตั้ง Time-Driven Trigger อัตโนมัติ (ระบบจะลบ Trigger เก่าที่ซ้ำซ้อนออกให้ก่อนเสมอ)

---

## 4. การทดสอบในเครื่อง (Mock-GAS Test)
```bash
node gas-sync/tests/mock_sync_test.cjs
```
