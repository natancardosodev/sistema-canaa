'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CARTAZ, CORES, MODELOS } from '@/modulos/aniversarios/cartaz';
import { IconDownload, IconImage, IconShare } from '@/components/icons';

export type ComponenteCartaz = { id: number; nome: string; instrumento: string | null; dia: string | null };

const { largura: W, altura: H } = CARTAZ;
const ZOOM_MAX = 4;
/** Altura (no cartaz) onde fica o aviso "escolha uma foto" de cada modelo: no meio da área vazada. */
const DICA_Y = [560, 820];

type Foto = { img: HTMLImageElement; url: string };
type Desloc = { x: number; y: number };

const nada = () => () => {};
function podeCompartilharArquivo() {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/** Tamanho e limites da foto para cobrir o cartaz inteiro com o zoom dado. */
function medidas(img: HTMLImageElement, zoom: number) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  return { w, h, maxX: (w - W) / 2, maxY: (h - H) / 2 };
}
const limitar = (v: number, m: number) => Math.min(m, Math.max(-m, v));
function prender(d: Desloc, img: HTMLImageElement | undefined, zoom: number): Desloc {
  if (!img) return { x: 0, y: 0 };
  const { maxX, maxY } = medidas(img, zoom);
  return { x: limitar(d.x, maxX), y: limitar(d.y, maxY) };
}

/** Diminui a letra até o texto caber na largura. */
function ajustar(ctx: CanvasRenderingContext2D, texto: string, fonte: (px: number) => string, px: number, max: number) {
  let t = px;
  ctx.font = fonte(t);
  while (t > 32 && ctx.measureText(texto).width > max) ctx.font = fonte((t -= 2));
}

function formatarData(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'aniversariante';

export function EditorCartaz({ componentes, inicial }: { componentes: ComponenteCartaz[]; inicial: ComponenteCartaz | null }) {
  const [compId, setCompId] = useState(inicial ? String(inicial.id) : '');
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [subtitulo, setSubtitulo] = useState(inicial?.instrumento ?? '');
  const [data, setData] = useState(inicial?.dia ?? '');
  const [modelo, setModelo] = useState(0);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [zoom, setZoom] = useState(1);
  const [desloc, setDesloc] = useState<Desloc>({ x: 0, y: 0 });
  const [erro, setErro] = useState('');
  const [molduras, setMolduras] = useState<HTMLImageElement[]>([]);
  const [gerando, setGerando] = useState(false);
  const compartilhavel = useSyncExternalStore(nada, podeCompartilharArquivo, () => false);

  const canvas = useRef<HTMLCanvasElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const toques = useRef(new Map<number, { x: number; y: number }>());
  const pinca = useRef<{ dist: number; zoom: number } | null>(null);

  // Molduras e fontes do sistema (o cartaz usa as mesmas letras das telas).
  useEffect(() => {
    let vivo = true;
    Promise.all(
      MODELOS.map(
        (m) =>
          new Promise<HTMLImageElement>((ok, falha) => {
            const i = new Image();
            i.onload = () => ok(i);
            i.onerror = falha;
            i.src = m.moldura;
          }),
      ),
    )
      .then(async (imgs) => {
        await document.fonts.ready;
        if (vivo) setMolduras(imgs);
      })
      .catch(() => vivo && setErro('Não consegui carregar as molduras. Confira a conexão e recarregue a página.'));
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (foto) URL.revokeObjectURL(foto.url);
    },
    [foto],
  );

  const desenhar = useCallback(
    (ctx: CanvasRenderingContext2D, final: boolean) => {
      const m = MODELOS[modelo];
      const sans = getComputedStyle(document.body).fontFamily;
      const serif = getComputedStyle(document.documentElement).getPropertyValue('--font-titulo') || 'serif';
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#d9d9d9';
      ctx.fillRect(0, 0, W, H);
      if (foto) {
        const { w, h } = medidas(foto.img, zoom);
        const d = prender(desloc, foto.img, zoom);
        ctx.drawImage(foto.img, (W - w) / 2 + d.x, (H - h) / 2 + d.y, w, h);
      } else if (!final) {
        ctx.fillStyle = '#6b6b6b';
        ctx.textAlign = 'center';
        ctx.font = `600 52px ${sans}`;
        ctx.fillText('Escolha uma foto', W / 2, DICA_Y[modelo]);
      }
      if (molduras[modelo]) ctx.drawImage(molduras[modelo], 0, 0, W, H);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      if (nome.trim()) {
        ajustar(ctx, nome.trim(), (px) => `bold ${px}px ${sans}`, 75, m.larguraNome);
        ctx.fillStyle = CORES.primaria;
        ctx.fillText(nome.trim(), m.posNome.x, m.posNome.y);
      }
      if (subtitulo.trim()) {
        ajustar(ctx, subtitulo.trim(), (px) => `italic ${px}px ${serif}`, 55, 900);
        ctx.fillStyle = CORES.subtitulo;
        ctx.fillText(subtitulo.trim(), m.subtitulo.x, m.subtitulo.y);
      }
      if (data.trim()) {
        ctx.font = `bold 55px ${sans}`;
        ctx.fillStyle = CORES.secundaria;
        ctx.fillText(data.trim(), m.data.x, m.data.y);
      }
    },
    [modelo, foto, zoom, desloc, molduras, nome, subtitulo, data],
  );

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) desenhar(ctx, false);
  }, [desenhar]);

  // Rodinha do mouse dá zoom; o listener precisa ser não passivo para não rolar a página.
  useEffect(() => {
    const el = canvas.current;
    if (!el || !foto) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.min(ZOOM_MAX, Math.max(1, z * Math.exp(-e.deltaY * 0.0015))));
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, [foto]);

  function escolherComponente(id: string) {
    setCompId(id);
    const c = componentes.find((x) => String(x.id) === id);
    if (!c) return;
    setNome(c.nome);
    setSubtitulo(c.instrumento ?? '');
    setData(c.dia ?? '');
  }

  function abrirFoto(f: File | undefined) {
    if (!f) return;
    setErro('');
    if (!f.type.startsWith('image/')) return setErro('Escolha um arquivo de imagem (JPG, PNG ou WEBP).');
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFoto({ img, url });
      setZoom(1);
      setDesloc({ x: 0, y: 0 });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErro('Este navegador não abriu essa foto. Tente uma foto JPG ou PNG (no iPhone, um print da foto resolve).');
    };
    img.src = url;
  }

  /** Converte movimento na tela para pixels do cartaz. */
  const escala = () => {
    const r = canvas.current!.getBoundingClientRect();
    return W / r.width;
  };

  function mudarZoom(z: number) {
    const novo = Math.min(ZOOM_MAX, Math.max(1, z));
    setZoom(novo);
    setDesloc((d) => prender(d, foto?.img, novo));
  }

  function aoPressionar(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!foto) return arquivo.current?.click();
    e.currentTarget.setPointerCapture(e.pointerId);
    toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (toques.current.size === 2) {
      const [a, b] = [...toques.current.values()];
      pinca.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }
  function aoMover(e: React.PointerEvent<HTMLCanvasElement>) {
    const antes = toques.current.get(e.pointerId);
    if (!antes || !foto) return;
    toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (toques.current.size === 2 && pinca.current) {
      const [a, b] = [...toques.current.values()];
      mudarZoom(pinca.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinca.current.dist));
      return;
    }
    const k = escala();
    setDesloc((d) => prender({ x: d.x + (e.clientX - antes.x) * k, y: d.y + (e.clientY - antes.y) * k }, foto.img, zoom));
  }
  function aoSoltar(e: React.PointerEvent<HTMLCanvasElement>) {
    toques.current.delete(e.pointerId);
    if (toques.current.size < 2) pinca.current = null;
  }
  function aoTeclar(e: React.KeyboardEvent<HTMLCanvasElement>) {
    if (!foto) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        arquivo.current?.click();
      }
      return;
    }
    const passo = e.shiftKey ? 80 : 20;
    const mov: Record<string, Desloc> = { ArrowLeft: { x: -passo, y: 0 }, ArrowRight: { x: passo, y: 0 }, ArrowUp: { x: 0, y: -passo }, ArrowDown: { x: 0, y: passo } };
    if (mov[e.key]) {
      e.preventDefault();
      setDesloc((d) => prender({ x: d.x + mov[e.key].x, y: d.y + mov[e.key].y }, foto.img, zoom));
    } else if (e.key === '+' || e.key === '=') mudarZoom(zoom * 1.1);
    else if (e.key === '-') mudarZoom(zoom / 1.1);
  }

  async function gerarArquivo() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    desenhar(c.getContext('2d')!, true);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    if (!blob) throw new Error('falhou');
    return new File([blob], `cartaz-${slug(nome)}.png`, { type: 'image/png' });
  }

  async function baixar() {
    setGerando(true);
    try {
      const f = await gerarArquivo();
      const url = URL.createObjectURL(f);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setErro('Não consegui gerar a imagem. Tente de novo.');
    } finally {
      setGerando(false);
    }
  }

  async function compartilhar() {
    setGerando(true);
    try {
      const f = await gerarArquivo();
      await navigator.share({ files: [f], title: `Feliz aniversário, ${nome.trim()}!` });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErro('Não consegui compartilhar. Use "Baixar imagem".');
    } finally {
      setGerando(false);
    }
  }

  const pronto = !!foto && !!nome.trim();

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
      <div className="card flex flex-col gap-6 p-5 lg:p-6">
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 font-display text-[20px] font-semibold">Aniversariante</legend>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Componente</span>
            <select value={compId} onChange={(e) => escolherComponente(e.target.value)} className="input">
              <option value="">Escolha para preencher…</option>
              {componentes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                  {c.dia ? ` (${c.dia})` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Nome no cartaz</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} className="input" />
          </label>
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Subtítulo</span>
              <input value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} maxLength={40} placeholder="Instrumento" className="input" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Dia</span>
              <input value={data} onChange={(e) => setData(formatarData(e.target.value))} inputMode="numeric" placeholder="DD/MM" className="input tabular-nums" />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-display text-[20px] font-semibold">Modelo</legend>
          <div className="flex gap-3">
            {MODELOS.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={modelo === m.id}
                onClick={() => setModelo(m.id)}
                className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 p-1.5 text-sm font-semibold ${modelo === m.id ? 'border-brand text-brand-ink' : 'border-transparent text-ink-2 hover:bg-subtle'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.moldura} alt="" width={72} height={128} className="rounded-md bg-[#d9d9d9]" />
                {m.nome}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-display text-[20px] font-semibold">Foto</legend>
          <input ref={arquivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => abrirFoto(e.target.files?.[0])} />
          <button type="button" onClick={() => arquivo.current?.click()} className="btn-secondary inline-flex items-center justify-center gap-2 self-start">
            <IconImage size={18} />
            {foto ? 'Trocar foto' : 'Escolher foto'}
          </button>
          {foto && (
            <>
              <label className="flex items-center gap-3">
                <span className="text-sm font-semibold">Zoom</span>
                <input type="range" min={1} max={ZOOM_MAX} step={0.01} value={zoom} onChange={(e) => mudarZoom(Number(e.target.value))} className="flex-1 accent-brand" />
              </label>
              <p className="text-sm text-muted">Arraste a foto no cartaz para enquadrar o rosto. No celular, use dois dedos para aproximar.</p>
            </>
          )}
          <p className="text-sm text-muted">A foto fica só neste aparelho: nada é enviado para o sistema.</p>
        </fieldset>

        {erro && <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-3 text-sm font-medium text-warn">{erro}</p>}
      </div>

      <div className="order-first flex flex-col items-center gap-3 lg:sticky lg:top-6 lg:order-none">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          tabIndex={0}
          role="img"
          aria-label={foto ? 'Prévia do cartaz. Arraste ou use as setas para mover a foto, e + ou - para o zoom.' : 'Prévia do cartaz. Toque para escolher a foto.'}
          onPointerDown={aoPressionar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
          onKeyDown={aoTeclar}
          className={`aspect-[9/16] w-full max-w-[360px] touch-none rounded-xl shadow-pop outline-offset-4 select-none lg:h-[min(76vh,720px)] lg:w-auto lg:max-w-none ${foto ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
        />
        <div className="flex w-full max-w-[360px] flex-col gap-2 sm:flex-row lg:max-w-none">
          <button type="button" onClick={baixar} disabled={!pronto || gerando} className="btn-primary inline-flex flex-1 items-center justify-center gap-2 disabled:opacity-50">
            <IconDownload size={18} />Baixar imagem
          </button>
          {compartilhavel && (
            <button type="button" onClick={compartilhar} disabled={!pronto || gerando} className="btn-secondary inline-flex flex-1 items-center justify-center gap-2 disabled:opacity-50">
              <IconShare size={18} />Compartilhar
            </button>
          )}
        </div>
        {!pronto && <p className="text-sm text-muted">{!nome.trim() ? 'Preencha o nome' : 'Escolha a foto'} para baixar o cartaz.</p>}
      </div>
    </div>
  );
}
