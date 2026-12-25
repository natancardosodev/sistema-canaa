'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { IconAlert } from '@/components/icons';
import { salvarMusica } from '@/modulos/repertorio/acoes/musicas';
import { ESTADO_INICIAL } from '@/lib/estado';
import { nomeParecido } from '@/lib/similar';

type Props = {
  musica?: { id: number; numero: number; nome: string } | null;
  proximoNumero: number;
  nomes: { id: number; nome: string }[];
};

export function MusicaForm(props: Props) {
  const [estado, acao, enviando] = useActionState(salvarMusica, ESTADO_INICIAL);
  // `key` recria os campos depois de salvar uma música nova.
  return <Campos key={`${props.musica?.id ?? 'nova'}-${estado.versao ?? 0}`} {...props} estado={estado} acao={acao} enviando={enviando} />;
}

function Campos({
  musica,
  proximoNumero,
  nomes,
  estado,
  acao,
  enviando,
}: Props & { estado: Awaited<ReturnType<typeof salvarMusica>>; acao: (f: FormData) => void; enviando: boolean }) {
  const [nome, setNome] = useState(musica?.nome ?? '');
  const parecido = nome.trim() && nome.trim() !== musica?.nome ? nomeParecido(nome, nomes, musica?.id) : null;
  const editando = !!musica;

  return (
    <form action={acao} className="flex flex-col gap-[18px]" noValidate>
      <div>
        <h2 className="font-display text-xl font-semibold">{editando ? 'Editar música' : 'Nova música'}</h2>
        <p className="mt-1 text-sm text-muted">
          {editando ? 'As apresentações já registradas mostram o nome atualizado.' : 'Ela passa a aparecer no cadastro de apresentações.'}
        </p>
      </div>
      {musica && <input type="hidden" name="id" value={musica.id} />}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="numero" className="label">Número</label>
        <input
          id="numero"
          name="numero"
          type="number"
          inputMode="numeric"
          min={1}
          defaultValue={musica?.numero ?? proximoNumero}
          aria-invalid={!!estado.erros?.numero}
          aria-describedby="numero-ajuda"
          className={`input ${estado.erros?.numero ? 'border-warn-line' : ''}`}
        />
        <span id="numero-ajuda" className={`text-[13px] ${estado.erros?.numero ? 'text-warn' : 'text-muted'}`}>
          {estado.erros?.numero ?? (editando ? 'Precisa ser único.' : 'Sugerido automaticamente; precisa ser único.')}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nome" className="label">Nome da música</label>
        <input
          id="nome"
          name="nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoComplete="off"
          aria-invalid={!!estado.erros?.nome}
          aria-describedby="nome-aviso"
          className={`input ${parecido || estado.erros?.nome ? 'border-warn-line' : ''}`}
        />
        <div id="nome-aviso" aria-live="polite">
          {estado.erros?.nome && <p className="text-[13px] text-warn">{estado.erros.nome}</p>}
          {parecido && (
            <p className="flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-[13px] text-warn">
              <IconAlert size={16} className="mt-px shrink-0" />
              <span>Já existe &ldquo;{parecido.nome}&rdquo;. Confira para não duplicar.</span>
            </p>
          )}
        </div>
      </div>
      {estado.ok && estado.msg && <p role="status" className="rounded-lg bg-brand-soft px-3 py-2.5 text-sm text-brand-ink">{estado.msg}</p>}
      <div className="mt-1 flex flex-col gap-2.5 sm:flex-row">
        <button type="submit" disabled={enviando} className="btn-primary flex-1">
          {enviando ? 'Salvando…' : 'Salvar música'}
        </button>
        <Link href="/repertorio/gestao-musicas" className="btn-secondary">{editando ? 'Cancelar' : 'Limpar'}</Link>
      </div>
    </form>
  );
}
