import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    df_clean = df.dropna(subset=[df.columns[1]]).copy()
    df_clean['NetValue'] = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').fillna(0)
    
    print("--- Deep Scan of All Categorical Columns ---")
    for i in range(10): # ตรวจสอบ 10 คอลัมน์แรก
        col_name = df_clean.columns[i]
        counts = df_clean.iloc[:, i].value_counts()
        print(f"\nCol Index {i} ({col_name}):")
        for val, count in counts.items():
            s = df_clean[df_clean.iloc[:, i] == val]['NetValue'].sum()
            print(f"  - {str(val):25} | Count: {count:4} | Sum: {s:15,.2f}")

except Exception as e:
    print(f"Error: {e}")
