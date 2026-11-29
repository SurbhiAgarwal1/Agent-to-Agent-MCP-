"""Check that the real Gemini key works:   python -m scripts.check_gemini
In Docker:   docker compose exec backend python -m scripts.check_gemini
"""
from __future__ import annotations

import os
import sys

SAMPLE = "We urgently need 3 units of O negative blood at Narayana Health City hospital in Bengaluru"


def main() -> int:
    provider = os.getenv("LLM_PROVIDER", "mock").strip().lower()
    print(f"LLM_PROVIDER = {provider}")
    print(f"GEMINI_API_KEY set = {bool(os.getenv('GEMINI_API_KEY'))}   model = {os.getenv('GEMINI_MODEL', 'gemini-3.5-flash-lite')}")
    if provider != "gemini":
        print("FAIL: LLM_PROVIDER is not 'gemini'. Set LLM_PROVIDER=gemini in .env and restart.")
        return 1
    if not os.getenv("GEMINI_API_KEY"):
        print("FAIL: GEMINI_API_KEY is empty. Put your key in .env and restart.")
        return 1
    from app.llm.reasoners import create_reasoner
    try:
        result = create_reasoner().generate_plan(SAMPLE)
    except Exception as exc:  # show the real reason (bad key, quota, network)
        print(f"FAIL: Gemini call failed: {type(exc).__name__}: {str(exc)[:300]}")
        return 2
    print("OK: Gemini answered. Parsed request:")
    print(result.model_dump_json(indent=2)[:900])
    return 0


if __name__ == "__main__":
    sys.exit(main())
