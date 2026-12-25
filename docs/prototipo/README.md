# Protótipo das telas

Cópia versionada do protótipo interativo do Sistema Canaã: um canvas com as telas em desktop e celular.

**Abrir o protótipo:** https://claude.ai/artifact/MpCRDeUWMiyS4d1eviSG53
(abre só para quem tem acesso ao artefato).

Os arquivos `.dc.html` foram feitos para o canvas e dependem do runtime dele (`support.js`).
Abertos direto no navegador, eles não funcionam: servem como referência de layout, textos e
comportamento. O arquivo `canvas.json` guarda a posição e o título de cada tela.

## Páginas do canvas

**Atual**: como o sistema está hoje.

| Tela | Desktop | Celular |
|---|---|---|
| Entrar | | `MobileLogin.dc.html` |
| Início | `Main.dc.html` | `MobileInicio.dc.html` |
| Gestão de músicas | `Musicas.dc.html` | `MobileMusicas.dc.html` |
| Cadastro de apresentações | `Cadastro.dc.html` | `MobileCadastro.dc.html` |
| Relatório geral | `Relatorio.dc.html` | `MobileRelatorio.dc.html` |
| Usuários e acessos | `Usuarios.dc.html` | |
| Menu | `SidebarDesktop.dc.html` | `MobileMenu.dc.html`, `AbasMobile.dc.html` |

**Proposta**: a nova versão, que está sendo implementada.

| Tela | Arquivo |
|---|---|
| Início (desktop) | `PropostaInicio.dc.html` |
| Início (celular) | `PropostaMobileInicio.dc.html` |
| Registrar culto | `PropostaMobileRegistrar.dc.html` |
| Músicas | `PropostaMobileMusicas.dc.html` |
| Relatório | `PropostaMobileRelatorio.dc.html` |
| Menu | `PropostaMobileMenu.dc.html` |

## O que muda na proposta

1. O Início abre com a tarefa principal, que é registrar o culto, e mostra o último culto como uma ordem numerada.
2. Novo visual: Source Serif 4 nos títulos e nomes de músicas, e Source Sans 3 no resto. Músicas há muito tempo sem tocar aparecem como sugestão, em dourado.
3. Modo escuro: segue o aparelho por padrão. Para trocar, use o botão da conta ou o Menu, com as opções Igual ao aparelho, Claro e Escuro.
4. Registrar culto:
   - A data vem em atalhos ("Outra data" abre o calendário e avisa quando o dia não é domingo).
   - As músicas são buscadas ao vivo por nome ou número. A lista começa vazia e a ordem muda arrastando cada música.
   - A live é obrigatória: escolha uma das 3 últimas transmissões do canal TV ADCR ou cole outro link do YouTube.
5. Músicas:
   - A lista carrega mais conforme você rola.
   - Cada música pode ser inativada ou reativada, com opção de desfazer.
   - O modo "Reorganizar a numeração" muda o número das músicas.
6. Relatório:
   - Cultos registrados comparados com o período anterior.
   - Variedade do repertório e média de músicas por culto.
   - Gráfico de músicas por mês (também em tabela) e divisão por tipo de culto.
   - Destaques do período, as mais tocadas e sugestões para variar.
