# kurato — design

## Intent
Website berisi link produk Shopee dan Tokopedia (affiliate) yang dikurasi pemiliknya. Link website dipasang di bio Instagram, jadi mayoritas pengunjung memakai HP, sering lewat in-app browser Instagram. Pengunjung memilih kategori, melihat daftar produk, mengintip foto produk, lalu klik ke marketplace.

## Goals
- Landing page menampilkan daftar kategori (mis. Alat Dapur, Alat Olahraga).
- Setiap kategori berisi daftar link produk Shopee atau Tokopedia.
- Desktop: hover pada link memunculkan thumbnail produk.
- Mobile: tekan lalu tahan memunculkan thumbnail; tap biasa membuka link.
- Satu admin, login dengan Better Auth, mengelola kategori dan link tanpa menyentuh kode.

## Non-goals (versi 1)
- Registrasi publik, multi-admin, akun pengunjung.
- Keranjang, checkout, harga yang tersinkron, review.
- Analytics klik, pencarian, SEO lanjutan, integrasi API affiliate.

## Anti-goals
- Terasa seperti toko online atau template landing page. Ini daftar kurasi yang cepat dibuka.
- Admin ribet: menambah satu produk harus selesai dalam hitungan detik dari HP.
- Link affiliate berubah. URL yang disimpan admin dipakai apa adanya saat pengunjung klik (parameter tracking tidak boleh hilang).

## Constraints
- TanStack Start (SSR, bukan statis), Bun (runtime + package manager), Biome, Better Auth, shadcn/ui, Hugeicons.
- Ponytail (github.com/DietrichGebert/ponytail) sebagai aturan kerja: kode sesedikit mungkin, tanpa abstraksi atau dependency yang belum perlu.
- Hosting: VPS pribadi.

## Approaches
1. **VPS + bun:sqlite + foto di disk** — satu proses, tanpa layanan luar; server, HTTPS, backup diurus sendiri. **Dipilih**: paling simpel, cocok dengan stack, trafik ringan.
2. Cloudflare Workers + D1 + R2 — tanpa urus server dan hampir gratis; Bun hanya untuk develop, setup lebih banyak.
3. Vercel + Turso + Blob — deploy termudah; tiga layanan, dan plan Hobby melarang pemakaian komersial.

## Keputusan bersama
- Sumber link: Shopee dan Tokopedia.
- Navigasi: kategori dulu, lalu daftar link.
- Preview: hover di desktop, tahan di mobile.
- Cara build: opsi 1.

## Usulan saya (boleh dikoreksi)

### Halaman
- `/` — nama kurato, daftar kategori dengan jumlah produk. Kategori kosong disembunyikan.
- `/$slug` — daftar produk di kategori itu: nama, badge Shopee/Tokopedia, ikon panah keluar.
- `/admin/login` — email + password.
- `/admin` — tambah/ubah/hapus/urutkan kategori dan produk, tampilan mobile-first.
- Footer: satu kalimat disclosure bahwa link adalah link affiliate.

### Data
- `category`: id, name, slug (unik), position.
- `product`: id, category_id, name, url, image (nama file, boleh kosong), position, active.
- Menghapus kategori yang masih berisi produk ditolak.
- Marketplace diturunkan dari host URL, tidak disimpan.
- Tabel Better Auth di file SQLite yang sama.

### Thumbnail
- Saat admin menempel link, server mencoba mengambil judul + `og:image` dan menyimpan fotonya di disk.
- Shopee dan Tokopedia sering memblokir pengambilan otomatis (belum diuji), jadi upload foto manual selalu tersedia dan produk tetap bisa disimpan tanpa foto. Tanpa foto: preview menampilkan placeholder.
- Fetch di server dibatasi ke host Shopee/Tokopedia (termasuk shortlink dan hasil redirect-nya) dan CDN gambarnya, dengan timeout dan batas ukuran, supaya tidak jadi celah SSRF. Upload dibatasi ke JPEG/PNG/WebP dan batas ukuran.

### Interaksi
- Desktop: preview muncul di dekat kursor saat hover, juga saat fokus keyboard.
- Mobile: tahan ±400 ms memunculkan preview; lepas menutupnya dan **tidak** membuka link; scroll membatalkan. Menu bawaan browser dan seleksi teks dimatikan hanya pada baris produk.
- Ada petunjuk kecil "tahan untuk lihat foto" di mobile, karena gestur ini tidak terlihat.
- Link dibuka di tab baru dengan `rel="sponsored noopener"`.

### Admin auth
- Signup publik dimatikan. Akun admin dibuat sekali lewat script CLI.
- Semua server function admin memeriksa session di server, bukan hanya route guard. Rate limit pada login.

### Deploy
- Satu proses Bun (systemd) di belakang reverse proxy dengan HTTPS (Caddy bila VPS belum punya proxy).
- SQLite dan foto di satu folder `data/` di luar hasil build, supaya backup = salin satu folder.

## Diserahkan ke builder
- Arah visual detail (tipografi, warna), library query/ORM atau SQL langsung (condong: `bun:sqlite` langsung), cara mengurutkan di admin (condong: tombol naik/turun), struktur file, test.
