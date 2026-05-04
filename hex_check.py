import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    df_clean = df.dropna(subset=[df.columns[1]]).copy()
    df_clean['NetValue'] = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').fillna(0)
    
    vals = df_clean.iloc[:, 0].dropna().unique()
    print("--- Detailed Value Check (Col 0) ---")
    for v in vals:
        hex_val = str(v).encode('utf-8').hex()
        s = df_clean[df_clean.iloc[:, 0] == v]['NetValue'].sum()
        count = len(df_clean[df_clean.iloc[:, 0] == v])
        print(f"Value: '{v}' | Hex: {hex_val} | Count: {count} | Sum: {s:,.2f}")

except Exception as e:
    print(f"Error: {e}")
