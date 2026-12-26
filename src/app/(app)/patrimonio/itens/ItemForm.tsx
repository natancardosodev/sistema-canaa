'use client';

import Link from 'next/link';
import { startTransition, useActionState, useMemo, useState } from 'react';
import { salvarItem } from '@/modulos/patrimonio/acoes/patrimonio';
import { CATEGORIAS, CONDICOES, SITUACOES } from '@/modulos/patrimonio/constantes';
import type { Categoria } from '@/modulos/patrimonio/schema';
import { ESTADO_INICIAL } from '@/lib/estado';

export type DadosItem = {
  id?: number;
  categoria: Categoria;
  codigo: string;
  titulo: string;
  marca: string | null;
  modelo: string | null;
  referencia: string | null;
  situacao: string;
  condicao: string;
  defeitos: string | null;
  responsavelId: number | null;
  sigla: string | null;
  estanteId: number | null;
  usuarios: number[];
  acessorios: string | null;
  observacoes: string | null;
};
type Pessoa = { id: number; nome: string | null; completo: string; afastado: boolean };

function Erro({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} className="text-sm text-warn">{msg}</p>;
}

function Campo({ nome, rotulo, e, dica, className = '', ...input }: { nome: string; rotulo: string; e: Record<string, string>; dica?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={nome} className="label">{rotulo}</label>
      <input id={nome} name={nome} aria-invalid={!!e[nome]} aria-describedby={e[nome] ? `${nome}-erro` : dica ? `${nome}-dica` : undefined} className="input" {...input} />
      {dica && !e[nome] && <p id={`${nome}-dica`} className="text-sm text-muted">{dica}</p>}
      <Erro id={`${nome}-erro`} msg={e[nome]} />
    </div>
  );
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-6 first-of-type:border-0 first-of-type:pt-0">
      <div>
        <h2 className="font-display text-xl font-semibold">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-muted">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

export function ItemForm({
  inicial,
  proximos,
  pessoas,
  estantes,
  titulos,
}: {
  inicial: DadosItem;
  proximos: Record<Categoria, string>;
  pessoas: Pessoa[];
  estantes: { id: number; codigo: string; sigla: string | null }[];
  titulos: Record<string, string[]>;
}) {
  const [estado, acao, enviando] = useActionState(salvarItem, ESTADO_INICIAL);
  const e = estado.erros ?? {};
  const [categoria, setCategoria] = useState<Categoria>(inicial.categoria);
  const [codigo, setCodigo] = useState(inicial.codigo);
  const [codigoMexido, setCodigoMexido] = useState(!!inicial.id);
  const [condicao, setCondicao] = useState(inicial.condicao);
  const [usuarios, setUsuarios] = useState<number[]>(inicial.usuarios);
  const [filtro, setFiltro] = useState('');
  const ehPasta = categoria === 'PASTA';
  const cat = CATEGORIAS.find((c) => c.v === categoria)!;

  const visiveis = useMemo(() => {
    const t = filtro.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return pessoas.filter((p) => (!p.afastado || usuarios.includes(p.id)) && (!t || `${p.nome} ${p.completo}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(t)));
  }, [pessoas, filtro, usuarios]);

  function trocarCategoria(v: Categoria) {
    setCategoria(v);
    if (!codigoMexido) setCodigo(proximos[v]);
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
      {inicial.id && <input type="hidden" name="id" value={inicial.id} />}
      {estado.erro && <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-3 text-sm font-medium text-warn">{estado.erro}</p>}

      <Secao titulo="Identificação">
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-1.5">Categoria</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {CATEGORIAS.map((c) => (
              <label key={c.v} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] border px-2 text-center text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-brand ${categoria === c.v ? 'border-brand bg-brand-soft text-brand-ink' : 'border-field bg-surface text-ink-2'}`}>
                <input type="radio" name="categoria" value={c.v} checked={categoria === c.v} onChange={() => trocarCategoria(c.v)} className="sr-only" />
                {c.r}
              </label>
            ))}
          </div>
          <p className="text-sm text-muted">{cat.dica}</p>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <Campo
            nome="codigo"
            rotulo="Código"
            e={e}
            value={codigo}
            onChange={(ev) => {
              setCodigo(ev.target.value.toUpperCase());
              setCodigoMexido(true);
            }}
            autoComplete="off"
            className="font-mono"
            dica={inicial.id ? 'É a etiqueta do item.' : `Próximo livre: ${proximos[categoria]}`}
          />
          <Campo nome="titulo" rotulo="O que é" e={e} defaultValue={inicial.titulo} list="titulos" placeholder={ehPasta ? 'Ex.: 1º Clarinete' : 'Ex.: Saxofone Alto'} required />
          <datalist id="titulos">
            {(titulos[categoria] ?? []).map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
        {!ehPasta && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo nome="marca" rotulo="Marca" e={e} defaultValue={inicial.marca ?? ''} />
            <Campo nome="modelo" rotulo="Modelo" e={e} defaultValue={inicial.modelo ?? ''} />
            <Campo nome="referencia" rotulo="Referência ou nº de série" e={e} defaultValue={inicial.referencia ?? ''} />
          </div>
        )}
      </Secao>

      {ehPasta && (
        <Secao titulo="Pasta" descricao="A sigla do naipe pode se repetir entre pastas; o código não.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo nome="sigla" rotulo="Sigla do naipe" e={e} defaultValue={inicial.sigla ?? ''} placeholder="Ex.: 1CLTA" />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="estanteId" className="label">Estante</label>
              <select id="estanteId" name="estanteId" defaultValue={inicial.estanteId ?? ''} className="input">
                <option value="">Sem estante</option>
                {estantes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.codigo}
                    {s.sigla ? ` · ${s.sigla}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="label mb-1.5">Quem usa esta pasta {usuarios.length > 0 && <span className="font-normal text-muted">({usuarios.length})</span>}</legend>
            <input type="search" value={filtro} onChange={(ev) => setFiltro(ev.target.value)} placeholder="Filtrar pelo nome…" aria-label="Filtrar componentes" className="input" />
            <div className="grid max-h-64 grid-cols-1 gap-x-4 overflow-y-auto rounded-[10px] border border-line p-2 sm:grid-cols-2">
              {visiveis.map((p) => (
                <label key={p.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[15px] hover:bg-subtle">
                  <input
                    type="checkbox"
                    name="usuarios"
                    value={p.id}
                    checked={usuarios.includes(p.id)}
                    onChange={(ev) => setUsuarios((u) => (ev.target.checked ? [...u, p.id] : u.filter((x) => x !== p.id)))}
                    className="size-4 accent-brand"
                  />
                  <span className="truncate">{p.nome}</span>
                  {p.afastado && <span className="text-sm text-gold">afastado</span>}
                </label>
              ))}
              {!visiveis.length && <p className="p-2 text-sm text-muted">Ninguém com esse nome.</p>}
            </div>
          </fieldset>
        </Secao>
      )}

      <Secao titulo="Situação e condição" descricao="Situação é onde o item está. Condição é o estado dele: um item pode estar em uso e precisar de conserto.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="situacao" className="label">Situação</label>
            <select id="situacao" name="situacao" defaultValue={inicial.situacao} className="input">
              {SITUACOES.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.r}
                  {s.v === 'BAIXADO' ? ' (vendido, perdido)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="condicao" className="label">Condição</label>
            <select id="condicao" name="condicao" value={condicao} onChange={(ev) => setCondicao(ev.target.value)} className="input">
              {CONDICOES.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.r}
                </option>
              ))}
            </select>
          </div>
        </div>
        {condicao !== 'BOM' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="defeitos" className="label">Defeitos</label>
            <textarea id="defeitos" name="defeitos" rows={3} defaultValue={inicial.defeitos ?? ''} aria-invalid={!!e.defeitos} aria-describedby="defeitos-erro" placeholder="Ex.: pistons presos, bomba de afinação quebrada" className="input min-h-24 py-2.5" />
            <Erro id="defeitos-erro" msg={e.defeitos} />
          </div>
        )}
        {!ehPasta && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="responsavelId" className="label">Quem está com o item</label>
            <select id="responsavelId" name="responsavelId" defaultValue={inicial.responsavelId ?? ''} className="input">
              <option value="">A banda</option>
              {pessoas
                .filter((p) => !p.afastado || p.id === inicial.responsavelId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                    {p.afastado ? ' (afastado)' : ''}
                  </option>
                ))}
            </select>
            <p className="text-sm text-muted">
              Para entregar, trocar ou devolver um item, prefira <Link href={inicial.id ? `/patrimonio/movimentacoes?item=${inicial.id}` : '/patrimonio/movimentacoes'} className="link">registrar uma movimentação</Link>: fica no histórico.
            </p>
          </div>
        )}
      </Secao>

      <Secao titulo="Mais informações">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="acessorios" className="label">Acessórios</label>
          <input id="acessorios" name="acessorios" defaultValue={inicial.acessorios ?? ''} placeholder="Ex.: case, boquilha, abraçadeira, correia" className="input" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="observacoes" className="label">Observações</label>
          <textarea id="observacoes" name="observacoes" rows={3} defaultValue={inicial.observacoes ?? ''} className="input min-h-24 py-2.5" />
        </div>
      </Secao>

      <div className="sticky bottom-[72px] z-10 -mx-4 flex gap-2 border-t border-line bg-ground/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-surface lg:px-4">
        <button className="btn-primary flex-1 sm:flex-none" disabled={enviando}>
          {enviando ? 'Salvando…' : inicial.id ? 'Salvar alterações' : 'Cadastrar item'}
        </button>
        <Link href="/patrimonio/itens" className="btn-secondary">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
