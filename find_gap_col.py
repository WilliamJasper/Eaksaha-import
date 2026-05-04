import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    df_clean = df.dropna(subset=[df.columns[1]]).copy()
    cp = df_clean[df_clean.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)].copy()
    
    target_diff = 83123.45
    print(f"Target Difference: {target_diff:,.2f}")
    
    print("--- Searching all columns for sum near Target Difference ---")
    for i in range(df.shape[1]):
        try:
            col_sum = pd.to_numeric(cp.iloc[:, i], errors='coerce').sum()
            if col_sum > 0:
                diff = abs(col_sum - target_diff)
                if diff < 5000: # กว้างหน่อยเผื่อมีส่วนต่างอื่นปน
                    print(f"Index {i:2} | Col: {str(df.columns[i])[:20]:20} | Sum: {col_sum:15,.2f} | Diff: {diff:15,.2f}")
        except:
            pass

except Exception as e:
    print(f"Error: {e}")
