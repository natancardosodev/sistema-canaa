'use client';

import { useActionState, useState } from 'react';
import { liberarAcesso } from '@/core/acoes/usuarios';
import { ESTADO_INICIAL } from '@/lib/estado';
import { NivelSegmentado, type NivelEscolha } from './NivelSegmentado';

export type ModuloOpcao = { id: string; nome: string; emBreve: boolean };

function Campos({ modulos, acao, estado, enviando }: { modulos: ModuloOpcao[]; acao: (f: FormData) => void; estado: typeof ESTADO_INICIAL; enviando: boolean }) {
  const [niveis, setNiveis] = useState<Record<string, NivelEscolha>>(() => Object.fromEntries(modulos.map((m, i) => [m.id, i === 0 ? 'EDITOR' : 'NENHUM'])));
  const [adminGeral, setAdminGeral] = useState(false);
  const [email, setEmail] = useState('');
  const todas = (v: NivelEscolha) => setNiveis(Object.fromEntries(modulos.map((m) => [m.id, v])));
  const erro = estado.erros?.email ?? estado.erros?.acesso;

  return (
    <form action={acao} noValidate className="card flex flex-col gap-4 p-4 lg:px-6 lg:py-5">
      <h2 className="font-display text-lg font-semibold">Adicionar pessoa</h2>
      <div className="flex flex-col gap-1.5 lg:max-w-md">
        <label htmlFor="email" className="label">E-mail Google</label>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="off" placeholder="nome@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!estado.erros?.email} aria-describedby="liberar-msg" className="input" />
      </div>

      <fieldset className="flex flex-col gap-2.5" disabled={adminGeral}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <legend className="label">Acesso em cada funcionalidade</legend>
          {!adminGeral && (
            <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
              Todas como:
              <button type="button" onClick={() => todas('LEITOR')} className="link min-h-9 cursor-pointer">Leitor</button>
              <button type="button" onClick={() => todas('EDITOR')} className="link min-h-9 cursor-pointer">Editor</button>
              <button type="button" onClick={() => todas('NENHUM')} className="link min-h-9 cursor-pointer">Sem acesso</button>
            </div>
          )}
        </div>
        {adminGeral ? (
          <p className="rounded-lg bg-subtle px-3.5 py-3 text-sm text-ink-2">Admin geral acessa todas as funcionalidades, inclusive as próximas.</p>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {modulos.map((m) => (
              <li key={m.id} className="flex flex-col gap-1.5 rounded-xl border border-line p-3">
                <span className="text-[15px] font-semibold">
                  {m.nome}
                  {m.emBreve && <span className="ml-2 text-xs font-normal text-muted">em breve</span>}
                </span>
                <NivelSegmentado name={`papel_${m.id}`} valor={niveis[m.id]} onChange={(v) => setNiveis((n) => ({ ...n, [m.id]: v }))} rotulo={`Acesso a ${m.nome}`} />
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
        <input type="checkbox" name="adminGeral" checked={adminGeral} onChange={(e) => setAdminGeral(e.target.checked)} className="mt-1 size-5 accent-(--prim)" />
        <span>
          <span className="font-semibold">Admin geral</span>
          <span className="block text-sm text-muted">Pode tudo, inclusive excluir registros e gerenciar estes acessos.</span>
        </span>
      </label>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <button type="submit" disabled={enviando} className="btn-primary shrink-0 whitespace-nowrap">{enviando ? 'Liberando…' : 'Liberar acesso'}</button>
        <p id="liberar-msg" aria-live="polite" className={`text-sm ${erro ? 'text-warn' : estado.ok ? 'text-brand-ink' : 'text-muted'}`}>
          {erro ?? (estado.ok ? `✓ ${estado.msg}` : 'A pessoa entra com essa conta Google. Se o e-mail já existe, os acessos são atualizados.')}
        </p>
      </div>
    </form>
  );
}

export function LiberarForm({ modulos }: { modulos: ModuloOpcao[] }) {
  const [estado, acao, enviando] = useActionState(liberarAcesso, ESTADO_INICIAL);
  // Depois de salvar, a chave nova limpa o formulário.
  return <Campos key={estado.versao ?? 0} modulos={modulos} acao={acao} estado={estado} enviando={enviando} />;
}
