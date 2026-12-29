# Convena NestJS API

Backend API for Convena, built with NestJS v12, Prisma 8 (`@prisma/orm-postgres`), and local PostgreSQL. Default campus is configured to **Telkom University**.

## Preview

### Home
![Home](docs/images/home.png)

### Register
![Register](docs/images/register.png)

### Event Details
![Event Details](docs/images/event_details.png)

## Tech Stack & Package Versions

### Runtime & Database
- **Bun**: `1.4.4`
- **Node.js**: `^24.0.0` (tested on `v24.19.0`)
- **PostgreSQL**: `18` (minimum `15+` required by Prisma 8)

### Core Dependencies
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@nestjs/core` | `^12.0.1` | NestJS core framework |
| `@nestjs/common` | `^12.0.1` | NestJS decorators, guards, and HTTP utilities |
| `@nestjs/platform-express` | `^12.0.1` | Express HTTP adapter |
| `@nestjs/config` | `^12.1.1` | Environment configuration |
| `@nestjs/jwt` | `^12.0.5` | JWT authentication |
| `@nestjs/observe` | `^0.3.0` | Observability and telemetry |
| `@prisma/orm-postgres` | `^8.0.0-rc.25` | Prisma 8 PostgreSQL runtime & ORM client |
| `pg` | `^8.23.1` | PostgreSQL driver |
| `argon2` | `^0.45.2` | Argon2 password hashing |
| `dotenv` | `^18.0.10` | `.env` loader |
| `reflect-metadata` | `^0.2.2` | Decorator metadata reflection |
| `rxjs` | `^7.8.1` | Reactive streams & SSE support |

### Dev Dependencies
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `prisma` | `^8.0.0-rc.35` | Prisma 8 CLI |
| `@prisma/cli-engine` | `0.10.4` | Prisma CLI configuration engine |
| `@nestjs/cli` | `^12.0.0` | NestJS CLI |
| `@nestjs/testing` | `^12.0.1` | NestJS testing utilities |
| `typescript` | `^6.0.2` | TypeScript compiler (`nodenext` ESM) |
| `vitest` | `^4.1.2` | Unit and E2E test runner |
| `vite` | `^8.0.0` | Vitest bundler |
| `oxlint` | `^1.58.0` | Type-aware linter |
| `prettier` | `^3.4.2` | Code formatter |

## Setup

### 1. Install Dependencies
```bash
bun install
```

### 2. Configure Environment Variables
Create or update `.env` in the project root to point to your local PostgreSQL instance:

```env
PORT=8000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/postgres"
JWT_SECRET="default_secret_jwt_key_convena_2026"
```

### 3. Emit Prisma 8 Contract & Sync Local Database
Emit `contract.json` and `contract.d.ts` from `src/prisma/contract.prisma`, then initialize or update your local PostgreSQL schema:

```bash
bun prisma contract emit
```

For a fresh database:
```bash
bun prisma db init
```

For an existing database already tracked by Prisma 8:
```bash
bun prisma db update
```

### 4. Seed Development Data (Telkom University)
Seed default users, `Himpunan Mahasiswa Informatika (HMIF)`, and sample event data with Telkom University as the default campus:

```bash
bun src/prisma/seed.ts
```

Default seeded accounts (password: `password123`):
- `arya@student.telkomuniversity.ac.id` (username: `arya`)
- `rina@student.telkomuniversity.ac.id` (username: `rina`)
- `dimas@student.telkomuniversity.ac.id` (username: `dimas`)

### 5. Run the Application
```bash
# Development (watch mode)
bun run start:dev

# Production build & start
bun run build
bun run start:prod
```

The API listens on `http://localhost:8000`, with endpoints mounted under `/api` (for example `/api/auth`, `/api/organizations`, `/api/events`, and `/api/finances`).

### 6. Testing & Linting
```bash
# Run unit tests
bun run test

# Run E2E tests
bun run test:e2e

# Run linter
bun run lint

# Format code
bun run format
```
