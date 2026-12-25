import 'server-only';
import { cacheLife } from 'next/cache';
export { ehLinkYoutube, normalizarLink } from '@/lib/youtube-link';

export type Live = { id: string; titulo: string; url: string; data: string; inicio: string; duracao: string | null; capa: string | null };

const API = 'https://www.googleapis.com/youtube/v3';
const TZ = 'America/Sao_Paulo';

/** PT1H52M10S → 1:52:10 */
export function duracaoLegivel(iso: string | undefined) {
  const m = iso?.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [h, mi, s] = [m[1], m[2], m[3]].map((v) => Number(v ?? 0));
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(mi)}:${p(s)}` : `${mi}:${p(s)}`;
}

function dataLocal(iso: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

type ItensPlaylist = { items?: { contentDetails?: { videoId?: string } }[] };
type ItensVideo = {
  items?: {
    id: string;
    snippet?: { title?: string; thumbnails?: Record<string, { url?: string }> };
    contentDetails?: { duration?: string };
    liveStreamingDetails?: { actualStartTime?: string; actualEndTime?: string };
  }[];
};

/** Monta a lista a partir das respostas da API (separado para testar sem rede). */
export function extrairLives(videos: ItensVideo, limite = 3): Live[] {
  return (videos.items ?? [])
    .filter((v) => v.liveStreamingDetails?.actualStartTime && v.liveStreamingDetails.actualEndTime)
    .map((v) => {
      const inicio = v.liveStreamingDetails!.actualStartTime!;
      const t = v.snippet?.thumbnails ?? {};
      return {
        id: v.id,
        titulo: v.snippet?.title?.trim() || 'Transmissão ao vivo',
        url: `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`,
        data: dataLocal(inicio),
        inicio,
        duracao: duracaoLegivel(v.contentDetails?.duration),
        capa: t.medium?.url ?? t.default?.url ?? null,
      };
    })
    .sort((a, b) => b.inicio.localeCompare(a.inicio))
    .slice(0, limite);
}

async function pegar<T>(caminho: string, params: Record<string, string>, chave: string): Promise<T> {
  const u = new URL(`${API}/${caminho}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('key', chave);
  const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`YouTube respondeu ${r.status}`);
  return r.json() as Promise<T>;
}

/**
 * Últimas transmissões ao vivo já encerradas do canal (YOUTUBE_CHANNEL_ID).
 * Usa a playlist de envios do canal (3 unidades de cota por consulta) e guarda por 10 minutos.
 * Sem chave configurada, ou se o YouTube falhar, devolve null e a tela pede o link manual.
 */
export async function ultimasLives(): Promise<Live[] | null> {
  'use cache';
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  const chave = process.env.YOUTUBE_API_KEY;
  const canal = process.env.YOUTUBE_CHANNEL_ID;
  if (!chave || !canal || !/^UC[\w-]{22}$/.test(canal)) return null;
  try {
    // A playlist de envios de um canal UCxxxx é UUxxxx.
    const envios = `UU${canal.slice(2)}`;
    const lista = await pegar<ItensPlaylist>('playlistItems', { part: 'contentDetails', playlistId: envios, maxResults: '25' }, chave);
    const ids = (lista.items ?? []).map((i) => i.contentDetails?.videoId).filter((id): id is string => !!id);
    if (!ids.length) return [];
    const videos = await pegar<ItensVideo>('videos', { part: 'snippet,contentDetails,liveStreamingDetails', id: ids.join(',') }, chave);
    return extrairLives(videos);
  } catch (e) {
    console.error('Não foi possível buscar as lives do YouTube:', e instanceof Error ? e.message : e);
    return null;
  }
}
