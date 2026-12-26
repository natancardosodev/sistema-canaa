import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { ROTULO_NIVEL, exigirUsuario, papelNo } from '@/core/auth';
import { MODULOS, buscarModulo, type ModuloId, type Rota } from '@/modulos';
import { RESUMOS } from '@/modulos/resumos';
import { IconAlert, IconArrow, IconUsers } from '@/components/icons';
import { Icone } from '@/components/Icone';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { montarMenu } from '@/components/shell/menu';

export const metadata: Metadata = { title: 'Início' };

function primeiroNome(nome: string | null, email: string) {
  return (nome || email.split('@')[0]).split(/\s+/)[0];
}

async function Resumo({ id }: { id: keyof typeof RESUMOS }) {
  const itens = (await RESUMOS[id]?.()) ?? [];
  if (!itens.length) return null;
  return (
    <div className="flex flex-wrap gap-6">
      {itens.map((i) => (
        <div key={i.rotulo}>
          <div className="font-display text-[26px] font-semibold">{i.valor}</div>
          <div className="text-[13px] text-muted">{i.rotulo}</div>
        </div>
      ))}
    </div>
  );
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
      <PageHeader secao="Sistema Canaã" titulo={`Olá, ${primeiroNome(u.nome, u.email)}`} tituloCurto="Início" subtitulo="Estas são as funcionalidades liberadas para você." />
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

        <div className="flex flex-wrap items-stretch gap-4 lg:gap-5">
          {liberados.map((m) => (
            <section key={m.id} className="card flex flex-[1_1_320px] flex-col gap-4 p-5 lg:p-6">
              <div className="flex items-center gap-3.5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white"><Icone id={m.icone} size={24} /></span>
                <div className="flex-1">
                  <h2 className="font-display text-[22px] font-semibold">{m.nome}</h2>
                  <div className="text-sm text-muted">{m.descricao}</div>
                </div>
                <span className={`chip ${papelNo(u, m.id) === 'LEITOR' ? '' : 'bg-brand-soft! text-brand-ink!'}`}>{ROTULO_NIVEL[papelNo(u, m.id)!]}</span>
              </div>
              <Suspense fallback={<div className="h-[58px] animate-pulse rounded-lg bg-ground" />}>
                <Resumo id={m.id} />
              </Suspense>
              <nav aria-label={`Rotas de ${m.nome}`} className="mt-1 flex flex-col">
                {(m.rotas as readonly Rota[]).map((r) => (
                  <Link key={r.href} href={r.href} className="flex items-center justify-between gap-3 border-t border-line-soft px-1 py-3.5 text-[15px] font-medium text-ink hover:text-link">
                    <span>
                      {r.rotulo}
                      {r.publica && <span className="ml-2 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">público</span>}
                    </span>
                    <IconArrow size={18} className="text-muted" />
                  </Link>
                ))}
              </nav>
            </section>
          ))}
          {emBreve.map((m) => (
            <section key={m.id} className="flex flex-[1_1_320px] flex-col gap-4 rounded-[14px] border border-dashed border-field bg-subtle/50 p-5 lg:p-6">
              <div className="flex items-center gap-3.5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-subtle text-muted"><Icone id={m.icone} size={24} /></span>
                <div className="flex-1">
                  <h2 className="font-display text-[22px] font-semibold text-ink-2">{m.nome}</h2>
                  <div className="text-sm text-muted">{m.descricao}</div>
                </div>
                <span className="chip bg-subtle!">Em breve</span>
              </div>
              <p className="text-[15px] leading-relaxed text-muted">Próxima funcionalidade do sistema. Quando lançar, aparece aqui e no menu para quem tiver acesso liberado.</p>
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
