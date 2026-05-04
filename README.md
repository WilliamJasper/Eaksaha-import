# EAKSAHA Stock Import System

ระบบนำเข้าข้อมูลสต็อก/ยอดขายจาก Excel ลง SQL Server พร้อมหน้า Dashboard และส่งออก PDF  
สถาปัตยกรรมหลัก:
- Frontend: React + Vite
- Backend: FastAPI + SQLAlchemy
- Database: Microsoft SQL Server (`eaksaha_inventory`)

## 1) โครงสร้างโปรเจกต์

- `frontend/` - หน้าเว็บผู้ใช้และ Dashboard
- `backend/` - API, model, logic นำเข้าข้อมูล Excel
- `backend/bootstrap_db.py` - สคริปต์ bootstrap ฐานข้อมูล (สร้าง DB/ตาราง/ตรวจ schema)
- `database_setup.sql` - สคริปต์เก่า (ไม่ใช่ flow หลักของระบบปัจจุบัน)

## 2) สิ่งที่ต้องมีในเครื่อง

- Python 3.10+ (แนะนำ 3.11 หรือใหม่กว่า)
- Node.js 18+ และ npm
- SQL Server (เช่น SQL Server Express)
- ODBC Driver 17 for SQL Server

## 3) ตั้งค่าฐานข้อมูล

ระบบนี้ใช้ฐานข้อมูลชื่อ `eaksaha_inventory` เป็นหลัก  
ค่า default ของ backend:
- `DB_SERVER = LAPTOP-2CN8L0R4\SQLEXPRESS`
- `DB_NAME = eaksaha_inventory`
- `Trusted_Connection=yes`

สามารถ override ได้ด้วย Environment Variables:
- `DB_SERVER`
- `DB_NAME`
- `DB_DRIVER`

ตัวอย่าง (PowerShell):

```powershell
$env:DB_SERVER="LAPTOP-2CN8L0R4\SQLEXPRESS"
$env:DB_NAME="eaksaha_inventory"
$env:DB_DRIVER="ODBC Driver 17 for SQL Server"
```

## 4) ติดตั้งและรัน Backend

```powershell
cd backend
pip install -r requirements.txt
python main.py
```

Backend จะรันที่ `http://localhost:8000`

## 5) ติดตั้งและรัน Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend จะรันที่ `http://localhost:5173`

## 6) Bootstrap ฐานข้อมูล (แนะนำให้รันครั้งแรก)

จากโฟลเดอร์ `backend`:

```powershell
python bootstrap_db.py
```

สคริปต์จะทำงานตามลำดับนี้:
1. เช็กว่ามี DB `eaksaha_inventory` หรือยัง
2. ถ้ายังไม่มีจะสร้าง DB อัตโนมัติ
3. สร้างตารางตาม `models.py` ด้วย `create_all`
4. ตรวจสอบว่า table/column ใน DB ตรงกับ model หรือไม่
5. แสดงผล `[OK]`, `[INFO]`, `[ERROR]` เพื่อบอกสถานะ

> หมายเหตุ: `create_all` จะสร้างเฉพาะสิ่งที่ยังไม่มี ไม่ใช่ migration เต็มรูปแบบ

## 7) วิธีใช้งานระบบแบบย่อ

1. เปิดเว็บ `http://localhost:5173`
2. ไปแท็บอัปโหลดข้อมูล
3. เลือกไฟล์ Excel ตามประเภทข้อมูล (สต็อก, ขายหน้าร้าน, ขายศูนย์บริการ)
4. เลือกงวดปี/เดือนตามที่ต้องการ
5. กดอัปโหลดและตรวจผลใน Dashboard
6. สามารถกดส่งออก PDF ได้จากหน้า Dashboard

## 8) คำสั่งที่ใช้บ่อย

### ตรวจว่า backend ต่อ DB ได้หรือไม่
```powershell
cd backend
python bootstrap_db.py
```

### สร้าง production build ของ frontend
```powershell
cd frontend
npm run build
```

## 9) ปัญหาที่พบบ่อย

- ต่อ SQL Server ไม่ได้  
  - ตรวจ `DB_SERVER` ให้ถูก instance
  - ตรวจ SQL Server service ว่าทำงานอยู่
  - ตรวจว่าเครื่องมี ODBC Driver 17 แล้ว

- รัน backend ได้แต่ไม่มีตาราง  
  - รัน `python bootstrap_db.py` อีกครั้ง
  - ตรวจว่า `DB_NAME` ชี้ไป DB เดียวกับที่ดูใน SSMS

- หน้าเว็บเปิดได้แต่ API error  
  - ตรวจ backend ว่ารันอยู่ที่ `localhost:8000`
  - ตรวจ CORS/Firewall ในเครื่อง

## 10) หมายเหตุสำหรับทีมพัฒนา

- ไฟล์ `database_setup.sql` เป็นสคริปต์เก่าที่อ้างอิงชื่อ DB/ตารางคนละชุดกับระบบปัจจุบัน
- สำหรับสภาพแวดล้อมใหม่ แนะนำใช้ `backend/bootstrap_db.py` เป็น baseline
