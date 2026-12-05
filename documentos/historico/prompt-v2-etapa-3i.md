Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3i da etapa 3: citar mais leve**. Ela deixa a janela de citar e de editar a citação com só a obra e a página à vista, e o caso comum (trocar a página, trocar a obra) feito sem abrir a janela inteira.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada parte em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa pode estar no Sonnet:** a 3i é só tela. Se aparecer algo que mexa em qualquer um destes pontos, **pare e me avise** (aí é Opus):
- o formato do .apud;
- o conversor;
- os valores dos modelos;
- o motor de citações (`src/citacoes/motor.ts`);
- o modelo da citação em `src/documento`.

**Não comece as partes seguintes do plano** (provas, 3j, 3k, 3l, 3m, 5a…).

## Plano novo da V2 (decisão 25, 30/11/2026)
**Leia `claude/v2-modelos-configuraveis.md`.** A ordem da V2 mudou, e a 3i continua sendo a próxima parte. Duas coisas dele valem para a 3i:
- **Deixar espaço para o "escrever à mão".** Uma parte futura (5d, Decisão 6) vai pôr "Escrever à mão" e "Voltar ao automático" na mesma janela de citar e na janelinha de editar. **Não construa isso agora**, mas desenhe as duas telas de modo que essa opção caiba depois sem refazê-las (por exemplo, como mais uma linha em "Mais opções…" ou no menu da janelinha). Conte no PR onde ela vai caber.
- **A janela não pode depender do sistema de citação.** Os sistemas numérico e de notas vão entrar antes do Word (parte "Sistemas"). Na janela, obra, página e "Mais opções" têm de servir também quando a chamada for um número ou uma nota. Não escreva nada que suponha "autor e data" na tela; o texto da citação vem sempre do motor.

## Onde estamos
- A etapa 3 está quase fechada: 3a a 3h feitas. A 3h foi o PR #53 (por dentro, Opus) e o PR #54 (as telas, Sonnet), os dois com merge em 29/11/2026. Depois veio a **paridade entre as normas** (PR #55, Opus, merge em 29/11/2026). **Confira no `main` que o #55 está lá.**
- **Leia `claude/v2-paridade-entre-as-normas.md`**: a norma é só ponto de partida e nunca esconde nem bloqueia uma ferramenta. **Vale para a 3i:** a janela de citar e a janelinha de editar têm de oferecer os mesmos campos em qualquer norma (ABNT, APA ou um modelo da pessoa). O que for próprio de uma norma (por exemplo, "[ênfase adicionada]" na APA) muda só o texto que o motor escreve, não o que a tela mostra.
- Hoje:
  - o .apud está na **versão 13**;
  - o gabarito do código Typst tem **21 casos**;
  - há **1253 testes** (o `src/conversor/paridade.test.ts` confere todos os modelos);
  - modelos: Em branco revisão 5, ABNT 14, APA 11, exemplo 6.
- A 3i **não muda o formato nem o PDF**: o código Typst do gabarito (21 casos) tem de continuar igual.

## Os pedidos do Francisco
**Ao testar a etapa 1.5 (24/11/2026):** o "@" com a lista embaixo do cursor e o reconhecimento da citação escrita à mão funcionaram bem. Mas a **janela completa de citar e de editar a citação é pesada de usar ("overwhelming")**: muitos campos de uma vez. Ela abre por "Mais opções…", pelo botão Citar, ou ao clicar numa citação. O que melhorar:
- Mostrar **primeiro só o essencial: a obra e a página**.
- Deixar o resto escondido até a pessoa pedir: várias obras numa citação, apud, grifo, tradução, fala sem referência, autor no texto, tempo do vídeo ou áudio e os outros localizadores.
- O **caso comum de editar (trocar a página, trocar a obra) deve dar para fazer sem abrir a janela inteira**, no mesmo estilo da lista do "@".
- Aproveitar o visual novo (tema claro e escuro, ícones Tabler).
- **Sem mudança no modelo da citação** (`Citacao`, em `src/documento`): o que a janela grava tem de continuar igual. Abrir e salvar uma citação sem mexer devolve a mesma citação (isso já é testado em `src/citacoes/janela.ts`; mantenha).

**Ao usar o Apud (30/11/2026), entram também na 3i:**
- **Citar várias obras sem abrir a janela**, a partir do "@" ou da janelinha (por exemplo, acrescentar outra obra à citação que está sendo feita). A `Citacao` já aceita várias obras; é só tela.
- **O localizador na hora de escrever** (decisão 24 de `claude/v2-modelos-configuraveis.md`, escolha do Francisco). Com o cursor logo depois de uma citação, o que a pessoa digita depois da vírgula **entra sozinho** na citação, e o Ctrl+Z desfaz:
  - ", 15" vira (Silva, 2019, p. 15), com o rótulo do modelo;
  - ", 3:20" vira o tempo do vídeo ou áudio;
  - ", art. 5" vira o artigo; ", cap. 2", o capítulo; e assim com os outros localizadores que o motor já aceita;
  - vale também para a citação com o autor no texto: Silva (2019) vira Silva (2019, p. 15).

  Quando depois da vírgula não vem número nem localizador, como em "(Silva, 2019), que afirma…", é só pontuação e nada muda. A juntada é uma mudança só no Ctrl+Z, que devolve a vírgula e o texto como foram escritos. O localizador continua numa linha da janelinha, para trocar depois.
- **"Lista de referências" no menu Inserir** (hoje ela só entra pela barra "/").
- **Reproduzir o erro do tamanho da citação longa na APA** (descrito em `claude/pendencias.md`). Se o erro for só da tela, corrija nesta parte. Se for do conversor ou do modelo, **não corrija**: anote o que achou na pendência e me avise (vai para a 3j-1, no Opus).

## O que já existe (confirme lendo o código)
- `src/citacoes/janela.ts`: lógica pura da janela completa. Transforma o que a pessoa preenche numa `Citacao`, validada por `conferirCitacao`. Só recusa o que não dá para montar (sem obra, sem "quem fala", mesma obra duas vezes). Citação direta sem página só avisa.
- `src/editor/JanelaDeCitacao.tsx`: a janela completa (a tela).
- `src/citacoes/rapida.ts` e `src/editor/arroba.ts`: o "@" com lista (`consultaRapida`, `obrasDoArroba`, `citacaoRapida`, localizador depois da vírgula: `@silva, p. 15`). A leitura do localizador de `rapida.ts` pode servir também para o localizador digitado depois da citação.
  - Enter insere; Shift+Enter põe o autor no texto.
  - "Mais opções…" abre a janela completa; "Cadastrar uma referência…" abre a gaveta.
- `src/editor/reconhecer.ts`: o reconhecimento de citação escrita à mão (sublinhado pontilhado, Tab transforma).
- `src/editor/citar.ts`: inserir, editar e remover citação no editor (clicar na citação, ou Enter com ela selecionada, edita ou remove).
- Menu Inserir (`src/telas/menus.ts`): Citação (@), Figura…, Tabela, Nota de rodapé, Referência cruzada…, Quebra de página, Apêndice, Anexo e Glossário. Também o botão "Citar @" da barra e a janela vermelha ou âmbar dos avisos (`AvisoDeCitacao`).
- **A 3h-2 deixou o editor com a Estrutura (barra da esquerda) escondível** (botão e Alt+E) e a margem menor quando um painel está aberto: a janela de citar convive com isso.
- **O PR #55 trouxe a janela da troca de norma** (src/telas/TrocaDeNorma.tsx), com o mesmo jeito das outras janelas (Esc, Tab preso, `aria-modal`).

## Decisões já tomadas (não reabrir)
- **O Apud monta as citações no texto com regras do próprio modelo**, nas duas normas; a citação é um elemento ligado à obra, com o texto escrito pelo motor, na norma.
- **Dado faltando:** o Apud monta e avisa; não impede o PDF.
- **Paridade entre as normas** (PR #55): nada da tela depende da norma para aparecer.
- **O editor não imita o PDF** (decisão 12). Cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.
- **Protótipo** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN): guia, não molde. Pequenos ajustes você decide e conta no PR. **Mudança de disposição, de cor, de ícone ou do jeito de uma funcionalidade: pergunte antes.**
  - A forma de "esconder o resto" da janela (seções que abrem com um clique, ou uma segunda janelinha) é uma decisão de jeito: **proponha uma ou duas formas e pergunte** antes de construir.
  - O mesmo vale para o jeito de acrescentar uma segunda obra sem a janela.
  - O localizador digitado depois da citação já está decidido (junta sozinho).
- Pergunte antes também se for **mudar um atalho** (Alt+R, Alt+P, Alt+O, Alt+F e Alt+E já existem) ou **tirar** algum campo da janela (o objetivo é esconder, não perder função).

## O que a 3i entrega
1. **Janela de citar com só a obra e a página à vista.** Os outros campos ficam recolhidos, com um jeito claro de abri-los ("Mais opções" ou parecido). Quem precisa de apud, grifo, tradução, várias obras ou fala acha tudo, como hoje.
2. **Editar a citação já escrita sem a janela inteira:** ao clicar numa citação, uma **janelinha pequena embaixo dela** (no estilo da lista do "@") com a obra e a página; trocar a página e trocar a obra se faz ali. "Mais opções…" abre a janela completa.
3. **Várias obras sem a janela e o localizador na hora de escrever** (pedidos de 30/11/2026).
4. **"Lista de referências" no menu Inserir.**
5. **Teclado:** Esc fecha, Enter confirma, setas na lista de obras; foco e leitor de tela como no resto (`aria-label`).
6. **Lógica em funções puras**, testadas sem navegador (`EditorState` do ProseMirror e `renderToStaticMarkup`):
   - o que cada tela mostra e o que grava;
   - uma citação aberta e confirmada sem mexer sai **idêntica**;
   - as telas mostram os mesmos campos em ABNT e em APA;
   - para o localizador digitado: o que junta (", 15", ", 3:20", ", art. 5", ", cap. 2") e o que não junta (", que", ", e", "; 2019"), e que um Ctrl+Z devolve o texto como foi escrito.
7. **O lugar reservado do "escrever à mão"** (ver "Plano novo"), só no desenho, explicado no PR.
8. **O erro do tamanho da citação longa na APA** reproduzido; corrigido se for de tela, ou anotado para a 3j-1.
9. **README.md e modelos/LEIA-ME.md atualizados**, como pede a seção "No repositório" de `claude/pendencias.md` (só documentação).

## Verificação antes do PR
- Rode `npm test`, `npx tsc`, `npm run conferir-modelos`, `npm run codigo` (21 iguais), `npm run prova`, `npm run artigos` e `npx vite build`.
- **Editor num Chrome de verdade:** `/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório. Rode `npx vite --port 5199`.
  - **Onde testar:** nos dois temas; em 1400 e 1000 px, também com a Prévia aberta; em ABNT e em APA.
  - **O que testar:**
    - inserir uma citação pelo "@", pelo botão e pelo menu;
    - clicar numa citação, trocar a página, trocar a obra;
    - acrescentar uma segunda obra sem a janela;
    - digitar ", 15", ", 3:20" e ", art. 5" logo depois de uma citação, e ver que ", que afirma" continua texto;
    - desfazer a juntada com Ctrl+Z;
    - abrir "Mais opções": apud, grifo, várias obras e fala sem referência;
    - inserir a Lista de referências pelo menu;
    - Esc, Enter e Ctrl+Z;
    - salvar e reabrir.
  - **Detalhes da prévia no navegador:**
    - o trabalho fica no localStorage na chave `apud:previa:<arquivo>`, **dentro de um envelope** `{"conteudo": "<o texto do .apud>", "modificado": <número>}`;
    - ponha também `apud:tema`;
    - se o seu script recolocar o trabalho a cada recarga, ele apaga o que o Apud salvou: só ponha se a chave não existir;
    - o trabalho do Painel abre clicando em `button.linha`;
    - o trabalho de teste (`npm run trabalho-de-teste`) tem 27 obras e citações de todos os jeitos. Ao trocar a norma dele no teste, aparece a janela da troca de norma: feche com "Deixar como está".
- No PR, peça ao Francisco só o que depende do Windows.

## Ao fim da 3i (depois do merge)
- Atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": a 3i). O estado da etapa 3 está em `claude/estado-v2-etapa-3.md` e nas partes 2 e 3; a 3i vai no fim de `claude/estado-v2-etapa-3-parte-3.md`. **A etapa 3 não fecha com a 3i:** pelo plano novo, ainda vêm a 3j (Abertura completa), a 3k (página e numeração), a 3l (tabelas) e a 3m (escrever com fluidez).
- Marque a 3i como feita em `claude/v2-decisoes.md` (ordem de construção e "Em aberto": o item "Janela de editar a citação é pesada de usar") e em `claude/plano-v2-etapa-3.md`.
- **Faça a "Arrumação dos documentos" de `claude/pendencias.md`.** Ela inclui:
  - copiar as decisões 24 e 25 para `claude/v2-decisoes.md`;
  - trocar a ordem de construção pela nova.

  Depois, tire os itens feitos de `claude/pendencias.md` e os trechos correspondentes da lista "Trechos velhos conhecidos" de `claude/instrucoes-de-trabalho.md`.
- Se o Francisco pedir, escreva o prompt da próxima parte: as **duas provas pequenas** (Word e motor de referências), no Opus. Elas respondem perguntas e não entregam recursos. O resultado de cada uma vai para um documento do projeto e pode mudar o plano. O que cada prova responde está em `claude/v2-modelos-configuraveis.md`.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
    - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
    - Atualizar a descrição: `gh api -X PATCH repos/apud-editor/apud/pulls/N -F body=@arquivo`.
    - Merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`.
    - CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`.
  - Abra o PR já pronto para revisão. Não dá para apagar branches remotas.
  - Faça o push com `git -c push.negotiate=true push`. Se ele for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (com acesso de escrita) e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: lógica em funções puras, tela com `renderToStaticMarkup` ou `EditorState`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro. O `claude/estado-do-projeto.md` e o `claude/v2-decisoes.md` são grandes: grave-os em partes, ou use documentos separados, para não estourar o limite de uma resposta.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
