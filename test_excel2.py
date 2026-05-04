import pandas as pd

print('--- header=0 ---')
df0 = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=0)
print(df0.columns[:21])
print(df0.head())

print('--- header=None ---')
df_n = pd.read_excel(r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\PDIนอก_ขายศูนย์บริการ_31-3-2026.xlsx', header=None)
print(df_n.head())
