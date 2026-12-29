import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const store = globalThis as unknown as { prisma?: PrismaClient };

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, max: 5 }) });
}

/** Created on first use so that builds do not need a database. */
export const db = new Proxy({} as PrismaClient, {
  get(_t, key) {
    store.prisma ??= create();
    const value = Reflect.get(store.prisma, key);
    return typeof value === "function" ? value.bind(store.prisma) : value;
  },
});
