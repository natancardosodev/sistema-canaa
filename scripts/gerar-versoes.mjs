// Gera src/gerado/versoes.json a partir dos commits: cada commit é uma versão (1.0, 1.1, 1.2...).
// Roda sozinho antes do `next dev` e do `next build` (predev/prebuild).
//
// O arquivo gerado também vai para o repositório: se o servidor de deploy só tiver os
// últimos commits (clone raso) ou nem tiver o git, as versões antigas vêm do arquivo e
// as novas são somadas no fim.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const ARQUIVO = new URL('../src/gerado/versoes.json', import.meta.url);
// Só o número atual: é o que vai para o navegador.
const ARQUIVO_ATUAL = new URL('../src/gerado/versao-atual.json', import.meta.url);
const SEP_CAMPO = '\x1f';
const SEP_COMMIT = '\x1e';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

/** Tira assinaturas ("Co-Authored-By: ...", "Signed-off-by: ...") e linhas de ferramenta. */
function limparCorpo(corpo) {
  return corpo
    .split('\n')
    .filter((l) => !/^[A-Za-z-]+-by: /i.test(l.trim()) && !l.includes('Generated with'))
    .join('\n')
    .trim();
}

/** Corpo em itens: linhas "- " começam um item; as seguintes, indentadas, continuam o mesmo. */
function itens(corpo) {
  const lista = [];
  for (const linha of corpo.split('\n')) {
    const t = linha.trim();
    if (!t) continue;
    if (/^[-*] /.test(t)) lista.push(t.slice(2));
    else if (lista.length) lista[lista.length - 1] += ' ' + t;
    else lista.push(t);
  }
  return lista;
}

function lerGit() {
  try {
    const raso = git('rev-parse', '--is-shallow-repository').trim() === 'true';
    const saida = git('log', '--reverse', `--format=%H${SEP_CAMPO}%aI${SEP_CAMPO}%s${SEP_CAMPO}%b${SEP_COMMIT}`);
    const commits = saida
      .split(SEP_COMMIT)
      .map((b) => b.replace(/^\n/, ''))
      .filter(Boolean)
      .map((b) => {
        const [hash, data, titulo, corpo = ''] = b.split(SEP_CAMPO);
        return { hash: hash.slice(0, 7), data, titulo: titulo.trim(), itens: itens(limparCorpo(corpo)) };
      });
    return { commits, raso };
  } catch {
    return { commits: [], raso: true };
  }
}

const salvo = existsSync(ARQUIVO) ? JSON.parse(readFileSync(ARQUIVO, 'utf8')) : { versoes: [] };
const { commits, raso } = lerGit();

// Histórico completo no git: ele manda. Raso ou sem git: o arquivo manda e só soma o que falta.
let lista;
if (!raso && commits.length) {
  lista = commits;
} else {
  const conhecidos = new Set(salvo.versoes.map((v) => v.hash));
  lista = [...[...salvo.versoes].reverse(), ...commits.filter((c) => !conhecidos.has(c.hash))];
}

const versoes = lista
  .map((c, i) => ({ versao: `1.${i}`, hash: c.hash, data: c.data, titulo: c.titulo, itens: c.itens }))
  .reverse();

const novo = JSON.stringify({ atual: versoes[0]?.versao ?? '1.0', versoes }, null, 2) + '\n';
function gravar(arquivo, conteudo) {
  if (!existsSync(arquivo) || readFileSync(arquivo, 'utf8') !== conteudo) writeFileSync(arquivo, conteudo);
}
gravar(ARQUIVO, novo);
gravar(ARQUIVO_ATUAL, JSON.stringify({ atual: versoes[0]?.versao ?? '1.0' }) + '\n');
console.log(`Versões: ${versoes.length} (atual ${versoes[0]?.versao ?? '—'})${raso ? ', histórico do git incompleto: completado pelo arquivo' : ''}`);
