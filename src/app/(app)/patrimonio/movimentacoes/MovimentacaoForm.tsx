'use client';

import Link from 'next/link';
import { startTransition, useActionState, useMemo, useState } from 'react';
import { registrarMovimentacao } from '@/modulos/patrimonio/acoes/patrimonio';
import { ACOES, descreverItem, rotuloSituacao } from '@/modulos/patrimonio/constantes';
import { ESTADO_INICIAL, type Estado } from '@/lib/estado';
import { IconSearch, IconX } from '@/components/icons';

type OpcaoItem = { id: number; codigo: string; titulo: string; marca: string | null; modelo: string | null; situacao: string; condicao: string; responsavelId: number | null; responsavel: string | null };
type Pessoa = { id: number; nome: string | null; completo: string; afastado: boolean };
type Props = { itens: OpcaoItem[]; pessoas: Pessoa[]; hoje: string; itemInicial: number | null };

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function MovimentacaoForm(props: Props) {
  const [estado, acao, enviando] = useActionState(registrarMovimentacao, ESTADO_INICIAL);
  // Depois de salvar, o formulário recomeça limpo (a lista de itens já vem atualizada).
  return <Form key={estado.versao ?? 0} {...props} estado={estado} acao={acao} enviando={enviando} />;
}

function Form({ itens, pessoas, hoje, itemInicial, estado, acao, enviando }: Props & { estado: Estado; acao: (f: FormData) => void; enviando: boolean }) {
  const e = estado.erros ?? {};
  const [itemId, setItemId] = useState<number | null>(estado.ok ? null : itemInicial);
  const [busca, setBusca] = useState('');
  const [acaoV, setAcaoV] = useState('');
  const [componenteId, setComponenteId] = useState('');
  const [data, setData] = useState(hoje);
  const item = itens.find((i) => i.id === itemId) ?? null;
  const a = ACOES.find((x) => x.v === acaoV);

  const achados = useMemo(() => {
    const t = semAcento(busca.trim());
    if (!t) return [];
    const dig = t.replace(/^[a-z]/, '').replace(/^0+/, '');
    return itens
      .filter((i) => semAcento(`${i.codigo} ${descreverItem(i)} ${i.responsavel ?? ''}`).includes(t) || (/^\d+$/.test(dig) && i.codigo.slice(1).replace(/^0+/, '') === dig))
      .slice(0, 8);
  }, [busca, itens]);

  const comp = pessoas.find((p) => String(p.id) === componenteId);
  let previa = '';
  if (item && a) {
    const resp = a.efeito.responsavel === 'componente' ? (comp?.nome ?? '…') : a.efeito.responsavel === 'banda' ? null : item.responsavel;
    const sit = a.efeito.situacao === 'volta' ? (resp ? 'EM_USO' : 'DISPONIVEL') : a.efeito.situacao;
    previa = `${rotuloSituacao(sit)}, com ${resp ?? 'a banda'}.`;
  }

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(ev) => {
        // Envio manual: com action={...} o React limparia os campos mesmo quando a validação falha.
        ev.preventDefault();
        const dados = new FormData(ev.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      {estado.ok && estado.msg && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">
          {estado.msg}
          {estado.data && <Link href={`/patrimonio/itens/${estado.data}`} className="font-semibold text-link underline">Ver o item</Link>}
        </p>
      )}
      {estado.erro && <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-3 text-sm font-medium text-warn">{estado.erro}</p>}

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Item</legend>
        <input type="hidden" name="itemId" value={itemId ?? ''} />
        {item ? (
          <div className="flex items-center gap-3 rounded-[10px] border border-brand bg-brand-soft/50 px-3.5 py-3">
            <span className="font-mono font-semibold">{item.codigo}</span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{descreverItem(item)}</div>
              <div className="text-sm text-ink-2">
                {rotuloSituacao(item.situacao)}, com {item.responsavel ?? 'a banda'}
                {item.condicao !== 'BOM' && <span className="text-gold"> · com defeito</span>}
              </div>
            </div>
            <button type="button" onClick={() => setItemId(null)} className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-subtle" aria-label="Trocar o item">
              <IconX size={18} />
            </button>
          </div>
        ) : (
          <div className="relative">
            <label className="flex h-12 items-center gap-2.5 rounded-[10px] border border-field bg-surface px-3.5 text-muted focus-within:border-brand">
              <IconSearch size={18} />
              <span className="sr-only">Buscar item pelo código ou nome</span>
              <input
                type="search"
                value={busca}
                onChange={(ev) => setBusca(ev.target.value)}
                placeholder="Código (ex.: 0014) ou nome do item"
                aria-invalid={!!e.itemId}
                aria-describedby="item-erro"
                aria-controls="itens-achados"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none"
              />
            </label>
            {busca.trim() && (
              <ul id="itens-achados" className="mt-1.5 flex flex-col overflow-hidden rounded-[10px] border border-line bg-surface">
                {achados.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setItemId(i.id);
                        setBusca('');
                      }}
                      className="flex w-full items-center gap-3 border-t border-line-soft px-3.5 py-2.5 text-left first:border-0 hover:bg-subtle"
                    >
                      <span className="w-16 shrink-0 font-mono text-sm font-semibold">{i.codigo}</span>
                      <span className="min-w-0 flex-1 truncate">{descreverItem(i)}</span>
                      <span className="shrink-0 text-sm text-muted">{i.responsavel ?? 'Banda'}</span>
                    </button>
                  </li>
                ))}
                {!achados.length && <li className="px-3.5 py-3 text-sm text-muted">Nenhum item com esse código ou nome.</li>}
              </ul>
            )}
          </div>
        )}
        {e.itemId && <p id="item-erro" className="text-sm text-warn">{e.itemId}</p>}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">O que aconteceu</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ACOES.map((x) => (
            <label key={x.v} className={`flex cursor-pointer flex-col gap-0.5 rounded-[10px] border px-3.5 py-3 has-focus-visible:ring-2 has-focus-visible:ring-brand ${acaoV === x.v ? 'border-brand bg-brand-soft' : 'border-field bg-surface hover:border-ink-2/40'}`}>
              <input type="radio" name="acao" value={x.v} checked={acaoV === x.v} onChange={() => setAcaoV(x.v)} className="sr-only" />
              <span className={`font-semibold ${acaoV === x.v ? 'text-brand-ink' : ''}`}>{x.r}</span>
              <span className="text-sm text-muted">{x.dica}</span>
            </label>
          ))}
        </div>
        {e.acao && <p className="text-sm text-warn">{e.acao}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="componenteId" className="label">
            {a?.efeito.responsavel === 'componente' ? 'Quem recebe' : 'Componente que entrega ou recebe'}
            {a?.efeito.pedeComponente !== 'obrigatorio' && <span className="font-normal text-muted"> (opcional)</span>}
          </label>
          <select id="componenteId" name="componenteId" value={componenteId} onChange={(ev) => setComponenteId(ev.target.value)} aria-invalid={!!e.componenteId} aria-describedby="comp-erro" className="input">
            <option value="">{a?.efeito.pedeComponente === 'obrigatorio' ? 'Escolha o componente' : 'Ninguém'}</option>
            {pessoas
              .filter((p) => !p.afastado || p.id === item?.responsavelId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.afastado ? ' (afastado)' : ''}
                </option>
              ))}
          </select>
          {e.componenteId && <p id="comp-erro" className="text-sm text-warn">{e.componenteId}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="data" className="label">Data</label>
          <input id="data" name="data" type="date" max={hoje} value={data} onChange={(ev) => setData(ev.target.value)} aria-invalid={!!e.data} aria-describedby="data-erro" className="input" />
          {e.data && <p id="data-erro" className="text-sm text-warn">{e.data}</p>}
        </div>
      </div>

      {a?.efeito.perguntaCondicao && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-field px-3.5 py-3">
          <input type="checkbox" name="ficouBom" defaultChecked className="mt-1 size-4 accent-brand" />
          <span>
            <span className="font-semibold">O conserto resolveu</span>
            <span className="block text-sm text-muted">A condição passa a ser Bom e a lista de defeitos é limpa. Desmarque se o item ainda tem algum problema.</span>
          </span>
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="observacoes" className="label">Observações <span className="font-normal text-muted">(opcional)</span></label>
        <textarea id="observacoes" name="observacoes" rows={2} placeholder={acaoV === 'ENTREGA_CONSERTO' ? 'Ex.: levado para a oficina X, orçamento de R$ 150' : ''} className="input min-h-20 py-2.5" />
      </div>

      {previa && (
        <p className="rounded-lg bg-subtle px-3.5 py-3 text-[15px]">
          <span className="text-muted">Depois de registrar, o item fica: </span>
          <span className="font-semibold">{previa}</span>
        </p>
      )}

      <div>
        <button className="btn-primary w-full sm:w-auto" disabled={enviando}>
          {enviando ? 'Registrando…' : 'Registrar movimentação'}
        </button>
      </div>
    </form>
  );
}
