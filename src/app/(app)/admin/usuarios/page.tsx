import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { exigirGestor } from '@/core/auth';
import { listarUsuarios } from '@/core/usuarios';
import { removerUsuario } from '@/core/acoes/usuarios';
import { MODULOS, type ModuloId } from '@/modulos';
import { br, hojeISO } from '@/lib/datas';
import { Avatar } from '@/components/shell/SidebarNav';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { LiberarForm } from './LiberarForm';
import { SelectAcesso } from './SelectAcesso';

export const metadata: Metadata = { title: 'Usuários e acessos' };

function ultimoAcesso(d: Date | null) {
  if (!d) return 'Nunca entrou';
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
  return iso === hojeISO() ? 'Hoje' : br(iso);
}

async function Usuarios({ searchParams }: { searchParams: PageProps<'/admin/usuarios'>['searchParams'] }) {
  const eu = await exigirGestor();
  await io();
  const sp = await searchParams;
  const colunas = MODULOS.filter((m) => eu.gerencia.includes(m.id));
  const filtro = colunas.find((m) => m.id === sp.modulo)?.id as ModuloId | undefined;
  const todos = await listarUsuarios(eu.gerencia, eu.adminGeral);
  const lista = filtro ? todos.filter((u) => u.adminGeral || u.acessos[filtro]) : todos;
  const cols = `minmax(0,1fr) repeat(${colunas.length}, 150px) 130px 120px`;
  const conta = (m: ModuloId) => todos.filter((u) => u.adminGeral || u.acessos[m]).length;

  const aba = (href: string, rotulo: string, on: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={on ? 'true' : undefined}
      className={`flex h-10 flex-1 items-center justify-center rounded-lg px-3.5 text-sm lg:h-9 lg:flex-none ${on ? 'bg-white font-semibold shadow-[0_1px_2px_rgba(18,24,38,.08)]' : 'text-[#3b4354]'}`}
    >
      {rotulo}
    </Link>
  );

  return (
    <Pagina>
      <PageHeader
        secao="Administração"
        icone="users"
        titulo="Usuários e acessos"
        tituloCurto="Usuários"
        subtitulo={
          eu.adminGeral
            ? 'Cada pessoa entra com o Google e vê só as funcionalidades liberadas aqui. Nome e foto vêm da conta Google no primeiro acesso.'
            : `Você gerencia quem usa ${colunas.map((c) => c.nome).join(' e ')}.`
        }
      />
      <Conteudo>
        <Link href="/menu" className="link text-[15px] lg:hidden">‹ Menu</Link>
        <LiberarForm modulos={colunas.map((m, i) => ({ id: m.id, nome: m.nome, padrao: i === 0 ? 'MEMBRO' : 'NENHUM' }))} />

        <section className="flex flex-col gap-2 lg:card lg:gap-0 lg:overflow-hidden">
          {colunas.length > 1 && (
            <div className="lg:border-b lg:border-line lg:p-4">
              <nav aria-label="Filtrar por funcionalidade" className="flex rounded-[10px] bg-[#e9ecf3] p-1 lg:inline-flex lg:bg-[#f1f3f8]">
                {aba('/admin/usuarios', `Todos · ${todos.length}`, !filtro)}
                {colunas.map((m) => aba(`/admin/usuarios?modulo=${m.id}`, `${m.nome} · ${conta(m.id)}`, filtro === m.id))}
              </nav>
            </div>
          )}
          <div className="lg:overflow-x-auto">
            <ul className="flex flex-col gap-2 lg:min-w-[760px] lg:gap-0">
              <li aria-hidden="true" style={{ gridTemplateColumns: cols }} className="hidden gap-3 border-b border-line bg-[#f8f9fc] px-4 py-3 text-xs font-semibold tracking-wide text-muted uppercase lg:grid">
                <span>Usuário</span>
                {colunas.map((m) => <span key={m.id}>{m.nome}</span>)}
                <span>Último acesso</span>
                <span className="text-right">Ações</span>
              </li>
              {lista.map((u) => {
                const souEu = u.id === eu.id;
                const fixo = souEu || u.adminGeral;
                return (
                  <li key={u.id} style={{ ['--cols' as string]: cols }} className="card flex flex-col gap-3 p-3.5 lg:grid lg:grid-cols-(--cols) lg:items-center lg:gap-3 lg:rounded-none lg:border-0 lg:border-b lg:border-line-soft lg:px-4 lg:py-3 lg:last:border-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar nome={u.nome} email={u.email} foto={u.foto} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-semibold ${u.nome ? '' : 'text-muted'}`}>{u.nome || 'Aguardando primeiro acesso'}</span>
                          {u.adminGeral && <span className="rounded-full bg-night px-2 py-0.5 text-xs font-semibold text-white">Admin geral</span>}
                        </div>
                        <div className="truncate text-[13px] text-muted lg:text-sm">{u.email}</div>
                        <div className="mt-1 text-xs text-muted lg:hidden">Último acesso: {ultimoAcesso(u.ultimoAcesso)}</div>
                      </div>
                      <div className="shrink-0 lg:hidden">
                        {souEu ? <span className="px-2 text-sm text-muted">Você</span> : null}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 lg:contents">
                      {colunas.map((m) => (
                        <div key={m.id} className="flex flex-col gap-1 lg:block">
                          <span className="text-xs font-semibold text-muted lg:hidden">{m.nome}</span>
                          {fixo ? (
                            <span className="text-sm text-muted">{u.adminGeral ? 'Todas' : u.acessos[m.id] === 'ADMIN' ? 'Admin' : u.acessos[m.id] ? 'Membro' : 'Sem acesso'}</span>
                          ) : (
                            <SelectAcesso id={u.id} modulo={m.id} valor={u.acessos[m.id] ?? 'NENHUM'} rotulo={`Acesso de ${u.nome || u.email} a ${m.nome}`} />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="hidden text-sm text-muted lg:block">{ultimoAcesso(u.ultimoAcesso)}</div>
                    <div className="flex justify-end">
                      {souEu ? (
                        <span className="hidden px-2 text-sm text-muted lg:inline">Você</span>
                      ) : fixo ? null : (
                        <form action={removerUsuario}>
                          <input type="hidden" name="id" value={u.id} />
                          <BotaoConfirmar
                            mensagem={eu.adminGeral ? `Remover ${u.email}? A pessoa não vai mais conseguir entrar.` : `Tirar os acessos de ${u.email} às funcionalidades que você gerencia?`}
                            className="h-9 cursor-pointer rounded-lg border border-field bg-white px-3.5 text-sm text-warn hover:bg-warn-soft"
                          >
                            Remover
                          </BotaoConfirmar>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="px-1 py-2 text-sm text-muted lg:border-t lg:border-line lg:px-4 lg:py-3.5">
            Mudanças de acesso valem no próximo clique da pessoa, sem precisar sair e entrar de novo.
          </p>
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/admin/usuarios'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Usuarios searchParams={props.searchParams} />
    </Suspense>
  );
}
