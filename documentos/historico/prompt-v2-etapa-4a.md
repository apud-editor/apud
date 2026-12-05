Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 4a, os modelos por dentro** (o item 8 da ordem de `claude/v2-modelos-configuraveis.md`). A 5a inteira está no `main` desde 01/12/2026: a 5a-1 (PR #67, commit 17ee1f6), a 5a-2 (PR #68, commit cf972d0) e a 5a-3 (PR #69, commit efd51a8).

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus.

**A 4a é do Opus:** é arquitetura (a herança em vários níveis, o arquivo de modelo, o estilo importado), código central (o motor de citações e o de referências com um estilo que não é do Apud) e mexe no formato dos arquivos. Não tem tela nova: as telas dos modelos são da 4b, no Sonnet. Se uma tela pequena for indispensável para testar, pergunte antes.

**Meça antes e pergunte ao Francisco como dividir.** A 4a tem muitas peças (lista abaixo). A recomendação é dividir em partes (4a-1, 4a-2…), cada uma com um PR, merge só depois do "sim" do Francisco e com os testes verdes. **Não comece a 4b.**

## Onde estamos
- **Confira no `main`** que os PRs #67, #68 e #69 estão lá.
- **Hoje:**
  - .apud na **versão 19**;
  - gabarito do código com **40 casos**, todos iguais;
  - **1649 testes**;
  - modelos: Em branco revisão 11, ABNT 20, APA 17, exemplo 12.
- **Leia, nesta ordem:**
  - **`claude/estado-v2-etapa-5-parte-1.md`** (a 5a inteira, os nomes novos e as lições; a 5a-3 tem a lista única de regras);
  - o item 8 da ordem e as decisões 4, 5, 6, 9, 10, 12, 14, 17, 18 e 24 de `claude/v2-modelos-configuraveis.md`;
  - `claude/prova-v2-motor-referencias.md` (as opções por cima de um estilo importado, os estilos dependentes, o que se perde no CSL-JSON);
  - `claude/v2-paridade-entre-as-normas.md` (a decisão 24);
  - `claude/pendencias.md` (a seção "Para a 4a" e o que a 5a deixou).

## O que existe hoje (confirme lendo o código)
- **Os modelos** (src/modelos/): cada um é "Em branco + diferenças", com a cadeia de herança (`herda de: ABNT 2025, revisão 20`), conferidos por `conferirModelos` (conferir.ts) e somados por `resolver` (herdar.ts). Só os que vêm no programa (pasta modelos/) e o exemplo da universidade; ainda não há modelo da pessoa nem arquivo de modelo.
- **A cópia do modelo no .apud** (modelos/arquivo.ts): `modeloParaArquivo`, `modeloDoArquivo`, `completarCopia` (o que falta numa cópia antiga vem do modelo da mesma norma, por `referenciaDaCopia`) e as conversões das versões antigas (`copiaDaVersao8`, `copiaDaVersao12`, `copiaDaVersao18`). O aviso "o modelo de cima mudou de revisão" só existe na conferência dos arquivos de modelo.
- **As regras de citação são uma lista só** (src/modelos/citacoes.ts): o Em branco dá o valor neutro a cada regra com efeito, e o motor lê valores (`LeitorDeCitacoes`). Os modelos ABNT e APA escrevem o seu.
- **O estilo CSL** vem da regra `estilo csl` do modelo, procurado entre os estilos do Apud (modelos/estilos/), e ajustado pelas regras com as ligações do estilo (src/citacoes/estilos.ts, `LIGACOES_DOS_ESTILOS`). Um estilo que não é do Apud não tem ligações.
- **A forma dos dados vem do estilo** (`FORMA_DOS_DADOS`, src/citacoes/preparar.ts): um estilo que não é do Apud recebe o CSL-JSON como o Zotero daria (`paraCslJson`, src/citacoes/csl-json.ts).
- **De onde vem a citação no texto** (src/citacoes/motor.ts): `origemDasCitacoes(perfil)` dá "estilo" quando o estilo não é do Apud, mas o motor do Apud ainda monta todas as citações. O citeproc-js roda num worker (src/citacoes/lista.worker.ts, `motorDaLista`).
- **O recuo das linhas seguintes da lista** é o do modelo; o do estilo fica em `ListaPronta.recuoDoEstilo` (src/citacoes/lista.ts).
- **Os espaços** (antes, depois, entre as referências, o Espaço entre blocos) só aceitam linhas inteiras (`linhasEmBranco`, src/modelos/valores.ts; `LINHAS_DO_ESPACO`, src/documento/modelo.ts).

## O que a 4a entrega
Pronta quando os modelos tiverem por dentro tudo o que as telas da 4b vão usar, e **o PDF de todos os trabalhos sair igual**.

1. **Modelo feito a partir de outro, em vários níveis** (decisão 4: APA › revista › cópia da pessoa), **preso à revisão da base**. Os modelos da pessoa ficam guardados num lugar do Apud (decidir com o Francisco onde: a pasta dos trabalhos, uma pasta própria).
2. **O "o modelo mudou" por dentro:** o trabalho guarda a cópia do modelo (decisão 4). Quando o modelo de onde ela veio tem uma revisão nova, o Apud sabe dizer o que mudou (a diferença, valor a valor) e aplicar só o que a pessoa aceitar. A tela é da 4b.
3. **A peça trocável das citações** (decisão 12): por exemplo, a forma da ABNT com as citações e referências da APA. Com a lista única, a peça é o elemento "Citações e referências" inteiro (as regras e o estilo CSL). Decidir com o Francisco como ela aparece no arquivo do modelo.
4. **O modelo com um estilo CSL importado** (decisões 9, 10 e 17):
   - o modelo guarda o estilo e, se ele for dependente, o estilo "pai";
   - **a lista de mudanças por cima** (decisão 10): a 4a guarda a lista. Quais mudanças valem em qualquer estilo (o limite do et al., os prenomes, o "e" ou "&", o sobrenome em maiúsculas, o nome curto da revista, as palavras) e como o Apud muda o arquivo do estilo por programa estão na prova (`claude/prova-v2-motor-referencias.md`). Combine com o Francisco o que entra agora e o que fica para a 5c;
   - **a citação no texto vem do processador** (decisão 17): num estilo importado, o citeproc-js monta a citação (numérica, notas, autor e página, autor e data), e o Apud acrescenta o que é dele (apud, "grifo nosso", "tradução nossa", fala de participante, o localizador digitado). **Escolha do Francisco (01/12/2026): o editor espera o worker para mostrar a citação.** O lugar já existe (`Motor.origem`);
   - conferir com um estilo importado de verdade: os dados como o Zotero os daria (`FORMA_DOS_DADOS` dá "csl"), o recuo do estilo (`ListaPronta.recuoDoEstilo`: decidir com o Francisco se o estilo importado sugere o recuo) e a lista inteira.
5. **O arquivo de modelo do Apud** (decisão 6), para compartilhar: as diferenças, as imagens (o logo), a revisão da base e o estilo CSL (com o pai, se for dependente). **Importar com conferência:** o Apud confere o arquivo e recusa, explicando, um arquivo estragado ou de um Apud mais novo.
6. **Pedido do uso (decisão 18):** os espaços antes, depois e entre as referências também em pontos e meia linha. **O Espaço entre blocos acompanha** (`LINHAS_DO_ESPACO`, a conferência em src/arquivos/formato.ts e a vista dele na tela, em src/editor/fluidez.ts). Isso muda o tipo do valor e o conversor, e vem antes do Word (o Word mede em pontos: `espacoEmPontos`, src/conversor/fluidez.ts).

## Pergunte ao Francisco antes (com a recomendação)
- **A divisão em partes**, depois de medir.
- **Onde ficam os modelos da pessoa** e **como se chama o arquivo de modelo** (a extensão, por exemplo `.apudmodelo`).
- **Como a peça trocável das citações aparece** no arquivo do modelo.
- **Quais mudanças por cima de um estilo importado entram agora** e quais ficam para a 5c.
- **O recuo da lista num estilo importado:** o do modelo, ou o do estilo como sugestão.
- **Se o .apud precisar mudar de versão** (o arquivo guarda algo novo): **pare e conte ao Francisco antes**, como na 5a-3.

## Regras que valem
- **Gabarito do código:** os 40 casos ficam **iguais**. Se o código mudar só por um comentário do modelo (uma revisão nova), explique no PR e grave de novo só depois de conferir que o PDF não mudou.
- **A prova e os artigos:** iguais ao gabarito, letra por letra.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** os 15 que abrem (o trabalho de teste das versões 8 a 18, o artigo APA das versões 12 e 18, em src/arquivos/exemplos/) e os dois artigos (testes/artigos/). Compare o PDF palavra por palavra e na posição, como na 5a. Os roteiros da 5a-3 estavam em /home/claude/medir e não estão no repositório. O jeito de refazer está em `claude/estado-v2-etapa-5-parte-1.md`, em "Conferido":
  - um script `.mts`, para aceitar o `await` no topo, importando o repositório por caminho;
  - gera o PDF de cada caso (`comoOsCasosSaem.completo = true`) e de cada .apud (`lerArquivo` com os modelos da pasta), com as imagens achadas pelo código da imagem (o começo do SHA-256 no nome);
  - tira o texto com as posições por `pdftotext -bbox`, antes (num `git worktree` do `main`) e depois.

  Sem pdftotext no GitHub: nos testes, use uma sonda no Typst (`compilador.query`).
- **Paridade:** tudo funciona em qualquer norma (decisão 24); o teste de paridade continua passando, e um modelo novo entra nele sozinho.
- **Para a 6 (Word):** diga no PR o que muda no que vai para o Word (decisão 33).

## Ao fim da 4a (de cada parte)
1. **PR** com a explicação em linguagem simples e o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, exemplo-pdf, vite build e a comparação dos .apud de verdade).
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado:** um documento novo, `claude/estado-v2-etapa-4-parte-1.md`. Atualize também:
   - o mapa em `claude/instrucoes-de-trabalho.md`;
   - o item 8 em `claude/v2-modelos-configuraveis.md`;
   - `claude/pendencias.md`.
4. **No fim da última parte, escreva o prompt da 4b** (`claude/prompt-v2-etapa-4b.md`, Sonnet): as telas dos modelos, o item 9 da ordem.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). O clone é raso: `git clone --depth 1 https://github.com/apud-editor/apud`.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`. Para mudar o corpo depois: `gh api -X PATCH repos/apud-editor/apud/pulls/<n> -F body=@arquivo`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push -u origin <ramo>`.
  - Para esperar os testes do GitHub ("testes" e "windows"), use um laço `until … do sleep 10; done` nos check-runs do commit (`gh api repos/apud-editor/apud/commits/<sha>/check-runs`), com `timeout` de até 560000 ms. Confira também que já há 3 check-runs (os dois de testes e o do Windows) antes de dar por terminado.
- **Ambiente:**
  - sem internet livre, só os repositórios de pacotes e o GitHub. **Um estilo CSL do Zotero de verdade** (para o estilo importado) não se baixa daqui: peça ao Francisco o arquivo .csl (por exemplo, o de uma revista que ele usa) ou use os da prova, se estiverem no repositório;
  - o clone precisa de `npm ci` (o citeproc-js vem do GitHub pelo npm, preso ao commit);
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`, e os do editor, um `EditorState` com o esquema de `extensoesDoApud`;
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`). Para ler um .apud fora do Vite, use `lerArquivo(texto, embutido)` com `carregarModelo` de scripts/prova-lib.ts e os estilos lidos de modelos/estilos;
  - nos scripts e nos testes, o conversor com a lista montada na hora é `documentoParaTypstComLista` (src/conversor/com-lista.ts); `documentoParaTypst` sozinho pede a lista pronta;
  - `npm run artigos` grava de novo os .apud dos dois artigos de teste (testes/artigos/): restaure-os (`git checkout`) antes de medir os .apud de verdade, e grave-os de novo no fim, se o formato ou os modelos mudarem.
- **Chrome de verdade:**
  - está em `/usr/bin/google-chrome` (Playwright em Python, com `args=["--no-sandbox"]`). A prévia roda com `npx vite --port 5173` (depois, `pkill -f "vite --port 5173"`);
  - na primeira vez depois de uma dependência nova (o citeproc-js, ao abrir a Prévia), o Vite recarrega a página sozinho: espere e tente de novo;
  - para abrir um .apud na prévia do navegador, ponha o texto dele no `localStorage`, na chave `apud:previa:<nome>.apud`, como `{ conteudo, modificado }`, e recarregue a página.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
