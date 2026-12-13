# Convena Frontend

Aplikasi web frontend **Convena** berbasis React, TypeScript, Vite, dan Tailwind CSS.

## Prasyarat
- Node.js v18+ (atau v20+ / v22+)
- npm

## Cara Instalasi & Menjalankan

1. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. *(Opsional)* Atur URL Backend jika tidak memakai `http://localhost:8000/api`:
   Buat file `.env` di dalam `frontend/` berisi:
   ```env
   VITE_API_URL=http://localhost:8000/api
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
   Buka browser ke **`http://localhost:5173`**.

## Script Lainnya
- Build production:
  ```bash
  npm run build
  ```
- Preview hasil build:
  ```bash
  npm run preview
  ```
- Lint kode:
  ```bash
  npm run lint
  ```

## Deploy ke Vercel
1. Import repository GitHub ke Vercel.
2. Atur **Root Directory** menjadi `frontend`.
3. Tambahkan Environment Variable `VITE_API_URL` dengan URL backend Render (contoh: `https://convena-backend.onrender.com/api`).
4. Klik **Deploy**.
