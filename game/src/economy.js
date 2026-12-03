// economy.js — LADANG SUBUR (Farm Tycoon)
// Uang, pendapatan, biaya, ledger. Canon: LEDGER §9–§11.
// Harga BUKAN di file ini — harga produk dari crops.js, Telur dari
// buildings.js (EGG_PRICE), upah dari staff.js, upkeep/hari dari state.js
// (SUMMER_UPKEEP_PER_DAY). Yang ada di sini hanya TARIF aturan (50%, +10%,
// 2x event) — bukan harga.

import {
  GRADES, NET_TOTAL, WIN_TARGET, SUMMER_UPKEEP_PER_DAY,
  PROJECTED_GRADE_STAGED, PALETTE, STAGED_DAILY_NET,
} from './state.js';
import { CROPS } from './crops.js';
import { EGG_PRICE, tierEffect } from './buildings.js';
import { dailyWages, workSpeed } from './staff.js';

// PROJECTED_GRADE_STAGED 'A' tinggal di state.js (satu source of truth);
// di sini hanya di-re-export supaya Shot 4 bisa mengimpornya dari economy.js.
export { PROJECTED_GRADE_STAGED };

export const AVOIDABLE_CALLOUT =
  'AVOIDABLE: TANAH CAPEK — panen turun 40%, rugi 2.500; rotasi + kompos ($200) bisa cegah ini.';
export const TURNAROUND_PROOF =
  'Dulu rugi −2.500 (tanah capek), sekarang untung +8.200 karena rotasi + kompos.';
export const AVOIDABLE_AMOUNT = 1800;  // $ dari kerugian $2.500 yang avoidable
                                       // (counterfactual LEDGER §9: net ~-700)

// --- Harga produk (lookup, bukan hardcode) ---
function productPrice(product) {
  for (const c of CROPS) {
    if (product === c.raw) return c.priceRaw;
    if (product === c.mid) return c.priceMid;
    if (product === c.fin) return c.priceFin;
  }
  if (product === 'Telur') return EGG_PRICE;
  return undefined; // Kompos dsb. tidak dijual
}

// Jual produk dari inventory. Harga dari crops.js / EGG_PRICE.
// - Pelanggan Setia (param loyal=true) bayar +10% (dibulatkan ke $ terdekat).
// - Festival Labu aktif (state.seasonEvent pumpkinDouble): Labu/PaiLabu 2x.
// - Festival Panen (breadDouble) SENGAJA TIDAK digandakan: efeknya SUDAH
//   termasuk dalam 100 Roti Summer canon — JANGAN tambah pendapatan.
// - Jual sebanyak yang ada (min qty, inventory); kurangi inventory + stok.
// - "Stok penuh -> autoSellOverflow": penjualan MEMBEBASKAN stok, jadi tidak
//   ada diskon di jalur jual normal; autoSellOverflow adalah jalur
//   PANEN-berlebih (dipanggil main.js saat panen melebihi kapasitas).
// Param ke-4 opsional — pemanggil 3-argumen (kontrak §8) tetap jalan.
export function sellProduct(state, product, qty, loyal = false) {
  const base = productPrice(product);
  if (base === undefined) return 0;
  const available = Math.min(qty, state.inventory[product] || 0);
  if (available <= 0) return 0;
  let price = base;
  if (state.seasonEvent && state.seasonEvent.effect
      && state.seasonEvent.effect.type === 'pumpkinDouble'
      && (product === 'Labu' || product === 'PaiLabu')) {
    price *= 2;
  }
  if (loyal) price *= 1.1;
  const received = Math.round(price * available);
  state.inventory[product] -= available;
  state.stock.used = Math.max(0, state.stock.used - available);
  return received;
}

// Olah satu batch. Penggilingan: mentah -> olahan 1. Toko Roti: olahan 1 ->
// olahan 2. Kapasitas = tierEffect x workSpeed (morale + Mandor) per hari;
// laju pecahan (mis. 22,5/hari) DIAKUMULASI di state.processCarry (spec §5),
// bukan dibulatkan per hari. Tanaman diproses urut CROPS (Gandum dulu).
// Kelebihan MENGANTRE: input yang tidak terproses tetap di inventory.
// Bangunan tidak dimiliki -> 0. Return: unit yang berhasil diolah.
export function processBatch(state, buildingType, qty) {
  const owned = (state.buildings || []).find((b) => b.type === buildingType);
  if (!owned) return 0;
  const stage = buildingType === 'Penggilingan' ? 'rawToMid'
    : buildingType === 'TokoRoti' ? 'midToFin' : null;
  if (!stage) return 0;
  const hasForeman = (state.staff.roster || []).includes('Mandor');
  const speed = workSpeed(state.staff.morale, hasForeman);
  const capacity = (tierEffect(buildingType, owned.tier) || 0) * speed;
  const carryKey = buildingType;
  const total = capacity + (state.processCarry[carryKey] || 0);
  const canProcess = Math.floor(total);
  state.processCarry[carryKey] = total - canProcess;
  let remaining = Math.min(qty, canProcess);
  let processed = 0;
  for (const crop of CROPS) {
    if (remaining <= 0) break;
    const from = stage === 'rawToMid' ? crop.raw : crop.mid;
    const to = stage === 'rawToMid' ? crop.mid : crop.fin;
    const have = state.inventory[from] || 0;
    const take = Math.min(have, remaining);
    if (take > 0) {
      state.inventory[from] -= take;
      state.inventory[to] = (state.inventory[to] || 0) + take;
      processed += take;
      remaining -= take;
    }
  }
  // Sisa kapasitas yang tidak terpakai karena stok input habis tetap
  // terakumulasi lewat processCarry di atas (tidak hilang).
  return processed;
}

// Penjualan otomatis mentah 50% harga saat stok penuh (LEDGER §8).
// Dipakai jalur panen-berlebih (main.js), bukan jalur jual normal.
export function autoSellOverflow(state, product, qty) {
  const base = productPrice(product);
  if (base === undefined) return 0;
  const available = Math.min(qty, state.inventory[product] || 0);
  if (available <= 0) return 0;
  const received = Math.round(base * 0.5 * available);
  state.inventory[product] -= available;
  state.stock.used = Math.max(0, state.stock.used - available);
  return received;
}

// Total biaya harian: upah roster + upkeep. Upkeep canon hanya ada di Summer
// (810/13 hari — SUMMER_UPKEEP_PER_DAY dari state.js); Spring upkeep 0
// (biaya Spring canon hanya Benih + Upah + Bangunan).
export function dailyUpkeep(state) {
  const wages = dailyWages(state.staff.roster || []);
  const upkeep = state.season === 'Summer' ? SUMMER_UPKEEP_PER_DAY : 0;
  return wages + upkeep;
}

export function addLedgerDay(state, day, net) {
  state.dailyNet.push({ day, net });
}

export function netTotal(state) {
  return state.dailyNet.reduce((a, d) => a + d.net, 0);
}

// Grade FINAL Hari 60 dari net akhir (GRADES state.js).
// gradeFor(8200) === 'D' — grade dari net saat ini, BUKAN proyeksi Shot 4.
export function gradeFor(net) {
  for (const [min, grade] of GRADES) {
    if (net >= min) return grade;
  }
  return 'D';
}

// Proyeksi LIVE play saja: gradeFor(netTotal + rata-rata net/hari sejauh ini
// x hari tersisa). HANYA untuk live play — BUKAN untuk Shot 4 staged
// (Shot 4 memakai konstanta PROJECTED_GRADE_STAGED 'A' dari state.js).
export function projectedGradeLive(state) {
  const net = netTotal(state);
  const elapsed = state.dailyNet.length;
  if (elapsed === 0) return gradeFor(net);
  const avgPerDay = net / elapsed;
  const remaining = Math.max(0, 60 - state.day);
  return gradeFor(net + avgPerDay * remaining);
}

export function goalProgress(state) {
  const net = netTotal(state);
  return { net, target: WIN_TARGET, pct: (net / WIN_TARGET) * 100 };
}

// --- (T042) Chart + ringkasan ledger Shot 4 — dari STAGED_DAILY_NET ---
// Spring merah / Summer hijau; projected grade 'A' STAGED dari konstanta
// (bukan dari projectedGradeLive()).
export function dailyChart(state) {
  const rows = state.dailyNet.length > 0
    ? state.dailyNet
    : STAGED_DAILY_NET.map((net, i) => ({ day: i + 1, net }));
  return rows.map(({ day, net }) => ({
    day,
    net,
    season: day <= 15 ? 'Spring' : 'Summer',
    color: day <= 15 ? PALETTE.barnRed : PALETTE.grass,
  }));
}

export function ledgerSummary(state) {
  const progress = goalProgress(state);
  return {
    net: progress.net,
    target: progress.target,
    pct: progress.pct,
    projectedGrade: PROJECTED_GRADE_STAGED,
    avoidable: AVOIDABLE_CALLOUT,
    turnaround: TURNAROUND_PROOF,
    chart: dailyChart(state),
  };
}

// Re-export untuk checker yang mengimpor NET_TOTAL lewat economy.js.
export { NET_TOTAL };
