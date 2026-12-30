# Próximas funcionalidades: plano

Plano das funcionalidades Componentes, Aniversários, Frequência e Patrimônio, e do painel inicial.
Foi montado a partir de:

- o protótipo de Frequência (artefato "Frequência Canaã — protótipos");
- a ficha de cadastro no Google Forms;
- as planilhas "Cadastro Canaã" e "Patrimônio Canaã";
- o projeto `pictures-collage`, que gera o cartaz de aniversário da banda.

Este documento não traz dados pessoais. Nomes, telefones e documentos ficam só nas planilhas e, depois da importação,
no banco.

## Por que Componentes vem primeiro

As outras três funcionalidades dependem do cadastro de componentes:

- **Frequência:** a chamada é feita sobre a lista de componentes ativos.
- **Aniversários:** usa a data de nascimento do componente.
- **Patrimônio:** o responsável por um item é um componente ou a própria banda.

Por isso a ordem proposta é:

| Fase | Entrega | Depende de |
|---|---|---|
| 1 | Componentes (cadastro, importação, relatório) e a estrutura do painel inicial | nada |
| 2 | Aniversários (listagem e cartaz) | Componentes |
| 3 | Frequência (chamada e relatórios) | Componentes |
| 4 | Patrimônio (cadastro, movimentações, relatório) | Componentes |

O painel inicial nasce na fase 1. Cada fase seguinte acrescenta o bloco da sua funcionalidade.

Cada funcionalidade segue o padrão que já existe no Repertório:

- um esquema próprio no Postgres;
- a pasta `src/modulos/<id>/` com schema, dados, ações e resumo;
- as rotas em `src/app/(app)/<id>/`;
- o registro em `src/modulos/index.ts`, com acesso liberado por funcionalidade em Usuários e acessos.

## O que as fontes mostram

### Cadastro Canaã (planilha) e ficha do Forms

- **Aba Músicos:** tem 16 colunas. Os componentes aparecem em blocos separados por linhas-título:
  - "Maestros"
  - "Integrantes (moças)"
  - "Integrantes (rapazes)"
  - "Saíram ou afastados"

  São cerca de 16 pessoas nos três primeiros blocos e cerca de 21 no último.
- **Colunas da planilha:** nome completo, nome curto, tamanho da camisa, responsável, nascimento, telefone 1 e 2,
  e-mail, "instrumento pessoal?", instrumento, "é aluno?", endereço, complemento, bairro, RG e data de entrada na banda.
- **A ficha do Forms pede, além disso:**
  - CPF, do responsável quando o músico é menor de idade;
  - todos os instrumentos que a pessoa toca, numa lista de 16 opções;
  - se o instrumento principal é da igreja e, quando é, marca, modelo e referência dele;
  - a data em que começou a tocar esse instrumento na banda.
- **Aba Aniversários:** é derivada da aba Músicos e deixa de ser necessária.
- **Aba Instrumentos:** repete o Patrimônio.
- **Aba Rifa:** fica fora do sistema.
- **Problemas para tratar na importação:**
  - o bloco "Saíram ou afastados" contém pessoas que ainda aparecem nas pastas de partitura como atuais;
  - há datas de nascimento improváveis, de 2022 e 2023;
  - a data de entrada vem em formatos livres, como "2022", "Junho de 2022" e "1ª vez (11/06/2013) 2ª (03/02/2024)";
  - a coluna "Instrumento" mistura o nome do instrumento com marca e número de série.

### Patrimônio Canaã (planilha)

- **Aba Instrumentos:** cerca de 45 itens, com código de 4 dígitos (0001 a 0030), situação, título, marca, modelo,
  referência, responsável e observações. Além dos instrumentos, há impressora, cabos XLR, cubo, microfone, quadro,
  ventilador, pedal e case.
- **Situação e defeito estão misturados.** Há itens "Em uso" ou "Disponível" que, pelas observações, precisam de reparo,
  como "Dó com defeito", "suspeita de vazamento" e "solda em lugar errado". Também há itens "Com defeitos" que alguém
  está usando.
- **Aba Estantes/Pastas:** para cada naipe há uma sigla (1FLTA, 1CLTA, 2CLA, 1SAX…), o código da pasta (00001P…),
  o código da estante, os componentes que usam aquela pasta (podem ser vários) e as pendências.
  - Alguns códigos se repetem: 00007P aparece em 11 linhas.
- **Aba Movimentações:** tem as colunas item, músico, responsável do patrimônio (quem da coordenação fez a entrega),
  ação, data e observações. Ainda está vazia.
- **Aba Opções:** define as listas da planilha.
  - **Situações:** Em uso, Disponível, Com defeitos, Em conserto, Vendido, Aguardando devolução.
  - **Ações:** 1º Recebimento, Substituição temporária por defeito de outro, Substituição temporária por conserto de
    outro, Entrega para conserto, Retorno do conserto, Substituição permanente, Devolução permanente.
- **Aba "Cópia de Instrumentos":** é a lista de itens com defeito de março de 2026, ou seja, o relatório que o sistema
  vai gerar.
- **Problemas para tratar na importação:**
  - itens sem código;
  - um código "trocar";
  - nomes de instrumento com erro, como "Tranversal" e "Fluglehorn".

### Protótipo de Frequência

As telas do protótipo são:

| Tela | O que faz |
|---|---|
| Registrar presença | Escolhe o tipo (Ensaio, Culto ou Evento), a data e uma descrição opcional. A lista de componentes ativos tem Presente, Faltou ou Justificou e uma observação. Tem "Marcar todos como presente", contadores no topo e os últimos registros. Se já existe chamada na data, abre a existente para editar. |
| Relatório geral | Taxa média de presença comparada com o ano anterior, encontros por tipo, componentes ativos e faltas sem justificativa. Gráfico de presença por mês, distribuição dos registros, quem mais esteve presente, quem mais faltou e presença por tipo. |
| Relatório por pessoa | Escolhe o componente e o período. Mostra a taxa e a sequência de presenças, o mês a mês, a divisão por tipo, o histórico, um comparativo entre todos e a exportação em CSV. |
| Relatório por mês | Grade de chamada (P, F, J) de cada componente em cada encontro, presença por encontro e opção de imprimir. |
| Componentes | Esta tela passa para a funcionalidade Componentes. |
| Acessos | Esta tela já existe, como "Usuários e acessos". |

## Fase 1: Componentes

### Cadastro

Formulário em seções, com os campos da planilha e da ficha juntos:

- **Identificação:**
  - nome completo (obrigatório);
  - nome curto, que aparece na chamada, nos cartazes e nos relatórios;
  - data de nascimento;
  - foto (opcional, útil para o cartaz).
- **Contato:**
  - telefone 1 (obrigatório) e telefone 2;
  - e-mail. Quando coincidir com o de um usuário do sistema, liga o componente à conta dele.
- **Responsável:** nome, telefone e CPF do responsável. Aparece só quando a pessoa tem menos de 18 anos.
- **Documentos e endereço:** CPF, RG, endereço, complemento e bairro.
- **Na banda:**
  - situação: Aluno, Integrante, Maestro ou Afastado;
  - data de entrada, com a opção "só sei o ano" para os casos antigos;
  - tamanho da camisa.
- **Instrumentos:** um ou mais da lista do Forms.
  - Um deles é marcado como principal.
  - Cada um tem a data em que começou a tocar na banda.
  - Para o principal, a pergunta "é da igreja?" liga a um item do Patrimônio quando a resposta é sim. Enquanto a fase 4
    não existir, marca, modelo e referência ficam num campo de texto.

A listagem segue o protótipo:

- abas Ativos, Afastados e Todos;
- busca;
- telefone mascarado;
- botão Desativar, que mantém o histórico.

Os dados pessoais (CPF, RG, endereço, contatos e responsável) aparecem só para editores e admins gerais. Excluir um componente é só do admin geral; os outros usam Desativar.

### Relatório

- **Números importantes:**
  - ativos, alunos, integrantes e maestros;
  - quantos entraram no ano;
  - quantos são menores de idade;
  - distribuição por instrumento ou naipe;
  - tempo médio de banda;
  - cadastros incompletos, por exemplo sem nascimento ou sem telefone.
- **Listagem com filtros:**
  - situação, instrumento, faixa de idade, ano de entrada e "instrumento é da igreja";
  - exportação em CSV.

### Importação

Um script lê as abas exportadas em CSV, separa os blocos pelas linhas-título e mostra uma prévia antes de gravar:

- o que entra como ativo e o que entra como afastado;
- as datas que não conseguiu ler;
- os nascimentos improváveis.

Os arquivos CSV não entram no repositório.

### Painel inicial (estrutura)

O painel substitui o Início atual e mostra um bloco por funcionalidade liberada para quem entrou. Na fase 1 tem:

- **Repertório:** "Registrar o culto de DD/MM", o último culto, as mais tocadas no ano e "para variar".
  Isso aproveita o redesenho do Início que estava pendente.
- **Componentes:** ativos, quem entrou no ano e cadastros incompletos.

## Fase 2: Aniversários

### Listagem

- Aniversariantes agrupados por mês, começando pelo mês atual.
- Em cada linha: dia, nome curto, instrumento e idade que vai fazer.
  - Só componentes ativos entram na lista. A idade aparece só para editores.
- Os aniversários da semana ficam em destaque.

### Gerar cartaz

O cartaz é refeito dentro do sistema, só com a moldura da banda. O projeto `pictures-collage` atende vários eventos e
igrejas; aqui fica só o que a banda usa:

- **Molduras:** as duas molduras da Banda Canaã (`adcr/niver/banda-canaa-0.png` e `-1.png`, 1080 × 1920) vão para
  `public/`.
- **Configuração:** fica no código. Cada modelo tem posições próprias para nome, subtítulo e data. As cores são
  primária #7e0001, secundária #2E2B2C e texto #ffffff.
- **Fluxo:**
  - escolhe o componente: nome curto, instrumento como subtítulo e data DD/MM vêm preenchidos e podem ser editados;
  - escolhe o modelo;
  - envia a foto e enquadra o rosto, arrastando e dando zoom por baixo da moldura;
  - baixa a imagem em PNG ou compartilha pelo celular.
- **Privacidade:** tudo acontece no navegador, com canvas. A foto não é enviada ao servidor.
- **Dependências:** o enquadramento é feito sem cropperjs nem jQuery, que o projeto original usa.
- **Atalho:** na listagem, cada aniversariante tem "Gerar cartaz", e o painel mostra os aniversários dos próximos
  7 dias com esse botão.

## Fase 3: Frequência

Segue o protótipo, com o visual atual do sistema:

- **Registrar presença:** como no protótipo.
  - Encontros são identificados por data e tipo, sem duplicar.
  - Ao registrar um culto no Repertório, o sistema pode oferecer "Fazer a chamada deste culto".
- **Relatório geral, por pessoa e por mês:** como no protótipo.
  - Os gráficos usam a paleta já validada no tema claro e no escuro (`--c1`, `--c2`, `--c3`).
- **Painel:** presença média no mês, a última chamada e quem acumulou 3 faltas seguidas.

## Fase 4: Patrimônio

### Cadastro

- **Categoria:** Instrumento, Estante, Pasta, Ferramenta ou Equipamento (cabos, cubo, microfone, impressora…).
- **Código patrimonial:** letra da categoria e número próprio de cada categoria (ver "Código patrimonial"), já preenchido e editável.
- **Descrição:** título, marca, modelo, referência ou número de série.
- **Situação de uso:** Em uso, Disponível, Em conserto, Aguardando devolução ou Baixado (vendido, perdido).
- **Condição, separada da situação:**
  - Bom, Precisa de conserto ou Sem condições de uso;
  - uma lista de defeitos, em texto livre.

  Separar as duas resolve a mistura da planilha: um sax pode estar "Em uso" e "Precisa de conserto" ao mesmo tempo.
- **Responsável:** a Banda ou um componente, escolhido da lista de Componentes.
- **Pasta:** tem naipe, sigla, estante e os componentes que a usam (vários).
- **Acessórios e observações.**

### Movimentações

- Registra:
  - a ação, com a lista da aba Opções;
  - a data;
  - o item;
  - o componente que recebe ou entrega;
  - quem da coordenação registrou, que é o usuário logado;
  - observações.
- **Efeito sobre o item:** cada movimentação atualiza o item automaticamente. Alguns exemplos:
  - "Entrega para conserto" passa a situação para Em conserto.
  - "Retorno do conserto" volta a situação para Disponível ou Em uso e pergunta se a condição passou a ser Bom.
  - "1º Recebimento" e "Substituição permanente" trocam o responsável.
  - "Devolução permanente" passa o responsável para a Banda.
- **Histórico:** cada item tem a sua linha do tempo.

### Relatório

- Quantidades por categoria, por tipo de instrumento e por situação.
- **Precisam de conserto:** condição diferente de Bom e situação diferente de Em conserto. A lista mostra os defeitos,
  há quanto tempo estão assim e quem está com o item. É o que hoje é feito à mão na "Cópia de Instrumentos".
- **Em conserto:** desde quando e com quem foi entregue.
- **Itens com componentes afastados:** viram pendência de devolução.
- Exportação em CSV ou impressão.

### Importação

- Os itens da aba Instrumentos e as pastas e estantes da aba Estantes/Pastas.
- A prévia aponta:
  - os itens sem código ou com código repetido;
  - os responsáveis que não encontrou no cadastro de componentes.

### Painel

- Quantos itens precisam de conserto e quantos estão em conserto.
- As últimas movimentações.

## Fase 5: Tarefas

Protótipo: [docs/prototipo-tarefas](prototipo-tarefas/README.md).

Um quadro de tarefas no estilo kanban, com colunas **A fazer**, **Fazendo**, **Para análise** e **Concluído**. São
três quadros separados: **Secretaria**, **Arquivistas** e **Maestros**. Cada quadro tem o seu próprio nível de acesso,
e quem não tem acesso a um quadro não o vê no menu nem consegue abrir os cards dele.

### Acessos

- **Um acesso por quadro.** Na tela Usuários e acessos, os três quadros aparecem como três linhas, como qualquer
  outra funcionalidade (`tarefas-secretaria`, `tarefas-arquivistas`, `tarefas-maestros`). Assim uma pessoa pode ser
  Editora na Secretaria, Leitora nos Maestros e não ter acesso aos Arquivistas.
- **No menu**, os três ficam juntos dentro de um item **Tarefas**, mostrando só os quadros que a pessoa pode abrir.
- **Leitor:** vê os cards, escreve nas Atualizações e marca os itens do checklist. Não cria, não edita e não move
  cards.
- **Editor:** cria, edita e move cards entre todas as colunas. Só o Editor passa um card de Para análise para
  Concluído, ou o devolve para Fazendo.
- **Admin geral:** tudo, inclusive excluir cards e atualizações. Todas as ações ficam na Auditoria.

### Card

- **Título** (obrigatório) e **Descrição** (texto livre, com quebras de linha).
- **Responsável:** uma ou mais pessoas, escolhidas numa lista única que junta os usuários com acesso ao quadro e os
  componentes da banda. Quem tem login aparece primeiro e pode usar o filtro **Minhas tarefas**. Um componente sem
  login aparece só pelo nome.
- **Prioridade:** Baixa, Média ou Alta, com um selo no card. Alta fica em destaque.
- **Checklist** (opcional): itens que se marcam e desmarcam, com a contagem no card (ex.: 2 de 5).
- **Atualizações:** o espaço onde a equipe escreve como a tarefa está andando, em forma de chat.
  - No pé do card aberto há uma caixa de texto (várias linhas) com o botão **Enviar atualização**. Leitores e editores
    do quadro podem escrever.
  - Acima dela ficam as atualizações, da mais antiga para a mais nova, cada uma com nome, foto e horário de quem
    escreveu, e com as quebras de linha preservadas.
  - Quem escreveu pode editar a própria atualização por 15 minutos. Só o admin geral exclui.
  - As mudanças de coluna, de responsável e de prioridade aparecem no meio da conversa como linhas pequenas e
    discretas ("Natan moveu para Para análise"), só para dar contexto. Elas não substituem o que as pessoas escrevem.
  - O card mostra no quadro quantas atualizações escritas tem e quando foi a última.

### Quadro

- **No computador:** as quatro colunas lado a lado, com arrastar e soltar entre elas (para o Editor) e a ordem dentro
  da coluna. Cada card mostra título, prioridade, responsáveis, checklist e o número de atualizações.
- **No celular:** uma coluna por vez, escolhida por abas no topo (A fazer · Fazendo · Para análise · Concluído). Para
  mover, o card aberto tem o botão **Mover para…**, porque arrastar no celular é impreciso.
- **Pendências em destaque**, numa faixa logo acima das colunas, para ver o que importa antes de olhar o quadro
  inteiro:
  - **Minhas tarefas:** cards em A fazer e Fazendo em que a pessoa é responsável.
  - **Esperando análise:** cards em Para análise. Para o Editor, é o que ele precisa conferir.
  - **Prioridade alta em aberto:** cards de prioridade Alta que ainda não estão em Concluído.
  - **Paradas:** cards em A fazer ou Fazendo sem nenhuma atualização escrita há mais de 14 dias.
  - **Sem responsável:** cards em aberto que ninguém pegou.

  Cada destaque mostra o número e, ao tocar, filtra o quadro por ele. Os que estão em zero somem. Com tudo em zero,
  a faixa diz "Nenhuma pendência".
- **Filtros:** busca pelo título, responsável, prioridade e Minhas tarefas.
- **Concluído:** mostra os cards dos últimos 30 dias. Os mais antigos ficam num link "ver concluídos anteriores", para
  a coluna não crescer sem fim.
- **Card aberto:** abre por cima do quadro (no celular, em tela cheia), com os campos, o checklist e as Atualizações.
- **Link do card:** cada card tem um endereço próprio (`/tarefas/secretaria/123`) e um botão **Copiar link**. Quem abre
  esse link cai direto no quadro com aquele card já aberto. Ao fechar o card, fica no quadro. Se a pessoa não estiver
  logada, entra e volta para o card. Se não tiver acesso ao quadro, vê o aviso de acesso negado, sem nenhum dado do
  card.

### Painel

- Um bloco no Início com os cards da pessoa que estão em A fazer e Fazendo, e, para o Editor, quantos estão
  esperando em Para análise.

### Dados

- Um schema `tarefas`, com as tabelas `cards` (quadro, coluna, ordem, título, descrição, prioridade, concluído em),
  `card_responsaveis` (usuário ou componente), `checklist` e `atualizacoes` (o texto escrito pela pessoa, ou um evento automático, com o autor e o horário).
- O quadro é um campo do card. Toda consulta e toda ação conferem o acesso ao quadro daquele card, não só à página,
  para que um link copiado não abra um card de um quadro que a pessoa não pode ver.

### Etapas

1. Tabelas, acessos dos três quadros e o item Tarefas no menu.
2. Quadro com as colunas, criação e edição de cards, mover pelo botão, e o link que já abre o card. Hoje o login sempre volta
   para o Início; ele passa a voltar para a página que a pessoa tentou abrir.
3. Card aberto: checklist e a caixa de Atualizações.
4. Faixa de pendências em destaque.
5. Arrastar e soltar no computador, filtros e Minhas tarefas.
6. Bloco no Início.

## Decisões tomadas

1. **Níveis de acesso** (já implementado):
   - **Leitor:** vê listas e relatórios, sem dados pessoais.
   - **Editor:** vê tudo, inclusive dados pessoais, e pode adicionar e editar.
   - **Admin geral:** pode tudo, inclusive excluir e gerenciar acessos.

   Leitor e Editor são definidos por funcionalidade; Admin geral vale para todas. Os antigos Admin e Membro de
   funcionalidade passaram a Editor.
2. **Dados pessoais:** CPF, RG, endereço, contatos e responsável aparecem para editores e admins gerais. Leitores veem
   só nome, nome curto, instrumento e situação.
3. **Aniversários:** só componentes ativos.
4. **Tipos de encontro na Frequência:** Ensaio, Culto e Evento, sem outros.
5. **Código patrimonial:** letra por categoria, conforme a proposta abaixo.
6. **Tarefas, responsável:** lista única com usuários do sistema e componentes da banda.
7. **Tarefas, Leitor:** vê, comenta nas Atualizações e marca o checklist; não cria, edita nem move cards.
8. **Tarefas, conclusão:** só o Editor do quadro passa um card de Para análise para Concluído.
9. **Tarefas, campos extras:** só Prioridade (Baixa, Média, Alta). Prazo e anexos ficam para depois.

## Código patrimonial

O código é a etiqueta física do item. Por isso ele nunca muda e nunca é reaproveitado, nem quando o item é vendido ou
baixado. Para não criar trabalho de reetiquetar o que já está etiquetado, a proposta é:

- **Um prefixo de uma letra por categoria e um número sequencial próprio de cada categoria:**

  | Categoria | Código | Exemplo |
  |---|---|---|
  | Instrumento | I + 4 dígitos | I0031 |
  | Estante | E + 3 dígitos | E032 |
  | Pasta | P + 3 dígitos | P001 |
  | Ferramenta | F + 3 dígitos | F001 |
  | Equipamento (cabos, cubo, microfone, impressora…) | Q + 3 dígitos | Q001 |

- **Os códigos atuais continuam valendo.** Na importação, os instrumentos 0001 a 0030 viram I0001 a I0030 (é só
  acrescentar o "I"). O sistema aceita a busca com ou sem a letra, então "0014" encontra I0014.
- **Os itens sem código** ganham o próximo número livre da sua categoria. Instrumentos continuam de I0031; cabos,
  cubo e microfone começam em Q001.
- **Pastas:** hoje 00007P se repete em várias linhas. Cada pasta passa a ter um código só (P001, P002…). A sigla do
  naipe (1FLTA, 1CLTA…) fica como um campo à parte, que pode se repetir.
- **Estantes:** os números atuais (0032, 0034…) viram E032, E034… Isso mantém as etiquetas e evita confundir uma
  estante com um instrumento de mesmo número.
- **Na tela de cadastro**, o código aparece já preenchido com o próximo número da categoria, mas pode ser editado para
  quem já tem uma etiqueta. O sistema recusa um código repetido.
- **O "trocar" da planilha** e outros códigos inválidos aparecem na prévia da importação para você escolher o código.
