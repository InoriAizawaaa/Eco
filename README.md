# EcoScan AI — เว็บเก็บขยะอัจฉริยะ ประเมินด้วย AI แลกคะแนน (HTML / CSS / JS + Supabase Cloud)

เว็บแอปพลิเคชันเก็บขยะอัจฉริยะเขียนด้วย **HTML5 + CSS + Vanilla JavaScript** พร้อม **CLIP Vision AI (ฟรี) / Gemini Vision API**, ระบบล็อกอินแยกสิทธิ์ (**Admin / User**), **ระบบหลังบ้าน**, และรองรับ **ฐานข้อมูลคลาวด์ Supabase ฟรี** เพื่อเก็บข้อมูลรวมศูนย์ทุกเครื่องบน GitHub Pages

## บัญชีเริ่มต้นสำหรับทดสอบ
- **ผู้ดูแลระบบ (Admin — เข้าหลังบ้านได้)**: `admin` / `admin1234`
- **สมาชิกทั่วไป (User)**: `user` / `user1234`

## วิธีเชื่อมต่อฐานข้อมูลคลาวด์ Supabase (เก็บข้อมูลจริง ซิงก์ทุกเครื่อง/มือถือ)
1. สมัครและสร้างโปรเจกต์ฟรีที่ [supabase.com](https://supabase.com)
2. เปิดเมนู **SQL Editor → New query** แล้วคัดลอกคำสั่งทั้งหมดจากไฟล์ `supabase-schema.sql` ไปวางแล้วกด **Run**
3. ไปที่ **Project Settings → API** คัดลอก **Project URL** และ **anon public key**
4. เปิดไฟล์ `supabase-config.js` แล้วใส่ค่าทั้ง 2 ลงไป:
   ```js
   export const SUPABASE_CONFIG = {
     url: 'https://xxxxxxxxxxxx.supabase.co',
     anonKey: 'eyJhbGciOi...',
   };
   ```
5. อัปโหลดไฟล์ทั้งหมดขึ้น GitHub Repo (`index.html`, `styles.css`, `ai-engine.js`, `app.js`, `db.js`, `supabase-config.js`, `supabase-schema.sql`, `README.md`) — ทุกคนที่เข้าเว็บจากคอมหรือมือถือจะเชื่อมต่อและบันทึกข้อมูลลงฐานข้อมูลเดียวกันอัตโนมัติ!

## โครงสร้างไฟล์หลัก
- `index.html` — หน้าเว็บ HTML5 ทั้งหมด
- `styles.css` — CSS และแอนิเมชันสแกน
- `ai-engine.js` — Vision AI (CLIP ฟรี + Gemini Vision API)
- `supabase-config.js` — ไฟล์ใส่ Project URL และ Anon Key ของ Supabase
- `db.js` — ตัวเชื่อมต่อฐานข้อมูล Supabase Cloud
- `supabase-schema.sql` — คำสั่ง SQL สร้างตารางทั้งหมดใน Supabase
- `app.js` — โลจิกแอป ระบบล็อกอิน และระบบหลังบ้าน Admin 6 หมวด
