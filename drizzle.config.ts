import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  // Cada funcionalidade tem seu próprio schema no Postgres (core, repertorio, frequencia…).
  schema: ['./src/db/core.ts', './src/modulos/*/schema.ts'],
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['core', 'repertorio', 'componentes', 'frequencia', 'patrimonio', 'tarefas'],
  dbCredentials: { url: process.env.DATABASE_URL! },
});
