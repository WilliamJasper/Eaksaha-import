import pandas as pd
import os

file_path = r"c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายหน้าร้าน_31-3-2026.xlsx"

try:
    xl = pd.ExcelFile(file_path)
    print(f"Sheet names: {xl.sheet_names}")
    
    for sheet_name in xl.sheet_names:
        print(f"\n--- Analyzing Sheet: {sheet_name} ---")
        # อ่านแบบ Raw ก่อนเพื่อดูหัวตาราง
        df_raw = xl.parse(sheet_name, header=None).head(10)
        print("First 10 rows (Raw):")
        print(df_raw.to_string())
        
        # ค้นหาตำแหน่งที่เริ่มข้อมูลจริง
        df = xl.parse(sheet_name)
        print(f"Columns found: {df.columns.tolist()}")
        print(f"Total rows: {len(df)}")
        
except Exception as e:
    print(f"Error: {e}")
