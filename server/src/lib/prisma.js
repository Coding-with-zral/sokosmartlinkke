let prisma;

if (process.env.DATABASE_URL) {
  try {
    const { PrismaClient } = require('@prisma/client');
    prisma = new PrismaClient();
  } catch (err) {
    console.warn('[AI Studio] Database not connected — using mock:', err.message);
  }
}

if (!prisma) {
  console.warn('[AI Studio] Database not connected — using mock');
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    count: async () => 0,
    aggregate: async () => ({ _avg: { rating: 0 }, _count: { rating: 0 } }),
    create: async (d) => d?.data ?? {},
    update: async (d) => d?.data ?? {},
    upsert: async (d) => d?.create ?? {},
    delete: async () => ({}),
  };
  prisma = new Proxy(
    {
      $disconnect: async () => {},
      $connect: async () => {},
      $queryRawUnsafe: async () => [],
      $queryRaw: async () => [],
    },
    {
      get: (target, prop) => (prop in target ? target[prop] : noOp),
    }
  );
}

module.exports = { prisma };
