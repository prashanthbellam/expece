# Money Chunks — Personal Money Allocation & Expense Tracker

Divide your money into **chunks** (envelopes), spend from them, transfer leftovers,
and keep a complete, immutable financial history. Every balance is derived from the
transaction ledger — nothing is ever "just a number in a column."

**Stack:** Next.js (App Router) · React · TypeScript · Tailwind CSS · shadcn/ui ·
Supabase (PostgreSQL + Auth) · Prisma 7 · Vercel-ready.

## Core concepts

| Concept | Meaning |
|---|---|
| **Income** | Money entering the system (goes to the unallocated pool) |
| **Allocation** | Moving unallocated money into a chunk |
| **Expense** | Spending from a chunk |
| **Withdrawal** | Spending from a savings-type chunk (reason required) |
| **Transfer** | Moving money between chunks (never creates money) |

Invariant: `Total income = unallocated + Σ chunk balances + total spent`.

## Requirements

- Node.js **20.x or newer** (developed on Node 24)
- A free [Supabase](https://supabase.com) project

## Setup

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at [database.new](https://database.new).
2. In **Project Settings → Database → Connection string**, copy the **pooled**
   URI (port 6543) and the **direct** URI (port 5432).
3. In **Project Settings → API**, copy the **Project URL** and **anon key**.
4. (Optional) In **Authentication → Providers → Email**, disable
   "Confirm email" for a friction-free personal setup — otherwise you'll click
   a confirmation link on registration.

### 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

```
DATABASE_URL=      # pooled, port 6543, with ?pgbouncer=true&connection_limit=1
DIRECT_URL=        # direct, port 5432 (used by Prisma Migrate only)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Never commit `.env.local`. The database URL and any service-role key must never
reach the browser — only the two `NEXT_PUBLIC_*` values are public.

### 4. Migrate the database

```bash
npm run db:migrate    # creates tables from prisma/schema.prisma
```

### 5. Run

```bash
npm run dev
```

Open http://localhost:3000, **register an account**, and you're in.

### 6. (Optional) Seed demo data

Seeding attaches demo data (August 2026: salary, five chunks, expenses, a
withdrawal, a transfer) to an existing user — so register first, then:

```bash
npm run db:seed                    # seeds the earliest-registered user
SEED_USER_EMAIL=you@x.com npm run db:seed   # or a specific user
npm run db:seed -- --clean         # removes everything the seed created
```

## Deployment (Vercel)

1. Push the repo to GitHub.
2. Import it in [Vercel](https://vercel.com/new).
3. Add the four environment variables from `.env.local` in Vercel's project
   settings (all environments).
4. Deploy. `prisma generate` runs automatically via `postinstall`.
5. Run migrations against production once: `npx prisma migrate deploy`
   (locally, with `.env.local` pointing at the production database — it uses
   `DIRECT_URL`).
6. In Supabase **Authentication → URL Configuration**, set the Site URL to your
   Vercel domain so email confirmation links work.

## Architecture notes

- **Ledger-derived balances** — `src/lib/calculations/` computes every figure
  from grouped aggregates over the `transactions` table; the dashboard and chunk
  pages share the same functions.
- **Money is `Decimal(14,2)`** end-to-end (Prisma Decimal); amounts are always
  positive, direction comes from the transaction type; serialization to string at
  the server/client boundary. No floating-point money math.
- **Financial mutations run in Serializable DB transactions** with retry
  (`src/lib/actions/helpers.ts`), so concurrent operations can't overdraw a chunk.
- **Transfers are two rows** (`TRANSFER_OUT`/`TRANSFER_IN`) sharing a
  `transferGroupId`, created atomically.
- **Authorization** — every server action and query filters by the authenticated
  Supabase user id; the browser never queries the database directly (all access
  goes through Prisma on the server).
- **Archiving is soft** — archived chunks keep their history and stay visible in
  transactions.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run typecheck` | Strict TypeScript check |
| `npm run db:migrate` | Create/apply migrations (dev) |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed demo data (`-- --clean` to remove) |
