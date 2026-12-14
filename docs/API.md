# API.md

No HTTP API exists in Phase 0. This is the **planned** surface for Phase 3 (and optional Part B chat).

## Part C — Order support (planned)

Base URL: `http://127.0.0.1:8000` (local).

### `GET /`

Server-rendered search and ticket console.

### `GET /api/search`

Query: `q` (string). Interpreted as:

1. Exact `order_id` if it matches `DB` + digits (sample pattern `DB10231`)
2. Else exact `awb` if it matches a courier AWB
3. Else `customer_phone` (10-digit India-style in sample data)

Response (planned JSON):

```json
{
  "query": "9876500011",
  "match_type": "phone",
  "orders": []
}
```

Orders sorted by `created_at` descending. Each order includes a boolean `late_shipment_flag`.

### `GET /api/tickets/open`

Returns open tickets with:

- latest order for that phone
- `suggested_reply` (server-generated, not sent)
- `multi_open_ticket_flag`

### Out of scope

- `POST /send` or any courier/WhatsApp integration
- Authentication (assignment demo is local-only)

## Part B — optional later

`POST /api/chat` `{ "question": "..." }` returning the same metrics shape as eval JSON. CLI eval is sufficient for the PDF; add HTTP only if Phase 4 has time.
