"""Compute side-by-side Part B metrics from saved baseline and optimized eval JSONs."""

from __future__ import annotations

import json
from pathlib import Path

INPUT_PRICE_PER_1M_USD = 0.30
OUTPUT_PRICE_PER_1M_USD = 2.50
USD_INR = 92.38


def summarize_results(path: str | Path) -> dict[str, float | int]:
    """Return averages and paid-tier equivalent cost per 1,000 questions."""
    rows = json.loads(Path(path).read_text(encoding="utf-8"))
    count = len(rows)
    if count == 0:
        raise ValueError(f"No rows found in {path}")

    avg_in = sum(int(r["input_tokens"]) for r in rows) / count
    avg_out = sum(int(r["output_tokens"]) for r in rows) / count
    avg_lat = sum(float(r["latency_s"]) for r in rows) / count
    cost_per_q_usd = (avg_in / 1_000_000) * INPUT_PRICE_PER_1M_USD + (
        avg_out / 1_000_000
    ) * OUTPUT_PRICE_PER_1M_USD
    cost_per_1000_inr = cost_per_q_usd * 1000 * USD_INR
    return {
        "count": count,
        "avg_input_tokens": round(avg_in, 2),
        "avg_output_tokens": round(avg_out, 2),
        "avg_latency_s": round(avg_lat, 2),
        "est_cost_per_1000_inr": round(cost_per_1000_inr, 2),
    }


if __name__ == "__main__":
    for label, file_name in [
        ("Baseline", "results_baseline.json"),
        ("Optimized", "results_optimized.json"),
    ]:
        p = Path(file_name)
        if not p.exists():
            print(f"{label}: missing {file_name}")
            continue
        stats = summarize_results(p)
        print(f"{label}: {stats}")
