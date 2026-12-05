Vamos continuar o **desenvolvimento da versão 2 do Apud** com a **parte 5a, o motor de referências fora do Typst**. É o item 7 da ordem de `claude/v2-modelos-configuraveis.md`. A 3m (escrever com fluidez) terminou em 30/11/2026: a 3m-1 no PR #64 (commit 9f2f204), a 3m-2 no PR #65 (commit 0baf418) e a 3m-3, os ajustes depois do teste no Windows, no PR #66 (commit 585b755).

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus.

**A 5a é do Opus:** é código central (o motor de referências), mexe no que sai no PDF e prepara o que vai para o Word. Se uma parte for só tela ou texto, ela pode ser feita à parte no Sonnet, mas esta parte não tem tela nova.

Um PR (ou dois, se o Francisco aprovar a divisão em dois passos abaixo), com o merge só depois do "sim" do Francisco e com os testes verdes. **Não comece a 4a.**

## Onde estamos
- **Confira no `main`** que os PRs #64, #65 e #66 estão lá (commits 9f2f204, 0baf418 e 585b755).
- **Hoje:**
  - .apud na **versão 18**;
  - gabarito do código com **40 casos**, todos iguais;
  - **1594 testes**;
  - modelos: Em branco revisão 10, ABNT 19, APA 16, exemplo 11.
- **Leia, nesta ordem:**
  - o item 7 e as decisões 9 a 17 de `claude/v2-modelos-configuraveis.md`;
  - **`claude/prova-v2-motor-referencias.md`** (a prova inteira: as medidas, as 18 diferenças uma a uma, as opções por cima de um estilo importado, os dados e a licença);
  - `claude/pendencias.md` (a seção "Deixado pelas provas", itens 2, 3, 4 e 5);
  - `claude/estado-v2-etapa-3-parte-8.md` e o complemento `claude/estado-v2-etapa-3-parte-8b-3m-3.md` (que vale onde os dois divergirem).
- **Antes de qualquer tela** (se houver alguma, como o crédito na tela de início), abra o protótipo e lembre das referências de UX/UI do Francisco (claude/v2-prototipo-guia.md e claude/v2-ux-referencias.md), e diga o que tomou de cada uma.

## O que existe hoje (confirme lendo o código)
- **A lista de referências é montada dentro do Typst:** `bibliography(...)` em src/conversor/typst.ts, com os dados no formato do hayagriva (src/citacoes/hayagriva.ts) e os estilos CSL do Apud (modelos/estilos/abnt.csl e apa.csl).
- **A preparação dos dados** está em src/citacoes/preparar.ts (a chave de ordem escondida no campo `note`, as letras 2020a e 2020b em `marcarLetras`, o ramo "se é ABNT"). As regras que mexem na lista estão em src/perfis/csl.ts (25 na ABNT, 13 na APA).
- **As citações no texto** já são do motor do Apud (src/citacoes/motor.ts). **Isso continua** nos modelos do Apud (decisão 17).
- **O motor de PDF roda num worker do navegador.** O citeproc-js roda no mesmo tipo de worker.

## O que a 5a entrega
Pronta quando a lista sair **igual à de hoje** nos trabalhos de teste e no gabarito (com as aspas tipográficas, se o Francisco aceitar).

1. **O citeproc-js monta a lista no worker, e o Typst recebe a lista pronta**, como blocos de texto com as marcas (itálico, negrito, endereço). **Licença: CPAL-1.0**, escolhida pelo Francisco em 30/11/2026 (decisão 9).
2. **Em dois passos seguros** (a prova os recomenda):
   1. trocar o motor com os mesmos dados preparados de hoje (a prova mostra 143 de 145 referências iguais e 2 com aspas tipográficas);
   2. simplificar `src/citacoes/preparar.ts`: o citeproc-js já ordena acentos e números e faz as letras 2020a e 2020b, sem as contas do Apud.
3. **Dados:** o conversor do Apud para **CSL-JSON** (o formato do Zotero) substitui `src/citacoes/hayagriva.ts`. A partícula ("de", "da") vai no campo próprio (`dropping-particle`). A prova lista, tipo por tipo, o que se perde e o que fica improvisado.
4. **Nos estilos do Apud, três ajustes:**
   - tirar a chave de ordem do campo `note`;
   - pôr o título como chave depois do autor na ABNT (NBR 6023:2025);
   - escrever o nome completo no editor que substitui o autor, quando a revista pede os prenomes por extenso.
5. **No acabamento:** voltar o "º" e o "ª" que o citeproc-js transforma em sobrescrito, e tirar o "?." de hoje.
6. **O crédito do citeproc-js na tela de início**, visível toda vez que o Apud abre, e a licença na tela "Sobre": "(c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org" (decisão 9). O código do citeproc-js fica apontado para o repositório público dele.
7. **O modelo guarda o estilo e as mudanças por cima dele** (decisão 10): a 5a prepara o lugar, e a 4a guarda no arquivo de modelo. As mudanças que valem em qualquer estilo (et al., prenomes, "e" ou "&", sobrenome em maiúsculas, nome abreviado da revista, as palavras) já foram provadas.
8. **Uma lista só de regras de citação no texto,** para todas as normas, sem os dois esquemas separados (src/perfis/esquema-abnt.ts e esquema-apa.ts) e sem o ramo "se é ABNT". Ela já cobre o autor-página do MLA (ano desligado, página sem rótulo e sem vírgula) e o autor e data do Chicago (decisão 16). **A decisão 17 já está tomada:** num estilo importado, a citação no texto vem do processador; o Apud acrescenta o que é dele (apud, "grifo nosso", "tradução nossa", fala de participante e o localizador digitado).
9. **Marcas para a 5c** (pedidos do Francisco depois da 3l-2): a lista única já prevê as formas "nome completo" e "só o ano" da citação, o lugar das iniciais pode ser diferente entre parênteses e na narrativa, e a ordem das letras 2020a e 2020b vem de uma regra, e não de um "se é APA" (hoje decide `marcarLetras`: a APA ordena pela data completa e a ABNT pelo título; a chave de ordem da data precisa continuar).

## Pergunte ao Francisco antes (com a recomendação)
- **As aspas tipográficas nos títulos:** aceitar (2 referências do gabarito mudam; é a forma tipográfica certa) ou voltar às aspas retas no acabamento.
- **A versão do citeproc-js:** o pacote do npm (de 2023, motor 1.4.61, a testada na prova), o código do GitHub (o que o Zotero usa) ou o citeproc-ts (em TypeScript, mantido em 2026, mesma licença). A recomendação, a confirmar medindo, é a que passar a prova sem mudança.
- **A divisão em dois PRs** (os dois passos acima) ou um só.
- **A licença do próprio Apud** (pendência 5 da seção "Deixado pelas provas"): sem pressa. O Claude não decide licença sozinho; só lembra que o repositório ainda não declara nenhuma.

## Regras que valem
- **Gabarito do código:** os 40 casos ficam **iguais** (as aspas, se o Francisco aceitar, mudam só as 2 referências combinadas, e isso entra no PR com o motivo). O .apud não muda de versão, a menos que a 5a precise guardar algo novo: **se precisar, pare e conte ao Francisco antes.**
- **Todo .apud de verdade abre e sai com a mesma lista** (os 13 que abrem, versões 8 a 17, e os dois artigos): compare o código Typst, ou o PDF por sonda, antes e depois, como na 3m-1.
- **Paridade:** tudo funciona em qualquer norma (decisão 24).
- **Velocidade:** a APA leva até meio segundo para o estilo ficar pronto e até meio segundo para 200 obras. A Prévia ao vivo monta de novo só o que mudou.
- **Plano B (decisão 14):** se a CPAL se mostrar um problema, o hayagriva (MIT) entra no lugar. **Pare e converse com o Francisco antes de trocar.**
- **Para a 6 (Word):** a lista sai como texto com marcas, pronta; guarde-a de um jeito que o conversor do Word leia sem refazer a conta.
- **Chrome de verdade**, nos dois temas, em 1400 e 1000 px, sem erros no console, para o que aparecer na tela (o crédito na tela de início e a Prévia).
- **Windows de verdade:** o Chrome não pega tudo. O Windows do Francisco já engoliu o "tecla apertada" de um atalho (o Ctrl+Shift+0; ver a 3m-3). Para a tela nova, peça ao Francisco que teste no instalador do PR (aba "Checks", "Instalador Windows", artifact `instalador-apud-pr-<n>`) e diga o que ele deve olhar.

## Ao fim da 5a
1. **PR** com a explicação em linguagem simples e o que o Claude já testou: npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, a comparação dos .apud de verdade e o Chrome de verdade.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (um documento novo, `claude/estado-v2-etapa-5-parte-1.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 7 em `claude/v2-modelos-configuraveis.md` (5a feita) e `claude/pendencias.md` (mova os itens 2 e 5 da seção "Deixado pelas provas" que a 5a resolver).
4. **Escreva o prompt da 4a** (`claude/prompt-v2-etapa-4a.md`, Opus): os modelos por dentro, o item 8 da ordem.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). O clone é raso: `git clone --depth 1 https://github.com/apud-editor/apud`.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`. Para mudar o corpo depois: `gh api -X PATCH repos/apud-editor/apud/pulls/<n> -F body=@arquivo`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push -u origin <ramo>`.
  - Para esperar os testes do GitHub ("testes" e "windows"), use um laço `until … do sleep 10; done` nos check-runs do commit (`gh api repos/apud-editor/apud/commits/<sha>/check-runs`), com `timeout` de até 560000 ms. Confira também que já há 3 check-runs (os dois de testes e o do Windows) antes de dar por terminado.
- **Ambiente:**
  - sem internet livre, só os repositórios de pacotes e o GitHub;
  - o clone precisa de `npm ci`; **o citeproc-js entra pelo npm**, e o catálogo de estilos de teste vem dos repositórios do CSL no GitHub (`citation-style-language/styles` e `locales`);
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`, e os do editor, um `EditorState` com o esquema de `extensoesDoApud` (como em src/editor/fluidez.test.ts e src/editor/tipo-do-bloco.test.tsx);
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`). Para ler um .apud fora do Vite, use `lerArquivo(texto, embutido)` com `carregarModelo` de scripts/prova-lib.ts e os estilos lidos de modelos/estilos;
  - os scripts da prova do motor (`/home/claude/provas/ref`) **não estão no repositório** e não existem mais: refaça o que precisar a partir de `claude/prova-v2-motor-referencias.md`.
- **Testes no GitHub:** o ambiente do GitHub **não tem o `pdftotext`**. Para conferir o PDF num teste, use uma sonda no Typst (`compilador.query`, como em src/conversor/fluidez.test.ts).
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python, com `args=["--no-sandbox"]`). A prévia roda com `npx vite --port 5173` (depois, `pkill -f "vite --port 5173"`).
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, recarregue e clique no nome do trabalho. O que se edita na prévia é gravado sozinho na mesma chave ("Salvo às…"): para conferir "salvar e reabrir", leia a chave, recarregue e abra de novo. O documento fica em `conteudo` › `documento` › `blocos`. **Ao comparar o arquivo salvo com o original, ignore a data (`modificadoEm`) e a ordem de alguns campos da Abertura: uma edição qualquer já os normaliza.**
  - O tema fica na chave `apud:tema` ("claro" ou "escuro").
  - `npm run trabalho-de-teste` grava o trabalho de teste em testes/trabalho-de-teste/saida.
  - Os menus são `role="menuitem"`; as normas no menu Modelo são `menuitemradio`, e trocar abre a janela "O trabalho agora segue a APA" (botão "Deixar como está").
  - A Prévia abre pelo elemento com `aria-label="Prévia"`. Use o seletor `[aria-label="Prévia"]`: o nome "Prévia" sozinho pega outro botão.
  - O ⚙ de um bloco segue o bloco sob o mouse: passe o mouse no bloco antes de clicar em "Ajustes: …".
  - O menu de estilo da barra é `button#tipo-de-bloco`; o Espaço é `div[data-espaco]`; a citação longa, `blockquote.citacao-longa`.
  - Os atalhos de teclado do Playwright (`keyboard.press("Control+Shift+7")`) mandam o "apertar" e o "soltar" certinhos: eles não reproduzem o que o Windows engole. Para investigar uma tecla no Windows, um quadrinho temporário que mostra `code`, `key` e se o editor tratou o evento (feito na 3m-3, já removido) resolveu.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
