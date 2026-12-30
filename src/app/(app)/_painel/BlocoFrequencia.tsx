import Link from 'next/link';
import { contar } from '@/modulos/frequencia/calculos';
import { registros, tresFaltasSeguidas, ultimosEncontros } from '@/modulos/frequencia/dados';
import { MESES_LONGOS, pct, rotuloTipo } from '@/modulos/frequencia/constantes';
import { br, diaSemana, hojeISO, somarMeses } from '@/lib/datas';
import { Bloco, Numero, Subtitulo } from './Bloco';

export async function BlocoFrequencia({ editor, nivel }: { editor: boolean; nivel?: string }) {
  const hoje = hojeISO();
  const inicioMes = `${hoje.slice(0, 7)}-01`;
  const inicioAnterior = somarMeses(inicioMes, -1);
  const [doMes, doAnterior, [ultimo], alerta] = await Promise.all([
    registros({ de: inicioMes, ate: hoje }),
    registros({ de: inicioAnterior, ate: somarMeses(hoje, -1) }),
    ultimosEncontros(1),
    tresFaltasSeguidas(),
  ]);
  const mes = contar(doMes);
  const antes = contar(doAnterior);
  const encontrosMes = new Set(doMes.map((r) => r.encontroId)).size;

  const links = [
    { href: '/frequencia/relatorio', rotulo: 'Relatório' },
    { href: '/frequencia/mes', rotulo: 'Grade do mês' },
  ];
  if (editor) links.unshift({ href: '/frequencia/chamada', rotulo: 'Registrar presença' });

  return (
    <Bloco titulo="Frequência" icone="check" nivel={nivel} links={links}>
      <div className="grid grid-cols-2 gap-4">
        <Numero valor={pct(mes.taxa)} rotulo={`presença em ${MESES_LONGOS[Number(hoje.slice(5, 7)) - 1]}${antes.taxa !== null && mes.taxa !== null ? ` (${Math.round(antes.taxa * 100)}% no mesmo trecho do mês passado)` : ''}`} />
        <Numero valor={encontrosMes} rotulo={encontrosMes === 1 ? 'encontro no mês' : 'encontros no mês'} />
      </div>
      {ultimo && (
        <div>
          <Subtitulo>Última chamada</Subtitulo>
          <Link href={editor ? `/frequencia/chamada?tipo=${ultimo.tipo}&data=${ultimo.data}` : `/frequencia/mes?mes=${ultimo.data.slice(0, 7)}`} className="flex items-center justify-between gap-3 rounded-xl bg-subtle px-4 py-3 hover:bg-subtle/70">
            <span>
              <span className="block font-semibold">
                {rotuloTipo(ultimo.tipo)} · {diaSemana(ultimo.data)}, {br(ultimo.data).slice(0, 5)}
              </span>
              <span className="text-sm text-muted">
                {ultimo.presentes} de {ultimo.total} presentes
              </span>
            </span>
            <span className="font-display text-[22px] font-semibold tabular-nums">{pct(ultimo.total ? ultimo.presentes / ultimo.total : null)}</span>
          </Link>
        </div>
      )}
      {alerta.length > 0 ? (
        <div>
          <Subtitulo>Três faltas seguidas</Subtitulo>
          <ul className="flex flex-col gap-1.5 text-[15px]">
            {alerta.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-3">
                <Link href={`/frequencia/pessoa?id=${a.id}`} className="font-semibold hover:underline">{a.nome}</Link>
                <span className="text-sm text-gold">desde {br(a.desde).slice(0, 5)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        // Sem ninguém no alerta, a linha some no celular para poupar espaço.
        <p className="hidden text-sm text-muted lg:block">Ninguém com três faltas sem justificativa seguidas.</p>
      )}
    </Bloco>
  );
}
