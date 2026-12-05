# Estado do projeto Apud: Versão 2, etapa 3, parte 3i (atualizado em 30/11/2026)

Continuação de claude/estado-v2-etapa-3-parte-3.md (3g e 3h). Visão geral e combinados: claude/estado-do-projeto.md. A ordem do que vem depois está em claude/v2-modelos-configuraveis.md.

**3i, citar mais leve (Sonnet), feita (PR #56, merge em 30/11/2026 depois do "sim" do Francisco, commit 6ab679a; 1300 testes; testes e Windows verdes):** prompt em claude/prompt-v2-etapa-3i.md. É **só tela**: o .apud continua na versão 13, e o conversor, o motor de citações (`src/citacoes/motor.ts`), o modelo `Citacao` e os valores dos modelos **não mudaram** (gabarito do código: 21 casos iguais; prova e artigos iguais). As decisões de comportamento tomadas pelo Claude (clicar fora salva, Enter na citação selecionada abre a janelinha, restrições do ";" e outras) estão descritas no corpo do PR #56.

**Escolhas do Francisco (30/11/2026):**
- Janela de editar a citação com **seções que abrem com um clique**: só a obra e a página à vista; o resto em "Mais opções…".
- **Janelinha** sob a citação e **";"** (ponto e vírgula) para acrescentar outra obra, sem abrir a janela inteira.
- Melhoria visual junto: janelinha, janela completa por seções e listas de obras ("@", ";" e troca), tudo com o mesmo acabamento.
- **O "@" não para no meio:** `@silva` insere a citação na hora. A página pode vir junto, sem a vírgula: `@silva 15`, `@silva art 5` (com ou sem ponto), `@silva 3:20` e `@silva, p. 15`. Um número de quatro dígitos continua sendo busca (`@silva 2019`). Uma etapa extra de "Enter de novo" para confirmar a página foi feita e **removida** a pedido dele.

**O que a 3i entregou:**
- **Janelinha da citação** (`src/editor/JanelinhaDaCitacao.tsx`): abre ao clicar numa citação, com a obra e a página, e o caso comum (trocar a página, trocar a obra, remover) sem abrir a janela inteira. Fica embaixo da citação ou, se não couber, em cima ou ao lado, onde há mais espaço, com altura máxima (`TOPO_LIVRE = 132`, `MARGEM_DA_TELA = 8`).
- **"+ Outra obra" e ";"**: acrescentar mais uma obra à citação pela janelinha ou digitando ";" e o começo do sobrenome (`ControleDoArroba` com os modos "arroba" e "outra-obra", `obrasDoPontoEVirgula`).
- **Localizador digitado junto**: com o cursor logo depois de uma citação, o que se digita depois da vírgula (", 15", ", 3:20", ", art. 5") entra sozinho na citação, e **um Ctrl+Z desfaz só essa junção** (decisão 24; `src/editor/localizador-digitado.ts`, com `closeHistory`). Se depois da vírgula não vem localizador, é só pontuação.
- **Localizador sem vírgula no "@"** (`src/citacoes/rapida.ts`, `consultaRapida` com `semVirgula`): 2 palavras no fim (a primeira é um tipo ou termina em ".") ou 1 palavra que começa com número; número de 4 dígitos = ano, continua busca; um tipo sozinho ("silva art") é tirado da busca para a obra continuar na lista.
- **Janela completa por seções** (`src/editor/JanelaDeCitacao.tsx`, `src/citacoes/secoes.ts`): cartões que abrem e fecham, linha da obra em duas linhas (autor, título), "Mais opções…". Os textos vêm sempre do motor, igual nas duas normas (decisão 24).
- **Teclas à vista** (`src/editor/Teclas.tsx`): rodapé do menu do "@" com as teclas (↑ ↓ escolher, Enter inserir, Shift+Enter autor no texto, Esc fechar; no modo ";", Enter acrescentar).
- **Menu Inserir › Lista de referências** (`src/telas/menus.ts`): insere a lista ou, se já existe uma, **leva o cursor até ela** (nunca uma segunda).
- **Acabamento visual** nos dois temas (`src/App.css`: `.teclas`, `.opcao-obra`, `.menu-arroba` com largura 400 e animação de entrada, `.janela-secoes`, `.janelinha-citacao`, `.jc-*`).
- **Documentação no repositório:** README.md (estado atual) e modelos/LEIA-ME.md (árvore de elementos e nomes até a 5a) atualizados no PR.

**Achado, não consertado (é do modelo, vai para a 3j-1, no Opus):** na APA, o tamanho da citação longa não muda em "Todos os iguais" (`aplicarAjustes`, `foraDaNorma` exige `!v.atalho`; o valor vem do atalho "fonte e tamanho" do Texto). Detalhes e como reproduzir em claude/pendencias.md.

**Conferido:** npm test (1300), tsc, conferir-modelos, codigo (21 iguais), prova, artigos, vite build; Chrome real nos dois temas: janelinha (abrir, trocar página e obra, remover, posições), "+ Outra obra" e ";", `@silva`, `@silva 15`, `@silva art 5`, ", 15" depois de uma citação e Ctrl+Z, "Mais opções…" com seções fechadas, Inserir › Lista de referências; sem erros no console.

**Só o Francisco vê (a testar no Windows):**
- clicar numa citação: abre a janelinha com a página; trocar e dar Enter;
- "+ Outra obra" e ";" seguido do começo do sobrenome;
- `@silva`, `@silva 15` e `@silva art 5`;
- depois de uma citação, digitar ", 15 " e dar Ctrl+Z (só a junção deve voltar);
- "Mais opções…" com as seções fechadas e abertas;
- Inserir › Lista de referências (com e sem lista já no texto);
- se o conjunto "@ / ; / janelinha" é confortável ao escrever um parágrafo inteiro.

**Limites (nada disso é erro):** o texto "Escrever à mão" da janela ainda é um lugar reservado (a edição à mão das citações e referências é a parte 5d); as ideias de visual que nasceram aqui (Abertura recolhida, cartão da referência ao passar o mouse, mais citadas primeiro, citação mais quieta, modo foco, coluna, Ctrl+K) estão distribuídas nas partes certas em claude/v2-ux-referencias.md e claude/v2-modelos-configuraveis.md.

**Próximas (ordem de claude/v2-modelos-configuraveis.md):** as duas provas pequenas (Word e motor de referências, no Opus), depois a 3j (Abertura completa; 3j-1 Opus, que inclui a correção da citação longa da APA, e 3j-2 Sonnet), 3k, 3l e 3m.
