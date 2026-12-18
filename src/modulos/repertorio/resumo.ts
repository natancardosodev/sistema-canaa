import 'server-only';
import { desc } from 'drizzle-orm';
import { apresentacoes, db } from '@/db';
import { hojeISO } from '@/lib/datas';
import { indicadores } from './dados';

export async function resumoRepertorio() {
  const ano = hojeISO().slice(0, 4);
  const [{ cultos }, [ultima]] = await Promise.all([
    indicadores({ de: `${ano}-01-01` }),
    db.select({ data: apresentacoes.data }).from(apresentacoes).orderBy(desc(apresentacoes.data)).limit(1),
  ]);
  return [
    { valor: String(cultos), rotulo: 'cultos este ano' },
    { valor: ultima ? `${ultima.data.slice(8, 10)}/${ultima.data.slice(5, 7)}` : '—', rotulo: 'último registro' },
  ];
}
