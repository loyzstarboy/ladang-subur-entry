// probe.js — window.__probe (data-model §12; template game-verification-kit/probe.js)
// Import HANYA dari ./state.js — JANGAN import file game lain dari file ini.
import { LEDGER, LEDGER_FINAL, ledgerSum } from './state.js';

export function buildProbe(game, extraCanon = {}) {
  const s = game.state;
  const sum = ledgerSum();
  return {
    camera: game.camera,
    // layout: { panelName: { x, y, w, h }, ... } — dari computeLayout (render.js).
    // Nama panel STABIL antar versi (checker memakai nama ini di --expect).
    layout: game.layout,
    canon: {
      ledger: {
        rows: Object.fromEntries(LEDGER.map((r) => [r.key, r.value])),
        sum,
        finalOk: sum === LEDGER_FINAL,
        // Di shot tally, gold akhir HARUS sama dengan ledger.
        netOk: s.phase !== 'tally' || sum === s.gold,
      },
      finalGold: LEDGER_FINAL,
      // Angka kanon tambahan dikirim main.js lewat parameter kedua.
      ...extraCanon,
    },
  };
}
