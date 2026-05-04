import pandas as pd

df = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=0)

print("--- With Header 0 ---")
for i, col in enumerate(df.columns):
    print(f"{i}: {col}")

