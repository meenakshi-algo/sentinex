"""Apply SQL migrations from backend/migrations/."""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.db import get_connection  # noqa: E402


def run_migration(sql_file: Path) -> None:
    sql = sql_file.read_text(encoding="utf-8")
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
    print(f"Applied migration: {sql_file.name}")


def main() -> None:
    migrations_dir = BACKEND_ROOT / "migrations"
    sql_files = sorted(migrations_dir.glob("*.sql"))
    if not sql_files:
        raise SystemExit("No migration files found.")

    for sql_file in sql_files:
        run_migration(sql_file)

    print(f"Successfully applied {len(sql_files)} migration(s).")


if __name__ == "__main__":
    main()
