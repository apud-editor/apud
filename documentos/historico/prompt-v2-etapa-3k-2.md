Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3k-2, as telas da página, da numeração e dos autores**. É a última parte da 3k (item 4 da ordem de `claude/v2-modelos-configuraveis.md`). A parte por dentro já foi feita em 30/11/2026:
- **3k-1a** (página e numeração): PR #59, commit e246efb;
- **3k-1b** (autores com várias afiliações e as marcas do MLA): PR #60, commit 0cfcf61.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3k-2 é do Sonnet:** é só tela. O formato do .apud (versão 16), os modelos, o PDF e as contas já estão prontos. **Se aparecer algo que mexa no formato do .apud, no conversor, nos modelos ou numa conta de `src/conversor`, pare e me avise** (aí é Opus).

**Não comece as partes seguintes** (3l, 3m, 5a…). Um PR para a 3k-2, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **Confira no `main`** que o PR #60 está lá (commit 0cfcf61).
- **Hoje:**
  - .apud na **versão 16**;
  - gabarito do código com **34 casos**;
  - **1426 testes**;
  - modelos: Em branco revisão 8, ABNT 17, APA 14, exemplo 9.
- **Leia `claude/estado-v2-etapa-3-parte-6.md`:** o que a 3k-1a e a 3k-1b entregaram, com os nomes das funções, como sai no PDF e o que cada tela vai usar.
- **Leia `claude/pendencias.md`**, em "Deixado pela 3k-1a" e "Deixado pela 3k-1b": vários itens caem aqui.
- **Leia `claude/v2-paridade-entre-as-normas.md`:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Leia `claude/v2-ux-referencias.md` e `claude/v2-prototipo-guia.md`**, e abra o protótipo (link nas instruções). O protótipo é um guia, não um molde.
- **Em cada decisão de UX, diga o que tomou de cada referência** (decisão 32): iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero.

## O que já existe por dentro (confirme lendo o código)
**Página e numeração (3k-1a)**
- **No modelo, com as linhas no painel** (`src/modelos/painel.ts`):
  - Página › papel (A4, Carta), impressão (só frente, frente e verso), margens invertidas no verso;
  - Número da página › página no verso, posição do número;
  - Número da página › Antes do texto › algarismos; No texto › algarismos e contagem;
  - Texto › hifenização;
  - Títulos › forma do número, ponto depois do número; Nível 1 › seção primária em frente e verso;
  - Abertura › Sumário › níveis; Abertura › formato da data;
  - Ilustrações › numeração (sequência ou por capítulo).
- **As contas:**
  - `numeracaoDasPaginas` e `paginaImpressa` (`src/conversor/numeracao.ts`);
  - `numeroNaForma` (`src/modelos/algarismos.ts`);
  - `formaDoNumeroDosTitulos` (`src/modelos/titulos.ts`);
  - `numeracaoPorCapitulo` e `numerarIlustracoes` com `numeroEscrito` (`src/modelos/ilustracoes.ts`);
  - `dataDoModelo` (`src/conversor/abertura.ts`).

**Autores e MLA (3k-1b)**
- **O dado:** `DadosDoTrabalho.afiliacoes?: { texto, autores: number[] }[]`, os autores pela posição em `autores`.
  - Sem a lista, a afiliação é "Curso, Instituição".
  - `moverAutor`, `tirarAutor` e `reordenarAutores` (`src/documento/modelo.ts`) levam a ligação junto. Os botões ↑, ↓ e Tirar de `CamposDosDados.tsx` já os usam.
  - `limparDados` tira as afiliações sem texto.
- **A conta:** `afiliacoesDoTrabalho(dados, forma, numeros)` (`src/conversor/afiliacoes.ts`) dá as marcas de cada afiliação e de cada autor. `marcasEmSobrescrito` dá "¹˒²" para a tela.
- **As peças:** `afiliacoesDaFolha` e `textoDaPeca(…, afiliacoes)` (`src/conversor/pecas.ts`).
  - As `linhas` já trazem as marcas em sobrescrito ("Ana Souza¹, Bruno Lima¹˒²").
  - `emNota` marca a afiliação que vai na nota de rodapé (ABNT).
- **No modelo, com as linhas no painel:**
  - Abertura › Peças › Afiliação e Abertura › Página de título › Peças › Afiliação: `forma` (lista com números, nota de rodapé) e `números` (quando as afiliações dos autores são diferentes, sempre). Valem para o trabalho todo, sem "só esta peça";
  - Página › Cabeçalho › sobrenome do autor (não, antes do número), desligado em todos os modelos;
  - Abertura › Página de título › ocupa uma página própria (sim, não), ligada em todos os modelos.
- **O mínimo de tela que a 3k-1b já fez:**
  - a peça Afiliação, com a lista nos dados, mostra as afiliações, uma por linha (`telas/abertura.ts`), e `mudarPeca` diz para mudar em Configurações › Dados;
  - a linha fina do título repetido mostra o motivo "A página de título está no alto do texto" (`LinhaDoTituloRepetido.tsx`, que agora recebe a abertura).

## O que a 3k-2 entrega (telas)
**1. As afiliações em Configurações › Dados** (o ponto principal)
- **A lista das afiliações:** um campo de texto por afiliação, com "+ Afiliação", apagar e subir/descer.
- **A ligação de cada autor com as afiliações dele** (marcar quais são de quem). Decida e conte o jeito: por exemplo, chips com o número ao lado de cada autor, ou caixas de marcar em cada afiliação. Mostre ao Francisco antes, se mudar a disposição dos Dados.
- **O caso simples continua simples:** quem tem um autor e uma instituição não vê nada novo, além de um caminho discreto para "várias afiliações". Revelação progressiva (Notion e Ulysses).
  - Pense em como o "Curso" e a "Instituição" convivem com a lista. Quando a lista existe, a afiliação sai dela, e não do curso e da instituição.
- **A prévia da linha dos autores**, como sai no PDF da norma ("Ana Souza¹, Bruno Lima¹˒² e Carla Dias²", ou com \* e †), usando `afiliacoesDoTrabalho` e `marcasEmSobrescrito`.
- **Avisar a afiliação que não é de ninguém:** na nota de rodapé ela não sai.
- **A peça Afiliação na Abertura:** ao editar, leva para a lista (ou a edita ali, com o mesmo dado).

**2. As telas da página e da numeração (as linhas da 3k-1a)**
- **Papel, impressão (frente e verso) e as margens invertidas:**
  - decida onde ficam (Página, no painel, ou uma aba "Página" nas Configurações) e conte;
  - em frente e verso, explique em uma linha o que muda (margens interna e externa, número do outro lado, seção primária em página ímpar).
- **A numeração em partes:** "antes do texto" e "no texto", com os algarismos e a contagem ("continua" ou "recomeça em 1"), e uma frase de exemplo ("i, ii, iii… e depois 1, 2, 3").
- **A forma do número dos títulos** (1, I, A, com ou sem ponto) e **o sumário até que nível**, com o exemplo do número.
- **O formato da data** (por extenso ou numérico) e **a numeração das ilustrações** (sequência ou por capítulo, "Figura 2.1").
- **A hifenização**, do documento inteiro.
- Use os controles do painel que já existem (`PainelCompleto.tsx`). Onde o controle for pouco ("Personalizar…", decisão 18), anote para a 4b, sem inventar agora.

**3. As marcas do MLA nas telas**
- **"A página de título ocupa uma página própria"** no ⚙ da página de título e no painel dela, com uma frase curta: com "não", a identificação vai no alto da primeira página e o texto começa logo abaixo.
- **"Sobrenome do autor no cabeçalho"** no painel do Cabeçalho.
- **No editor:** com "não", a Abertura mostra que a página de título fica no alto do texto (decida e conte como: por exemplo, a linha "Página nova" some entre ela e o texto).

## Perguntar antes ao Francisco
- **Versão sem identificação** (claude/pendencias.md, 3k-1b): hoje as afiliações continuam saindo (só as marcas somem). Elas devem sumir junto com os autores? Isso mudaria o PDF da versão sem identificação: é Opus, e só depois do "sim".
- **O jeito de ligar autores e afiliações** em Configurações › Dados, se mudar a disposição da aba.
- **Onde ficam as configurações da página** (papel, frente e verso, numeração), se for um lugar novo.

## Pendências que caem aqui (claude/pendencias.md)
- O 404 no console ao abrir um trabalho na prévia do navegador (já existe no `main`).
- A página que não conta e mostra o número (3k-1a, item 2), se a tela da numeração deixar mostrar desde a primeira página contada.
- "Figura 0.1" antes do primeiro capítulo (3k-1a, item 1): mostre ao Francisco ao fazer a tela da numeração por capítulo, e pergunte se fica assim.

## Regras que valem
- **Nenhum dado se perde:** teste salvar e reabrir com afiliações, com autores mudados de lugar e tirados, e com cada opção nova.
- **Gabarito do código:** os 34 casos ficam **iguais** (a 3k-2 não muda o PDF).
- **Paridade:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Visual:** pequenos ajustes, decida e conte. Mudança de disposição, de elemento importante, de cor, tipografia ou do jeito de uma funcionalidade, **pergunte antes** (claude/v2-prototipo-guia.md).

## Ao fim da 3k-2
1. **PR** com a explicação em linguagem simples, o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, Chrome real nos dois temas) e o que só o Windows mostra (as fontes no sobrescrito e nas marcas \* e †, o seletor de data).
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (acrescente a 3k-2 em `claude/estado-v2-etapa-3-parte-6.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 4 em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da 3l-1** (`claude/prompt-v2-etapa-3l.md`, Opus): as tabelas, item 5 da ordem (largura das colunas e o Quadro feito como tabela), com o que a prova do Word pede guardar (claude/prova-v2-word.md).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: os testes de tela usam `renderToStaticMarkup`. **O projeto não usa prettier: não rode.**
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, e recarregue.
  - Os menus são `role="menuitem"` (por exemplo, Arquivo › "Configurações do trabalho…").
  - Os autores em Configurações › Dados têm os botões "Subir o autor N", "Descer o autor N" e "Tirar o autor N".
  - O 404 no console ao abrir um trabalho já existe no `main`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
