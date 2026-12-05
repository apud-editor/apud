Vamos continuar o **desenvolvimento da versão 2 do Apud** com a **parte 3m-2, as telas de escrever com fluidez**. É a segunda metade do item 6 da ordem de `claude/v2-modelos-configuraveis.md` (pedidos do uso). A 3m-1 (por dentro) terminou em 30/11/2026: PR #64, commit 9f2f204.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus.

**A 3m-2 é do Sonnet:** só telas, atalhos e textos da interface. O formato do .apud, o PDF e o que vai para o Word **não mudam** (o .apud continua na versão 18, e o gabarito, com os 40 casos iguais). Se aparecer um erro difícil, ou algo que mexa no formato, pare e avise: volta para o Opus.

Um PR, com o merge só depois do "sim" do Francisco e com os testes verdes. **Não comece a 5a.**

## Onde estamos
- **Confira no `main`** que o PR #64 está lá (commit 9f2f204).
- **Hoje:**
  - .apud na **versão 18**;
  - gabarito do código com **40 casos**;
  - **1562 testes**;
  - modelos: Em branco revisão 10, ABNT 19, APA 16, exemplo 11.
- **Leia `claude/estado-v2-etapa-3-parte-8.md`** (a 3m-1, com as escolhas do Francisco e os nomes que ela deixou) e **`claude/pendencias.md`**.
- **Leia a decisão 25** de `claude/v2-modelos-configuraveis.md` (o tipo do bloco no jeito do Notion).
- **Antes de qualquer tela**, abra o protótipo (guia visual) e lembre das referências de UX/UI do Francisco (claude/v2-prototipo-guia.md e claude/v2-ux-referencias.md). Diga, ao propor, o que tomou de cada referência. A decisão 25 vem do Notion.

## O que já existe (confirme lendo o código)
- **A função que muda o tipo do bloco sem perder nada:**
  - **onde está:** `transformar(state, para)` e o comando `transformarBloco(para)`, em src/editor/transformar.ts;
  - **os tipos:** `texto`, `titulo1` a `titulo5`, `citacao`, `lista`, `listaNumerada`;
  - **o que saiu:** as exceções "só este" que não valem no tipo novo ficam em `editor.storage.transformarBloco.saiu` (uma lista de `{ elemento, propriedades }`);
  - **quem já usa:** o menu de estilo da barra (`TIPOS_DE_BLOCO` em src/editor/blocos.ts).
- **O Espaço:**
  - **o nó:** `EspacoEntreBlocos`, em src/editor/fluidez.ts, com o comando `inserirEspaco`, o Ctrl+Shift+Enter e as teclas 1 a 5 com ele selecionado (`mudarEspaco`, `espacoSelecionado`, `rotuloDoEspaco`);
  - **onde entra:** pelo menu Inserir e pela "/";
  - **a tela de hoje:** a linha pontilhada "Espaço · 2 linhas" (classe `quebra espaco linhas-N`, em src/App.css).
- **O Shift+Enter** cria o parágrafo seguinte na citação longa e no item de lista (`novoParagrafoNoMesmoBloco`). O Enter sai da citação (`enterNaCitacao`).
- **Os atalhos de fábrica do TipTap (StarterKit), conferidos na 3m-1:**
  - **Ctrl+Alt+0 a 5 estão ligados** (parágrafo e títulos). No teclado brasileiro, Ctrl+Alt é o AltGr, e AltGr+1, 2 e 3 escrevem ¹ ² ³: **desligue** (decisão 25);
  - **Ctrl+Shift+7 é a lista numerada e Ctrl+Shift+8 a de marcadores,** ao contrário da decisão 25 (7 marcadores, 8 numerada): **troque**;
  - **a digitação "# " a "##### "** já vira título, e "- " e "1. " já viram lista (regras de digitação do TipTap). Confira no Chrome e acrescente as aspas e espaço para a citação longa.
- **O menu de estilo** é uma lista do sistema (`<select id="tipo-de-bloco">` em src/editor/Editor.tsx), que não alinha o atalho à direita.
- **O ⚙ do bloco** fica em src/editor/Ajustes.tsx.

## O que a 3m-2 entrega
**1. Mudar o tipo do bloco no jeito do Notion (decisão 25)**
- **Ctrl+Shift+número**, todos pelo `transformarBloco`:
  - 0 Texto;
  - 1 a 5 Títulos 1 a 5;
  - 6 Citação longa;
  - 7 Lista com marcadores;
  - 8 Lista numerada.
- **Digitação no começo da linha:** "# " a "##### " para os títulos, "- " para lista, "1. " para lista numerada, aspas e espaço para citação longa.
- **"Transformar em…"** no ⚙ do bloco e no menu de estilo da barra, com o atalho escrito ao lado de cada tipo.
- **Ficam de fora:**
  - o Tab;
  - o Ctrl+Alt+número (desligado);
  - a "/" transformando o bloco (ela continua inserindo).
- **O aviso das exceções que saem:**
  - quando `storage.saiu` não está vazio, uma frase curta diz o que saiu e que o Ctrl+Z volta. Por exemplo: "Saiu o “só este” de numerar, que não vale no Texto. Ctrl+Z volta.";
  - escolha o lugar (um aviso discreto, como os que o Apud já tem) e conte no PR.
- **A testar no Windows:** em alguns computadores, o Ctrl+Shift troca o idioma do teclado. O Texto fica também no menu de estilo.

**2. As telas do Espaço**
- **Escolher o tamanho com um clique no bloco:** 1 a 5 linhas, com as teclas 1 a 5 escritas ao lado, como o botão "Largura" da tabela.
- **O atalho e a dica** no menu Inserir e na "/" (já existem; confira os textos).

**Pergunte ao Francisco antes** (com a recomendação e o que vem de cada referência):
- **o menu de estilo:** trocar a lista do sistema por um menu do Apud, no mesmo lugar e do mesmo tamanho, com o atalho à direita de cada tipo, como o "Turn into" do Notion (recomendado: é a única forma de mostrar o atalho alinhado). Mudar um elemento da barra pede o "sim" dele;
- **"Parágrafo" ou "Texto" no menu:** a decisão 25 diz "Texto" (como o Notion), mas o elemento no modelo e no painel se chama Parágrafo;
- **a dica na linha vazia** (ideia da 3m-1): uma frase discreta numa linha vazia entre dois blocos ("Linha vazia não sai no PDF. Para espaço: Ctrl+Shift+Enter");
- **a janelinha do ⚙ da citação longa:** se ela ganha a linha "Recuo dos parágrafos seguintes" (hoje está só no painel completo).

## Regras que valem
- **Nada se perde:** teste, no Chrome, salvar e reabrir depois de cada mudança de tipo de bloco (com citações, notas e exceções dentro).
- **Gabarito do código:** os 40 casos ficam **iguais**.
- **Paridade:** tudo funciona em qualquer norma.
- **Chrome de verdade**, nos dois temas, em 1400 e 1000 px, sem erros no console.

## Ao fim da 3m-2
1. **PR** com a explicação em linguagem simples e o que o Claude já testou:
   - npm test, tsc, conferir-modelos, codigo, prova, artigos e vite build;
   - o Chrome de verdade.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** em `claude/estado-v2-etapa-3-parte-8.md` (a 3m-2 entra no mesmo documento) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 6 em `claude/v2-modelos-configuraveis.md` (3m feita) e `claude/pendencias.md`.
4. **Escreva o prompt da 5a** (`claude/prompt-v2-etapa-5a.md`, Opus): o motor de referências fora do Typst, o item 7 da ordem. O que ela faz está no item 7 de `claude/v2-modelos-configuraveis.md` e na prova (`claude/prova-v2-motor-referencias.md`).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). O clone é raso: `git clone --depth 1 https://github.com/apud-editor/apud`.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push -u origin <ramo>`.
  - Para esperar os testes do GitHub ("testes" e "windows"), use um laço `until … do sleep 20; done` nos check-runs do commit (`gh api repos/apud-editor/apud/commits/<sha>/check-runs`).
- **Ambiente:**
  - sem internet livre, só os repositórios de pacotes e o GitHub;
  - o clone precisa de `npm ci`;
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`, e os do editor, um `EditorState` com o esquema de `extensoesDoApud` (como em src/editor/fluidez.test.ts);
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`). Para ler um .apud fora do Vite, use `lerArquivo(texto, embutido)` com `carregarModelo` de scripts/prova-lib.ts e os estilos lidos de modelos/estilos.
- **Testes no GitHub:** o ambiente do GitHub **não tem o `pdftotext`**. Para conferir o PDF num teste, use uma sonda no Typst (`compilador.query`, como em src/conversor/fluidez.test.ts).
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, recarregue e clique no nome do trabalho. O que se edita na prévia é gravado sozinho na mesma chave ("Salvo às…"): para conferir "salvar e reabrir", leia a chave, recarregue e abra de novo. O documento fica em `conteudo` › `documento` › `blocos`.
  - O tema fica na chave `apud:tema` ("claro" ou "escuro").
  - `npm run trabalho-de-teste` grava o trabalho de teste em testes/trabalho-de-teste/saida (desde a 3m-1, com a citação da lei em três parágrafos, um Espaço e um item de dois parágrafos).
  - Os menus são `role="menuitem"`; as normas no menu Modelo são `menuitemradio`, e trocar abre a janela "O trabalho agora segue a APA" (botão "Deixar como está").
  - A Prévia abre pelo elemento com `aria-label="Prévia"`. Use o seletor `[aria-label="Prévia"]`: o nome "Prévia" sozinho pega outro botão.
  - O ⚙ de um bloco segue o bloco sob o mouse: passe o mouse no bloco antes de clicar em "Ajustes: …".
  - O Espaço é `div[data-espaco]`; a citação longa, `blockquote.citacao-longa` (com um `p` por parágrafo).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
