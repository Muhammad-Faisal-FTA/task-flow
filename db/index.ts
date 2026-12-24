import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Database = NodePgDatabase<typeof schema>;

const globalDb = globalThis as unknown as { pgPool?: Pool; pgDb?: Database };

function getDatabase(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Missing DATABASE_URL");

  if (!globalDb.pgDb) {
    const pool = globalDb.pgPool ?? new Pool({ connectionString, max: 10 });
    globalDb.pgPool = pool;
    globalDb.pgDb = drizzle(pool, { schema });
  }

  return globalDb.pgDb;
}

export const db = new Proxy({} as Database, {
  get(_target, property) {
    const database = getDatabase();
    const value = Reflect.get(database, property, database);
    return typeof value === "function" ? value.bind(database) : value;
  },
});

export async function disconnectDB(): Promise<void> {
  await globalDb.pgPool?.end();
  globalDb.pgPool = undefined;
  globalDb.pgDb = undefined;
}
