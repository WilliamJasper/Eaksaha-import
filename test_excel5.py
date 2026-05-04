import pandas as pd

df = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=0)
df_clean = df.dropna(subset=[df.columns[1]])

print("Unique branches in col 57:")
print(df_clean.iloc[:, 57].unique())

for branch in df_clean.iloc[:, 57].unique():
    subset = df_clean[df_clean.iloc[:, 57] == branch]
    for job_type in subset.iloc[:, 9].unique():
        subsubset = subset[subset.iloc[:, 9] == job_type]
        sum18 = pd.to_numeric(subsubset.iloc[:, 18], errors='coerce').sum()
        print(f"Branch '{branch}', Type '{job_type}': Sum 18 = {sum18}")
