import database
from sqlalchemy import text

def fix_types():
    engine = database.engine
    with engine.connect() as conn:
        print("กำลังเชื่อมต่อฐานข้อมูล...")
        try:
            # เพิ่มคอลัมน์ is_active
            conn.execute(text("ALTER TABLE Type_Master ADD is_active BIT DEFAULT 1"))
            print("เพิ่มคอลัมน์ is_active สำเร็จ!")
        except Exception as e:
            if "already exists" in str(e).lower() or "Invalid column name" not in str(e):
                print(f"ข้ามการเพิ่มคอลัมน์: {e}")
            else:
                print(f"เกิดข้อผิดพลาด: {e}")
        
        # อัปเดตข้อมูลเก่าให้เป็น 1
        try:
            conn.execute(text("UPDATE Type_Master SET is_active = 1 WHERE is_active IS NULL"))
            conn.commit()
            print("อัปเดตข้อมูลเดิมสำเร็จ!")
        except Exception as e:
            print(f"เกิดข้อผิดพลาดในการอัปเดต: {e}")

if __name__ == "__main__":
    fix_types()
