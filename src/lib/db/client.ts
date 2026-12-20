import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";

type Database = ReturnType<typeof drizzle>;
let database: Database | undefined;

function getDatabase(): Database {
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is missing. Copy Supabase’s Shared Pooler URI into .env.local.",
    );
  }
  if (!database) {
    const sql = postgres(env.DATABASE_URL, { prepare: false });
    database = drizzle(sql);
  }
  return database;
}

// Keep build-time imports safe while requiring a database at the first query.
export const db = new Proxy({} as Database, {
  get(_target, property) {
    const instance = getDatabase();
    const value: unknown = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
