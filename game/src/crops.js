// crops.js — LADANG SUBUR (Farm Tycoon)
// 6 tanaman, rantai 3 tahap, musim terbaik. Canon: LEDGER §4–§5.
// Harga HANYA di file ini (untuk tanaman) — modul lain mengimpor dari sini.

export const CROPS = [
  // { id, name, raw, mid, midName, fin, finName, priceRaw, priceMid, priceFin,
  //   bestSeasons }
  { id: 'Gandum',   name: 'Gandum',   raw: 'Gandum',   mid: 'Tepung',       midName: 'Tepung',
    fin: 'Roti',          finName: 'Roti',          priceRaw: 10, priceMid: 25, priceFin: 60,
    bestSeasons: ['Summer'] },
  { id: 'Jagung',   name: 'Jagung',   raw: 'Jagung',   mid: 'TepungJagung', midName: 'Tepung Jagung',
    fin: 'KueJagung',     finName: 'Kue Jagung',     priceRaw: 8,  priceMid: 20, priceFin: 48,
    bestSeasons: ['Summer'] },
  { id: 'Stroberi', name: 'Stroberi', raw: 'Stroberi', mid: 'Selai',        midName: 'Selai',
    fin: 'KueStroberi',   finName: 'Kue Stroberi',   priceRaw: 12, priceMid: 30, priceFin: 72,
    bestSeasons: ['Spring'] },
  { id: 'Tomat',    name: 'Tomat',    raw: 'Tomat',    mid: 'Saus',         midName: 'Saus',
    fin: 'Pizza',         finName: 'Pizza',          priceRaw: 10, priceMid: 25, priceFin: 60,
    bestSeasons: ['Spring'] },
  { id: 'Labu',     name: 'Labu',     raw: 'Labu',     mid: 'PureLabu',     midName: 'Pure Labu',
    fin: 'PaiLabu',       finName: 'Pai Labu',       priceRaw: 9,  priceMid: 22, priceFin: 54,
    bestSeasons: ['Autumn'] },
  { id: 'Kentang',  name: 'Kentang',  raw: 'Kentang',  mid: 'Keripik',      midName: 'Keripik',
    fin: 'KentangGoreng', finName: 'Kentang Goreng', priceRaw: 7,  priceMid: 18, priceFin: 42,
    bestSeasons: ['Autumn', 'Winter'] },
];

// Hasil panen per plot (unit bahan mentah). BUKAN harga — jumlah unit panen;
// harga per unit tetap dari priceOf di file ini. (Dipindah dari main.js, C-11.)
export const YIELD_PER_PLOT = 10;

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// Pengali total rantai = priceFin / priceRaw — 6 untuk SEMUA tanaman (LEDGER §4).
export function chainMultiplier(cropId) {
  const crop = cropById(cropId);
  if (!crop) return undefined;
  return crop.priceFin / crop.priceRaw;
}

// stage: 'raw' | 'mid' | 'fin'. Tanaman / stage tak dikenal -> undefined.
export function priceOf(cropId, stage) {
  const crop = cropById(cropId);
  if (!crop) return undefined;
  if (stage === 'raw') return crop.priceRaw;
  if (stage === 'mid') return crop.priceMid;
  if (stage === 'fin') return crop.priceFin;
  return undefined;
}

// (T035) Hasil panen per musim: 1,0 di musim terbaik, 0,5 di luar musim
// (LEDGER §5). Tanaman tak dikenal -> undefined.
export function seasonYield(cropId, season) {
  const crop = cropById(cropId);
  if (!crop) return undefined;
  return crop.bestSeasons.includes(season) ? 1.0 : 0.5;
}
