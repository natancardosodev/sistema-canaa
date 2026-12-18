# Repertório Canaã

Registro das músicas tocadas pela banda nos cultos, com histórico e relatório.

| Rota | Acesso | O que faz |
|---|---|---|
| `/gestao-musicas` | membros | Catálogo: número e nome de cada música |
| `/cadastro-apresentacoes` | membros | Registra data, tipo do culto, músicas (em ordem), link da live e observações |
| `/relatorio-geral` | **público** | Mais tocadas, há mais tempo sem tocar e pesquisa por data, música ou tipo de culto |
| `/membros` | admin | Lista de e-mails Google autorizados |

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · PostgreSQL · Drizzle ORM · login Google (arctic + iron-session).

## Rodar localmente

Requisitos: Node 20.9+ e Docker.

```bash
cp .env.example .env          # preencha SESSION_SECRET (32+ caracteres)
docker compose up -d          # Postgres local na porta 5433
npm install
npm run db:setup              # migrações + músicas iniciais + admins de ADMIN_EMAILS
npm run dev
```

Sem credenciais do Google, entre em desenvolvimento por `http://localhost:3000/api/auth/dev`
(só funciona com `DEV_LOGIN=true` e fora de produção). Ele entra com o primeiro e-mail de `ADMIN_EMAILS`.

### Mudou o schema?

Edite `src/db/schema.ts`, rode `npm run db:generate` e depois `npm run db:setup`.
O arquivo de migração gerado em `drizzle/` vai para o repositório.

## Login com Google

1. Em [console.cloud.google.com](https://console.cloud.google.com) crie um projeto.
2. **APIs e serviços → Tela de consentimento OAuth**: tipo *Externo*, nome "Repertório Canaã".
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
  O `SESSION_SECRET` é gerado automaticamente.

> O plano free do web service "dorme" depois de 15 minutos sem acesso; o primeiro acesso seguinte demora uns segundos.

## Segurança

Veja [SECURITY.md](SECURITY.md).
