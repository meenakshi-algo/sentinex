"""Run migrations then seed synthetic data."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = BACKEND_ROOT / "scripts"


def main() -> None:
    steps = [
        (SCRIPTS / "run_migration.py", "Applying migrations"),
        (SCRIPTS / "seed_data.py", "Seeding synthetic data"),
    ]
    for script, label in steps:
        print(f"\n--- {label} ---")
        result = subprocess.run([sys.executable, str(script)], cwd=str(BACKEND_ROOT))
        if result.returncode != 0:
            raise SystemExit(result.returncode)
    print("\nDatabase setup complete.")


if __name__ == "__main__":
    main()
