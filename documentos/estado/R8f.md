# Estado da V2: R8f (começar, exportar e os menus)

Modelo: **Opus 5.5**. Etapa 8, as correções da revisão final. Roda ao mesmo tempo que a R8g e a R8h, em outras sessões; a que entrar por último refaz sobre o `main` e roda tudo de novo. Leva as linhas 29, 34, 43, 45, 52, 55, 65, 66, 67, 71 e 72 da lista final (`documentos/revisao-final/R7c-lista-final.md`). Segue a decisão do Francisco de 19/12/2026 sobre o artigo em ABNT (linha 65) e as respostas dele às perguntas 7 a 10 e 13 da lista. A janela "Atalhos do teclado" foi aprovada por ele nas fotos ("Aprovar como está").

Alguns termos: **modelo** é o arquivo da norma (`modelos/abnt.txt`); **regra** é uma linha dele; **gabarito** é o resultado guardado de um trabalho de prova (o código Typst que faz o PDF, o Word, o Markdown), que o teste compara com o de agora; **conversão** é o código que abre um arquivo de uma versão antiga e o traz para a nova sem perder nada.

## O que mudou
1. **O artigo, a resenha e o fichamento em ABNT começam no alto da primeira página** (linha 65). Antes, nasciam com uma página só para o título. Agora o título, o subtítulo e os autores ficam no alto da primeira página, o texto vem logo abaixo e a afiliação vai em nota de rodapé, como pede a NBR 6022.
   - **Tudo está no modelo,** não no código: a regra "existe" da página de título ganhou o valor novo **"só em artigo"**, e o resumo ganhou "página nova: **menos em artigo**" (sem isso, o resumo do artigo abria uma página nova). "Ocupa uma página própria: não" já estava no Em branco e passou a valer.
   - A página de título do artigo em ABNT mostra só as peças da NBR 6022: o título com o subtítulo, os autores e a afiliação. A disciplina, o professor e a data de entrega (do Em branco, que são do trabalho de estudante da APA) não entram, nem no PDF, nem no Word, nem no cartão da tela.
   - O título não leva número e não entra no sumário nem na Estrutura.
   - **A folha ao lado de "Novo trabalho"** mostra o mesmo: com o tipo "Artigo" em ABNT, os autores aparecem embaixo do título, como vão sair.
   - **Os trabalhos que já existem não mudam.** Cada `.apud` leva uma cópia do modelo; a cópia de antes ganha, na conversão, os valores que ela tinha ("sim" e a página nova do resumo), e o trabalho sai igual. Por isso **a versão do `.apud` e a do `.apudmodelo` subiram** (como na R6k-3): um arquivo da versão de antes, com um artigo ABNT de três autores e resumo, ficou em `src/arquivos/exemplos/artigo-abnt-versao-52.*`, gravado com o código do `main`, e o teste abre o arquivo e confere que o PDF (o código Typst), o Word e o Markdown saem iguais aos de antes.
   - **Nenhum trabalho abre perguntando por uma mudança que não o afeta:** as mudanças da regra "existe", da "página nova" e das peças da página de título entram caladas em "O modelo mudou" quando o trabalho não tem página de título. Se alguém pôs a página de título à mão num trabalho ABNT, a mudança das peças aparece na janelinha, para "Manter" ou "Atualizar".
   - A APA não muda. A revisão do ABNT subiu, com a nota.
   - Onde: `modelos/abnt.txt`, `src/perfis/valores.ts`, `src/modelos/elementos.ts`, `src/forma/abertura.ts` (`comecaEmPaginaNovaNaAbertura`, que agora recebe o tipo do trabalho), `src/modelos/mudou.ts`, `src/modelos/arquivo.ts` (`copiaDaVersao15`), `src/arquivos/formato.ts`, `FolhaDoNovoTrabalho.tsx`.
2. **"N obras com dados faltando · Ver" no Exportar** (linha 55). Uma linha discreta, cinza, embaixo do formato, só quando alguma obra **deste trabalho** tem dado faltando (a mesma regra do "faltam dados" da coluna Referências). Não impede exportar. "Ver" fecha a janela e abre a coluna Referências só com essas obras, com "Mostrar todas" para voltar. Onde: `JanelaDeExportar.tsx`, `contarObrasComFalta` em `src/referencias/faltam.ts`, `ObrasDaGaveta.tsx`.
3. **Os menus** (linhas 71, 72 e 34).
   - **Arquivo** ganhou "Novo trabalho…" (Ctrl+N), "Duplicar" e "Mostrar na pasta" (este, só no programa instalado; no navegador não há pasta). Os três **salvam antes**; se salvar falhar, ficam no trabalho e mostram o aviso da R8b ("O trabalho não está sendo salvo.").
   - "Novo trabalho…" abre a mesma janela da tela Trabalhos; o trabalho criado abre no lugar do atual.
   - **O Ctrl+N nunca abre uma janela nova do navegador** embutido: o Apud segura a tecla em todas as telas (`ligarOCtrlNDoPrograma` em `src/telas/ctrl-s.ts`).
   - "Duplicar" cria "Nome (cópia)" na mesma pasta e avisa "Cópia criada" com "Abrir".
   - **Ajuda** é o último menu, com "Atalhos do teclado" (F1) e "Sobre o Apud".
   - **A janela "Atalhos do teclado"** tem a busca, os grupos curtos (Escrever, Citar e referências, Blocos e estrutura, Mover-se, O programa…) e fecha com Esc. **A lista vem do código** (`src/telas/ajuda/lista-de-atalhos.ts`, que lê as teclas de `src/telas/atalhos.ts` e dos menus), e **um teste lê o código e avisa** se aparecer um atalho que não está na lista.
   - **O F1 vale em todas as telas:** a escrita, Trabalhos, a Biblioteca e Modelos (`AjudaDoApp`, ligado no `App.tsx`). Com uma janela aberta, o F1 espera.
   - O item do menu de Referências diz "Abrir Referências" ou "Fechar Referências" (linha 34).
4. **A tela Trabalhos.**
   - A aba "Trabalhos", clicada dentro de uma pasta, volta à tela inteira (linha 66).
   - Na lista, o nome comprido termina em "…" antes da etiqueta da pasta, e o nome inteiro aparece na dica do mouse (linha 29). Antes, o nome passava por baixo da etiqueta.
   - "Importar…" e "Novo trabalho" ficam na mesma ordem no alto e na tela vazia, com o principal ("Novo trabalho") à direita (linha 43).
   - "Travar as obras" pelo ⋯ avisa com "Desfazer" (linha 52).
   - **A linha dos créditos fica presa ao pé** nas três abas (Trabalhos, Biblioteca, Modelos), em cinza, com um fio em cima (linha 45). Ela nunca sai nem some (a licença CPAL pede). O cartão de "Selecionar" sobe para ficar acima dela.
5. **O guia do Markdown** (linha 67): `documentos/consulta/reforma-decisoes-ux.md` dizia que as escolhas "aparecem sempre"; agora diz que "Citações" aparece sempre e "Arquivos" só quando há o que levar, com a data.

## O que a sessão decidiu sozinha
- **O resumo do artigo em ABNT não abre página nova** ("menos em artigo", no modelo): sem isso, o artigo começaria no alto da página 1 e o resumo pularia para a 2.
- **As peças da página de título do artigo ABNT** são as da NBR 6022 (título, subtítulo, autores, afiliação), numa regra do modelo ("campos no modo estudante"). O caminho do "modo profissional" foi descartado: no Apud ele vale só para o tipo "artigo" de revista, e a resenha e o fichamento ficariam de fora.
- **A versão dos arquivos subiu** para a conversão levar a cópia antiga do modelo sem mudar o trabalho (o mesmo caminho da R6k-3).
- **Na busca dos atalhos, o Esc primeiro limpa a busca;** com a busca vazia, fecha a janela.
- **A contagem do Exportar** conta só as obras citadas neste trabalho, não a Biblioteca inteira.
- **O pé dos créditos ganhou um fio em cima e o fundo da tela,** para não parecer solto; o cartão de "Selecionar" sobe 33 px para não cobri-lo.
- **Entraram na lista de atalhos** teclas que existiam e não estavam escritas: F2 (renomear), Delete (apagar nas listas), F6 e Shift+F6 (ir de área em área), Shift+F10 (abrir o ⋯) e Alt+Enter (sair do bloco). O teste que lê o código achou todas.
- **O "Abrir" do aviso "Cópia criada" também salva antes** de trocar de trabalho.
- No cartão da página de título do artigo ABNT, a linha "Cabeçalho: sem título curto" já existia antes desta parte; ficou.

## Os testes
Cada mudança tem teste; os que corrigem erro falham sem a correção:
- o artigo em ABNT: `src/conversor/artigo-abnt.test.ts` (com 1 e 3 autores, com e sem resumo, no PDF e no Word: o título no alto da primeira página, sem página própria, a afiliação em nota, o título fora do sumário, só as peças da NBR 6022; a APA igual), `mudou.test.ts` (nada perguntado ao trabalho sem página de título; a página de título posta à mão pergunta), `novo-trabalho.test.tsx` (a folha com os autores);
- a conversão: `arquivos.test.ts` (o exemplo da versão 52 sai igual no Typst, no Word e no Markdown; o regravado abre igual);
- o Exportar: `janela-de-exportar.test.tsx`, `obras-da-gaveta.test.tsx`;
- os menus e os atalhos: `menus.test.ts`, `src/telas/ajuda/lista-de-atalhos.test.ts` (o atalho que falta na lista), `janela-de-atalhos.test.tsx` (a busca, o Esc, o F1), `salvar-antes.test.ts` (salvar antes, a falha que fica no trabalho, a cópia, o Ctrl+N segurado);
- a tela Trabalhos: `TelaTrabalhos.test.tsx` (a aba dentro da pasta, a ordem dos botões, o "Desfazer" de travar, o Ctrl+N), `sobre.test.tsx` (os créditos no pé, fora da área que rola).

**Os gabaritos:** o Markdown, a prova, o exemplo em PDF e os artigos de teste não mudaram. O código Typst e o Word mudaram **só no artigo ABNT em duas colunas** (`duas-colunas-artigo-abnt`): saíram a disciplina, o professor e a data de entrega do alto do artigo. Os três artigos de teste (`testes/artigos/`) foram regravados na versão nova, com o mesmo resultado.

**Chrome** (o trabalho de teste, `npm run dev`): claro e escuro, a 1400 e a 1000 px, com e sem movimento reduzido, nenhum erro no console. Conferido: os menus Arquivo, Ajuda e de Referências; o Ctrl+N na escrita e na tela Trabalhos; "Duplicar" e "Cópia criada"; o F1 na escrita e em Trabalhos; o Exportar com "1 obra com dados faltando · Ver" e o "Ver"; a tela Trabalhos com um nome comprido numa pasta, na lista; "Selecionar" com o cartão acima dos créditos; Trabalhos, Biblioteca e Modelos com os créditos no pé; a folha do Novo trabalho e o artigo ABNT criado. As áreas de clique (`node scripts/medir-areas-de-clique.mjs`): tudo com 24 × 24 px ou mais. O PDF e o Word de um artigo ABNT novo, com 1 e com 3 autores, com e sem resumo, foram feitos e olhados (o .docx aberto pelo LibreOffice).

**As telas vizinhas** (antes e depois, nos dois temas): Trabalhos, Biblioteca e Modelos mudaram só nos créditos, agora no pé; a lista de Trabalhos, só no nome comprido; o Exportar, só a linha nova quando há obra com falta.

**O que funciona bem** (a seção da lista final) continua: o teclado na grade de Trabalhos (setas, F2, Delete, Ctrl+N), a janela única de Novo trabalho com o foco no título e o Enter que cria, o Exportar curto com o foco no formato, "O modelo mudou" que cabe na tela.

Fotos a 2× em `/mnt/project-files/R8f-fotos/` (o trabalho de teste, nunca um trabalho de verdade).

## A conferir no Windows
1. Criar um artigo novo em ABNT, com três autores e um resumo. Exportar em PDF e em Word e abrir o .docx no Word: nos dois, o título, o subtítulo e os autores ficam no alto da primeira página, a afiliação em nota de rodapé e o texto logo abaixo, sem página só para o título.
2. Num trabalho com uma obra sem o ano (ou sem o título), abrir Exportar: aparece "1 obra com dados faltando · Ver". "Ver" fecha a janela e abre a coluna Referências só com essa obra. Exportar continua funcionando.
3. Apertar F1 na tela de escrita, na tela Trabalhos, na Biblioteca e em Modelos: abre "Atalhos do teclado". Escrever na busca filtra; Esc limpa a busca e, de novo, fecha.
4. Com um trabalho aberto, apertar Ctrl+N: abre a janela "Novo trabalho" (e nenhuma janela nova do programa). No menu Arquivo, "Mostrar na pasta" abre o Explorador do Windows com o arquivo do trabalho escolhido.
