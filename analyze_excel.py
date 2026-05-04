import pandas as pd
import sys

file_path = r"c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK (สต็อก)_31-3-2026.xlsx"
try:
    # Read the first few rows to debug
    df_raw = pd.read_excel(file_path, header=None, nrows=10)
    print("Raw Data (First 10 rows):")
    print(df_raw.to_string())
    
    # It looks like row 1 (0-indexed) might be the header
    df = pd.read_excel(file_path, header=1)
    print("\nCleaned Columns:", df.columns.tolist())
    print("\nCleaned Data (First 5 rows):")
    print(df.head().to_string())
except Exception as e:
    print(f"Error: {e}")
