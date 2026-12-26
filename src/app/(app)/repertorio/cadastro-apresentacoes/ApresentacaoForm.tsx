'use client';

import Link from 'next/link';
import { useActionState, useId, useMemo, useRef, useState, useTransition } from 'react';
import { IconAlert, IconGrip, IconLink, IconPlay, IconPlus, IconX } from '@/components/icons';
import { salvarApresentacao } from '@/modulos/repertorio/acoes/apresentacoes';
import { criarMusicaRapida } from '@/modulos/repertorio/acoes/musicas';
import { ESTADO_INICIAL, type Estado } from '@/lib/estado';
import { br, haQuanto } from '@/lib/datas';
import { simplificar } from '@/lib/texto';
import { ehLinkYoutube } from '@/lib/youtube-link';
import { TIPOS_CULTO } from '@/modulos/repertorio/cultos';
import { nomeParecido } from '@/lib/similar';
import type { Live } from '@/modulos/repertorio/youtube';

export type MusicaOpcao = { id: number; numero: number; nome: string; ativo: boolean; vezes: number; ultima: string | null };
export type CultoAnterior = { data: string; musicas: number[] };
type Inicial = {
  id: number;
  data: string;
  tipoCulto: string;
  tipoCultoOutro: string | null;
  linkLive: string | null;
  observacoes: string | null;
  musicas: { id: number; nome: string }[];
} | null;

type Props = { catalogo: MusicaOpcao[]; inicial: Inicial; hoje: string; lives: Live[] | null; anteriores: CultoAnterior[]; /** Pode fazer a chamada na Frequência. */ podeChamada?: boolean };

export function ApresentacaoForm(props: Props) {
  const [estado, acao, enviando] = useActionState(salvarApresentacao, ESTADO_INICIAL);
  return <Form key={`${props.inicial?.id ?? 'nova'}-${estado.versao ?? 0}`} {...props} estado={estado} acao={acao} enviando={enviando} />;
}

function Erro({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-sm text-warn">
      <IconAlert size={16} className="mt-0.5 shrink-0" />
      {msg}
    </p>
  );
}

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function partes(iso: string) {
  const [a, m, d] = iso.split('-').map(Number);
  return { a, m, d, sem: new Date(Date.UTC(a, m - 1, d)).getUTCDay() };
}
function menosDias(iso: string, n: number) {
  const { a, m, d } = partes(iso);
  return new Date(Date.UTC(a, m - 1, d - n)).toISOString().slice(0, 10);
}
const curta = (iso: string) => br(iso).slice(0, 5);
function extenso(iso: string, comAno = true) {
  const { a, m, d, sem } = partes(iso);
  const dia = DIAS[sem];
  return `${dia[0].toUpperCase()}${dia.slice(1)}, ${d} de ${MESES[m - 1]}${comAno ? ` de ${a}` : ''}`;
}

/** Dia da semana esperado para cada tipo de culto (0 = domingo, 6 = sábado). Congresso e Outro: qualquer dia. */
const DIA_DO_TIPO: Record<string, number | undefined> = { DOMINGO: 0, SANTA_CEIA: 6 };
const NOME_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Atalhos de data conforme o tipo: os dois últimos domingos ou sábados (hoje, se for o dia); nos outros tipos, hoje e ontem. */
function atalhosDoTipo(tipo: string, hoje: string) {
  const dia = DIA_DO_TIPO[tipo];
  if (dia === undefined) {
    const ontem = menosDias(hoje, 1);
    return [
      { v: hoje, r: `Hoje, ${curta(hoje)}` },
      { v: ontem, r: `Ontem, ${curta(ontem)}` },
    ];
  }
  const ultimo = menosDias(hoje, (partes(hoje).sem - dia + 7) % 7);
  return [ultimo, menosDias(ultimo, 7)].map((d) => ({ v: d, r: `${NOME_DIA[dia]}, ${curta(d)}` }));
}

function Form({ catalogo: catalogoInicial, inicial, hoje, lives, anteriores, podeChamada, estado, acao, enviando }: Props & { estado: Estado; acao: (f: FormData) => void; enviando: boolean }) {
  const tipoInicial = inicial?.tipoCulto ?? 'DOMINGO';
  const [tipo, setTipo] = useState(tipoInicial);
  const atalhos = useMemo(() => atalhosDoTipo(tipo, hoje), [tipo, hoje]);
  const dataInicial = inicial?.data ?? atalhosDoTipo(tipoInicial, hoje)[0].v;
  const ehAtalho = atalhosDoTipo(tipoInicial, hoje).some((a) => a.v === dataInicial);
  const [catalogo, setCatalogo] = useState(catalogoInicial);
  const [quando, setQuando] = useState<string>(ehAtalho ? dataInicial : 'outra');
  const [outraData, setOutraData] = useState(ehAtalho ? '' : dataInicial);
  const [selecionadas, setSelecionadas] = useState<{ id: number; nome: string; nova?: boolean }[]>(inicial?.musicas ?? []);
  const [busca, setBusca] = useState('');
  const [destaque, setDestaque] = useState(0);
  const [erroNova, setErroNova] = useState<string | null>(null);
  const [criando, iniciarCriacao] = useTransition();
  const liveInicial = inicial?.linkLive ? (lives?.find((l) => l.url === inicial.linkLive || inicial.linkLive!.includes(l.id))?.id ?? 'outro') : null;
  const [live, setLive] = useState<string | null>(liveInicial);
  const [outroLink, setOutroLink] = useState(liveInicial === 'outro' ? (inicial?.linkLive ?? '') : '');
  const [tentou, setTentou] = useState(false);
  const [arrasto, setArrasto] = useState<{ i: number; y0: number; h: number; dy: number } | null>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const listaId = useId();
  const e = estado.erros ?? {};

  const data = quando === 'outra' ? outraData : quando;
  const temLives = !!lives?.length;
  const linkFinal = live === 'outro' || !temLives ? outroLink.trim() : (lives!.find((l) => l.id === live)?.url ?? '');
  const erroLive = !temLives && !outroLink.trim()
    ? 'Cole o link da live do YouTube.'
    : !linkFinal
      ? 'Escolha a live do culto ou use Outro link.'
      : !ehLinkYoutube(linkFinal)
        ? 'Esse link não é do YouTube.'
        : null;
  const mostrarErroLive = (tentou && erroLive) || e.linkLive;

  // Culto anterior à data escolhida: para avisar músicas repetidas.
  const anterior = useMemo(() => anteriores.filter((a) => a.data < data).sort((x, y) => y.data.localeCompare(x.data))[0], [anteriores, data]);

  const jaTem = (id: number) => selecionadas.some((s) => s.id === id);
  const resultados = useMemo(() => {
    const t = simplificar(busca);
    if (!t) return [];
    const num = busca.trim().replace(/^0+/, '');
    return catalogo
      .filter((m) => m.ativo && !selecionadas.some((s) => s.id === m.id) && (simplificar(m.nome).includes(t) || String(m.numero) === num))
      .sort((a, b) => Number(String(b.numero) === num) - Number(String(a.numero) === num) || Number(simplificar(b.nome).startsWith(t)) - Number(simplificar(a.nome).startsWith(t)) || b.vezes - a.vezes)
      .slice(0, 6);
  }, [busca, catalogo, selecionadas]);

  function adicionar(m: { id: number; nome: string }, nova = false) {
    if (!jaTem(m.id)) setSelecionadas((s) => [...s, { id: m.id, nome: m.nome, nova }]);
    setBusca('');
    setDestaque(0);
    buscaRef.current?.focus();
  }

  function mover(i: number, j: number) {
    setSelecionadas((s) => {
      if (j < 0 || j >= s.length || i === j) return s;
      const n = [...s];
      const [x] = n.splice(i, 1);
      n.splice(j, 0, x);
      return n;
    });
  }

  function pegar(i: number, ev: React.PointerEvent<HTMLButtonElement>) {
    const li = ev.currentTarget.closest('li');
    ev.currentTarget.setPointerCapture(ev.pointerId);
    setArrasto({ i, y0: ev.clientY, h: li?.getBoundingClientRect().height ?? 56, dy: 0 });
  }

  function arrastar(ev: React.PointerEvent<HTMLButtonElement>) {
    if (!arrasto) return;
    let { i, y0 } = arrasto;
    let dy = ev.clientY - y0;
    const n = [...selecionadas];
    while (dy > arrasto.h / 2 && i < n.length - 1) {
      [n[i], n[i + 1]] = [n[i + 1], n[i]];
      i++;
      y0 += arrasto.h;
      dy -= arrasto.h;
    }
    while (dy < -arrasto.h / 2 && i > 0) {
      [n[i], n[i - 1]] = [n[i - 1], n[i]];
      i--;
      y0 -= arrasto.h;
      dy += arrasto.h;
    }
    if (i !== arrasto.i) setSelecionadas(n);
    setArrasto({ ...arrasto, i, y0, dy });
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
      adicionar(r, true);
    });
  }

  const diaEsperado = DIA_DO_TIPO[tipo];
  const foraDoDia = !!data && diaEsperado !== undefined && partes(data).sem !== diaEsperado;
  const avisoDia = foraDoDia ? `. ${TIPOS_CULTO.find((t) => t.valor === tipo)?.rotulo} costuma ser no ${diaEsperado === 0 ? 'domingo' : 'sábado'}: confira se a data está certa.` : '';

  function trocarTipo(novo: string) {
    setTipo(novo);
    // Se a data marcada era um atalho do tipo anterior, passa para o primeiro atalho do novo tipo.
    if (quando !== 'outra') setQuando(atalhosDoTipo(novo, hoje)[0].v);
  }
  const rotuloSalvar = enviando ? 'Salvando…' : data ? `Salvar culto de ${curta(data)}` : 'Salvar culto';
  const opcao = (on: boolean) => (on ? 'border-2 border-link bg-brand-soft' : 'border border-field bg-surface hover:bg-subtle');
  const anel = (on: boolean) => (on ? 'border-[6px] border-link' : 'border-2 border-field');

  return (
    <form
      action={acao}
      noValidate
      onSubmit={(ev) => {
        setTentou(true);
        if (erroLive || !data || !selecionadas.length) ev.preventDefault();
      }}
      className="flex flex-col gap-7"
    >
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <input type="hidden" name="data" value={data} />
      <input type="hidden" name="linkLive" value={linkFinal} />
      <input type="hidden" name="musicas" value={JSON.stringify(selecionadas.map((s) => s.id))} />

      {inicial && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-soft px-3.5 py-2.5 text-sm text-brand-ink">
          <span>Editando o culto de <strong>{br(inicial.data)}</strong></span>
          <Link href="/repertorio/cadastro-apresentacoes" className="link">Cancelar edição</Link>
        </div>
      )}

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-[15px] font-semibold">Tipo do culto</legend>
        <div className="flex flex-wrap gap-2">
          {TIPOS_CULTO.map((t) => (
            <label
              key={t.valor}
              className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[15px] whitespace-nowrap has-focus-visible:ring-3 has-focus-visible:ring-brand/30 ${
                tipo === t.valor ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface'
              }`}
            >
              <input type="radio" name="tipoCulto" value={t.valor} checked={tipo === t.valor} onChange={() => trocarTipo(t.valor)} className="sr-only" />
              {t.rotulo}
            </label>
          ))}
        </div>
        {tipo === 'OUTRO' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tipoCultoOutro" className="sr-only">Qual tipo de culto?</label>
            <input id="tipoCultoOutro" name="tipoCultoOutro" defaultValue={inicial?.tipoCultoOutro ?? ''} placeholder="Qual? Por exemplo, culto de missões" aria-invalid={!!e.tipoCultoOutro} className="input" />
            <Erro id="outro-erro" msg={e.tipoCultoOutro} />
          </div>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-[15px] font-semibold">Quando foi</legend>
        <div className="flex flex-wrap gap-2">
          {[...atalhos, { v: 'outra', r: 'Outra data' }].map((o) => (
            <button
              key={o.v}
              type="button"
              aria-pressed={quando === o.v}
              onClick={() => setQuando(o.v)}
              className={`h-11 cursor-pointer rounded-full border px-4 text-[15px] ${quando === o.v ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`}
            >
              {o.r}
            </button>
          ))}
        </div>
        {quando === 'outra' && (
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor="outraData" className="text-sm text-muted">Escolha a data do culto</label>
            <input id="outraData" type="date" max={hoje} value={outraData} onChange={(ev) => setOutraData(ev.target.value)} aria-invalid={!!e.data} className="input border-link" />
            {data && <p className={`text-sm ${foraDoDia ? 'text-gold' : 'text-muted'}`}>{extenso(data)}{avisoDia}</p>}
          </div>
        )}
        {tentou && !data && <Erro id="data-erro" msg="Escolha a data do culto." />}
        <Erro id="data-erro-srv" msg={e.data} />
      </fieldset>

      <section aria-labelledby="ordemT" className="flex flex-col gap-2.5">
        <div>
          <h2 id="ordemT" className="text-[15px] font-semibold">Ordem das músicas</h2>
          <p className="text-sm text-muted">Na ordem em que foram tocadas. Arraste pela alça para mudar a ordem.</p>
        </div>

        {selecionadas.length ? (
          <ol aria-label="Músicas do culto" className="overflow-hidden rounded-[10px] border border-line bg-surface">
            {selecionadas.map((s, i) => {
              const ativo = arrasto?.i === i;
              const nota = s.nova ? 'Música nova no catálogo' : anterior?.musicas.includes(s.id) ? `Também tocada em ${curta(anterior.data)}` : '';
              return (
                <li
                  key={s.id}
                  style={ativo ? { transform: `translateY(${Math.round(arrasto.dy)}px)` } : undefined}
                  className={`relative flex items-center gap-1.5 border-b border-line-soft py-1.5 pr-1 last:border-0 ${ativo ? 'z-10 rounded-lg bg-surface shadow-pop' : ''}`}
                >
                  <button
                    type="button"
                    aria-label={`Mover ${s.nome}. Com o teclado, use as setas para cima e para baixo`}
                    onPointerDown={(ev) => pegar(i, ev)}
                    onPointerMove={arrastar}
                    onPointerUp={() => setArrasto(null)}
                    onPointerCancel={() => setArrasto(null)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'ArrowUp') {
                        ev.preventDefault();
                        mover(i, i - 1);
                      } else if (ev.key === 'ArrowDown') {
                        ev.preventDefault();
                        mover(i, i + 1);
                      }
                    }}
                    className={`flex h-11 w-10 shrink-0 touch-none items-center justify-center ${ativo ? 'cursor-grabbing text-link' : 'cursor-grab text-muted'}`}
                  >
                    <IconGrip size={18} />
                  </button>
                  <span className="w-5 font-display text-lg font-semibold text-gold">{i + 1}</span>
                  <div className="min-w-0 flex-1 py-1">
                    <div className="font-display text-lg leading-snug">{s.nome}</div>
                    {nota && <div className="text-[13px] text-gold">{nota}</div>}
                  </div>
                  <button type="button" onClick={() => setSelecionadas((l) => l.filter((x) => x.id !== s.id))} aria-label={`Tirar ${s.nome}`} className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle">
                    <IconX size={16} />
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-[10px] border border-dashed border-field p-4 text-[15px] text-muted">Nenhuma música ainda. Busque abaixo pelo nome ou número.</p>
        )}
        {tentou && !selecionadas.length && <Erro id="musicas-erro" msg="Adicione ao menos uma música para salvar o culto." />}
        <Erro id="musicas-erro-srv" msg={e.musicas} />

        <div>
          <input
            ref={buscaRef}
            type="search"
            role="combobox"
            aria-label="Adicionar música pelo nome ou número"
            aria-expanded={!!busca}
            aria-controls={listaId}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder="Adicionar música pelo nome ou número"
            value={busca}
            onChange={(ev) => {
              setBusca(ev.target.value);
              setDestaque(0);
              setErroNova(null);
            }}
            onKeyDown={(ev) => {
              if (ev.key === 'ArrowDown' && resultados.length) {
                ev.preventDefault();
                setDestaque((d) => (d + 1) % resultados.length);
              } else if (ev.key === 'ArrowUp' && resultados.length) {
                ev.preventDefault();
                setDestaque((d) => (d - 1 + resultados.length) % resultados.length);
              } else if (ev.key === 'Enter') {
                ev.preventDefault();
                const r = resultados[Math.min(destaque, resultados.length - 1)];
                if (r) adicionar(r);
              } else if (ev.key === 'Escape') setBusca('');
            }}
            className={`input ${busca ? 'border-link' : ''}`}
          />
          {busca && (
            <ul id={listaId} role="listbox" aria-label="Músicas encontradas" className="mt-1.5 flex flex-col rounded-[10px] border border-line bg-surface p-1.5 shadow-pop">
              {resultados.map((m, k) => {
                const ref = simplificar(m.nome).indexOf(simplificar(busca));
                const nunca = !m.ultima;
                const recente = anterior?.musicas.includes(m.id);
                return (
                  <li key={m.id} role="option" aria-selected={k === destaque}>
                    <button
                      type="button"
                      onClick={() => adicionar(m)}
                      className={`flex min-h-[52px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left ${k === destaque ? 'bg-brand-soft' : 'hover:bg-subtle'}`}
                    >
                      <span className="w-7 shrink-0 text-[13px] text-muted tabular-nums">{m.numero}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[17px] leading-snug">
                          {ref >= 0 ? (
                            <>
                              {m.nome.slice(0, ref)}
                              <mark className="rounded-sm bg-brand-soft px-px text-brand-ink">{m.nome.slice(ref, ref + busca.trim().length)}</mark>
                              {m.nome.slice(ref + busca.trim().length)}
                            </>
                          ) : (
                            m.nome
                          )}
                        </span>
                        <span className={`block text-[13px] ${nunca || recente ? 'text-gold' : 'text-muted'}`}>
                          {recente ? `Tocada em ${curta(anterior!.data)}` : nunca ? 'Nunca tocada' : `Última vez ${haQuanto(m.ultima)}`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {resultados.length === 0 && <li className="p-2.5 text-[15px] text-muted">Nenhuma música do catálogo tem esse nome ou número.</li>}
              <li className="mt-1 border-t border-line-soft pt-1">
                <button type="button" onClick={cadastrarNova} disabled={criando} className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[15px] font-semibold text-link hover:bg-subtle">
                  <IconPlus size={16} />
                  {criando ? 'Cadastrando…' : `Cadastrar "${busca.trim()}" como música nova`}
                </button>
              </li>
            </ul>
          )}
          {erroNova && <p className="mt-1.5 flex items-center gap-2 text-[13px] text-warn"><IconAlert size={14} />{erroNova}</p>}
        </div>
      </section>

      <section aria-labelledby="liveT" className="flex flex-col gap-2.5">
        <div>
          <h2 id="liveT" className="text-[15px] font-semibold">Live do culto <span className="font-normal text-muted">(obrigatória)</span></h2>
          {temLives && <p className="text-sm text-muted">Últimas transmissões do canal TV ADCR</p>}
        </div>
        {temLives ? (
          <div role="radiogroup" aria-labelledby="liveT" className="flex flex-col gap-2">
            {lives!.map((l) => {
              const on = live === l.id;
              return (
                <button key={l.id} type="button" role="radio" aria-checked={on} onClick={() => setLive(l.id)} className={`flex cursor-pointer items-center gap-3 rounded-[10px] py-2 pr-3 pl-2 text-left ${opcao(on)}`}>
                  <span className="relative flex h-[50px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-subtle">
                    {l.capa ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.capa} alt="" className="absolute inset-0 size-full object-cover" />
                    ) : (
                      <IconPlay size={22} className="text-muted" />
                    )}
                    {l.duracao && <span className="absolute right-1 bottom-0.5 rounded-sm bg-black/75 px-1 text-[11px] text-white tabular-nums">{l.duracao}</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-[15px] leading-snug font-semibold">{l.titulo}</span>
                    <span className="block text-[13px] text-muted">{extenso(l.data, false)}</span>
                    {l.data === data && <span className="block text-[13px] font-semibold text-gold">Mesmo dia do culto</span>}
                  </span>
                  <span aria-hidden="true" className={`size-5 shrink-0 rounded-full bg-surface ${anel(on)}`} />
                </button>
              );
            })}
            <button type="button" role="radio" aria-checked={live === 'outro'} onClick={() => setLive('outro')} className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-left ${opcao(live === 'outro')}`}>
              <span className="flex w-[80px] shrink-0 justify-center text-muted"><IconLink size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">Outro link</span>
                <span className="block text-[13px] text-muted">Para uma live mais antiga ou de outro canal</span>
              </span>
              <span aria-hidden="true" className={`size-5 shrink-0 rounded-full bg-surface ${anel(live === 'outro')}`} />
            </button>
          </div>
        ) : null}
        {(!temLives || live === 'outro') && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="outroLink" className="text-sm text-muted">{temLives ? 'Cole ou digite o link do YouTube' : 'Cole o link da live no YouTube'}</label>
            <input
              id="outroLink"
              type="url"
              inputMode="url"
              placeholder="https://youtube.com/live/…"
              value={outroLink}
              onChange={(ev) => setOutroLink(ev.target.value)}
              aria-invalid={!!mostrarErroLive}
              aria-describedby="live-erro"
              className={`input ${mostrarErroLive ? 'border-2 border-warn-line' : ''}`}
            />
          </div>
        )}
        <Erro id="live-erro" msg={(tentou && erroLive) || e.linkLive || undefined} />
      </section>

      <details open={!!inicial?.observacoes} className="text-[15px]">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link">Adicionar observações (opcional)</summary>
        <textarea
          name="observacoes"
          rows={3}
          aria-label="Observações"
          defaultValue={inicial?.observacoes ?? ''}
          placeholder="Por exemplo, a participação do coral"
          className="mt-2 w-full resize-y rounded-[10px] border border-field bg-surface px-3.5 py-3 text-base outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25"
        />
      </details>

      {estado.ok && estado.msg && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">
          {estado.msg}
          {podeChamada && estado.data && (
            <Link href={`/frequencia/chamada?tipo=CULTO&data=${estado.data}`} className="font-semibold text-link underline">
              Fazer a chamada deste culto
            </Link>
          )}
        </p>
      )}

      <div className="sticky bottom-[76px] z-10 -mx-4 flex flex-col-reverse gap-2.5 border-t border-line bg-ground/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-5 lg:pb-0 lg:backdrop-blur-none">
        {inicial && <Link href="/repertorio/cadastro-apresentacoes" className="btn-secondary">Cancelar</Link>}
        <button type="submit" disabled={enviando} className="btn-primary h-[52px] lg:h-12">
          {rotuloSalvar}
        </button>
      </div>
    </form>
  );
}
