# ASCII 3D Interactive Flower Bouquet (`flower`)

Buket bunga 3D interaktif bergaya **ASCII Shader Art** (Stargazer Lilies, Spiral Roses, kertas buket lipat, pita satin, dedaunan, dan kupu-kupu Blue Morpho yang terbang mengelilingi buket) — dirender real-time 60 FPS menggunakan WebGL tanpa library eksternal.

## Fitur Utama
- **3D ASCII Point-Cloud Bouquet**: Stargazer lily berbintik dengan benang sari emas, mawar spiral *golden-angle*, pembungkus kertas berlapis, pita satin, daun, baby's breath, dan kupu-kupu 3D yang mengepakkan sayapnya.
- **Animasi Perakitan Partikel (Intro)**: Buket terbentuk dari pusaran partikel ASCII bercahaya seperti di video referensi, bisa diputar ulang kapan saja.
- **Interaksi Penuh**:
  - **Drag / Geser**: Putar buket 360° di ruang 3D.
  - **Scroll / Pinch**: Zoom makro sedekat mungkin hingga terlihat karakter ASCII di setiap kelopak dan benang sari.
  - **Hover / Sentuh Bunga**: Kelopak bunga bereaksi lembut bergoyang mengikuti kursor.
  - **Klik Bunga**: Memicu efek *Bloom Ripple* + percikan bintang + dentingan musik halus.
  - **Panggil Kupu-Kupu**: Tambahkan kupu-kupu Morpho yang berterbangan.
  - **Slider Mekar (Bloom)**, **Disperse (Hamburkan Partikel)**, **5 Tema Warna Buket**, **Gaya Karakter ASCII**, & **Resolusi Grid**.
- **Terminal Live Code**: Panel kode parametrik yang mengetik otomatis di bagian bawah (bisa ditampilkan atau disembunyikan).
- **Kartu Ucapan & Share Link**: Tulis nama penerima & pesan pribadi lalu salin tautan `?to=...&msg=...&theme=...` untuk dibagikan setelah hosting di Vercel.
- **Snapshot PNG**: Simpan tangkapan layar buket ASCII favoritmu.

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
