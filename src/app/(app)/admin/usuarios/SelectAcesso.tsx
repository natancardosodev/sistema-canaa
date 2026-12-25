'use client';

import { definirAcesso } from '@/core/acoes/usuarios';

/** Muda o acesso assim que a opção é escolhida. */
export function SelectAcesso({ id, modulo, valor, rotulo }: { id: number; modulo: string; valor: 'ADMIN' | 'MEMBRO' | 'NENHUM'; rotulo: string }) {
  const cor =
    valor === 'ADMIN' ? 'border-brand/40 bg-brand-soft font-semibold text-brand-ink' : valor === 'NENHUM' ? 'text-muted' : '';
  return (
    <form action={definirAcesso}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="modulo" value={modulo} />
      <select
        key={valor}
        name="papel"
        aria-label={rotulo}
        defaultValue={valor}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={`h-11 w-full cursor-pointer rounded-lg border border-field bg-surface px-2.5 text-sm lg:h-9 ${cor}`}
      >
        <option value="NENHUM">Sem acesso</option>
        <option value="MEMBRO">Membro</option>
        <option value="ADMIN">Admin</option>
      </select>
    </form>
  );
}
