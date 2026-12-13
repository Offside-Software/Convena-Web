# Convena — Full-Stack Campus Event & Finance Management Platform

Monorepo **Convena** (Tugas Besar II Perancangan dan Pemrograman Web):
- **`frontend/`**: React + TypeScript + Vite + Tailwind CSS
- **`backend/`**: NestJS + Prisma ORM + PostgreSQL (Neon / Lokal) + JWT Auth + Swagger + Vitest + Groq LLM

---

## Cara Cepat Menjalankan di Lokal (2 Terminal)

### 1. Jalankan Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env
# Edit .env: isi DATABASE_URL, JWT_SECRET, dan GROQ_API_KEY
npx prisma generate
npx prisma db push
npm run start:dev
```
- API Server: `http://localhost:8000/api`
- Swagger Docs: `http://localhost:8000/docs`

### 2. Jalankan Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
- Aplikasi Web: `http://localhost:5173`

---

## Panduan Detail per Folder
- Lihat [frontend/README.md](./frontend/README.md) untuk instalasi, build, dan deploy **Vercel**.
- Lihat [backend/README.md](./backend/README.md) untuk instalasi, Prisma, testing Vitest, Groq AI, dan deploy **Render**.
