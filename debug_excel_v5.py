import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    cp = df[df.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)].copy()
    
    print("--- Searching for 2,751,502 in Customer Pay sums ---")
    for i in range(df.shape[1]):
        try:
            s = pd.to_numeric(cp.iloc[:, i], errors='coerce').sum()
            # ค้นหายอดที่ใกล้เคียง 2,751,502 (เผื่อเรื่องทศนิยม)
            if abs(s - 2751502) < 500:
                print(f"MATCH FOUND! Index {i:2} | Column: {str(df.columns[i]):25} | Sum: {s:15,.2f}")
            elif s > 1000000:
                 print(f"Index {i:2} | Column: {str(df.columns[i])[:25]:25} | Sum: {s:15,.2f}")
        except:
            pass

except Exception as e:
    print(f"Error: {e}")
