import pandas as pd

df = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=1)
print('Col 1 name:', df.columns[1])
print('Col 9 name:', df.columns[9])
print('Col 18 name:', df.columns[18])
print('Col 20 name:', df.columns[20])

df_clean = df.dropna(subset=[df.columns[1]])

def is_parts_or_oil(row):
    cat = str(row.iloc[9]).strip().lower()
    return cat in ['spare part', 'oil']

df_parts = df_clean[df_clean.apply(is_parts_or_oil, axis=1)]

total_amount = pd.to_numeric(df_parts.iloc[:, 18], errors='coerce').sum()
total_cost = pd.to_numeric(df_parts.iloc[:, 20], errors='coerce').sum()

print('Calculated amount:', total_amount, 'cost:', total_cost)
print('Unique types:', df_clean.iloc[:, 9].unique())

print('Head of cols 1,9,18,20:')
print(df_clean.iloc[:5, [1, 9, 18, 20]])
