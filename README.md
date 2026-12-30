# Sistema Canaã

Sistema da ADCR Sede, organizado em **funcionalidades**. Cada pessoa entra com a conta Google
e vê só as funcionalidades liberadas para ela.

| Funcionalidade | Rotas |
|---|---|
| **Repertório**: músicas tocadas nos cultos | `/repertorio/gestao-musicas` · `/repertorio/cadastro-apresentacoes` · `/repertorio/relatorio-geral` (**público**) |
| **Frequência** | em breve |

Rotas gerais: `/` (Início, com as funcionalidades liberadas), `/menu` (menu do celular) e
`/admin/usuarios` (usuários e acessos).

**Protótipo das telas** (atual e proposta, desktop e celular): [docs/prototipo](docs/prototipo/README.md).

**Protótipo de Tarefas** (quadros da Secretaria, Arquivistas e Maestros): [docs/prototipo-tarefas](docs/prototipo-tarefas/README.md).

### Permissões

- **Admin geral** (e-mails de `ADMIN_EMAILS`): acessa tudo e gerencia todos os usuários.
- **Admin de uma funcionalidade**: usa a funcionalidade e libera ou tira o acesso de outras pessoas a ela.
- **Membro**: usa a funcionalidade.
- Rotas marcadas como públicas abrem sem login.

### Organização do código

```
src/modulos/index.ts        registro das funcionalidades (nome, ícone, rotas, rotas públicas)
src/modulos/<id>/           schema do banco, consultas e ações de cada funcionalidade
src/app/(app)/<id>/         telas da funcionalidade
src/core/                   login, sessão, permissões e gestão de usuários
src/db/                     conexão e schema core (usuários e acessos)
```

**Banco:** um único PostgreSQL com um *schema* por funcionalidade: `core` (usuários e acessos),
`repertorio` e, depois, `frequencia`. As tabelas de cada funcionalidade ficam isoladas, e as
ligações entre elas continuam possíveis (ex.: quem cadastrou uma apresentação aponta para `core.usuarios`).

### Criar uma funcionalidade nova

1. `src/modulos/<id>/schema.ts` com `pgSchema('<id>')`, e uma linha em `src/db/schema.ts`.
2. Adicione `'<id>'` em `schemaFilter` no `drizzle.config.ts` e rode `npm run db:generate`.
3. Telas em `src/app/(app)/<id>/`, protegidas com `exigirModulo('<id>')`.
4. Registre a funcionalidade e as rotas em `src/modulos/index.ts` e o caminho no `matcher` de `src/proxy.ts`.

O menu, o Início, as abas do celular e a tela de usuários passam a mostrá-la sozinhos.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · PostgreSQL · Drizzle ORM · login Google (arctic + iron-session).

## Rodar localmente

Requisitos: Node 20.9+ e Docker.

```bash
cp .env.example .env          # preencha SESSION_SECRET (32+ caracteres)
docker compose up -d          # Postgres local na porta 5433
npm install
npm run db:setup              # migrações + músicas iniciais + admins gerais de ADMIN_EMAILS
npm run dev
```

Sem credenciais do Google, entre em desenvolvimento por `http://localhost:3000/api/auth/dev`
(só funciona com `DEV_LOGIN=true` e fora de produção). Ele entra com o primeiro e-mail de `ADMIN_EMAILS`;
para testar outro perfil, use `/api/auth/dev?email=outro@exemplo.com` (o e-mail precisa estar cadastrado).

### Mudou o schema?

Edite o `schema.ts` da funcionalidade (ou `src/db/core.ts`), rode `npm run db:generate` e depois `npm run db:setup`.
O arquivo de migração gerado em `drizzle/` vai para o repositório.

## Login com Google

1. Em [console.cloud.google.com](https://console.cloud.google.com) crie um projeto.
2. **APIs e serviços → Tela de consentimento OAuth**: tipo *Externo*, nome "Sistema Canaã".
3. **Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web**.
4. Em *URIs de redirecionamento autorizados* adicione:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://SEU-APP.onrender.com/api/auth/google/callback`
5. Copie o *Client ID* e o *Client secret* para as variáveis de ambiente.

## Deploy no Render

O arquivo `render.yaml` cria tudo de uma vez: **Render → New → Blueprint** e escolha este repositório.

- **Web service** (plano free): `npm run build`; ao iniciar, roda `db:setup` (migrações) e depois `next start`.
- **Postgres** (Basic-256mb, ~US$ 6/mês): sem acesso externo, só pela rede interna.
- O Render pede os valores de `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `ADMIN_EMAILS`.
- Opcional: `YOUTUBE_API_KEY` (YouTube Data API v3) e `YOUTUBE_CHANNEL_ID` (canal TV ADCR, começa com `UC`) fazem o registro do culto listar as 3 últimas lives do canal. Sem eles, ou se o YouTube não responder, o link da live é colado à mão. A consulta usa 3 unidades de cota e fica guardada por 10 minutos.
  O `SESSION_SECRET` é gerado automaticamente.

> O plano free do web service "dorme" depois de 15 minutos sem acesso; o primeiro acesso seguinte demora uns segundos.

## Segurança

Veja [SECURITY.md](SECURITY.md).
