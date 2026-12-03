// state.js — LADANG SUBUR (Farm Tycoon)
// Canon ledger + state game — SATU source of truth untuk SEMUA angka.
// Canon: ../LEDGER.md §3–§12. Aritmetika HARUS menutup; assertCanon() dipanggil
// saat boot (dev). Tidak ada angka ekonomi yang di-hardcode di file lain:
// tiap angka HUD = turunan dari LEDGER (atau dari rumus yang ditulis di sini
// sebagai komentar).
//
// Impor di file ini HANYA dari modul data murni (regulars.js, staff.js) —
// keduanya tidak mengimpor state.js, jadi tidak ada siklus impor.

import { REGULARS } from './regulars.js';
import { ROSTER_SUMMER } from './staff.js';

// --- LEDGER canon run (LEDGER §9). Sum HARUS === LEDGER_FINAL. ---
export const LEDGER = [
  { key: 'start',         label: 'Modal awal Day 1',    value: 1500 },
  { key: 'springRevenue', label: 'Spring pendapatan',   value: 3000 },
  { key: 'springCosts',   label: 'Spring biaya',        value: -5500 },
  { key: 'summerRevenue', label: 'Summer pendapatan',   value: 14000 },
  { key: 'summerCosts',   label: 'Summer biaya',        value: -3300 },
];
export const LEDGER_FINAL = 9700;   // 1500 + 3000 - 5500 + 14000 - 3300
export const NET_TOTAL = 8200;      // -2500 + 10700
export const SPRING_NET = -2500;
export const SUMMER_NET = 10700;
export const WIN_TARGET = 25000;    // LEDGER §11
export const GRADES = [             // [batas bawah, grade]
  [30000, 'S'], [25000, 'A'], [20000, 'B'], [15000, 'C'], [-Infinity, 'D'],
];
// Projected grade Shot 4 — NILAI STAGED (konstanta, bukan hasil rumus pace:
// LEDGER §11 menyatakannya tanpa rumus proyeksi; JANGAN "diperbaiki").
export const PROJECTED_GRADE_STAGED = 'A';
// Upkeep Summer per hari — TURUNAN canon: 810 (SUMMER_COST_LINES) / 13 hari.
// Hanya untuk tampilan ledger / dailyUpkeep; bukan angka canon baru.
export const SUMMER_UPKEEP_PER_DAY = 810 / 13;

export function ledgerSum() {
  return LEDGER.reduce((a, r) => a + r.value, 0);
}

export function ledgerOk() {
  return ledgerSum() === LEDGER_FINAL;
}

// Kas kumulatif LEDGER sampai key (inklusif). goldAfter('springCosts') === -1000:
// kas negatif akhir Spring — canon, JANGAN "diperbaiki".
export function goldAfter(key) {
  let total = 0;
  for (const r of LEDGER) {
    total += r.value;
    if (r.key === key) return total;
  }
  return total;
}

// --- Rincian yang HARUS menutup (assert di assertCanon) ---
export const SPRING_REVENUE_LINES = [  // sum === 3000
  { crop: 'Gandum',   qty: 100, price: 10, total: 1000 }, // 100x10
  { crop: 'Stroberi', qty: 100, price: 12, total: 1200 }, // 100x12
  { crop: 'Tomat',    qty: 80,  price: 10, total: 800  }, // 80x10
];
export const SPRING_COST_LINES = [     // sum === 5500
  { label: 'Benih',    total: 750  },
  { label: 'Upah',     total: 1200 }, // 4 staff x 80/hari x 15 hari
  { label: 'Bangunan', total: 3550 }, // 600+800+500+700+350+200+400
];
export const SUMMER_REVENUE_LINES = [  // sum === 14000
  { product: 'Roti',         qty: 100, price: 60, total: 6000  },
  { product: 'Tepung',       qty: 140, price: 25, total: 3500  },
  { product: 'KueStroberi',  qty: 30,  price: 72, total: 2160  },
  { product: 'Pizza',        qty: 20,  price: 60, total: 1200  },
  { product: 'Keripik',      qty: 40,  price: 18, total: 720   },
  { product: 'KentangGoreng',qty: 10,  price: 42, total: 420   },
];
export const SUMMER_COST_LINES = [     // sum === 3300
  { label: 'Benih',   total: 600  },
  { label: 'Upah',    total: 1690 }, // 5 staff x 130/hari x 13 hari
  { label: 'Kompos',  total: 200  }, // 4 kompos x $50
  { label: 'Upkeep',  total: 810  }, // upkeep canon §9 (rincian tidak dirinci ledger)
];
export const SPRING_BUILDINGS = [      // sum harga === 3550 (cek silang buildings.js)
  { type: 'Penggilingan', price: 600 }, { type: 'TokoRoti', price: 800 },
  { type: 'Gudang', price: 500 }, { type: 'Irigasi', price: 700 },
  { type: 'LapakPasar', price: 350 }, { type: 'Kompos', price: 200 },
  { type: 'Kandang', price: 400 },
];

// --- Staged Day 28 (LEDGER §9 + §15 item 3): SNAPSHOT, bukan turunan ---
// Stok 107/120 + kesuburan rata-rata 62 adalah nilai staged yang konsisten
// dengan cerita run. JANGAN dihitung dari rumus lain.
export const STAGED_DAY28 = {
  day: 28, season: 'Summer', money: 9700,
  stockUsed: 107, stockCap: 120,
  fertilityAvg: 62,
  // Nilai per plot (urutan idx 0-11). Sum = 744, rata-rata = 62,0 persis.
  // Band: 5 plot >=80, 4 plot 50-69, 3 plot 30-49 (LEDGER §3).
  plotFertility: [90, 86, 84, 81, 80, 66, 60, 55, 52, 30, 30, 30],
  regularsActive: 8, staffRoles: 5, // 5 dari 6 peran
  incomePerDaySummer: 1077,          // 14000 / 13 = 1076,9 -> tampil 1.077
};
// --- Ledger harian staged Hari 1..28 (untuk chart Shot 4) ---
// Aturan eksak (satu-satunya pembagian yang dipakai): Spring Hari 1-14 = -167,
// Hari 15 = -162 (14x-167 + -162 = -2500); Summer Hari 16-27 = +823,
// Hari 28 = +824 (12x823 + 824 = +10700). assertCanon() memeriksa kedua jumlah.
export const STAGED_DAILY_NET = [
  ...Array(14).fill(-167), -162, ...Array(12).fill(823), 824,
]; // panjang 28; [0] = Hari 1, [27] = Hari 28

// --- Palet (LEDGER §12 + keputusan Art Director) ---
// Rumput #6B9E3F (keputusan Art Director), plot subur tetap #7CB342.
// LEDGER §12 di-update terpisah (T044) supaya barisnya juga pisah.
export const PALETTE = {
  sky: '#87CEEB', sun: '#FFD93D',
  grass: '#6B9E3F',            // RUMPUT — keputusan Art Director (bukan #7CB342)
  plotFertile: '#7CB342',      // plot subur >=70
  plotMid: '#AED581',          // plot sedang 50-69
  plotTired: '#8D6E63',        // plot capek 30-49
  plotCritical: '#5D4037',     // plot kritis <30
  wheatGold: '#FFC107', coinGold: '#FFB300',
  barnRed: '#D32F2F', panelCream: '#FFF8E1',
  ink: '#2E2A26', waterTeal: '#00ACC1',
};
export const TEXT_CONTRAST = { small: 4.5, large: 3.0 }; // <24px / >=24px

export function assertCanon() {
  const fail = (msg) => { throw new Error(`assertCanon: ${msg}`); };
  const sum = (rows, key = 'total') => rows.reduce((a, r) => a + r[key], 0);
  if (!ledgerOk()) fail(`ledgerSum() ${ledgerSum()} !== LEDGER_FINAL ${LEDGER_FINAL}`);
  if (sum(SPRING_REVENUE_LINES) !== 3000) fail(`SPRING_REVENUE_LINES sum ${sum(SPRING_REVENUE_LINES)} !== 3000`);
  if (sum(SPRING_COST_LINES) !== 5500) fail(`SPRING_COST_LINES sum ${sum(SPRING_COST_LINES)} !== 5500`);
  if (sum(SUMMER_REVENUE_LINES) !== 14000) fail(`SUMMER_REVENUE_LINES sum ${sum(SUMMER_REVENUE_LINES)} !== 14000`);
  if (sum(SUMMER_COST_LINES) !== 3300) fail(`SUMMER_COST_LINES sum ${sum(SUMMER_COST_LINES)} !== 3300`);
  if (sum(SPRING_BUILDINGS, 'price') !== 3550) fail(`SPRING_BUILDINGS sum ${sum(SPRING_BUILDINGS, 'price')} !== 3550`);
  if (goldAfter('springCosts') !== -1000) fail(`goldAfter('springCosts') ${goldAfter('springCosts')} !== -1000 (kas akhir Spring canon)`);
  if (SPRING_NET + SUMMER_NET !== NET_TOTAL) fail(`SPRING_NET + SUMMER_NET !== NET_TOTAL ${NET_TOTAL}`);
  if (1500 + NET_TOTAL !== LEDGER_FINAL) fail(`1500 + NET_TOTAL !== LEDGER_FINAL ${LEDGER_FINAL}`);
  const fert = STAGED_DAY28.plotFertility;
  if (fert.length !== 12) fail(`plotFertility panjang ${fert.length} !== 12`);
  const fertSum = fert.reduce((a, v) => a + v, 0);
  if (fertSum !== 744) fail(`plotFertility sum ${fertSum} !== 744`);
  if (Math.round((fertSum / 12) * 10) / 10 !== 62.0) fail(`plotFertility avg !== 62.0`);
  const bands = { subur: 0, sedang: 0, capek: 0 };
  for (const f of fert) {
    if (f >= 80) bands.subur++;
    else if (f >= 50) bands.sedang++;
    else if (f >= 30) bands.capek++;
    else fail(`plotFertility ada nilai <30: ${f} (staged Day 28: 3 plot 30-49)`);
  }
  if (bands.subur !== 5 || bands.sedang !== 4 || bands.capek !== 3) {
    fail(`band plot ${JSON.stringify(bands)} !== { subur: 5, sedang: 4, capek: 3 }`);
  }
  if (STAGED_DAILY_NET.length !== 28) fail(`STAGED_DAILY_NET panjang ${STAGED_DAILY_NET.length} !== 28`);
  const springDaily = STAGED_DAILY_NET.slice(0, 15).reduce((a, v) => a + v, 0);
  const summerDaily = STAGED_DAILY_NET.slice(15).reduce((a, v) => a + v, 0);
  if (springDaily !== -2500) fail(`STAGED_DAILY_NET Hari 1-15 sum ${springDaily} !== -2500`);
  if (summerDaily !== 10700) fail(`STAGED_DAILY_NET Hari 16-28 sum ${summerDaily} !== 10700`);
  if (STAGED_DAY28.money !== LEDGER_FINAL) fail(`STAGED_DAY28.money ${STAGED_DAY28.money} !== LEDGER_FINAL ${LEDGER_FINAL}`);
  if (STAGED_DAY28.fertilityAvg !== 62) fail(`STAGED_DAY28.fertilityAvg !== 62`);
}

// Inventori kosong (Day 1) — satu sumber bentuk inventory.
function emptyInventory() {
  return {
    Gandum: 0, Tepung: 0, Roti: 0,
    Jagung: 0, TepungJagung: 0, KueJagung: 0,
    Stroberi: 0, Selai: 0, KueStroberi: 0,
    Tomat: 0, Saus: 0, Pizza: 0,
    Labu: 0, PureLabu: 0, PaiLabu: 0,
    Kentang: 0, Keripik: 0, KentangGoreng: 0,
    Telur: 0, Kompos: 0,
  };
}

// Tanaman staged per plot (idx 0-11) — snapshot Day 28, BUKAN canon: canon hanya
// menetapkan nilai kesuburan per plot. Summer = musim Gandum/Jagung; 3 plot
// 30 (capek) diistirahatkan supaya konsisten dengan cerita "tanah capek".
const STAGED_PLOT_CROPS = [
  'Gandum', 'Gandum', 'Jagung', 'Jagung', 'Gandum', 'Jagung',
  'Stroberi', 'Tomat', 'Gandum', null, null, null,
];

export function stagedDay28State() {
  const inventory = emptyInventory();
  // Stok staged 107/120: isi inventori dipilih supaya jumlah unit = 107
  // (konsisten dengan stock.used — snapshot, bukan turunan rumus).
  inventory.Gandum = 20; inventory.Tepung = 30; inventory.Roti = 25;
  inventory.Jagung = 10; inventory.KueStroberi = 5; inventory.Pizza = 5;
  inventory.Keripik = 7; inventory.KentangGoreng = 5; // total 107
  return {
    mode: 'title',
    day: STAGED_DAY28.day,
    season: STAGED_DAY28.season,
    time: 0,
    money: STAGED_DAY28.money,
    stock: { used: STAGED_DAY28.stockUsed, cap: STAGED_DAY28.stockCap },
    plots: STAGED_DAY28.plotFertility.map((fertility, id) => ({
      id,
      crop: STAGED_PLOT_CROPS[id],
      fertility,
      status: STAGED_PLOT_CROPS[id] === null ? 'resting' : (id < 5 ? 'ready' : 'growing'),
      lastCrop: STAGED_PLOT_CROPS[id] === null ? (id === 9 ? 'Gandum' : 'Jagung') : null,
      daysPlanted: STAGED_PLOT_CROPS[id] === null ? 0 : 3,
    })),
    inventory,
    buildings: SPRING_BUILDINGS.map((b) => ({ type: b.type, tier: 1 })),
    staff: { roster: [...ROSTER_SUMMER], morale: 70 },
    // Salinan segar — mutasi loyalty di live play tidak boleh mengotori REGULARS.
    regulars: REGULARS.map((r) => ({ ...r })),
    dailyNet: STAGED_DAILY_NET.map((net, i) => ({ day: i + 1, net })),
    // Day 28 = Festival Panen (seasons.js SEASON_EVENTS — ditulis literal di
    // sini untuk menghindari siklus impor state -> seasons -> fertility ->
    // state; isinya HARUS sama dengan SEASON_EVENTS Summer Day 28).
    seasonEvent: {
      season: 'Summer', day: 28, name: 'Festival Panen',
      text: 'Festival Panen — Roti laku 2× di Day 28.',
      effect: { type: 'breadDouble', value: 2 },
    },
    coins: [],
    feedback: [],
    camera: { x: 0, y: 0, w: 1024, h: 640 },
    layout: {},
    // Sisa laju pecahan proses (spec §5: efek tier pecahan diakumulasi,
    // bukan dibulatkan per hari). economy.js yang memakai field ini.
    processCarry: {},
  };
}

export function createGameState() {
  return {
    mode: 'title',
    day: 1,
    season: 'Spring',
    time: 0,
    money: 1500,
    stock: { used: 0, cap: 120 },
    plots: Array.from({ length: 12 }, (_, id) => ({
      id, crop: null, fertility: 100, status: 'empty',
      lastCrop: null, daysPlanted: 0,
    })),
    inventory: emptyInventory(),
    buildings: [],
    staff: { roster: [], morale: 70 },
    regulars: REGULARS.map((r) => ({ ...r })),
    dailyNet: [],
    seasonEvent: null,
    coins: [],
    feedback: [],
    camera: { x: 0, y: 0, w: 1024, h: 640 },
    layout: {},
    processCarry: {},
  };
}
