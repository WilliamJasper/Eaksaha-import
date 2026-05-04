import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    # ลองอ่านแบบไม่ข้ามบรรทัดเพื่อดูหัวตารางจริงๆ
    df_raw = pd.read_excel(file_path, nrows=5)
    print("--- First 5 rows (Raw) ---")
    print(df_raw.head())
    
    # ลองอ่านแบบปกติแล้วดูหัวคอลัมน์ที่ Index 10-25
    df = pd.read_excel(file_path, header=1)
    print("\n--- Column names and sample data (Index 10-25) ---")
    cols = df.columns[10:25]
    print(df[cols].head(10))

except Exception as e:
    print(f"Error: {e}")
