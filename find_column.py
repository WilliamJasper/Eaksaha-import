import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    # กรองเฉพาะ Customer Pay
    cp = df[df.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)].copy()
    
    print("--- Searching for 2,751,502 in Customer Pay column sums ---")
    for i in range(df.shape[1]):
        try:
            s = pd.to_numeric(cp.iloc[:, i], errors='coerce').sum()
            if s > 0:
                print(f"Index {i:2} | Sum: {s:15,.2f} | Diff: {abs(s - 2751502):15,.2f}")
        except:
            pass

except Exception as e:
    print(f"Error: {e}")
