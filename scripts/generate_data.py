"""Deterministic generator for Part C sample orders (~1,000 rows) and tickets CSVs.

Preserves the exact 4 sample orders and 2 sample tickets from the assignment PDF
at the top of data/orders.csv and data/tickets.csv.
"""

from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

SEED_ORDERS = [
    {
        "order_id": "DB10231",
        "customer_phone": "9876500011",
        "customer_name": "Asha R",
        "created_at": "2026-11-20T10:12:00",
        "status": "shipped",
        "courier": "Delhivery",
        "awb": "DL883201",
        "pincode": "560034",
        "items": "Cold Brew 6-pack x1",
        "total": "540",
    },
    {
        "order_id": "DB10232",
        "customer_phone": "9876500022",
        "customer_name": "Rohit K",
        "created_at": "2026-11-21T14:40:00",
        "status": "delivered",
        "courier": "BlueDart",
        "awb": "BD772110",
        "pincode": "400050",
        "items": "Beans 250g x2",
        "total": "798",
    },
    {
        "order_id": "DB10233",
        "customer_phone": "9876500011",
        "customer_name": "Asha R",
        "created_at": "2026-11-25T09:05:00",
        "status": "packed",
        "courier": "",
        "awb": "",
        "pincode": "560034",
        "items": "Instant Coffee x3",
        "total": "747",
    },
    {
        "order_id": "DB10234",
        "customer_phone": "9876500033",
        "customer_name": "Meera S",
        "created_at": "2026-11-18T18:22:00",
        "status": "returned",
        "courier": "Delhivery",
        "awb": "DL883355",
        "pincode": "110017",
        "items": "Cold Brew 6-pack x1",
        "total": "540",
    },
]

SEED_TICKETS = [
    {
        "ticket_id": "T501",
        "customer_phone": "9876500011",
        "created_at": "2026-11-26T11:00:00",
        "channel": "whatsapp",
        "message": "where is my order??",
        "status": "open",
    },
    {
        "ticket_id": "T502",
        "customer_phone": "9876500033",
        "created_at": "2026-11-26T12:30:00",
        "channel": "email",
        "message": "I never got my coffee, refund please",
        "status": "open",
    },
]

FIRST_NAMES = [
    "Aarav", "Ananya", "Vivaan", "Diya", "Aditya", "Isha", "Kabir", "Neha",
    "Rohan", "Priya", "Siddharth", "Kavya", "Arjun", "Pooja", "Vikram", "Sneha",
    "Karan", "Nisha", "Rahul", "Tanvi", "Nikhil", "Shreya", "Dev", "Riya",
]
LAST_INITIALS = list("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
PINCODES = ["560034", "560001", "400050", "400001", "110017", "110001", "500081", "600001", "411001", "380015"]
PRODUCTS = [
    ("Cold Brew 6-pack", 540),
    ("Hazelnut Cold Brew 6-pack", 570),
    ("Beans 250g", 399),
    ("Instant Coffee", 249),
]
COURIERS = [("Delhivery", "DL"), ("BlueDart", "BD")]
STATUS_WEIGHTS = [("delivered", 45), ("shipped", 28), ("packed", 17), ("returned", 10)]
OPEN_MESSAGES = [
    "Where is my order? It has been days.",
    "Tracking link hasn't updated since dispatch.",
    "Please share my AWB / courier update.",
    "Need urgent delivery update before weekend.",
    "Order still shows shipped, not delivered yet.",
    "Want to confirm delivery slot for my coffee pack.",
]


def generate_datasets(
    output_dir: str | Path = "data",
    total_orders: int = 1000,
    total_tickets: int = 120,
    reference_now: datetime = datetime(2026, 12, 14, 11, 0, 0),
    seed: int = 42,
) -> tuple[Path, Path]:
    """Generate orders.csv and tickets.csv under output_dir and return their paths."""
    rng = random.Random(seed)
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)

    # Build ~550 distinct repeat/single customers so many customers have 2-4 orders.
    customers: list[tuple[str, str, str]] = [
        ("9876500011", "Asha R", "560034"),
        ("9876500022", "Rohit K", "400050"),
        ("9876500033", "Meera S", "110017"),
    ]
    used_phones = {c[0] for c in customers}
    for idx in range(547):
        phone = f"98{76500100 + idx * 17:08d}"[:10]
        while phone in used_phones:
            phone = str(int(phone) + 1)
        used_phones.add(phone)
        name = f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_INITIALS)}"
        pincode = rng.choice(PINCODES)
        customers.append((phone, name, pincode))

    orders: list[dict[str, str]] = list(SEED_ORDERS)
    statuses, weights = zip(*STATUS_WEIGHTS)

    for offset in range(len(SEED_ORDERS), total_orders):
        order_id = f"DB{10231 + offset}"
        phone, name, pincode = rng.choice(customers)
        status = rng.choices(statuses, weights=weights, k=1)[0]

        if status == "shipped":
            # Mix recent shipments (1-5 days) and late shipments (8-22 days ago).
            days_ago = rng.randint(8, 22) if rng.random() < 0.45 else rng.randint(1, 5)
        elif status == "packed":
            days_ago = rng.randint(0, 3)
        else:
            days_ago = rng.randint(3, 35)

        created_dt = reference_now - timedelta(
            days=days_ago,
            hours=rng.randint(0, 23),
            minutes=rng.randint(0, 59),
        )

        if status == "packed":
            courier, awb = "", ""
        else:
            courier_name, prefix = rng.choice(COURIERS)
            courier = courier_name
            # Intentionally leave ~2% shipped/returned rows missing AWB for edge-case testing.
            awb = "" if rng.random() < 0.02 else f"{prefix}{883400 + offset}"

        prod_name, unit_price = rng.choice(PRODUCTS)
        qty = rng.choices([1, 2, 3], weights=[65, 25, 10], k=1)[0]
        orders.append(
            {
                "order_id": order_id,
                "customer_phone": phone,
                "customer_name": name,
                "created_at": created_dt.strftime("%Y-%m-%dT%H:%M:%S"),
                "status": status,
                "courier": courier,
                "awb": awb,
                "pincode": pincode,
                "items": f"{prod_name} x{qty}",
                "total": str(unit_price * qty),
            }
        )

    tickets: list[dict[str, str]] = list(SEED_TICKETS)
    # Guarantee Asha R (9876500011) and several other customers have >1 open ticket.
    multi_open_phones = [o["customer_phone"] for o in orders[4:20]]
    ticket_num = 503
    for phone in ["9876500011", *multi_open_phones[:8]]:
        created_dt = reference_now - timedelta(hours=rng.randint(2, 48))
        tickets.append(
            {
                "ticket_id": f"T{ticket_num}",
                "customer_phone": phone,
                "created_at": created_dt.strftime("%Y-%m-%dT%H:%M:%S"),
                "channel": rng.choice(["whatsapp", "email"]),
                "message": rng.choice(OPEN_MESSAGES),
                "status": "open",
            }
        )
        ticket_num += 1

    while len(tickets) < total_tickets:
        order_row = rng.choice(orders)
        created_dt = reference_now - timedelta(
            days=rng.randint(0, 14), hours=rng.randint(0, 23)
        )
        t_status = "open" if rng.random() < 0.65 else "closed"
        tickets.append(
            {
                "ticket_id": f"T{ticket_num}",
                "customer_phone": order_row["customer_phone"],
                "created_at": created_dt.strftime("%Y-%m-%dT%H:%M:%S"),
                "channel": rng.choice(["whatsapp", "email"]),
                "message": rng.choice(OPEN_MESSAGES),
                "status": t_status,
            }
        )
        ticket_num += 1

    orders_path = out / "orders.csv"
    tickets_path = out / "tickets.csv"

    with orders_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(SEED_ORDERS[0].keys()))
        writer.writeheader()
        writer.writerows(orders)

    with tickets_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(SEED_TICKETS[0].keys()))
        writer.writeheader()
        writer.writerows(tickets)

    return orders_path, tickets_path


if __name__ == "__main__":
    o_path, t_path = generate_datasets()
    print(f"Generated {o_path} and {t_path}")
