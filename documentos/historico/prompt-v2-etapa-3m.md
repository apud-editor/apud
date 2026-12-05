Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3m, escrever com fluidez**. É o item 6 da ordem de `claude/v2-modelos-configuraveis.md` (pedidos do uso). A 3l terminou em 30/11/2026:
- **3l-1** (as tabelas por dentro): PR #62, commit 1044187;
- **3l-2** (as telas das tabelas): PR #63, commit fe216ab.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus.

**A 3m é do Opus por dentro:** muda o formato do .apud (versão 18), o conversor do PDF e o que vai para o Word. As telas que sobrarem podem ir para uma 3m-2 no Sonnet. **Proponha a divisão antes de programar** (como a 3k-1 virou 1a e 1b e a 3l virou 3l-1 e 3l-2). Uma divisão possível:
- 3m-1 por dentro: o "Espaço", os parágrafos da citação longa e o formato;
- 3m-2 telas: o tipo do bloco no jeito do Notion e as telas do "Espaço".

Um PR por parte, com o merge só depois do "sim" do Francisco e com os testes verdes. **Não comece a 5a.**

## Onde estamos
- **Confira no `main`** que o PR #63 está lá (commit fe216ab).
- **Hoje:**
  - .apud na **versão 17**;
  - gabarito do código com **37 casos**;
  - **1517 testes**;
  - modelos: Em branco revisão 9, ABNT 18, APA 15, exemplo 10.
- **Leia `claude/estado-v2-etapa-3-parte-7.md`** (a 3l inteira, com os nomes que ela deixou) e **`claude/pendencias.md`**. Duas pendências podem entrar aqui, porque a 3m já mexe no formato; pergunte ao Francisco antes:
  - a Abertura recolhida ou aberta lembrada por trabalho (deixada pela 3j-2);
  - a tabela longa do IBGE no pé da página (deixada pela 3l-1).
- **Leia as decisões 20 e 25** de `claude/v2-modelos-configuraveis.md`, a decisão 8 (toda regra nova entra `desligada`, com a fonte, e o valor do Em branco mantém o PDF de hoje) e a 33 (o Word).
- **Leia `claude/prova-v2-word.md`**, em "O que a 3j, a 3k, a 3l e a 3m devem guardar".
- **Antes de qualquer tela**, abra o protótipo (guia visual) e lembre das referências de UX/UI do Francisco (claude/v2-prototipo-guia.md e claude/v2-ux-referencias.md). Diga, ao propor, o que tomou de cada referência. A decisão 25 vem do Notion.

## O que já existe (confirme lendo o código)
- **A citação longa** (`CitacaoLonga` em src/documento/modelo.ts): `trechos` (um parágrafo só) e `excecoes`. No editor, o nó `NO_DA_CITACAO_LONGA` (src/editor/nos.ts) tem `content: "inline*"`. No modelo, o elemento `citacaoLonga` tem o recuo à esquerda, o tamanho, a entrelinha e o "ponto final".
- **A quebra de página** (`tipo: "quebra"`, no editor o `QuebraDePagina` de src/editor/extensoes.ts) é o modelo de elemento visível que se apaga com Delete: o "Espaço" segue o mesmo jeito (decisão 20).
- **O tipo do bloco:** a lista de tipos e o "/" estão em src/editor/blocos.ts (`TIPOS_DE_BLOCO`, `buscarBlocos`), e o menu de estilo está na barra (src/editor/Editor.tsx). O StarterKit do TipTap traz Ctrl+Alt+0 a 6 de fábrica (parágrafo e títulos). No teclado brasileiro, Ctrl+Alt é o AltGr: confira se atrapalha (AltGr+1, 2 e 3 escrevem ¹ ² ³) e desligue, se for o caso (decisão 25).
- **Os espaços antes e depois** só aceitam linhas inteiras (0 a 5), em `linhasEmBranco` (src/modelos/valores.ts). Pontos e meia linha ficam para a 4a (decisão 18). Decida se o tamanho do "Espaço" é em linhas, como pede a decisão 20, e conte.

## O que a 3m entrega
**1. O elemento "Espaço" (decisão 20)**
- É um bloco visível entre blocos, como a quebra de página. Ele mostra o tamanho em linhas e se apaga com Delete.
- O parágrafo vazio continua não saindo no PDF, de propósito: um Enter a mais não estraga o trabalho.
- **Pergunte ao Francisco antes:**
  - como inserir (no menu Inserir, no "/", com um atalho);
  - os tamanhos (1 a 5 linhas? meia linha?);
  - se ele se junta ao espaço antes e depois dos blocos vizinhos ou soma.
- **Para o Word:** o "Espaço" vira um espaço antes ou depois em pontos, ou um parágrafo vazio de tamanho certo. Decida qual e guarde o que a etapa 6 precisa.

**2. Parágrafos dentro da citação longa (Shift+Enter)**
- Serve para citar leis, com artigo e parágrafos. O recuo da primeira linha de cada parágrafo vira uma regra do modelo (no elemento `citacaoLonga`), `desligada` ou com o valor de hoje (gabarito igual).
- Muda o formato: a citação longa passa a guardar uma lista de parágrafos. **Nenhum dado se perde:** a citação de uma versão até a 17 abre como um parágrafo só.
- **Pergunte ao Francisco antes:**
  - se é Shift+Enter (o Enter sai da citação, como hoje?);
  - a fonte na norma para o recuo da primeira linha na ABNT e na APA.
- **Para o Word:** os parágrafos viram parágrafos do Word com o mesmo estilo.

**3. Mudar o tipo do bloco no jeito do Notion (decisão 25)**
- **Ctrl+Shift+número:**
  - 0 Texto;
  - 1 a 5 Títulos 1 a 5;
  - 6 Citação longa;
  - 7 Lista com marcadores;
  - 8 Lista numerada.
- **Digitação no começo da linha:** "# " a "##### " para os títulos, "- " para lista, "1. " para lista numerada, aspas e espaço para citação longa.
- **"Transformar em…"** no ⚙ do bloco e no menu de estilo da barra, com o atalho escrito ao lado de cada tipo.
- **Ficam de fora:** o Tab, o Ctrl+Alt+número e a "/" transformando o bloco (ela continua inserindo).
- **A testar no Windows:** em alguns computadores, o Ctrl+Shift troca o idioma do teclado. O Texto fica também no menu de estilo.
- Confira o que acontece com o que o bloco leva ao mudar de tipo (as exceções "só este", as citações e as notas dentro do texto). Nada pode se perder sem aviso.

## O arquivo .apud versão 18
- Um arquivo até a 17 abre como está; ao gravar, só a versão muda (e a cópia do modelo ganha as propriedades novas).
- Um arquivo da versão 19 é recusado, explicando.
- **Guarde um exemplo de verdade da versão 17** nos testes (`src/arquivos/exemplos/trabalho-de-teste-versao-17.apud`, gerado do `main` em fe216ab), como as partes anteriores.
- Na conferência ao abrir, um "Espaço" ou uma citação com parágrafos estragados: recuse, com o motivo.

## Regras que valem
- **Nenhum dado se perde:** teste salvar e reabrir com "Espaço", com a citação de vários parágrafos e com cada mudança de tipo de bloco.
- **Gabarito do código:** os 37 casos ficam **iguais**; os casos novos entram no fim.
- **Paridade:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Chrome de verdade**, nos dois temas, em 1400 e 1000 px, sem erros no console.

## Ao fim da 3m (de cada parte)
1. **PR** com a explicação em linguagem simples e o que o Claude já testou:
   - npm test, tsc, conferir-modelos, codigo, prova, artigos e vite build;
   - o PDF antes e depois nos trabalhos de teste e nos .apud de verdade dos testes;
   - o Chrome de verdade.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (um documento novo, `claude/estado-v2-etapa-3-parte-8.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 6 em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da parte seguinte:** a 3m-2 (telas, Sonnet), se houver divisão, ou a **5a** (`claude/prompt-v2-etapa-5a.md`, Opus): o motor de referências fora do Typst, o item 7 da ordem.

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
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`;
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`). Para ler um .apud fora do Vite, use `lerArquivo(texto, embutido)` com `carregarModelo` de scripts/prova-lib.ts e os estilos lidos de modelos/estilos.
- **Testes no GitHub:** o ambiente do GitHub **não tem o `pdftotext`**. Para conferir o PDF num teste, use uma sonda no Typst (`compilador.query`, como em src/conversor/tabelas.test.ts) ou o código Typst. O `pdftotext` só serve para conferir à mão, aqui.
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, recarregue e clique no nome do trabalho. O que se edita na prévia é gravado sozinho na mesma chave ("Salvo às…"): para conferir "salvar e reabrir", leia a chave, recarregue e abra de novo. O documento fica em `conteudo` › `documento` › `blocos`.
  - `npm run trabalho-de-teste` grava o trabalho de teste em testes/trabalho-de-teste/saida.
  - Os menus são `role="menuitem"`; as normas no menu Modelo são `menuitemradio`, e trocar abre a janela "O trabalho agora segue a APA" (botão "Deixar como está").
  - A Prévia abre pelo elemento com `aria-label="Prévia"`. Use o seletor `[aria-label="Prévia"]`: o nome "Prévia" sozinho pega outro botão.
  - O ⚙ de um bloco segue o bloco sob o mouse: passe o mouse no bloco antes de clicar em "Ajustes: …".
  - A barra da tabela: "Chamar de", "+ Coluna", "− Coluna" e "Largura: …".
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
