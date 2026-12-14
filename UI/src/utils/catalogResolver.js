import {
  BEAN_PACKETS,
  COLLECTION_CUPS,
  EXTRA_COLLECTION_GALLERY,
  HERO_360_CUPS,
  RTD_CANS,
} from '../data/covaCoffeeData';

function buildUnifiedCatalog() {
  const seen = new Set();
  const items = [];

  const pushItem = (entry) => {
    const key = entry.id || entry.title.toLowerCase();
    if (!entry.title || !entry.image || seen.has(key)) return;
    seen.add(key);
    items.push(entry);
  };

  // Core Cold Brew Cans & Instant Packs
  for (const can of RTD_CANS) {
    pushItem({
      id: can.id,
      title: can.title,
      category: can.badge || 'Cold Brew & Instant',
      subtitle: can.brand || 'Daily Brew Craft',
      details: can.copy,
      priceValue: can.priceValue,
      priceLabel: can.price,
      image: can.canImage,
      keywords: [can.title, can.brand, can.badge, can.copy],
    });
  }

  // Roasted Bean Pouches & Brew Kits
  for (const bag of BEAN_PACKETS) {
    pushItem({
      id: bag.id,
      title: bag.name,
      category: 'Roasted Beans',
      subtitle: bag.subtitle,
      details: bag.tastingNotes || bag.subtitle,
      priceValue: bag.priceValue,
      priceLabel: bag.price,
      image: bag.image,
      keywords: [bag.name, bag.subtitle, bag.roast, bag.tastingNotes],
    });
  }

  // Designer Collection Cups & Combos
  for (const cup of COLLECTION_CUPS) {
    pushItem({
      id: cup.id,
      title: cup.title,
      category: cup.badge || 'Designer Cups & Combos',
      subtitle: cup.subtitle || 'Daily Brew Signature Vessel',
      details: cup.description || cup.subtitle || '',
      priceValue: cup.priceValue,
      priceLabel: cup.price,
      image: cup.image,
      keywords: [cup.title, cup.subtitle, cup.badge, cup.description],
    });
  }

  // Hero 360 Showcase Editions
  for (const heroCup of HERO_360_CUPS) {
    pushItem({
      id: `hero-${heroCup.id}`,
      title: heroCup.title,
      category: heroCup.badge || 'Signature Edition',
      subtitle: heroCup.finish || heroCup.origin,
      details: heroCup.notes || heroCup.origin,
      priceValue: heroCup.priceValue,
      priceLabel: heroCup.price,
      image: heroCup.poster,
      keywords: [heroCup.title, heroCup.shortLabel, heroCup.notes, heroCup.origin],
    });
  }

  // Extra Gallery Editions
  for (const extra of EXTRA_COLLECTION_GALLERY) {
    pushItem({
      id: extra.id,
      title: extra.title,
      category: extra.badge || 'Collector Vessel',
      subtitle: extra.subtitle || '',
      details: extra.description || extra.subtitle || '',
      priceValue: extra.priceValue,
      priceLabel: extra.price,
      image: extra.image,
      keywords: [extra.title, extra.subtitle, extra.description],
    });
  }

  return items;
}

export const UNIFIED_CATALOG_ITEMS = buildUnifiedCatalog();

const KEYWORD_IMAGE_RULES = [
  { test: /olive\s*field|emerald/i, id: 'emerald-vessel' },
  { test: /lavender\s*mist|aqua/i, id: 'instant-value-duo' },
  { test: /caramel\s*crema|caramel|orange/i, id: 'iced-caramel-chill' },
  { test: /burgundy\s*reserve|morning\s+ritual|vietnam/i, id: 'morning-ritual-combo' },
  { test: /matte\s*black\s*088|kofee|smoke|classic\s+cold\s+brew/i, id: 'classic-cold-brew-6pk' },
  { test: /hazelnut/i, id: 'hazelnut-cold-brew-6pk' },
  { test: /instant\s+coffee\s+value\s+duo|instant\s+duo/i, id: 'instant-duo' },
  { test: /instant/i, id: 'instant-coffee-pack' },
  { test: /1\s*kg|roastery\s+bag/i, id: 'beans-1kg' },
  { test: /500g|home\s+cold\s+brew\s+kit/i, id: 'beans-500g' },
  { test: /fine\s+grind|espresso|moka/i, id: 'beans-fine-250g' },
  { test: /coarse/i, id: 'beans-coarse-250g' },
  { test: /filter\s+grind|floral/i, id: 'floral-blue-vessel' },
  { test: /bean|arabica|250g|whole/i, id: 'beans-whole-250g' },
  { test: /icerocks|ice\s*rocks/i, id: 'icerocks-duo' },
  { test: /collector|all-in-one|goulu/i, id: 'collector-box' },
  { test: /iced\s+black|noir|4-pack/i, id: 'iced-noir-starter' },
  { test: /terracotta|botanical/i, id: 'terracotta-edition' },
];

export function resolveCatalogItemForTitle(rawTitle, fallbackPrice = 540) {
  const title = String(rawTitle || '').trim();
  const lower = title.toLowerCase();

  for (const rule of KEYWORD_IMAGE_RULES) {
    if (rule.test.test(lower)) {
      const found = UNIFIED_CATALOG_ITEMS.find((item) => item.id === rule.id);
      if (found) return found;
    }
  }

  // Token overlap fallback against UNIFIED_CATALOG_ITEMS
  const tokens = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && w !== 'daily' && w !== 'brew');
  let best = null;
  let bestScore = 0;
  for (const item of UNIFIED_CATALOG_ITEMS) {
    const hay = `${item.title} ${item.subtitle} ${item.details}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  if (best && bestScore >= 1) return best;

  return {
    id: 'classic-cold-brew-6pk',
    title: title || 'Daily Brew Signature Pack',
    category: 'Daily Brew Reserve',
    subtitle: '100% Arabica Craft Coffee',
    details: 'Small-batch Daily Brew coffee selection packed fresh for pan-India delivery.',
    priceValue: fallbackPrice || 540,
    priceLabel: `₹${fallbackPrice || 540}`,
    image: '/assets/collection/cup-kofee.png',
  };
}

export function parseOrderLineItems(order) {
  const rawSegments = String(order?.items || 'Daily Brew Classic Cold Brew x1')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const totalUnits = rawSegments.reduce((acc, seg) => {
    const match = seg.match(/(?:x|×)\s*(\d+)\s*$/i);
    return acc + (match ? Math.max(1, Number(match[1])) : 1);
  }, 0);

  const approxUnitPrice = Math.max(
    149,
    Math.round((Number(order?.total) || 540) / Math.max(1, totalUnits))
  );

  return rawSegments.map((seg, index) => {
    const qtyMatch = seg.match(/(?:x|×)\s*(\d+)\s*$/i);
    const qty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 1;
    const title = seg.replace(/\s*(?:x|×)\s*\d+\s*$/i, '').trim() || `Item ${index + 1}`;
    const resolved = resolveCatalogItemForTitle(title, approxUnitPrice);

    return {
      key: `${order?.order_id || 'ord'}-${index}`,
      qty,
      itemPayload: {
        id: resolved.id || `reorder-${order?.order_id || 'ord'}-${index}`,
        variantKey: `reorder-${order?.order_id || 'ord'}-${index}::${title}`,
        title,
        subtitle: resolved.subtitle || `From Order ${order?.order_id || ''}`,
        details: resolved.details || '',
        category: resolved.category || 'Daily Brew',
        priceValue: resolved.priceValue || approxUnitPrice,
        image: resolved.image || '/assets/collection/cup-kofee.png',
      },
    };
  });
}

export function extractCatalogMatchesFromChat(userText = '', assistantText = '') {
  const uLower = String(userText || '').toLowerCase();
  const aLower = String(assistantText || '').toLowerCase();

  // Order intent vs pure tracking inquiry
  const isTrackingOnly = /\b(where is|track|status of|cancel|refund status|delayed)\b/i.test(uLower);
  const hasOrderVerb =
    !isTrackingOnly &&
    /\b(order|buy|purchase|add to bag|add to cart|checkout|book|send me|i want to order|place an order|reorder|get me)\b/i.test(
      uLower
    );

  // Extract explicit quantity if mentioned (e.g., "order 2 hazelnut", "buy x3 beans")
  const qtyMatch = uLower.match(/\b(?:order|buy|get me|send me|want|add)\s+(\d+)\b/i) || uLower.match(/(?:x|×)\s*(\d+)\b/i);
  const requestedQty = qtyMatch ? Math.max(1, Math.min(20, Number(qtyMatch[1]))) : 1;

  const combined = `${uLower} ${aLower}`;
  const isProductChat =
    hasOrderVerb ||
    /\b(cold brew|hazelnut|instant|beans|coarse|fine|grind|cup|cups|vessel|emerald|terracotta|vietnam|kofee|combo|kit|menu|price|coffee)\b/i.test(
      uLower
    );

  const orderIds = Array.from(
    new Set(
      (`${userText} ${assistantText}`.match(/\bDB\d{4,}\b/gi) || []).map((id) => id.toUpperCase())
    )
  );

  if (!isProductChat && orderIds.length === 0) {
    return { isOrderIntent: false, requestedQty: 1, products: [], orderIds: [] };
  }

  // Score catalog items with priority for user's prompt first, then assistant text
  const scored = [];
  const seenImages = new Set();
  const stopWords = new Set(['daily', 'brew', 'coffee', 'pack', 'with', 'cold', 'for', 'and', 'the', 'order', 'want', 'show', 'what', 'how']);

  for (const item of UNIFIED_CATALOG_ITEMS) {
    const titleWords = item.title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));
    const subWords = `${item.subtitle || ''} ${item.category || ''}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w));

    let score = 0;
    for (const w of titleWords) {
      if (uLower.includes(w)) score += 6;
      else if (aLower.includes(w)) score += 2;
    }
    for (const w of subWords) {
      if (uLower.includes(w)) score += 3;
      else if (aLower.includes(w)) score += 1;
    }
    if (uLower.includes('cold brew') && item.id === 'classic-cold-brew-6pk') score += 5;
    if (uLower.includes('hazelnut') && item.id === 'hazelnut-cold-brew-6pk') score += 8;
    if (uLower.includes('instant') && item.id === 'instant-coffee-pack') score += 8;
    if ((uLower.includes('bean') || uLower.includes('250g')) && item.id.startsWith('beans-')) score += 4;
    if (uLower.includes('cup') && item.image.includes('/collection/cup-')) score += 3;

    if (score >= 4 && !seenImages.has(item.image)) {
      seenImages.add(item.image);
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  let products = scored.slice(0, hasOrderVerb ? 3 : 4).map((s) => s.item);

  // If user typed a clear order request ("order coffee" etc.) without specific SKU keywords, surface top signature items
  if (hasOrderVerb && products.length === 0) {
    products = UNIFIED_CATALOG_ITEMS.slice(0, 3);
  }

  return {
    isOrderIntent: hasOrderVerb,
    requestedQty,
    products,
    orderIds,
  };
}
