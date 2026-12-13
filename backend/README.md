# Convena Backend

RESTful API **Convena** menggunakan **NestJS**, **Prisma ORM**, **PostgreSQL** (Neon / Lokal), **JWT Authentication**, **Swagger/OpenAPI**, **Vitest**, dan **Groq LLM Integration**.

## Prasyarat
- Node.js v18+
- PostgreSQL (Neon PostgreSQL atau PostgreSQL lokal)

## Cara Instalasi & Menjalankan

1. Masuk ke folder `backend`:
   ```bash
   cd backend
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Siapkan file environment:
   ```bash
   cp .env.example .env
   ```
   Lalu edit `backend/.env` dan isi:
   - `DATABASE_URL`: connection string PostgreSQL (Neon atau lokal, misal `postgresql://postgres:password@localhost:4000/convena?sslmode=disable`)
   - `JWT_SECRET`: kunci rahasia JWT
   - `CORS_ORIGIN`: URL frontend (default `http://localhost:5173`)
   - `GROQ_API_KEY` & `GROQ_MODEL`: API key dari [console.groq.com](https://console.groq.com/keys) (misal `openai/gpt-oss-20b`)

4. Generate Prisma Client & sinkronkan tabel ke database:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
5. *(Opsional)* Seed data contoh sertifikat:
   ```bash
   npx tsx prisma/seed.ts
   ```
6. Jalankan server development:
   ```bash
   npm run start:dev
   ```
   - Base API URL: **`http://localhost:8000/api`**
   - Health Check: **`http://localhost:8000/health`**
   - Swagger API Docs: **`http://localhost:8000/docs`**

## Testing & Build
- Jalankan unit test (Vitest):
  ```bash
  npm test
  ```
- Build production:
  ```bash
  npm run build
  ```
- Jalankan hasil build production:
  ```bash
  npm run start:prod
  ```

## Deploy ke Render
1. Buat Web Service baru di Render dan hubungkan ke repo GitHub (atau gunakan [`../render.yaml`](../render.yaml)).
2. Atur **Root Directory**: `backend`
3. **Build Command**: `npm install && npx prisma generate && npx prisma db push && npm run build`
4. **Start Command**: `npm run start:prod`
5. Isi Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `GROQ_API_KEY`, dan `GROQ_MODEL`.
