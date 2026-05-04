import pandas as pd

file_path = r'c:\Users\Asus\Downloads\เอกสหกรุ๊ป\EAKSAHA Stock Import System\FK_ขายศูนย์บริการ_31-3-2026.xlsx'

try:
    df = pd.read_excel(file_path, header=1)
    
    # ดึงค่าที่เป็นข้อความทั้งหมดมาดู
    all_values = df.values.ravel()
    unique_strings = set()
    for v in all_values:
        if isinstance(v, str):
            unique_strings.add(v)
            
    print("--- Keywords Search ---")
    keywords = ['cancel', 'void', 'internal', 'ฟรี', 'แถม', 'ยกเลิก', 'ชิ้น', 'ลด', 'discount']
    for s in sorted(list(unique_strings)):
        if any(k.lower() in s.lower() for k in keywords):
            print(f"Match: '{s}'")

except Exception as e:
    print(f"Error: {e}")
