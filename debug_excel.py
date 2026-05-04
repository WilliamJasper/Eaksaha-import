import pandas as pd
import io

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    # อ่านไฟล์โดยใช้ header=1 (ข้ามบรรทัดแรก)
    df = pd.read_excel(file_path, header=1)
    
    # กรองเฉพาะแถวที่ "เลขที่ใบแจ้งซ่อม" (RO No.) ไม่เป็นค่าว่าง (คอลัมน์ที่ 2 หรือ index 1)
    df_clean = df.dropna(subset=[df.columns[1]])
    
    print(f"Total rows (raw): {len(df)}")
    print(f"Total rows (clean): {len(df_clean)}")
    
    print("\n--- Column Sum Check ---")
    for i, col in enumerate(df.columns):
        try:
            s = pd.to_numeric(df_clean.iloc[:, i], errors='coerce').sum()
            if s > 0:
                print(f"Index {i:2} | Column: {str(col)[:25]:25} | Sum: {s:15,.2f}")
        except:
            pass

except Exception as e:
    print(f"Error: {e}")
