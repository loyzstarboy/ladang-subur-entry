// regulars.js — LADANG SUBUR (Farm Tycoon)
// 8 regulars bernama + order + loyalty. Canon: LEDGER §6.
// BAGIAN DATA (T026) + dinamika loyalty (T031, di bawah).
// Harga produk BUKAN di sini — harga di crops.js / buildings.js (EGG_PRICE).

export const REGULARS = [
  { name: 'Bu Sari',    product: 'Roti',          weeklyOrder: 10, orderDay: 'Selasa', loyalty: 50, orderBonus: 0 },
  { name: 'Pak Budi',   product: 'Tepung',        weeklyOrder: 5,  orderDay: 'Jumat',  loyalty: 50, orderBonus: 0 },
  { name: 'Mbak Rina',  product: 'KueStroberi',   weeklyOrder: 8,  orderDay: 'Sabtu',   loyalty: 50, orderBonus: 0 },
  { name: 'Mas Joko',   product: 'Pizza',         weeklyOrder: 6,  orderDay: 'Minggu',  loyalty: 50, orderBonus: 0 },
  { name: 'Bu Dewi',    product: 'PaiLabu',       weeklyOrder: 4,  orderDay: 'Rabu',    loyalty: 50, orderBonus: 0 },
  { name: 'Pak Slamet', product: 'KentangGoreng', weeklyOrder: 7,  orderDay: 'Kamis',   loyalty: 50, orderBonus: 0 },
  { name: 'Neng Ayu',   product: 'Selai',         weeklyOrder: 9,  orderDay: 'Senin',   loyalty: 50, orderBonus: 0 },
  { name: 'Kang Udin',  product: 'KueJagung',     weeklyOrder: 5,  orderDay: 'Jumat',   loyalty: 50, orderBonus: 0 },
];
// orderBonus: akumulasi +1 per pemenuhan tepat waktu (maks +5 dari base);
// +2 (bukan +1) kalau saat dipenuhi regular sudah Pelanggan Setia (loyalty
// >= 80). Field ini yang dihitung weeklyOrder() — lihat T031.

// Order minggu ini = base + orderBonus (maks +5 dari base). Regular yang pergi
// (loyalty < 20) ordernya 0 — ia berhenti order selama campaign ini.
export function weeklyOrder(reg) {
  if (regularStatus(reg) === 'pergi') return 0;
  return reg.weeklyOrder + Math.min(reg.orderBonus || 0, 5);
}

// --- Dinamika loyalty (T031) ---

// Penuhi order tepat waktu: loyalty +10 (maks 100) + orderBonus naik
// (+1, atau +2 kalau sesudah naik loyalty >= 80 — Pelanggan Setia).
export function fulfillOrder(reg) {
  reg.loyalty = Math.min(100, reg.loyalty + 10);
  const step = reg.loyalty >= 80 ? 2 : 1;
  reg.orderBonus = Math.min(5, (reg.orderBonus || 0) + step);
}

// Gagal penuhi order (stok tidak ada / pengantar terlambat): loyalty -15 (min 0).
export function failOrder(reg) {
  reg.loyalty = Math.max(0, reg.loyalty - 15);
}

export function regularStatus(reg) {
  if (reg.loyalty < 20) return 'pergi';
  if (reg.loyalty >= 80) return 'setia';
  return 'aktif';
}

// Loyalty >= 80 -> Pelanggan Setia: bayar +10% (harga diurus economy.js).
export function isLoyal(reg) {
  return reg.loyalty >= 80;
}

export function regularsActive(regulars) {
  return regulars.filter((r) => regularStatus(r) !== 'pergi').length;
}
