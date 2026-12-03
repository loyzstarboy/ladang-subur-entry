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

- Metode (skill `ai-game-art-pipeline`): satu objek per gambar, stylized 2D
  Western animated illustration (cel shading, outline bersih, cahaya
  golden-hour kiri atas), background magenta `#FF00FF`, lalu chroma-key
  (`scripts/chroma_key_magenta.py`) → RGBA + trim bbox. Gaya ini menggantikan
  flat vector awal lewat full re-style Western 4 Des ~06:08–06:45 WIB (lihat
  butir terakhir bagian ini).
- Sprite hero: Penggilingan / kincir angin (`windmill-hero.png`, trim
  859×1245). Plot: 3 bedengan Western berframe kayu sesuai tingkat kesuburan
  (`plot-bed-subur.png` 1847×1247, `plot-bed-sedang.png` 1853×1254,
  `plot-bed-capek.png` 1846×1246) — BUKAN recolor, tiap varian digenerate
  sendiri dengan isi berbeda (subur hijau lebat, sedang menguning, capek
  kering/layu).
- Outline hitam murni pipeline **DITERIMA** (keputusan Art Director — jangan
  re-key). Palet: rumput `#6B9E3F`, plot subur `#7CB342` (LEDGER §12).
- Elemen lain (lumbung, lapak, regulars chibi, koin) digambar dengan metode
  yang sama; komposit bukti di `proof/proof-composite.png`.
- **Backdrop painterly (aturan 6 — Fix Agent #2, 4 Des ~04:00 WIB):**
  `game/assets/backdrop.png` (1024×640, opaque, sha256 `0139d603…`),
  digenerate dari prompt user verbatim via `media.generate_image`
  (sumber 1920×1200 di `backdrop-proof/backdrop-1920x1200.png`, di-resize
  Lanczos ke 1024×640). Prompt: "Cozy farming-sim storybook farm landscape
  backdrop, 1024×640, gentle 3/4 top-down view. Sky: warm gradient from pale
  blue at top to soft cream near the horizon, glowing sun in the upper left
  with soft rays, three small fluffy white clouds drifting, two tiny birds
  flying. Horizon: distant soft green hills with a dark-green treeline,
  slightly hazy, separating sky from ground. Ground: warm textured grass
  with visible soil patches, a winding light-brown dirt path curving from
  bottom center to the right, scattered tiny white and yellow flowers, a few
  grass tufts, small smooth stones, soft long shadows falling to the right.
  Alive details: one orange butterfly near the flowers, three falling green
  leaves, dappled sunlight patches on the grass. Calm and uncluttered in the
  center (the game grid goes there). Warm palette (sky #87CEEB, cream
  #FFF8E1, soil brown #8D6E63, fertile green #7CB342, wheat gold #FFC107).
  Painterly shading, gentle volume, soft light, not flat. No buildings, no
  characters, no text, no UI, no watermark." Integrasi: `render.js`
  `drawBackdrop()` menggantikan sky/ground/atmosfer code-drawn di semua shot
  + live (fallback prosedural kalau aset gagal load); kupu-kupu + daun jatuh
  code-drawn dihapus supaya tidak dobel.
- **Backdrop per shot (Fix Agent #3, 4 Des ~05:00 WIB — user: "buat lebih
  hidup"):** 4 backdrop, satu per shot, dari prompt dasar di atas dengan
  komposisi disesuaikan layout tiap shot + shading lebih dalam + elemen hidup
  (≥3 burung, ≥3 awan, ≥2 kupu-kupu, ≥5 daun jatuh, dappled light) di celah
  yang kelihatan: `game/assets/backdrop-1.png` (1024×640, sha256 `88e5cd79…`,
  matahari tengah-atas di celah cover), `backdrop-2.png` (`c8a15043…`,
  matahari setengah terpotong di margin kiri codex), `backdrop-3.png`
  (`540eeb92…`, matahari kanan-atas di atas kartu regulars),
  `backdrop-4.png` (`eb8e580e…`, matahari setengah terpotong di margin kiri
  ledger). Masing-masing digenerate 2× via `media.generate_image` (ronde 1:
  komposisi persen; ronde 2: komposisi pita/tepi — yang dipakai; sumber
  1920×1200 di `backdrop-proof/media-generation-backdrop-Nr-1920x1200-0-*.png`,
  di-resize Lanczos ke 1024×640). Integrasi: `render.js` `drawBackdrop(ctx,
  imgs, shot)` — shot N memakai backdrop-N, live (shot 0) memakai backdrop-1;
  fallback berlapis backdrop-N → `backdrop.png` lama → prosedural (terbukti:
  shot 2 tanpa backdrop-2.png me-render identik dengan build backdrop lama,
  sha256 `46a7c1ee…`). Hitung elemen hidup yang BENAR-BENAR kelihatan di
  screenshot hasil render (bukan cuma di file backdrop): shot 1 = matahari 1,
  awan 2, burung 1, daun ~2, kupu-kupu ~1; shot 2 = matahari 1, awan 6,
  burung ~3 (sebagian), daun ~2, kupu-kupu 0; shot 3 = matahari 1, awan 2,
  burung 3–4, daun 3, kupu-kupu 0; shot 4 = matahari 1, awan 4, burung 4,
  daun ~2, kupu-kupu 0 — semuanya lebih hidup dari backdrop lama (matahari
  dulu ketutup di shot 1/3/4), tapi bar daun ≥5 dan kupu-kupu ≥2 belum
  tercapai: generator menaruh daun/kupu-kupu di dekat tanah (tengah/bawah),
  tepat di belakang panel/grid — batas presisi penempatan generator, bukan
  cacat integrasi; tidak dipaksa regenerate ketiga (aturan: regenerate
  SEKALI per shot).
- **Backdrop PHOTOREALISTIC (Fix Agent photo, 4 Des ~05:15 WIB — user:
  "ubah backdrop ke gaya photorealistic dan buat nyatu dengan sprite
  aslinya"):** `game/assets/backdrop-photo.png` (1024×640, sha256
  `dc27dfd3…`), digenerate via `media.generate_image` dari prompt user
  (scene golden-hour farm valley; sumber 1920×1200 di
  `entries/tycoon/proof-photo/`). SATU adaptasi dari prompt: 12 plot di
  tengah diganti "calm tilled field" (tengah HARUS tenang — game menggambar
  12 plot sendiri dengan warna kesuburan; plot di backdrop akan kontradiksi
  warna). v1 (kincir + lumbung + lapak di backdrop) DOBEL dengan sprite game
  (2 bilah kincir, 2 atap lumbung, 2 tenda lapak kelihatan) — v2 edit hapus
  ketiganya (tinggal pondok kecil, tersembunyi di balik grid/panel semua
  shot). BLEND (`render.js`): `applyPhotoBlend()` — grade hangat golden
  hour + haze tipis di atas backdrop SAJA (sebelum sprite/UI); bayangan
  kontak digeser +7x/+3y (cahaya kiri atas → bayangan jatuh kanan-bawah).
  Integrasi: `drawBackdrop()` mencoba `backdrop-photo.png` DULU untuk semua
  shot; fallback berlapis backdrop-photo → backdrop-N painterly →
  `backdrop.png` lama → prosedural. Penilaian jujur: nyatu secara substansial
  (satu cahaya, satu palet hangat, satu ground plane + jalur tanah
  menerus; dobel struktur hilang) — sisa celah gaya (sprite flat vs foto)
  kemudian ditutup sebagian oleh full re-style Western (lihat butir
  terakhir): sprite kini cel-shaded Western, satu cahaya + satu palet dengan
  backdrop; celah medium (ilustrasi vs foto) masih ada, moderat di menara
  kincir.
- **Full re-style Western (4 Des ~06:08–06:45 WIB — user: "Gas full re-style
  Western (risiko deadline)"):** SEMUA 16 sprite diganti ke gaya stylized 2D
  Western animated illustration (prompt dasar: "Stylized 2D Western animated
  illustration, hand-drawn animated feature-film look: bold simplified
  shapes, clean dark outlines, rich saturated warm colors, expressive
  volumes, cel shading with soft warm highlights. Golden hour, warm sunlight
  from the upper left, same warm palette and 3/4 top-down perspective as the
  reference backdrop. Single object, centered, solid magenta #FF00FF
  background. No text, no UI, no watermark." + larangan NO ground/shadow).
  Proof 2 sprite dulu (kincir + bedengan, `proof-western/`, 2/2 PASS cutout
  di skala juri), lalu 14 sprite paralel (bangunan 3/3, chibi 8/8, bed+koin
  3/3 — `restyle-western/`). Cutout bersih di skala juri 768×480 (rim ~1 px,
  pink tidak kelihatan; chibi: fringe 0–388 px full-res, pink 0 px di skala
  juri). Backdrop saat itu TETAP photo (`backdrop-photo.png`) — user menyetujui
  western di atas photo dari composite proof; kemudian diganti backdrop Western (lihat
  butir berikutnya, user 4 Des ~06:33 WIB). Integrasi 1:1 nama file sama
  (tanpa ubah logika game); 4 screenshot di-render ulang dari kode baru;
  probe ×4 68 checks 0 FAIL, kit check exit 0, determinisme 3× identik;
  fix PANEN SEMUA + stempel grade (commit `cf44940`) di-verifikasi ulang
  sesudah swap (verify-live-fix SEMUA PASS). Yang tetap flat/code-drawn:
  coop, irigasi, kompos, `plot-bed.png` (tidak pernah digambar sebagai sprite
  game).
- **Backdrop WESTERN (Backdrop Agent, 4 Des ~06:35 WIB — user: "ubah style
  backdrop ke 2D western animated illustration juga"):** `game/assets/backdrop-western.png`
  (1024×640, sha256 `0396610b…`), digenerate 1× via `media.generate_image` dari
  komposisi `backdrop-photo.png` (referensi: horizon + jalan + bidang ladang yang sama)
  dengan blok gaya Western yang sama seperti sprite ("Stylized 2D Western animated
  illustration, hand-drawn animated feature-film look: bold simplified shapes, clean
  outlines, rich saturated warm colors, expressive volumes, cel shading with soft warm
  highlights. Golden hour, warm sunlight from the upper left.") + larangan keras TANPA
  bangunan/orang/plot/teks (latar saja — v1 langsung lolos, tanpa retry: tanpa
  kincir/bakery/lumbung/lapak/pondok, tanpa orang, tanpa teks). Sumber 1920×1200 di
  `entries/tycoon/backdrop-western/media-generation-backdrop-western-0-11273038-*.png`,
  di-resize Lanczos ke 1024×640. Integrasi: `drawBackdrop()` mencoba
  `backdrop-western.png` DULU; fallback berlapis western → photo → backdrop-N
  painterly → `backdrop.png` lama → prosedural; `applyPhotoBlend()` hanya untuk photo
  (western sudah gaya + palet yang dituju). Backdrop photo TETAP ada sebagai fallback.
  Tujuan: sprite Western + backdrop Western = SATU DUNIA (satu cahaya, satu palet,
  satu medium).
- **Grounding pass cover (Backdrop Agent, 4 Des ~06:40 WIB — user: "ubah ulang
  komposisi cover supaya lebih menyatu, lebih blend, tidak seperti tempelan"):**
  SATU pass code-only di `render.js` (tanpa generate ulang sprite/backdrop, tanpa
  ubah angka/teks/layout): (1) bayangan alas di bawah SEMUA sprite di ground plane
  — 12 bed (elips di celah 10px antar-baris), 3 chibi (satu bayangan per chibi,
  mengikuti langkah ±6px), kasir — ditambah ke bayangan yang sudah ada (kincir,
  bakery, barn, lapak, peti, bale, tong); semua jatuh ke kanan-bawah (+7x/+3y,
  cahaya kiri atas); (2) grade hangat bersama `applySceneGrade()` di `drawGame`
  sesudah scene, sebelum UI — tint merata + cahaya kiri atas, total ~0,05, UI
  tidak kena grade. Teknik tepi-lembut TIDAK dipakai (contact shadow + grade sudah
  cukup). Hanya shot 1 + live yang berubah (jalur `drawGame`); shot 2–4 tidak
  berubah kecuali backdrop western. Verifikasi: probe ×4 68 checks 0 FAIL, kit
  check exit 0, determinisme 3× identik, verify-live-fix SEMUA PASS. Verdict
  jujur: MENYATU — bukan tempelan lagi (bed membumi, palet menyatu); sisa celah
  kecil: outline kincir lebih tajam dari goresan lembut backdrop.
- **Ground-match pass cover (Agen Komposisi, 4 Des ~06:50 WIB — user: "buat
  backdrop menyatu dengan sprite; tanah di bawah tiap sprite harus cocok"):**
  SATU pass code-only di `render.js` (tanpa generate ulang sprite/backdrop,
  tanpa ubah angka/teks/layout): patch tanah bertepi lembut (radial gradient +
  bintik, warna jalan backdrop #AB7140) di bawah toko roti, kincir, lumbung,
  lapak pasar, antrean chibi, dan koin+kasir — digambar sesudah backdrop,
  sebelum bayangan+sprite. Fakta ukur pixel: alas bakery/chibi/barn/kincir
  SEMUA rumput sebelum patch (#324917/#375736/#6B7742/#3D5A2E). Pagar TETAP
  di rumput (patch bakery berakhir y467, 3px di atas tiang pagar y470). Plot
  TIDAK dipatch (sudah di ladang beralur). Bayangan detail sedikit: tiang
  pagar, tepi bawah counter lapak, tiap koin + 2 koin kasir, tepi bawah frame
  plot, eave atap bakery (alpha 0,08); atap lumbung TIDAK ditambah bayangan
  (atap gambrel miring, sprite sudah melukis shading eave). Hanya shot 1 +
  live yang berubah (jalur `drawGame`); shot 2–4 tidak berubah.

## Lisensi

MIT — lihat `LICENSE`.
