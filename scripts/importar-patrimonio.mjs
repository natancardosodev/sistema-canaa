// Importa a planilha "Patrimônio Canaã" para o Patrimônio.
//
// Uso:
//   1. Na planilha, baixe as abas Instrumentos e Estantes/Pastas como CSV (Arquivo → Fazer download → CSV).
//   2. node scripts/importar-patrimonio.mjs Instrumentos.csv Pastas.csv            (só mostra a prévia)
//   3. node scripts/importar-patrimonio.mjs Instrumentos.csv Pastas.csv --gravar   (grava no banco do .env)
//
// Regras (docs/planejamento.md, "Código patrimonial"):
//   - instrumentos 0001…0030 viram I0001…I0030; itens sem código ganham o próximo número livre da categoria;
//   - estantes 0032, 0034… viram E032, E034…;
//   - cada pasta tem um código só: códigos repetidos (00007P) ganham números novos;
//   - "Com defeitos" vira condição "Precisa de conserto", e as observações que descrevem defeitos vão para Defeitos.
// Rodar de novo não duplica: códigos que já existem no banco são ignorados.
// Os CSVs têm nomes de pessoas: ficam na sua máquina, fora do repositório.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import postgres from 'postgres';

const args = process.argv.slice(2);
const gravar = args.includes('--gravar');
const [arqItens, arqPastas] = args.filter((a) => !a.startsWith('--'));
if (!arqItens) {
  console.error('Informe o CSV da aba Instrumentos (e, se quiser, o da aba Estantes/Pastas).');
  console.error('Ex.: node scripts/importar-patrimonio.mjs ~/Downloads/Instrumentos.csv ~/Downloads/Pastas.csv');
  process.exit(1);
}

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
const ler = (arq) => lerCsv(readFileSync(arq, 'utf8').replace(/^﻿/, '')).slice(1);

const semAcento = (s) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const limpo = (s) => (s ?? '').replace(/\s+/g, ' ').trim() || null;

const CORRECOES = [[/tranversal/i, 'Transversal'], [/fluglehorn/i, 'Flugelhorn']];
const corrigir = (t) => CORRECOES.reduce((s, [de, para]) => s.replace(de, para), t);
const EQUIPAMENTOS = ['impressora', 'cabo', 'cubo', 'microfone', 'ventilador', 'quadro', 'pedal', 'case', 'baqueta'];
const DEFEITO = /defeito|quebrad|vazamento|pres[ao]s?\b|faltando|solda|empenad|revis|precisa|desafinad|desmontad|colad|sem bocal|sem parafuso/i;
const SITUACAO = { 'em uso': 'EM_USO', disponivel: 'DISPONIVEL', 'em conserto': 'EM_CONSERTO', vendido: 'BAIXADO', 'aguardando devolucao': 'AGUARDANDO_DEVOLUCAO' };

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definida');
const sql = postgres(url, { max: 1, transform: postgres.camel, ssl: process.env.DATABASE_SSL === 'true' ? 'require' : undefined, onnotice: () => {} });

const pessoas = await sql`select id, nome, nome_curto, situacao from componentes.componentes`;
const tokens = (s) => semAcento(s).replace(/[^a-z ]/g, ' ').split(' ').filter((t) => t.length > 2 && !['das', 'dos', 'de', 'da', 'do'].includes(t));
// Tolera grafias diferentes: Rafael/Raphael, Camila/Camilla.
const semH = (s) => s.replace(/h/g, '').replace(/(.)\1+/g, '$1');
/** Acha o componente pelo nome completo, pelo nome curto ou pelas palavras do nome (só se for um só). */
function acharPessoa(nome) {
  const n = semAcento(nome);
  if (!n) return null;
  const exato = pessoas.filter((p) => semAcento(p.nome) === n || semAcento(p.nomeCurto) === n);
  if (exato.length === 1) return exato[0];
  const t = tokens(nome).map(semH);
  if (!t.length) return null;
  const parecidos = pessoas.filter((p) => {
    const tp = tokens(`${p.nome} ${p.nomeCurto ?? ''}`).map(semH);
    return t.every((x) => tp.includes(x));
  });
  const ativos = parecidos.filter((p) => p.situacao !== 'AFASTADO');
  if (parecidos.length === 1) return parecidos[0];
  if (ativos.length === 1) return ativos[0];
  return null;
}

const existentes = await sql`select codigo, categoria, titulo, marca, modelo, referencia, sigla from patrimonio.itens`;
const usados = new Set(existentes.map((e) => e.codigo));
const assinatura = (i) => semAcento([i.categoria, i.titulo, i.marca, i.modelo, i.referencia, i.categoria === 'PASTA' ? i.sigla : ''].join('|'));
const assinaturas = new Set(existentes.map(assinatura));
const LETRA = { INSTRUMENTO: ['I', 4], ESTANTE: ['E', 3], PASTA: ['P', 3], FERRAMENTA: ['F', 3], EQUIPAMENTO: ['Q', 3] };
const fmt = (cat, n) => LETRA[cat][0] + String(n).padStart(LETRA[cat][1], '0');
const proximo = {};
function reservar(cat, numero) {
  const c = numero != null ? fmt(cat, numero) : null;
  if (c && !usados.has(c)) { usados.add(c); return c; }
  return null;
}
function proximoLivre(cat) {
  if (!proximo[cat]) proximo[cat] = 1;
  // Começa depois do maior número já usado na categoria (inclusive os desta importação).
  const maior = Math.max(0, ...[...usados].filter((c) => c.startsWith(LETRA[cat][0]) && /^\D\d+$/.test(c)).map((c) => Number(c.slice(1))));
  const n = Math.max(proximo[cat], maior + 1);
  proximo[cat] = n + 1;
  const c = fmt(cat, n);
  usados.add(c);
  return c;
}

const avisos = [];
const novos = [];
const pularam = [];
const semResponsavel = new Set();

// ---------- Aba Instrumentos ----------
const linhasItens = ler(arqItens).filter((l) => l.some((c) => c.trim()));
const pendentesSemCodigo = [];
for (const l of linhasItens) {
  const [cod, status, tituloBruto, marca, modelo, referencia, responsavel, obs] = l.map((c) => (c ?? '').trim());
  // As colunas sem título depois de Observações às vezes trazem nomes (quem já usou o item?). Ficam nas observações.
  const extras = l.slice(8).map((c) => limpo(c)).filter((c) => c && semAcento(c) !== semAcento(responsavel));
  if (!tituloBruto) continue;
  const titulo = corrigir(limpo(tituloBruto));
  const categoria = EQUIPAMENTOS.some((e) => semAcento(titulo).startsWith(e)) ? 'EQUIPAMENTO' : 'INSTRUMENTO';
  const item = { categoria, titulo, marca: limpo(marca), modelo: limpo(modelo), referencia: limpo(referencia), observacoes: null, defeitos: null, condicao: 'BOM', responsavelId: null, usuarios: [] };
  if (titulo !== limpo(tituloBruto)) avisos.push(`Nome corrigido: "${limpo(tituloBruto)}" → "${titulo}"`);
  if (assinaturas.has(assinatura(item))) { pularam.push(`${titulo} ${item.marca ?? ''} (já existe)`); continue; }

  if (responsavel && !/banda/i.test(responsavel)) {
    const p = acharPessoa(responsavel);
    if (p) item.responsavelId = p.id;
    else { semResponsavel.add(responsavel); item.observacoes = `Responsável na planilha: ${responsavel}`; }
  }
  const s = semAcento(status);
  if (obs) {
    if (DEFEITO.test(obs) || s === 'com defeitos') item.defeitos = limpo(obs);
    else item.observacoes = [item.observacoes, limpo(obs)].filter(Boolean).join(' · ');
  }
  if (extras.length) item.observacoes = [item.observacoes, `Também consta na planilha: ${extras.join(', ')}`].filter(Boolean).join(' · ');
  if (s === 'com defeitos' || item.defeitos) {
    item.condicao = 'PRECISA_CONSERTO';
    item.defeitos ??= 'Marcado como "Com defeitos" na planilha, sem descrição.';
  }
  item.situacao = SITUACAO[s] ?? (item.responsavelId ? 'EM_USO' : 'DISPONIVEL');
  if (item.situacao === 'DISPONIVEL' && item.responsavelId) {
    avisos.push(`${titulo} ${item.marca ?? ''}: "Disponível" na planilha, mas com responsável. Ficou Em uso.`);
    item.situacao = 'EM_USO';
  }

  if (/^\d+$/.test(cod)) {
    item.codigo = reservar(categoria, Number(cod));
    if (!item.codigo) { pularam.push(`${fmt(categoria, Number(cod))} ${titulo} (código já existe)`); continue; }
  } else {
    if (cod) avisos.push(`Código "${cod}" de ${titulo} ${item.marca ?? ''} não é um número: ganhou um código novo.`);
    pendentesSemCodigo.push(item);
  }
  novos.push(item);
}
// Os sem código ganham números depois de todos os códigos da planilha estarem reservados.
for (const item of pendentesSemCodigo) item.codigo = proximoLivre(item.categoria);

// ---------- Aba Estantes/Pastas ----------
if (arqPastas) {
  const linhas = ler(arqPastas).filter((l) => l.some((c) => c.trim()));
  const estantes = new Map();
  for (const l of linhas) {
    const est = (l[1] ?? '').trim();
    if (!/^\d+$/.test(est) || estantes.has(est)) continue;
    const codigo = reservar('ESTANTE', Number(est));
    if (!codigo) { pularam.push(`${fmt('ESTANTE', Number(est))} (estante já existe)`); estantes.set(est, fmt('ESTANTE', Number(est))); continue; }
    const item = { categoria: 'ESTANTE', codigo, titulo: 'Estante de partitura', marca: null, modelo: null, referencia: null, situacao: 'EM_USO', condicao: 'BOM', defeitos: null, observacoes: null, responsavelId: null, usuarios: [] };
    novos.push(item);
    estantes.set(est, codigo);
  }
  const vistos = new Set();
  const repetidas = [];
  for (const l of linhas) {
    const [pasta, est, sigla, instrumento, comps, pend] = l.map((c) => (c ?? '').trim());
    if (!instrumento && !sigla) continue;
    const usuarios = [];
    for (const nome of (comps ?? '').split(/[,;]| e /).map((x) => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean)) {
      const p = acharPessoa(nome);
      if (p) usuarios.push(p.id);
      else semResponsavel.add(`${nome} (pasta ${sigla})`);
    }
    const num = Number((pasta.match(/\d+/) ?? [])[0]);
    if (assinaturas.has(assinatura({ categoria: 'PASTA', titulo: limpo(instrumento) ?? sigla, sigla: limpo(sigla) }))) {
      pularam.push(`Pasta ${sigla} ${instrumento} (já existe)`);
      continue;
    }
    const item = {
      categoria: 'PASTA',
      titulo: limpo(instrumento) ?? sigla,
      sigla: limpo(sigla),
      estanteCodigo: estantes.get(est) ?? null,
      marca: null, modelo: null, referencia: null,
      situacao: usuarios.length ? 'EM_USO' : 'DISPONIVEL',
      condicao: 'BOM',
      defeitos: null,
      observacoes: limpo([pend, /temp/i.test(comps ?? '') ? `Na planilha: ${comps}` : null].filter(Boolean).join(' · ')),
      responsavelId: null,
      usuarios,
    };
    if (num && !vistos.has(num)) {
      vistos.add(num);
      item.codigo = reservar('PASTA', num);
      if (!item.codigo) { pularam.push(`${fmt('PASTA', num)} ${item.titulo} (código já existe)`); continue; }
    } else {
      repetidas.push(item);
    }
    novos.push(item);
  }
  for (const item of repetidas) {
    item.codigo = proximoLivre('PASTA');
    avisos.push(`Pasta ${item.sigla} (${item.titulo}) tinha código repetido na planilha: ganhou ${item.codigo}.`);
  }
}

// ---------- Prévia ----------
const nomeDe = (id) => pessoas.find((p) => p.id === id)?.nomeCurto ?? pessoas.find((p) => p.id === id)?.nome;
console.log(`\n${novos.length} itens para importar:\n`);
for (const i of [...novos].sort((a, b) => a.codigo.localeCompare(b.codigo))) {
  const com = i.categoria === 'PASTA' ? i.usuarios.map(nomeDe).join(', ') || '—' : (i.responsavelId ? nomeDe(i.responsavelId) : 'Banda');
  console.log(`  ${i.codigo.padEnd(6)} ${[i.titulo, i.marca, i.modelo].filter(Boolean).join(' ').padEnd(40)} ${i.situacao.padEnd(20)} ${i.condicao === 'BOM' ? '' : 'CONSERTO '}${com}`);
}
if (pularam.length) console.log(`\nIgnorados (${pularam.length}):\n  ${pularam.join('\n  ')}`);
if (avisos.length) console.log(`\nAvisos:\n  ${avisos.join('\n  ')}`);
if (semResponsavel.size) console.log(`\nNão encontrados no cadastro de componentes (confira depois):\n  ${[...semResponsavel].join('\n  ')}`);

if (!gravar) {
  console.log('\nNada foi gravado. Confira a prévia e rode de novo com --gravar.');
  await sql.end();
  process.exit(0);
}

await sql.begin(async (tx) => {
  const ids = new Map();
  for (const i of [...novos].sort((a, b) => (a.categoria === 'ESTANTE' ? -1 : 0) - (b.categoria === 'ESTANTE' ? -1 : 0))) {
    const estanteId = i.estanteCodigo ? (ids.get(i.estanteCodigo) ?? (await tx`select id from patrimonio.itens where codigo = ${i.estanteCodigo}`)[0]?.id ?? null) : null;
    const [r] = await tx`
      insert into patrimonio.itens (codigo, categoria, titulo, marca, modelo, referencia, situacao, condicao, defeitos, responsavel_id, sigla, estante_id, observacoes)
      values (${i.codigo}, ${i.categoria}, ${i.titulo}, ${i.marca}, ${i.modelo}, ${i.referencia}, ${i.situacao}, ${i.condicao}, ${i.defeitos}, ${i.responsavelId}, ${i.sigla ?? null}, ${estanteId}, ${i.observacoes})
      returning id`;
    ids.set(i.codigo, r.id);
    for (const c of new Set(i.usuarios)) await tx`insert into patrimonio.pasta_componentes (item_id, componente_id) values (${r.id}, ${c})`;
  }
  await tx`insert into core.auditoria (usuario_email, usuario_nome, modulo, acao, entidade, descricao, link)
    values ('importação', 'Importação da planilha', 'patrimonio', 'CRIOU', 'Item', ${`Importou ${novos.length} itens da planilha Patrimônio Canaã`}, '/patrimonio/itens')`;
});
console.log(`\n✓ ${novos.length} itens gravados.`);
await sql.end();
