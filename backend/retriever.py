"""BM25 knowledge-base retriever with Hinglish synonym expansion and medical safety gate."""

from __future__ import annotations

import glob
import re
from dataclasses import dataclass
from pathlib import Path

from rank_bm25 import BM25Okapi

# Lightweight query-side synonym/Hinglish expansion so kb-001..kb-005 stay verbatim.
SYNONYM_MAP: dict[str, tuple[str, ...]] = {
    "fridge": ("refrigerated", "chilled"),
    "refrigerator": ("refrigerated", "chilled"),
    "kholne": ("opened", "open"),
    "khole": ("opened",),
    "baad": ("after",),
    "kitne": ("how", "long", "many", "much"),
    "kitna": ("how", "much", "many"),
    "din": ("days", "shelf", "life"),
    "chalega": ("last", "finish", "days", "fresh"),
    "kaise": ("how", "make", "brew", "prepare"),
    "banate": ("make", "brew", "prepare", "dissolve"),
    "banaye": ("make", "brew", "prepare"),
    "garam": ("hot",),
    "paani": ("water",),
    "doodh": ("milk",),
    "thanda": ("cold", "chilled"),
    "chini": ("sugar",),
    "decaf": ("decaf", "caffeine"),
    "cafe": ("cafe", "store", "location"),
    "discount": ("coupon", "code", "offer", "offers", "promo"),
    "coupon": ("code", "discount", "offer", "promo"),
    "shipping": ("shipping", "delivery", "prepaid", "cod"),
    "cancel": ("cancel", "cancelled", "cancellations", "packing", "packed"),
    "french": ("french", "press"),
    "press": ("french", "press"),
    "stuck": ("shipped", "delivery", "delayed", "days", "escalation"),
    "transit": ("shipped", "delivery", "awb", "delhivery", "bluedart"),
    "price": ("price", "mrp", "pack"),
    "sugar": ("sugar", "ingredients"),
}

MEDICAL_TRIGGER_TERMS = {
    "pregnancy",
    "pregnant",
    "heart",
    "medication",
    "medicine",
    "doctor",
    "blood",
    "pressure",
    "bp",
    "allergy",
    "allergies",
    "allergic",
    "diabetes",
    "medical",
    "dawai",
}

SAFETY_ENTRY_ID = "kb-003"


@dataclass(frozen=True)
class KBEntry:
    """Single knowledge-base document loaded from kb/."""

    doc_id: str
    path: Path
    content: str


STOPWORDS = {
    "a",
    "an",
    "and",
    "any",
    "are",
    "at",
    "be",
    "did",
    "do",
    "does",
    "for",
    "i",
    "in",
    "is",
    "it",
    "me",
    "my",
    "of",
    "on",
    "or",
    "that",
    "the",
    "there",
    "this",
    "to",
    "was",
    "were",
    "who",
    "with",
    "you",
    "your",
}


def tokenize(text: str) -> list[str]:
    """Tokenize text into lowercase alphanumeric words, dropping ultra-common function words."""
    return [tok for tok in re.findall(r"[a-z0-9]+", text.lower()) if tok not in STOPWORDS]


def expand_query_tokens(query: str) -> list[str]:
    """Tokenize query and append domain/Hinglish synonyms without modifying KB files."""
    base_tokens = tokenize(query)
    expanded = list(base_tokens)
    for tok in base_tokens:
        if tok in SYNONYM_MAP:
            expanded.extend(SYNONYM_MAP[tok])
    return expanded


def is_medical_query(query: str) -> bool:
    """Return True if the query touches pregnancy, heart conditions, or medical safety."""
    tokens = set(tokenize(query))
    return bool(tokens & MEDICAL_TRIGGER_TERMS)


def load_kb_entries(kb_dir: str | Path = "kb") -> list[KBEntry]:
    """Load all individual KB files in sorted order."""
    pattern = str(Path(kb_dir) / "*")
    entries: list[KBEntry] = []
    for raw_path in sorted(glob.glob(pattern)):
        path = Path(raw_path)
        if not path.is_file():
            continue
        content = path.read_text(encoding="utf-8").strip()
        entries.append(KBEntry(doc_id=path.stem, path=path, content=content))
    return entries


class BM25Retriever:
    """In-memory Okapi BM25 retriever over KB entries."""

    def __init__(self, entries: list[KBEntry]) -> None:
        self.entries = entries
        corpus = [tokenize(entry.content) for entry in entries]
        self._bm25 = BM25Okapi(corpus) if corpus else None
        self._by_id = {entry.doc_id: entry for entry in entries}

    def retrieve(self, query: str, top_k: int = 3) -> list[KBEntry]:
        """Return up to top_k relevant KB entries, enforcing safety entry for medical queries."""
        if not self.entries or self._bm25 is None or top_k <= 0:
            return []

        query_tokens = expand_query_tokens(query)
        scores = self._bm25.get_scores(query_tokens) if query_tokens else [0.0] * len(self.entries)

        ranked = sorted(
            zip(scores, self.entries),
            key=lambda pair: pair[0],
            reverse=True,
        )
        selected = [entry for score, entry in ranked if score > 0][:top_k]

        if is_medical_query(query) and SAFETY_ENTRY_ID in self._by_id:
            safety_entry = self._by_id[SAFETY_ENTRY_ID]
            if safety_entry not in selected:
                selected = [safety_entry, *selected[: max(0, top_k - 1)]]

        return selected
