// Aplica as migrações (todos os schemas) e prepara os dados iniciais.
// Roda no início de cada deploy (npm run db:setup) e é seguro rodar várias vezes.
import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

const MUSICAS_INICIAIS = [
  'A Conquista do Paraíso', 'A Dor de Lázaro', 'A Grande Viagem', 'A Melhor Coisa que Já Fiz',
  'Aleluia (Hallelujah)', 'Além do Rio Azul', 'Autor da Minha Fé', 'Canção do Céu', 'Consolador',
  'Descansarei', 'Dias de Elias', 'Ditosa Cidade', 'Do Jeito que Eu Sou', 'És', 'Eu Te Louvo (HC 10)',
  'Fibra de Herói', 'Fidelidade', 'Firme nas Promessas (HC 107)', 'Hino Nacional Brasileiro',
  'Draw Me Close', 'Não Ceda', 'Noite de Paz (HC 120)', 'O Escudo', 'O Homem de Branco',
  'Oferta Agradável a Ti', 'Os Guerreiros (HC 212)', 'Primeiro Amor', 'Primeiro Natal', 'Bendito Serei',
  'Tu és Fiel (HC 535)', 'Um Vaso Novo', 'Vencendo Vem Jesus (HC 525)', 'Via Dolorosa',
  'Porque Ele Vive (HC 545)', 'Tá Chorando Porquê?', 'Tu és Soberano', 'Um Nome', 'Há um Porquê',
  'Ele é Exaltado', 'Faraó ou Deus', 'Vem Chegando o Natal',
];

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definida');

const sql = postgres(url, { max: 1, ssl: process.env.DATABASE_SSL === 'true' ? 'require' : undefined, onnotice: () => {} });
const db = drizzle(sql);

await migrate(db, { migrationsFolder: './drizzle' });
console.log('✓ Migrações aplicadas');

const [{ total }] = await sql`select count(*)::int as total from repertorio.musicas`;
if (total === 0) {
  const linhas = MUSICAS_INICIAIS.map((nome, i) => ({ numero: i + 1, nome }));
  await sql`insert into repertorio.musicas ${sql(linhas, 'numero', 'nome')}`;
  console.log(`✓ ${linhas.length} músicas iniciais cadastradas`);
}

const admins = (process.env.ADMIN_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
for (const email of admins) {
  await sql`
    insert into core.usuarios (email, admin_geral) values (${email}, true)
    on conflict (email) do update set admin_geral = true`;
}
if (admins.length) console.log(`✓ Admins gerais garantidos: ${admins.length}`);

await sql.end();
