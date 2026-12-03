# LADANG SUBUR — HARVEST CHAIN TYCOON

[![make.fun](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/loyzstarboy/ladang-subur-entry/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/loyzstarboy/ladang-subur-entry/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

> Game tycoon kebun 60 hari (4 musim × 15 hari) untuk bounty
> [best-tycoon-game-20261203-0400](https://make.fun/bounty/best-tycoon-game-20261203-0400)
> ($100 total, 50 tempat berbayar, juara 1 $20, fee $0,25).
> **ONE RULE: GANDUM 10 → TEPUNG 25 → ROTI 60 — SATU RANTAI, 6× NILAI.
> SATU RANTAI PUTUS, SEMUA RUGI.**

## Cara main

1. Buka `game/index.html` di desktop Chrome (tanpa network — semua file lokal).
2. Tanam 6 tanaman di 12 plot, jaga **kesuburan** tiap plot (panen −15,
   istirahat +5/hari, kompos +20, irigasi +10/hari ke semua plot).
   Biaya benih live: tanam 1 plot = harga mentah tanaman (Gandum $10) —
   aturan live-play (converge C-6a); "Benih $750" di tabel canon adalah total
   Spring run staged, bukan harga per tanam.
3. Olah lewat rantai 3 tahap (mentah → olahan 1 → olahan 2) — nilai jadi **6×**.
4. Jual ke 8 regulars bernama di Lapak Pasar; penuhi order tepat waktu
   (loyalty +10) atau mereka pergi (loyalty <20).
5. Bangun 8 tipe bangunan × 3 tier, kelola staff + morale, dan capai
   **net total $25.000 di Hari 60** (grade S ≥ $30.000 · A ≥ $25.000 ·
   B ≥ $20.000 · C ≥ $15.000 · D < $15.000).

**Shot staging (satu kode live yang sama, run Day 28/60 Summer):**

| Shot | Query | Isi |
|---|---|---|
| 1-cover | `?shot=1&seed=1` | Cover R1-top: judul + ladang hidup + rantai + koin |
| 2-codex | `?shot=2&seed=1` | BUKU LADANG: 6 rantai + 8 bangunan + harga + musim |
| 3-regulars | `?shot=3&seed=1` | 8 regulars + order + loyalty + lapak + antrean |
| 4-ledger | `?shot=4&seed=1` | Day summary 5 kolom + chart Hari 1–28 + goal |

Jalankan game:

```sh
# serve lokal (dari folder repo/game/)
cd game && python3 -m http.server 8080
# lalu buka http://localhost:8080/index.html
```

## Tabel canon

<!-- T043: diisi dari game/src/state.js — Spring/Summer/total + rumus.
     Angka di tabel ini HARUS sama dengan state.js. -->

| Periode | Pendapatan | Biaya | Net |
|---|---|---|---|
| Spring (Hari 1–15) | $3.000 | $5.500 | −$2.500 |
| Summer (Hari 16–28) | $14.000 | $3.300 | +$10.700 |
| **Total Day 28** | **$17.000** | **$8.800** | **+$8.200 → kas $9.700** |

Rumus (sama dengan `game/src/state.js` / `spec/data-model.md` §2):

- Net = pendapatan − biaya. Kas Day 28 = $1.500 (modal awal) + $8.200 = **$9.700**.
- Income/hari Summer = $14.000 / 13 hari = **$1.077/hari**.
- Rantai: GANDUM $10 → TEPUNG $25 → ROTI $60 = **6×** (semua 6 tanaman 6×).
- Stok Day 28: **107/120**. Kesuburan rata-rata Day 28: **62** (12 plot, total 744).
- Target menang: net total **$25.000** di Hari 60 (grade S ≥ $30.000 · A ≥ $25.000 ·
  B ≥ $20.000 · C ≥ $15.000 · D < $15.000).

## Sistem

File presentasi (Implementer B):

- Main loop + shot staging + input live — `game/src/main.js`
- Render semua layar (cover R1-top, codex, regulars, ledger, title/pause/build/profit/victory/gameover) — `game/src/render.js`
- Probe hook (`window.__probe` + `window.__shotReady`) — `game/src/probe.js`
- Shell + canvas 1024×640 — `game/index.html`; shot map — `shots.json`

Modul data/logika (Implementer A):

- Rantai 3 tahap 6× — `game/src/crops.js`
- Kesuburan per plot — `game/src/fertility.js`
- Regulars + loyalty — `game/src/regulars.js`
- Staff + morale — `game/src/staff.js`
- Bangunan 8 tipe × 3 tier — `game/src/buildings.js`
- Ekonomi + ledger — `game/src/economy.js`
- Musim + event — `game/src/seasons.js`
- Canon ledger + state — `game/src/state.js`

Bukti verifikasi lengkap: `../verify/evidence.md` — folder `verify/` di
`entries/tycoon/`, di luar repo ini (probe-check ×4 ALL PASS, playtest live,
determinisme, kit check).

## Screenshot

| File | Shot | Ukuran | sha256 |
|---|---|---|---|
| `screenshots/1-cover.png` | Cover R1-top (Day 28) | 105.981 byte | `a55a10f73683afe76981c40cbd389c15221b9b06c68b5fd1b6341ccc7a37d255` |
| `screenshots/2-codex.png` | BUKU LADANG | 120.610 byte | `1c0d6cb18a12a03d5542d1c47372a40ffa1d2b2cd235fb71e6393941151a0d63` |
| `screenshots/3-regulars.png` | Regulars | 174.418 byte | `32635812df6329163b56eb883c12d0531af4243eb72ff68716116262c9cd3b74` |
| `screenshots/4-ledger.png` | Day summary 5 kolom | 79.290 byte | `38220804fc56fe5ef23c1cee93f1dec541ebc160c5db46a9b4e3644cd0e3b178` |

Semua 1024×640, masing-masing ≤256 KiB. Render ulang:

```sh
verify/render-shots.sh        # 1 Chrome per shot, port 9222–9225; + kuantisasi palette
                              # 256 warna untuk file >200 KiB (verify/quantize-shots.py)
```

**Catatan:** screenshot di atas di-render dari kode repo yang sama dengan
yang dimainkan (`verify/render-shots.sh`, modul A asli sudah di repo) —
bukan scene terpisah. Setelah revisi kode APAPUN, render ulang dengan
perintah di atas sebelum submit.

## Art provenance

Sprite dibuat dari pipeline terbukti (`proof/PROOF.md`, Q2 PASS), BUKAN dari
satu gambar AI utuh:

- Metode (skill `ai-game-art-pipeline`): satu objek per gambar, flat vector +
  bold outline, background magenta `#FF00FF`, lalu chroma-key
  (`scripts/chroma_key_magenta.py`) → RGBA + trim bbox.
- Sprite hero: Penggilingan / kincir angin (`windmill-hero.png`, 1141×1475
  trim). Plot: bedengan + tanaman (`plot-bed.png`, 1515×1070) + 3 varian
  recolor kesuburan deterministik (`plot-bed-subur/sedang/capek.png`).
- Outline hitam murni pipeline **DITERIMA** (keputusan Art Director — jangan
  re-key). Palet: rumput `#6B9E3F`, plot subur `#7CB342` (LEDGER §12).
- Elemen lain (lumbung, lapak, regulars chibi, koin) digambar dengan metode
  yang sama; komposit bukti di `proof/proof-composite.png`.

## Lisensi

MIT — lihat `LICENSE`.
