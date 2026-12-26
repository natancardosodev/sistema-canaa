// Importa a aba "Músicos" da planilha "Cadastro Canaã" para o cadastro de componentes.
//
// Uso:
//   1. Na planilha, abra a aba Músicos e use Arquivo → Fazer download → CSV.
//   2. node scripts/importar-componentes.mjs caminho/Musicos.csv            (só mostra a prévia)
//   3. node scripts/importar-componentes.mjs caminho/Musicos.csv --gravar   (grava no banco do .env)
//
// A planilha separa as pessoas em blocos com linhas-título (MAESTROS…, INTEGRANTES…, SAÍRAM OU AFASTADOS).
// Quem já existe no banco com o mesmo nome completo é ignorado. Nada de dados pessoais vai para o repositório:
// o CSV fica na sua máquina.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';

const [arquivo, ...flags] = process.argv.slice(2);
if (!arquivo) {
  console.error('Informe o CSV exportado da aba Músicos. Ex.: node scripts/importar-componentes.mjs ~/Downloads/Musicos.csv');
  process.exit(1);
}
const gravar = flags.includes('--gravar');

// ---------- CSV ----------
function lerCsv(texto) {
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) {
      if (ch === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (ch === '"') aspas = false;
      else campo += ch;
    } else if (ch === '"') aspas = true;
    else if (ch === ',') { linha.push(campo); campo = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); linhas.push(linha); linha = []; campo = '';
    } else campo += ch;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}

// ---------- Conversões ----------
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const limpo = (s) => (s ?? '').replace(/\s+/g, ' ').trim() || null;
const hoje = new Date().toISOString().slice(0, 10);
const anoAtual = Number(hoje.slice(0, 4));

function dataBr(s) {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s ?? '');
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(iso + 'T00:00:00Z');
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Entrada na banda em formato livre → { entrada, soAno, nota }. */
function entradaLivre(s) {
  const t = limpo(s);
  if (!t) return { entrada: null, soAno: false, nota: null };
  const datas = [...t.matchAll(/\d{1,2}\/\d{1,2}\/\d{4}/g)].map((m) => dataBr(m[0])).filter(Boolean);
  if (datas.length) return { entrada: datas.at(-1), soAno: false, nota: datas.length > 1 ? `Entrada na planilha: ${t}` : null };
  const mesAno = /([a-zç]+)\s+de\s+(\d{4})/i.exec(semAcento(t));
  if (mesAno && MESES.includes(mesAno[1])) return { entrada: `${mesAno[2]}-${String(MESES.indexOf(mesAno[1]) + 1).padStart(2, '0')}-01`, soAno: false, nota: null };
  const mm = /^(\d{1,2})\/(\d{4})$/.exec(t);
  if (mm) return { entrada: `${mm[2]}-${mm[1].padStart(2, '0')}-01`, soAno: false, nota: null };
  const ano = /^(\d{4})$/.exec(t);
  if (ano) return { entrada: `${ano[1]}-01-01`, soAno: true, nota: null };
  return { entrada: null, soAno: false, nota: `Entrada na planilha: ${t}` };
}

const INSTRUMENTOS = [
  ['Saxofone Alto', ['saxofone alto', 'sax alto']],
  ['Saxofone Tenor', ['saxofone tenor', 'sax tenor']],
  ['Flauta Transversal', ['flauta transversal', 'flauta tranversal', 'flauta']],
  ['Clarinete', ['clarinete']],
  ['Trompete', ['trompete']],
  ['Flugelhorn', ['flugelhorn', 'fluglehorn']],
  ['Trombone', ['trombone']],
  ['Bombardino/Eufônio', ['bombardino', 'eufonio']],
  ['Teclado', ['teclado']],
  ['Violino', ['violino']],
  ['Violão', ['violao']],
  ['Guitarra', ['guitarra']],
  ['Baixo Elétrico', ['baixo']],
  ['Bateria', ['bateria']],
  ['Caixa', ['caixa']],
  ['Pratos e Pandeirola', ['pratos', 'pandeirola']],
  ['Bombo', ['bombo']],
  ['Regência', ['regencia', 'maestro']],
];

/** "Saxofone Alto Júpiter JAS 500 RF50068" → instrumentos + descrição do instrumento; "teclado/sax alto" → dois. */
function instrumentosLivre(s) {
  const t = limpo(s);
  if (!t) return { lista: [], descricao: null, pessoal: false, igreja: false };
  const partes = t.split(/\s*[/,]\s*|\s+e\s+/i);
  const lista = [];
  let descricao = null;
  for (const p of partes) {
    const n = semAcento(p);
    const achado = INSTRUMENTOS.find(([, sin]) => sin.some((x) => n.startsWith(x)));
    if (!achado) continue;
    if (!lista.includes(achado[0])) lista.push(achado[0]);
    if (!descricao) {
      const sin = achado[1].find((x) => n.startsWith(x));
      const resto = p.trim().slice(sin.length).replace(/\((pessoal|igreja)\)/gi, '').trim();
      if (resto) descricao = resto;
    }
  }
  return { lista, descricao, pessoal: /\(pessoal\)/i.test(t), igreja: /\(igreja\)/i.test(t) };
}

// ---------- Leitura da planilha ----------
const linhas = lerCsv(readFileSync(arquivo, 'utf8').replace(/^﻿/, ''));
const pessoas = [];
const avisos = [];
let bloco = null;

for (const [i, l] of linhas.entries()) {
  const a = limpo(l[0]);
  if (!a) continue;
  const t = semAcento(a);
  if (t.startsWith('maestros')) { bloco = 'MAESTRO'; continue; }
  if (t.startsWith('integrantes')) { bloco = 'INTEGRANTE'; continue; }
  if (t.startsWith('sairam') || t.includes('afastados')) { bloco = 'AFASTADO'; continue; }
  if (!bloco || i === 0) continue;

  const notas = [];
  let nascimento = dataBr(l[4]);
  if (l[4]?.trim() && !nascimento) notas.push(`Nascimento na planilha: ${l[4].trim()}`);
  if (nascimento && Number(nascimento.slice(0, 4)) > anoAtual - 5) {
    avisos.push(`${a}: nascimento ${l[4].trim()} parece errado (menos de 5 anos). Ficou em branco.`);
    notas.push(`Nascimento na planilha: ${l[4].trim()}`);
    nascimento = null;
  }
  const ent = entradaLivre(l[15]);
  if (ent.nota) notas.push(ent.nota);
  if (l[15]?.trim() && !ent.entrada) avisos.push(`${a}: não entendi a data de entrada "${l[15].trim()}". Ficou nas observações.`);

  const instr = instrumentosLivre(l[9]);
  if (!instr.lista.length) avisos.push(`${a}: sem instrumento reconhecido ("${limpo(l[9]) ?? ''}").`);
  const pessoalMarcado = String(l[8]).toUpperCase() === 'TRUE';
  // Da igreja: marcado "(igreja)", ou com marca/número e não marcado como pessoal.
  const daIgreja = instr.igreja || (!instr.pessoal && !pessoalMarcado && !!instr.descricao);

  // Sem telefone próprio e com responsável: o segundo telefone da planilha é o do responsável.
  let tel1 = limpo(l[5]), tel2 = limpo(l[6]), telResp = null;
  const resp = limpo(l[3])?.replace(/^\?+$/, '') || null;
  if (!tel1 && tel2 && resp) { telResp = tel2; tel2 = null; }

  pessoas.push({
    nome: a,
    nomeCurto: limpo(l[1]),
    camisa: limpo(l[2])?.replace(/^\?+$/, '') || null,
    responsavelNome: resp,
    nascimento,
    telefone1: tel1,
    telefone2: tel2,
    responsavelTelefone: telResp,
    email: limpo(l[7])?.toLowerCase() ?? null,
    situacao: bloco === 'INTEGRANTE' && String(l[10]).toUpperCase() === 'TRUE' ? 'ALUNO' : bloco,
    instrumentos: instr.lista,
    instrumentoDaIgreja: daIgreja,
    instrumentoDescricao: daIgreja ? instr.descricao : null,
    endereco: limpo(l[11]),
    complemento: limpo(l[12]),
    bairro: limpo(l[13]),
    rg: limpo(l[14]),
    entrada: ent.entrada,
    entradaSoAno: ent.soAno,
    observacoes: notas.join('\n') || null,
  });
}

// ---------- Prévia ----------
const porSituacao = {};
for (const p of pessoas) (porSituacao[p.situacao] ??= []).push(p);
console.log(`\n${pessoas.length} pessoas encontradas na planilha.\n`);
for (const [s, lista] of Object.entries(porSituacao)) {
  console.log(`${s} (${lista.length})`);
  for (const p of lista) console.log(`  - ${p.nomeCurto || p.nome}: ${p.instrumentos.join(', ') || 'sem instrumento'}${p.instrumentoDaIgreja ? ' (da igreja)' : ''}`);
}
if (avisos.length) {
  console.log(`\nConfira (${avisos.length}):`);
  for (const a of avisos) console.log(`  ! ${a}`);
}

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definida');
const sql = postgres(url, { max: 1, transform: postgres.camel, ssl: process.env.DATABASE_SSL === 'true' ? 'require' : undefined, onnotice: () => {} });
const existentes = new Set((await sql`select nome from componentes.componentes`).map((r) => semAcento(r.nome)));
const novos = pessoas.filter((p) => !existentes.has(semAcento(p.nome)));
console.log(`\n${novos.length} novas para cadastrar; ${pessoas.length - novos.length} já existem no banco e serão ignoradas.`);

if (!gravar) {
  console.log('\nNada foi gravado. Revise a prévia e rode de novo com --gravar.\n');
  await sql.end();
  process.exit(0);
}

await sql.begin(async (tx) => {
  for (const { instrumentos, ...p } of novos) {
    const [{ id }] = await tx`insert into componentes.componentes ${tx(p)} returning id`;
    if (instrumentos.length) {
      await tx`insert into componentes.componente_instrumentos ${tx(instrumentos.map((instrumento, i) => ({ componente_id: id, instrumento, principal: i === 0 })))}`;
    }
  }
});
console.log(`\n✓ ${novos.length} componentes cadastrados.\n`);
await sql.end();
