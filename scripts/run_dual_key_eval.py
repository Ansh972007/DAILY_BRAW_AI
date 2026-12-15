"""Run the 20-question Store + KB + Clock benchmark against both Key 1 (Gemini) and Key 2 (OpenRouter)."""

from __future__ import annotations

import asyncio
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

from backend.cache import InMemoryTTLCache
from backend.db import PostgresStore, get_database_url
from backend.key_shelf import KeyShelf, ModelSlot
from backend.memory import ChatMemoryManager
from backend.retriever import BM25Retriever, load_kb_entries
from backend.router import AssistantRouter

USD_INR = 92.38
# Published Google AI Studio paid-tier equivalent pricing for reference comparison (actual free tier = Rs 0.00)
PRICING_USD_PER_1M = {
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-3.5-flash": (0.50, 3.00),
    "openrouter/free": (0.00, 0.00),
}


def compute_est_cost_inr(model_id: str, tok_in: int, tok_out: int) -> float:
    in_p, out_p = PRICING_USD_PER_1M.get(model_id, (0.30, 2.50))
    usd = (tok_in / 1_000_000) * in_p + (tok_out / 1_000_000) * out_p
    return round(usd * USD_INR, 6)


class SingleProviderKeyShelf(KeyShelf):
    """Restrict KeyShelf to a single provider pool so Key 1 and Key 2 can be benchmarked cleanly."""

    def __init__(self, target_provider: str) -> None:
        self._target_provider = target_provider
        super().__init__(cooldown_seconds=5.0)
        self._slots = [
            ModelSlot(
                name=s.name,
                provider=s.provider,
                model_id=s.model_id,
                tier=s.tier,
                timeout_s=28.0 if s.provider == "openrouter" else 12.0,
                api_key=s.api_key,
            )
            for s in self._slots
            if s.provider == target_provider
        ]

    def ordered_slots(
        self,
        preferred_tier: str,
        *,
        prompt_hint: str = "",
        preferred_provider: str | None = None,
    ) -> list[ModelSlot]:
        # Ignore cross-provider preference override during isolated single-key benchmarking
        return super().ordered_slots(preferred_tier, prompt_hint=prompt_hint, preferred_provider=None)


async def run_suite_for_key(
    label: str,
    provider: str,
    questions: list[str],
    db: PostgresStore,
) -> list[dict]:
    shelf = SingleProviderKeyShelf(provider)
    cache = InMemoryTTLCache()
    retriever = BM25Retriever(load_kb_entries())
    memory = ChatMemoryManager(db=db, cache=cache)
    router = AssistantRouter(
        db=db,
        cache=cache,
        retriever=retriever,
        key_shelf=shelf,
        memory=memory,
    )

    rows: list[dict] = []
    for idx, question in enumerate(questions, start=1):
        t0 = time.perf_counter()
        # Reset transient cooldown between benchmark items so every question gets a real attempt
        shelf._unhealthy_until.clear()
        res = await router.handle_chat(
            session_id=f"eval20-{provider}-q{idx}",
            question=question,
        )
        latency_s = round(time.perf_counter() - t0, 2)
        cost_inr = compute_est_cost_inr(res["model_used"], res["input_tokens"], res["output_tokens"])
        row = {
            "q_num": idx,
            "key_label": label,
            "question": question,
            "preferred_tier": res["preferred_tier"],
            "route_reason": res["route_reason"],
            "slot_used": res["slot_used"],
            "model_used": res["model_used"],
            "sources_used": res["sources_used"],
            "input_tokens": res["input_tokens"],
            "output_tokens": res["output_tokens"],
            "latency_s": latency_s,
            "est_cost_inr": cost_inr,
            "answer": res["answer"],
        }
        rows.append(row)
        print(
            f"[{label}] Q{idx:02d} | slot={row['slot_used']} ({row['model_used']}) | "
            f"in={row['input_tokens']} out={row['output_tokens']} | {latency_s}s | "
            f"SQL={row['sources_used']['store_sql']}",
            flush=True,
        )
        await asyncio.sleep(1.5 if provider == "openrouter" else 0.8)
    return rows


async def main() -> None:
    load_dotenv()
    questions = [
        line.strip()
        for line in (ROOT / "eval" / "questions_20.txt").read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    assert len(questions) == 20, f"Expected 20 questions, got {len(questions)}"

    out_path = ROOT / "eval" / "results_20_dual_key.json"
    db = PostgresStore(get_database_url())
    try:
        gemini_rows = await run_suite_for_key("Key-1 Gemini", "gemini", questions, db)
        out_path.write_text(
            json.dumps(
                {
                    "questions_count": len(questions),
                    "gemini_results": gemini_rows,
                    "openrouter_results": [],
                },
                indent=2,
                ensure_ascii=False,
            ),
            encoding="utf-8",
        )
        openrouter_rows = await run_suite_for_key("Key-2 OpenRouter", "openrouter", questions, db)
    finally:
        db.close()

    out_path.write_text(
        json.dumps(
            {
                "questions_count": len(questions),
                "gemini_results": gemini_rows,
                "openrouter_results": openrouter_rows,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"Saved complete 20x2 benchmark results to {out_path}")


if __name__ == "__main__":
    asyncio.run(main())
