import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { ROTULO_NIVEL, exigirUsuario, papelNo, podeEditar } from '@/core/auth';
import { MODULOS, buscarModulo, type ModuloId } from '@/modulos';
import { BlocoRepertorio } from './_painel/BlocoRepertorio';
import { BlocoComponentes } from './_painel/BlocoComponentes';
import { BlocoAniversarios } from './_painel/BlocoAniversarios';
import { BlocoFrequencia } from './_painel/BlocoFrequencia';
import { BlocoPatrimonio } from './_painel/BlocoPatrimonio';
import { BlocoTarefas } from './_painel/BlocoTarefas';
import { SkeletonBloco } from './_painel/Bloco';
import { IconAlert, IconUsers } from '@/components/icons';
import { Icone } from '@/components/Icone';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { montarMenu } from '@/components/shell/menu';

export const metadata: Metadata = { title: 'Início' };

function primeiroNome(nome: string | null, email: string) {
  return (nome || email.split('@')[0]).split(/\s+/)[0];
}

const BLOCOS: Partial<Record<ModuloId, (p: { editor: boolean; nivel?: string }) => Promise<React.ReactNode>>> = {
  repertorio: BlocoRepertorio,
  componentes: BlocoComponentes,
  aniversarios: BlocoAniversarios,
  frequencia: BlocoFrequencia,
  patrimonio: BlocoPatrimonio,
};

function dataPorExtenso() {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}

async function Inicio({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const u = await exigirUsuario();
  await io();
  const semAcesso = buscarModulo(String((await searchParams)['sem-acesso'] ?? ''));
  const menu = montarMenu(u);
  const liberados = MODULOS.filter((m) => papelNo(u, m.id) && !('emBreve' in m && m.emBreve));
  const emBreve = MODULOS.filter((m) => 'emBreve' in m && m.emBreve);

  return (
    <Pagina>
      <PageHeader secao="Sistema Canaã" titulo={`Olá, ${primeiroNome(u.nome, u.email)}`} tituloCurto="Início" subtitulo={`${dataPorExtenso().replace(/^./, (l) => l.toUpperCase())}. O resumo do que você acompanha no sistema.`} />
      <Conteudo>
        {semAcesso && (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-warn-soft px-3.5 py-3 text-sm text-warn">
            <IconAlert size={18} className="mt-px shrink-0" />
            {papelNo(u, semAcesso.id as ModuloId)
              ? `Essa tela de ${semAcesso.nome} é para editores. Seu acesso é de leitura; peça ao admin geral se precisar editar.`
              : `Você não tem acesso a ${semAcesso.nome}. Peça ao admin geral para liberar.`}
          </p>
        )}

        {!liberados.length && (
          <div className="card p-6 text-[15px] leading-relaxed text-muted">
            Seu e-mail está cadastrado, mas ainda não tem nenhuma funcionalidade liberada. Peça a um administrador para liberar o seu acesso.
          </div>
        )}

        <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5 2xl:grid-cols-3">
          {liberados.some((m) => 'grupo' in m) && (
            <Suspense fallback={<SkeletonBloco className="lg:col-span-2" />}>
              <BlocoTarefas u={u} />
            </Suspense>
          )}
          {liberados.map((m) => {
            const B = BLOCOS[m.id];
            const nivel = u.adminGeral ? undefined : ROTULO_NIVEL[papelNo(u, m.id)!];
            return B ? (
              <Suspense key={m.id} fallback={<SkeletonBloco className={m.id === 'repertorio' ? 'lg:col-span-2' : ''} />}>
                <B editor={podeEditar(u, m.id)} nivel={nivel} />
              </Suspense>
            ) : null;
          })}
          {emBreve.map((m) => (
            <section key={m.id} className="flex flex-col gap-2 rounded-[14px] border border-dashed border-field bg-subtle/50 p-5 lg:p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-muted"><Icone id={m.icone} size={20} /></span>
                <h2 className="flex-1 font-display text-[22px] font-semibold text-ink-2">{m.nome}</h2>
                <span className="chip bg-subtle!">Em breve</span>
              </div>
              <p className="text-[15px] text-muted">{m.descricao}. Quando lançar, aparece aqui com os números.</p>
            </section>
          ))}
        </div>

        {menu.gestor && (
          <section className="card flex flex-wrap items-center gap-4 px-5 py-4 lg:px-6 lg:py-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-subtle text-ink-2"><IconUsers size={22} /></span>
            <div className="flex-[1_1_220px]">
              <h2 className="text-[17px] font-semibold">Usuários e acessos</h2>
              <div className="text-sm text-muted">Libere ou tire o acesso das pessoas às funcionalidades.</div>
            </div>
            <Link href="/admin/usuarios" className="btn-secondary">Gerenciar</Link>
          </section>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Inicio searchParams={props.searchParams} />
    </Suspense>
  );
}
