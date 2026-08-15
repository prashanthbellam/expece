/**
 * Development seed data.
 *
 * Attaches realistic August-2026 data to an existing user:
 *   - by email if SEED_USER_EMAIL is set,
 *   - otherwise the earliest-created user.
 * Register through the app first, then run `npm run db:seed`.
 *
 * Remove everything it created with `npm run db:seed -- --clean`.
 */
import "dotenv/config";
import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DIRECT_URL });
const prisma = new PrismaClient({ adapter });

const SEED_TAG = "[seed]";
const D = (v: string | number) => new Prisma.Decimal(v);
const date = (d: string) => new Date(`${d}T00:00:00.000Z`);

async function findUser() {
  const email = process.env.SEED_USER_EMAIL;
  const user = email
    ? await prisma.user.findUnique({ where: { email } })
    : await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!user) {
    throw new Error(
      "No user found. Register through the app first (the User row is created on first sign-in)."
    );
  }
  return user;
}

async function clean(userId: string) {
  const { count: txns } = await prisma.transaction.deleteMany({
    where: { userId, notes: { contains: SEED_TAG } },
  });
  const { count: incomes } = await prisma.income.deleteMany({
    where: { userId, notes: { contains: SEED_TAG } },
  });
  const { count: chunks } = await prisma.chunk.deleteMany({
    where: { userId, description: { contains: SEED_TAG } },
  });
  console.log(`Removed ${txns} transactions, ${incomes} incomes, ${chunks} chunks.`);
}

async function seed(userId: string) {
  const income = await prisma.income.create({
    data: {
      userId,
      amount: D(10000),
      source: "Salary",
      date: date("2026-08-01"),
      notes: `August salary ${SEED_TAG}`,
    },
  });

  const chunkDefs = [
    { name: "Investment", type: "INVESTMENT", alloc: 2000 },
    { name: "Travel", type: "EXPENSE", alloc: 2000 },
    { name: "Liquid Fund", type: "LIQUID_FUND", alloc: 3000 },
    { name: "Vegetables", type: "EXPENSE", alloc: 2000 },
    { name: "Other", type: "OTHER", alloc: 1000 },
  ] as const;

  const chunks: Record<string, string> = {};
  for (const def of chunkDefs) {
    const chunk = await prisma.chunk.upsert({
      where: { userId_name: { userId, name: def.name } },
      update: {},
      create: {
        userId,
        name: def.name,
        type: def.type,
        description: `Demo chunk ${SEED_TAG}`,
      },
    });
    chunks[def.name] = chunk.id;

    await prisma.transaction.create({
      data: {
        userId,
        chunkId: chunk.id,
        type: "ALLOCATION",
        amount: D(def.alloc),
        date: date("2026-08-01"),
        description: `August allocation to ${def.name}`,
        notes: SEED_TAG,
        incomeId: income.id,
      },
    });
  }

  const expenses: [string, number, string, string][] = [
    ["Vegetables", 400, "2026-08-03", "Weekly vegetables"],
    ["Vegetables", 350, "2026-08-10", "Vegetables"],
    ["Vegetables", 450, "2026-08-17", "Vegetables"],
    ["Travel", 500, "2026-08-05", "Bus ticket"],
    ["Travel", 350, "2026-08-12", "Auto fare"],
    ["Other", 250, "2026-08-08", "Phone recharge"],
  ];
  for (const [chunkName, amount, d, description] of expenses) {
    await prisma.transaction.create({
      data: {
        userId,
        chunkId: chunks[chunkName],
        type: "EXPENSE",
        amount: D(amount),
        date: date(d),
        description,
        notes: SEED_TAG,
      },
    });
  }

  // A withdrawal from a savings-type chunk (with a reason, as required)
  await prisma.transaction.create({
    data: {
      userId,
      chunkId: chunks["Liquid Fund"],
      type: "WITHDRAWAL",
      amount: D(800),
      date: date("2026-08-14"),
      description: "Laptop accessories",
      notes: `Keyboard + USB hub ${SEED_TAG}`,
    },
  });

  // A transfer: Investment tops up from Other's leftover
  const transferGroupId = crypto.randomUUID();
  const transferShared = {
    userId,
    amount: D(300),
    date: date("2026-08-13"),
    description: "Moving leftover to investment",
    notes: SEED_TAG,
    transferGroupId,
  };
  await prisma.transaction.create({
    data: {
      ...transferShared,
      chunkId: chunks["Other"],
      relatedChunkId: chunks["Investment"],
      type: "TRANSFER_OUT",
    },
  });
  await prisma.transaction.create({
    data: {
      ...transferShared,
      chunkId: chunks["Investment"],
      relatedChunkId: chunks["Other"],
      type: "TRANSFER_IN",
    },
  });

  console.log("Seed complete: 1 income, 5 chunks, 5 allocations, 6 expenses, 1 withdrawal, 1 transfer.");
}

async function main() {
  const user = await findUser();
  console.log(`Seeding for user ${user.email} (${user.id})`);
  if (process.argv.includes("--clean")) {
    await clean(user.id);
  } else {
    await seed(user.id);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
