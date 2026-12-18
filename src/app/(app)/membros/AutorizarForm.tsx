'use client';

import { useActionState } from 'react';
import { autorizarEmail } from '@/lib/acoes/membros';
import { ESTADO_INICIAL } from '@/lib/acoes/estado';

export function AutorizarForm() {
  const [estado, acao, enviando] = useActionState(autorizarEmail, ESTADO_INICIAL);
  return (
    <form key={estado.versao ?? 0} action={acao} noValidate className="card flex flex-col gap-3 p-4 lg:flex-row lg:flex-wrap lg:items-start lg:px-6 lg:py-5">
      <h2 className="font-display text-lg font-bold lg:hidden">Autorizar e-mail</h2>
      <div className="flex flex-col gap-1.5 lg:flex-[3_1_300px]">
        <label htmlFor="email" className="label">E-mail Google</label>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="off" placeholder="nome@gmail.com" aria-invalid={!!estado.erros?.email} aria-describedby="email-msg" className="input" />
        <p id="email-msg" aria-live="polite" className={`text-[13px] ${estado.erros ? 'text-warn' : 'text-brand-ink'}`}>
          {estado.erros?.email ?? (estado.ok ? `✓ ${estado.msg}` : '')}
        </p>
      </div>
      <div className="flex flex-col gap-1.5 lg:flex-[1_1_160px]">
        <label htmlFor="papel" className="label">Permissão</label>
        <select id="papel" name="papel" defaultValue="MEMBRO" className="input">
          <option value="MEMBRO">Membro</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      <button type="submit" disabled={enviando} className="btn-primary lg:mt-[26px]">{enviando ? 'Autorizando…' : 'Autorizar e-mail'}</button>
    </form>
  );
}
