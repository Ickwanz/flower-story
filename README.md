# ASCII 3D Interactive Flower Bouquet (`flower`)

Buket bunga 3D interaktif bergaya **ASCII Shader Art** (Stargazer Lilies, Spiral Roses, kertas buket lipat, pita satin, dedaunan, dan kupu-kupu Blue Morpho yang terbang mengelilingi buket) — dirender real-time 60 FPS menggunakan WebGL tanpa library eksternal.

## Fitur Utama
- **3D ASCII Point-Cloud Bouquet**: Stargazer lily berbintik dengan benang sari emas, mawar spiral *golden-angle*, pembungkus kertas berlapis, pita satin, daun, baby's breath, salju lembut, dan kupu-kupu Blue Morpho 3D yang mengepakkan sayapnya.
- **Lagu "Merry Christmas, I Miss You" + Lirik Romantis Kata Demi Kata**:
  - Aransemen romantis bawaan (Felt Piano, Winter Strings & Celesta di D Major) langsung bisa diputar tanpa file tambahan.
  - Mendukung file MP3 asli: cukup taruh `audio/merry-christmas-i-miss-you.mp3` di folder project (atau pilih langsung dari menu **⚙️ Menu → 🎵 MP3**).
  - Teks romantis muncul **kata demi kata** di sisi kiri layar dengan efek blur-to-glow, tanpa menutupi buket bunga.
- **Animasi Intro Lambat, Sinematik & Romantis (~8.5 detik)**: Partikel bintang menyatu perlahan membentuk buket sembari kelopak mekar lembut.
- **Tampilan Full Bouquet Tanpa Gangguan Bar**: Kontrol diringkas menjadi 1 pil tipis di bawah agar seluruh buket (dari bunga lily teratas hingga pita satin bawah) terlihat utuh dan lega.
- **Interaksi Penuh**: Putar 360°, macro zoom, klik bunga untuk *Bloom Ripple*, 5 tema warna, tambah kupu-kupu, kartu ucapan & share link (`?to=...&msg=...&theme=...`), live code terminal opsional, serta simpan PNG.

## Menjalankan Secara Lokal (XAMPP)
1. Pastikan folder ini berada di `C:\xampp\htdocs\flower`.
2. Jalankan **Apache** di XAMPP Control Panel.
3. Buka browser ke `http://localhost/flower/`.

## Cara Deploy ke Vercel Menggunakan GitHub
1. Buat repository baru di GitHub (misalnya `ascii-flower-bouquet`).
2. Di dalam folder `C:\xampp\htdocs\flower`, jalankan perintah berikut di terminal:
   ```bash
   git add .
   git commit -m "Initial commit: Interactive 3D ASCII Flower Bouquet"
   git branch -M main
   git remote add origin https://github.com/USERNAME_KAMU/ascii-flower-bouquet.git
   git push -u origin main
   ```
3. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repository GitHub kamu.
4. Tidak perlu konfigurasi build (Framework Preset: **Other** / static site). Langsung klik **Deploy**!
5. Dalam beberapa detik, website buket bunga interaktifmu langsung live dan bisa dibagikan ke siapa saja.
