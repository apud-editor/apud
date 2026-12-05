Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5a-3, a lista única de regras de citação**. É o último pedaço do item 7 da ordem de `claude/v2-modelos-configuraveis.md` (a 5a). A 5a-1 (PR #67, commit 17ee1f6) e a 5a-2 (PR #68, commit cf972d0) estão no `main` desde 01/12/2026.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus.

**A 5a-3 é do Opus:** são as regras das normas, o motor de citações e os três modelos (código central e interpretação de norma). Não tem tela nova; se precisar de uma, ela fica para depois, no Sonnet.

Um PR, com o merge só depois do "sim" do Francisco e com os testes verdes. **Não comece a 4a.**

## Onde estamos
- **Confira no `main`** que os PRs #67 e #68 estão lá.
- **Hoje:**
  - .apud na **versão 18**;
  - gabarito do código com **40 casos**, todos iguais;
  - **1635 testes**;
  - modelos: Em branco revisão 10, ABNT 19, APA 16, exemplo 11.
- **Leia, nesta ordem:**
  - **`claude/estado-v2-etapa-5-parte-1.md`** (a 5a-1 e a 5a-2, os nomes novos e as lições);
  - o item 7 e as decisões 10, 11, 12, 16, 17 e 24 de `claude/v2-modelos-configuraveis.md`;
  - o item 10 da ordem (a 5c), que diz o que a 5a-3 deixa marcado;
  - `claude/v2-paridade-entre-as-normas.md` (a decisão 24);
  - `claude/pendencias.md`.

## O que existe hoje (confirme lendo o código)
- **Dois esquemas de regras**, um por norma: src/perfis/esquema-abnt.ts e esquema-apa.ts (os perfis da versão 1). `esquemaDeCitacoes(modelo)` escolhe um pela "norma do modelo" (`normaDoModelo`, o primeiro da cadeia depois do Em branco, em src/modelos/ponte.ts). `perfilDeCitacoes` monta, do elemento "Citações e referências" do modelo, as regras que o motor lê.
- **Medido na 5a-2:** são **133 regras** de citação e referência nos dois esquemas, e 4 delas com tipos diferentes nas duas normas: "citação, destaque seu", "citação, tradução sua", "referências, prenomes" e "citação, mesmo autor e ano". A maioria existe só numa das normas, com uma opção só ("só a entidade principal", "acrescentar iniciais").
- **O motor lê a regra pela presença:** `regras.tem("citação, entidade subordinada")` e `temRegra(perfil, …)` querem dizer "a regra existe e não está desligada". Num modelo sem a regra, a forma não é aplicada. Os nomes lidos pelo motor estão em src/citacoes/motor.ts, src/citacoes/preparar.ts, src/citacoes/limite.ts e src/referencias/escolhas.ts.
- **A ligação com o estilo CSL** (as marcas `<!-- apud: … -->`, src/perfis/csl.ts) vem do esquema da norma. Ela é, de verdade, do estilo: o "referências, prenomes" liga atributos diferentes no abnt.csl e no apa.csl.
- **Já resolvido na 5a-2:** a "forma dos dados" (onde cada dado vai para o estilo ler) vem do estilo, e não da norma (`FORMA_DOS_DADOS`, src/citacoes/preparar.ts). É o mesmo caminho para as ligações do CSL.
- **As "Escolhas do autor"** (src/referencias/escolhas.ts) leem as mesmas regras. A decisão 11 diz que elas passam a fazer parte das regras na 5c; a 5a-3 só não pode quebrá-las.

## O que a 5a-3 entrega
Pronta quando houver **uma lista só de regras de citação e referência para todas as normas**, sem o ramo por norma, e **o PDF de todos os trabalhos sair igual**.

1. **Uma lista só de regras** (um esquema único, por exemplo src/modelos/citacoes.ts), com cada regra valendo em qualquer modelo (paridade, decisão 24). O que hoje é "a regra existe" vira um valor: por exemplo, "citação, entidade subordinada: só a entidade principal | o nome inteiro". O Em branco dá o valor neutro, e a ABNT e a APA escrevem o seu. Os 4 tipos diferentes viram um tipo só, que aceita os valores das duas normas.
2. **Sem `normaDoModelo` e sem `esquemaDeCitacoes`** para escolher regras. As ligações com o CSL passam a ser do estilo (como a forma dos dados): cada estilo do Apud diz o que cada valor muda nele.
3. **O motor lê valores, e não presença.** O comportamento de hoje fica igual: com os valores da ABNT e da APA, cada chamada e cada referência saem como hoje.
4. **O autor-página do MLA e o autor e data do Chicago** (decisão 16) cabem nos valores das mesmas regras, sem código novo por norma:
   - **MLA, "(Silva 23)":** o ano desligado, a página sem rótulo e sem vírgula entre o autor e a página;
   - **Chicago, "(Silva 2019, 23)":** sem vírgula entre o autor e o ano, com vírgula antes da página.

   Um teste monta essas chamadas com um modelo de teste (não um modelo pronto: MLA e Chicago entram depois da V2).
5. **As marcas para a 5c** (pedidos do Francisco depois da 3l-2; item 10 da ordem):
   - a lista já prevê as formas **"nome completo"** e **"só o ano"** da citação. "Só o ano" é o "suppress-author" do CSL, num estilo importado. As telas e o campo novo do cadastro ficam para a 5c;
   - **o lugar das iniciais** pode ser diferente entre parênteses e na narrativa (dois valores);
   - **a ordem das letras 2020a e 2020b** vira uma regra com valor ("pela data" ou "pelo título"), no lugar da presença de "citação, mesmo autor e ano, ordem das letras". As letras continuam calculadas pelo Apud (escolha do Francisco na 5a-2: o editor as mostra ao digitar), com a comparação do citeproc-js. O teste que confere as letras com a ordem da lista continua passando.
6. **Os modelos ganham revisão nova** (Em branco, ABNT, APA e o exemplo), com a nota da revisão em linguagem simples. Os trabalhos antigos abrem com o modelo que guardam (a cópia no .apud) e continuam iguais: **confira com os .apud de verdade**.

## Pergunte ao Francisco antes (com a recomendação)
- **Os nomes e os valores novos que aparecem nas Escolhas do autor e no painel:** mostre a lista das regras que mudam de forma e como cada uma vai aparecer para ele.
- **A citação num estilo importado** (decisão 17: vem do processador). Ela tem o mesmo problema das letras: o editor mostra a citação ao digitar, e o citeproc-js roda no worker. **Recomendação:** a 5a-3 só deixa o lugar (a citação pode vir "do Apud" ou "do estilo"), e o jeito de mostrar no editor se decide na 4a, com o estilo importado de verdade. Explique as opções em linguagem simples: mostrar a citação do Apud enquanto o worker responde; ou esperar o worker.
- **A divisão em dois PRs, se a medição mostrar que é grande demais** (por exemplo, por dentro e depois os modelos).

## Regras que valem
- **Gabarito do código:** os 40 casos ficam **iguais**. Se o código mudar só por um comentário do modelo (a revisão nova), explique no PR e grave de novo só depois de conferir que o PDF não mudou.
- **A prova e os artigos:** iguais ao gabarito, letra por letra.
- **Todo .apud de verdade abre e sai com o mesmo PDF** (os 13 que abrem, versões 8 a 17, e os dois artigos). Compare o PDF palavra por palavra e na posição, como na 5a (os roteiros da 5a estavam em `/home/claude/medir` e não estão no repositório: refaça a partir de `claude/estado-v2-etapa-5-parte-1.md`). Sem pdftotext no GitHub: nos testes, use uma sonda no Typst (`compilador.query`).
- **Paridade:** tudo funciona em qualquer norma (decisão 24); o teste de paridade continua passando.
- **O .apud não muda de versão,** a menos que a 5a-3 precise guardar algo novo: **se precisar, pare e conte ao Francisco antes.**
- **Para a 6 (Word):** nada muda no que vai para o Word; diga no PR se algo mudou.

## Ao fim da 5a-3
1. **PR** com a explicação em linguagem simples e o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, exemplo-pdf, vite build e a comparação dos .apud de verdade).
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado**: acrescente a 5a-3 em `claude/estado-v2-etapa-5-parte-1.md`, atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 7 em `claude/v2-modelos-configuraveis.md` (5a feita) e `claude/pendencias.md`.
4. **Escreva o prompt da 4a** (`claude/prompt-v2-etapa-4a.md`, Opus): os modelos por dentro, o item 8 da ordem. Inclua o que a 5a deixou para a 4a (a seção "Para a 4a" de `claude/pendencias.md`).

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
  - o clone precisa de `npm ci` (o citeproc-js vem do GitHub pelo npm, preso ao commit);
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`, e os do editor, um `EditorState` com o esquema de `extensoesDoApud`;
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`). Para ler um .apud fora do Vite, use `lerArquivo(texto, embutido)` com `carregarModelo` de scripts/prova-lib.ts e os estilos lidos de modelos/estilos;
  - nos scripts e nos testes, o conversor com a lista montada na hora é `documentoParaTypstComLista` (src/conversor/com-lista.ts); `documentoParaTypst` sozinho pede a lista pronta.
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python, com `args=["--no-sandbox"]`). A prévia roda com `npx vite --port 5173` (depois, `pkill -f "vite --port 5173"`). Na primeira vez depois de uma dependência nova, o Vite recarrega a página sozinho: espere e tente de novo.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
