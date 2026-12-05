Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3g-2 da etapa 3: as telas das partes do trabalho**. A parte cobre o divisor do apêndice e do anexo, o glossário no editor, as listas na Abertura, a linha "Página nova" nas Referências e nas partes, a referência cruzada pela tela e a Estrutura. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa pode estar no Sonnet:** a 3g-2 é só tela. O arquivo (.apud versão 12), os modelos, o PDF e a numeração já foram feitos na 3g-1, no Opus. Se aparecer algo que mexa no formato do .apud, no conversor, nos modelos ou na conta dos números, **pare e me avise** (aí é Opus). **Não comece a 3h** (página), a 3i, nem as etapas 4, 5 e 6.

## Onde estamos
- **3g-1 (PR #51, Opus).** **Confira no `main` se o #51 já teve merge**; se não, a 3g-2 sai empilhada nele (ver a regra de PRs empilhados abaixo). O .apud está na **versão 12**, o gabarito do código Typst tem **19 casos** e há **1107 testes**. Os modelos estão nas revisões Em branco 4, ABNT 13, APA 10 e exemplo 5. A descrição do PR #51 tem tudo o que a 3g-1 fez.
- **Escolhas do Francisco para a 3g (29/11/2026):**
  - **Apêndice e anexo:** um divisor dentro do texto, com a letra automática. No PDF, o título fica **no alto da página** (como as outras seções sem número). A folha divisória não entra.
  - **Glossário:** pares **termo e definição**. O Apud põe em ordem alfabética no PDF, com o termo em negrito.
  - **Listas:** **uma lista de ilustrações** (figuras, quadros e gráficos juntos) **e uma de tabelas**. Cada linha sai como "Figura 1 – Título ........ 12", com o pontilhado do sumário.
  - **Referência cruzada:** **Inserir › Referência cruzada…** e a **barra "/"** abrem embaixo do cursor a lista das figuras e tabelas (número e título). **Também um atalho de digitação**, um sinal que abre a mesma lista, como o "@" das citações. O Francisco sugeriu "&" no exemplo: confira que o sinal não atrapalha a escrita e me diga qual escolheu. Clicar na peça azul troca o alvo.
  - **Aceitas no plano (sem pergunta):**
    - Referências em página nova na ABNT "menos em artigo" (ajustável); na APA, sempre.
    - Apêndices, anexos e glossário no sumário, uma linha cada.
    - Títulos dentro de um apêndice sem número automático e fora do sumário.
    - Na APA, o anexo sai na forma do apêndice, e um apêndice só sai sem letra.
    - As listas não existem na APA.

## O que a 3g-1 deixou pronto (confirme lendo o código)
- **Modelo do documento (`src/documento/modelo.ts`):**
  - `ParteDepoisDoTexto` (`tipo: "apendice" | "anexo"`, `trechos` = o título, `excecoes` com a página nova);
  - `Glossario` (`termos: { termo, definicao }[]`) e `termosEmOrdem`;
  - `ListaDeReferencias.excecoes`;
  - `Figura.id` e `Tabela.id`;
  - o trecho `{ referenciaCruzada: { alvo } }` (`ehReferenciaCruzada`);
  - na Abertura, `listaDeIlustracoes` e `listaDeTabelas` (em `ORDEM_DA_ABERTURA` e em `FOLHAS_MONTADAS`, entre os resumos e o sumário).
- **Contas puras:**
  - `src/documento/partes.ts`: `letrasDasPartes`, `parteDeCadaBloco` e `letraDaParte`;
  - `src/modelos/ilustracoes.ts`: `numerarIlustracoes`, `textoDaReferencia`, `ilustracoesPeloId` e `REFERENCIA_SEM_ALVO`. É a mesma conta do PDF.
  - A árvore (`src/modelos/elementos.ts`) tem as propriedades do glossário, do apêndice e do anexo (`depois.*`) e das listas (`abertura.listas.*`): o painel já mostra as linhas delas (`src/modelos/painel.ts`).
- **Editor (`src/editor/partes.ts`):**
  - os nós `parteDepoisDoTexto` (`data-parte`), `glossario` › `termoDoGlossario` › `palavraDoTermo` + `definicaoDoTermo`, e `referenciaCruzada` (peça inline, como a citação);
  - `ReferenciasCruzadasNoTexto`, que dá o texto "Tabela 2" e avisa quando muda;
  - `identificadoresUnicos`: a cópia colada ganha outro código;
  - `novoIdDeIlustracao` (figura e tabela novas já nascem com código);
  - `enterNoGlossario`.
  - `src/editor/titulos.ts` tem `dentroDeParteNoEditor`: títulos dentro de uma parte ficam sem número automático, e o número à mão fica.
  - A barra "/" já tem Apêndice, Anexo e Glossário (`src/editor/blocos.ts`). O CSS provisório está no fim de `src/App.css` ("Etapa 3g").
- **O que a 3g-1 deixou de propósito para a 3g-2:**
  - o "APÊNDICE A –" em cinza antes do título, no editor;
  - a linha tracejada **"Página nova"** acima das Referências, do glossário e de cada apêndice e anexo, que se apaga com Delete (como nos títulos: `tirarPaginaNova` e o widget em `src/editor/titulos.ts`);
  - a **Estrutura** com Glossário, Apêndice A e os outros;
  - os blocos das listas na Abertura mostrando as linhas (hoje só dizem "Montada pelo Apud…");
  - inserir a referência cruzada pela tela;
  - o menu Inserir.
- **Figuras antigas não têm `id`** (abrir um trabalho antigo não o regrava). Quando alguém escolhe uma figura sem `id` como alvo, o editor dá um `novoIdDeIlustracao()` a ela, **na mesma mudança** em que põe a peça (um Ctrl+Z desfaz as duas coisas).

## O que a 3g-2 entrega
1. **Divisor do apêndice e do anexo no editor**, seguindo o protótipo (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN): os divisores "Abertura" e "Texto" (`ab-divisor` em `src/telas/AberturaEmBlocos.tsx`) e o "Apêndice A criado, com divisória própria" do menu Inserir.
   - O divisor mostra "APÊNDICE A –" ou "ANEXO A –" em cinza (uma decoração, como o número do título), com a letra e o rótulo do modelo ("Apêndice A" na APA), e o título editável logo depois.
   - Tem a linha "Página nova" acima.
   - A etiqueta na margem diz "Apêndice A", "Anexo B".
   - Os blocos de dentro seguem normais.
2. **Glossário no editor:** termo e definição lado a lado, ou o termo em negrito e a definição depois, com a dica "Definição".
   - Tem "+ Termo" e um jeito de apagar um termo: Backspace num termo vazio junta com o de cima.
   - Mostra uma dica: "No PDF, em ordem alfabética".
3. **Linha "Página nova"** nas Referências, no glossário e nas partes. Delete cria o "só este: sem página nova", pelo mesmo `mudarSoEste` (`referencias`, `depois.glossario`, `depois.apendice`, `depois.anexo` aceitam "página nova").
4. **Listas na Abertura:** o bloco mostra as linhas como vão sair ("Figura 1 – Título"), sem a página (a página fica na Prévia).
   - Usa `numerarIlustracoes` com os blocos do texto.
   - Se não há nada, mostra "Nenhuma figura no texto ainda: a lista não sai no PDF".
   - O ⚙ tem "Começar em página nova".
5. **Referência cruzada pela tela:**
   - **Inserir › Referência cruzada…**, a barra **"/"** e **o sinal de digitação** abrem uma lista embaixo do cursor, como a do "@" (`src/editor/arroba.ts`), com todas as figuras e tabelas do texto (número, título e um ícone).
   - Enter insere a peça. O alvo sem `id` ganha um na mesma mudança.
   - Clicar na peça abre a lista para trocar o alvo ou apagar a referência.
   - A peça apagada (vermelha) explica ao passar o mouse e pode ser trocada.
6. **Menu Inserir:** Apêndice, Anexo, Glossário e Referência cruzada…, como no protótipo. A "Lista de figuras e tabelas" vai para **Modelo › Adicionar à abertura…**, porque o lugar dela na Abertura é o da norma.
7. **Estrutura:** mostra Glossário, Apêndice A – título e Anexo A – título como no sumário, e os títulos de dentro de cada parte recuados embaixo dela, sem número.
8. **Painel e janelinha:** os blocos novos (Referências, glossário, apêndice, anexo e as listas) abrem o painel com as linhas que `painel.ts` já tem. Uma janelinha essencial com "Começar em página nova", se for pouco trabalho.
9. **Lógica em funções puras**, testadas com `EditorState` do ProseMirror e com `renderToStaticMarkup`.

**Não muda:** o arquivo (versão 12), o conversor, os modelos e o gabarito (os 19 casos ficam iguais).

## Decisões já tomadas (não reabrir)
- **O editor não imita o PDF** (decisão 12): mostra a estrutura (divisor, letra, número, página nova), não a formatação.
- Cada elemento anda sozinho ao arrastar (decisão 16), inclusive o divisor do apêndice.
- **Cores e ícones:** cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`. A exceção é sutil na tela (bolinha âmbar).
- **Protótipo:** é guia, não molde. Pequenos ajustes você decide e conta no PR. Mudança de disposição, de cor, de ícone ou do jeito de uma funcionalidade: pergunte antes.
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.

## Verificação antes do PR
- Rode `npm test`, `npx tsc`, `npm run conferir-modelos`, `npm run codigo` (19 iguais), `npm run prova`, `npm run artigos` e `npx vite build`.
- **Editor num Chrome de verdade:** `/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório. Rode `npx vite --port 5199`. Teste **nos dois temas** e em 1400 e 1000 px:
  - inserir um apêndice, um anexo, um glossário e uma referência cruzada (pelo menu, pela "/" e pelo sinal);
  - arrastar a figura e ver o número mudar;
  - apagar a figura e ver a peça vermelha;
  - Delete na linha "Página nova";
  - Ctrl+Z;
  - gravar, reabrir e conferir na Prévia.
  - Na prévia do navegador, o trabalho fica no localStorage na chave `apud:previa:<arquivo>`, **dentro de um envelope** `{"conteudo": "<o texto do .apud>", "modificado": <número>}`. Ponha também `apud:tema`.
  - O trabalho do Painel abre clicando em `button.linha`.
  - O trabalho de teste (`npm run trabalho-de-teste`) já tem tudo da 3g.
- No PR, peça ao Francisco só o que depende do Windows.

## Ao fim da 3g (depois do merge da 3g-2)
- Atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": a 3g, com a 3g-1 e a 3g-2; use a descrição do PR #51 para a 3g-1).
- Marque a 3g como feita em `claude/v2-decisoes.md`:
  - ordem de construção;
  - decisão 4 (.apud versão 12 desde a 3g-1, cópia completada ao abrir com `completarCopia`);
  - decisão 5 (divisores de apêndice e anexo);
  - as escolhas do Francisco acima;
  - "Em aberto" (limites que sobrarem).
- Marque também no plano (`claude/plano-v2-etapa-3.md`, "Regras de norma para as partes 3g e 3h": o que foi conferido com o Francisco).
- **Escreva o prompt da 3h** em `claude/prompt-v2-etapa-3h.md`, para o Francisco abrir em outra conversa (Opus). A 3h é a página: frente e verso, ficha catalográfica, cabeçalho com título curto e nota do autor da APA profissional, e a página de título da APA em faixas.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
    - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
    - Merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`.
    - CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`.
  - Abra o PR já pronto para revisão. Não dá para apagar branches remotas.
  - Faça o push com `git -c push.negotiate=true push`. Se ele for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (com acesso de escrita) e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: lógica em funções puras, tela com `renderToStaticMarkup` ou `EditorState`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
