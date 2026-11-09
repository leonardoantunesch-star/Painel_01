import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

type DB = PostgresJsDatabase<typeof schema>;
const g = globalThis as unknown as { __ederSql?: ReturnType<typeof postgres>; __ederDb?: DB };

// A conexão só é aberta no primeiro uso (o build do Next não precisa de banco).
function real(): DB {
  if (g.__ederDb) return g.__ederDb;
  const u = process.env.DATABASE_URL;
  if (!u) throw new Error('DATABASE_URL não configurada');
  // prepare:false funciona com o pooler do Supabase (modo transaction).
  g.__ederSql = postgres(u, { prepare: false, max: 5 });
  g.__ederDb = drizzle(g.__ederSql, { schema });
  return g.__ederDb;
}

export const db = new Proxy({} as DB, { get: (_t, p) => (real() as any)[p] });
