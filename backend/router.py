"""Intent router differentiating Store SQL, KB RAG, Chat History RAG, and Model Tier."""

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from backend.cache import CacheBackend
from backend.key_shelf import KeyShelf
from backend.memory import ChatMemoryManager
from backend.order_service import build_suggested_reply
from backend.retriever import BM25Retriever, is_medical_query, tokenize

ORDER_ENTITY_RE = re.compile(r"\b(DB\d{3,})\b", re.IGNORECASE)
AWB_ENTITY_RE = re.compile(r"\b((?:DL|BD)\d{4,})\b", re.IGNORECASE)
PHONE_ENTITY_RE = re.compile(r"\b([6-9]\d{9})\b")

CATALOG_TERMS = {
    "price", "prices", "mrp", "stock", "available", "availability", "catalog",
    "product", "products", "buy", "pack", "packs", "coffee", "coffees", "coffiess",
    "brew", "brews", "bean", "beans", "instant", "menu", "item", "items",
    "types", "varieties", "variety", "sell", "offer", "drink", "drinks",
    "cup", "cups", "vessel", "vessels", "mug", "mugs", "tumbler", "tumblers",
    "edition", "editions", "ceramic", "botanical", "porcelain", "terracotta",
    "collection", "color", "colors", "colour", "colours", "burgundy", "emerald",
    "lavender", "caramel", "jade", "starter", "collector", "combo", "kit",
}

CATALOG_JSON_PATH = Path(__file__).resolve().parent.parent / "config" / "storefront_catalog.json"


def _load_storefront_catalog() -> dict[str, Any]:
    try:
        if CATALOG_JSON_PATH.exists():
            return json.loads(CATALOG_JSON_PATH.read_text(encoding="utf-8"))
    except Exception:
        pass
    return {}
ORDER_QUERY_TERMS = {"order", "orders", "track", "tracking", "shipped", "shipment", "delivery", "deliver", "status", "package", "delayed"}
ANGRY_TERMS = {"terrible", "worst", "refund", "stuck", "angry", "nobody", "scam", "fraud", "useless"}
HINGLISH_TERMS = {"kholne", "kitne", "kitna", "din", "chalega", "kaise", "banate", "hai", "hain", "paani", "doodh"}

ASSISTANT_SYSTEM_PROMPT = """You are Brew Buddy, the friendly AI assistant for Daily Brew coffee.
Current date & time: {current_datetime}

Capabilities & Store Summary:
- You help customers with Daily Brew retail coffee packs & pricing (Store SQL), shipping/order status & tracking (Store SQL), brewing/storage/returns/refund policies (Knowledge Base), and their ongoing conversation context (Chat History).

Follow these strict rules:
1. Priority of sources: [STORE SQL DATA] > [KNOWLEDGE BASE] > [PAST CHAT HISTORY].
2. Answer questions clearly, concisely, and accurately using the Current date & time above, [STORE SQL DATA], [KNOWLEDGE BASE], and [PAST CHAT HISTORY].
3. Never invent facts, prices, policies, or order numbers that are not in those sources. If something genuinely isn't in those sources, say so honestly and offer to connect the customer to support@dailybrew.in.
4. Never give medical advice. For pregnancy, heart conditions, allergies, or medication questions, advise consulting a qualified doctor.

{context_block}
"""


class AssistantRouter:
    """Routes user questions across Store SQL, KB BM25, Chat History RAG, and Key Shelf models."""

    def __init__(
        self,
        *,
        db: Any,
        cache: CacheBackend,
        retriever: BM25Retriever,
        key_shelf: KeyShelf,
        memory: ChatMemoryManager,
    ) -> None:
        self.db = db
        self.cache = cache
        self.retriever = retriever
        self.key_shelf = key_shelf
        self.memory = memory

    def extract_store_entities(self, query: str) -> list[str]:
        """Extract explicit Order ID, AWB, or Phone references from a user question."""
        entities: list[str] = []
        for pattern in (ORDER_ENTITY_RE, AWB_ENTITY_RE, PHONE_ENTITY_RE):
            for match in pattern.findall(query):
                val = match.upper()
                if val not in entities:
                    entities.append(val)
        return entities

    def select_routing_strategy(self, query: str, has_sql_and_kb: bool) -> tuple[str, str | None, str]:
        """Select model tier, optional preferred provider, and routing reason from the user prompt."""
        tokens = set(tokenize(query))
        if (
            is_medical_query(query)
            or bool(tokens & ANGRY_TERMS)
            or bool(tokens & HINGLISH_TERMS)
            or has_sql_and_kb
            or len(query.split()) > 25
        ):
            return "strong", "gemini", "complex-or-sensitive"

        creative_terms = {
            "recommend", "suggest", "compare", "best", "pairing", "flavor", "flavour",
            "taste", "notes", "difference", "customize", "customise", "craft",
        }
        if bool(tokens & creative_terms):
            return "fast", None, "prompt-alternating-craft"

        return "fast", "gemini", "fast-lookup"

    def select_model_tier(self, query: str, has_sql_and_kb: bool) -> str:
        """Choose 'strong' for medical, angry, Hinglish, or hybrid queries; else 'fast'."""
        tier, _, _ = self.select_routing_strategy(query, has_sql_and_kb)
        return tier

    async def _fetch_store_sql_context(
        self,
        query: str,
        *,
        customer_phone: str | None = None,
        customer_email: str | None = None,
    ) -> tuple[list[str], str | None]:
        """Run parameterized Store SQL lookups (via Redis cache first) when query asks for store data."""
        entities = self.extract_store_entities(query)
        tokens = set(tokenize(query))
        wants_catalog = bool(tokens & CATALOG_TERMS)
        wants_personal_order = bool(tokens & ORDER_QUERY_TERMS)

        blocks: list[str] = []
        detected_phone: str | None = None

        for entity in entities[:2]:
            cache_key = f"store:search:{entity}"
            cached = await self.cache.get_json(cache_key)
            if cached is None:
                cached = self.db.search_orders(entity)
                await self.cache.set_json(cache_key, cached, ttl_seconds=30)

            orders = cached.get("orders", [])
            if orders:
                latest = next(
                    (
                        o
                        for o in orders
                        if str(o.get("order_id", "")).upper() == entity
                        or (o.get("awb") and str(o.get("awb", "")).upper() == entity)
                    ),
                    orders[0],
                )
                detected_phone = latest.get("customer_phone")
                blocks.append(
                    f"Order lookup for '{entity}' (matching {len(orders)} account order(s)):\n"
                    f"- Matched order {latest['order_id']}: status={latest['status']}, "
                    f"courier={latest['courier'] or 'pending'}, awb={latest['awb'] or 'pending'}, "
                    f"items={latest['items']}, total=₹{latest['total']}, "
                    f"created_at={latest['created_at']}, late_gt_7_days={latest['late_shipment_flag']}\n"
                    f"- Suggested status note: {build_suggested_reply(latest)}"
                )
            else:
                blocks.append(f"Order lookup for '{entity}': No matching orders found in store database.")

        if not entities and wants_personal_order and (customer_email or customer_phone):
            orders: list[dict[str, Any]] = []
            if customer_email and hasattr(self.db, "get_orders_for_customer"):
                orders = self.db.get_orders_for_customer(
                    email=customer_email,
                    phone_e164=customer_phone,
                )
            elif customer_phone:
                digits = "".join(ch for ch in customer_phone if ch.isdigit())
                short_phone = digits[-10:] if len(digits) >= 10 else digits
                if short_phone:
                    orders = self.db.search_orders(short_phone).get("orders", [])
            if orders:
                latest = orders[0]
                detected_phone = latest.get("customer_phone")
                blocks.append(
                    f"Logged-in customer order history (showing {len(orders)} order(s), newest first):\n"
                    f"- Latest order {latest['order_id']}: status={latest['status']}, "
                    f"courier={latest['courier'] or 'pending'}, awb={latest['awb'] or 'pending'}, "
                    f"items={latest['items']}, total=₹{latest['total']}, "
                    f"created_at={latest['created_at']}, late_gt_7_days={latest['late_shipment_flag']}\n"
                    f"- Suggested status note: {build_suggested_reply(latest)}"
                )
            else:
                blocks.append("Logged-in customer order history: No past orders found on this account yet.")

        if wants_catalog:
            products = await self.cache.get_json("store:products")
            if products is None:
                products = self.db.list_products()
                await self.cache.set_json("store:products", products, ttl_seconds=120)
            if products:
                total_stock = sum(int(p.get("stock_qty", 0)) for p in products)
                lines = [
                    f"- {p['name']} (SKU {p['sku']}, category={p['category']}): ₹{p['price_inr']} (MRP ₹{p['mrp_inr']}), in_stock={p['stock_qty']}"
                    for p in products
                ]
                blocks.append(
                    f"Live store catalog ({len(products)} core retail SKUs in PostgreSQL, total units in stock={total_stock}):\n"
                    + "\n".join(lines)
                )

            catalog_data = _load_storefront_catalog()
            cup_editions = catalog_data.get("cup_collection_editions", [])
            color_cups = catalog_data.get("bespoke_color_cups", [])
            menu_extras = catalog_data.get("storefront_menu_highlights", [])
            if cup_editions or color_cups:
                cup_lines = [
                    f"- {c['title']} ({c['category']}): ₹{c['price_inr']} — {c['notes']}"
                    for c in cup_editions
                ]
                color_lines = [
                    f"- {v['name']}: {v['style']}"
                    for v in color_cups
                ]
                extra_lines = [
                    f"- {m['name']} ({m['category']}): ₹{m['price_inr']} — {m['notes']}"
                    for m in menu_extras
                ]
                blocks.append(
                    f"Storefront Coffee Cups & Vessel Collection ({len(cup_editions)} designer cup editions + {len(color_cups)} bespoke color sleeves):\n"
                    + "\n".join(cup_lines)
                    + ("\nBespoke 360° Color Cup Sleeves:\n" + "\n".join(color_lines) if color_lines else "")
                    + ("\nAdditional Storefront Drinks & Kits:\n" + "\n".join(extra_lines) if extra_lines else "")
                )

        return blocks, detected_phone

    async def handle_chat(
        self,
        *,
        session_id: str,
        question: str,
        customer_phone: str | None = None,
        customer_email: str | None = None,
    ) -> dict[str, Any]:
        """Handle a single chat request end-to-end with caching, RAG, SQL tools, and failover."""
        sql_blocks, detected_phone = await self._fetch_store_sql_context(
            question,
            customer_phone=customer_phone,
            customer_email=customer_email,
        )
        kb_entries = self.retriever.retrieve(question, top_k=3)
        history_ctx = await self.memory.get_context(session_id, question, older_top_k=2)

        sections: list[str] = []
        if sql_blocks:
            sections.append("[STORE SQL DATA]\n" + "\n\n".join(sql_blocks))
        if kb_entries:
            sections.append("[KNOWLEDGE BASE]\n" + "\n\n".join(e.content for e in kb_entries))
        else:
            sections.append("[KNOWLEDGE BASE]\n(No matching static KB entries found.)")

        history_lines: list[str] = []
        for turn in history_ctx["retrieved_older_turns"]:
            history_lines.append(f"(Relevant earlier {turn['role']}): {turn['content']}")
        for turn in history_ctx["recent_turns"]:
            history_lines.append(f"{turn['role']}: {turn['content']}")
        if history_lines:
            sections.append("[PAST CHAT HISTORY]\n" + "\n".join(history_lines))

        context_block = "\n\n".join(sections)
        now_local = datetime.now().astimezone()
        current_datetime = now_local.strftime("%A, %d %B %Y (%Y-%m-%d), %I:%M %p %Z")
        system_prompt = ASSISTANT_SYSTEM_PROMPT.format(
            current_datetime=current_datetime,
            context_block=context_block,
        )
        preferred_tier, preferred_provider, route_reason = self.select_routing_strategy(
            question, has_sql_and_kb=bool(sql_blocks and kb_entries)
        )

        try:
            llm_result = await self.key_shelf.generate_with_failover(
                system_prompt,
                question,
                preferred_tier=preferred_tier,
                prompt_hint=question,
                preferred_provider=preferred_provider,
            )
            answer_text = llm_result["answer"]
            model_used = llm_result["model_used"]
            slot_used = llm_result["slot_used"]
            tok_in = llm_result["input_tokens"]
            tok_out = llm_result["output_tokens"]
            failovers = llm_result["failover_attempts"]
        except RuntimeError:
            # Safe deterministic fallback if all LLM slots time out or exhaust quota.
            if sql_blocks:
                answer_text = sql_blocks[0]
            elif kb_entries:
                answer_text = kb_entries[0].content
            else:
                answer_text = (
                    "I am temporarily unable to reach our AI assistant, and I want to make sure you get accurate help. "
                    "Please share your order ID or contact our support team."
                )
            model_used = "deterministic-fallback"
            slot_used = "fallback"
            tok_in = 0
            tok_out = 0
            failovers = [{"slot": "all", "error": "exhausted"}]

        phone_to_save = customer_phone or detected_phone
        await self.memory.record_exchange(
            session_id,
            question,
            answer_text,
            customer_phone=phone_to_save,
            model_used=model_used,
        )

        return {
            "session_id": session_id,
            "answer": answer_text,
            "preferred_tier": preferred_tier,
            "route_reason": route_reason,
            "model_used": model_used,
            "slot_used": slot_used,
            "failover_attempts": failovers,
            "sources_used": {
                "store_sql": bool(sql_blocks),
                "kb_ids": [e.doc_id for e in kb_entries],
                "recent_history_turns": len(history_ctx["recent_turns"]),
                "rag_history_turns": len(history_ctx["retrieved_older_turns"]),
            },
            "input_tokens": tok_in,
            "output_tokens": tok_out,
        }
