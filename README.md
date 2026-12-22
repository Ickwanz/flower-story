# ASCII 3D Interactive Flower Bouquet (`flower`)

Buket bunga 3D interaktif bergaya **ASCII Shader Art** (Stargazer Lilies, Spiral Roses, kertas buket lipat, pita satin, dedaunan, dan kupu-kupu Blue Morpho yang terbang mengelilingi buket) — dirender real-time 60 FPS menggunakan WebGL tanpa library eksternal.

## Fitur Utama
- **Layar Pembuka Interaktif ("Buka Cerita Kita")**: Langsung memutar lagu asli **Merry Christmas, I Miss You** (`audio/merry-christmas-i-miss-you.mp3`) sambil memulai alur cerita 6 babak.
- **Lirik Lagu Sinkron Kata Demi Kata di Sisi Kiri**: Lirik lagu *Merry Christmas, I Miss You* tampil lembut kata demi kata dengan efek *blur-to-glow* mengikuti waktu lagu secara presisi.
- **5 Babak Cerita Cinta ASCII Art + Finale Buket Bunga 3D**:
  1. **Bab 01 — Di Tengah Keramaian**: Cowo & cewe saling bertatapan di antara keramaian orang.
  2. **Bab 02 — Hari yang Selalu Sama**: Konstelasi kalender mingguan (`SEN–MIN`) menyoroti hari-hari tertentu saat selalu bertemu.
  3. **Bab 03 — Lewat Satu Chat**: Animasi *direct message* nembak lewat chat, diterima, dan ledakan hati ASCII.
  4. **Bab 04 — Plot Twist**: Sama-sama pertama kali pacaran, perasaan campur aduk, lalu tenang dalam proses bersama.
  5. **Bab 05 — Masih Bersama Sekarang**: Cowo & cewe berpegangan tangan dengan cahaya hangat & partikel naik ke langit.
  6. **Finale — Buket Bunga 3D ASCII Interaktif**: Stargazer Lilies, 14 Mawar Spiral, kertas buket lipat, pita satin, kupu-kupu Blue Morpho, dan siluet kecil *"still together ♡"* di pojok kiri bawah — bisa diputar 360°, zoom makro, klik untuk mekar, ganti 5 tema warna, dan bagikan via link.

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
