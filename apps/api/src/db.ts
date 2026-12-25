import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { __devhubPrisma?: PrismaClient };
export const prisma = globalForPrisma.__devhubPrisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.__devhubPrisma = prisma;
