
import models
import database
from sqlalchemy import func

db = database.SessionLocal()
try:
    print("--- Check StorefrontSales Data ---")
    results = db.query(models.StorefrontSales.branch, func.count(models.StorefrontSales.id)).group_by(models.StorefrontSales.branch).all()
    if not results:
        print("No data found in storefront_sales table.")
    for r in results:
        print(f"Branch in DB: '{r[0]}' | Count: {r[1]}")
    
    print("\n--- Check Branches Table ---")
    branches = db.query(models.Branch).all()
    for b in branches:
        print(f"Branch Name: '{b.name}' | Sales Number: {b.sales_number}")
finally:
    db.close()
