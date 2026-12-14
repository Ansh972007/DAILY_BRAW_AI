"""optimized.py: Brew Buddy with BM25 top-k retrieval (preserves baseline.py untouched)."""

from __future__ import annotations

import json
import time

from backend.llm import call_llm
from backend.retriever import BM25Retriever, load_kb_entries

SYSTEM_PROMPT = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
{kb}
"""

_DEFAULT_RETRIEVER: BM25Retriever | None = None


def get_retriever() -> BM25Retriever:
    """Lazily load and cache the BM25 retriever over kb/."""
    global _DEFAULT_RETRIEVER
    if _DEFAULT_RETRIEVER is None:
        _DEFAULT_RETRIEVER = BM25Retriever(load_kb_entries("kb"))
    return _DEFAULT_RETRIEVER


def answer(question: str, *, top_k: int = 3, retriever: BM25Retriever | None = None) -> dict:
    """Answer a customer question using BM25 top-k KB retrieval and Gemini."""
    active_retriever = retriever or get_retriever()
    start = time.time()
    entries = active_retriever.retrieve(question, top_k=top_k)
    kb_context = (
        "\n\n".join(entry.content for entry in entries)
        if entries
        else "(No matching entries found in the knowledge base.)"
    )
    text, tok_in, tok_out = call_llm(SYSTEM_PROMPT.format(kb=kb_context), question)
    return {
        "question": question,
        "answer": text,
        "input_tokens": tok_in,
        "output_tokens": tok_out,
        "latency_s": round(time.time() - start, 2),
        "retrieved_ids": [entry.doc_id for entry in entries],
    }


if __name__ == "__main__":
    with open("eval/questions.txt", encoding="utf-8") as f:
        questions = [q.strip() for q in f if q.strip()]
    results = [answer(q) for q in questions]
    with open("results_optimized.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print("done:", len(results), "questions")
