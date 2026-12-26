import { excluirMovimentacao } from '@/modulos/patrimonio/acoes/patrimonio';
import { rotuloAcao } from '@/modulos/patrimonio/constantes';
import { br } from '@/lib/datas';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';

type Mov = { id: number; acao: string; data: string; componente: string | null; registradoNome: string | null; observacoes: string | null };

/** Linha do tempo das movimentações de um item. */
export function Historico({ movs, admin, voltar }: { movs: Mov[]; admin: boolean; voltar: string }) {
  if (!movs.length) return <p className="text-sm text-muted">Nenhuma movimentação registrada ainda.</p>;
  return (
    <ol className="relative flex flex-col gap-4 border-l-2 border-line pl-5">
      {movs.map((m) => (
        <li key={m.id} className="relative">
          <span aria-hidden="true" className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-surface bg-brand" />
          <p className="text-sm text-muted tabular-nums">{br(m.data)}</p>
          <p className="font-semibold">{rotuloAcao(m.acao)}</p>
          {m.componente && <p className="text-[15px] text-ink-2">{m.componente}</p>}
          {m.observacoes && <p className="text-sm text-ink-2">{m.observacoes}</p>}
          <div className="text-sm text-muted">
            registrado por {m.registradoNome ?? 'usuário removido'}
            {admin && (
              <form action={excluirMovimentacao} className="ml-2 inline">
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="voltar" value={voltar} />
                <BotaoConfirmar mensagem="Excluir esta movimentação do histórico? A situação e o responsável do item não voltam atrás." className="cursor-pointer font-semibold text-warn hover:underline">
                  Excluir
                </BotaoConfirmar>
              </form>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
