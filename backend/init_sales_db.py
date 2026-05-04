import database
import models

def create_sales_tables():
    engine = database.engine
    # สร้างตารางใหม่ที่ยังไม่มี
    models.Base.metadata.create_all(bind=engine)
    print("Success: Storefront Sales tables created successfully!")

if __name__ == "__main__":
    create_sales_tables()
