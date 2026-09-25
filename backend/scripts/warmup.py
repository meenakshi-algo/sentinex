#!/usr/bin/env python
"""Pre-demo warm-up — ping backend health and warmup endpoints."""

from __future__ import annotations

import sys
import urllib.error
import urllib.request

DEFAULT_URL = "http://localhost:8000"


def ping(path: str, base: str) -> dict | None:
    url = f"{base.rstrip('/')}{path}"
    try:
        with urllib.request.urlopen(url, timeout=120) as resp:
            import json
            return json.loads(resp.read().decode())
    except urllib.error.URLError as exc:
        print(f"FAIL {url}: {exc}")
        return None


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
    print(f"Warming up {base} ...")

    health = ping("/health", base)
    if not health:
        sys.exit(1)
    print(f"  /health → {health}")

    warmup = ping("/health/warmup", base)
    if not warmup:
        sys.exit(1)
    print(f"  /health/warmup → {warmup}")

    summary = ping("/api/risk/summary", base)
    if summary:
        print(f"  /api/risk/summary → ALE={summary.get('ale')}, VaR95={summary.get('var_95')}")

    print("Warm-up complete.")


if __name__ == "__main__":
    main()
