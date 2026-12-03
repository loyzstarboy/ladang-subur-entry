// main.js — loop + input + shot driver + probe hook (data-model §11).
// Fixed-step 1/60. Probe di-set tiap frame: window.__probe = buildProbe(...).
// Angka ekonomi HANYA dari state.js / modul data — tidak ada harga/upah di sini.
// YIELD_PER_PLOT tinggal di crops.js (C-11).
import {
  createGameState, stagedDay28State, assertCanon, GRADES,
} from './state.js';
import { buildProbe } from './probe.js';
import { createRenderer, computeLayout } from './render.js';
import { CROPS, cropById, seasonYield, priceOf, YIELD_PER_PLOT } from './crops.js';
import {
  averageFertility, applyHarvest, applyRest, applyCompost,
  applyIrrigation, applyRotationBonus,
} from './fertility.js';
import { regularsActive, fulfillOrder, failOrder, regularStatus, weeklyOrder, isLoyal } from './regulars.js';
import { feedStaff, dailyMorale } from './staff.js';
import { BUILDINGS, tierPrice, tierEffect, COMPOST_PRICE } from './buildings.js';
import {
  sellProduct, processBatch, dailyUpkeep, addLedgerDay, netTotal, autoSellOverflow,
} from './economy.js';
import { seasonOf, eventOfDay, applySeasonEvent } from './seasons.js';

const STEP = 1 / 60;
const DAY_SECONDS = 5; // 1 hari game = 5 detik live play (playtest 60-120 dtk = 12-24 hari)
const WEEKDAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const CASHIER = { x: 684, y: 600 };
const STALL = { x: 298, y: 600 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(canvas) {
  const renderer = createRenderer(canvas);
  const game = {
    canvas,
    renderer,
    state: createGameState(),
    camera: { x: 0, y: 0, w: 1024, h: 640 },
    layout: {},
    shot: 0,
    staged: false,
    seed: 1,
    rng: mulberry32(1),
    dayTimer: 0,
    fedToday: false,
    step(dt) { stepGame(game, dt); },
    render() {
      game.layout = computeLayout(game.state, game.shot);
      game.state.layout = game.layout;
      renderer.draw(game.state, game.shot);
    },
    stageShot(n) { return stageShot(game, n); },
  };
  game.layout = computeLayout(game.state, 0);
  game.state.layout = game.layout;
  return game;
}

function probeExtra(game) {
  const s = game.state;
  return {
    money: s.money,
    day: s.day,
    stockUsed: s.stock.used,
    stockCap: s.stock.cap,
    fertilityAvg: Math.round(averageFertility(s.plots)),
    regularsActive: regularsActive(s.regulars),
    staffRoles: s.staff.roster.length,
    netTotal: netTotal(s),
  };
}

export function gameLoop(game) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let n = 0;
    while (acc >= STEP && n < 5) {
      if (!game.staged) stepGame(game, STEP);
      acc -= STEP;
      n += 1;
    }
    game.render();
    try {
      window.__probe = buildProbe(game, probeExtra(game));
    } catch (e) { /* probe gagal -> jangan matikan game */ }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// stageShot: n = 1..4 staged Day 28, gambar 2x, lalu window.__shotReady = true.
// n di luar 1..4 -> title live. Posisi koin/feedback staged adalah NILAI TETAP
// (bukan turunan waktu) demi determinisme SC-012.
export async function stageShot(game, n) {
  window.__shotReady = false;
  if (n >= 1 && n <= 4) {
    game.shot = n;
    game.staged = true;
    game.state = stagedDay28State();
    game.state.mode = 'title';
    game.state.seasonEvent = eventOfDay(game.state.day);
    // koin tetap (sketsa R1-top): 5 koin Ø32px lapak -> kasir
    game.state.coins = [
      { x: 430, y: 612, vx: 0, vy: 0, value: priceOf('Gandum', 'fin'), ttl: 1 },
      { x: 483, y: 606, vx: 0, vy: 0, value: priceOf('Gandum', 'fin'), ttl: 1 },
      { x: 536, y: 600, vx: 0, vy: 0, value: priceOf('Gandum', 'fin'), ttl: 1 },
      { x: 589, y: 596, vx: 0, vy: 0, value: priceOf('Gandum', 'fin'), ttl: 1 },
      { x: 642, y: 592, vx: 0, vy: 0, value: priceOf('Gandum', 'fin'), ttl: 1 },
    ];
    game.state.feedback = [{ text: `+$${priceOf('Gandum', 'fin')} ROTI!`, x: 700, y: 530, ttl: 1 }];
    await game.renderer.loadAssets();
    game.render();
    game.render();
    try { window.__probe = buildProbe(game, probeExtra(game)); } catch (e) { /* noop */ }
    window.__shotReady = true;
    return;
  }
  // n lain -> title live
  game.shot = 0;
  game.staged = false;
  game.state = createGameState();
  game.state.mode = 'title';
  await game.renderer.loadAssets();
  game.render();
  window.__shotReady = false;
}

// stepGame: SATU langkah 1/60 dtk.
// Aturan 19a: decay/animasi (koin, feedback, waktu) jalan WALAU game di-pause /
// di-gate — blok animasi di bawah TIDAK berada di dalam blok gate mode.
export function stepGame(game, dt) {
  const s = game.state;
  // --- animasi/decay: SELALU jalan (di luar gate mode) ---
  s.time += dt;
  s.coins = s.coins.filter((c) => {
    const dx = CASHIER.x - c.x;
    const dy = CASHIER.y - c.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) return false;
    const sp = 240;
    c.x += (dx / d) * sp * dt;
    c.y += (dy / d) * sp * dt;
    c.ttl -= dt / 3;
    return c.ttl > 0;
  });
  s.feedback = s.feedback.filter((f) => {
    f.y -= 20 * dt;
    f.ttl -= dt / 2;
    return f.ttl > 0;
  });
  // --- simulasi live: hanya saat mode play ---
  if (s.mode !== 'play') return;
  game.dayTimer += dt;
  if (game.dayTimer >= DAY_SECONDS) {
    game.dayTimer -= DAY_SECONDS;
    dailyTick(game);
  }
}

// C-7: catat transaksi pemain (di luar dailyTick) ke net hari berjalan, supaya
// netTotal(state) live langsung mencerminkan pembelian/penjualan hari itu.
// Dipakai HANYA untuk transaksi klik pemain — penjualan regulars di dalam
// dailyTick SUDAH masuk delta tick (dayNetStart), jadi tidak dicatat dobel.
function recordToday(state, delta) {
  const e = state.dailyNet.find((d) => d.day === state.day);
  if (e) e.net += delta;
  else state.dailyNet.push({ day: state.day, net: delta });
}
// C-5: total stok yang BISA diolah — semua tanaman, bukan cuma Gandum/Tepung.
function totalRawInv(s) { return CROPS.reduce((a, c) => a + (s.inventory[c.raw] ?? 0), 0); }
function totalMidInv(s) { return CROPS.reduce((a, c) => a + (s.inventory[c.mid] ?? 0), 0); }

function spawnSale(game, product, amount) {
  const s = game.state;
  const jx = (game.rng() - 0.5) * 24;
  const jy = (game.rng() - 0.5) * 12;
  s.coins.push({ x: STALL.x + jx, y: STALL.y + jy, vx: 0, vy: 0, value: amount, ttl: 3 });
  const label = product ? `+$${amount} ${product.toUpperCase()}!` : `+$${amount}!`;
  s.feedback.push({ text: label, x: STALL.x + 60, y: 540, ttl: 2 });
}

function dailyTick(game) {
  const s = game.state;
  const dayNetStart = s.money;
  const seasonNow = seasonOf(s.day);
  if (seasonNow) s.season = seasonNow; // seasonOf null di luar 1..60 — jangan timpa
  const ev = eventOfDay(s.day);
  s.seasonEvent = ev;
  if (ev) applySeasonEvent(s, ev);
  // tanaman tumbuh 1 hari; plot kosong istirahat
  s.plots.forEach((p) => {
    if (p.crop && p.status === 'growing') {
      p.daysPlanted = (p.daysPlanted ?? 0) + 1;
      if (p.daysPlanted >= 1) p.status = 'ready';
    } else if (!p.crop) applyRest(p);
  });
  if (s.buildings.some((b) => b.type === 'Irigasi')) applyIrrigation(s.plots);
  // C-6c: Kandang -> Telur +5/hari (tierEffect; laju pecahan diakumulasi di eggCarry).
  const coop = s.buildings.find((b) => b.type === 'Kandang');
  if (coop) {
    const rate = tierEffect('Kandang', coop.tier) || 0;
    s.eggCarry = (s.eggCarry ?? 0) + rate;
    const whole = Math.floor(s.eggCarry);
    if (whole > 0) {
      s.eggCarry -= whole;
      s.inventory.Telur = (s.inventory.Telur ?? 0) + whole;
      const room = Math.max(0, s.stock.cap - s.stock.used);
      s.stock.used += Math.min(whole, room);
    }
  }
  // olah antrean (kalau bangunannya dimiliki) — C-5: SEMUA tanaman, bukan cuma Gandum.
  if (s.buildings.some((b) => b.type === 'Penggilingan')) {
    processBatch(s, 'Penggilingan', totalRawInv(s));
  }
  if (s.buildings.some((b) => b.type === 'TokoRoti')) {
    processBatch(s, 'TokoRoti', totalMidInv(s));
  }
  // regulars: order hari ini
  const weekday = WEEKDAYS[(s.day - 1) % 7];
  const noRegulars = ev && ev.effect && ev.effect.type === 'noRegulars';
  if (!noRegulars) {
    s.regulars.forEach((reg) => {
      if (reg.orderDay !== weekday || regularStatus(reg) === 'pergi') return;
      const have = s.inventory[reg.product] ?? 0;
      const qty = weeklyOrder(reg); // base + orderBonus, 0 kalau pergi
      if (have >= qty) {
        const got = sellProduct(s, reg.product, qty, isLoyal(reg)); // loyal: +10%
        fulfillOrder(reg);
        if (got > 0) { s.money += got; spawnSale(game, reg.product, got); }
      } else {
        failOrder(reg);
      }
    });
  }
  // upah + upkeep, morale
  const upkeep = dailyUpkeep(s);
  s.money -= upkeep;
  if (!game.fedToday) dailyMorale(s, false);
  game.fedToday = false;
  // ledger harian + hari berikutnya.
  // C-7: gabungkan delta tick ke entri hari berjalan — transaksi pemain siang
  // hari sudah dicatat recordToday(); jangan push entri ganda untuk hari yang sama.
  const tickDelta = s.money - dayNetStart;
  const todayEntry = s.dailyNet.find((d) => d.day === s.day);
  if (todayEntry) todayEntry.net += tickDelta;
  else addLedgerDay(s, s.day, tickDelta);
  s.day += 1;
  if (s.day > 60) {
    // victory = net >= batas grade C (dari GRADES state.js); di bawah itu game over (grade D)
    const victoryMin = GRADES.find(([, g]) => g === 'C')[0];
    s.mode = netTotal(s) >= victoryMin ? 'victory' : 'gameover';
  }
}

// --- aksi pemain (klik / tombol) ---
function plotAt(game, x, y) {
  const plots = game.layout.plots ?? [];
  for (let i = 0; i < plots.length; i += 1) {
    const r = plots[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}
function inBox(b, x, y) { return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

// Panen SATU plot — SATU jalur untuk klik per-plot DAN tombol PANEN SEMUA,
// supaya totalnya IDENTIK (Cacat 1, G-1 live 4 Des ~06:01: tombol PANEN
// tidak punya handler, klik jatuh tanpa aksi). Mengembalikan {qty, raw}.
// Logika persis kode lama: hasil = YIELD_PER_PLOT x musim x kesuburan,
// masuk inventory + stok (kelebihan auto-jual 50%), kesuburan -15/-20.
function harvestOne(game, p) {
  const s = game.state;
  const isMono = p.lastCrop === p.crop;
  const factor = seasonYield(p.crop, s.season);
  const yf = p.fertility >= 30 ? 1 : 0.5;
  const qty = Math.max(0, Math.round(YIELD_PER_PLOT * factor * yf));
  const crop = cropById(p.crop);
  if (crop && qty > 0) {
    s.inventory[crop.raw] = (s.inventory[crop.raw] ?? 0) + qty;
    const room = Math.max(0, s.stock.cap - s.stock.used);
    const kept = Math.min(qty, room);
    s.stock.used += kept;
    // stok penuh: kelebihan panen auto-jual 50% (economy.js) + uang masuk
    const overflow = qty - kept;
    if (overflow > 0) {
      const got = autoSellOverflow(s, crop.raw, overflow);
      if (got > 0) { s.money += got; recordToday(s, got); spawnSale(game, crop.raw, got); } // C-7
    }
  }
  applyHarvest(p, isMono);
  p.lastCrop = p.crop;
  p.crop = null;
  p.status = 'empty';
  return { qty, raw: crop ? crop.raw : null };
}

// Tombol PANEN SEMUA: panen SEMUA plot matang SEKALI klik, lewat harvestOne()
// yang sama — totalnya persis seperti panen manual satu-per-satu.
// 0 plot matang -> feedback jujur (tombol tetap merespons, bukan diam).
function harvestAll(game) {
  const s = game.state;
  const ready = s.plots.filter((p) => p.crop && p.status === 'ready');
  if (ready.length === 0) {
    s.feedback.push({ text: 'BELUM ADA YANG MATANG!', x: 512, y: 300, ttl: 2 });
    return;
  }
  let total = 0;
  const byCrop = {};
  ready.forEach((p) => {
    const { qty, raw } = harvestOne(game, p);
    total += qty;
    if (raw) byCrop[raw] = (byCrop[raw] ?? 0) + qty;
  });
  const names = Object.keys(byCrop);
  const label = names.length === 1
    ? `PANEN +${total} ${names[0].toUpperCase()}!`
    : `PANEN +${total} HASIL!`;
  s.feedback.push({ text: label, x: 512, y: 300, ttl: 2 });
}

export function clickGame(game, cx, cy) {
  const s = game.state;
  const rect = game.canvas.getBoundingClientRect();
  const x = ((cx - rect.left) / rect.width) * 1024;
  const y = ((cy - rect.top) / rect.height) * 640;
  const L = game.layout;
  if (s.mode === 'title') { s.mode = 'play'; return; }
  if (s.mode === 'victory' || s.mode === 'gameover') {
    game.state = createGameState(); game.state.mode = 'play'; game.dayTimer = 0; return;
  }
  if (s.mode === 'paused') { s.mode = 'play'; return; }
  if (s.mode === 'profit') { s.mode = 'play'; return; }
  if (s.mode === 'build') {
    // beli bangunan: 2 kolom x 4 baris di panel overlay
    for (let i = 0; i < 8; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 132 + col * 390;
      const by = 176 + row * 88;
      if (x >= bx && x <= bx + 370 && y >= by && y <= by + 76) {
        const type = BUILDINGS[i].type;
        const price = tierPrice(type, 1);
        if (s.money >= price && !s.buildings.some((b) => b.type === type)) {
          s.money -= price;
          recordToday(s, -price); // C-7: pembelian masuk netTotal live hari ini
          s.buildings.push({ type, tier: 1 });
          s.feedback.push({ text: `${type.toUpperCase()} DIBANGUN!`, x: 512, y: 300, ttl: 2 });
        }
        return;
      }
    }
    // C-6b: beli kompos $50 -> +20 kesuburan plot paling capek (tombol footer overlay).
    if (x >= 132 && x <= 502 && y >= 524 && y <= 554) {
      if (s.money >= COMPOST_PRICE) {
        const poorest = [...s.plots].sort((a, b) => a.fertility - b.fertility)[0];
        s.money -= COMPOST_PRICE;
        recordToday(s, -COMPOST_PRICE); // C-7
        applyCompost(poorest);
        s.feedback.push({ text: 'KOMPOS +20 KESUBURAN!', x: 512, y: 300, ttl: 2 });
      } else {
        s.feedback.push({ text: 'UANG TIDAK CUKUP UNTUK KOMPOS!', x: 512, y: 300, ttl: 2 });
      }
      return;
    }
    s.mode = 'play';
    return;
  }
  // mode play
  if (inBox(L.buildPanel, x, y)) { s.mode = 'build'; return; }
  if (inBox(L.chainBand, x, y)) { s.mode = 'profit'; return; }
  // CACAT 1: tombol PANEN SEMUA (badge kuning di bawah grid) — dulu tidak
  // ada handler, klik jatuh tanpa aksi. Sekarang panen semua plot matang.
  if (inBox(L.feedbackBadge, x, y)) { harvestAll(game); return; }
  if (inBox(L.windmill, x, y)) {
    // C-5: olah SEMUA tanaman mentah yang ada di inventory.
    const done = processBatch(s, 'Penggilingan', totalRawInv(s));
    if (done > 0) s.feedback.push({ text: `OLAH ${done} OLAHAN 1!`, x: 512, y: 300, ttl: 2 });
    return;
  }
  if (inBox(L.bakery, x, y)) {
    // C-5: olah SEMUA olahan 1 yang ada di inventory.
    const done = processBatch(s, 'TokoRoti', totalMidInv(s));
    if (done > 0) s.feedback.push({ text: `OLAH ${done} OLAHAN 2!`, x: 512, y: 300, ttl: 2 });
    return;
  }
  if (inBox(L.marketStall, x, y)) {
    const got = sellProduct(s, 'Roti', s.inventory.Roti ?? 0);
    if (got > 0) { s.money += got; recordToday(s, got); spawnSale(game, 'Roti', got); } // C-7
    return;
  }
  const pi = plotAt(game, x, y);
  if (pi >= 0) {
    const p = s.plots[pi];
    if (!p.crop) {
      // C-6a (aturan live-play BARU, keputusan converge): tanam bayar benih =
      // harga mentah tanaman (priceRaw crops.js) — Gandum $10. LEDGER "Benih
      // $750" adalah total Spring run staged, BUKAN harga per tanam.
      const seedPrice = priceOf('Gandum', 'raw');
      if (s.money < seedPrice) {
        s.feedback.push({ text: 'UANG TIDAK CUKUP UNTUK BENIH!', x: 512, y: 300, ttl: 2 });
      } else {
        s.money -= seedPrice;
        recordToday(s, -seedPrice); // C-7
        p.crop = 'Gandum';
        p.status = 'growing';
        p.daysPlanted = 0;
        applyRotationBonus(p);
      }
    } else if (p.status === 'ready') {
      const { qty, raw } = harvestOne(game, p);
      s.feedback.push({ text: `PANEN +${qty} ${raw ? raw.toUpperCase() : ''}!`, x: 512, y: 300, ttl: 2 });
    }
  }
}

export function keyGame(game, key) {
  const s = game.state;
  const k = key.toLowerCase();
  if (k === 'p') { s.mode = s.mode === 'paused' ? 'play' : s.mode === 'play' ? 'paused' : s.mode; return; }
  if (k === 'b') { s.mode = s.mode === 'build' ? 'play' : s.mode === 'play' ? 'build' : s.mode; return; }
  if (k === 'l') { s.mode = s.mode === 'profit' ? 'play' : s.mode === 'play' ? 'profit' : s.mode; return; }
  if (k === 'f' && s.mode === 'play') {
    feedStaff(s);
    game.fedToday = true;
    s.feedback.push({ text: 'STAFF MAKAN ROTI! MORALE +10', x: 512, y: 300, ttl: 2 });
    return;
  }
  if (k === 'escape') { s.mode = s.mode === 'title' ? s.mode : 'title'; }
}

// --- boot ---
function boot() {
  try {
    assertCanon();
  } catch (e) {
    window.__shotError = 'assertCanon gagal: ' + e.message;
    throw e;
  }
  const canvas = document.getElementById('game');
  const game = createGame(canvas);
  window.__game = game;
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? '1');
  game.seed = Number.isFinite(seed) && seed > 0 ? seed : 1;
  game.rng = mulberry32(game.seed);
  const shot = Number(params.get('shot') ?? '0');
  const screen = params.get('screen');
  canvas.addEventListener('click', (e) => clickGame(game, e.clientX, e.clientY));
  window.addEventListener('keydown', (e) => keyGame(game, e.key));
  if (screen === 'paused' || screen === 'victory' || screen === 'gameover' || screen === 'profit' || screen === 'build') {
    game.shot = 0;
    game.staged = true;
    game.state = stagedDay28State();
    // ?screen=profit menampilkan ledger STAGED (angka canon Day 28) — bedakan
    // dari overlay profit live (drawLedgerOverlay membaca flag ini, C-2a).
    game.state.stagedLedger = true;
    game.state.mode = screen;
    if (screen === 'victory') game.state.day = 60;
    if (screen === 'gameover') game.state.day = 60;
    game.renderer.loadAssets().then(() => { game.render(); window.__shotReady = true; });
  } else if (shot >= 1 && shot <= 4) {
    stageShot(game, shot).catch((e) => { window.__shotError = String(e && e.message ? e.message : e); });
  } else {
    game.renderer.loadAssets().then(() => game.render());
  }
  gameLoop(game);
}

if (typeof document !== 'undefined') boot();
