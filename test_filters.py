import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    df_clean = df.dropna(subset=[df.columns[1]]).copy()
    
    # กำหนดคอลัมน์
    # S = Index 18 (ราคาสุทธิ)
    # U = Index 20 (ต้นทุน)
    # W = Index 22 (ทะเบียน)
    
    df_clean['NetValue'] = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').fillna(0)
    df_clean['Cost'] = pd.to_numeric(df_clean.iloc[:, 20], errors='coerce').fillna(0)
    
    target = 2751502.16
    
    print(f"Target Total: {target:,.2f}")
    
    # ลองเงื่อนไขที่ 1: กรองเฉพาะแถวที่ต้นทุน > 0
    df_cost_positive = df_clean[df_clean['Cost'] > 0]
    sum_cost_positive = df_cost_positive['NetValue'].sum()
    print(f"\nSum where Cost > 0: {sum_cost_positive:,.2f} (Diff: {abs(sum_cost_positive - target):,.2f})")
    
    # ลองเงื่อนไขที่ 2: กรองเฉพาะแถวที่ทะเบียนรถไม่เป็นค่าว่าง
    df_reg_exists = df_clean[df_clean.iloc[:, 22].notna()]
    sum_reg_exists = df_reg_exists['NetValue'].sum()
    print(f"Sum where License Plate exists: {sum_reg_exists:,.2f} (Diff: {abs(sum_reg_exists - target):,.2f})")
    
    # ลองเงื่อนไขที่ 3: กรอง Customer Pay ที่ต้นทุน > 0
    cp_cost_positive = df_clean[(df_clean.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)) & (df_clean['Cost'] > 0)]
    sum_cp_cost_pos = cp_cost_positive['NetValue'].sum()
    print(f"Sum Customer Pay where Cost > 0: {sum_cp_cost_pos:,.2f} (Diff: {abs(sum_cp_cost_pos - target):,.2f})")

    # ลองเงื่อนไขที่ 4: ดูว่ามีค่าอะไรในคอลัมน์ U ที่ถูกกรองออกบ้าง?
    unique_costs = df_clean['Cost'].unique()
    print(f"\nUnique Costs sample: {unique_costs[:10]}")

except Exception as e:
    print(f"Error: {e}")
