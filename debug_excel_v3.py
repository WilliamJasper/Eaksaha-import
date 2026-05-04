import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    # อ่านไฟล์แบบ header=1 เพื่อให้ index ตรงกับที่ระบบใช้
    df = pd.read_excel(file_path, header=1)
    
    # ระบุคอลัมน์ประเภทงาน (จากที่เห็นใน Raw น่าจะอยู่ที่ Index 0 หรือ 1)
    # และคอลัมน์ยอดเงิน (Index 18)
    
    # ลอง Group By ดูยอดแยกตามคอลัมน์ Index 0 (ที่เจอ Customer Pay)
    print("--- Group by Column Index 0 ---")
    df['Amount'] = pd.to_numeric(df.iloc[:, 18], errors='coerce')
    summary_col0 = df.groupby(df.columns[0])['Amount'].sum()
    for category, total in summary_col0.items():
        print(f"{str(category):20} | Total: {total:15,.2f}")

    # ลอง Group By ดูยอดแยกตามคอลัมน์ Index 1
    print("\n--- Group by Column Index 1 ---")
    summary_col1 = df.groupby(df.columns[1])['Amount'].sum()
    for category, total in summary_col1.items():
        print(f"{str(category):20} | Total: {total:15,.2f}")

except Exception as e:
    print(f"Error: {e}")
