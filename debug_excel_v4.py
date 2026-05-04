import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    
    # กรองเฉพาะ Customer Pay
    cp = df[df.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)].copy()
    
    print("--- Sums for Customer Pay Only ---")
    # ตรวจสอบทุุกคอลัมน์ที่เป็นตัวเลข
    for i in range(10, 25):
        try:
            s = pd.to_numeric(cp.iloc[:, i], errors='coerce').sum()
            if s > 0:
                print(f"Index {i:2} | Column: {str(df.columns[i])[:25]:25} | Sum: {s:15,.2f}")
        except:
            pass

except Exception as e:
    print(f"Error: {e}")
