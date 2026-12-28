# FlipPlay – Modul 6 Web Demo (Frontend + Backend API)

FlipPlay adalah aplikasi katalog Anime & Manga berbasis **Laravel REST API** (lanjutan Modul 5) yang terintegrasi dengan **frontend JavaScript murni (Vanilla JS)**, dilengkapi autentikasi JWT, Role-Based Access Control (RBAC), upload file thumbnail menggunakan `FormData`, konfigurasi CORS, serta dokumentasi API dan Postman Collection.

## Teknologi yang Digunakan

- **Backend**: PHP 8.6, Laravel 12, MySQL, JWT Authentication (`php-open-source-saver/jwt-auth`)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES Modules, `fetch` API terpusat via `apiFetch`)
- **Tools**: Composer, Laragon / Live Server, Postman

## Struktur Folder

```text
flipplay-modul5/
├── Modul5-webdemo-main/        # Backend Laravel REST API (lanjutan Modul 5)
│   ├── app/                    # Controller, Model, Request, Resource, Middleware
│   ├── config/cors.php         # Konfigurasi CORS untuk frontend
│   ├── database/               # Migration & Seeder (user & creator)
│   ├── routes/api.php          # Definisi endpoint API
│   └── .env.example            # Template environment backend
├── frontend/                   # Frontend statis (HTML, CSS, Vanilla JS)
│   ├── config.js               # Konfigurasi terpusat API_BASE_URL
│   ├── index.html              # Halaman utama katalog FlipPlay
│   ├── login.html              # Halaman login
│   ├── register.html           # Halaman registrasi (role default: user)
│   ├── creator-studio.html     # Halaman Creator Studio (khusus role creator)
│   ├── css/style.css           # Styling UI
│   └── js/
│       ├── api.js              # Fungsi apiFetch terpusat, auth, guard, & helper
│       ├── home.js             # Logika katalog & cek profil
│       ├── auth.js             # Logika login & register
│       └── creator.js          # Logika CRUD & upload thumbnail FormData
└── postman/
    └── FlipPlay_API.postman_collection.json
```

## Cara Menjalankan Backend (Laravel)

> Jalankan semua perintah Laravel dari folder `Modul5-webdemo-main` (folder yang berisi `artisan`). Jika terminal saat ini berada di folder `flipplay-modul6`, masuk dulu ke folder backend:
>
> ```powershell
> cd .\Modul5-webdemo-main
> ```
>
> Kesalahan `Could not open input file: artisan` berarti terminal belum berada di folder backend.

> **Versi PHP:** proyek dikonfigurasi untuk PHP 8.6. Jalankan dari folder backend `Modul5-webdemo-main`, atau gunakan `artisan` pengarah dari folder induk `flipplay-modul6`.

1. Masuk ke folder backend:
   ```bash
   cd Modul5-webdemo-main
   ```
2. Install dependency PHP:
   ```bash
   composer install
   ```
3. Salin file `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Buat database MySQL `modul6`, lalu sesuaikan `DB_*` di `.env`:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=modul6
   DB_USERNAME=root
   DB_PASSWORD=
   ```
5. Generate App Key & JWT Secret:
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```
6. Jalankan migration, seeder, dan storage link:
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```
7. Jalankan server backend:
   ```bash
   php artisan serve
   ```
   Backend berjalan di `http://127.0.0.1:8000` (Base URL API: `http://127.0.0.1:8000/api`).

## Cara Menjalankan Frontend

1. Pastikan backend Laravel sudah berjalan di `http://127.0.0.1:8000`.
2. Cek `frontend/config.js` dan pastikan `API_BASE_URL` mengarah ke `http://127.0.0.1:8000/api`.
3. Jalankan folder `frontend/` menggunakan **VS Code Live Server** (klik kanan `frontend/index.html` → *Open with Live Server*, biasanya di `http://127.0.0.1:5500`) atau server HTTP statis:
   ```bash
   npx serve frontend -l 5500
   ```
   > **Catatan**: Jangan membuka file HTML langsung lewat protokol `file://` karena browser memblokir `<script type="module">` dan request CORS.

## Akun Demo

Akun berikut otomatis tersedia setelah menjalankan `php artisan migrate --seed`:

| Role | Email | Password |
|---|---|---|
| `user` | `sopi@flipplay.test` | `password123` |
| `creator` | `creator@flipplay.test` | `creator123` |

## Dokumentasi Endpoint API

Semua endpoint yang membutuhkan autentikasi wajib menyertakan header:
```text
Authorization: Bearer <TOKEN_JWT>
```

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/auth/register` | Tidak | Guest | Mendaftarkan akun baru (role default `user`) dan mengembalikan token JWT |
| POST | `/api/auth/login` | Tidak | Guest | Login dengan email & password, mengembalikan user dan token JWT |
| GET | `/api/auth/me` | Ya (Bearer) | User, Creator | Menampilkan profil pengguna yang sedang aktif |
| POST | `/api/auth/logout` | Ya (Bearer) | User, Creator | Mengakhiri sesi dan menginvalidasi token JWT |
| GET | `/api/media` | Tidak | Semua | Menampilkan katalog media FlipPlay (mendukung query `?search=`) |
| GET | `/api/media/{id}` | Tidak | Semua | Menampilkan detail satu media berdasarkan ID |
| POST | `/api/media` | Ya (Bearer) | Creator | Menambahkan media baru (mendukung upload `thumbnail` via `multipart/form-data`) |
| PATCH | `/api/media/{id}` | Ya (Bearer) | Creator | Memperbarui data media (gunakan `POST` + `_method=PATCH` jika mengirim `FormData` dengan file) |
| DELETE | `/api/media/{id}` | Ya (Bearer) | Creator | Menghapus media beserta file thumbnail-nya |
| GET | `/api/users/{userId}/collection` | Tidak | Semua | Menampilkan daftar koleksi media milik pengguna |
| POST | `/api/users/{userId}/collection/{mediaId}` | Tidak | Semua | Menambahkan media ke koleksi pengguna |
| DELETE | `/api/users/{userId}/collection/{mediaId}` | Tidak | Semua | Menghapus media dari koleksi pengguna |

## Pengujian dengan Postman

1. Import file `postman/FlipPlay_API.postman_collection.json` ke Postman.
2. Atur variabel collection `base_url` (default `http://127.0.0.1:8000/api`).
3. Jalankan request **Auth → Login (Creator)** atau **Login (User)** — token JWT otomatis tersimpan ke variabel `{{token}}` melalui test script.
4. Jalankan endpoint protected seperti **Auth → Me**, **Media → Create Media**, **Update Media**, atau **Delete Media**.

