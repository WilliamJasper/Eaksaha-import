import os
import urllib.parse
from typing import Dict, List, Set

from sqlalchemy import create_engine, inspect, text

import models


DB_SERVER = os.getenv("DB_SERVER", r"LAPTOP-2CN8L0R4\SQLEXPRESS")
DB_NAME = os.getenv("DB_NAME", "eaksaha_inventory")
DB_DRIVER = os.getenv("DB_DRIVER", "ODBC Driver 17 for SQL Server")


def build_engine(database_name: str | None):
    target_db = database_name if database_name else "master"
    params = urllib.parse.quote_plus(
        f"DRIVER={{{DB_DRIVER}}};"
        f"SERVER={DB_SERVER};"
        f"DATABASE={target_db};"
        f"Trusted_Connection=yes;"
    )
    return create_engine(
        f"mssql+pyodbc:///?odbc_connect={params}",
        isolation_level="AUTOCOMMIT",
    )


def ensure_database_exists():
    master_engine = build_engine(None)
    db_exists_sql = text("SELECT 1 FROM sys.databases WHERE name = :db_name")
    create_db_sql = text(f"CREATE DATABASE [{DB_NAME}]")

    with master_engine.connect() as conn:
        exists = conn.execute(db_exists_sql, {"db_name": DB_NAME}).scalar() is not None
        if exists:
            print(f"[OK] Database already exists: {DB_NAME}")
        else:
            conn.execute(create_db_sql)
            print(f"[CREATE] Database created: {DB_NAME}")

    master_engine.dispose()


def create_tables():
    app_engine = build_engine(DB_NAME)
    models.Base.metadata.create_all(bind=app_engine)
    print("[OK] create_all finished.")
    return app_engine


def load_db_columns(conn, table_name: str) -> Set[str]:
    rows = conn.execute(
        text(
            """
            SELECT COLUMN_NAME
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = :table_name
            """
        ),
        {"table_name": table_name},
    ).fetchall()
    return {r[0] for r in rows}


def verify_schema(engine) -> bool:
    inspector = inspect(engine)
    db_tables = set(inspector.get_table_names())
    model_tables: Dict[str, List[str]] = {
        table.name: [col.name for col in table.columns]
        for table in models.Base.metadata.sorted_tables
    }

    model_table_names = set(model_tables.keys())
    missing_tables = sorted(model_table_names - db_tables)
    extra_tables = sorted(db_tables - model_table_names)

    ok = True

    if missing_tables:
        ok = False
        print(f"[ERROR] Missing tables in DB: {missing_tables}")
    else:
        print("[OK] All model tables exist in database.")

    if extra_tables:
        print(f"[INFO] Extra tables in DB (not in models.py): {extra_tables}")

    with engine.connect() as conn:
        for table_name in sorted(model_table_names & db_tables):
            db_cols = load_db_columns(conn, table_name)
            model_cols = set(model_tables[table_name])
            missing_cols = sorted(model_cols - db_cols)
            extra_cols = sorted(db_cols - model_cols)

            if missing_cols:
                ok = False
                print(f"[ERROR] {table_name} missing columns: {missing_cols}")
            elif extra_cols:
                print(f"[INFO] {table_name} extra columns: {extra_cols}")
            else:
                print(f"[OK] {table_name} columns match models.py")

    return ok


def main():
    print(f"--- Bootstrap DB on server: {DB_SERVER} ---")
    ensure_database_exists()
    engine = create_tables()
    try:
        schema_ok = verify_schema(engine)
    finally:
        engine.dispose()

    if schema_ok:
        print("[DONE] Bootstrap completed successfully.")
    else:
        print("[DONE] Bootstrap completed with schema mismatches. See errors above.")


if __name__ == "__main__":
    main()
