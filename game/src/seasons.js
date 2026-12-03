// seasons.js — LADANG SUBUR (Farm Tycoon)
// Siklus musim + event bernama. Canon: LEDGER §5.
// (Open item LEDGER §15.1 — SELESAI di sini: Summer = Festival Panen Day 28
// dan Winter = Badai Salju dipertahankan verbatim; Spring/Autumn dinamai
// baru — efeknya TIDAK menyentuh angka canon §9.)

export const SEASONS = [
  { name: 'Spring', days: [1, 15],  best: ['Stroberi', 'Tomat'] },
  { name: 'Summer', days: [16, 30], best: ['Gandum', 'Jagung'] },
  { name: 'Autumn', days: [31, 45], best: ['Labu', 'Kentang'] },
  { name: 'Winter', days: [46, 60], best: ['Kentang'] },
];

export const SEASON_EVENTS = [
  { season: 'Spring', day: 8,  name: 'Festival Bibit',
    text: 'Festival Bibit — hujan awal musim: semua plot +5 kesuburan hari ini.',
    effect: { type: 'fertilityAll', value: 5 } },
  { season: 'Summer', day: 28, name: 'Festival Panen',
    text: 'Festival Panen — Roti laku 2× di Day 28.',
    effect: { type: 'breadDouble', value: 2 } },
  { season: 'Autumn', day: 38, name: 'Festival Labu',
    text: 'Festival Labu — harga Labu 2× hari ini (Labu 9 → 18, Pai Labu 54 → 108).',
    effect: { type: 'pumpkinDouble', value: 2 } },
  { season: 'Winter', day: 52, name: 'Badai Salju',
    text: 'Badai Salju — regulars tidak bisa ke Lapak 1 hari.',
    effect: { type: 'noRegulars', value: 1 } },
];

// Hari 1..60 -> nama musim. Di luar 1..60 -> null.
export function seasonOf(day) {
  for (const s of SEASONS) {
    if (day >= s.days[0] && day <= s.days[1]) return s.name;
  }
  return null;
}

// Event di hari itu, atau null kalau tidak ada event.
export function eventOfDay(day) {
  return SEASON_EVENTS.find((e) => e.day === day) || null;
}

// Terapkan efek event hari itu (mutasi state). Selalu catat event di
// state.seasonEvent supaya HUD/render bisa menampilkannya.
// - 'fertilityAll': +5 kesuburan ke semua plot (tidak mengubah uang).
// - 'breadDouble': NO-OP untuk uang — efek SUDAH termasuk dalam 100 Roti
//   Summer canon (SUMMER_REVENUE_LINES). JANGAN tambah pendapatan.
// - 'pumpkinDouble': efek live play saja — harga Labu/PaiLabu 2x diterapkan
//   di economy.js sellProduct() saat event ini aktif.
// - 'noRegulars': tidak ada penjualan ke regulars hari itu, TANPA penalti
//   loyalty — ditegakkan pemanggil (main.js) dengan memeriksa seasonEvent;
//   di sini hanya dicatat.
export function applySeasonEvent(state, event) {
  if (!event) return;
  state.seasonEvent = event;
  if (event.effect.type === 'fertilityAll') {
    for (const plot of state.plots) {
      plot.fertility = Math.max(0, Math.min(100, plot.fertility + event.effect.value));
    }
  }
}
