import { defineConfig } from 'drizzle-kit';

// Todas as tabelas ficam no schema "eder" do Postgres, para não mexer em outros sistemas do mesmo banco.
export default defineConfig({
  schema: './src/schema.ts',
  dialect: 'postgresql',
  schemaFilter: ['eder'],
  dbCredentials: { url: process.env.DATABASE_URL_DIRETA || process.env.DATABASE_URL || '' },
});
