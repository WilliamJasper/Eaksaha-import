import sqlalchemy
from sqlalchemy import text
import urllib
import os

# ใช้การเชื่อมต่อแบบเดียวกับ database.py
DB_SERVER = r"LAPTOP-2CN8L0R4\SQLEXPRESS"
DB_NAME = "eaksaha_inventory"
DB_DRIVER = "ODBC Driver 17 for SQL Server"

params = urllib.parse.quote_plus(
    f"DRIVER={{{DB_DRIVER}}};"
    f"SERVER={DB_SERVER};"
    f"DATABASE={DB_NAME};"
    f"Trusted_Connection=yes;"
)

DATABASE_URL = f"mssql+pyodbc:///?odbc_connect={params}"
engine = sqlalchemy.create_engine(DATABASE_URL)

sql = """
IF NOT EXISTS (
    SELECT * FROM sys.columns 
    WHERE object_id = OBJECT_ID('dbo.stock_balance') 
    AND name = 'type'
)
BEGIN
    ALTER TABLE dbo.stock_balance ADD type NVARCHAR(255) NULL;
END
"""

try:
    with engine.connect() as conn:
        conn.execute(text(sql))
        conn.commit()
    print("SUCCESS: Column 'type' has been verified/added to dbo.stock_balance.")
except Exception as e:
    print(f"ERROR: {str(e)}")
