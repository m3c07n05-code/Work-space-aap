> **[PARKED / STANDALONE REFERENCE TEMPLATE]**  
> โฟลเดอร์นี้เป็นแม่แบบ Dark Mode แยกอิสระ ไม่ได้ถูก import หรือคอมไพล์ในแอปหลัก **CRD WEB (`m3c07n05-code/Work-space-aap` · `main`)** เก็บไว้เพื่อการอ้างอิงเท่านั้น

# Modern Dark Mode Showcase & User Backend Gateway

ชุดโค้ดสำหรับนำไปสร้างโปรเจกต์ใหม่ (Standalone Project) หรือรันแยกต่างหาก:

## โครงสร้างไฟล์
1. `HighImpactPrimaryButton.jsx`: ปุ่มหลักดีไซน์นูนมน สีโดดเด่น เงาลึกหลายชั้น (Cyan gradient, rounded-2xl, deep drop shadow)
2. `user-backend-service.js`: โมดูลส่งคำสั่งและข้อมูล Payload เข้าสู่ระบบหลังบ้านของผู้ใช้ (REST API / Webhook)
3. `showcase/ShowcaseHero.jsx`: ส่วนหัว Hero Section คอนทราสต์สูง แสดงสถิติและสถานะการเชื่อมต่อหลังบ้าน
4. `showcase/ShowcaseFeatures.jsx`: Bento Grid นำเสนอ 4 ฟีเจอร์หลัก (Dual-Key Ledger, 16 Stop Gates, Timeline Sequencer, Dispatch Gateway)
5. `showcase/ShowcasePricing.jsx`: ตารางราคา 3 แผน พร้อมสลับรายเดือน/รายปี และปุ่มส่งคำสั่งเลือกแพ็กเกจ
6. `showcase/ShowcaseContact.jsx`: ฟอร์มติดต่อแบบ Dark Mode ตรวจสอบข้อมูลเรียลไทม์ และส่งคำขอเข้าหลังบ้าน
7. `showcase/UserBackendConfigModal.jsx`: หน้าต่างโมดอลสำหรับตั้งค่า URL หลังบ้านของผู้ใช้ (Base URL, Webhook, API Key)
8. `ModernShowcasePage.jsx`: หน้าหลักที่ประกอบทั้ง 4 ส่วนเข้าด้วยกัน

## วิธีนำไปรันในโปรเจกต์ใหม่บน AI Studio:
1. สร้างโปรเจกต์ใหม่ใน AI Studio Build (คลิกสร้างแอพใหม่)
2. พิมพ์คำสั่งสั่ง AI ในโปรเจกต์ใหม่ว่า:
   > "สร้างหน้าเว็บ Modern Dark Mode มี Hero Section, ตารางราคา Pricing Cards, ฟีเจอร์ Features Bento Grid, และฟอร์มติดต่อ Contact Form โดยมี Primary Button สีโดดเด่นเงาเข้มมุมมน และผูกโค้ดส่งคำสั่งเข้าสู่ระบบหลังบ้านของผู้ใช้ (Base URL / Webhook Gateway)"
