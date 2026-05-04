import sys
import os

# เพิ่ม path เพื่อให้ import models ได้
sys.path.append(os.getcwd())

from sqlalchemy.orm import Session
import models, database

def debug_service():
    db = next(database.get_db())
    print("--- Check ServiceCenterSales Data ---")
    results = db.query(models.ServiceCenterSales).limit(5).all()
    if not results:
        print("No data found in service_center_sales")
        return

    for r in results:
        print(f"ID: {r.id} | Job Type: {r.job_type} | Spare Part: {r.spare_part_group} | Job Name: {r.job_name} | Qty: {r.quantity} | Net: {r.net_value}")

if __name__ == "__main__":
    debug_service()
