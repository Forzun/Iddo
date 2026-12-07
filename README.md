<div align="center">

<img src="./public/iddo.avif" width="110" alt="dotdraw logo"/>

</div>

# Iddo

Iddo is a personal notebook for thoughts, projects, and ideas. Write in Markdown/MDX, keep unfinished entries private with **Draft** or **Locked**, and share your public profile when you are ready.

<p>
  <img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149eca" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748" alt="Prisma 7" />
  <img src="https://img.shields.io/badge/PostgreSQL-database-336791" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Better_Auth-Google_OAuth-black" alt="Better Auth" />
  <img src="https://img.shields.io/badge/Vercel_Blob-image_storage-black" alt="Vercel Blob" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Bun-runtime-black" alt="Bun" />
</p>

## Getting started

### Prerequisites
- Bun
- PostgreSQL database
- Google OAuth credentials
- Public Vercel Blob store

### Setup

1. Create a `.env` file in the project root:

   ```env
   DATABASE_URL=
   BETTER_AUTH_SECRET=
   BETTER_AUTH_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   BLOB_READ_WRITE_TOKEN=
   ```

2. Install dependencies:

   ```bash
   bun install
   ```

3. Add this Google OAuth redirect URI:

   ```text
   http://localhost:3000/api/auth/callback/google
   ```

4. Apply database migrations:

   ```bash
   bun --bun run prisma migrate deploy
   ```

5. Start the development server:

   ```bash
   bun run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the development server |
| `bun run build` | Create a production build |
| `bun run start` | Start the production server |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Run TypeScript checks |
| `bun run format` | Format TypeScript files with Prettier |

## Database

Prisma reads `DATABASE_URL` from `.env` through `prisma7.config.ts`.

```bash
bun --bun run prisma migrate deploy
bun --bun run prisma generate
```

The Prisma schema lives in `prisma/schema.prisma`, and migrations are in `prisma/migrations`.
