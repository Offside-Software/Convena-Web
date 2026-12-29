# Convena-Web

Web platform for managing campus organization operations, events, QR attendance, committee tasks, sponsorships, budgets/SPJ, and e-certificates.

This repository is organized into two main applications:

- `backend/` — NestJS v12 API with Prisma 8 (`@prisma/orm-postgres`) and PostgreSQL
- `frontend/` — React 19 + Vite 8 + Tailwind CSS 4 web client

## Prerequisites

- **Bun**: `1.4.4` (used by `backend/`, and also supported by `frontend/`)
- **Node.js**: `^24.0.0` (or `20.x+` if using `npm` for the frontend)
- **PostgreSQL**: `18` (minimum `15+` required by Prisma 8)

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd Convena-Web
```

### 2. Configure environment variables

Copy `.env.example` to `.env` in the repository root. Both the backend (`prisma.config.ts`) and frontend (`vite.config.ts`) read from this root `.env` file.

```bash
cp .env.example .env
```

Update the values in `.env`:

```env
# API Target
VITE_API_URL=http://localhost:8000/api

# Server Port
PORT=8000

# PostgreSQL connection string
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/postgres"

# JWT Secret
JWT_SECRET="your_jwt_secret"
```

### 3. Install & run the Backend

From the repository root:

```bash
cd backend
bun install
```

Emit the Prisma 8 contract and sync your PostgreSQL database:

```bash
bun prisma contract emit

# For a fresh database
bun prisma db init

# Or, for an existing database already tracked by Prisma 8
bun prisma db update
```

(Optional) Seed development data (default campus: Telkom University):

```bash
bun src/prisma/seed.ts
```

Start the backend server in development mode:

```bash
bun run start:dev
```

The API runs at `http://localhost:8000` with routes mounted under `/api`.

For a production build:

```bash
bun run build
bun run start:prod
```

### 4. Install & run the Frontend

Open a new terminal from the repository root:

```bash
cd frontend
npm install
# or: bun install
```

Start the development server:

```bash
npm run dev
# or: bun run dev
```

The app runs at `http://localhost:5173`.

For a production build:

```bash
npm run build
npm run preview
```

## Documentation

- Backend details: [backend/README.md](backend/README.md)
- Frontend details: [frontend/README.md](frontend/README.md)
