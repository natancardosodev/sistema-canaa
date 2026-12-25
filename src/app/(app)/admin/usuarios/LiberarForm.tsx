'use client';

import { useActionState } from 'react';
import { liberarAcesso } from '@/core/acoes/usuarios';
import { ESTADO_INICIAL } from '@/lib/estado';

export function LiberarForm({ modulos }: { modulos: { id: string; nome: string; padrao: 'MEMBRO' | 'NENHUM' }[] }) {
  const [estado, acao, enviando] = useActionState(liberarAcesso, ESTADO_INICIAL);
  const erro = estado.erros?.email ?? estado.erros?.acesso;
  return (
    <form key={estado.versao ?? 0} action={acao} noValidate className="card flex flex-col gap-3 p-4 lg:px-6 lg:py-5">
      <h2 className="font-display text-lg font-semibold">Liberar acesso</h2>
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-start">
        <div className="flex flex-col gap-1.5 lg:flex-[3_1_280px]">
          <label htmlFor="email" className="label">E-mail Google</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="nome@gmail.com"
            aria-invalid={!!estado.erros?.email}
            aria-describedby="liberar-msg"
            className="input"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:contents">
          {modulos.map((m) => (
            <div key={m.id} className="flex flex-col gap-1.5 lg:flex-[1_1_150px]">
              <label htmlFor={`papel_${m.id}`} className="label">{m.nome}</label>
              <select id={`papel_${m.id}`} name={`papel_${m.id}`} defaultValue={m.padrao} className="input">
                <option value="MEMBRO">Membro</option>
                <option value="ADMIN">Admin</option>
                <option value="NENHUM">Sem acesso</option>
              </select>
            </div>
          ))}
        </div>
        <button type="submit" disabled={enviando} className="btn-primary lg:mt-[26px]">
          {enviando ? 'Liberando…' : 'Liberar acesso'}
        </button>
      </div>
      <p id="liberar-msg" aria-live="polite" className={`text-[13px] ${erro ? 'text-warn' : estado.ok ? 'text-brand-ink' : 'text-muted'}`}>
        {erro ?? (estado.ok ? `✓ ${estado.msg}` : 'Membro usa a funcionalidade. Admin também gerencia os dados e as pessoas dela.')}
      </p>
    </form>
  );
}
