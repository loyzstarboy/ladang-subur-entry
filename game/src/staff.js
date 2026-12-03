// staff.js — LADANG SUBUR (Farm Tycoon)
// Peran staff + upah + morale. Canon: LEDGER §7.
// Upah HANYA di file ini — modul lain mengimpor dari sini.

export const ROLES = [
  { role: 'Penanam',     wage: 20, work: 'Tanam + panen',         capacity: '1 plot/hari' },
  { role: 'Penggiling',  wage: 25, work: 'Jalankan Penggilingan', capacity: '20 karung/hari' },
  { role: 'PembuatRoti', wage: 30, work: 'Jalankan Toko Roti',    capacity: '15/hari' },
  { role: 'Penjual',     wage: 20, work: 'Jalankan Lapak Pasar',  capacity: '10 customer/hari' },
  { role: 'Pengantar',   wage: 15, work: 'Antar olahan ke Lapak', capacity: '—' },
  { role: 'Mandor',      wage: 35, work: 'Mandor',               capacity: '+20% kecepatan' },
];
export const ROSTER_SPRING = ['Penanam', 'Penggiling', 'Penjual', 'Pengantar'];
export const ROSTER_SUMMER = ['Penanam', 'Penggiling', 'PembuatRoti', 'Penjual', 'Mandor'];
// Transisi Hari 16: Pengantar keluar, PembuatRoti + Mandor masuk (LEDGER §7/§9).
// Upah: Spring 80/hari (20+25+20+15), Summer 130/hari (20+25+30+20+35).

// Sum upah peran di roster. Peran tak dikenal di roster -> upah 0 untuk peran itu.
export function dailyWages(roster) {
  return roster.reduce((sum, role) => {
    const r = ROLES.find((x) => x.role === role);
    return sum + (r ? r.wage : 0);
  }, 0);
}

// 0.5 kalau morale < 40, x1.2 kalau ada Mandor, selainnya 1.0.
// Keduanya bisa kombinasi: 0.5 x 1.2 = 0.6.
export function workSpeed(morale, hasForeman) {
  let speed = 1.0;
  if (morale < 40) speed *= 0.5;
  if (hasForeman) speed *= 1.2;
  return speed;
}

// Tiap staff 1 Roti (kurangi inventory.Roti sejumlah roster; kalau Roti
// kurang, hanya yang kebagian yang +10); morale +10 per staff yang diberi
// makan (maks 100).
export function feedStaff(state) {
  const roster = state.staff.roster;
  const fed = Math.min(roster.length, state.inventory.Roti || 0);
  state.inventory.Roti -= fed;
  state.staff.morale = Math.min(100, state.staff.morale + 10 * fed);
}

// Kalau tidak diberi makan, morale -2/hari (min 0). `fed` = apakah staff
// diberi makan hari itu (true -> tidak ada decay).
export function dailyMorale(state, fed) {
  if (!fed) {
    state.staff.morale = Math.max(0, state.staff.morale - 2);
  }
}
