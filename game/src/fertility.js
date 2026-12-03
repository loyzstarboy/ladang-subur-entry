// fertility.js — LADANG SUBUR (Farm Tycoon)
// Kesuburan per plot. Canon: LEDGER §3.
// Aturan: panen -15 (monokultur -20), istirahat +5/hari, kompos +20,
// irigasi +10/hari ke semua plot, rotasi +10 saat tanam, <30 = hasil 50%.

import { PALETTE } from './state.js';

const clamp = (v) => Math.max(0, Math.min(100, v));

export function fertilityBand(f) {
  if (f >= 70) return 'subur';
  if (f >= 50) return 'sedang';
  if (f >= 30) return 'capek';
  return 'kritis';
}

export function fertilityColor(f) {
  const band = fertilityBand(f);
  if (band === 'subur') return PALETTE.plotFertile;
  if (band === 'sedang') return PALETTE.plotMid;
  if (band === 'capek') return PALETTE.plotTired;
  return PALETTE.plotCritical;
}

// Hasil panen: 100% kalau kesuburan >= 30, 50% kalau < 30 (LEDGER §3).
export function harvestYieldFactor(plot) {
  return plot.fertility >= 30 ? 1.0 : 0.5;
}

// Panen: -15 normal, -20 kalau monokultur (tanaman sama di plot yang sama
// 2 musim berturut-turut). Clamp 0..100.
export function applyHarvest(plot, isMonoculture) {
  plot.fertility = clamp(plot.fertility - (isMonoculture ? 20 : 15));
}

// Istirahat (plot tidak ditanami): +5/hari.
export function applyRest(plot) {
  plot.fertility = clamp(plot.fertility + 5);
}

// Kompos: +20 (biaya $50 — uang diurus economy.js, BUKAN di sini).
export function applyCompost(plot) {
  plot.fertility = clamp(plot.fertility + 20);
}

// Irigasi (bangunan, pasif): +10/hari ke SEMUA plot.
export function applyIrrigation(plots) {
  for (const plot of plots) plot.fertility = clamp(plot.fertility + 10);
}

// Rotasi: +10 saat tanam kalau ganti tanaman tiap musim.
export function applyRotationBonus(plot) {
  plot.fertility = clamp(plot.fertility + 10);
}

// Rata-rata kesuburan, 1 desimal. Staged Day 28 === 62.0.
export function averageFertility(plots) {
  if (plots.length === 0) return 0;
  const sum = plots.reduce((a, p) => a + p.fertility, 0);
  return Math.round((sum / plots.length) * 10) / 10;
}
