'use client';

import { startTransition, useActionState } from 'react';
import { IconX } from '@/components/icons';
import { criarCard } from '@/modulos/tarefas/acoes';
import { ESTADO_INICIAL } from '@/lib/estado';
import { CamposCard } from './CamposCard';
import { Painel } from './Painel';
import type { Contexto } from './QuadroCliente';

export function NovoCard({ quadro, opcoes, onFechar }: Contexto & { onFechar: () => void }) {
  const [estado, acao, enviando] = useActionState(criarCard.bind(null, quadro.slug), ESTADO_INICIAL);
  return (
    <Painel titulo="Nova tarefa" onFechar={onFechar} protegido>
      <form
        noValidate
        className="flex h-full flex-col"
        onSubmit={(ev) => {
          ev.preventDefault();
          const dados = new FormData(ev.currentTarget);
          startTransition(() => acao(dados));
        }}
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-3 lg:px-7">
          <h2 className="flex-1 font-display text-[22px] font-semibold">Nova tarefa · {quadro.nome}</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] hover:bg-subtle">
            <IconX size={24} strokeWidth={2.5} />
          </button>
        </header>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 lg:px-7">
          <CamposCard prefixo="novo" inicial={{ titulo: '', descricao: '', prioridade: 'MEDIA', responsaveis: [] }} opcoes={opcoes} erros={estado.erros} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="novo-itens" className="label">Checklist (opcional)</label>
            <textarea id="novo-itens" name="itens" rows={3} className="input h-auto py-3 leading-relaxed" aria-describedby="novo-itens-dica" />
            <p id="novo-itens-dica" className="text-sm text-muted">Um item por linha.</p>
          </div>
        </div>
        <footer className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-7">
          {estado.erro && <p role="alert" className="w-full text-sm text-warn">{estado.erro}</p>}
          <button type="submit" disabled={enviando} className="btn-primary">{enviando ? 'Criando…' : 'Criar tarefa'}</button>
          <button type="button" onClick={onFechar} className="btn-secondary">Cancelar</button>
        </footer>
      </form>
    </Painel>
  );
}
