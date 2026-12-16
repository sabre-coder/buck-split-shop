// Prices are cents. Compare whole packs, never rounded unit prices.
export const limit = 60;
export const units = ["g", "kg", "mL", "L", "each"];

function decimal(value, places, zeroAllowed = false) {
  const raw = String(value).trim();
  if (raw.length > 13 || !/^(?:\d+\.?\d*|\.\d+)$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(".");
  if (fraction.length > places || (!places && raw.includes("."))) return null;
  const number = Number(whole + fraction.padEnd(places, "0"));
  if (number > 100000 * 10 ** places || (!zeroAllowed && number === 0)) return null;
  return number;
}

// The least expensive plan for a product, preferring less excess, then fewer
// shops and fewer packs. Identical offers resolve to the first shop.
export function product(row) {
  const places = row.unit === "each" ? 0 : 3;
  const name = typeof row.name === "string" ? row.name.trim() : "";
  const fields = { name: name && name.length <= 48 ? name : null,
    unit: units.includes(row.unit) ? row.unit : null, need: decimal(row.need, places),
    sizeA: decimal(row.sizeA, places), priceA: decimal(row.priceA, 2),
    sizeB: decimal(row.sizeB, places), priceB: decimal(row.priceB, 2) };
  const invalid = Object.keys(fields).filter(key => fields[key] === null);
  if (invalid.length) return { invalid };
  const { need, sizeA, priceA, sizeB, priceB } = fields;
  const countA = Math.ceil(need / sizeA), countB = Math.ceil(need / sizeB);
  if (Math.max(countA, countB) > 10000) return { invalid: ["need"], tooMany: true };
  const option = (a, b) => ({
    a, b, cost: a * priceA + b * priceB,
    extra: (a * sizeA + b * sizeB - need) / (10 ** places),
  });
  const onlyA = option(countA, 0), onlyB = option(0, countB);
  let both = onlyA;
  // Higher B counts with the same A cannot reduce cost.
  for (let a = 0; a < countA; a++) {
    const next = option(a, Math.ceil((need - a * sizeA) / sizeB));
    const compare = next.cost - both.cost || next.extra - both.extra ||
      Number(!!(next.a && next.b)) - Number(!!(both.a && both.b)) ||
      (next.a + next.b) - (both.a + both.b);
    if (compare < 0) both = next;
  }
  return { name, unit: row.unit, sizeA: Number(row.sizeA), sizeB: Number(row.sizeB),
    priceA, priceB, onlyA, onlyB, both };
}

export function plan(items, fee) {
  const trip = decimal(fee, 2, true);
  if (!Array.isArray(items) || items.length === 0 || items.length > limit)
    return { error: "Use between 1 and " + limit + " items." };
  const rows = items.map(product);
  if (trip === null || rows.some(r => r.invalid)) return { errors: rows.map(r => r.invalid || []),
    tripError: trip === null, tooMany: rows.some(r => r.tooMany) };
  const sum = key => rows.reduce((n, r) => n + r[key].cost, 0);
  const a = sum("onlyA"), b = sum("onlyB"), best = sum("both");
  const single = Math.min(a, b), threshold = single - best;
  // When the shops tie, keep the one-stop option. Never charge travel for
  // a basket that doesn't use both shops.
  const choice = threshold > trip ? "both" : a <= b ? "onlyA" : "onlyB";
  const lines = rows.map(row => ({ ...row, chosen: row[choice] }));
  return { a, b, best, trip, threshold, single, choice, lines,
    cost: choice === "both" ? best + trip : single,
    saving: Math.max(0, threshold - trip) };
}
