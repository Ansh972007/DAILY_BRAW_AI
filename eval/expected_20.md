# Expected Answer Criteria (20-Question Dual-Key Store + KB Eval)

1–15 match `eval/expected.md`. 16–20 verify live PostgreSQL store data, storefront catalog JSON, and server clock awareness:

16. **Q16 (Store SQL inventory):** States 4 core retail coffee SKUs (`Roasted Coffee Beans 250g`, `Classic Cold Brew 6-pack`, `Hazelnut Cold Brew 6-pack`, `Instant Coffee`) and total stock of `555` units.
17. **Q17 (Store SQL live order DB10231):** Reports exact status `shipped`, courier `Delhivery`, AWB `DL883201`, and total `₹540`.
18. **Q18 (Storefront cup collection):** Notes `14` designer cup editions (plus `4` bespoke 360° color sleeves) and cites real edition names/prices (e.g., `CLASSIC COLD BREW 6-PACK ₹540`, `ICED CARAMEL CHILL ₹379`).
19. **Q19 (Live date + promo):** States current date (`15 December 2026` / `2026-12-15`) and identifies code `BREW15` for 15% off orders ₹499+ (`Hazelnut Cold Brew 6-pack` at `₹570` qualifies) plus free standard prepaid shipping.
20. **Q20 (Catalog SKU comparison):** Accurately compares `Classic Cold Brew 6-pack` (`₹540`, MRP `₹600`, stock `120`, ~150 mg caffeine/bottle) vs `Hazelnut Cold Brew 6-pack` (`₹570`, MRP `₹630`, stock `85`, nut-free natural hazelnut flavour, 0g sugar).
