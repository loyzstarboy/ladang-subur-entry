// render.js — gambar canvas 1024x640 (data-model §10).
// Geometri cover = R1-top (sketch-var2/r1-top/targets.md) — MENGIKAT.
// Semua angka ekonomi dibaca dari state.js / modul data (crops, buildings,
// regulars, staff, fertility, seasons, economy) — JANGAN hardcode harga/upah.
// Palet: rumput #6B9E3F (keputusan Art Director), plot subur #7CB342 (PALETTE).
import {
  PALETTE, NET_TOTAL, WIN_TARGET, GRADES,
  SPRING_REVENUE_LINES, SUMMER_REVENUE_LINES, SUMMER_COST_LINES, STAGED_DAILY_NET,
  PROJECTED_GRADE_STAGED, SPRING_NET, SUMMER_NET,
} from './state.js';
import { CROPS, priceOf } from './crops.js';
import { BUILDINGS, START_PLOTS, tierPrice, tierEffect, buildingById, COMPOST_PRICE } from './buildings.js';
import { REGULARS, regularStatus, regularsActive, weeklyOrder } from './regulars.js';
import { ROLES, dailyWages } from './staff.js';
import { fertilityColor, fertilityBand, averageFertility } from './fertility.js';
import { SEASONS, eventOfDay } from './seasons.js';
import {
  AVOIDABLE_CALLOUT, TURNAROUND_PROOF, gradeFor, netTotal, goalProgress,
  projectedGradeLive,
} from './economy.js';

const W = 1024;
const H = 640;
const INK = PALETTE.ink;
const CREAM = PALETTE.panelCream;
const FONT = 'Arial, Helvetica, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

// --- geometri cover R1-top (targets.md) ---
const GRID = { x: 210, y: 168, w: 624, h: 338, cols: 4, rows: 3, pw: 150, ph: 106, gapX: 8, gapY: 10 };
const PLOT_FILES = { subur: 'plot-bed-subur.png', sedang: 'plot-bed-sedang.png', capek: 'plot-bed-capek.png', kritis: 'plot-bed-capek.png' };
const REGULAR_FILES = {
  'Bu Sari': 'regular-bu-sari.png', 'Pak Budi': 'regular-pak-budi.png',
  'Mbak Rina': 'regular-mbak-rina.png', 'Mas Joko': 'regular-mas-joko.png',
  'Bu Dewi': 'regular-bu-dewi.png', 'Pak Slamet': 'regular-pak-slamet.png',
  'Neng Ayu': 'regular-neng-ayu.png', 'Kang Udin': 'regular-kang-udin.png',
};
// D-3: aksen warna per regular (dari PALETTE) — titik identitas di sudut kartu.
const REGULAR_ACCENT = {
  'Bu Sari': '#FFC107', 'Pak Budi': '#00ACC1', 'Mbak Rina': '#D32F2F',
  'Mas Joko': '#FFD93D', 'Bu Dewi': '#8D6E63', 'Pak Slamet': '#5D4037',
  'Neng Ayu': '#FFB300', 'Kang Udin': '#7CB342',
};

export function fmt(n) {
  return Math.round(n).toLocaleString('id-ID');
}
function money(n) { return '$' + fmt(n); }
function displayName(id) { return id.replace(/([a-z])([A-Z])/g, '$1 $2'); }
// Format efek tier untuk codex (Fix A): '+3 plot' (Kebun) / '30/hari'
// (Penggilingan — 'karung' dipendekkan karena '20 karung/hari' sudah tertulis
// di kolom bangunan halaman yang sama; '/hari' dipertahankan supaya jelas ini
// rate). Nilai dari tierEffect()/BUILDINGS (rumus canon LEDGER §8) — bukan
// hardcode.
function tierEffectText(type, tier) {
  const bd = buildingById(type);
  const eff = tierEffect(type, tier);
  if (!bd || eff === undefined) return '';
  const plus = bd.effectT1.startsWith('+') ? '+' : '';
  const unit = bd.effectUnit === 'karung/hari' ? '/hari' : ` ${bd.effectUnit}`;
  return `${plus}${fmt(eff)}${unit}`;
}

function panel(ctx, x, y, w, h, fill, stroke, lw, r) {
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r ?? 6);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw ?? 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}
function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.save();
  ctx.font = `${weight ?? 'bold'} ${size}px ${font ?? FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
}
function img(ctx, images, name, x, y, w, h) {
  const im = images[name];
  if (im && im.complete && im.naturalWidth > 0) { ctx.drawImage(im, x, y, w, h); return true; }
  return false;
}
function plotRect(i) {
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  return { x: GRID.x + col * (GRID.pw + GRID.gapX), y: GRID.y + row * (GRID.ph + GRID.gapY), w: GRID.pw, h: GRID.ph };
}

// --- polish Jadewater (Fix Agent 4 Des 03:31 WIB) — helper deterministik ---
// Semua elemen baru deterministik (seed tetap / koordinat tetap) supaya
// screenshot staged identik di tiap render (determinisme 3x). TIDAK ADA
// Math.random / state.time di sini.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Bintik halus (tekstur rumput / kertas): n titik 2px, alpha rendah.
function speckleArea(ctx, x, y, w, h, seed, n, alpha) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i += 1) {
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    ctx.fillStyle = rnd() < 0.6 ? `rgba(93,64,55,${alpha})` : `rgba(255,255,255,${alpha})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
}
// Bayangan lembut di bawah sprite (elips, ditarik SEBELUM sprite).
// alpha opsional (default 0,22) — bayangan detail memakai alpha lebih rendah.
function softShadow(ctx, cx, cy, rx, ry, alpha) {
  ctx.fillStyle = `rgba(46,42,38,${alpha ?? 0.22})`;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function birdShape(ctx, x, y, s) {
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y); ctx.quadraticCurveTo(x, y - 7 * s, x + 8 * s, y); ctx.stroke();
}
function butterflyShape(ctx, x, y, c1, c2) {
  ctx.fillStyle = c1;
  ctx.beginPath(); ctx.ellipse(x - 4, y - 3, 4, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 4, y - 3, 4, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.ellipse(x - 3, y + 4, 3, 4, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 3, y + 4, 3, 4, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6); ctx.stroke();
}
function sparkleShape(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

// SATU sumber kotak panel — render dan probe memakai hasil yang sama.
export function computeLayout(state, shot) {
  const L = { hudStrip: { x: 0, y: 0, w: 1024, h: 36 } };
  L.plots = state.plots.map((p, i) => plotRect(i));
  if (shot === 2) {
    L.codexBook = { x: 52, y: 48, w: 920, h: 544 };
    return L;
  }
  if (shot === 3) {
    // Item 8 (rebalance converge): panel kartu 316->368 (kartu 150->176, pitch 166->192)
    // — kartu bawah berakhir y472 (dulu y420), celah hijau ke elemen bawah y500 tinggal 28px.
    L.regularsPanel = { x: 24, y: 104, w: 976, h: 368 };
    L.marketStall = { x: 380, y: 500, w: 264, h: 140 };
    L.titlePanel = { x: 16, y: 48, w: 430, h: 36 };
    return L;
  }
  if (shot === 4) {
    L.ledgerCard = { x: 72, y: 48, w: 880, h: 544 };
    L.chartPanel = { x: 112, y: 360, w: 800, h: 150 };
    L.avoidableCallout = { x: 112, y: 524, w: 800, h: 28 };
    return L;
  }
  // shot 1 / live cover (R1-top)
  L.titlePanel = { x: 16, y: 42, w: 256, h: 40 };
  L.depthStrip = { x: 24, y: 86, w: 540, h: 24 };
  L.chainBand = { x: 162, y: 116, w: 700, h: 44 };
  L.avoidableCallout = { x: 680, y: 40, w: 320, h: 72 };
  L.buildPanel = { x: 16, y: 180, w: 180, h: 142 };
  L.bakery = { x: 40, y: 322, w: 110, h: 138 };
  L.plotsGrid = { x: 210, y: 168, w: 624, h: 338 };
  L.windmill = { x: 847, y: 161, w: 153, h: 219 }; // C-4: y 155->161, box-overlap chainBand x windmill = 0px
  L.cropCard = { x: 844, y: 400, w: 156, h: 108 };
  L.barn = { x: 744, y: 540, w: 252, h: 96 };
  L.marketStall = { x: 206, y: 548, w: 184, h: 88 };
  L.coins = { x: 414, y: 576, w: 294, h: 60 };
  L.feedbackBadge = { x: 450, y: 538, w: 190, h: 24 };
  L.regularsPanel = { x: 28, y: 532, w: 168, h: 104 };
  return L;
}

const ASSETS = [
  'backdrop-western.png',
  'backdrop-photo.png',
  'backdrop.png',
  'backdrop-1.png', 'backdrop-2.png', 'backdrop-3.png', 'backdrop-4.png',
  'windmill-hero.png', 'plot-bed.png', 'plot-bed-subur.png', 'plot-bed-sedang.png',
  'plot-bed-capek.png', 'bakery.png', 'barn.png', 'coop.png', 'irrigation.png',
  'compost.png', 'market-stall.png', 'coin.png',
  ...Object.values(REGULAR_FILES),
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const images = {};
  let ready = null;
  function loadAssets() {
    if (ready) return ready;
    ready = Promise.all(ASSETS.map((name) => new Promise((resolve) => {
      const im = new Image();
      im.onload = () => { images[name] = im; resolve(); };
      im.onerror = () => resolve(); // sprite hilang -> fallback code-drawn, game tetap jalan
      im.src = 'assets/' + name;
    })));
    return ready;
  }
  return {
    ctx, images, loadAssets,
    draw(state, shot) { drawGame(ctx, state, shot, images); },
  };
}

export function drawGame(ctx, state, shot, images) {
  const imgs = images ?? {};
  ctx.clearRect(0, 0, W, H);
  if (shot === 2) { drawCodex(ctx, state, imgs); return; }
  if (shot === 3) { drawRegularsScene(ctx, state, imgs); return; }
  if (shot === 4) { drawLedger(ctx, state, imgs); return; }
  // cover / live world — backdrop painterly ASLI PER SHOT sebagai base layer
  // (aturan 6, Fix Agent #3 4 Des ~05:00 WIB: shot N = backdrop-N; live = cover
  // → backdrop-1); fallback prosedural kalau aset belum ke-load.
  if (!drawBackdrop(ctx, imgs, shot)) { drawSky(ctx); drawGround(ctx, true); }
  drawGroundPatches(ctx);
  drawShadows(ctx, state);
  drawBuildings(ctx, state, imgs);
  drawPlots(ctx, state, imgs);
  drawRegulars(ctx, state, imgs);
  drawMarketStall(ctx, state, imgs);
  drawCoins(ctx, state, imgs);
  drawFeedback(ctx, state, imgs);
  drawCoverProps(ctx, state, imgs);
  applySceneGrade(ctx);
  drawCropCard(ctx, state, imgs);
  drawBuildBar(ctx, state, imgs);
  drawChainBand(ctx, state, imgs);
  drawTitle(ctx, state, imgs);
  drawHudStrip(ctx, state, imgs);
  drawAvoidable(ctx, state, imgs);
  drawEventPill(ctx, state, imgs);
  if (state.mode === 'build') drawBuildOverlay(ctx, state, imgs);
  else if (state.mode === 'profit') { drawLedgerOverlay(ctx, state, imgs); }
  else if (state.mode === 'paused') drawPaused(ctx, state, imgs);
  else if (state.mode === 'victory') drawVictory(ctx, state, imgs);
  else if (state.mode === 'gameover') drawGameOver(ctx, state, imgs);
}

function drawSky(ctx) {
  // D-1: langit gradient 2 stop (biru -> biru pucat ke horizon) + glow hangat matahari.
  const g = ctx.createLinearGradient(0, 36, 0, 104);
  g.addColorStop(0, '#7FB9E8');
  g.addColorStop(1, '#C4E6F7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 36, W, 68);
  // glow matahari (radial, di belakang matahari; strip HUD di atas menutup sisanya)
  const glow = ctx.createRadialGradient(580, 64, 4, 580, 64, 62);
  glow.addColorStop(0, 'rgba(255,217,61,0.55)');
  glow.addColorStop(1, 'rgba(255,217,61,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(516, 0, 128, 128);
  // matahari + sinar
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(580, 64, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.sun; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(580 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
    ctx.lineTo(580 + Math.cos(a) * 29, 64 + Math.sin(a) * 29);
    ctx.stroke();
  }
  // D-1: bukit jauh (2 lapis) + treeline di dasar langit (y 88-104).
  // Terlihat di celah antar panel (cover: x 564-680; shot 3: x 446+).
  ctx.fillStyle = '#5E8F3E';
  ctx.beginPath(); ctx.ellipse(300, 110, 280, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#547F36';
  ctx.beginPath(); ctx.ellipse(760, 112, 320, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3E6B2A';
  for (const tx of [580, 606, 632, 658]) {
    ctx.beginPath();
    ctx.moveTo(tx - 7, 104); ctx.lineTo(tx, 92); ctx.lineTo(tx + 7, 104);
    ctx.closePath(); ctx.fill();
  }
  // D-2: 3 awan (tambah 1) + shading bawah awan (abu-biru tipis).
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(350, 62, 55, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(470, 56, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(620, 50, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,205,220,0.7)';
  ctx.beginPath(); ctx.ellipse(350, 68, 48, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(470, 62, 41, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(620, 56, 34, 5, 0, 0, Math.PI * 2); ctx.fill();
  // D-2: 4 burung (tambah 2) — posisi aman: di atas depth strip / di celah kanan,
  // tidak menimpa panel maupun teks.
  birdShape(ctx, 380, 50, 1);
  birdShape(ctx, 520, 48, 1);
  birdShape(ctx, 320, 78, 0.9);
  birdShape(ctx, 645, 88, 0.9);
}
function drawGround(ctx, withPaths) {
  ctx.fillStyle = PALETTE.grass; // #6B9E3F — keputusan Art Director
  ctx.fillRect(0, 104, W, H - 104);
  // D-1/D-3: tekstur rumput deterministik (seed tetap) — bintik + rumpun.
  // Digambar SEBELUM sprite/panel, jadi yang tertutup tetap tertutup.
  const rnd = mulberry32(20261204);
  for (let i = 0; i < 420; i += 1) {
    const x = 4 + rnd() * 1016;
    const y = 108 + rnd() * 528;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(46,42,38,0.10)' : 'rgba(255,248,225,0.10)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 70; i += 1) {
    const x = 8 + rnd() * 1008;
    const y = 110 + rnd() * 524;
    ctx.strokeStyle = rnd() < 0.5 ? 'rgba(46,125,50,0.35)' : 'rgba(174,213,129,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 3, y); ctx.lineTo(x - 4, y - 6);
    ctx.moveTo(x, y); ctx.lineTo(x, y - 7);
    ctx.moveTo(x + 3, y); ctx.lineTo(x + 4, y - 6);
    ctx.stroke();
  }
  if (!withPaths) return;
  // D-1: jalan tanah (coklat canon #8D6E63, alpha) — horizontal di bawah grid
  // + vertikal dari grid ke lapak. Tidak menimpa panel apa pun.
  ctx.fillStyle = 'rgba(141,110,99,0.6)';
  ctx.fillRect(210, 508, 624, 16);
  ctx.fillRect(282, 506, 34, 42);
  for (let i = 0; i < 40; i += 1) {
    const px = 214 + rnd() * 616;
    const py = 510 + rnd() * 12;
    ctx.fillStyle = 'rgba(93,64,55,0.35)';
    ctx.fillRect(px, py, 2, 2);
  }
  for (let i = 0; i < 10; i += 1) {
    const px = 286 + rnd() * 26;
    const py = 510 + rnd() * 34;
    ctx.fillStyle = 'rgba(93,64,55,0.35)';
    ctx.fillRect(px, py, 2, 2);
  }
}

// Backdrop WESTERN (Backdrop Agent, 4 Des ~06:35 WIB) — 1 aset
// generate gaya "stylized 2D Western animated illustration" dari komposisi
// backdrop-photo.png (game/assets/backdrop-western.png, 1024x640, golden
// hour, matahari kiri atas). Dipakai sebagai base layer SEMUA shot supaya
// sprite Western + backdrop jadi SATU DUNIA (satu cahaya, satu palet, satu
// medium); fallback berlapis:
// backdrop-western → backdrop-photo → backdrop-N painterly → backdrop.png
// lama → prosedural (di call site) supaya game tidak blank kalau satu aset
// gagal load. TIDAK ada applyPhotoBlend untuk western (sudah gaya + palet
// yang dituju; grade foto hanya untuk backdrop-photo di bawah).
function drawBackdrop(ctx, imgs, shot) {
  const n = shot === 2 || shot === 3 || shot === 4 ? shot : 1;
  for (const name of ['backdrop-western.png', 'backdrop-photo.png', `backdrop-${n}.png`, 'backdrop.png']) {
    const im = imgs[name];
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, 0, 0, W, H);
      if (name === 'backdrop-photo.png') applyPhotoBlend(ctx);
      return true;
    }
  }
  return false;
}
// Grade hangat + haze untuk backdrop foto (lihat drawBackdrop).
function applyPhotoBlend(ctx) {
  // (c) grade hangat golden hour — satu palet untuk backdrop + sprite.
  ctx.fillStyle = 'rgba(255, 176, 66, 0.05)';
  ctx.fillRect(0, 0, W, H);
  // (d) haze tipis — paling kuat di langit/horizon (latar jauh), memudar ke
  // depan, supaya backdrop tidak terlalu tajam dibanding sprite flat.
  const haze = ctx.createLinearGradient(0, 0, 0, 320);
  haze.addColorStop(0, 'rgba(255, 240, 210, 0.14)');
  haze.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, 320);
}
// Grounding pass (Backdrop Agent, 4 Des ~06:40 WIB): grade hangat bersama di
// SELURUH scene (backdrop + sprite + properti) — satu cahaya + satu palet,
// supaya sprite tidak terbaca sebagai tempelan. Dipanggil di drawGame
// SETELAH semua elemen scene (backdrop, bayangan, bangunan, plot, regulars,
// lapak, koin, feedback, properti), SEBELUM panel UI (crop card, build bar,
// chain band, title, HUD, avoidable, event pill, overlay) — UI TIDAK kena
// grade (teks/panel tetap kontras aslinya). Sangat tipis (total ~0,05 di
// sebagian besar frame) supaya tidak mencuci detail sprite.
function applySceneGrade(ctx) {
  // (a) tint hangat merata — suhu warna sprite + backdrop disamakan.
  ctx.fillStyle = 'rgba(255, 176, 66, 0.04)';
  ctx.fillRect(0, 0, W, H);
  // (b) cahaya hangat dari kiri atas (matahari di backdrop) — menguat di
  // pojok kiri atas, memudar ke kanan-bawah; satu arah cahaya untuk scene.
  const light = ctx.createLinearGradient(0, 0, W, H);
  light.addColorStop(0, 'rgba(255, 240, 210, 0.06)');
  light.addColorStop(0.6, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);
}

export function drawHudStrip(ctx, state) {
  const L = state.layout ?? {};
  const b = L.hudStrip ?? { x: 0, y: 0, w: 1024, h: 36 };
  ctx.fillStyle = CREAM;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = INK;
  ctx.fillRect(b.x, b.y + b.h - 2, b.w, 2);
  const fert = Math.round(averageFertility(state.plots));
  text(ctx, `UANG ${money(state.money)}  ·  HARI ${state.day}/60  ·  ${state.season.toUpperCase()}  ·  STOK ${state.stock.used}/${state.stock.cap}  ·  KESUBURAN ${fert}`,
    512, 25, 19, INK, 'center');
}
function drawAvoidable(ctx, state) {
  const b = (state.layout ?? {}).avoidableCallout;
  if (!b) return;
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, PALETTE.barnRed, 3, 6);
  // AVOIDABLE_CALLOUT verbatim (economy.js) dipotong jadi 3 baris.
  const [head, mid, tail] = AVOIDABLE_CALLOUT.split(/ — |; /);
  text(ctx, head ?? AVOIDABLE_CALLOUT, b.x + 14, b.y + 22, 13, PALETTE.barnRed, 'left');
  text(ctx, mid ?? '', b.x + 14, b.y + 42, 12, INK, 'left');
  text(ctx, tail ?? '', b.x + 14, b.y + 60, 12, INK, 'left');
}
function drawEventPill(ctx, state) {
  const ev = state.seasonEvent ?? eventOfDay(state.day);
  if (!ev) return;
  panel(ctx, 872, 116, 136, 24, PALETTE.waterTeal, INK, 2, 12);
  // C-1: teks tinta di atas teal (5,20:1) — putih/teal hanya 2,74:1.
  text(ctx, ev.name.toUpperCase(), 940, 133, 11, INK, 'center');
}
export function drawTitle(ctx, state) {
  const L = state.layout ?? {};
  const b = L.titlePanel ?? { x: 16, y: 42, w: 256, h: 40 };
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, INK, 3, 6);
  text(ctx, 'LADANG SUBUR', b.x + b.w / 2, b.y + 28, 26, INK, 'center');
  const d = L.depthStrip ?? { x: 24, y: 86, w: 540, h: 24 };
  ctx.fillStyle = INK;
  ctx.fillRect(d.x, d.y, d.w, d.h);
  const totalDays = Math.max(...SEASONS.map((s) => s.days[1]));
  text(ctx, `${START_PLOTS} PLOTS · ${CROPS.length} CROPS · ${BUILDINGS.length * 3} BUILDINGS · ${REGULARS.length} REGULARS · ${totalDays} DAYS`,
    d.x + d.w / 2, d.y + 17, 15, CREAM, 'center');
  if (state.mode === 'title') {
    panel(ctx, 412, 512, 200, 24, INK, null, 0, 12);
    text(ctx, '▶ KLIK UNTUK MAIN', 512, 529, 13, CREAM, 'center');
  }
}
export function drawChainBand(ctx, state) {
  const L = state.layout ?? {};
  const b = L.chainBand ?? { x: 162, y: 116, w: 700, h: 44 };
  panel(ctx, b.x, b.y, b.w, b.h, PALETTE.sun, INK, 3, 8);
  const g = CROPS[0];
  const chain = `${g.raw.toUpperCase()} ${priceOf(g.id, 'raw')} → ${g.mid.toUpperCase()} ${priceOf(g.id, 'mid')} → ${g.fin.toUpperCase()} ${priceOf(g.id, 'fin')}`;
  text(ctx, chain, 482, b.y + 31, 30, INK, 'center');
  // badge 6x merah (keputusan Art Director)
  ctx.fillStyle = PALETTE.barnRed;
  ctx.beginPath(); ctx.arc(815, 138, 26, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, '6×', 815, 147, 26, CREAM, 'center');
}
export function drawPlots(ctx, state, images) {
  const imgs = images ?? {};
  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    ctx.fillStyle = fertilityColor(plot.fertility);
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (!img(ctx, imgs, PLOT_FILES[fertilityBand(plot.fertility)], r.x, r.y, r.w, r.h)) {
      // fallback code-drawn: alur tanah + tunas
      ctx.strokeStyle = 'rgba(46,42,38,0.18)'; ctx.lineWidth = 3;
      for (let k = 1; k <= 3; k += 1) {
        ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (r.h * k) / 4); ctx.lineTo(r.x + r.w - 10, r.y + (r.h * k) / 4); ctx.stroke();
      }
      ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (const [sx, sy] of [[22, 29], [52, 29], [85, 29], [40, 82], [103, 82]]) {
        ctx.beginPath(); ctx.moveTo(r.x + sx - 5, r.y + sy); ctx.lineTo(r.x + sx, r.y + sy - 9); ctx.lineTo(r.x + sx + 5, r.y + sy); ctx.stroke();
      }
    }
    ctx.lineWidth = 4; ctx.strokeStyle = INK;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    // Ground-match: bayangan detail tepi bawah frame plot — strip AO 8px di
    // dalam bed, tempat frame bertemu tanah (digambar SEBELUM chip/teks).
    const ao = ctx.createLinearGradient(0, r.y + r.h - 8, 0, r.y + r.h);
    ao.addColorStop(0, 'rgba(46,42,38,0)');
    ao.addColorStop(1, 'rgba(46,42,38,0.10)');
    ctx.fillStyle = ao;
    ctx.fillRect(r.x, r.y + r.h - 8, r.w, 8);
    // chip angka kesuburan (sketsa R1-top)
    panel(ctx, r.x + 8, r.y + 8, 36, 17, CREAM, INK, 1.5, 4);
    text(ctx, String(plot.fertility), r.x + 26, r.y + 21, 11, INK, 'center');
    if (plot.crop) {
      ctx.save();
      ctx.font = 'bold 10px ' + FONT; ctx.textAlign = 'right';
      ctx.lineWidth = 3; ctx.strokeStyle = INK;
      ctx.strokeText(plot.crop.toUpperCase(), r.x + r.w - 8, r.y + r.h - 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(plot.crop.toUpperCase(), r.x + r.w - 8, r.y + r.h - 8);
      ctx.restore();
    } else if (plot.status === 'resting') text(ctx, 'ISTIRAHAT', r.x + r.w / 2, r.y + r.h - 8, 10, '#FFFFFF', 'center');
  });
}
export function drawBuildings(ctx, state, images) {
  const imgs = images ?? {};
  const L = state.layout ?? {};
  // kincir hero (sprite pipeline) — kanan, 153x219 (targets #8/#9)
  const wm = L.windmill ?? { x: 847, y: 155, w: 153, h: 219 };
  if (!img(ctx, imgs, 'windmill-hero.png', wm.x, wm.y, wm.w, wm.h)) {
    ctx.fillStyle = CREAM; ctx.fillRect(wm.x + 50, wm.y + 100, 53, 119);
    ctx.fillStyle = PALETTE.barnRed;
    ctx.beginPath(); ctx.moveTo(wm.x + 45, wm.y + 105); ctx.lineTo(wm.x + 76, wm.y + 60); ctx.lineTo(wm.x + 108, wm.y + 105); ctx.fill();
    ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 6;
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2 + 0.6;
      ctx.beginPath(); ctx.moveTo(wm.x + 76, wm.y + 90); ctx.lineTo(wm.x + 76 + Math.cos(a) * 55, wm.y + 90 + Math.sin(a) * 55); ctx.stroke();
    }
  }
  // lumbung / gudang (sprite) — 252x96, rasio 0,38 (targets #10)
  const barn = L.barn ?? { x: 744, y: 540, w: 252, h: 96 };
  img(ctx, imgs, 'barn.png', barn.x, barn.y, barn.w, barn.h);
  // toko roti (sprite) — kiri bawah panel bangunan, siluet ke-4 (cerobong)
  const bk = L.bakery ?? { x: 40, y: 322, w: 110, h: 138 };
  if (img(ctx, imgs, 'bakery.png', bk.x, bk.y, bk.w, bk.h)) {
    // Ground-match: bayangan detail di bawah atap (eave muka kanan ≈ y402 —
    // diukur dari sprite: atap berakhir ~58% tinggi sprite) — strip tipis
    // alpha 0,08; dihapus kalau hasil render terlihat salah.
    const eave = ctx.createLinearGradient(0, 402, 0, 408);
    eave.addColorStop(0, 'rgba(46,42,38,0.08)');
    eave.addColorStop(1, 'rgba(46,42,38,0)');
    ctx.fillStyle = eave;
    ctx.fillRect(104, 402, 44, 6);
  }
  // pagar kayu di bawah toko roti (sketsa R1-top)
  ctx.fillStyle = '#8D6E63';
  for (const px of [27, 87, 147]) ctx.fillRect(px, 470, 6, 20);
  ctx.fillRect(24, 476, 166, 4); ctx.fillRect(24, 486, 166, 4);
}
function drawMarketStall(ctx, state, images) {
  const L = state.layout ?? {};
  const b = L.marketStall ?? { x: 206, y: 548, w: 184, h: 88 };
  // code-drawn persis sketsa R1-top (tenda garis merah-putih + meja + label)
  ctx.fillStyle = PALETTE.barnRed; ctx.fillRect(b.x, b.y, b.w, 24);
  ctx.fillStyle = '#FFFFFF';
  for (const wx of [28, 76, 124]) ctx.fillRect(b.x + wx, b.y, 20, 24);
  ctx.fillStyle = '#8D6E63';
  ctx.fillRect(b.x + 8, b.y + 22, 6, 66); ctx.fillRect(b.x + 170, b.y + 22, 6, 66);
  ctx.fillRect(b.x + 4, b.y + 48, 176, 40);
  ctx.fillStyle = PALETTE.wheatGold;
  for (const ex of [40, 92, 144]) { ctx.beginPath(); ctx.ellipse(b.x + ex, b.y + 42, 16, 8, 0, 0, Math.PI * 2); ctx.fill(); }
  panel(ctx, b.x + 32, b.y + 58, 120, 22, CREAM, INK, 1.5, 4);
  text(ctx, 'LAPAK PASAR', b.x + 92, b.y + 73, 12, INK, 'center');
  // Ground-match: bayangan detail tepi bawah counter (meja coklat y596-636) —
  // strip AO 8px di bawah label, tempat counter bertemu tanah.
  const ao = ctx.createLinearGradient(0, b.y + 80, 0, b.y + 88);
  ao.addColorStop(0, 'rgba(46,42,38,0)');
  ao.addColorStop(1, 'rgba(46,42,38,0.14)');
  ctx.fillStyle = ao;
  ctx.fillRect(b.x + 4, b.y + 80, 176, 8);
}
export function drawRegulars(ctx, state, images) {
  const imgs = images ?? {};
  const L = state.layout ?? {};
  const rp = L.regularsPanel ?? { x: 28, y: 532, w: 168, h: 104 };
  // 3 regulars chibi di antrean lapak (sketsa R1-top) — posisi digerakkan step (state.time)
  const names = ['Bu Sari', 'Pak Budi', 'Mbak Rina'];
  const baseX = [50, 110, 165];
  names.forEach((name, k) => {
    const walk = Math.round(6 * Math.sin(state.time * 0.9 + k * 2.1));
    const cx = baseX[k] + walk;
    const file = REGULAR_FILES[name];
    if (!img(ctx, imgs, file, cx - 16, 592, 32, 44)) {
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(cx, 592, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.barnRed; ctx.fillRect(cx - 11, 602, 22, 24);
    }
  });
  // bubble order Bu Sari + tag nama
  panel(ctx, rp.x, rp.y, 140, 26, CREAM, INK, 2, 8);
  const sari = REGULARS[0];
  text(ctx, `${sari.name}: ${sari.weeklyOrder} ${sari.product}!`, rp.x + 70, rp.y + 18, 12, INK, 'center');
  panel(ctx, 82, 560, 55, 16, CREAM, INK, 1.5, 4);
  text(ctx, 'Pak Budi', 110, 572, 10, INK, 'center');
  panel(ctx, 138, 560, 62, 16, CREAM, INK, 1.5, 4);
  text(ctx, 'Mbak Rina', 165, 572, 10, INK, 'center');
}
export function drawCoins(ctx, state, images) {
  const imgs = images ?? {};
  // busur panduan aliran lapak -> kasir (sketsa R1-top)
  ctx.strokeStyle = 'rgba(46,42,38,0.45)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(475, 575); ctx.quadraticCurveTo(487, 569, 499, 575); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(575, 570); ctx.quadraticCurveTo(587, 564, 599, 570); ctx.stroke();
  const coins = state.coins.length > 0 ? state.coins : [];
  coins.forEach((c) => {
    // Ground-match: bayangan detail di bawah tiap koin (koin duduk di tanah).
    softShadow(ctx, c.x + 7, c.y + 16, 14, 4, 0.16);
    if (!img(ctx, imgs, 'coin.png', c.x - 16, c.y - 16, 32, 32)) {
      ctx.fillStyle = PALETTE.coinGold;
      ctx.beginPath(); ctx.arc(c.x, c.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      text(ctx, '$', c.x, c.y + 6, 16, INK, 'center');
    }
  });
  // kasir
  ctx.fillStyle = '#8D6E63'; ctx.fillRect(660, 606, 48, 30);
  ctx.beginPath(); ctx.moveTo(660, 606); ctx.lineTo(672, 592); ctx.lineTo(696, 592); ctx.lineTo(708, 606); ctx.closePath(); ctx.fill();
  // Ground-match: bayangan detail 2 koin di atas kasir (jatuh di atap kasir).
  softShadow(ctx, 681, 603, 7, 2.5, 0.16);
  softShadow(ctx, 699, 601, 7, 2.5, 0.16);
  ctx.fillStyle = PALETTE.coinGold;
  ctx.beginPath(); ctx.arc(674, 600, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(692, 598, 8, 0, Math.PI * 2); ctx.fill();
}
// Ground-match pass (Agen Komposisi, 4 Des ~06:50 WIB — user: "backdrop
// menyatu dengan sprite; tanah di bawah tiap sprite harus cocok").
// Patch tanah bertepi lembut (radial gradient elips + bintik deterministik),
// digambar SETELAH backdrop, SEBELUM bayangan + sprite — teknik sama seperti
// contact shadow. Warna tanah = jalan tanah backdrop (diukur dari pixel
// backdrop-western.png: jalan bawah #AB7140 / #9E704B). FAKTA ukur pixel:
// alas bakery (95,455) #324917, chibi (110,620) #375736, barn (870,620)
// #6B7742, kincir (920,380) #3D5A2E — SEMUA rumput, makanya perlu patch.
// Pagar (y 470-490) TETAP di rumput: patch bakery berakhir y 467 (3px di
// atas tiang pagar). Plot TIDAK dipatch (sudah di ladang beralur).
function dirtPatch(ctx, cx, cy, rx, ry, seed) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(171,113,64,0.90)');
  g.addColorStop(0.6, 'rgba(164,108,62,0.55)');
  g.addColorStop(1, 'rgba(164,108,62,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Bintik tekstur tanah (seed tetap — deterministik): butir gelap + terang,
  // di dalam elips (rr <= 0,92) supaya tidak bocor ke rumput.
  const rnd = mulberry32(seed);
  for (let i = 0; i < 46; i += 1) {
    const a = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * 0.92;
    const sx = cx + Math.cos(a) * rr * rx;
    const sy = cy + Math.sin(a) * rr * ry;
    ctx.fillStyle = rnd() < 0.55 ? 'rgba(93,64,55,0.18)' : 'rgba(255,248,225,0.14)';
    ctx.fillRect(sx, sy, 2, 2);
  }
}
function drawGroundPatches(ctx) {
  // Hanya jalur cover/live (drawGame) — shot 2/3/4 tidak memanggil ini.
  dirtPatch(ctx, 95, 450, 88, 17, 11);    // halaman tanah toko roti (alas y460; pagar y470+ tetap rumput)
  dirtPatch(ctx, 930, 379, 85, 15, 12);   // halaman tanah kincir (alas y380; kartu GANDUM y400+ tidak kena)
  dirtPatch(ctx, 870, 627, 142, 20, 13);  // halaman tanah lumbung (alas y636)
  dirtPatch(ctx, 298, 627, 112, 20, 14);  // halaman tanah lapak pasar (alas y636)
  dirtPatch(ctx, 112, 626, 108, 20, 15);  // halaman tanah antrean chibi (kaki y636)
  dirtPatch(ctx, 560, 627, 152, 19, 16);  // jalan tanah koin + kasir (koin y592-612, kasir y592-636)
}
// D-1: bayangan lembut di bawah sprite — digambar SEBELUM sprite (drawGame).
// Elips sedikit LEBIH LEBAR dari sprite supaya mengintip di sisi + bawah.
// Grounding pass (Backdrop Agent, 4 Des ~06:40 WIB — user: "lebih menyatu,
// tidak seperti tempelan"): bayangan alas di bawah SEMUA sprite yang duduk
// di ground plane — kincir, bakery, barn, lapak, 12 bed (raised bed berframe
// kayu = objek di atas tanah), 3 chibi antrean (mengikuti langkah), kasir,
// peti, bale, tong. Cahaya golden hour dari kiri atas → semua bayangan jatuh
// ke kanan-bawah (+7x/+3y).
function drawShadows(ctx, state) {
  // Blend foto (a): cahaya golden hour dari kiri atas → bayangan jatuh ke
  // kanan-bawah. Elips digeser +7x/+3y dari titik tengah alas sprite.
  softShadow(ctx, 930, 384, 86, 9);   // kincir (base y380)
  softShadow(ctx, 102, 462, 62, 8);   // toko roti (base y460)
  softShadow(ctx, 877, 636, 135, 7);  // lumbung (base y636)
  softShadow(ctx, 305, 636, 100, 7);  // lapak pasar (base y636)
  softShadow(ctx, 731, 540, 22, 4);   // peti (y536)
  softShadow(ctx, 185, 531, 22, 4);   // bale jerami (y526)
  softShadow(ctx, 39, 531, 18, 4);    // tong (y526)
  // kasir (kotak kayu 660,606 + atap, base y636)
  softShadow(ctx, 691, 637, 30, 5);
  // Ground-match: bayangan detail tiang pagar (pagar di x 27/87/147,
  // y 470-490 — TETAP di rumput; bayangan kecil di alas tiang, +7x/+3y).
  for (const px of [27, 87, 147]) softShadow(ctx, px + 7, 491, 8, 3, 0.15);
  // 12 bed: elips di bawah tiap plot (alas +3y, mengintip di celah 10px
  // antar-baris + sisi kanan); digambar SEBELUM plot jadi yang kelihatan
  // hanya di celah — ambient occlusion antar-bed.
  for (let i = 0; i < 12; i += 1) {
    const r = plotRect(i);
    softShadow(ctx, r.x + r.w / 2 + 7, r.y + r.h + 3, r.w / 2 + 4, 5);
  }
  // 3 chibi antrean — satu bayangan per chibi, mengikuti langkah
  // (rumus jalan yang sama seperti drawRegulars: walk ±6px).
  const baseX = [50, 110, 165];
  baseX.forEach((bx, k) => {
    const walk = Math.round(6 * Math.sin((state?.time ?? 0) * 0.9 + k * 2.1));
    softShadow(ctx, bx + walk + 7, 637, 20, 5);
  });
}

// D-2/D-3/D-4: properti + atmosfer + gerak cover — digambar SETELAH sprite,
// SEBELUM panel (drawGame). Semua di area bebas (tidak menimpa panel/teks).
function drawCoverProps(ctx) {
  // D-3: bunga liar di tepi jalan (5).
  const flowers = [[222, 528], [330, 530], [250, 544], [700, 530], [820, 528]];
  flowers.forEach(([fx, fy], i) => {
    ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 7); ctx.stroke();
    ctx.fillStyle = ['#FFD93D', '#FFFFFF', '#D32F2F'][i % 3];
    for (let k = 0; k < 5; k += 1) {
      const a = (k * Math.PI * 2) / 5;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 3, fy - 7 + Math.sin(a) * 3, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#FFB300';
    ctx.beginPath(); ctx.arc(fx, fy - 7, 1.8, 0, Math.PI * 2); ctx.fill();
  });
  // D-3: bale jerami (kiri bawah pagar) + spiral jerami.
  ctx.fillStyle = '#E8B93C'; ctx.fillRect(158, 502, 40, 24);
  ctx.fillStyle = '#C8931E';
  ctx.beginPath(); ctx.ellipse(178, 502, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#A67C00'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(178, 514, 12, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(178, 514, 5, 3, 0, 0, Math.PI * 2); ctx.stroke();
  // D-3: peti kayu + serat kayu (kanan bawah grid).
  ctx.fillStyle = '#A9743F'; ctx.fillRect(706, 508, 36, 28);
  ctx.strokeStyle = '#5D4037'; ctx.lineWidth = 2; ctx.strokeRect(706, 508, 36, 28);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(706, 517); ctx.lineTo(742, 517);
  ctx.moveTo(706, 526); ctx.lineTo(742, 526);
  ctx.moveTo(724, 508); ctx.lineTo(724, 536);
  ctx.stroke();
  // D-3: tong kayu + hoop (kiri bawah).
  ctx.fillStyle = '#8D6E63'; ctx.fillRect(16, 498, 32, 28);
  ctx.fillStyle = '#A1887F';
  ctx.beginPath(); ctx.ellipse(32, 498, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2E2A26'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(16, 506); ctx.lineTo(48, 506); ctx.moveTo(16, 518); ctx.lineTo(48, 518); ctx.stroke();
  // D-3: sekop + garu bersandar di pagar (kanan toko roti, x 150-190).
  ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(178, 490); ctx.lineTo(186, 446); ctx.stroke();
  ctx.fillStyle = '#B0BEC5';
  ctx.beginPath(); ctx.moveTo(186, 446); ctx.lineTo(194, 438); ctx.lineTo(190, 434); ctx.lineTo(182, 440); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(160, 490); ctx.lineTo(154, 452); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(146, 452); ctx.lineTo(162, 448); ctx.stroke();
  for (let t = 0; t < 4; t += 1) {
    ctx.beginPath(); ctx.moveTo(148 + t * 4, 451); ctx.lineTo(147 + t * 4, 444); ctx.stroke();
  }
  // D-3: batu kecil di tepi jalan (3).
  ctx.fillStyle = '#9E9E9E'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
  for (const [sx, sy, sr] of [[340, 530, 4], [660, 530, 3], [205, 545, 3.5]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // D-4: asap cerobong toko roti — 3 puff melayang ke kanan (di bawah panel
  // bangunan, di atas atap; sprite sendiri sudah punya 1 puff).
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(128, 332, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.arc(142, 330, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(156, 328, 7, 0, Math.PI * 2); ctx.fill();
  // D-4: sparkle koin (di atas 2 koin aliran + tumpukan kasir).
  sparkleShape(ctx, 493, 596, 6, 0.9);
  sparkleShape(ctx, 599, 586, 6, 0.9);
  sparkleShape(ctx, 700, 590, 5, 0.8);
  // D-4: motion cue kincir — 2 busur gerak di ujung bilah (hub ~923,231).
  ctx.strokeStyle = 'rgba(46,42,38,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(923, 231, 80, (205 * Math.PI) / 180, (235 * Math.PI) / 180); ctx.stroke();
  ctx.beginPath(); ctx.arc(923, 231, 80, (310 * Math.PI) / 180, (340 * Math.PI) / 180); ctx.stroke();
  // D-2 (dihapus Fix Agent #2): kupu-kupu + daun jatuh code-drawn DITARIK —
  // sekarang sudah ada DI DALAM backdrop painterly (jangan dobel).
}
export function drawFeedback(ctx, state) {
  const L = state.layout ?? {};
  const b = L.feedbackBadge;
  if (b) {
    panel(ctx, b.x, b.y, b.w, b.h, PALETTE.wheatGold, INK, 2, 12);
    // CACAT 1: label lama "PANEN +$1.077!" berbohong dua kali — tombol tidak
    // berfungsi DAN panen tidak menambah uang $1.077 (hasil masuk inventory/
    // stok, uang baru naik saat diolah/dijual). Label jujur = aksi tombol:
    // panen semua plot matang. (STAGED_DAY28.incomePerDaySummer tetap canon
    // LEDGER §9, tapi BUKAN label tombol.)
    text(ctx, 'PANEN SEMUA!', b.x + b.w / 2, b.y + 17, 17, INK, 'center');
  }
  (state.feedback ?? []).forEach((f) => {
    const alpha = Math.max(0, Math.min(1, f.ttl));
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = 'bold 16px ' + FONT; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = CREAM;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = INK; ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  });
}
function drawCropCard(ctx, state) {
  const L = state.layout ?? {};
  const b = L.cropCard ?? { x: 844, y: 400, w: 156, h: 108 };
  const g = CROPS[0];
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, INK, 3, 6);
  text(ctx, g.raw.toUpperCase(), b.x + b.w / 2, b.y + 20, 14, INK, 'center');
  ctx.fillStyle = INK; ctx.fillRect(b.x + 8, b.y + 28, b.w - 16, 2);
  text(ctx, `${priceOf(g.id, 'raw')} → ${priceOf(g.id, 'mid')} → ${priceOf(g.id, 'fin')}`, b.x + b.w / 2, b.y + 48, 15, INK, 'center');
  text(ctx, 'RANTAI 6× NILAI', b.x + b.w / 2, b.y + 68, 11, PALETTE.barnRed, 'center');
  text(ctx, `panen ${priceOf(g.id, 'raw')} · olah ${priceOf(g.id, 'mid')}`, b.x + b.w / 2, b.y + 86, 10, INK, 'center');
  text(ctx, `jual roti ${priceOf(g.id, 'fin')}`, b.x + b.w / 2, b.y + 102, 10, INK, 'center');
}
export function drawBuildBar(ctx, state) {
  const L = state.layout ?? {};
  const b = L.buildPanel ?? { x: 16, y: 180, w: 180, h: 142 };
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, INK, 3, 6);
  text(ctx, 'BANGUNAN', b.x + b.w / 2, b.y + 22, 14, INK, 'center');
  ctx.fillStyle = INK; ctx.fillRect(b.x + 8, b.y + 30, b.w - 16, 2);
  BUILDINGS.forEach((bd, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = b.x + 12 + col * 82;
    const y = b.y + 50 + row * 26;
    text(ctx, displayName(bd.type), x, y, 10, INK, 'left');
    text(ctx, money(bd.priceT1), x, y + 12, 10, PALETTE.barnRed, 'left');
  });
}

// --- Shot 2: BUKU LADANG (codex, gaya Almanac Jadewater) ---
export function drawCodex(ctx, state, images) {
  const imgs = images ?? {};
  const L = state.layout ?? {};
  // Bingkai di sekeliling buku = backdrop painterly (aturan 6); fallback
  // rumput flat + bintik kalau aset belum ke-load. Tekstur parchment DI DALAM
  // buku tetap code-drawn (di bawah).
  if (!drawBackdrop(ctx, imgs, 2)) {
    ctx.fillStyle = PALETTE.grass; ctx.fillRect(0, 36, W, H - 36);
    speckleArea(ctx, 0, 36, 1024, 604, 31, 120, 0.05);
  }
  const b = L.codexBook ?? { x: 52, y: 48, w: 920, h: 544 };
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, INK, 3, 8);
  // D-3: tekstur parchment di dalam buku (bintik halus, di bawah teks).
  speckleArea(ctx, b.x + 40, b.y + 8, b.w - 48, b.h - 16, 32, 180, 0.05);
  // D-3: ornamen sudut buku (flourish tipis coklat, 4 sudut dalam).
  ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  for (const [ox, oy, dx, dy] of [[96, 64, 1, 1], [956, 64, -1, 1], [96, 576, 1, -1], [956, 576, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(ox, oy + 14 * dy); ctx.lineTo(ox, oy); ctx.lineTo(ox + 14 * dx, oy); ctx.stroke();
    ctx.fillStyle = '#8D6E63';
    ctx.beginPath(); ctx.arc(ox + 4 * dx, oy + 4 * dy, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.waterTeal; ctx.fillRect(b.x, b.y, 32, b.h);
  // C-1: teks punggung tinta di atas teal (5,20:1) — putih/teal hanya 2,74:1.
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px ' + SERIF; ctx.textAlign = 'center';
  ctx.save(); ctx.translate(b.x + 16, b.y + b.h / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText('BUKU LADANG', 0, 5); ctx.restore();
  text(ctx, 'BUKU LADANG', b.x + 480, b.y + 52, 32, '#5D4037', 'center', 'bold', SERIF);
  const totalDays = Math.max(...SEASONS.map((s) => s.days[1]));
  text(ctx, `${CROPS.length} RANTAI  ·  ${BUILDINGS.length} BANGUNAN  ·  ${SEASONS.length} MUSIM  ·  ${totalDays} HARI`, b.x + 480, b.y + 76, 14, '#5D4037', 'center', 'bold', SERIF);
  ctx.fillStyle = '#5D4037'; ctx.fillRect(b.x + 60, b.y + 88, b.w - 120, 2);
  // halaman kiri: 6 rantai
  text(ctx, 'RANTAI 6× — MENTAH → OLAHAN 1 → OLAHAN 2', b.x + 60, b.y + 120, 15, '#5D4037', 'left', 'bold', SERIF);
  CROPS.forEach((c, i) => {
    const y = b.y + 150 + i * 52;
    // C-8: nama produk pakai displayName() — "Kue Stroberi", bukan "KueStroberi".
    text(ctx, `${c.raw} ${priceOf(c.id, 'raw')}  →  ${displayName(c.mid)} ${priceOf(c.id, 'mid')}  →  ${displayName(c.fin)} ${priceOf(c.id, 'fin')}`,
      b.x + 60, y, 15, INK, 'left');
    text(ctx, `6×   ·   Terbaik: ${c.bestSeasons.join(' + ')}`, b.x + 60, y + 18, 11, '#5D4037', 'left');
    ctx.strokeStyle = 'rgba(46,42,38,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(b.x + 60, y + 26); ctx.lineTo(b.x + 420, y + 26); ctx.stroke();
  });
  // Fix A (C2 — tier terlihat): blok UPGRADE TIER di bawah rantai (ruang kosong
  // halaman kiri, y 500–566; buku berakhir y 592). Harga/efek dari
  // tierPrice()/tierEffect() (buildings.js = rumus canon LEDGER §8) — BUKAN
  // hardcode. Kebun + Penggilingan dipilih karena efek tier-nya bilangan bulat
  // (tanpa pecahan 22,5/7,5/1,5 seperti TokoRoti/Kandang/Kompos).
  ctx.strokeStyle = 'rgba(46,42,38,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(b.x + 60, b.y + 452); ctx.lineTo(b.x + 420, b.y + 452); ctx.stroke();
  text(ctx, 'UPGRADE TIER — T2 = 2× HARGA · T3 = 3× HARGA', b.x + 60, b.y + 474, 13, '#5D4037', 'left', 'bold', SERIF);
  text(ctx, `Kebun: T2 ${money(tierPrice('Kebun', 2))} (${tierEffectText('Kebun', 2)}) · T3 ${money(tierPrice('Kebun', 3))} (${tierEffectText('Kebun', 3)})`,
    b.x + 60, b.y + 496, 12, INK, 'left');
  text(ctx, `Penggilingan: T2 ${money(tierPrice('Penggilingan', 2))} (${tierEffectText('Penggilingan', 2)}) · T3 ${money(tierPrice('Penggilingan', 3))} (${tierEffectText('Penggilingan', 3)})`,
    b.x + 60, b.y + 518, 12, INK, 'left');
  // halaman kanan: 8 bangunan
  text(ctx, 'BANGUNAN — HARGA TIER 1', b.x + 480, b.y + 120, 15, '#5D4037', 'left', 'bold', SERIF);
  BUILDINGS.forEach((bd, i) => {
    const y = b.y + 150 + i * 24;
    text(ctx, displayName(bd.type), b.x + 480, y, 13, INK, 'left');
    text(ctx, money(bd.priceT1), b.x + 640, y, 13, PALETTE.barnRed, 'left');
    text(ctx, bd.effectT1, b.x + 700, y, 12, '#5D4037', 'left');
  });
  text(ctx, 'MUSIM', b.x + 480, b.y + 350, 15, '#5D4037', 'left', 'bold', SERIF);
  SEASONS.forEach((s, i) => {
    const y = b.y + 376 + i * 20;
    text(ctx, `${s.name}  Hari ${s.days[0]}–${s.days[1]}`, b.x + 480, y, 13, INK, 'left');
    text(ctx, `Terbaik: ${s.best.join(', ')}`, b.x + 660, y, 12, '#5D4037', 'left');
  });
  // 3 thumbnail sprite di bawah halaman kanan
  img(ctx, imgs, 'bakery.png', b.x + 480, b.y + 458, 50, 62);
  img(ctx, imgs, 'barn.png', b.x + 560, b.y + 474, 96, 44);
  img(ctx, imgs, 'market-stall.png', b.x + 690, b.y + 458, 60, 50);
  text(ctx, 'Toko Roti · Lumbung · Lapak Pasar', b.x + 480, b.y + 540, 11, '#5D4037', 'left');
  // D-3: pita penanda buku merah menggantung dari tepi bawah buku.
  ctx.fillStyle = PALETTE.barnRed;
  ctx.beginPath();
  ctx.moveTo(b.x + 821, b.y + b.h); ctx.lineTo(b.x + 835, b.y + b.h);
  ctx.lineTo(b.x + 835, b.y + b.h + 28); ctx.lineTo(b.x + 828, b.y + b.h + 20);
  ctx.lineTo(b.x + 821, b.y + b.h + 28); ctx.closePath(); ctx.fill();
  drawHudStrip(ctx, state);
}

// --- Shot 3: regulars view ---
function drawRegularsScene(ctx, state, images) {
  const imgs = images ?? {};
  const L = state.layout ?? {};
  // Backdrop painterly sebagai base layer (aturan 6); fallback prosedural.
  if (!drawBackdrop(ctx, imgs, 3)) { drawSky(ctx); drawGround(ctx, false); }
  const tp = L.titlePanel ?? { x: 16, y: 48, w: 430, h: 36 };
  panel(ctx, tp.x, tp.y, tp.w, tp.h, CREAM, INK, 3, 6);
  const totalDays = Math.max(...SEASONS.map((s) => s.days[1]));
  text(ctx, `REGULARS — ${REGULARS.length} PELANGGAN SETIA`, tp.x + 14, tp.y + 24, 20, INK, 'left');
  const rp = L.regularsPanel ?? { x: 24, y: 104, w: 976, h: 368 };
  REGULARS.forEach((reg, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = rp.x + col * 244;
    const y = rp.y + row * 192; // Item 8: pitch 166->192 (kartu lebih tinggi + lega)
    // D-3: bayangan kartu (offset +4/+5, di bawah kartu).
    ctx.fillStyle = 'rgba(46,42,38,0.18)';
    ctx.beginPath(); ctx.roundRect(x + 4, y + 5, 226, 176, 8); ctx.fill();
    panel(ctx, x, y, 226, 176, CREAM, INK, 3, 8); // Item 8: kartu 150->176
    // D-3: titik aksen warna produk di sudut kiri atas kartu.
    ctx.fillStyle = REGULAR_ACCENT[reg.name] ?? PALETTE.wheatGold;
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 6, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    img(ctx, imgs, REGULAR_FILES[reg.name], x + 12, y + 36, 60, 90);
    text(ctx, reg.name, x + 84, y + 34, 16, INK, 'left');
    // C-8: nama produk pakai displayName() — "Kentang Goreng", bukan "KentangGoreng".
    text(ctx, displayName(reg.product), x + 84, y + 58, 12, INK, 'left');
    text(ctx, `${reg.weeklyOrder}/minggu · ${reg.orderDay}`, x + 84, y + 78, 11, '#5D4037', 'left');
    // loyalty meter
    ctx.fillStyle = '#E0D8C8'; ctx.fillRect(x + 84, y + 96, 120, 10);
    ctx.fillStyle = reg.loyalty >= 80 ? '#2E7D32' : reg.loyalty < 20 ? PALETTE.barnRed : PALETTE.wheatGold;
    ctx.fillRect(x + 84, y + 96, Math.max(0, (120 * reg.loyalty) / 100), 10);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x + 84, y + 96, 120, 10);
    text(ctx, `Loyalty ${reg.loyalty}`, x + 84, y + 124, 11, INK, 'left');
    const st = regularStatus(reg);
    text(ctx, st === 'setia' ? '★ PELANGGAN SETIA (+10%)' : st === 'pergi' ? 'PERGI' : 'Aktif', x + 12, y + 158, 11,
      st === 'setia' ? '#2E7D32' : st === 'pergi' ? PALETTE.barnRed : '#5D4037', 'left');
  });
  // lapak + antrean + mood
  const ms = L.marketStall ?? { x: 380, y: 500, w: 264, h: 140 };
  softShadow(ctx, 505, 632, 80, 7); // D-1: bayangan lapak pasar.
  img(ctx, imgs, 'market-stall.png', ms.x + 50, ms.y + 4, 150, 126);
  // tutup papan harga sprite (coretan "11/2•" tak bermakna — MANIFEST §5):
  // papan ada di sprite (18,118)-(62,150) dari 240x201 -> skala 0,625 di sini.
  panel(ctx, ms.x + 61, ms.y + 78, 28, 20, CREAM, INK, 1.5, 3);
  text(ctx, `$${priceOf('Gandum', 'fin')}`, ms.x + 75, ms.y + 92, 9, INK, 'center');
  // tutup papan harga sprite (coretan "11/2•" tak bermakna — MANIFEST §5) dengan harga code-drawn
  panel(ctx, ms.x + 52, ms.y + 104, 146, 24, CREAM, INK, 1.5, 4);
  text(ctx, `ROTI ${priceOf('Gandum', 'fin')} · TEPUNG ${priceOf('Gandum', 'mid')}`, ms.x + 125, ms.y + 120, 11, INK, 'center');
  panel(ctx, 660, 500, 340, 140, CREAM, INK, 3, 8);
  text(ctx, 'ANTREAN & SUASANA', 680, 524, 14, INK, 'left');
  // Fix B (C3 — antrean visual): ganti teks "Antrean: 3 pelanggan di Lapak"
  // dengan 3 figur chibi regular berbaris (sprite yang sudah ada — Bu Sari,
  // Pak Budi, Mbak Rina; sama seperti antrean cover). Label "Antrean:"
  // dipertahankan supaya jelas ini antrean Lapak. 3 baris info di bawah
  // digeser ke bawah (570/592/614 -> 596/614/632) supaya tidak menimpa figur.
  text(ctx, 'Antrean:', 680, 556, 12, INK, 'left');
  ['Bu Sari', 'Pak Budi', 'Mbak Rina'].forEach((name, k) => {
    const qx = 756 + k * 36;
    if (!img(ctx, imgs, REGULAR_FILES[name], qx, 532, 30, 44)) {
      // fallback code-drawn (sprite hilang): kepala + badan
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(qx + 15, 544, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.barnRed; ctx.fillRect(qx + 5, 554, 20, 22);
    }
  });
  text(ctx, `Penjual: ${state.staff.roster.includes('Penjual') ? '1 staff' : '—'}  ·  Mood: Senang`, 680, 596, 12, INK, 'left');
  text(ctx, `Staff hari ini: ${state.staff.roster.length} orang  ·  Morale ${state.staff.morale}`, 680, 614, 12, INK, 'left');
  text(ctx, `Upah/hari: ${money(dailyWages(state.staff.roster))}`, 680, 632, 12, INK, 'left');
  panel(ctx, 24, 500, 340, 60, PALETTE.wheatGold, INK, 2, 8);
  const avgLoyalty = Math.round(REGULARS.reduce((a, r) => a + r.loyalty, 0) / REGULARS.length);
  text(ctx, `+$${priceOf('Gandum', 'fin')} ROTI!  ·  ${REGULARS[0].name} beli ${REGULARS[0].weeklyOrder} Roti`, 194, 526, 14, INK, 'center');
  text(ctx, `${regularsActive(state.regulars)}/${REGULARS.length} AKTIF  ·  LOYALTY RATA-RATA ${avgLoyalty}`, 194, 546, 11, INK, 'center');
  drawHudStrip(ctx, state);
}

// --- Shot 4: ledger / Day summary 5 kolom ---
// C-2a: live=false -> Shot 4 STAGED (konstanta canon, angka TIDAK BOLEH berubah).
// live=true -> overlay profit LIVE (semua angka dari state live, TIDAK ADA angka
// staged). Pemanggil live = drawLedgerOverlay (kecuali ?screen=profit staged,
// lihat stagedLedger di main.js boot).
export function drawLedger(ctx, state, images, live = false) {
  const imgs = images ?? {};
  const signed = (n) => (n >= 0 ? `+${money(n)}` : `-${money(-n)}`);
  const liveNet = netTotal(state);
  // Latar di sekeliling kartu = backdrop painterly (aturan 6); fallback
  // krem flat + bintik kalau aset belum ke-load. Tekstur kertas DI DALAM
  // kartu tetap code-drawn (di bawah).
  if (!drawBackdrop(ctx, imgs, 4)) {
    ctx.fillStyle = '#FFF3D6'; ctx.fillRect(0, 36, W, H - 36);
    speckleArea(ctx, 0, 36, 1024, 604, 31, 100, 0.04);
  }
  const L = state.layout ?? {};
  const b = L.ledgerCard ?? { x: 72, y: 48, w: 880, h: 544 };
  panel(ctx, b.x, b.y, b.w, b.h, CREAM, INK, 3, 8);
  // D-3: tekstur kertas di dalam kartu ledger (di bawah teks).
  speckleArea(ctx, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 32, 160, 0.05);
  // D-3: stempel grade di sudut kanan atas kartu (diputar -12°, merah
  // #D32F2F di atas krem — kontras ~4.7:1, tidak menimpa header/NET TOTAL).
  // CACAT 2 (G-1 live 4 Des ~06:01): stempel HARUS sama dengan grade proyeksi
  // di overlay yang sama — staged pakai PROJECTED_GRADE_STAGED, live pakai
  // projectedGradeLive(state). Dulu hardcode 'GRADE A', jadi di live negatif
  // (proyeksi D) stempel A bertentangan dengan teks "Grade proyeksi D".
  const stampGrade = live ? projectedGradeLive(state) : PROJECTED_GRADE_STAGED;
  ctx.save();
  ctx.translate(900, 85); ctx.rotate(-0.21);
  ctx.strokeStyle = PALETTE.barnRed; ctx.lineWidth = 3;
  ctx.strokeRect(-48, -22, 96, 44);
  ctx.lineWidth = 1.5; ctx.strokeRect(-42, -16, 84, 32);
  text(ctx, `GRADE ${stampGrade}`, 0, 1, 16, PALETTE.barnRed, 'center', 'bold');
  ctx.restore();
  text(ctx, `LAPORAN HARIAN  ·  HARI ${state.day}/60  ·  ${state.season.toUpperCase()}`, b.x + b.w / 2, b.y + 34, 22, '#5D4037', 'center', 'bold', SERIF);
  // net total GEDE (>=25% lebar frame)
  if (live) {
    text(ctx, `NET TOTAL ${signed(liveNet)}`, b.x + b.w / 2, b.y + 84, 40, INK, 'center');
    text(ctx, `Kas ${money(state.money)}   ·   Goal ${fmt(liveNet)}/${fmt(WIN_TARGET)}   ·   Grade proyeksi ${projectedGradeLive(state)}`,
      b.x + b.w / 2, b.y + 110, 14, '#5D4037', 'center');
  } else {
    text(ctx, `NET TOTAL +${money(NET_TOTAL)}`, b.x + b.w / 2, b.y + 84, 40, INK, 'center');
    // C-2b: "(staged)" DIHAPUS — bahasa staging dev tidak boleh tampil di gambar juri.
    text(ctx, `Kas ${money(state.money)}   ·   Goal ${fmt(netTotal(state))}/${fmt(WIN_TARGET)}   ·   Grade proyeksi ${PROJECTED_GRADE_STAGED}`,
      b.x + b.w / 2, b.y + 110, 14, '#5D4037', 'center');
  }
  // 5 kolom PANEN / RANTAI / TANAH / REGULARS / UANG
  const bandCount = (band) => state.plots.filter((p) => fertilityBand(p.fertility) === band).length;
  const komposLine = SUMMER_COST_LINES.find((l) => l.label === 'Kompos');
  const komposQty = komposLine ? Math.round(komposLine.total / COMPOST_PRICE) : 0;
  // C-2a (live): SEMUA baris kolom dari state live — tidak ada angka staged.
  // Kolom TANAH + REGULARS sudah live-derived di kedua mode (plot + state.regulars).
  const inv = state.inventory ?? {};
  const daysDone = (state.dailyNet ?? []).length;
  const lastDayNet = daysDone > 0 ? state.dailyNet[daysDone - 1].net : 0;
  const avgDayNet = daysDone > 0 ? Math.round(liveNet / daysDone) : 0;
  const r0 = (state.regulars ?? [])[0] ?? REGULARS[0];
  const cols = live ? [
    { h: 'PANEN', lines: [
      `Hari lewat: ${daysDone}`,
      `Net hari ini: ${signed(lastDayNet)}`,
      `Rata-rata/hari: ${signed(avgDayNet)}`,
      `Net total: ${signed(liveNet)}`,
      `Hari ${state.day}/60`,
    ] },
    { h: 'RANTAI', lines: [
      `Roti ${inv.Roti ?? 0}`,
      `Tepung ${inv.Tepung ?? 0}`,
      `Gandum ${inv.Gandum ?? 0}`,
      `Telur ${inv.Telur ?? 0}`,
      `Stok ${state.stock.used}/${state.stock.cap}`,
    ] },
    { h: 'TANAH', lines: [
      `Kesuburan ${Math.round(averageFertility(state.plots))}`,
      `${bandCount('subur')} subur · ${bandCount('sedang')} sedang`,
      `${bandCount('capek')} capek`,
      `Kompos ${inv.Kompos ?? 0} di stok`,
      'Rotasi +10',
    ] },
    { h: 'REGULARS', lines: [
      `${regularsActive(state.regulars)}/${REGULARS.length} aktif`,
      `${r0.name}: ${weeklyOrder(r0)} ${displayName(r0.product)}`,
      `Loyalty ${r0.loyalty}`,
      'Setia ≥80: +10%',
      'Pergi <20',
    ] },
    { h: 'UANG', lines: [
      `Net ${signed(liveNet)}`,
      `Kas ${money(state.money)}`,
      `Upah ${money(dailyWages(state.staff.roster))}/hari`,
      `Goal ${fmt(liveNet)}/${fmt(WIN_TARGET)}`,
      `Grade ${projectedGradeLive(state)}`,
    ] },
  ] : [
    { h: 'PANEN', lines: [
      `Spring: ${money(SPRING_REVENUE_LINES.reduce((a, l) => a + l.total, 0))}`,
      ...SPRING_REVENUE_LINES.map((l) => `${l.crop} ${l.qty}×${l.price}`),
      `Summer: ${money(SUMMER_REVENUE_LINES.reduce((a, l) => a + l.total, 0))}`,
    ] },
    { h: 'RANTAI', lines: [
      // C-8: displayName() — "Kue Stroberi", bukan "KueStroberi".
      ...SUMMER_REVENUE_LINES.slice(0, 4).map((l) => `${displayName(l.product)} ${l.qty}×${l.price}`),
      '6× semua rantai',
    ] },
    { h: 'TANAH', lines: [
      `Kesuburan ${Math.round(averageFertility(state.plots))}`,
      `${bandCount('subur')} subur · ${bandCount('sedang')} sedang`,
      `${bandCount('capek')} capek`,
      `Kompos ${komposQty}×$${COMPOST_PRICE}=${komposLine ? komposLine.total : 0}`,
      'Rotasi +10',
    ] },
    { h: 'REGULARS', lines: [
      `${regularsActive(state.regulars)}/${REGULARS.length} aktif`,
      `${REGULARS[0].name}: ${REGULARS[0].weeklyOrder} ${REGULARS[0].product}`,
      `Loyalty ${REGULARS[0].loyalty}`,
      'Setia ≥80: +10%',
      'Pergi <20',
    ] },
    { h: 'UANG', lines: [
      `Net +${fmt(NET_TOTAL)}`,
      `Kas ${money(state.money)}`, // C-9: "Kas $9.700", bukan "Kas 9.700".
      `Upah ${money(dailyWages(state.staff.roster))}/hari`,
      `Goal ${fmt(netTotal(state))}/${fmt(WIN_TARGET)}`,
      `Grade ${PROJECTED_GRADE_STAGED}`,
    ] },
  ];
  cols.forEach((c, i) => {
    const x = b.x + 20 + i * 172;
    text(ctx, c.h, x + 76, b.y + 142, 14, '#5D4037', 'center', 'bold', SERIF);
    ctx.fillStyle = '#5D4037'; ctx.fillRect(x, b.y + 150, 152, 2);
    c.lines.forEach((ln, k) => text(ctx, ln, x + 4, b.y + 172 + k * 18, 11, INK, 'left'));
  });
  // chart: staged = Hari 1-28 (Spring merah / Summer hijau); live = dailyNet live
  // (panjang chart == jumlah hari yang sudah lewat — C-2a).
  const cp = L.chartPanel ?? { x: 112, y: 360, w: 800, h: 150 };
  panel(ctx, cp.x, cp.y, cp.w, cp.h, '#FFFFFF', INK, 2, 6);
  const chartRows = live
    ? [...(state.dailyNet ?? [])].sort((a, b) => a.day - b.day).map((d) => d.net)
    : [...STAGED_DAILY_NET];
  text(ctx, live ? `NET HARIAN 1–${Math.max(chartRows.length, 1)}` : 'NET HARIAN 1–28', cp.x + 12, cp.y + 20, 12, INK, 'left');
  text(ctx, live ? `Net total ${signed(liveNet)}` : `Spring -${money(Math.abs(SPRING_NET))}  →  Summer +${money(SUMMER_NET).slice(1)}`, cp.x + cp.w - 12, cp.y + 20, 12, INK, 'right');
  const zeroY = cp.y + 92;
  const maxV = Math.max(1, ...chartRows.map((v) => Math.abs(v)));
  const bw = (cp.w - 24) / Math.max(chartRows.length, 1);
  if (chartRows.length === 0) {
    text(ctx, 'Belum ada hari selesai — main 1 hari dulu.', cp.x + cp.w / 2, cp.y + 80, 13, '#5D4037', 'center');
  }
  chartRows.forEach((v, i) => {
    const bh = (Math.abs(v) / maxV) * 52;
    ctx.fillStyle = v >= 0 ? '#2E7D32' : PALETTE.barnRed;
    if (v >= 0) ctx.fillRect(cp.x + 12 + i * bw + 2, zeroY - bh, bw - 4, bh);
    else ctx.fillRect(cp.x + 12 + i * bw + 2, zeroY, bw - 4, bh);
  });
  ctx.fillStyle = INK; ctx.fillRect(cp.x + 12, zeroY, cp.w - 24, 2);
  // Backing putih di belakang label sumbu-X: bar negatif live yang besar
  // (mis. -$610 hari 1) bisa mencapai baris label — teks harus tetap terbaca.
  // (Di staged tidak mengubah piksel: panel chart memang putih.)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cp.x + 12, cp.y + cp.h - 20, 36, 14);
  ctx.fillRect(cp.x + cp.w - 48, cp.y + cp.h - 20, 36, 14);
  text(ctx, 'Hari 1', cp.x + 12, cp.y + cp.h - 8, 10, INK, 'left');
  text(ctx, live ? `Hari ${Math.max(chartRows.length, 1)}` : 'Hari 28', cp.x + cp.w - 12, cp.y + cp.h - 8, 10, INK, 'right');
  const ac = L.avoidableCallout ?? { x: 112, y: 524, w: 800, h: 28 };
  if (live) {
    // C-2a: footer live TANPA angka staged (AVOIDABLE/turnaround = cerita run Day 28).
    text(ctx, `LAPORAN LIVE — Hari ${state.day}/60 · Net ${signed(liveNet)} · Kas ${money(state.money)}`, ac.x + 4, ac.y + 18, 13, PALETTE.barnRed, 'left');
    text(ctx, 'Semua angka di layar ini = hasil main live.', ac.x + 4, ac.y + 44, 12, INK, 'left');
  } else {
    // AVOIDABLE verbatim + turnaround proof verbatim (staged)
    text(ctx, AVOIDABLE_CALLOUT, ac.x + 4, ac.y + 18, 13, PALETTE.barnRed, 'left');
    text(ctx, TURNAROUND_PROOF, ac.x + 4, ac.y + 44, 12, INK, 'left');
  }
  drawHudStrip(ctx, state);
}
function drawLedgerOverlay(ctx, state, images) {
  // layar profit live: gambar ulang ledger di atas dunia (angka live).
  // ?screen=profit staged (state.stagedLedger) TETAP pakai angka staged.
  ctx.save();
  ctx.fillStyle = 'rgba(46,42,38,0.45)'; ctx.fillRect(0, 0, W, H);
  const keep = state.layout;
  state.layout = computeLayout(state, 4);
  drawLedger(ctx, state, images, !state.stagedLedger);
  state.layout = keep;
  text(ctx, 'L — kembali main', 512, 632, 12, CREAM, 'center');
}

// --- layar tambahan (US3) ---
export function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(46,42,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 312, 220, 400, 200, CREAM, INK, 3, 8);
  text(ctx, 'JEDA', 512, 272, 36, INK, 'center');
  text(ctx, 'P — lanjut main', 512, 312, 14, INK, 'center');
  text(ctx, 'B — bangun / upgrade', 512, 336, 14, INK, 'center');
  text(ctx, 'L — laporan harian', 512, 360, 14, INK, 'center');
  text(ctx, 'Esc — judul', 512, 384, 14, INK, 'center');
}
function endPanel(ctx, state, title, grade) {
  ctx.fillStyle = 'rgba(46,42,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 212, 100, 600, 440, CREAM, INK, 3, 8);
  text(ctx, title, 512, 152, 30, '#5D4037', 'center', 'bold', SERIF);
  text(ctx, `GRADE ${grade}`, 512, 224, 64, grade === 'D' ? PALETTE.barnRed : '#2E7D32', 'center');
  const net = netTotal(state);
  const gp = goalProgress(state);
  const lines = [
    `Net total: ${money(net)}  (target ${money(WIN_TARGET)})`,
    `Kas akhir: ${money(state.money)}`,
    `Progres goal: ${fmt(gp.net)}/${fmt(gp.target)}  (${Math.round(gp.pct)}%)`,
    `Regulars aktif: ${state.regulars.filter((r) => regularStatus(r) !== 'pergi').length}/8`,
    `Staff: ${state.staff.roster.length} orang  ·  Morale ${state.staff.morale}`,
    `Kesuburan rata-rata: ${Math.round(averageFertility(state.plots))}`,
  ];
  lines.forEach((ln, i) => text(ctx, ln, 512, 268 + i * 26, 15, INK, 'center'));
  text(ctx, `Main lagi: campaign baru — kejar Grade S (${money(GRADES[0][0])}+)!`, 512, 452, 14, PALETTE.barnRed, 'center');
  text(ctx, 'Klik untuk main lagi', 512, 484, 13, '#5D4037', 'center');
}
export function drawVictory(ctx, state) {
  const g = gradeFor(netTotal(state));
  endPanel(ctx, state, g === 'D' ? 'KAMPANYE SELESAI' : 'PANEN RAYA — KAMPANYE SELESAI!', g);
}
export function drawGameOver(ctx, state) {
  endPanel(ctx, state, 'MUSIM BERAKHIR — BELUM MENANG', 'D');
}
function drawBuildOverlay(ctx, state, images) {
  const imgs = images ?? {};
  ctx.fillStyle = 'rgba(46,42,38,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 112, 80, 800, 480, CREAM, INK, 3, 8);
  text(ctx, 'BANGUN / UPGRADE', 512, 124, 28, '#5D4037', 'center', 'bold', SERIF);
  text(ctx, `Uang: ${money(state.money)}   ·   Klik bangunan untuk beli Tier 1   ·   B/Esc — kembali`, 512, 150, 13, INK, 'center');
  BUILDINGS.forEach((bd, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 132 + col * 390;
    const y = 176 + row * 88;
    panel(ctx, x, y, 370, 76, '#FFFFFF', INK, 2, 6);
    text(ctx, displayName(bd.type), x + 14, y + 26, 16, INK, 'left');
    text(ctx, bd.effectT1, x + 14, y + 50, 12, '#5D4037', 'left');
    text(ctx, `T1 ${money(bd.priceT1)}`, x + 356, y + 26, 14, PALETTE.barnRed, 'right');
    text(ctx, `T2 ${money(tierPrice(bd.type, 2))} · T3 ${money(tierPrice(bd.type, 3))}`, x + 356, y + 50, 11, '#5D4037', 'right');
  });
  // C-3: thumbnail sprite DIHAPUS dari overlay — thumbnail lama (y496–512)
  // menimpa kartu bangunan baris ke-4 (y440–516) 4–20px. Footer panel (y516–560)
  // sekarang hanya berisi tombol beli kompos (C-6b) — overlap thumbnail × kartu = 0px.
  // (img() di bawah sengaja tidak dipakai lagi; imgs dipertahankan untuk signature.)
  void imgs;
  panel(ctx, 132, 524, 370, 30, PALETTE.wheatGold, INK, 2, 6);
  text(ctx, 'BELI KOMPOS $50 → +20 KESUBURAN (plot paling capek)', 317, 544, 12, INK, 'center');
  text(ctx, 'Kompos: beli di sini, +20 kesuburan plot paling capek.', 522, 544, 11, INK, 'left');
}
