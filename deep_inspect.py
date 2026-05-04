import pandas as pd
import numpy as np

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

def inspect_excel():
    try:
        xl = pd.ExcelFile(file_path)
        print(f"Sheets found: {xl.sheet_names}")
        
        for sheet in xl.sheet_names:
            print(f"\n--- Analyzing Sheet: {sheet} ---")
            df_full = pd.read_excel(xl, sheet_name=sheet, header=None)
            
            # 1. Search for the target value as a string or number
            target = 2751502
            # Search for value in any cell
            for r in range(len(df_full)):
                for c in range(len(df_full.columns)):
                    val = df_full.iloc[r, c]
                    try:
                        num_val = float(val)
                        if abs(num_val - target) < 1:
                            print(f"FOUND MATCHING VALUE: {num_val} at Row {r+1}, Col {c+1}")
                    except:
                        if str(target) in str(val):
                            print(f"FOUND POTENTIAL MATCH (string): '{val}' at Row {r+1}, Col {c+1}")

            # 2. Look for status columns
            df = pd.read_excel(xl, sheet_name=sheet, header=1)
            print(f"Total Rows: {len(df)}")
            
            # Check all columns for 'unique' categorical values
            print("\nCategorical columns check (Potential Filters):")
            for col in df.columns:
                if df[col].dtype == 'object':
                    unique_vals = df[col].dropna().unique()
                    if 1 < len(unique_vals) < 15: # Likely a category column
                        print(f"Column '{col}': {unique_vals}")

            # 3. Try to calculate the sum of Customer Pay but excluding some values
            # Let's see if we can find 2,751,502 by filtering
            if 'Customer Pay' in str(df.iloc[:, 0].unique()):
                cp_df = df[df.iloc[:, 0].astype(str).str.contains('Customer Pay', na=False)].copy()
                cp_df['NetValue'] = pd.to_numeric(cp_df.iloc[:, 18], errors='coerce')
                
                # Try grouping by other columns to see if a subset matches
                for col in df.columns:
                    if df[col].dtype == 'object' and col != df.columns[0]:
                        subset_sum = cp_df.groupby(col)['NetValue'].sum()
                        for cat, s in subset_sum.items():
                            if abs(s - 2751502) < 500:
                                print(f"SUBSET MATCH! Grouping by '{col}' category '{cat}' gives {s:,.2f}")

    except Exception as e:
        print(f"Error: {e}")

inspect_excel()
