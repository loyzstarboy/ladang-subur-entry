// buildings.js — LADANG SUBUR (Farm Tycoon)
// 8 tipe bangunan x 3 tier. Canon: LEDGER §8.
// Rumus canon: Tier 2 = 2x harga Tier 1, efek +50%. Tier 3 = 3x harga Tier 1,
// efek +100%. Tabel di bawah ini DITURUNKAN dari rumus itu — harga eksak,
// efek eksak. (Open item LEDGER §15.2 — SELESAI di sini.)
// Harga HANYA di file ini — modul lain mengimpor dari sini.

export const BUILDINGS = [
  { type: 'Kebun',        priceT1: 300, effectT1: '+2 plot',           effectUnit: 'plot' },
  { type: 'Penggilingan', priceT1: 600, effectT1: '20 karung/hari',   effectUnit: 'karung/hari' },
  { type: 'TokoRoti',     priceT1: 800, effectT1: '15/hari',          effectUnit: '/hari' },
  { type: 'Kandang',      priceT1: 400, effectT1: '5 telur/hari',     effectUnit: 'telur/hari' },
  { type: 'Gudang',       priceT1: 500, effectT1: '+50 kapasitas',    effectUnit: 'kapasitas' },
  { type: 'Irigasi',      priceT1: 700, effectT1: '+10 kesuburan/hari', effectUnit: 'kesuburan/hari' },
  { type: 'Kompos',       priceT1: 200, effectT1: '1 kompos/hari',    effectUnit: 'kompos/hari' },
  { type: 'LapakPasar',   priceT1: 350, effectT1: '10 customer/hari', effectUnit: 'customer/hari' },
];

// TIER_TABLE — harga + efek numerik per tier (tierEffect boleh pecahan:
// 22,5 / 7,5 / 1,5 — diakumulasi, bukan dibulatkan per hari; spec §5).
export const TIER_TABLE = [
  { type: 'Kebun',        tiers: [
    { tier: 1, price: 300,  effect: 2 }, { tier: 2, price: 600,  effect: 3 },
    { tier: 3, price: 900,  effect: 4 } ] },
  { type: 'Penggilingan', tiers: [
    { tier: 1, price: 600,  effect: 20 }, { tier: 2, price: 1200, effect: 30 },
    { tier: 3, price: 1800, effect: 40 } ] },
  { type: 'TokoRoti',     tiers: [
    { tier: 1, price: 800,  effect: 15 }, { tier: 2, price: 1600, effect: 22.5 },
    { tier: 3, price: 2400, effect: 30 } ] },
  { type: 'Kandang',      tiers: [
    { tier: 1, price: 400,  effect: 5 }, { tier: 2, price: 800,  effect: 7.5 },
    { tier: 3, price: 1200, effect: 10 } ] },
  { type: 'Gudang',       tiers: [
    { tier: 1, price: 500,  effect: 50 }, { tier: 2, price: 1000, effect: 75 },
    { tier: 3, price: 1500, effect: 100 } ] },
  { type: 'Irigasi',      tiers: [
    { tier: 1, price: 700,  effect: 10 }, { tier: 2, price: 1400, effect: 15 },
    { tier: 3, price: 2100, effect: 20 } ] },
  { type: 'Kompos',       tiers: [
    { tier: 1, price: 200,  effect: 1 }, { tier: 2, price: 400,  effect: 1.5 },
    { tier: 3, price: 600,  effect: 2 } ] },
  { type: 'LapakPasar',   tiers: [
    { tier: 1, price: 350,  effect: 10 }, { tier: 2, price: 700,  effect: 15 },
    { tier: 3, price: 1050, effect: 20 } ] },
];

export function buildingById(type) {
  return BUILDINGS.find((b) => b.type === type);
}

// priceT1 x tier (tier 1..3). Tipe / tier tak dikenal -> undefined.
export function tierPrice(type, tier) {
  const b = buildingById(type);
  if (!b || tier < 1 || tier > 3) return undefined;
  return b.priceT1 * tier;
}

// Laju / angka efek tier itu (boleh pecahan). Tipe / tier tak dikenal -> undefined.
export function tierEffect(type, tier) {
  const row = TIER_TABLE.find((t) => t.type === type);
  if (!row) return undefined;
  const entry = row.tiers.find((t) => t.tier === tier);
  return entry ? entry.effect : undefined;
}

export const MAX_PLOTS = 16;            // total plot maks (mulai 12)
export const START_PLOTS = 12;
export const START_STOCK_CAP = 120;
export const COMPOST_PRICE = 50;        // $ per kompos beli (LEDGER §3)
export const EGG_PRICE = 15;            // $ per telur (LEDGER §8: 5/hari = $75/hari)
