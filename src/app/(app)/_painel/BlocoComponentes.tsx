import Link from 'next/link';
import { ativosPorNaipe, indicadoresComponentes } from '@/modulos/componentes/dados';
import { NAIPES, naipeDe } from '@/modulos/componentes/constantes';
import { Bloco, Barras, Numero, Subtitulo } from './Bloco';
import { Detalhes } from './Detalhes';

export async function BlocoComponentes({ editor, nivel }: { editor: boolean; nivel?: string }) {
  const [n, naipes] = await Promise.all([indicadoresComponentes(), ativosPorNaipe()]);
  const porNaipe = NAIPES.map((g) => ({ rotulo: g.naipe, valor: naipes.filter((x) => naipeDe(x.instrumento) === g.naipe).reduce((s, x) => s + x.total, 0) })).filter((x) => x.valor > 0);

  return (
    <Bloco
      titulo="Componentes"
      icone="users"
      nivel={nivel}
      links={[
        { href: '/componentes/cadastro', rotulo: 'Cadastro' },
        { href: '/componentes/relatorio', rotulo: 'Relatório' },
      ]}
    >
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-4">
          <Numero valor={n.ativos} rotulo="ativos" />
          <Numero valor={n.entraramNoAno} rotulo={`entraram em ${n.ano}`} />
        </div>
        <p className="text-sm text-ink-2">
          {[
            [n.integrantes, 'integrante', 'integrantes'],
            [n.alunos, 'aluno', 'alunos'],
            [n.maestros, 'maestro', 'maestros'],
          ]
            .filter(([q]) => Number(q) > 0)
            .map(([q, um, varios]) => `${q} ${q === 1 ? um : varios}`)
            .join(', ')}
        </p>
      </div>
      {editor && n.incompletos > 0 && (
        <Link href="/componentes/cadastro" className="rounded-xl bg-subtle px-4 py-3 text-[15px] text-ink-2 hover:bg-subtle/70">
          <strong className="text-gold">{n.incompletos} {n.incompletos === 1 ? 'cadastro incompleto' : 'cadastros incompletos'}</strong>: sem nascimento ou telefone.
        </Link>
      )}
      {porNaipe.length > 0 && (
        <Detalhes rotulo="Ver por naipe">
          <div>
            <Subtitulo>Por naipe (instrumento principal)</Subtitulo>
            <Barras itens={porNaipe} />
          </div>
        </Detalhes>
      )}
    </Bloco>
  );
}
