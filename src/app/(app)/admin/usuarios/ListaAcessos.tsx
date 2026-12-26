'use client';

import { useMemo, useOptimistic, useState, useTransition } from 'react';
import { definirAcesso, definirAcessoEmTodas, definirAdminGeral, removerUsuario } from '@/core/acoes/usuarios';
import { Avatar } from '@/components/shell/SidebarNav';
import { NivelSegmentado, type NivelEscolha } from './NivelSegmentado';
import type { ModuloOpcao } from './LiberarForm';

export type PessoaAcesso = {
  id: number;
  email: string;
  nome: string | null;
  foto: string | null;
  adminGeral: boolean;
  ultimoAcesso: string;
  acessos: Record<string, 'EDITOR' | 'LEITOR'>;
};

const ROTULO: Record<NivelEscolha, string> = { NENHUM: 'Sem acesso', LEITOR: 'Leitor', EDITOR: 'Editor' };

function Pessoa({ p, modulos, souEu, avisar }: { p: PessoaAcesso; modulos: ModuloOpcao[]; souEu: boolean; avisar: (m: string, erro?: boolean) => void }) {
  const [, iniciar] = useTransition();
  const [acessos, mudarOtimista] = useOptimistic(p.acessos, (atual, mudanca: Record<string, NivelEscolha>) => {
    const novo = { ...atual };
    for (const [m, v] of Object.entries(mudanca)) {
      if (v === 'NENHUM') delete novo[m];
      else novo[m] = v;
    }
    return novo;
  });
  const nome = p.nome || p.email;

  function mudar(modulo: string, v: NivelEscolha) {
    iniciar(async () => {
      mudarOtimista({ [modulo]: v });
      const r = await definirAcesso(p.id, modulo, v);
      if ('erro' in r) avisar(r.erro, true);
      else avisar(`${nome}: ${modulos.find((m) => m.id === modulo)?.nome} como ${ROTULO[v]}.`);
    });
  }
  function todas(v: NivelEscolha) {
    iniciar(async () => {
      mudarOtimista(Object.fromEntries(modulos.map((m) => [m.id, v])));
      const r = await definirAcessoEmTodas(p.id, v);
      if ('erro' in r) avisar(r.erro, true);
      else avisar(`${nome}: ${ROTULO[v]} em todas as funcionalidades.`);
    });
  }
  function admin(valor: boolean) {
    if (valor && !confirm(`Tornar ${nome} admin geral? Essa pessoa vai poder excluir registros e gerenciar todos os acessos.`)) return;
    iniciar(async () => {
      const r = await definirAdminGeral(p.id, valor);
      if ('erro' in r) avisar(r.erro, true);
      else avisar(valor ? `${nome} agora é admin geral.` : `${nome} deixou de ser admin geral. Os acessos anteriores voltaram a valer.`);
    });
  }

  return (
    <li className="card flex flex-col gap-3 p-3.5 lg:grid lg:grid-cols-(--cols) lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:border-line-soft lg:px-4 lg:py-3 lg:last:border-0">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar nome={p.nome} email={p.email} foto={p.foto} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-semibold ${p.nome ? '' : 'text-muted'}`}>{p.nome || 'Aguardando primeiro acesso'}</span>
            {p.adminGeral && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-ground">Admin geral</span>}
            {souEu && <span className="text-sm text-muted">você</span>}
          </div>
          <div className="truncate text-[13px] text-muted lg:text-sm">{p.email}</div>
          <div className="text-xs text-muted">Último acesso: {p.ultimoAcesso}</div>
        </div>
      </div>

      {p.adminGeral ? (
        <p className="text-sm text-muted lg:col-span-(--span)">Acessa todas as funcionalidades e pode excluir registros e gerenciar acessos.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:contents">
          {modulos.map((m) => (
            <div key={m.id} className="flex flex-col gap-1 lg:block">
              <span className="text-xs font-semibold text-muted lg:hidden">{m.nome}</span>
              <NivelSegmentado valor={acessos[m.id] ?? 'NENHUM'} onChange={(v) => mudar(m.id, v)} rotulo={`Acesso de ${nome} a ${m.nome}`} desabilitado={souEu} />
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        {!souEu && (
          <details className="relative">
            <summary aria-label={`Mais opções para ${nome}`} className="flex h-10 cursor-pointer list-none items-center rounded-lg border border-field bg-surface px-3.5 text-sm hover:bg-subtle [&::-webkit-details-marker]:hidden">
              Mais opções
            </summary>
            <div className="absolute right-0 z-20 mt-1.5 flex w-64 flex-col rounded-xl border border-line bg-surface p-1.5 text-[15px] shadow-pop">
              {!p.adminGeral && (
                <>
                  <span className="px-3 pt-1.5 pb-1 text-xs font-semibold text-muted">Mesmo nível em todas</span>
                  {(['LEITOR', 'EDITOR', 'NENHUM'] as const).map((v) => (
                    <button key={v} type="button" onClick={() => todas(v)} className="min-h-10 cursor-pointer rounded-lg px-3 text-left hover:bg-subtle">
                      {ROTULO[v]}
                    </button>
                  ))}
                  <hr className="my-1.5 border-line" />
                </>
              )}
              <button type="button" onClick={() => admin(!p.adminGeral)} className="min-h-10 cursor-pointer rounded-lg px-3 text-left hover:bg-subtle">
                {p.adminGeral ? 'Deixar de ser admin geral' : 'Tornar admin geral'}
              </button>
              <form
                action={removerUsuario}
                onSubmit={(e) => {
                  if (!confirm(`Remover ${p.email}? A pessoa não vai mais conseguir entrar.`)) e.preventDefault();
                }}
              >
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="min-h-10 w-full cursor-pointer rounded-lg px-3 text-left text-warn hover:bg-warn-soft">
                  Remover do sistema
                </button>
              </form>
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

export function ListaAcessos({ pessoas, modulos, euId }: { pessoas: PessoaAcesso[]; modulos: ModuloOpcao[]; euId: number }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [aviso, setAviso] = useState<{ msg: string; erro?: boolean } | null>(null);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return pessoas.filter((p) => {
      if (q && !`${p.nome ?? ''} ${p.email}`.toLowerCase().includes(q)) return false;
      if (filtro === 'admin') return p.adminGeral;
      if (filtro === 'nunca') return p.ultimoAcesso === 'Nunca entrou';
      if (filtro.startsWith('sem:')) return !p.adminGeral && !p.acessos[filtro.slice(4)];
      if (filtro.startsWith('com:')) return p.adminGeral || !!p.acessos[filtro.slice(4)];
      return true;
    });
  }, [pessoas, busca, filtro]);

  const cols = `minmax(240px,1fr) repeat(${modulos.length}, 260px) 130px`;

  return (
    <section aria-labelledby="pessoas" className="flex flex-col gap-2 lg:card lg:gap-0 lg:overflow-hidden">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:border-b lg:border-line lg:p-4">
        <h2 id="pessoas" className="font-display text-lg font-semibold lg:mr-auto lg:self-center">
          Pessoas <span className="font-sans text-base font-normal text-muted">({pessoas.length})</span>
        </h2>
        <label className="flex flex-col gap-1.5 lg:w-72">
          <span className="sr-only">Buscar pessoa</span>
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou e-mail…" className="input" />
        </label>
        <label className="flex flex-col gap-1.5 lg:w-64">
          <span className="sr-only">Mostrar</span>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)} className="input">
            <option value="todos">Todas as pessoas</option>
            <option value="admin">Admins gerais</option>
            <option value="nunca">Nunca entraram</option>
            <optgroup label="Com acesso a">
              {modulos.map((m) => <option key={m.id} value={`com:${m.id}`}>{m.nome}</option>)}
            </optgroup>
            <optgroup label="Sem acesso a">
              {modulos.map((m) => <option key={m.id} value={`sem:${m.id}`}>{m.nome}</option>)}
            </optgroup>
          </select>
        </label>
      </div>

      <div className="lg:overflow-x-auto">
        <ul style={{ ['--cols' as string]: cols, ['--span' as string]: `span ${modulos.length}` }} className="flex flex-col gap-2 lg:min-w-max lg:gap-0">
          <li aria-hidden="true" className="hidden gap-4 border-b border-line bg-subtle px-4 py-2.5 text-sm font-semibold text-ink-2 lg:grid lg:grid-cols-(--cols)">
            <span>Pessoa</span>
            {modulos.map((m) => (
              <span key={m.id}>
                {m.nome}
                {m.emBreve && <span className="ml-2 text-xs font-normal text-muted">em breve</span>}
              </span>
            ))}
            <span />
          </li>
          {lista.map((p) => (
            <Pessoa key={p.id} p={p} modulos={modulos} souEu={p.id === euId} avisar={(msg, erro) => setAviso({ msg, erro })} />
          ))}
          {!lista.length && <li className="px-4 py-8 text-center text-muted">Ninguém encontrado com esse filtro.</li>}
        </ul>
      </div>

      <p role="status" aria-live="polite" className={`px-1 py-2 text-sm lg:border-t lg:border-line lg:px-4 lg:py-3.5 ${aviso?.erro ? 'text-warn' : aviso ? 'text-brand-ink' : 'text-muted'}`}>
        {aviso ? `${aviso.erro ? '' : '✓ '}${aviso.msg}` : 'Cada mudança é salva na hora e vale no próximo clique da pessoa.'}
      </p>
    </section>
  );
}
