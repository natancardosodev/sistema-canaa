'use client';

import Link from 'next/link';
import { useActionState, useId, useMemo, useRef, useState, useTransition } from 'react';
import { IconAlert, IconDown, IconPlus, IconUp, IconX } from '@/components/icons';
import { salvarApresentacao } from '@/modulos/repertorio/acoes/apresentacoes';
import { criarMusicaRapida } from '@/modulos/repertorio/acoes/musicas';
import { ESTADO_INICIAL, type Estado } from '@/lib/estado';
import { br } from '@/lib/datas';
import { simplificar } from '@/lib/texto';
import { TIPOS_CULTO } from '@/modulos/repertorio/cultos';
import { nomeParecido } from '@/lib/similar';

export type MusicaOpcao = { id: number; numero: number; nome: string; ativo: boolean; vezes: number; ultima: string | null };
type Inicial = {
  id: number;
  data: string;
  tipoCulto: string;
  tipoCultoOutro: string | null;
  linkLive: string | null;
  observacoes: string | null;
  musicas: { id: number; nome: string }[];
} | null;

export function ApresentacaoForm(props: { catalogo: MusicaOpcao[]; inicial: Inicial; hoje: string }) {
  const [estado, acao, enviando] = useActionState(salvarApresentacao, ESTADO_INICIAL);
  return <Form key={`${props.inicial?.id ?? 'nova'}-${estado.versao ?? 0}`} {...props} estado={estado} acao={acao} enviando={enviando} />;
}

function Erro({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="text-[13px] text-warn">{msg}</p> : null;
}

function Form({
  catalogo: catalogoInicial,
  inicial,
  hoje,
  estado,
  acao,
  enviando,
}: { catalogo: MusicaOpcao[]; inicial: Inicial; hoje: string; estado: Estado; acao: (f: FormData) => void; enviando: boolean }) {
  const [catalogo, setCatalogo] = useState(catalogoInicial);
  const [tipo, setTipo] = useState(inicial?.tipoCulto ?? 'DOMINGO');
  const [selecionadas, setSelecionadas] = useState<{ id: number; nome: string }[]>(inicial?.musicas ?? []);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const [erroNova, setErroNova] = useState<string | null>(null);
  const [criando, iniciarCriacao] = useTransition();
  const buscaRef = useRef<HTMLInputElement>(null);
  const listaId = useId();
  const e = estado.erros ?? {};

  const resultados = useMemo(() => {
    const t = simplificar(busca);
    if (!t) return [];
    const num = busca.trim().replace(/^0+/, '');
    return catalogo
      .filter((m) => m.ativo && (simplificar(m.nome).includes(t) || String(m.numero) === num))
      .sort((a, b) => Number(simplificar(b.nome).startsWith(t)) - Number(simplificar(a.nome).startsWith(t)) || b.vezes - a.vezes)
      .slice(0, 6);
  }, [busca, catalogo]);

  const jaTem = (id: number) => selecionadas.some((s) => s.id === id);

  function adicionar(m: { id: number; nome: string }) {
    if (!jaTem(m.id)) setSelecionadas((s) => [...s, { id: m.id, nome: m.nome }]);
    setBusca('');
    setAberto(false);
    buscaRef.current?.focus();
  }

  function mover(i: number, d: -1 | 1) {
    setSelecionadas((s) => {
      const n = [...s];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
  }

  function cadastrarNova() {
    const nome = busca.trim();
    setErroNova(null);
    if (!nome) {
      setErroNova('Digite o nome da música no campo de busca.');
      buscaRef.current?.focus();
      return;
    }
    const parecida = nomeParecido(nome, catalogo);
    if (parecida && !confirm(`Já existe "${parecida.nome}". Cadastrar "${nome}" mesmo assim?`)) return;
    iniciarCriacao(async () => {
      const r = await criarMusicaRapida(nome);
      if ('erro' in r) return setErroNova(r.erro);
      setCatalogo((c) => [...c, { ...r, ativo: true, vezes: 0, ultima: null }]);
      adicionar(r);
    });
  }

  return (
    <form action={acao} noValidate className="flex flex-col gap-[22px] lg:gap-[26px]">
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <input type="hidden" name="musicas" value={JSON.stringify(selecionadas.map((s) => s.id))} />

      {inicial && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-soft px-3.5 py-2.5 text-sm text-brand-ink">
          <span>Editando o culto de <strong>{br(inicial.data)}</strong></span>
          <Link href="/repertorio/cadastro-apresentacoes" className="link">Cancelar edição</Link>
        </div>
      )}

      <div className="flex flex-col gap-[22px] sm:flex-row sm:flex-wrap sm:gap-5">
        <div className="flex flex-col gap-2 sm:w-52">
          <label htmlFor="data" className="label">Data do culto</label>
          <input id="data" name="data" type="date" required defaultValue={inicial?.data ?? hoje} max="2100-12-31" aria-invalid={!!e.data} aria-describedby="data-erro" className="input" />
          <Erro id="data-erro" msg={e.data} />
        </div>
        <fieldset className="flex min-w-0 flex-1 flex-col gap-2.5">
          <legend className="label mb-2.5">Tipo do culto</legend>
          <div className="flex flex-wrap gap-2">
            {TIPOS_CULTO.map((t) => (
              <label
                key={t.valor}
                className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full whitespace-nowrap border px-4 text-[15px] has-focus-visible:ring-3 has-focus-visible:ring-brand/30 ${
                  tipo === t.valor ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-white'
                }`}
              >
                <input type="radio" name="tipoCulto" value={t.valor} checked={tipo === t.valor} onChange={() => setTipo(t.valor)} className="accent-brand" />
                {t.rotulo}
              </label>
            ))}
          </div>
          {tipo === 'OUTRO' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tipoCultoOutro" className="sr-only">Qual tipo de culto?</label>
              <input id="tipoCultoOutro" name="tipoCultoOutro" defaultValue={inicial?.tipoCultoOutro ?? ''} placeholder="Qual? Ex.: Culto de missões" aria-invalid={!!e.tipoCultoOutro} className="input" />
              <Erro id="outro-erro" msg={e.tipoCultoOutro} />
            </div>
          )}
        </fieldset>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="busca-musica" className="label">Músicas tocadas</label>
        <span id="busca-ajuda" className="-mt-1 text-[13px] text-muted">Inclua o hino da harpa e a música principal, na ordem em que foram tocadas.</span>
        <div className="relative">
          <input
            ref={buscaRef}
            id="busca-musica"
            type="search"
            role="combobox"
            aria-expanded={aberto && !!busca}
            aria-controls={listaId}
            aria-autocomplete="list"
            aria-describedby="busca-ajuda musicas-erro"
            autoComplete="off"
            placeholder="Buscar música pelo nome ou número…"
            value={busca}
            onChange={(ev) => {
              setBusca(ev.target.value);
              setAberto(true);
              setErroNova(null);
            }}
            onFocus={() => setAberto(true)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                const primeira = resultados.find((r) => !jaTem(r.id));
                if (primeira) adicionar(primeira);
              }
              if (ev.key === 'Escape') setAberto(false);
            }}
            className="input"
          />
          {aberto && busca && (
            <div id={listaId} role="listbox" aria-label="Resultados" className="mt-1.5 overflow-hidden rounded-[10px] border border-line bg-white shadow-[0_8px_24px_rgba(18,24,38,.08)]">
              {resultados.map((m) => {
                const adicionada = jaTem(m.id);
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={adicionada}
                    key={m.id}
                    disabled={adicionada}
                    onClick={() => adicionar(m)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 border-b border-line-soft px-3.5 py-3 text-left hover:bg-ground disabled:cursor-default disabled:text-muted"
                  >
                    <span>{m.nome}</span>
                    <span className="shrink-0 text-[13px] text-muted">
                      {adicionada ? 'já adicionada' : m.vezes ? `tocada ${m.vezes}× · última ${br(m.ultima).slice(0, 5)}` : 'nunca tocada'}
                    </span>
                  </button>
                );
              })}
              {resultados.length === 0 && <p className="px-3.5 py-3 text-sm text-muted">Nenhuma música com esse nome.</p>}
              <button type="button" onClick={cadastrarNova} disabled={criando} className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-3 text-left font-semibold text-brand hover:bg-ground">
                <IconPlus size={16} />
                {criando ? 'Cadastrando…' : `Não achou? Cadastrar "${busca.trim()}"`}
              </button>
            </div>
          )}
          {erroNova && <p className="mt-1.5 flex items-center gap-2 text-[13px] text-warn"><IconAlert size={14} />{erroNova}</p>}
        </div>

        {selecionadas.length > 0 && (
          <ol className="mt-1 flex flex-col gap-2" aria-label="Músicas selecionadas">
            {selecionadas.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2.5 rounded-[10px] border border-line bg-white py-1.5 pr-1.5 pl-3">
                <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand-ink">{i + 1}</span>
                <span className="min-w-0 flex-1 font-medium">{s.nome}</span>
                <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${s.nome}`} className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-ground disabled:opacity-30">
                  <IconUp size={16} />
                </button>
                <button type="button" onClick={() => mover(i, 1)} disabled={i === selecionadas.length - 1} aria-label={`Descer ${s.nome}`} className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-ground disabled:opacity-30">
                  <IconDown size={16} />
                </button>
                <button type="button" onClick={() => setSelecionadas((l) => l.filter((x) => x.id !== s.id))} aria-label={`Remover ${s.nome}`} className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-ground">
                  <IconX size={16} />
                </button>
              </li>
            ))}
          </ol>
        )}
        <Erro id="musicas-erro" msg={e.musicas} />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="linkLive" className="label">Link da live (YouTube)</label>
        <input id="linkLive" name="linkLive" type="url" inputMode="url" defaultValue={inicial?.linkLive ?? ''} placeholder="https://youtube.com/live/…" aria-invalid={!!e.linkLive} aria-describedby="link-erro" className="input" />
        <Erro id="link-erro" msg={e.linkLive} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="observacoes" className="label">Observações <span className="font-normal text-muted">(opcional)</span></label>
        <textarea id="observacoes" name="observacoes" rows={3} defaultValue={inicial?.observacoes ?? ''} placeholder="Ex.: participação do coral jovem" className="resize-y rounded-[10px] border border-field bg-white px-3.5 py-3 text-base outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/20 lg:text-[15px]" />
      </div>

      {estado.ok && estado.msg && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">✓ {estado.msg}</p>}
      {Object.keys(e).length > 0 && <p role="alert" className="text-sm text-warn">Confira os campos destacados.</p>}

      <div className="flex flex-col-reverse gap-2.5 border-line-soft sm:flex-row sm:justify-end lg:border-t lg:pt-5">
        <Link href="/repertorio/cadastro-apresentacoes" className="btn-secondary">{inicial ? 'Cancelar' : 'Limpar'}</Link>
        <button type="submit" disabled={enviando} className="btn-primary h-[52px] lg:h-12">
          {enviando ? 'Salvando…' : 'Salvar apresentação'}
        </button>
      </div>
    </form>
  );
}
