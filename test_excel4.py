import pandas as pd

df = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=0)
df_clean = df.dropna(subset=[df.columns[1]])

total_18 = pd.to_numeric(df_clean.iloc[:, 18], errors='coerce').sum()
total_20 = pd.to_numeric(df_clean.iloc[:, 20], errors='coerce').sum()

print("Sum of all rows in col 18:", total_18)
print("Sum of all rows in col 20:", total_20)

for job_type in df_clean.iloc[:, 9].unique():
    subset = df_clean[df_clean.iloc[:, 9] == job_type]
    sum18 = pd.to_numeric(subset.iloc[:, 18], errors='coerce').sum()
    sum20 = pd.to_numeric(subset.iloc[:, 20], errors='coerce').sum()
    print(f"Type '{job_type}': Sum 18 = {sum18}, Sum 20 = {sum20}")
