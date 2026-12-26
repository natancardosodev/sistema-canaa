import 'server-only';
import { and, ne, sql } from 'drizzle-orm';
import { componenteInstrumentos as ci, componentes as c, db } from '@/db';
import { hojeISO } from '@/lib/datas';

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export type Aniversariante = {
  id: number;
  nome: string;
  instrumento: string | null;
  dia: number;
  mes: number; // 1 a 12
  /** Dias até o próximo aniversário (0 = hoje). */
  emDias: number;
  /** Já passou neste mês. */
  passou: boolean;
  /** Idade que faz (ou fez, se já passou) neste aniversário; só para editores. */
  idade: number | null;
};

/** Componentes ativos com data de nascimento, em ordem de mês (a partir do atual) e dia. */
export async function listarAniversariantes(pessoais: boolean) {
  const linhas = await db
    .select({
      id: c.id,
      nome: sql<string>`coalesce(${c.nomeCurto}, ${c.nome})`,
      nascimento: c.nascimento,
      instrumento: sql<string | null>`(select ${ci.instrumento} from ${ci} where ${ci.componenteId} = ${c.id} order by ${ci.principal} desc limit 1)`,
    })
    .from(c)
    .where(and(ne(c.situacao, 'AFASTADO'), sql`${c.nascimento} is not null`));

  const hoje = hojeISO();
  const [anoHoje, mesHoje, diaHoje] = hoje.split('-').map(Number);
  const tHoje = Date.UTC(anoHoje, mesHoje - 1, diaHoje);

  const lista: Aniversariante[] = linhas.map((l) => {
    const [ano, mes, dia] = l.nascimento!.split('-').map(Number);
    const passou = mes === mesHoje && dia < diaHoje;
    // Ano em que cai o aniversário mostrado: meses antes do atual já são do ano que vem.
    const anoAlvo = mes < mesHoje ? anoHoje + 1 : anoHoje;
    const proximoAno = mes < mesHoje || passou ? anoHoje + 1 : anoHoje;
    // 29/02 em ano comum conta como 01/03.
    const proximo = Date.UTC(proximoAno, mes - 1, dia);
    return {
      id: l.id,
      nome: l.nome,
      instrumento: l.instrumento,
      dia,
      mes,
      emDias: Math.round((proximo - tHoje) / 86_400_000),
      passou,
      idade: pessoais ? anoAlvo - ano : null,
    };
  });
  const ordem = (a: Aniversariante) => ((a.mes - mesHoje + 12) % 12) * 100 + a.dia;
  return lista.sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export async function contarAtivosSemNascimento() {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(c)
    .where(and(ne(c.situacao, 'AFASTADO'), sql`${c.nascimento} is null`));
  return r.n;
}

/** Ativos para o cartaz: nome curto, instrumento principal e dia/mês do aniversário (se houver). */
export async function componentesParaCartaz() {
  return db
    .select({
      id: c.id,
      nome: sql<string>`coalesce(${c.nomeCurto}, ${c.nome})`,
      instrumento: sql<string | null>`(select ${ci.instrumento} from ${ci} where ${ci.componenteId} = ${c.id} order by ${ci.principal} desc limit 1)`,
      dia: sql<string | null>`to_char(${c.nascimento}, 'DD/MM')`,
    })
    .from(c)
    .where(ne(c.situacao, 'AFASTADO'))
    .orderBy(sql`2`);
}
