# Segurança

Encontrou uma vulnerabilidade? **Não abra uma issue pública.** Use a aba
*Security → Report a vulnerability* deste repositório para avisar em particular.

## Como o sistema se protege

- **Sem segredos no código.** Credenciais ficam só nas variáveis de ambiente do Render.
  O repositório traz apenas `.env.example`, sem valores.
- **Login só com Google** e só para e-mails autorizados por um admin. Sem senhas guardadas.
- **Sessão em cookie criptografado** (iron-session), `HttpOnly`, `Secure`, `SameSite=Lax`, 30 dias.
  O acesso é conferido no banco a cada pedido: remover um membro corta o acesso na hora.
- **OAuth com `state` e PKCE** contra CSRF e interceptação do código de autorização.
- **Server Actions** com checagem de origem do Next.js e validação de todos os campos (zod).
- **Limite de tentativas** por IP no login e nas gravações.
- **Cabeçalhos de segurança:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`,
  `Referrer-Policy`, `Permissions-Policy`, COOP/CORP.
- **Banco sem acesso externo** (`ipAllowList: []`): só o app conversa com ele, pela rede interna do Render.
- **Consultas parametrizadas** (Drizzle) contra SQL injection; exportação CSV protegida contra injeção de fórmulas.
- **Dependabot, CodeQL e `npm audit`** no CI.
