import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { exigirAdminGeral } from '@/core/auth';
import { listarUsuarios } from '@/core/usuarios';
import { MODULOS } from '@/modulos';
import { br, hojeISO } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { LiberarForm } from './LiberarForm';
import { ListaAcessos } from './ListaAcessos';

export const metadata: Metadata = { title: 'Usuários e acessos' };

function ultimoAcesso(d: Date | null) {
  if (!d) return 'Nunca entrou';
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
  return iso === hojeISO() ? 'Hoje' : br(iso);
}

const NIVEIS = [
  { nome: 'Leitor', faz: 'Vê as listas e os relatórios. Não vê dados pessoais (documentos, endereço, contatos).' },
  { nome: 'Editor', faz: 'Vê tudo, inclusive dados pessoais, e pode adicionar e editar.' },
  { nome: 'Admin geral', faz: 'Pode tudo em todas as funcionalidades, inclusive excluir e gerenciar estes acessos.' },
];

async function Usuarios() {
  const eu = await exigirAdminGeral();
  await io();
  const modulos = MODULOS.map((m) => ({ id: m.id, nome: m.nome, emBreve: 'emBreve' in m && m.emBreve === true }));
  const pessoas = (await listarUsuarios()).map((u) => ({ ...u, ultimoAcesso: ultimoAcesso(u.ultimoAcesso) }));

  return (
    <Pagina>
      <PageHeader
        secao="Administração"
        icone="users"
        titulo="Usuários e acessos"
        tituloCurto="Usuários"
        subtitulo="Cada pessoa entra com a conta Google e vê só as funcionalidades liberadas aqui."
      />
      <Conteudo>
        <Link href="/menu" className="link text-[15px] lg:hidden">‹ Menu</Link>

        <section aria-labelledby="niveis" className="flex flex-col gap-2">
          <h2 id="niveis" className="sr-only">Níveis de acesso</h2>
          <dl className="grid gap-2 sm:grid-cols-3">
            {NIVEIS.map((n) => (
              <div key={n.nome} className="rounded-xl border border-line bg-surface px-4 py-3">
                <dt className="font-semibold">{n.nome}</dt>
                <dd className="text-sm text-muted">{n.faz}</dd>
              </div>
            ))}
          </dl>
        </section>

        <LiberarForm modulos={modulos} />
        <ListaAcessos pessoas={pessoas} modulos={modulos} euId={eu.id} />
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Usuarios />
    </Suspense>
  );
}
