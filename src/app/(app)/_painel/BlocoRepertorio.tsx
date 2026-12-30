import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { apresentacoes, db } from '@/db';
import { haMaisTempoSemTocar, indicadores, maisTocadas, ultimasApresentacoes } from '@/modulos/repertorio/dados';
import { rotuloCulto } from '@/modulos/repertorio/cultos';
import { br, diaSemana, haQuanto, hojeISO } from '@/lib/datas';
import { Bloco, Barras, Numero, Subtitulo } from './Bloco';
import { Detalhes } from './Detalhes';

/** Último domingo até hoje (hoje, se for domingo). */
function ultimoDomingo(hoje: string) {
  const [a, m, d] = hoje.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - dt.getUTCDay());
  return dt.toISOString().slice(0, 10);
}

export async function BlocoRepertorio({ editor, nivel }: { editor: boolean; nivel?: string }) {
  const hoje = hojeISO();
  const ano = hoje.slice(0, 4);
  const domingo = ultimoDomingo(hoje);
  const [n, [ultimo], top, esquecidas, [registrado]] = await Promise.all([
    indicadores({ de: `${ano}-01-01` }),
    ultimasApresentacoes(1),
    maisTocadas({ de: `${ano}-01-01` }, 5),
    haMaisTempoSemTocar(3),
    db.select({ id: apresentacoes.id }).from(apresentacoes).where(and(eq(apresentacoes.data, domingo), eq(apresentacoes.tipoCulto, 'DOMINGO'))).limit(1),
  ]);
  const media = n.cultos ? (n.execucoes / n.cultos).toFixed(1).replace('.', ',') : '—';

  return (
    <Bloco
      titulo="Repertório"
      icone="music"
      nivel={nivel}
      className="lg:col-span-2"
      links={[
        { href: '/repertorio/relatorio-geral', rotulo: 'Relatório' },
        { href: '/repertorio/gestao-musicas', rotulo: 'Músicas' },
      ]}
    >
      {editor &&
        (registrado ? (
          <p className="rounded-xl bg-ok-soft px-4 py-3 text-[15px] text-ok">✓ O culto de domingo, {br(domingo).slice(0, 5)}, já está registrado.</p>
        ) : (
          <Link href="/repertorio/cadastro-apresentacoes" className="flex items-center justify-between gap-3 rounded-xl bg-brand px-4 py-3 text-white hover:bg-brand-dark lg:py-3.5">
            <span>
              <span className="block text-[17px] font-semibold">Registrar o culto de {br(domingo).slice(0, 5)}</span>
              <span className="text-sm opacity-85">O culto de domingo ainda não foi registrado.</span>
            </span>
            <span aria-hidden="true" className="text-xl">→</span>
          </Link>
        ))}

      <div className="grid grid-cols-3 gap-4">
        <Numero valor={n.cultos} rotulo={`cultos em ${ano}`} />
        <Numero valor={n.distintas} rotulo={`de ${n.catalogo} músicas tocadas`} />
        <Numero valor={media} rotulo="músicas por culto" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
        <div>
          <Subtitulo>Último culto</Subtitulo>
          {ultimo ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted">
                {diaSemana(ultimo.data)}, {br(ultimo.data)} · {rotuloCulto(ultimo.tipoCulto, ultimo.tipoCultoOutro)}
                {ultimo.linkLive && <> · <a href={ultimo.linkLive} target="_blank" rel="noopener noreferrer" className="link">ver live</a></>}
              </p>
              <ol className="flex flex-col gap-1">
                {ultimo.musicas.map((m, i) => (
                  <li key={m.id} className="flex gap-2.5 font-display text-[17px]">
                    <span className="w-5 shrink-0 text-right font-sans text-sm leading-[1.6] font-semibold text-gold">{i + 1}</span>
                    {m.nome}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="text-sm text-muted">Nenhum culto registrado ainda.</p>
          )}
        </div>
        <Detalhes rotulo="Ver mais tocadas e para variar">
          <div>
            <Subtitulo>Mais tocadas em {ano}</Subtitulo>
            {top.length ? <Barras itens={top.map((t) => ({ rotulo: t.nome, valor: t.vezes }))} /> : <p className="text-sm text-muted">Sem registros neste ano.</p>}
          </div>
          {esquecidas.length > 0 && (
            <div>
              <Subtitulo>Para variar</Subtitulo>
              <ul className="flex flex-col gap-1 text-[15px]">
                {esquecidas.map((m) => (
                  <li key={m.id} className="flex justify-between gap-3">
                    <span className="truncate">{m.nome}</span>
                    <span className="shrink-0 text-sm text-gold">{m.ultima ? haQuanto(m.ultima) : 'nunca tocada'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Detalhes>
      </div>
    </Bloco>
  );
}
