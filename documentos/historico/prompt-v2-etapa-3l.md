Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3l-1, as tabelas por dentro**: a largura das colunas e o Quadro feito como tabela. É o item 5 da ordem de `claude/v2-modelos-configuraveis.md` (os dois ficaram para depois na 3f). A 3k terminou em 30/11/2026:
- **3k-1a** (página e numeração): PR #59, commit e246efb;
- **3k-1b** (autores com várias afiliações e as marcas do MLA): PR #60, commit 0cfcf61;
- **3k-2** (as telas): PR #61, commit 6d72b35.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3l-1 é do Opus:** muda o formato do .apud (versão 17), o conversor do PDF e o que vai para o Word.

**Não comece a 3l-2 (as telas, Sonnet)** nem a 3m. Um PR para a 3l-1, com o merge só depois do "sim" do Francisco e com os testes verdes. Se a parte crescer, proponha dividir (como a 3k-1 virou 1a e 1b) antes de programar.

## Onde estamos
- **Confira no `main`** que o PR #61 está lá (commit 6d72b35).
- **Hoje:**
  - .apud na **versão 16**;
  - gabarito do código com **34 casos**;
  - **1441 testes**;
  - modelos: Em branco revisão 8, ABNT 17, APA 14, exemplo 9.
- **Leia `claude/estado-v2-etapa-3-parte-2.md`** (a 3f: a grade da tabela, as junções, os alinhamentos, os fios e a tabela longa do IBGE) e **`claude/estado-v2-etapa-3-parte-6.md`** (a 3k inteira).
- **Leia `claude/prova-v2-word.md`**, em "O que a 3j, a 3k, a 3l e a 3m devem guardar": a largura das colunas guardada como **medida ou proporção**, que o Word escreve em cada coluna; o Quadro como tabela com **todas as bordas**; e nenhuma regra nova dependendo de algo que só o Typst faz (medir um texto na hora, dividir o espaço que sobra).
- **Leia `claude/pendencias.md`** e **`claude/v2-paridade-entre-as-normas.md`** (tudo funciona em qualquer norma, com a nota discreta quando a norma não pede).

## O que já existe (confirme lendo o código)
- **A tabela** (`Tabela` em src/documento/modelo.ts): `linhas` (cada célula é um texto com trechos), `cabecalho`, `juncoes`, `alinhamentos`, `fios` e `excecoes`. As contas da grade estão em src/documento/tabela.ts (`conferirGrade`, `mapaDaGrade`, `gradeDoEditor`, `gradeParaOEditor`).
- **A largura da tabela** (Ilustrações › Tabela › largura): "largura do texto" ou "largura do conteúdo" (IBGE). Hoje as colunas saem pela conta do Typst (`table(columns: colunas, …)` em src/conversor/typst.ts, função `grade(colunas, topo)`), sem largura guardada por coluna. Veja como a "largura do conteúdo" é medida: ela depende de o Typst medir o texto, e o Word não mede. Decida como isso fica para o Word.
- **O Quadro hoje** é uma **figura** com `especie: "quadro"` (uma imagem), contada separada pela ABNT ("Quadro 1") nas espécies das ilustrações (Ilustrações › Figura › espécies) e na lista de ilustrações. O trabalho de teste tem um (testes/trabalho-de-teste/quadro-demandas.png).
- **A tabela longa (IBGE):** número, título e cabeçalho repetidos, "(continua)", "(continuação)", "(conclusão)" e o fio do fim só na última página. **Qualquer mudança precisa preservar isso** (o gabarito e o trabalho de teste têm uma tabela de 40 linhas).

## O que a 3l-1 entrega (por dentro)
**1. A largura das colunas**
- Guardada **na própria tabela** (é dado desta tabela, como as junções), como **medida ou proporção**, para o Word escrever em cada coluna. Proponha a forma (por exemplo, uma proporção por coluna, que soma a largura da tabela; ou "automática" quando a pessoa não mexe) e conte.
- Sem a largura guardada, o PDF sai **exatamente como hoje** (o gabarito antigo não muda).
- Inserir ou tirar coluna, juntar e separar células e colar uma tabela não podem deixar a lista de larguras errada: ponha a conta em src/documento/tabela.ts, com testes.
- **Para o Word:** a largura de cada coluna como valor pronto (sem medir texto).

**2. O Quadro feito como tabela**
- Um Quadro escrito como tabela (texto, com todas as bordas), contado como "Quadro" (a espécie), e não como "Tabela": numeração, lista de ilustrações, referência cruzada e o rótulo seguem a espécie.
- **Pergunte ao Francisco antes** de decidir:
  - se o Quadro fica como **espécie da tabela** (`Tabela.especie?: "quadro"`), ou como outra coisa;
  - o que acontece com o Quadro-imagem que já existe (continua como figura com espécie "quadro"? os dois convivem?);
  - na APA, que não tem quadro (tudo é Tabela ou Figura), como ele sai (pela paridade: sai, com a nota discreta).
- **Os fios:** o Quadro tem todas as bordas (a ABNT distingue tabela, aberta nas laterais, de quadro, fechado). Decida se isso é uma regra do modelo (um elemento `ilustracoes.quadro`, ou a forma da espécie) e conte.
- **Para o Word:** o Quadro como tabela com todas as bordas.

**3. No modelo**
- Toda regra nova entra pela decisão 8 de claude/v2-modelos-configuraveis.md: com a fonte na norma e com o valor que o PDF já tinha (gabarito igual).
- As linhas novas no painel (src/modelos/painel.ts), para a 3l-2 desenhar.

## O arquivo .apud versão 17
- **Nenhum dado se perde:** um arquivo até a 16 abre como está; ao gravar, só a versão muda (e a cópia do modelo ganha as propriedades novas, se houver).
- Um arquivo da versão 18 é recusado, explicando.
- **Guarde um exemplo de verdade da versão 16** nos testes (`src/arquivos/exemplos/trabalho-de-teste-versao-16.apud`, gerado do `main` em 6d72b35), como as partes anteriores.
- Na conferência ao abrir, uma lista de larguras que não fecha com as colunas da tabela estraga os dados: recuse, com o motivo.

## Perguntar antes ao Francisco
- As três perguntas do Quadro, acima.
- Se a largura das colunas precisar de uma escolha dele (por exemplo, se a "largura do conteúdo" do IBGE continua medida pelo Typst no PDF e sai como "automática" no Word).
- Qualquer mudança no PDF de um trabalho que não use as coisas novas.

## Regras que valem
- **Nenhum dado se perde:** teste salvar e reabrir com larguras, com colunas inseridas e tiradas, com junções e com o Quadro.
- **Gabarito do código:** os 34 casos ficam **iguais**; os casos novos entram no fim.
- **Paridade:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Telas:** só o mínimo para não quebrar (a 3l-2 faz as telas). Se precisar mexer em tela, conte no PR.

## Ao fim da 3l-1
1. **PR** com a explicação em linguagem simples e o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, PDF antes e depois página por página nos trabalhos de teste e num .apud antigo de verdade).
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (um documento novo, `claude/estado-v2-etapa-3-parte-7.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 5 em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da 3l-2** (`claude/prompt-v2-etapa-3l-2.md`, Sonnet): as telas da largura das colunas (arrastar a divisa da coluna no editor? campo no painel? decidir e perguntar) e do Quadro.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
  - Push com `git -c push.negotiate=true push -u origin <ramo>`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo. No clone raso, o `git status` só mostra o ramo remoto depois de `git config --add remote.origin.fetch '+refs/heads/<ramo>:refs/remotes/origin/<ramo>'`.
  - Para esperar os testes do GitHub ("testes" e "windows"), use um laço `until … do sleep 20; done` em segundo plano, e não `sleep` solto.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: os testes de tela usam `renderToStaticMarkup`. **O projeto não usa prettier: não rode.**
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`, e recarregue. `npm run trabalho-de-teste` grava o trabalho de teste em testes/trabalho-de-teste/saida.
  - Os menus são `role="menuitem"` (por exemplo, Arquivo › "Configurações do trabalho…", Modelo › "Página e numeração…"); as normas no menu Modelo são `menuitemradio`.
  - O 404 do console foi resolvido na 3k-2: um erro no console agora é de verdade.
- **PDF:** `pdftotext` está instalado, para conferir o texto de cada página de um PDF montado com o `NodeCompiler` (o jeito está em src/conversor/afiliacoes.test.ts e pagina.test.ts).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
