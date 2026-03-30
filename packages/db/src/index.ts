import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient as BasePrismaClient } from "../prisma/generated/client";

export { BasePrismaClient as PrismaClient };
export type * from "../prisma/generated/client";

/**
 * Create a Prisma client instance with LibSQL adapter
 * @param url - Database URL (file:path or libsql://...)
 */
export function createPrismaClient(url: string) {
  const adapter = new PrismaLibSql({ url });
  return new BasePrismaClient({ adapter });
}

// Export data access layer
export * from "./services";
