import database
from sqlalchemy import text

def add_column():
    engine = database.engine
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE branches ADD number NVARCHAR(50) NULL"))
            conn.commit()
            print("Successfully added 'number' column to 'branches' table.")
        except Exception as e:
            if "already exists" in str(e).lower() or "2705" in str(e):
                print("Column 'number' already exists.")
            else:
                print(f"Error: {e}")

if __name__ == "__main__":
    add_column()
