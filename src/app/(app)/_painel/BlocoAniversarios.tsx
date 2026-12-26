import Link from 'next/link';
import { listarAniversariantes } from '@/modulos/aniversarios/dados';
import { IconImage } from '@/components/icons';
import { Bloco } from './Bloco';

const quando = (d: number) => (d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`);
const dd = (n: number) => String(n).padStart(2, '0');

export async function BlocoAniversarios({ editor, nivel }: { editor: boolean; nivel?: string }) {
  const proximos = (await listarAniversariantes(editor)).filter((a) => a.emDias < 30).sort((a, b) => a.emDias - b.emDias);

  return (
    <Bloco
      titulo="Aniversários"
      icone="cake"
      nivel={nivel}
      links={[
        { href: '/aniversarios/lista', rotulo: 'Todos os meses' },
        { href: '/aniversarios/cartaz', rotulo: 'Gerar cartaz' },
      ]}
    >
      {proximos.length ? (
        <ul className="flex flex-col divide-y divide-line-soft">
          {proximos.slice(0, 6).map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5 first:pt-0">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.nome}</p>
                <p className="text-sm text-muted">
                  <span className={a.emDias <= 6 ? 'font-semibold text-gold' : ''}>
                    {dd(a.dia)}/{dd(a.mes)}, {quando(a.emDias)}
                  </span>
                  {a.instrumento && ` · ${a.instrumento}`}
                  {a.idade !== null && ` · ${a.idade} anos`}
                </p>
              </div>
              {a.emDias <= 6 && (
                <Link href={`/aniversarios/cartaz?id=${a.id}`} aria-label={`Gerar cartaz de ${a.nome}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-soft text-brand-ink hover:bg-brand hover:text-white">
                  <IconImage size={20} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-muted">Nenhum aniversário de componentes ativos nos próximos 30 dias.</p>
      )}
      {proximos.length > 6 && <p className="-mt-2 text-sm text-muted">E mais {proximos.length - 6} até o fim do mês que vem.</p>}
    </Bloco>
  );
}
