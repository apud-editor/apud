Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3l-2, as telas das tabelas**: a largura das colunas e o Quadro feito como tabela. É a segunda metade do item 5 da ordem de `claude/v2-modelos-configuraveis.md`. A 3l-1 (por dentro) terminou em 30/11/2026: PR #62, commit 1044187.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3l-2 é do Sonnet:** só tela. Se precisar mexer no formato do .apud, no conversor do PDF ou nos modelos, pare e avise (isso seria do Opus).

**Não comece a 3m.** Um PR para a 3l-2, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **Confira no `main`** que o PR #62 está lá (commit 1044187).
- **Hoje:** .apud na **versão 17**; gabarito com **37 casos**; **1487 testes**; modelos Em branco 9, ABNT 18, APA 15, exemplo 10.
- **Leia `claude/estado-v2-etapa-3-parte-7.md`** (a 3l-1 inteira, com os nomes que esta parte usa) e **`claude/pendencias.md`** ("Deixado pela 3l-1").
- **Antes de qualquer tela**, abra o protótipo (guia visual) e lembre das referências de UX/UI do Francisco (claude/v2-prototipo-guia.md e claude/v2-ux-referencias.md). Diga, ao propor, o que tomou de cada referência.

## O que já existe (por dentro, da 3l-1)
- `Tabela.larguras` (% da largura do texto, uma por coluna) e as contas em src/documento/tabela.ts: `completarLarguras`, `largurasIguais`, `inserirColuna`, `tirarColuna`, `conferirLarguras`, `LARGURA_MINIMA_DA_COLUNA`.
- No editor, a largura é o `colwidth` das células; `VistaDaGrade` já desenha as colunas em %; o plugin `completarAsLarguras` dá a largura à coluna nova; `largurasDaGrade(no)` lê as larguras de uma grade (src/editor/tabela.ts).
- `Tabela.especie: "quadro"`, com o atributo `especie` no nó da tabela; o elemento `ilustracoes.tabela.quadro` (`ELEMENTO_DO_QUADRO`), com o painel (src/modelos/painel.ts) e o "Só neste quadro".
- `notaDoQuadro(b, modelo, nomeDaNorma)` (src/modelos/ilustracoes.ts): a nota discreta da APA.

## O que a 3l-2 entrega (telas)
**1. A largura das colunas.** Proponha e **pergunte ao Francisco** antes de programar:
- **como escolher a largura:** arrastar a divisa entre as colunas no editor (como o Word e o Google Docs), um campo por coluna (na barra da tabela ou no painel), ou os dois. Lembre: o TipTap tem o "columnResizing" pronto, mas ele trabalha em pixels; a 3l-1 guarda em %. A conversão é da tela;
- **como voltar à automática** ("Largura automática", que tira a lista) e **distribuir as colunas** (`largurasIguais`);
- **onde aparece a largura da tabela** (a soma), e o que fazer quando tirar uma coluna deixa a tabela mais estreita (hoje fica assim, como no Word).

**2. O Quadro feito como tabela.** Proponha e pergunte:
- **como criar um quadro:** no menu Inserir ("Quadro", ao lado de "Tabela"), na barra da tabela ("É um quadro"), ou os dois; e como voltar a ser tabela;
- **o quadro da barra** ("No PDF: Tabela · …") e a janelinha passam a dizer "Quadro" num quadro;
- **a nota discreta** (`notaDoQuadro`) no bloco do quadro, quando a norma não tem quadro (APA), como a nota da Abertura (paridade: tudo funciona em qualquer norma);
- o **painel do Quadro** (o elemento já existe) abre pelo ⚙ e pelo "Mais opções…".

## Regras que valem
- **Nada muda por dentro:** o formato do .apud, os modelos e o código Typst do gabarito (37 casos) ficam iguais.
- **Nenhum dado se perde:** teste salvar e reabrir com larguras escolhidas pela tela, com colunas inseridas e tiradas, e com tabela ↔ quadro.
- **Paridade:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Chrome de verdade**, nos dois temas, em 1400 e 1000 px, sem erros no console.

## Ao fim da 3l-2
1. **PR** com a explicação em linguagem simples e o que o Claude já testou.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (acrescente a 3l-2 em `claude/estado-v2-etapa-3-parte-7.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 5 em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da 3m** (`claude/prompt-v2-etapa-3m.md`, Opus por dentro): o item 6 da ordem (escrever com fluidez).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push -u origin <ramo>`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
  - Para esperar os testes do GitHub ("testes" e "windows"), use um laço `until … do sleep 20; done`.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: os testes de tela usam `renderToStaticMarkup`. **O projeto não usa prettier: não rode.**
- **Testes no GitHub:** o ambiente do GitHub **não tem o `pdftotext`**. Para conferir o PDF num teste, use uma sonda no Typst (`compilador.query`, como em src/conversor/afiliacoes.test.ts e tabelas.test.ts). O `pdftotext` só serve para conferir à mão, aqui.
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, recarregue e clique no nome do trabalho. `npm run trabalho-de-teste` grava o trabalho de teste (que tem um quadro feito como tabela e a tabela longa com larguras) em testes/trabalho-de-teste/saida.
  - Os menus são `role="menuitem"`; a Prévia abre pelo botão com `aria-label="Prévia"`; a barra da tabela tem os botões "+ Coluna" e "− Coluna".
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
