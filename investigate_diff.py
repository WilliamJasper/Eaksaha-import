import pandas as pd
import numpy as np

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

def investigate_difference():
    try:
        # อ่านข้อมูลโดยเริ่มจากบรรทัดที่ 2 (header=1)
        df = pd.read_excel(file_path, header=1)
        
        # กรองเฉพาะแถวที่มีข้อมูลจริง (มีเลข RO)
        # RO อยู่ที่คอลัมน์ที่ 2 (Index 1)
        df_clean = df.dropna(subset=[df.columns[1]]).copy()
        
        # ยอดเงินสุทธิอยู่ที่ Index 18
        df_clean['NetValue'] = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').fillna(0)
        
        # 1. ดูยอดรวมของแต่ละประเภท (คอลัมน์ Index 0)
        print("--- Detailed Summary by Category (Col 0) ---")
        summary = df_clean.groupby(df_clean.columns[0])['NetValue'].agg(['sum', 'count'])
        print(summary)
        
        target_summary = 2751502.16
        current_cp_sum = summary.loc['Customer Pay', 'sum'] if 'Customer Pay' in summary.index else 0
        diff = current_cp_sum - target_summary
        
        print(f"\nTarget Summary from File: {target_summary:,.2f}")
        print(f"Current Customer Pay Sum: {current_cp_sum:,.2f}")
        print(f"Difference to find: {diff:,.2f}")

        # 2. ค้นหารายการที่มียอดรวมเท่ากับส่วนต่างพอดี (83,123.61)
        # ลองดูคอลัมน์อื่นๆ เพื่อหา Filter
        print("\nSearching for sub-categories within Customer Pay...")
        for col_idx in range(len(df_clean.columns)):
            col_name = df_clean.columns[col_idx]
            if df_clean[col_name].dtype == 'object' and col_idx not in [1, 2, 10, 18]: # ข้ามเลขที่ RO, อะไหล่, ยอดเงิน
                cp_only = df_clean[df_clean.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)]
                sub_summary = cp_only.groupby(col_name)['NetValue'].sum()
                for cat, s in sub_summary.items():
                    if abs(s - diff) < 100: # เจอส่วนต่างที่ใกล้เคียง
                         print(f"!!! POSSIBLE FILTER FOUND: Column '{col_name}' value '{cat}' sums to {s:,.2f}")

        # 3. ตรวจสอบรายการที่มีค่าติดลบ
        negatives = df_clean[df_clean['NetValue'] < 0]
        if not negatives.empty:
            print(f"\nFound {len(negatives)} negative values. Total: {negatives['NetValue'].sum():,.2f}")
        else:
            print("\nNo negative values found in Index 18.")

    except Exception as e:
        print(f"Error: {e}")

investigate_difference()
