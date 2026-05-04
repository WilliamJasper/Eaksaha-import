
import database
from sqlalchemy import text

engine = database.engine
tables = ['stock_balance', 'storefront_sales', 'service_center_sales']

with engine.connect() as conn:
    for table in tables:
        try:
            print(f"Adding report_date to {table}...")
            conn.execute(text(f"ALTER TABLE {table} ADD report_date DATETIME"))
            conn.commit()
            print(f"Successfully added to {table}")
        except Exception as e:
            print(f"Could not add to {table} (it might already exist): {e}")
    conn.commit()
