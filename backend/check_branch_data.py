import database
from sqlalchemy import text

def check_counts():
    engine = database.engine
    with engine.connect() as conn:
        print("--- Data in branches table ---")
        branches = conn.execute(text("SELECT id, name, number FROM branches")).fetchall()
        for b in branches:
            print(f"ID: {b[0]}, Name: '{b[1]}', DB_Number: {b[2]}")
            
        print("\n--- Data in stock_balance table ---")
        stocks = conn.execute(text("SELECT branch, COUNT(*) as total FROM stock_balance GROUP BY branch")).fetchall()
        if not stocks:
            print("No data found in stock_balance table.")
        for s in stocks:
            print(f"Branch in Stock: '{s[0]}', Count: {s[1]}")

if __name__ == "__main__":
    check_counts()
