import database
from sqlalchemy import text

def update_db():
    engine = database.engine
    with engine.connect() as conn:
        try:
            # ลบของเก่าออกก่อน (เพราะ NVARCHAR เปลี่ยนเป็น INT ตรงๆ อาจจะติดปัญหา)
            conn.execute(text("ALTER TABLE branches DROP COLUMN number"))
            print("Dropped old 'number' column.")
        except:
            pass
            
        try:
            # เพิ่มใหม่เป็น INT
            conn.execute(text("ALTER TABLE branches ADD number INT DEFAULT 0"))
            conn.commit()
            print("Successfully updated 'number' column to INT.")
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    update_db()
