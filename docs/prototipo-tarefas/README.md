# Protótipo de Tarefas

Cópia versionada do protótipo da funcionalidade Tarefas (Fase 5 de [planejamento.md](../planejamento.md)).

**Abrir o protótipo:** https://claude.ai/artifact/VXfcpM2pjhf2UDvazVeVkk
(abre só para quem tem acesso ao artefato).

Os arquivos `.dc.html` dependem do runtime do canvas (`support.js`) e não abrem direto no navegador: servem como
referência de layout, textos e comportamento. `canvas.json` guarda a posição de cada tela. Os nomes e os cards são
exemplos.

| Tela | Arquivo |
|---|---|
| Quadro da Secretaria, com o card aberto (computador) | `Main.dc.html` |
| Início com o bloco Tarefas (computador) | `Inicio.dc.html` |
| Quadro e card aberto, com "Mover para…" (celular) | `MobileQuadro.dc.html` |
| Início com o bloco Tarefas (celular) | `MobileInicio.dc.html` |
| Usuários e acessos com um acesso por quadro, e o aviso de quadro sem acesso | `Acessos.dc.html` |

No protótipo dá para tocar nas pendências em destaque (filtram o quadro), abrir um card, marcar o checklist, escrever
uma atualização e, no Início, trocar entre os quadros.
