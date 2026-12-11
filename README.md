# NomadKos — React + PHP Native + MySQL

Project web pencarian dan pemesanan kos dengan dua halaman utama:
1. Beranda: hero, tentang, fasilitas, daftar kos, harga, dan tombol pesan.
2. Booking: formulir nama, email, WhatsApp, pilihan kos, tanggal masuk, dan pesan.

## Teknologi
- Frontend: React + Vite
- Backend: PHP Native (REST API sederhana)
- Database: MySQL
- Tidak menggunakan Laravel.

## Cara menjalankan
### 1. Database
- Jalankan Apache dan MySQL dari XAMPP.
- Buka phpMyAdmin, import `database/nomadkos.sql`.
- Database bernama `nomadkos`.

### 2. Backend
- Salin folder `backend` ke `C:/xampp/htdocs/nomadkos/backend`.
- Sesuaikan `backend/config/database.php` jika username/password MySQL berbeda.
- Tes endpoint: `http://localhost/nomadkos/backend/api/kost.php`

### 3. Frontend
- Buka terminal di folder `frontend`.
- Jalankan:
  ```bash
  npm install
  npm run dev
  ```
- Buka alamat Vite yang muncul (biasanya `http://localhost:5173`).

Jika frontend berjalan di port berbeda, sesuaikan `API_BASE` pada `frontend/src/services/api.js`.

## Catatan data kos
Data awal di database diambil dari listing publik/direktori kos Pekanbaru. Harga dan ketersediaan bisa berubah dan wajib dikonfirmasi langsung kepada pemilik. Sumber URL dicantumkan pada data masing-masing kos. Data contoh tidak menyatakan kamar sedang tersedia.

## Struktur folder
- `frontend/` — aplikasi React
- `backend/` — API PHP Native
- `database/` — skema dan data awal MySQL
