import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    df_clean = df.dropna(subset=[df.columns[1]]).copy()
    
    df_clean['Net'] = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').fillna(0)
    df_clean['Cost'] = pd.to_numeric(df_clean.iloc[:, 20], errors='coerce').fillna(0)
    
    total_net = df_clean['Net'].sum()
    total_cost = df_clean['Cost'].sum()
    
    print(f"Grand Total Net: {total_net:,.2f}")
    print(f"Grand Total Cost: {total_cost:,.2f}")
    
    # ดูยอดแยกตาม Customer Pay vs Warranty
    summary = df_clean.groupby(df_clean.columns[0]).agg({'Net': 'sum', 'Cost': 'sum'})
    print("\n--- Summary by Type (Col 0) ---")
    print(summary)

except Exception as e:
    print(f"Error: {e}")
