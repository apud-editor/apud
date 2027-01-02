# Pendências abertas do Apud

Só o que ainda está aberto, agrupado pela parte em que vai ser feito (na ordem de `documentos/plano-v2.md`). Cada item diz de onde veio, entre parênteses; o detalhe está no registro daquela parte (`documentos/estado/` ou `apud-documentos/historico/`).

**Como usar:**
- Ao começar uma parte, leia o grupo dela.
- Ao resolver um item, tire-o daqui e acrescente-o no fim de `documentos/pendencias-resolvidas.md`, com a parte e o PR.
- O que uma parte deixar entra no grupo da parte em que vai ser feito, e não numa seção "Deixado pela …".
- Conferido no código em 07/12/2026 (depois da 14b-2). A lista como estava antes, com as resolvidas, está em `apud-documentos/historico/pendencias-ate-05-12-2026.md`.

## Sistemas numérico e de notas
1. **Se fizer falta no uso (14b-2 e 14e):**
   - o estilo pronto escolhido no trabalho não leva cópia no .apud (vem do programa; o de um modelo leva). Se o Apud trocar o arquivo, o trabalho segue o novo. A cópia entraria na cópia do modelo do trabalho (`estiloEscolhido`, src/modelos/ajustes.ts);
   - o cartão da citação de várias obras ("(1, 2)") não mostra os números: o motor só diz as obras, e não qual número é de qual (src/editor/cartao-da-citacao.ts).
   - **a nota antes da fonte na APA** (a ordem na tabela, 07/12/2026): com "*Nota.*" e a fonte dentro dela (APA 7, 7.14), o PDF mostra a nota antes da fonte, mas o editor e o motor seguem título, células, fonte, nota (a ordem das peças do editor, igual em todo modelo). A diferença só aparece com a mesma obra citada na nota e na fonte da mesma tabela, numa regra de primeira vez. A saída possível: só na APA, montar na ordem do PDF e devolver na ordem das peças (`montarTodas`, src/citacoes/todas.ts; `identificacao`, src/conversor/typst.ts);
   - **"Fonte:¹" na ABNT numérica sobrescrita** (a ordem na tabela, 07/12/2026): a fonte de uma tabela que é só uma citação sobrescrita cola no rótulo, porque a chamada sobrescrita cola na palavra de antes (`pedacosParaTypst`, 14a-1); desde a 6c, o Word faz o mesmo.
   - **O "Cf." da citação narrativa** (14e): o botão escreve "Cf." com maiúscula, e na narrativa ele fica no texto, antes do nome, no meio da frase. A pessoa troca a caixa em "Antes".
   - **A prévia da primeira vez só mostra a referência completa depois que o processador montou a lista** (14e): uma obra ainda não citada no texto mostra a forma curta. Dentro da janela da nota e no ";" do "@", a prévia continua montada no fim do texto.
   - **O estilo de notas importado não leva o itálico do Apud** em cf., passim e et seq. (14e): o destaque é do estilo.

## 16, trazer de outros programas (o que o item 16 deixou: os exemplos de verdade e o que espera o programa instalado)
1. **Os exemplos de verdade do Word e do Google Docs** (16a): `testes/colar/word.html` e `google-docs.html` foram refeitos à mão no formato deles (daqui não dá para copiar do Word). O Francisco grava os de verdade com `testes/colar/capturar.html` (guia em `testes/colar/LEIA-ME.md`), e eles entram no lugar dos refeitos, com os testes ajustados ao que mudar.
2. **A imagem da internet no colar** (16a; a imagem colada do Word foi resolvida na 16b): o Google Docs põe na área de transferência o endereço da imagem na internet (`https://lh3.googleusercontent.com/…`), e ela fica em "não veio" ("Imagem (insira pela Figura)"). Buscar a imagem pede a internet, com aviso: fica para depois (com a busca, a pessoa precisa saber que o Apud vai buscar fora). Também fica em "não veio" a imagem colada do Word na prévia do navegador, que não pode ler arquivos do computador.
3. **A pasta de imagens ao lado do .md** (16c): o navegador e a janela do programa só leem o que a pessoa escolhe, então o Markdown solto acha as imagens que vieram na mesma escolha, no .zip ou pelo botão "Procurar as imagens numa pasta…" da conferência. No programa instalado, o Tauri poderia ler a pasta ao lado do arquivo pelo caminho, sem a pessoa escolher nada (junto com a pendência 2, a imagem colada do Word).
4. *(resolvida na R27b: está em `pendencias-resolvidas.md`)*
5. **Os exemplos de verdade do Zotero e do Mendeley** (16b): `testes/docx/zotero.docx` e `mendeley.docx` foram feitos à mão no formato dos plugins (`scripts/exemplos-do-word.ts`), porque daqui não dá para usar o Word com eles. O Francisco manda um .docx de verdade de cada um (uma página com duas ou três citações), e eles entram em `testes/docx/` com um teste.
6. **As citações do Zotero e do Mendeley no colar do Word** (16b; a 16f-2 não recebeu o exemplo, e ela continua): ao abrir o .docx, elas entram ligadas às obras; ao colar do Word, entram como texto. O HTML que o Word põe na área de transferência guarda os códigos dos campos em comentários próprios (`<!--[if supportFields]>`), e lê-los pede um exemplo de verdade (o `testes/colar/capturar.html`, pendência 1) e ligar as obras no meio do colar (cadastrar na biblioteca e no trabalho aberto, como a gaveta faz).
7. **Os exemplos de verdade do LibreOffice com o Zotero e do Word salvo como .odt** (16e): as citações do Zotero do `testes/odt/` foram escritas à mão, no formato que o plugin grava (a marca de referência `ZOTERO_ITEM CSL_CITATION {…}` e a seção `ZOTERO_BIBL`), em `odt.test.ts`, porque daqui não dá para usar o plugin. O .odt salvo pelo Word (Arquivo › Salvar como › Texto OpenDocument) também não saiu daqui. O Francisco manda um .odt de verdade de cada um (uma página com duas ou três citações do Zotero), e eles entram em `testes/odt/` com um teste.
8. **As citações do Zotero "como favoritos" do LibreOffice** (16e): o plugin tem a opção de guardar as citações como favoritos (bookmarks, com os dados numa propriedade do documento), e não como marcas de referência. A citação guardada assim fica como o texto que o plugin escreveu, sem os dados da obra. Ler esse jeito pede um exemplo de verdade (pendência 10).
9. **Um trabalho antigo de verdade, sem estilos** (16f-1): o `testes/escrito-a-mao/` foi feito aqui (um .html convertido pelo LibreOffice; desde a 16f-2, também em .odt). O Francisco manda um ou dois trabalhos antigos dele (pode ser só um pedaço), e eles entram lá com um teste.
10. **A página deitada de um .docx** (R26a): o texto entra, mas em pé. A orientação está na seção do Word (`w:pgSz`, `w:orient="landscape"`), e o leitor (`src/trazer/texto/docx.ts`) ainda não lê as seções. O .odt e o colar do Word têm o mesmo caso.
11. **Várias imagens de um .docx como uma figura só** (R26b): as imagens lado a lado, numa tabela sem fios ou no mesmo parágrafo, com "(a)" e "(b)" escritos, entram como figuras ou tabelas separadas. Reconhecê-las como uma figura com partes pede ler a tabela, as letras e a legenda juntas (`src/trazer/texto/`).

## Polimento (decisão 26; desde a decisão 39, só o acabamento do que já existe)
**A 17a julgou os itens 4 a 7** (`documentos/consulta/v2-revisao-de-usabilidade.md`, seção 4): o que fazer em cada um, ou "deixar como está". Eles saem daqui quando a parte escolhida pelo Francisco os fizer, ou quando ele aprovar o "deixar como está". **A 17e-A resolveu o 4 e o 7 inteiro** (7b e 7e ficam como estão, por escolha do Francisco; 7c e 7d feitos; estão em `pendencias-resolvidas.md`). **A 17e-C resolveu o 6** (a barra da tabela numa linha, com o "⋯"; está em `pendencias-resolvidas.md`; o que sobrou dele ficou como o novo 6). **A 17e-B resolveu o 7a** (o aviso das exceções; está em `pendencias-resolvidas.md`). **A 17b resolveu os antigos 1, 2, 8 e 9** (as revisões do meio, os endereços do "Sobre", as duas abelhas e a miniatura do PDF; estão em `pendencias-resolvidas.md`). Os que ficaram mantêm o número (3, 6, 8 e 9).

3. **Só um nível de pastas**, como a decisão 14 pedia (4b). A lista geral mostra só os trabalhos fora das pastas. Ver no uso se faz falta mais de um nível.
6. **A barra da tabela e as barras do bloco, vistas no uso** (17e-C): a barra da tabela cabe numa linha até uns 920 px de largura do texto e abaixo disso quebra em duas (flutuando, sem empurrar o texto). As barras flutuam sobre o topo do texto (e da Estrutura): ver se cobrir a primeira linha incomoda ou se vale reservar o espaço só enquanto a barra está aberta.
8. **A contagem, vista no uso** (17c; o esmaecer do modo foco foi refeito na R6d, por parágrafo e por frase): ver se faz falta contar as palavras de um "só este".
9. **A janela de configurações, vista no uso** (17d-1 e 17d-2): clicar fora da janela não a fecha (só o Esc e o "Fechar"), como era antes. Com muitas folhas ligadas na Abertura, a lista da esquerda rola e "Fora da norma" e "Dados do trabalho" (embaixo) saem da vista: ver se faz falta fixá-los. Os dados de "Instituição e logo" e as regras de cada peça da capa (a posição, o afastar, o destaque de cada peça) ficam no ⚙ da peça e no Editor de modelo, como o desenho da revisão mandou; ver se alguém os procura na janela.

## R0c, as correções da revisão do motor
Os códigos são os dos dois relatórios da R0b, em `documentos/revisao/`: A-D1 é o defeito D1 do relatório A (`revisao-do-motor-A.md`), B-M5 é a melhoria M5 do B (`revisao-do-motor-B.md`), A-S1 é uma suspeita, e assim por diante. "A-10" e "B-10" são as seções 10 dos relatórios (problemas de tela vistos de passagem). A ordem e as rodadas estão no plano (item 17, 0c). **A R0c-1, a R0c-2, a R0c-3, a R0c-4, a R0c-5, a R0c-6, a R0c-7, a R0c-8, a R0c-9, a R0c-10, a R0c-11 e a R0c-12 resolveram os grupos delas inteiros** (estão em `pendencias-resolvidas.md`; o A-S1 da R0c-1 ficou para o Francisco conferir no Windows, item 42 de "A conferir no Windows", e o proxy do Windows da A-S4, da R0c-8, no item 45; o Markdown da R0c-10, no item 46, e o símbolo do Word e as janelas de obras da R0c-9, no item 47; o sumário, o índice no Word e a citação longa da R0c-11, no item 48, e a Lixeira e a janela que não para da R0c-12, no item 49; o A-S7 da R0c-9, um .docx enorme que trava a tela, vai para a reforma, "Depois da V2", item 8, e o termo numa nota de título, visto na R0c-11, também).

## R0d, as correções do roteiro
As correções que o roteiro de teste da V2 mostrou no Windows (12/12/2026). O número entre parênteses é o do roteiro (a planilha "Apud V2: roteiro de teste"). A ordem e as rodadas estão no plano (item 17, 0d). **A R0d-1, a R0d-2, a R0d-3 e a R0d-4 resolveram os grupos delas inteiros** (estão em `pendencias-resolvidas.md`; o que só dá para ver no Windows, nos itens 50, 51, 52 e 53 de "A conferir no Windows"). **A R0d-5** (a rodada 3) entrou com três itens da comparação dos trabalhos do Francisco no Word (13/12/2026), a numeração dos títulos que recomeçava no Word, o espaço que faltava embaixo da citação longa no Word e os endereços partidos no meio de uma palavra no PDF, e resolveu os três (estão em `pendencias-resolvidas.md`; o que só dá para ver no Word, no item 54 de "A conferir no Windows").

## R2d, as correções pequenas do diagnóstico
As correções pequenas que o mapa do diagnóstico propôs antes da etapa 3 (`documentos/diagnostico/mapa.md`; a lista está na pergunta 1 da seção 7). A ordem está no plano (item 17, R2d). **A R2d-2** resolveu os oito itens dela (M-6, M-8, M-12, M-14, M-27, M-31, M-32 e M-60; estão em `pendencias-resolvidas.md`; o que só dá para ver no Windows, no item 55 de "A conferir no Windows"). **A R2d-1** (o teclado, o leitor de tela e as decisões) resolveu os itens dela inteiros, M-3, M-9, M-39, M-51, M-69, M-71 e M-77 (estão em `pendencias-resolvidas.md`; o que só dá para ver no Windows, no item 56 de "A conferir no Windows"). O que as duas deixaram, para a etapa 3 (a reforma da UX). **A etapa 3 foi feita em 14/12/2026** (só desenho: `documentos/consulta/reforma-decisoes-ux.md`); o que ela decidiu sobre cada item está no fim da linha, e o item continua aberto até o código (a etapa 6): **A R7c (19/12/2026) fechou os itens 2 e 3,** que a revisão final achou resolvidos (estão em `pendencias-resolvidas.md`); os itens 4 e 6 apontam para a lista final.
1. **A barra de contexto sobre a linha "Mostrar a abertura"** (M-14, R2d-2): com a Abertura recolhida e uma barra de bloco (tabela, figura, índice, página em branco) na tela, a barra ainda cobre a linha que abre a Abertura. O caminho do diagnóstico está resolvido (a barra se esconde quando o foco vai para a Abertura aberta); este caso é da estrutura nova da etapa 3. **Resolvido no desenho (R3a):** a barra de contexto mora dentro da barra de ferramentas, no lugar dos botões de inserir, e não cobre mais nada; o código é da etapa 6.
5. **O Editor de modelo não leva o cursor para o texto ao abrir** (R2d-1): o foco no texto ao abrir vale para os trabalhos; o Editor de modelo (o `.apudmodelo` aberto para edição) abre como antes. **R3d e R3e:** o Editor de modelo vira a mesma janela de configurações, aberto por "Editar…", pelo clique num modelo seu ou por "Criar e editar" na janela "Novo modelo…" (que voltou na R11a), com o foco no nome; o código é da etapa 6.

## R3g, as partes de código da reforma, antes da etapa 4
As partes que mexem no motor, no formato ou em onde os arquivos moram (escolha do Francisco, 14/12/2026: rodam antes da etapa 4). A lista, a ordem e o que cada uma muda estão no plano (item 17, R3), e a conferência contra o código está em `documentos/consulta/reforma-decisoes-ux.md`, seção 8. O que a etapa 3 deixou como "a conferir no código" ou "a decidir no código" entra na parte que vai responder:

**R3g-1, a Abertura em blocos: feita em 15/12/2026** (`documentos/estado/R3g-1.md`). As três perguntas dela estão em `pendencias-resolvidas.md`. O que só dá para ver no Windows está no item 58 de "A conferir no Windows pelo Francisco"; o que fica para ver no uso, em "Ver no uso" (da R3g-1).

**R3g-2, a biblioteca manda, e o trabalho pode travar: feita em 15/12/2026** (`documentos/estado/R3g-2.md`). As duas perguntas dela estão em `pendencias-resolvidas.md`. O que as telas da trava precisam saber foi para a etapa 6 (itens 12 e 13); o que só dá para ver no Windows está no item 59 de "A conferir no Windows".

**R3g-3, a subpasta "Arquivos do Apud": feita em 15/12/2026** (`documentos/estado/R3g-3.md`). As perguntas dela estão em `pendencias-resolvidas.md`; a da pasta dos trabalhos trocada nas Preferências foi para a etapa 6 (item 11 do grupo da etapa 6), e o que fazer com os esqueletos salvos continua na R3g-4 (item 2, abaixo). O que só dá para ver no Windows está no item 57 de "A conferir no Windows".

**R3g-4, a lista única de tipos: feita em 15/12/2026** (`documentos/estado/R3g-4.md`). As quatro perguntas dela estão em `pendencias-resolvidas.md`. O que só dá para ver no Windows está no item 60 de "A conferir no Windows". **Com ela, a R3g está inteira;** a próxima é a etapa 4.

## Etapa 6, o código de tela da reforma (terminou na R6n-2, 19/12/2026)
A etapa 6 está inteira. **Nenhuma pendência sumiu no fecho:** o que estava aqui e não foi feito passou para a etapa 7, logo abaixo, com o mesmo número e o mesmo texto (só os parênteses dizem o que a R6n-2 fez); o que foi feito está em `pendencias-resolvidas.md` (os itens 16, 24, 29, 33, 36c e 39b foram na R6n-2).

## Etapa 7, as correções (a lista final da R7c)
A etapa 7 não mudou código: entregou a lista dos problemas, com a prioridade. **A lista é `documentos/revisao-final/R7c-lista-final.md`** (19/12/2026): 79 linhas (3 altas, 27 médias, 49 baixas) em 13 causas comuns, 15 perguntas para o Francisco e a proposta de partes (as origens dela são a R7a, a R7b e a análise feita no Projeto, na mesma pasta). **Os problemas da lista não são copiados para cá:** cada parte de correção leva as linhas dela (a coluna "Situação" diz a parte) e, ao terminar, diz no registro quais fechou.
- **Feitas na R7u** (PR #239): as linhas 1, 2, 4, 5 e 17 (o clique nas listas do "@", ";", "/" e "#", a ordem do "@", a janelinha da citação cortada, "Nova obra" da Biblioteca que perdia o que foi escrito e o cursor no título de um trabalho novo). O que sobrou (o item 43) foi feito na R8b e na R8e, e o que se confere no Windows, no item 61.
- **Feitas na R8a** (o teclado e o leitor de tela; `documentos/estado/R8a.md`): as linhas 9 a 16 e 18 a 22 (o foco dos menus, o Tab no texto, o primeiro foco da janela, o Esc no formulário da coluna, o Alt+R, o que rola, a linha da Abertura, a dica do mouse, os nomes dos botões e dos cartões, as áreas com nome). Fecharam junto os itens 4 e 6 do grupo R2d (o foco depois de salvar na gaveta; as áreas com nome). O que sobrou: a moldura da tabela larga não ganhou parada própria do Tab (o cursor nas células a rola; ver o registro). As linhas 46 e 48 ficaram fora das partes (a 46 fica como está; a 48 foi para "Depois da V2", item 10). O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8b:** as linhas 49, 50, 64 e o resto da 5 (o aviso do trabalho que não salva, o Ctrl+S, a obra apagada que voltava e a obra pela metade na coluna Referências). O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8d** (a Prévia e o Localizar; `documentos/estado/R8d.md`): as linhas 25, 26 e 60 a 63, e a 59 menos a Abertura (a Prévia nunca cobre o texto; "Ampliar" não muda de página; a Prévia abre na página do cursor; "Página 2 · folha 18 de 33"; o Localizar acha nas citações, nas referências cruzadas e nas notas; o cartão do Ctrl+H; a amostra do bloco com as citações e os espaços). O que sobrou: a busca na Abertura (item 32) e a lista, a figura e a citação longa na amostra (item 37g). O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8c** (inserir, a Abertura e a margem; `documentos/estado/R8c.md`): as linhas 3, 23, 24, 30, 53, 56, 57 e 58 (o Enter no item vazio da lista, o Alt+N e o Alt+T, o grupo "Abertura" no Inserir e na "/", a busca no "+ Adicionar", a lista do Inserir em grupos menores e com altura limitada, a alça e o ⚙ lado a lado, um "+" só entre duas faixas). A linha 53 ficou **sem aviso** por decisão dele (o Ctrl+Z traz de volta). O que sobrou: ver o registro. O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8e** (as janelinhas; `documentos/estado/R8e.md`): as linhas 6, 7, 8, 37, 40 e o resto da 4 (a regra única das janelinhas de escrever, com "Salvar", "Cancelar" e o aviso com "Continuar"; a citação enxuta; o "Só este" do ⚙; a obra sem autor pelo título; "Remover" em letra vermelha). Fecharam junto os itens 34 (a página, o tempo e o "cap." em "Mais opções…": fica assim, por decisão do Francisco) e 43 (a janelinha que crescia para baixo). O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8f** (começar, exportar e os menus; `documentos/estado/R8f.md`): as linhas 29, 34, 43, 45, 52, 55, 65, 66, 67, 71 e 72 (o artigo, a resenha e o fichamento em ABNT com o título no alto da primeira página e a afiliação em nota; "N obras com dados faltando · Ver" no Exportar; "Novo trabalho…", "Duplicar" e "Mostrar na pasta" no menu Arquivo; o menu Ajuda e a janela "Atalhos do teclado", com o F1; "Abrir Referências" / "Fechar Referências"; na tela Trabalhos, a aba que sai da pasta, o nome comprido, a ordem dos botões, o "Desfazer" de "Travar as obras" e a linha dos créditos presa ao pé; o guia do Markdown corrigido). O que se confere no Windows está no item 62 (a etapa 8 inteira).
- **Feitas na R8g** (textos, botões e sinais; `documentos/estado/R8g.md`): as linhas 27, 28, 31, 32, 33, 35, 36, 38, 39, 41, 42, 44, 47, 51, 54, 73 e 74.
- **Feitas na R8h** (o Editor de modelo, o código que sobrou e o fecho; `documentos/estado/R8h.md`): as linhas 68, 69, 70, 75, 76, 77 (em parte) e 79, e o item 39a. **A etapa 8 está inteira:** das 79 linhas, 77 estão feitas (a 77 em parte) e 2 ficaram fora das partes por decisão dele (a 46 fica como está; a 48 foi para "Depois da V2", item 10); a 59 ficou sem a Abertura, que foi para "Depois da V2" (item 11). A tabela das 79 linhas está no registro da R8h.
- **O roteiro de uso do Francisco no Windows** foi feito em 19 e 20/12/2026: os 42 achados (W1 a W42) são a etapa 9, no grupo logo abaixo e em `documentos/plano-v2.md`.

**Ver com pessoas:**
1. **As barras da margem e o interruptor do menu da barra** (R6k-4): ver com pessoas se as barras na margem (azuis até a etapa 10; de mel desde a R10a) são entendidas como "o que vai mudar" (e não confundidas com a linha cinza da citação longa ou com uma marca de revisão), e se "Citação longa acompanha o texto" é entendido sem explicação. (Na lista final: U1.)

**O que a etapa 6 deixou e continua** (o mesmo número de antes; no fim de cada item, a linha da lista final. A R7c fechou os itens 20, 25, 36 e 41 e as letras 37f e 42d, que a revisão final achou resolvidos: estão em `pendencias-resolvidas.md`):
32. **O que a R6d deixou** (o detalhe está em `documentos/estado/R6d.md`): o Localizar só dentro de um parágrafo (uma busca não atravessa a quebra de parágrafo); as iniciais de nome ("J. Silva") ainda terminam a frase no modo foco (U2: não foram refeitas). **O que a R8d deixou** (`documentos/estado/R8d.md`): a busca nas citações, nas referências cruzadas e nas notas foi feita na R8d; **a Abertura (a capa, o resumo, a dedicatória) ainda fica de fora** ("Itajaí", da capa, dá "0 de 0"): as peças dela são campos e cartões fechados, fora do texto do editor, e pedem um caminho próprio (achar nos dados, abrir o cartão, marcar a palavra no campo). **Vai para "Depois da V2" (item 11), por decisão do prompt da R8h.**
37. **O que a R6k deixou** (o detalhe está em `documentos/estado/R6k.md`): (b) em "O modelo mudou", as linhas ainda sem decisão contam como "mantidas" depois da primeira decisão, e as notas de revisão ("Ver as anteriores") não aparecem mais na janelinha (**U3 da lista final:** ver no uso); (g) a amostra da página do bloco não desenha a lista, a figura e a citação longa com o jeito delas (as citações e o espaço antes e depois foram feitos na R8d, linha 63 da lista final). (As letras a, c, d e e foram feitas na etapa 6; a f, as setas da banca, fechou na R7c.)
40. **O que a R6k-4 deixou** (o detalhe está em `documentos/estado/R6k-4.md`): (c) o nome comprido de um modelo da pessoa embaixo do valor termina em "…" (o nome inteiro vai na dica): se incomodar, decidir com o Francisco um nome curto. **R7a:** não visto (o trabalho de teste não tem modelo da pessoa). **U4 da lista final:** ver no uso. (As letras a e b saíram na R6n-1.)
42. **O que a R6m-1 deixou** (o detalhe está em `documentos/estado/R6m-1.md`): (c) "Espaço antes", "Afastar da peça de cima" e "Subtítulo na mesma linha" de uma peça da Abertura só aparecem nas Configurações (**U5 da lista final:** confere e não atrapalhou); (g) a data de entrega em Dados é o campo de data do sistema: ver no Windows e, se não aparecer dd/mm/aaaa, trocar por campo de texto (**U7;** está em "A conferir no Windows"); (h) as páginas Citações e Referências podem juntar os dois cartões de Referências se ficarem curtos no uso (**U6:** não atrapalhou). (As letras a, b, e e f foram feitas na etapa 6; a d, a janelinha da referência ao rolar, fechou na R7c.)

## Em aberto, sem etapa
- **Os detalhes de abelha e colmeia** (R4a): o Francisco quer detalhes sutis que deem mais personalidade ao Apud, mas nenhuma proposta serviu (o ponto em cada ícone, o voo como divisória, a "dança" no carregando, as cores em favo foram recusados). O vazio ("a abelha saiu de casa", `documentos/consulta/reforma-decisoes-visual.md`, seção 8) foi a única ideia de abelha que deu certo na etapa 4. Sem prazo.

## Depois da V2
1. **O modelo de MLA** (3k-1b e 5d-3):
   - a ordem das peças da página de título é fixa (`ORDEM_DA_PAGINA_DE_TITULO`, src/forma/pecas.ts), com o título primeiro. O MLA pede nome, professor, disciplina e data, à esquerda, e o título depois. O modelo vai precisar que a ordem venha dele, e o "espaço antes" do título em zero;
   - o título curto na chamada como jeito de separar o mesmo autor e ano.
2. **O BibTeX clássico** (o do abnTeX2), além do BibLaTeX, se fizer falta (5f-2b).
3. **A versão do Mac** (0d): a animação "o favo vira página" usa a propriedade `d` do CSS, que o WebKit não anima; desde a R16, o mel também a usa. Desde a R16c, a segunda linha do logo e o mel são movidos por código (`src/marca/Marca.tsx`), mas ainda mudando o `d`: no Mac as linhas ficariam paradas. As formas de cada instante já saem prontas de `src/marca/mel.ts`; falta escrevê-las no atributo do desenho, quadro a quadro, e fazer o mesmo com as outras linhas.
4. **Na abertura ao público** (0d): as peças de fora do app (o site com a colmeia sendo escrita, posts, capa de apresentação e adesivos).
5. **Ler o texto de um PDF escaneado (só imagem)** (OCR; 5f-5a): hoje o Apud diz que não achou texto e abre a busca por título.
6. **Ler o PDF direto do endereço colado** (5f-5b): hoje a mensagem pede para baixar o PDF e arrastar para a gaveta (o leitor de Rust devolve só texto). Guardar o PDF junto da obra também fica para depois.
7. **Páginas que só mostram os dados depois de rodar scripts** (5f-5b): o leitor de Rust não executa JavaScript; a página chega sem dados e a mensagem oferece "Adicionar à mão".
8. **O redesenho e a revisão completa (decisão 39, 07/12/2026)** (plano, "O redesenho e a revisão completa"): depois da V2, uma revisão completa do código e da UI/UX, com o sistema de design como primeiro passo (a escala das letras e dos espaçamentos, os componentes e a documentação), sobre as variáveis de medida da 0e. Entram nele:
   - **o que a 0e deixou escrito à mão, de propósito:** os valores acima de 28 px (medidas de uma peça só: larguras, recuos), os tamanhos em `em` e `rem` (0,72em, 0,85em, 0,9rem e 0,95em de letra; 0,5em e outros de espaço), os `vh`, o 1,5 px do canto do desenho da abelha, as alturas de linha, os pesos da letra e as bordas de 1 px. O redesenho decide sobre eles;
   - **a escala:** os valores quase iguais (11, 11,5 e 12 px; 12, 12,5 e 13 px de letra; os 20 espaçamentos de 1 a 28 px) viram uma escala curta, e os nomes das variáveis (que hoje trazem o valor em px) mudam junto;
   - **o voo da abelha da citação à lista de referências** (decisão 36; escolha do Francisco, 02/12/2026). A lista como texto no editor já existe desde a 5d-2; falta o movimento, e o Francisco ainda decide se ele funciona;
   - **o progresso das seções em células do favo** (ideia do kit da marca);
   - **o protótipo ainda tem o logo, o ícone e as animações antigos.** Atualizar só se o Francisco quiser.
   - **o que a revisão do motor (R0b) deixou para a reforma** (os códigos são os de `documentos/revisao/`; ver o grupo "R0c", acima):
     - **colar levando a obra** (A-M11 = B-M6): a citação copiada leva só o código da obra; colada em outro trabalho onde a obra não está, hoje entra como o texto que mostrava (R0c-1). A reforma decide levar a obra junto;
     - **tudo como bloco no formato** (A-M12): a Abertura (com o sumário) não é feita de blocos do texto, e tem conferência própria (o título repetido virou um bloco na R14h);
     - **quem manda, a biblioteca ou a cópia do trabalho** (B-M8): cada .apud guarda uma cópia de cada obra ligada à biblioteca por revisão. Desde a R0c-3, "manter a versão deste trabalho" fica registrado na biblioteca e não volta atrás (B-D2), mas o modelo da cópia ligada é o mesmo. **Decidir com o Francisco antes da etapa 3;**
     - **na lista "Trazer obras", os volumes de uma obra aparecem iguais** (visto na R0c-3): o resumo da linha (autor, ano, título, tipo) não mostra o volume, e "Obras completas" v. 1 e v. 2 parecem a mesma obra (a regra já as separa). A reforma decide o que a linha mostra;
     - **as imagens fora do texto do .apud, num pacote** (o segundo passo de B-M3): desde a R0c-4, o texto de cada imagem fica pronto, mas cada gravação ainda grava o arquivo inteiro, com as imagens em base64;
     - **a cópia da biblioteca antes de uma conversão** (ideia da R0c-4): o trabalho de versão antiga ganha uma cópia em `Documentos\Apud\Arquivos do Apud\Cópias de segurança` (até a R3g-3, `Documentos\Apud\.cópias de segurança`) antes da primeira gravação (B-M4); a biblioteca também é convertida ao abrir e gravada por cima na primeira mudança, sem cópia. Pela mesma razão (um erro numa conversão não pode ficar sem volta), ela pode ganhar a cópia do mesmo jeito;
     - **o Vancouver e o IEEE em "Modelo", e os modelos do Apud que herdam da ABNT** (A-A5 = B-6.1 e A-M9; percepção 10 do Francisco). Não é defeito: é a decisão 16. Um modelo do Apud só aparece se herdar direto do Em branco;
     - **um .docx enorme trava a tela** (A-S7, da R0c-9): abrir um .docx lê e traduz na mesma linha da tela. Medido no Chromium de verdade: 3.000 parágrafos (uma tese grande) levam 0,17 s; 30.000, 1,3 s; 150.000, 6,6 s, com a janela parada. Um trabalho de verdade não chega perto; só um livro enorme. Tirar a leitura da linha da tela pede um leitor de XML que rode num worker (o `DOMParser` não existe lá) ou ler em pedaços, e nenhum dos dois é pequeno. O .odt lê do mesmo jeito (não medido), e o Markdown também lê na linha da tela;
     - **o termo marcado numa nota de rodapé de um título** (visto na R0c-11): o índice conta a nota do título (`textosDoIndice`, `src/documento/indice.ts`), mas o PDF monta o título sem as marcas dos termos (`semNota`, `src/conversor/typst.ts`), e a nota de dentro herda isso: o índice sai com "Freud ," (o termo e a vírgula, sem página). A correção tem de deixar a marca só na nota do título que aparece (não na cópia que o sumário mostra, nem no título escondido que leva o título 4 e 5 da APA ao sumário), e conferir o Word, que já põe o XE na nota;
     - **a CSP da janela** (A-A3 = B-6.3): uma regra de segurança de conteúdo (`"csp": null` em `src-tauri/tauri.conf.json`), como segunda tranca. A primeira, o link só para http, https e mailto, entrou na R0c-1.
     - **o aviso "falta o dia e o mês" pelo primeiro autor** (visto na R0c-5): na janela de configurações, o aviso da ordem "pela data" junta as obras do mesmo autor e ano pelo primeiro autor só (`autorEAno`, `src/modelos/notas-das-regras.ts`), e não pela regra de "mesmo autor" das citações (`chaveDoAutor`). Não muda nenhuma saída, só pode avisar a mais; a reforma, ao refazer a janela, pode usar a regra das citações.
     - **o diagnóstico da UX conferiu esta lista** (R2c, 13/12/2026): `documentos/diagnostico/mapa.md` diz, em cada item acima e no de baixo, para onde ele vai (a tabela está na seção 8, "O que ficou de fora"); os que não são de UX continuam aqui.
     - **o estilo da lista de referências no jeito "Para o Pandoc"** (visto na R0c-10): o bloco `refs` fica vazio e o Pandoc monta a lista dele, no estilo dele (ou no do `--csl` que a pessoa der), e não no da norma do Apud. Levar o estilo da norma seria escrever `csl:` nos dados do `.md` e pôr o arquivo do estilo no pacote. A janela também só mostra a escolha "Texto pronto" × "Para o Pandoc" quando há citação no texto (`temCitacoes`): um trabalho só com a lista cheia fica com a última escolha valendo, sem mostrá-la. A reforma da janela decide os dois.
9. **Ideias novas que saíram do Polimento (decisão 39, 07/12/2026)** (plano, "Ideias novas que saíram do Polimento"):
   - **"ir até a citação" não existe** (14c): nem a gaveta nem o cartão da obra levam à citação. Quando existir, a citação de uma nota de rodapé leva ao número da nota e abre a janela dela (escolha do Francisco, 07/12/2026);
   - **escrever a nota de rodapé no pé da página, dentro do editor** (pedido na 14c), em vez da janela da nota;
   - **a prévia ao vivo das regras** (ideia 28, do Mettzer);
   - **as escolhas prontas como atalho** (ideia 10);
   - **a miniatura de verdade dos modelos** (ideia 13), feita pelo Typst e guardada por revisão;
   - **clicar na Prévia leva ao trecho no editor** (ideia 39, do Typst app);
   - **a paleta de comandos Ctrl+K.**
   - **A etapa 3 deixou lugar marcado nos quadros** para o Ctrl+K (no texto e no campo "Buscar trabalho" do Painel, onde depois acha também trabalhos, obras, modelos, ações e configurações), para a nota no pé da página (e o "@" dentro dela), para "ir até a citação" (as setas da janelinha da referência) e para clicar na Prévia levar ao bloco (e a barra mostrar os valores dele). A construção continua depois da V2 (`documentos/consulta/reforma-decisoes-ux.md`, seção 9).
10. **Os ícones dos tipos de obra** (a linha 48 da lista final, a pergunta 15; vai para cá por escolha do Francisco, 19/12/2026): os ícones de `src/editor/icones.tsx` saíram na R6n-1. Falta trocar os 24 ícones dos tipos de obra de `src/telas/IconeDoTipo.tsx` (desenhados no estilo Tabler, MIT, e creditados assim em "Sobre o Apud") pela Iconoir, com o aval do Francisco: não há na Iconoir um para cada tipo, e cada ícone novo precisa ser aprovado. A moldura da tela de escrita já usa os ícones novos (R6a).
11. **O Localizar na Abertura** (a linha 59 da lista final; vem do item 32): o Ctrl+F não acha o que está na capa, no resumo, na dedicatória e nas outras peças da Abertura ("Itajaí", da capa, dá "0 de 0"). As peças dela são campos e cartões fechados, fora do texto do editor: achar nos dados, abrir o cartão e marcar a palavra no campo é um caminho próprio (`documentos/estado/R8d.md`).
12. **Recomeçar um arquivo de etiquetas estragado** (R15g): hoje ele fica como está, o menu diz por que não abriu e mostra o arquivo na pasta, e o resto funciona sem etiquetas. Falta um "Começar de novo" que guarde o estragado antes, como o da Biblioteca.
13. **O que é igual desliza, em vez de se apagar, nas outras telas** (R15i): no pop-up "Anotar lendo", ao trocar de conteúdo, o que está dos dois lados vai de um lugar ao outro (`src/anotacoes/lendo/movimentos.ts`). Ver se serve às gavetas e às janelas que trocam de conteúdo.

## Sem parte ainda: decidir com o Francisco
1. **A tabela longa no pé da página pode não se acertar** (3l-1). Quando só a primeira linha cabe no fim da página, o "(continua)" aumenta o cabeçalho, a tabela pula de página, o "(continua)" some, e ela volta. O Typst desiste depois de 5 tentativas ("layout did not converge"), e a tabela sai repetindo o título sem o "(continua)". A correção muda o PDF das tabelas de hoje. Na 3m, o Francisco preferiu deixar fora; a recomendação do Claude é uma parte curta própria, no Opus.
2. **A parte seguinte da tabela longa sem larguras escolhidas fica encostada à esquerda** nas páginas seguintes (3l-1): o `align` do Typst não alinha os pedaços de um bloco que passa de página. Corrigir muda o PDF das tabelas longas de hoje. Continua igual no Typst 0.15 (3n-0).
3. **Um teste de fumaça que abre a TelaDoTrabalho inteira** (5f-3b), por exemplo no jsdom. Nenhum teste a desenha inteira, e foi assim que o travamento de abrir o trabalho passou no main sem ninguém ver.
4. **As escolhas do trabalho são guardadas pelo nome do modelo** (`Trabalho.ajustes[nome]`; 4a-2). Desde a 4a-4, renomear o modelo leva as escolhas para o nome novo. Mudar a chave para o código do modelo continua sendo uma opção; ela muda o .apud, então é Opus.
5. **O capítulo de um livro sem autor nem organizador entrar pelo título**, sem negrito ("In: TÍTULO do livro"), como o verbete já entra (NBR 6023:2025; 5f-1b-1). Não mudou na 5f-1b-1, para os PDFs de antes saírem iguais.
6. **O idioma da obra e as maiúsculas dos títulos em inglês na APA** (decisão 10; 5f-1a), quando houver tela para o idioma.
7. **As pontas da 5e-3:** a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação pelo teclado (5e).
8. **Da biblioteca** (5e): juntar obras repetidas e completar enquanto digita ficaram de fora (as obras parecidas dos trabalhos de antes ficam duas na biblioteca). Também não há lixeira nem desfazer do "Apagar" (a confirmação é a segurança). **Juntar obras repetidas ganhou a decisão: depois dos colegas** (Francisco, 20/12/2026; no roteiro no Windows, a Biblioteca dele tinha 289 obras, muitas repetidas, e a lista do "@" mostrava a mesma obra várias vezes). A janela "Juntar obras" (R6j) já junta duas obras escolhidas à mão; o que fica para depois é achar as repetidas sozinho.
9. **A cada versão do Apud, gerar de novo o catálogo de estilos do Zotero** (4b-4): `npm run catalogo -- <clone de citation-style-language/styles>` (o clone raso basta). Hoje ele é uma fotografia do commit aa3089d8 (01/12/2026).
10. **O Plano do projeto** (o artefato) pode ganhar uma linha com o motor escolhido (citeproc-js pela CPAL) e o resultado das provas, se o Francisco quiser.
11. **O título curto trazido de fora chega aos estilos importados** (achado na 5g-3). Um `title-short` que veio do Zotero, do BibTeX ou do RIS fica no `semForma` e vai ao processador dos estilos importados (`paraCslJson`, src/citacoes/csl-json.ts), que pode usá-lo na citação curta. O comentário do `semForma` (src/documento/referencias.ts) diz que ele nunca chega aos estilos. Os estilos do Apud não o usam. Decidir se ele fica de fora do processador (muda o PDF de quem trouxe obras assim num estilo importado) ou se o comentário muda.
12. **Reconhecer a lei escrita à mão na forma da APA** (5g-3): "(Lei nº 13.840, 2019)" e "Lei nº 13.840 (2019)". O reconhecimento não sabe o modelo do trabalho (ele recebe só as obras), e reconhecer essa forma num trabalho em ABNT faria o Tab trocar o texto por outra coisa. Ficou de fora; para fazer, o reconhecimento precisa saber se o modelo cita a lei pelo título (`entraPeloTitulo`, src/citacoes/motor.ts) e ser refeito quando o modelo troca.
13. **O idioma do trabalho e as palavras traduzidas** (3n-3a):
   - o idioma do documento vai no `w:lang` dos estilos (o do texto e o dos resumos, que têm idioma próprio), para a revisão ortográfica do Word seguir o idioma; o código está em `idiomaDoApud(doc.dados.idioma)` (src/modelos/idiomas.ts), com o código do CSL ("en-US") e o do Typst ("en");
   - as palavras do modelo saem traduzidas pelo mesmo `modeloNoIdioma(modelo, idioma)` que o conversor usa na entrada: o Word chama a mesma função e recebe "Contents", "Figure", "Source:";
   - as citações e a lista já chegam traduzidas do processador (o estilo no idioma, `normaDoTrabalho(…, idioma)`);
   - o trecho em outro idioma (3n-3b) ganha o `w:lang` só no pedaço dele: o idioma está no `idioma` do trecho (`TrechoDeTexto`), e o código, em `idiomaDoApud`. Os vizinhos do mesmo idioma podem sair num pedaço só, como no Typst (`comOsIdiomas`, src/conversor/typst.ts).
14. **O typst.ts e o PDF/UA junto do PDF/A, quando a 0.8 estável sair** (3n-0 e 6e; estava no grupo "6, Word" até a 6c): o Apud está numa versão de teste do typst.ts (0.8.0-rc4, no `package.json`), e a 0.8 estável ainda não tinha saído em 08/12/2026. Quando sair: trocar os quatro pacotes, refazer a comparação dos PDFs (o método está em `documentos/estado/3n-0.md`) e ver se a `set_pdf_opts` já aceita dois padrões juntos (o PDF/A e o PDF/UA; hoje ela aceita um só: `pdf_standard` é um texto, e "a-2b,ua-1" é recusado). O Apud chega nela por dentro, em `pdfNoPadrao` (src/conversor/padrao-do-pdf.ts); o teste `padrao-do-pdf.test.ts` avisa se uma versão nova mexer nesse caminho.
15. **Uma entrada de título vazia no painel de navegação do Word** (vista na passada no Windows de 13/12/2026; R2c): no .docx da revista em APA, o painel de navegação do Word começa com uma entrada vazia, antes de "Metodologia". Não muda nenhuma página nem o que se imprime. Causa provável, a conferir no código: um parágrafo com estilo de título e sem texto visível no começo do texto, provavelmente o título escondido da introdução da APA (a introdução não leva o título "Introdução"), que `src/word/word.ts` escreve para o sumário; o título repetido já sai fora da navegação (`outlineLevel: 9`). Ver também se a entrada aparece no sumário do Word depois de "Atualizar o índice inteiro". Muda o Word: Opus.
16. **O espaço depois de um parágrafo e o espaço antes do seguinte, juntos** (achado na R6k-3, de antes dela): o PDF soma os dois (6a-2: "como no Word"), mas o paginador do Word (`docx/layout`, que segue os PDFs do próprio Word) fica com o maior dos dois quando o arquivo não liga `w:doNotUseHTMLParagraphAutoSpacing`, e o .docx do Apud não liga. Com "espaço depois: 1 linha" num parágrafo e "espaço antes: 6 pt" no seguinte, o PDF põe 6 pt a mais. Decidir no Windows: ver no Word se ele soma ou fica com o maior e acertar o lado que estiver errado.
17. **O "só este" da entrelinha sozinha e o espaço até o vizinho** (achado na R6k-3, de antes dela): um parágrafo com outra entrelinha (sem outro tamanho) fica, no PDF, com o espaço do texto até o parágrafo seguinte; no Word, com o da entrelinha dele (o Word põe o espaço da entrelinha embaixo de cada linha). Com "simples" no meio de um texto em 1,5, o PDF põe uns 7 pt a mais embaixo dele. O tamanho próprio (R6k-3) já acerta isso com o espaço em pontos em volta do bloco (`linhasEmVolta`, em `src/forma/texto.ts`); estender à entrelinha muda o PDF de quem já usa esse "só este", então fica para decidir com o Francisco.
18. **O texto inteiro ao centro ou à direita** (achado na R6k-4): o PDF não leva o Texto centralizado ou à direita (os parágrafos ficam no alinhamento deles), mas o Word guarda o valor. Desde a R6k-4, o menu da barra e as Configurações não deixam escolher isso no "Trabalho todo"; um trabalho antigo que já o tem continua a mostrá-lo. Acertar no conversor (o PDF e o Word iguais) ou converter o valor antigo.
19. **A largura da tabela na ABNT segue o título** (achado na R6k-4): a largura da tabela acompanha a largura medida do título (justificado), e por isso mudar o alinhamento do texto muda a tabela de lugar. É do conversor, que a R6k-4 não mexe.
20. **O título das figuras e das tabelas na ABNT** (achado na R6k-4): é uma dúvida de **tamanho**, não de alinhamento. Os manuais pedem "legendas" em letra menor; no Apud só a linha "Fonte:" está em 10 e o título segue o texto em 12. Falta conferir, na norma e no manual da Univali, se "legenda" inclui o título; só então decidir com o Francisco.
21. **A máquina do "Personalizar" só é lida por testes** (R8h, linha 76): `comPersonalizar`, `PersonalizarDaLinha` e o que sai deles (`src/editor/janelinha.ts`, `src/telas/abertura.ts`, `src/telas/pecas.ts`) guardam o "Personalizar…" que a barra e a janelinha tinham antes da R6a; hoje nenhuma tela os desenha. Apagar de uma vez, com os testes que só os conferem, ou voltar a usar.
22. **Os testes do PDF ainda leem as letras do computador** (R8h, linha 77): o compilador dos testes (`typst-ts-node-compiler`, versão 0.8.0-rc4) não tem opção para ignorá-las. A R8h pôs o compilador num lugar só (`scripts/compilador-de-teste.ts`) e uma guarda (`src/pdf/fontes-dos-testes.test.ts`) que acusa a letra do computador que tome o lugar de uma do Apud. Quando uma versão nova trouxer a opção, ela entra em `compilador-de-teste.ts`.
25. **O pop-up "Anotar lendo" arrastado de repente fica um pouco para trás do mouse** (visto na prova da R15i; é da R15e): o programa anota onde o mouse pegou o cartão uns milésimos depois do clique, e o que o mouse andou nesse meio-tempo (até uns 35 px, num arrasto muito rápido) vira uma distância fixa até soltar. O ponto certo é o do clique, que a interface já sabe (`arrastar_anotar_lendo`, em `src-tauri/src/anotar_lendo.rs`).
- **O Tab no glossário** (R24, 27/12/2026): levar do termo à definição, e dela ao termo de baixo. Hoje ele não faz nada, e as setas passam de um ao outro.
- **As colunas vazias da Biblioteca** (R20a, 25/12/2026): com 95 obras, Etiquetas e Anotações ficaram vazias enquanto títulos longos apareciam cortados. A ordem deste, do clique na Prévia que leva ao texto e do Ctrl+K se decide depois do teste com os colegas.
26. **Um trabalho muito antigo pode não gerar o PDF** (visto na R27o-2, lendo o código; é de antes): só se ele for de até a versão 44 e o modelo da pessoa der espaço antes ou depois ao Texto. A conversão escreve "nenhuma" no Parágrafo como uma palavra, e não como zero linhas, e a leitura recusa (`copiaDaVersao44`, em `src/modelos/arquivo.ts`). Conserto pequeno, mas mexe na conversão dos arquivos: é de risco.

## Ver no uso (limites conhecidos; só mudam se incomodarem)
- **Os índices embaixo da linha (subscritos) ainda usam os algarismos prontos da letra** (visto na R27o-2): o 4 ao 9 podem sair de outro tamanho que o 1, o 2 e o 3, como acontecia com os de cima. Nas fórmulas, não acontece. O caminho é o mesmo dos sobrescritos (`SOBRESCRITO_DAS_LETRAS`, em `src/conversor/typst.ts`).
- **O rótulo sozinho na linha pode ficar no pé da página** (visto na R27k; é de antes): com espaço antes ou depois no texto, "Teorema 1." se solta da lista que vem embaixo, porque o bloco de fora não é `sticky` (`noBlocoDoParagrafo`, em `src/conversor/typst.ts`).
- **Um quadro torto ao soltar a pastilha do pop-up "Anotar lendo"** voltou uma vez na prova do Windows (31/12/2026, PR 336, que não mexe no pop-up): ao soltar no canto alto à direita, com o cartão aberto, a janela desceu 86 pontos e um quadro saiu com o cartão fora do lugar. Na segunda vez, a prova passou. O conserto de antes está em `documentos/estado/claude-md-enxuto.md` (`recorte.rs`, `anotar_lendo.rs`). Se repetir, investigar.
- **O justificado na tela pode sair sem hífen** (R20c): o computador do Francisco parte as palavras em português, mas a máquina de provas do GitHub não (parece que o WebView2 baixa o dicionário depois de instalado). Só mexer se alguém ficar sem hífen e os buracos incomodarem; o caminho seria uma biblioteca de hifenização.
- **As observações da revisão no computador do Francisco** (31/12/2026; nenhuma foi pedida como conserto):
  - na Biblioteca, com obras selecionadas, o aviso do canto fica por cima da ponta da barra de seleção;
  - na Biblioteca, "A correção vale também para 6 outros trabalhos" conta também o trabalho com as obras travadas, que não muda;
  - no editor, uma tabela de 14 colunas parte palavras e números ("240" vira "24 / 0"); no PDF e no Word sai certa;
  - numérico sobrescrito com citação de citação: "metapsicológicos Freud, 1915 apud⁸" emenda na frase, sem parênteses;
  - no sobrescrito, "¹⁶, p. 4" pode se partir no fim da linha;
  - notas no fim: a nota 17 é "op. cit." no PDF e "2019" no Word, as duas certas.
- **Uma palavra na ponta da linha anda para o lado na pinça** (R20b): a coluna continua no centro da janela, e só a altura fica parada.
- **Mudar o zoom pelo teclado no meio do arrasto de um bloco** (R20b): o texto muda, e a cópia que segue o mouse fica do tamanho de antes até soltar. O bloco cai no lugar certo.
- **A miniatura com capa de imagem de fundo** (R19b): a aproximação segue as margens do trabalho; uma capa de PDF importado com imagem até a borda pode perder um pouco dos lados.
- **"Usado em" no Editor de modelo** (R19c) continua só com os nomes: a R19c ligou os da tela Modelos. Se virar ligação ali, abrir o trabalho tem de perguntar antes, quando o modelo tem mudanças por salvar.
- **A ordem "Cadastro (últimas)" na coluna Referências** (R19c): a Biblioteca passou a dizer "Cadastradas por último", e o menu da coluna continua com o nome de antes.
- **O campo da janela "Nova obra"** (R19c) continua dizendo "Cole o DOI, o ISBN ou o endereço, ou escreva o título": é um campo de formulário, com nome em cima, e não a busca de obra.
- **A barra de rolagem nos menus e nas janelinhas** (R19a): o lugar dela não é reservado, e a linha encolhe 12 px quando ela aparece (ao limpar a busca do "Inserir", por exemplo). Reservar deixaria uma folga à vista em todos os menus.
- **A janelinha da citação com três obras numa tela baixa** (R18c, 1280 × 752): com "Na norma" sempre à vista, o miolo mostra cerca de uma obra e meia; com o "⋯" do pé aberto, quase nada. Rolar funciona.
- **A Prévia reaberta depois de se escrever no texto** (R18c): mostra as páginas guardadas e, quando as novas chegam, vai para a página do cursor, como faz quando está aberta.
- **Tirar um autor pelo teclado, no Novo trabalho, perde o foco** (visto na R18c; é de antes): o Tab recomeça do alto da tela.
- **A primeira abertura depois de instalar** (R18b): enquanto o Windows prepara o navegador de dentro do programa, não aparece nada na tela (8,9 s no computador do GitHub; 0,65 s da segunda vez em diante). Antes, aparecia uma janela vazia. Se alguém achar que o programa não abriu, pensar numa pequena janela de espera só para essa vez.
- **O corretor só marca os erros antigos depois do primeiro clique no texto** (R18a): é uma regra de privacidade do navegador (`documentos/estado/R18a.md`). Quem abre um trabalho e só usa o teclado vê as marcas apenas nos parágrafos em que escreve. Se incomodar, decidir com o Francisco se vale desligar essa proteção no WebView2, um ajuste interno que pode sumir numa atualização.
- **Os dados dentro das fotos na versão sem identificação** (R18a): uma foto de celular ou de câmera pode trazer o autor e o lugar dentro do próprio arquivo, e o programa não os tira. Limpar pede regravar a imagem. Vale decidir antes de anunciar a versão sem identificação para revistas.
- **Colar com formatação ainda perde o espaço das pontas** (R18a, achado da revisão, antigo): "␣novo␣" copiado de uma página da internet gruda nas palavras vizinhas. O texto simples já guarda.
- **O número "(1)" ou "[1]" no PDF** (R18a): no editor ele fica junto da palavra; no PDF ainda pode cair na linha de baixo, como qualquer palavra entre parênteses. O sobrescrito e o da nota já ficam juntos nos dois.
- **O marcador de "sem data" trocado na APA** (R17d): num modelo em que a pessoa mudou "s.d." para outro, a obra com letra leva o marcador dela ("n.d.-a"), e a sem letra continua "s.d." na lista. A lista já não seguia o marcador antes. Se incomodar, passar o marcador do modelo a todas as obras sem data.
- **A logo recusada onde não havia nenhuma** (R17e): se o modelo ganhou uma logo, a pessoa a recusou e depois usou "Salvar como modelo", o modelo novo recebe a logo. O arquivo do modelo não tem como dizer "sem logo". Resolver pede mudar o formato.
- **O "@" antes de a pasta ser lida** (R17e): quem traz uma anotação de outra obra e troca de página ou fecha a coluna antes do fim da leitura fica sem ela na página do trabalho. A anotação continua inteira na obra dela.
- **"Tabela A.1" no apêndice A e no anexo A** (R17c): com a numeração por capítulo, os dois têm o mesmo número, e a referência cruzada não diz qual. O PDF já sai certo. Se incomodar, decidir com o Francisco um número diferente para o anexo.
- **A citação que vira texto numa sugestão da conferência** (R17c): nos agradecimentos, na dedicatória e na epígrafe, a conferência não avisa que ela deixa de ser ligada, porque a pessoa ainda pode recusar a sugestão. No resumo, que vai sozinho, avisa.
- **O "só este" dos textos não vai na cópia** (R17b): um parágrafo centralizado só ali, copiado e colado, chega sem isso, como desde a etapa 2. A figura e a tabela inteiras levam o delas. Se alguém reclamar ao recortar e colar um parágrafo, levar também.
- **A figura colada em outro trabalho depois de fechar o programa** (R17b): a imagem dela fica na memória do programa, e não na área de transferência. Fechou o programa entre copiar e colar, a figura entra e avisa que a imagem não está no arquivo.
- **O índice remissivo colado de um HTML estragado** (R17b, achado da revisão, antigo): as remissivas coladas não passam pela conferência do arquivo, e um HTML feito de propósito pode gravar um trabalho que não abre. Do próprio programa isso não sai. Conferir em `IndiceNoEditor` (`src/editor/extensoes.ts`), como os atributos de `copia-do-apud.ts`.
- **Um erro que só aparece no GitHub** (a conferência mais rápida, 24/12/2026): o `npm run conferir` não acha o teste que lê um arquivo do disco (um CSS, um modelo, um documento). O check "Testes" pega, antes do merge. Se isso acontecer muito, juntar esses testes à lista da rápida.
- **O que muda por fora só é visto ao gravar** (R17a): com o programa aberto, uma obra ou um trabalho que o OneDrive trouxe de outro computador só aparece depois da próxima gravação daqui ou ao abrir de novo. Nada se perde. Se incomodar: ler de novo ao voltar à janela.
- **O "Anotar lendo" que fica aberto depois de arrastado** (24/12/2026): na prova no Windows, quando o cartão aberto é solto e o mouse sai dali num salto, uns 0,04 s depois, em duas de cada três vezes ele não encolhe sozinho. Já era assim antes do conserto do pulo. Com o mouse saindo depois de 0,3 s, encolhe. Se alguém o vir aberto sem motivo, começar por `aoSair` e `aoArrastar`, em `src/anotacoes/lendo/PopUp.tsx`.
- **Importar do Notion e abrir no Word** (R15f): a prova no Windows usa um arquivo no formato do Notion, feito por nós, e confere o .docx com o conferidor da Microsoft, porque não há Word no computador dela. Se um arquivo que o Notion exportou entrar torto, ou o Word avisar de algum problema, dizer qual.
- **A lista comprida do "@" aberta para cima passa por cima da barra** (visto na R14a, numa janela de 760 px de altura): a lista só respeita a beira da janela, e não o cabeçalho. Já era assim antes.
- **O nome comprido de um modelo em outras telas** (R11c): só o "+ Adicionar", o cartão da Abertura e o selo do cabeçalho foram vistos com um nome de uns 60 caracteres. Passar a olho, com um modelo assim: os menus da barra, a troca de norma, as Configurações, Trabalhos e Modelos.
- **Da R0d-4 (as telas pequenas):**
  - **a errata a 1000 px, com a Estrutura e a Prévia abertas:** a coluna do editor tem 228 px, e as palavras longas das células ainda partem. Fica para a reforma (a disposição da errata e das siglas numa coluna estreita). O diagnóstico confirmou que incomoda: a errata fica ilegível (R2a-28; no mapa, M-32);
  - **o Esc e os ajustes do Alt+F:** com o cursor no texto, o Esc não fechou a janelinha dos ajustes no Chrome (o editor trata o Esc antes, e a janelinha ignora o Esc já tratado). Igual no `main`. **Confirmado no Windows em 13/12/2026** (a passada da R2c, W-4); no mapa do diagnóstico é o M-39. **A R2d-1 resolveu o caminho do atalho:** o Alt+F leva o foco para dentro da janelinha, e o Esc fecha e devolve o cursor ao mesmo ponto. O que sobra: a janelinha aberta com o mouse, com o cursor no texto, continua sem fechar com o Esc (o editor trata o Esc antes); o clique no texto fecha.
- **Da 6c (o Word):**
  - **o espaço entre dois blocos com espaço depois e espaço antes** (o resto da pendência 16): o Word soma os dois; o PDF usa o maior. No alto da página, o Word já sai como o PDF. Nos três trabalhos do marco, as páginas saíram iguais;
  - **a figura e a tabela que ocupam as duas colunas** (6b-2a) ficam no lugar no Word, numa seção de uma coluna, com o texto de antes em duas colunas em cima; no PDF, elas vão para o alto ou para o pé da página (`nasDuasColunas`, src/conversor/typst.ts; `emUmaColuna`, src/word/word.ts);
  - **as medidas estimadas** (6b-2a): a coluna do prefixo das listas ("Figura 10 – ") e a largura de partida das colunas no AutoAjuste do Word vêm das medidas das letras da Times New Roman e da Arial (src/word/largura-do-texto.ts); com outra fonte, ver se o tab da lista pula a coluna;
  - **"Atualizar o índice inteiro" na lista de ilustrações** (6b-2a) refaz as linhas do jeito do Word: o prefixo e o título juntos, sem a coluna, e com a citação ou a nota que estiver no título da legenda;
  - **"Atualizar campo" no índice remissivo** (6b-2b) refaz as linhas do jeito do Word: as páginas uma a uma ("9, 10" no lugar de "9-10"; o campo INDEX não junta as páginas), e a remissiva "Ver também" pode perder o ponto antes e o destaque da palavra. As páginas continuam as mesmas (`indiceNoWord`, src/word/indice.ts);
  - **a página 1 do artigo sem número vale pela página que o paginador estima** (a sonda do começo do texto, src/word/medicao.ts): se o Word de verdade quebrar a página 1 em outro lugar, o número pode aparecer ou sumir nela.
- **Da 6b-1c:**
  - **um PDF que não se desenha sai em branco, sem aviso:** a ficha ou a capa num PDF estragado ou com senha não vira imagem, e a folha sai em branco no Word e no PDF/A. A janela Exportar não sabe antes de salvar (o desenho acontece na hora de montar). O Apud já confere o PDF quando ele chega, então é raro;
  - **"Atualizar o índice inteiro" no Word refaz o sumário do jeito do Word:** o número e um espaço, sem a coluna, e a página com o destaque do nível. "Atualizar apenas os números de página" mantém tudo;
  - **a coluna do número no sumário do Word é estimada** pela largura dos algarismos, dos pontos e das letras dos romanos nas fontes do Apud (com serifa, como a Times New Roman, ou sem, como a Arial e a Calibri). Numa fonte de algarismos mais largos, o título pode encostar no número;
  - **a imagem desenhada de um PDF é um retrato a 300 ppp:** no Word e no PDF/A, o texto da ficha não se seleciona nem se pesquisa (no PDF comum, o PDF vai inteiro).
- **Da 6b-1b:**
  - **o artigo com a Abertura de três páginas ou mais antes do texto:** no Word, a página 1 fica sem número (a primeira página diferente da seção) e a do texto com ele, como no PDF; as do meio mostrariam o número, que o PDF não mostra. Com duas páginas, sai igual ao PDF (pendência 18 da 6b-1a). Um artigo assim é raro;
  - **o espaço que sobra nas folhas em faixas é medido pelo paginador da `docx`:** o Pé da capa fica até meia linha acima do lugar do PDF (a folga, para uma diferença pequena de medida no Word não levar o Pé para a página seguinte). Se a pessoa mudar a fonte no Word, o espaço não se refaz;
  - **a logo e as folhas prontas em SVG não saem no Word** (como a imagem de fundo da 6b-1a); a janela avisa da logo. O WEBP sai desde a 6b-1c.
- **Da 6b-1a:**
  - **o título da seção no cabeçalho do Word procura o estilo "Título 1"** (o campo STYLEREF): nas referências que começam em página nova, o Apud escreve "REFERÊNCIAS" no cabeçalho de uma seção própria; nas referências sem página nova (o artigo) e no título das notas de fim, o cabeçalho continua com o último capítulo, porque esses títulos não são "Título 1";
  - **a imagem de fundo em SVG não sai no Word** (o svg pede um png junto, e o worker do Word não sabe desenhar um svg sem a página); a janela Exportar avisa. Se alguém usar, o Apud converte para png antes, como já faz com o WEBP (6b-1c);
  - **em frente e verso com as margens invertidas, o título curto começa em lugares diferentes no verso:** no Word, na margem esquerda de cada página (no verso, a externa, pelas margens espelhadas); no PDF, sempre na distância da margem esquerda da frente (`cabecalhoParaTypst`). A diferença só aparece com o título curto ligado em frente e verso, e a regra do PDF talvez seja a errada.
- **Da 6d:**
  - **a pasta ao lado do .md sobrescreve em silêncio** as imagens e o .bib que já estão ali com o mesmo nome (o "Salvar como" pergunta só pelo .md): exportar duas vezes o mesmo trabalho na mesma pasta é seguro, mas dois trabalhos de mesmo nome na mesma pasta se misturam. O .zip não tem esse limite. Se incomodar, o Apud pergunta antes de gravar sobre uma pasta que já existe.
  - **o sobrescrito, o subscrito e o sublinhado saem em HTML** (`<sup>`, `<sub>`, `<u>`): o Obsidian e o Pandoc leem; um editor de texto simples mostra as marcas. O Markdown comum não tem outro jeito.
  - **o Markdown não tem página:** as expressões latinas saem por extenso, e o índice remissivo e as folhas da Abertura não saem (a janela avisa).
  - **a numeração das figuras e tabelas "por capítulo"** sai no texto da identificação ("Figura 3.1 – …"), como no PDF, mas o nome do arquivo da imagem é o do capítulo (`figura-3-1.png`).
- **Da 6a-2b:**
  - **as expressões latinas no Word valem pelas páginas estimadas:** o Apud escolhe entre a latina (Ibid., op. cit.) e a forma de sempre pela página que o paginador da biblioteca `docx` estima (escolha 2 do Francisco, 08/12/2026). O Word não refaz a escolha: se a pessoa editar no Word e as páginas mudarem, uma latina pode ficar numa página diferente da nota de que ela depende. Também o "ref." da numeração que recomeça a cada página guarda o número estimado (o campo NOTEREF se atualiza no Word, mas pela página que o Word der);
  - **o recuo das notas "sob a primeira letra" é um só:** no Word, o número fica numa coluna de largura fixa (a de dois algarismos na letra das notas; `recuoDaNota`, src/word/estilos.ts); no PDF, a coluna tem a largura do número de cada nota. A nota 100 em diante passa um pouco da coluna.
- **Da 6a-2a:**
  - **as alíneas depois do "z" no Word:** numa lista com mais de 26 itens, o Word continua "aa), bb), cc)", e o Apud (no PDF) "aa), ab), ac)". As alíneas saem pela numeração do Word, que a pessoa pode mudar lá; só muda se alguém tiver uma lista tão longa.
- **Da 6e:**
  - **o nível do PDF/A (2b) não foi conferido na página do repositório de ninguém:** os sites da UFPA, da UFU e da UFMG não abrem da sessão. O 2b é o que o Typst recomenda e o veraPDF valida; se o repositório da faculdade pedir outro (o 1b, por exemplo, que o Word e o LibreOffice geram), são duas linhas: `PADRAO_DO_PDFA` (src/conversor/padrao-do-pdf.ts) e o perfil do veraPDF em `scripts/pdfa.ts`. Vale perguntar à biblioteca da faculdade qual nível ela aceita;
  - o PDF/A também leva o subtítulo e os autores nas propriedades do arquivo; o PDF comum leva só o título dos Dados (R27o-1). Se o Francisco preferir os autores no PDF comum, é a mesma função (`propriedadesDoPdf`, src/conversor/typst.ts).
- **Da 3n-4d:**
  - a marca do trecho em outro idioma não tem botão na barra de ferramentas (o menu Inserir e o Alt+L bastam; entra se fizer falta);
  - a janelinha do idioma aplica na hora, sem OK: se o clique cair no idioma errado, troca-se com o Alt+L de novo.
- **Da 3n-3b:**
  - a revisão ortográfica do editor segue o `lang` do trecho só se o Windows tiver o dicionário do idioma;
  - colar um texto de fora não traz o idioma dele (escolha desta parte): a pessoa marca o trecho depois.
- **Da 3n-3a:**
  - num trabalho em inglês na APA, o citeproc-js põe em maiúsculas cada palavra dos títulos em português ("Jornal Do Litoral"), porque acha que a obra também é inglesa. Liga-se ao item 6 de "Sem parte ainda" (o idioma da obra, que o citeproc-js respeita), ainda aberto;
  - a ordem alfabética da lista e do índice continua pela regra do português, em qualquer idioma;
  - o tipo de trabalho e o grau de uma tese, escritos pela pessoa, ficam como ela escreveu;
  - as palavras que um modelo da pessoa inventou ("Lista de quadros e tabelas") ficam em português até ela escrever a tradução na tabela do idioma;
  - os avisos e as mensagens do Apud continuam em português: são da interface, e não do trabalho.
- **Da 3n-2c:**
  - o espaço antes do parágrafo some no alto da página (o Word, por padrão, o mantém); ao lado de um bloco que não é parágrafo (um título, uma citação longa, uma figura), vale o maior dos dois espaços, e não a soma;
  - um `.apudmodelo` antigo que escreve o espaço do Texto e vem de outro modelo da pessoa que não veio junto: a citação longa e as palavras-chave ficam como estão (não dá para saber se elas herdavam o espaço); o parágrafo fica sem espaço, como antes;
  - na ABNT, um título com tamanho diferente do texto mostra "fora da norma": a regra do tamanho é fixa na ABNT (NBR 14724:2024, 12 pt).
- **Da 3n-2b:**
  - o índice não põe o "(continuação)" quando os subcabeçalhos de um termo passam para a página seguinte, nem as letras ou as entradas no alto da página: a NBR 6034:2004 diz que os dois são opcionais ("pode");
  - o índice mostra a página, e não o número da seção no lugar dela (a NBR 6034 aceita os dois);
  - um termo marcado no cabeçalho de uma tabela que se repete conta a página de cada repetição;
  - o Apud não confere o artigo no começo do termo nem o singular e o plural (decisão 11): a forma é a que a pessoa escreve.
- **Da 3n-4c-2 (o índice remissivo nas telas):**
  - a linha do índice no texto diz "Índice: assuntos e nomes · 2 remissivas", e não o título que o modelo dá ao índice (o da Estrutura já é o do modelo); mostrar o título pede uma visão própria do bloco;
  - a marca do termo só vale num trecho de um parágrafo (uma seleção que atravessa dois parágrafos é recusada, com o motivo); e não vale no termo do glossário, na epígrafe e na identificação, na fonte e na nota das ilustrações (o arquivo ou o índice não leem esses textos); na definição do glossário e nas notas de rodapé vale;
  - a marca não tem botão na barra de ferramentas: só o menu Inserir › "Marcar no índice…" e o Alt+I (que só vale com o cursor no texto);
  - as sugestões da janela das remissivas são os termos já marcados (a forma, ou o próprio texto); um termo que não existe no texto também pode ser escrito, e o índice o monta com o que as remissivas dizem;
  - um índice posto logo depois de um apêndice conta, para a Estrutura e para a numeração dos títulos, como parte dele até o próximo divisor, a lista de referências ou o glossário (como um parágrafo ali dentro).
- **Da 3n-4c-1:**
  - o ⚙ da epígrafe no texto: o recuo e o tamanho dela vêm da regra da epígrafe da Abertura (Editor de modelo); falta um ⚙ no bloco do texto, se fizer falta;
  - a "folha que separa" escolhida por apêndice: a chave do ⚙ vale para todos os apêndices (ou todos os anexos), porque a regra não tem "só este"; o mesmo vale para as "maiúsculas" do apêndice e do anexo;
  - o ⚙ do Sumário (Entradas) vale para o sumário do trabalho todo; na ABNT, ele mostra o aviso de que a regra é fixa na norma, como em qualquer outra regra fixa;
  - o "Chamar de" da figura continua sendo um seletor com todas as espécies do modelo (doze na ABNT): com poucas opções, botões; com doze, a lista nativa tem teclado e leitor de tela.
- **Da 3n-4b:**
  - a alça de arrastar a página em branco da Abertura mostra um traço onde ela vai cair, mas não rola a tela sozinha: numa Abertura comprida, arrastar de longe pede soltar e arrastar de novo (as setas e o ⚙ movem um lugar por vez);
  - na epígrafe do texto, a frase se escreve num parágrafo só (Enter vai para a autoria); uma epígrafe de um trabalho antigo com vários parágrafos mostra todos, e eles se editam, mas não dá para abrir outro com Enter;
  - as linhas da Univali no ⚙ das peças (subtítulo, cidade antes da data, função e instituição da banca) mudam o modelo todo; para uma peça só, a pessoa usa o texto "escrito diferente só aqui".
- **Da 3n-1b:**
  - o PDF pronto da capa, da folha de rosto e da página em branco ocupa a página inteira; um PDF de outro tamanho (Carta num trabalho A4) entra inteiro, sem esticar, e sobra uma faixa branca num dos lados;
  - a folha que separa sai só antes do primeiro apêndice e do primeiro anexo; um trabalho que quer uma folha antes de cada um usa a página em branco com um PDF;
  - o título em outro idioma vem dos resumos em outro idioma: sem um resumo em outro idioma, a peça não mostra nada.
- **Da 3n-1a:**
  - a figura e a tabela nas duas colunas são blocos flutuantes: o Typst as põe no alto ou no pé da página onde couberem, que pode ser a seguinte. Uma tabela nas duas colunas precisa caber numa página (um bloco flutuante não se parte);
  - numa coluna estreita, a citação longa (recuo de 4 cm na ABNT) fica com pouco espaço; a pessoa pode ajustar o recuo no modelo;
  - no Word, com um parágrafo entre o título do trabalho e o primeiro capítulo, a primeira página do texto continua só com o título curto, mesmo quando o capítulo começa nela (R27h). O mesmo quando o texto segue a Abertura na mesma página, ou quando o título do trabalho e o capítulo estão na mesma folha deitada;
  - no Word, a segunda linha de um título numerado (R27i): em Calibri e Georgia, fica até 1,6 mm fora da primeira letra, porque a largura do número é medida pela Arial e pela Times New Roman; no nível 4 ou 5 da APA com o número escrito à mão e sem parágrafo embaixo, volta à margem;
  - no Word, com as notas no fim de cada capítulo, o número de página gravado no sumário pode vir uma página atrás nos últimos títulos (R27j); é uma estimativa, e o F9 a acerta;
  - com o título curto e o título da seção ligados, um título de capítulo comprido pode passar da linha do cabeçalho.
- **Da 5g-3:**
  - o número só acha os tipos da tabela de src/citacoes/pelo-numero.ts (lei, lei complementar, decreto, decreto-lei, medida provisória, emenda constitucional, súmula, súmula vinculante, RE, REsp, HC, MS, ADI, ADPF e NBR), e a Constituição pela palavra. Uma portaria ou uma resolução escrita antes da chamada não desempata;
  - a frase termina num ".", "!" ou "?" seguido de maiúscula, menos depois das abreviaturas mais comuns ("art.", "n.", "Rel.", "Min.", "et al.", uma inicial). Uma abreviatura fora da lista, seguida de maiúscula, corta a frase, e a lei escrita antes dela não desempata;
  - com uma obra só para a chamada, o reconhecimento é o de antes: a lei escrita na frase não é conferida;
  - a chamada escrita à mão passou a aceitar a jurisdição e a sigla do autor ("(Brasil, 2006)" na decisão do Supremo, "(ABNT, 2018)"), como o Apud a escreve. Antes, só o nome da instituição.
- **Da 5g-2:**
  - na pergunta "o modelo mudou" de um trabalho em APA, o valor de antes da regra "referências, entidade subordinada" aparece como "o nome inteiro em maiúsculas" (o nome do valor vem da ABNT; a APA nunca pôs em maiúsculas);
  - na janela de citar, o resumo da seção "Citação direta e autor no texto" mostra o nome da forma guardada ("nome completo", "nome do cadastro"), e não o nome do botão.
- **Os dados que só o Apud guarda** voltam da cópia mesmo quando a obra foi editada no Zotero. A exceção são os que ficam dentro dos nomes: o nome conhecido e as partes da instituição só voltam com a cópia inteira; na jurisprudência, a jurisdição volta pelo tribunal (5f-2a).
- **Um modelo de baixo que já tem um problema impede apagar o de cima**, com o motivo (PR #104). Se acontecer, dá para soltar pela soma das camadas, sem a conferência pelo resultado.
- **Da 5d:**
  - depois de "Guardar" o texto à mão de uma referência, a janelinha fica aberta e fecha com Esc ou clicando fora;
  - o texto à mão da referência guarda só itálico, negrito e endereço: o versalete e o sobrescrito do texto montado se perdem;
  - os avisos "capítulo sem lista" são um por capítulo, e a faixa fica alta quando são muitos (o "Inserir as listas que faltam" resolve de uma vez). Se incomodar, juntar numa frase só; os testes de `avisosDoTexto` esperam o começo da frase;
  - o "@" só entende o texto livre "depois" (`@silva 15, grifos no original`); o "antes" fica na janelinha da citação;
  - num estilo importado, o "Automático: …" da citação e o da referência vêm do processador. A conferência com o estilo de uma revista de verdade fica para o uso;
  - as consultadas saem numa lista separada na ABNT e na APA. Se uma faculdade pedir juntas, é a escolha "Obras consultadas: junto das referências";
  - a ordem "alfabética" segue o texto como ele sai, e "pelo ano" usa só o ano. A referência escrita à mão entra no lugar pelo próprio texto só numa lista que segue o texto.
- **Da 5c:**
  - num estilo importado, as formas "nome completo" e "só o ano" valem; a conferência com um estilo de revista fica para o uso;
  - num trabalho antigo, as Escolhas do autor só mostram "Autores diferentes com o mesmo sobrenome" depois que a pessoa aceita "o modelo mudou";
  - num estilo importado, a sigla "apresentar na primeira citação" não vale; a lista do estilo leva o nome inteiro, com a jurisdição antes;
  - a lei publicada dentro de outra obra, na APA, sai como antes (pelo título e o ano).
- **Num estilo importado, o que o CSL não sabe dizer sai como o estilo faz** (4a-3; decisão 17): na APA do Zotero, o "&" também na narrativa ("Dias & Lopes (2025)") e o título inteiro da lei. A saída é a edição à mão ou uma mudança por cima nova.
- **Da 4b:**
  - o arrastar de trabalhos para as pastas usa o DnD do HTML5. Se no Windows não pegar mesmo com `dragDropEnabled: false`, o ⋯ › "Mover para…" faz o mesmo;
  - o nome "Modelos" é reservado (a pasta dos modelos), e pastas com ponto no começo não aparecem;
  - "Agora não" na janela "o modelo mudou" não registra recusa: a faixa volta a cada abertura até a pessoa decidir;
  - a entrelinha (1 | 1,5 | 2) só tem os três botões, sem "Personalizar…". O recuo da primeira linha: "Sim" só acende quando o recuo é o do Texto;
  - "Tirar a logo" só aparece quando a logo é do próprio modelo (uma herdada não tem como sair num modelo de baixo);
  - um trabalho arrumado à mão antes da 4b-6c e nunca salvo de novo, cujo modelo troque a logo, mostra "Logo não encontrada no arquivo". Basta abrir e salvar o trabalho antes de trocar a logo;
  - o texto do exemplo do Editor de modelo não é salvo, nem os dados da instituição escritos nele (o lugar deles é "Instituição e logo").
- **Na lista de afiliações, o número da tela é o lugar na lista**, e o do PDF segue a ordem dos autores (3k-2). Se confundir, a lista pode se pôr sozinha na ordem do PDF.
- **Das expressões latinas, da numeração e do lugar das notas (14d-2):**
  - o editor não sabe a página: o cartão, o rótulo e a conferência mostram a latina e a forma de outra página, e só a Prévia e o PDF mostram a que vale;
  - com a numeração a cada página, o editor mostra o número contínuo;
  - as citações dentro de uma nota da pessoa contam para o op. cit. e o loc. cit., mas não ganham latina;
  - com as notas no fim de cada capítulo, as notas de um elemento antes do texto (o Resumo) saem no fim do primeiro capítulo; com as notas no fim do trabalho, as de um apêndice saem num segundo bloco "Notas", no fim.
- **Dos estilos de notas importados (14d-3):**
  - o "Ibid." do estilo não confere a página (quem decide é o estilo, e o processador não sabe as páginas);
  - com a numeração a cada capítulo, o estilo não sabe dos capítulos: a primeira nota de uma obra no capítulo seguinte sai como vez seguinte;
  - o nome na narrativa segue as regras do modelo ("Lima, Costa e Reis" no texto e "Lima et al." na nota do Chicago);
  - a obra fora da lista sai na nota no autor e data do Apud ("Garcia, 2015, p. 7").
- **Do sistema de notas (14d-1):**
  - sem um bloco da lista no texto, o editor mostra a nota na forma curta (o processador só monta a lista quando há bloco); o PDF sai certo;
  - na referência de um capítulo, a página da citação vem depois das páginas do capítulo: "… p. 9-30. p. 12." (a referência inteira, depois o localizador, como a norma pede);
  - a obra original de um apud escrita à mão ("Freud, 1915") fica na nota como a pessoa escreveu; só a original cadastrada sai em maiúsculas.
- **Os esqueletos da pessoa não se editam** (16d): para mudar um, a pessoa abre um trabalho com ele, ajusta os títulos e salva de novo com outro nome (ou apaga o velho). Ver se faz falta renomear ou editar sem passar pelo trabalho.
- **As sugestões do colar valem só enquanto o trecho colado está como entrou** (16f-2): se a pessoa escrever dentro dele (ou desfizer o colar) antes de abrir "Ver as sugestões", a janela diz que elas não valem mais, e é preciso colar de novo. O texto escrito fora do trecho não atrapalha. Ver se faz falta aplicar uma sugestão de cada vez, no lugar.
- **A dedicatória e a epígrafe sem título no alto do texto** (16f-2): a autoria só é reconhecida na última linha com travessão ("— Clarice Lispector", o jeito do Markdown do Apud); a primeira citação longa sem autoria é a dedicatória, e a segunda, a epígrafe. Ver se outros programas escrevem a autoria de outro jeito.
- **As propriedades do Notion** (16f-2): só as que o Notion põe em inglês e em português ("Created", "Tags", "Criado em", "Etiquetas"…) fazem o parágrafo ser reconhecido, logo abaixo do título da página. Uma página do Notion em outro idioma fica com elas como parágrafos.
- **Da R3g-1 (a Abertura em blocos):**
  - **a quebra de uma peça que não sai some com ela:** uma peça vazia (a dedicatória sem texto, o resumo sem texto) não sai no PDF, e a quebra antes dela também não. A peça de baixo segue a quebra dela mesma; se não tiver, divide a página com a de cima, quando pode. Nenhum trabalho de hoje chega a isso (a conversão põe a quebra de cada peça pelo modelo), mas a etapa 6, que deixa tirar quebras, pode chegar. Ver se vale a peça vazia passar a quebra para a de baixo;
  - **as telas leem a Abertura por uma tradução** (`src/forma/abertura-na-lista.ts`) até a etapa 6: o "página nova" que o ⚙ mostra numa peça vem da quebra antes dela.
- **Da R3g-2 (a biblioteca manda):**
  - **a biblioteca à espera da mudança de lugar:** se a mudança da R3g-3 para "Arquivos do Apud" ainda não terminou na primeira abertura depois da atualização, a biblioteca de antes não é convertida no lugar antigo: ela fica indisponível nessa abertura (sem "Refazer"), e os trabalhos abrem com a cópia deles. O Apud tenta a mudança de novo na próxima abertura. Ver se alguém fica preso nisso;
  - **as ligações de antes decidem pela revisão:** uma obra ligada por um Apud de antes da R3g-2 não tem a base, então, na primeira abertura, o Apud decide como o de antes (a biblioteca com a revisão maior manda). Um `.apud` de antes editado em outro computador, cuja biblioteca daqui também mudou, pode receber a correção daqui no lugar da mudança de lá. Depois da primeira abertura, a base existe e os dois lados mudados chegam travados.
- **Da R3g-3 (a subpasta "Arquivos do Apud"):**
  - **a mudança que não termina não avisa:** se a mudança dos arquivos de antes falhar (o disco cheio, um arquivo que o Windows não deixa ler), o Apud segue no lugar antigo, sem aviso, e tenta de novo a cada abertura. O mesmo acontece, para sempre, se houver um atalho de pasta (link simbólico ou junção) dentro de "Modelos" ou de ".cópias de segurança": a mudança não segue atalhos. Ver se faz falta um aviso, caso alguém fique preso no lugar antigo;
  - **as duas marcas perdidas:** se a pasta "Arquivos do Apud" perder as duas marcas escondidas (copiada de outro computador sem os arquivos ocultos), o Apud faz uma "Arquivos do Apud (2)" e a antiga aparece no Painel como pasta da pessoa, com a biblioteca e os modelos de antes dentro; a biblioteca do Apud abre vazia e os modelos dela somem da lista até ela os trazer de volta. Nada se apaga, mas a pessoa pode estranhar;
  - **"Modelos" continua reservado:** a pessoa não cria uma pasta de trabalhos com esse nome, embora a pasta dos modelos não more mais em Documentos\Apud (o que sobrar dela, se o Windows não deixar tirar, não aparece no Painel por isso). Ver se alguém quer esse nome;
  - **um modelo apagado entre duas tentativas pode voltar:** se a mudança falhar depois de copiar os modelos e a pessoa apagar um modelo antes da tentativa seguinte, a cópia dele continua na subpasta e volta a aparecer. Nada se perde; é só apagá-lo de novo.
- **"Salvar como esqueleto…" mora no menu Inserir** (16d), ao lado de "Esqueleto…", e não no Arquivo. Ver se a pessoa o procura no Arquivo.
- **A folha do texto e a Estrutura ainda rolam para os dois lados** (R0a): a moldura, a tabela do Painel, o Painel e a gaveta de Referências só rolam na vertical, mas o texto do editor e a Estrutura ficaram como estavam (`overflow: auto`), porque um quadro largo ou um título comprido ficaria cortado, sem como ver o resto. Se no uso o texto deslizar para o lado, a causa é um bloco mais largo que a folha, e se corrige no bloco.
- **O PDF e o Word quebram as linhas do parágrafo justificado de um jeito diferente** (R0d-1 e R0d-5): o PDF justifica o parágrafo inteiro de uma vez e pode apertar um pouco os espaços; o Word quebra linha por linha. Às vezes o Word deixa um parágrafo uma linha mais comprido que o PDF, e as páginas começam por linhas diferentes (na Univali), com os títulos nas mesmas páginas. No relatório de estágio do Francisco (48 páginas, ABNT da Univali, comparado em 13/12/2026), o Word foi ficando algumas linhas atrás a partir da página 25, chegando a umas 5 no fim, sem mudar nenhum título de página; o sumário do Word tinha os números certos nas 31 linhas, e o total de páginas bateu. Num trabalho mais longo, um título pode cair em outra página. Mudar isso mudaria o PDF de todo trabalho justificado: fica anotado, sem parte. Das duas diferenças pequenas que a R0d-1 deixou porque compensavam isso, a da citação longa (6,9 pt a menos embaixo dela no Word, na ABNT) foi corrigida na R0d-5, como a parte pediu: o artigo da Univali passou a sair com 28 páginas no Word (no paginador) e 27 no PDF, com os títulos nas mesmas páginas; o Francisco decidiu que fica assim (`documentos/estado/R0d-5.md`). A página a mais é provavelmente esta mesma diferença do texto justificado (a suspeita ainda não foi medida). Ficou a outra (o primeiro título no alto da página do artigo leva no Word o espaço de antes, 20,7 pt), e também: as linhas da tabela, meio ponto mais altas no paginador; e a nota dentro da figura da APA, 13,8 pt mais alta no Word (o fim da figura cai no mesmo lugar). O endereço comprido parte, desde a R0d-5, só onde a APA aceita, no PDF; o Word continua passando-o inteiro para a linha de baixo. O detalhe está em `documentos/estado/R0d-1.md` e `documentos/estado/R0d-5.md`.
- **Um endereço no PDF tem uma área de clique por pedaço** (R0d-5): cada pedaço do endereço vai numa caixa que o Typst não parte, e cada caixa leva a sua área de clique (antes, uma por linha). O clique funciona igual; o arquivo fica maior (a revista APA, de 257 KB para 417 KB). Se o tamanho incomodar, ver outra saída.


- **Da etapa 9 (o roteiro no Windows de 19 e 20/12/2026; R9c):**
  - **o Word pagina diferente do PDF, e o sumário dele dá outras páginas:** visto no roteiro; o paginador do Word é o do próprio Word, e o Apud só estima as páginas (`src/word/medicao.ts`). Os três trabalhos do marco saíram iguais (item 18 da etapa 2); se um trabalho de verdade sair com páginas diferentes, guardar o .docx e o PDF para comparar;
  - **a tela Trabalhos volta rolada até o trabalho de onde a pessoa saiu, e um clique só abre o trabalho:** é como foi desenhado (R3e e R6f); ver se incomoda;
  - **o trabalho importado de um .docx nasce "Sem tipo" e sem página de título:** o .docx não diz o tipo do trabalho; a pessoa escolhe depois em Configurações › Dados. Ver se incomoda;
  - **W11, arrastar o mouse de uma célula a outra selecionava a tabela inteira** (R9a): não se reproduziu no Chrome (o registro da R9a diz tudo o que foi tentado; a R9c conferiu de novo, de A2 a B2 numa tabela de 2 colunas, e saíram só as duas). Se acontecer no Windows, dizer qual tabela e como foi o arrasto (passo 9 do item "A etapa 9 inteira", em "A conferir no Windows");
  - **W3, a barra "Texto | Prévia" por cima de "Abertura"** (R9a): o resto da W3 foi feito, mas esta parte não se reproduziu (a Prévia aberta a 695 px, trocada para Texto, rolada, aberta em tela cheia e depois estreitada, e o modo foco). Conferir em meia tela no Windows (passo 2 do mesmo item);
  - **a conferência do .docx sugere ignorar a introdução da APA como se fosse capa** (visto na R9c, W42): no artigo em APA exportado pelo Apud e importado de volta, a introdução não tem título, e a sugestão "ignorar até…" aponta para antes do primeiro título ("Metodologia"). Ela vem como uma escolha, e a pessoa escolhe o ponto; ver se incomoda.
- **"Na norma", no pé da lista do "@", quebra a citação em várias linhas** quando ela tem itálico ou nota (visto na R11d, no trabalho de teste com a citação em nota; já era assim): cada pedaço cai numa linha. Ver se incomoda.
- **Vistos na R14f e deixados como estão:**
  - **nas Configurações do trabalho, uma lista comprida ainda termina em "…"** ("Acrescentar iniciais no mes…", em Citações). A R14f mexeu só na coluna do Editor de modelo;
  - **na coluna do Editor de modelo, o Esc depois de abrir uma lista pela setinha, com o mouse, fecha a coluna inteira** em vez de só a lista (não foi conferido se já era assim antes da R14f);
  - **"faltam dados" na jurisprudência, e "Instituição (se houver)" no documento de arquivo,** não entraram na tabela da R14f e continuam com a regra de antes.
- **Vistos na R14d e deixados como estão:**
  - **criar, importar ou mover um trabalho** para onde já há um com o mesmo nome deixa os dois iguais na tela (só o arquivo ganha número). A pergunta da R14d vale só ao renomear;
  - **renomear ou apagar uma pasta logo depois de apagar um trabalho dela,** com o aviso ainda na tela, faz o trabalho reaparecer na lista. Ele não se perde.
- **Depois de "Aplicar" na troca de modelo, o Ctrl+Z desfaz o modelo, mas não as folhas** (R14b, já era assim): as folhas tiradas ou postas estão no desfazer da Abertura, à parte.
- **Depois de apagar um trabalho pelo teclado, o foco não fica em nenhum** (visto na R21; já era assim): para o "Desfazer" do aviso é preciso andar com o Tab. Se incomodar, o foco pode ir ao próximo trabalho ou ao "Desfazer".
- **Modelos e Biblioteca ainda usam o cabeçalho antigo, com 40 px dos lados** (R21): só Trabalhos mudou. Se as quatro abas parecerem diferentes demais, é uma parte própria.
- **O roteiro `scripts/medir-areas-de-clique.mjs` procura um botão "Sobre o Apud"** que mudou de lugar; o caso dá "não abriu". Corrigir quando mexer no roteiro.
- **Fotos antigas da tela Trabalhos** no site e na ajuda (se houver) mostram as pastas no alto: trocar quando o site for atualizado.
- **A Latin Modern no Word e fora dele** (R22):
  - **com a letra instalada no computador, o trabalho deve ficar mais comprido no Word que no PDF:** a linha dela no Word é mais alta (1,42 do tamanho; na Times, 1,15). Visto no LibreOffice, 37 páginas contra 33;
  - **o LibreOffice sem a letra não segue a troca** que o arquivo pede e pode pôr uma letra sem serifa. O Word deve segui-la: é o que falta conferir (item 90 de "A conferir no Windows").
- **A R22b deixou, de propósito:**
  - **textos que citam a APA em qualquer modelo,** em Configurações › Dados do trabalho: "Sai na página de título da APA" (a data de entrega) e "A APA pede até 50 letras" (o título curto). Não decidem nada na tela; se incomodarem, o texto pode vir do modelo;
  - **a ABNT como ponto de partida** do Novo trabalho, do Importar e da Biblioteca, e a escolha de "A ABNT" ou "O modelo X" nas frases, ainda são pelo nome. É só o valor inicial e o artigo da frase;
  - **um trabalho em APA salvo no Apud novo e aberto num anterior à R22b** (outro computador, sem atualizar) abre com a letra e o tamanho certos, mas o anterior pode dizer que o modelo mudou. Aceitar ali traz de volta o par, e a letra escolhida deixa de valer naquele computador. Atualizar o programa resolve.
- **A R23 deixou:**
  - **apontar para uma seção na janela da nota** marca o título na hora, à parte da nota: cancelar a nota deixa a marca (que não se vê) e um Ctrl+Z sem efeito, e confirmar pede dois Ctrl+Z para voltar tudo. Com as figuras já era assim;
  - **um apêndice depois do índice remissivo:** na tela, o editor não fecha o apêndice quando chega o índice, e o número cinza de um título ou de uma figura posto depois do índice pode ser diferente do PDF;
  - **o sobrescrito soma 1 px à altura da linha na tela** (o subscrito foi corrigido);
  - **título que vira parágrafo pelo menu:** o Ctrl+Z traz de volta a referência que apontava para ele; voltar a título pelo menu, não.
- **A R26a deixou:**
  - **Alt+setas com o texto inteiro selecionado (Ctrl+A)** dá um erro por dentro, sem mudar nada no texto (`moverSelecao`, `src/editor/mover.ts`). É de antes desta parte; a revisão achou;
  - **`node scripts/medir-o-zoom.mjs posicao` diz que a janelinha da citação "não abriu" a 125% e a 150%.** No `main` de antes é igual, e à mão ela abre: parece o clique da medição caindo entre as duas linhas de uma citação partida;
  - **em frente e verso, a página em branco que faz o capítulo cair na ímpar** sai em pé no PDF, mesmo ao lado de uma folha deitada. Ela não tem nada escrito.
- **A R26b deixou:**
  - **uma quebra de página, um espaço ou uma epígrafe postos com o cursor no título de uma figura comum** a partem em duas, com a imagem repetida (Ctrl+Enter, por exemplo). É de antes desta parte; a revisão achou. Na figura com partes já entra depois dela: basta `devolverAsImagens` (`src/editor/partes-da-figura.ts`) valer também para a comum;
  - **num trabalho em inglês, a tela diz "Figura 1.1" e o PDF e o Word dizem "Figure 1.1".** É de antes desta parte, em qualquer figura, tabela e referência: o editor usa o modelo sem a tradução (`titulos.modelo`, `src/editor/titulos.ts`);
  - **um parágrafo que começa com "(a) " ou "a) " no Markdown** é lido pelo Pandoc como item de lista (`linhaSegura`, `src/markdown/inline.ts`). As letras das partes já saem protegidas; o texto comum ficou como estava, porque mudaria o Markdown dos trabalhos de hoje.
- **A R27a-1 deixou:**
  - **comandos que o leitor recusa, com aviso:** `\over`, `\choose`, `\smash`, `\varlimsup`, `\textcolor`, `\hskip`, os do pacote physics (`\ket`, `\dv`) e o `@{}` nas colunas de `array`. Cada um entra no catálogo (`src/equacoes/catalogo.ts`) quando fizer falta;
  - **a regra antiga "equações, numeração"** continua na ABNT, sem efeito: o que vale são "forma do número" e "lado do número". Sai quando o esquema da ABNT for revisto (`src/perfis/esquema-abnt.ts`);
  - **se o motor do PDF cair bem na hora em que as letras das equações entram,** a montagem seguinte pode não esperar por elas (`aoTrocarAsLetras`, `src/conversor/motor.ts`). A revisão levantou a dúvida; não aconteceu em nenhum teste.
- **A R27a-2 deixou:**
  - **apagar, no texto, com o cursor encostado numa fórmula da frase,** a tira inteira, como já faz com a citação. O Ctrl+Z a devolve;
  - **a distância escrita entre duas linhas (`\\[1ex]`)** some do código quando a fórmula muda. O programa já não a usava em nenhuma saída; importa para a R28a (.tex);
  - **escrever à mão ou por foto** não entrou, por decisão do prompt.
- **A R27b deixou:**
  - **colar uma equação do Word ou da internet dentro de uma fórmula aberta** põe só o texto dela. O campo da fórmula (`src/equacoes/campo.ts`) aceita LaTeX; falta ler ali o que `src/trazer/texto/html.ts` já lê;
  - **o que se copia do Word com equação** foi escrito à mão no formato dele (`testes/colar/word-equacoes.html`). Um exemplo de verdade entra no lugar, como os da pendência 1 do item 16;
  - **o LibreOffice estraga a equação de um .docx** ao abrir, também a de outros programas: troca o sinal que fecha e junta as linhas de uma conta. Quem usa o LibreOffice deve receber o PDF.
- **A R27c deixou:**
  - **duas listas encostadas dentro do mesmo enunciado** voltam do .docx como uma só (achado da revisão; não se sabe se já era assim fora dele);
  - **Backspace ou Delete ao lado de uma tabela** deu "Position NaN" no `prosemirror-tables`, só no jsdom (o navegador de mentira dos testes) e sem passar pelo código da R27c. Falta ver num Chrome;
  - **`scripts/medir-areas-de-clique.mjs`** não acha mais "Sobre o Apud" na tela de Trabalhos: a linha do roteiro precisa do nome de hoje;
  - **no Markdown, a lista em (i), (ii), (iii) sai como 1., 2., 3.,** como já saía a de letras, e a referência continua dizendo "item (iii)". O Markdown comum não tem outro marcador;
  - **não entraram, por decisão do prompt:** a lista de teoremas na Abertura, repetir um teorema com o mesmo número e os diagramas comutativos.
- **A R27d-1 deixou:**
  - **escrever num código de 2.000 linhas** leva perto de um décimo de segundo por letra no computador dos testes, quase tudo dentro do ProseMirror (ele percorre as marcas do bloco inteiro a cada letra). Só vale mexer se alguém sentir;
  - **com o cartão do código inteiro selecionado** (e não o texto dele), os botões do negrito e das listas aparecem acesos na barra, sem fazer nada, como numa figura;
  - **escrever um trecho com uma crase dentro** (duas crases de cada lado) não liga o código na frase; o Ctrl+E faz;
  - **com o trabalho inteiro selecionado (Ctrl+A), Alt+↓ dá um erro interno** e não move nada (`src/editor/mover.ts`, perto da linha 152). É de antes da R27d-1;
  - **não entraram, por decisão do prompt:** rodar o código, abrir um .py como trabalho e o pseudocódigo (R27d-2).
- **A R27d-2 deixou:**
  - **a dica do código vazio não aparece** ("Cole ou escreva o código. Ctrl+Enter sai dele", da R27d-1): o `Placeholder` do TipTap só olha os blocos de fora, e o programa fica dentro do cartão. O algoritmo desenha a dele em `src/editor/algoritmo-desenho.ts`; basta fazer igual;
  - **colar num passo várias linhas de fora, sem fórmula,** traz só o texto: o itálico e os links se perdem, e uma tabela vira um passo por célula. Com fórmula, vem tudo (`colarNoAlgoritmo`, `src/editor/colar.ts`);
  - **no Markdown,** quem abre o arquivo refaz os números das linhas que vêm depois de um trecho recuado, e a referência no texto pode não bater. O Markdown não tem outro jeito de numerar com níveis;
  - **não entraram, por decisão do prompt:** o fluxograma (entra como figura) e transformar pseudocódigo em código.
- **A R27e-1 deixou:**
  - **na Abertura, desfazer depois de mudar um atalho** pode devolver a fórmula por extenso em vez do nome, ou o contrário (achado da revisão). O desenho na página é o mesmo; a Abertura tem um desfazer só dela;
  - **`\implies` sai com menos espaço dos lados** do que no LaTeX, que põe um espaço a mais em cada lado. É da R27a-1;
  - **um atalho que usa a mesma caixa duas vezes** se edita pelo código, e não em caixas.
- **A R27e-2 deixou:**
  - **no Word, a linha com uma fórmula alta** continua com os textos no alto da célula, por decisão do prompt. No PDF, ficam na mesma altura;
  - **ao trazer um Markdown,** o tamanho escrito numa imagem (`{width=50%}`, do Pandoc) entra como texto. É de antes desta parte (`src/trazer/texto/markdown.ts`);
  - **"Colar" pelo menu Editar** não cola um arquivo; o Ctrl+V, sim.
- **A R27e-3 deixou:**
  - **o itálico no título de uma obra** (um nome de espécie, na Biologia): o arquivo já o aceita, e falta o campo, a lista de referências e a importação (`MARCAS_DO_TITULO_DA_OBRA`, `src/documento/titulo-com-forma.ts`);
  - **um campo próprio para o número do arXiv e a busca por ele,** que não entraram por decisão do prompt;
  - **o .bib do Google Acadêmico** põe "arXiv preprint arXiv:1706.03762" no lugar da revista: a obra entra como artigo, com esse nome de revista, e ganha o link. Podia entrar como pré-impressão;
  - **um título com asteriscos escritos pela pessoa** ("*cuidado*") volta de um Markdown em itálico. A saída não mudou, para os trabalhos de antes saírem iguais;
  - **a referência mudada à mão** começa do texto legível, e a fórmula do título perde o desenho;
  - **num estilo que põe os títulos em maiúsculas,** uma letra grega escrita como letra (e não como fórmula) também vira maiúscula. É de antes.
- **A prova do pop-up "Anotar lendo" no Windows falhou uma vez** (na R27b, em 30/12/2026) e passou na segunda, com o mesmo programa: em 1 de 6, ao soltar a pastilha, um quadro da tela saiu sem ela. É de antes da R27b. A causa provável, não provada: em `src-tauri/src/recorte.rs` (`andar`), o lugar e o recorte da janela são dois pedidos separados ao Windows. Se falhar de novo, anote aqui quando e como.
- **O que a R27o-1 deixou** (`documentos/estado/R27o-1.md`):
  - **os resumos dizem o idioma deles ao corretor,** mas o sublinhado certo depende de o Windows ter o dicionário daquele idioma; não deu para ver isso no Windows do GitHub;
  - **um conjunto colado de fora** (`\{1,2\}`) se lê como "1,2" decimal, como nos trabalhos que já existem. Mudar isso mudaria as fórmulas guardadas;
  - **um .docx trazido de volta** perde as listas da Abertura, a de figuras como as outras: quem importa ignora os índices do Word (`src/trazer/texto/docx.ts`).
- **O que a R27o-3 deixou** (`documentos/estado/R27o-3.md`):
  - **as notas que recomeçam a cada capítulo** recomeçam também a cada título de nível 1 dentro de um apêndice. É de antes;
  - **o espaço antes e depois dos títulos é um só para todos os níveis;** o LaTeX tem um para cada;
  - **no Word, com a Latin Modern, as linhas são mais altas** que no PDF (a medida vem da própria letra): a capa cheia pode passar para a segunda página. É da R22;
  - **no Word, "Atualizar o índice inteiro"** troca o título curto pelo inteiro na lista de ilustrações: o Word refaz a lista pelas legendas;
  - **no Markdown,** a seção de um apêndice escrita no nível 1 sai com o mesmo "#" do título do apêndice.
- **O que a R27o-4 deixou** (`documentos/estado/R27o-4.md`):
  - **as escolhas recusadas guardadas para outro modelo da pessoa:** num trabalho até a versão 69 que já passou por um modelo dela e hoje está em outro, as escolhas que aquele modelo recusava não ficam à parte, porque o modelo não está no arquivo. Se ela voltar a ele, passam a valer. O PDF de agora não muda (`ajustesDaVersao69`, `src/modelos/ajustes.ts`);
  - **"Referências" em minúsculas** se liga em Títulos, "Maiúsculas sozinho" do nível 1. Quem procura em Referências vê o campo "Título" já com "Referências" e não entende por que sai em maiúsculas;
  - **"Destaque do nome" da banca** só aparece em Opções avançadas, no alcance "Iguais";
  - **a miniatura do trabalho na tela inicial** corta as margens da folha, e com elas um pedaço das logos perto da beira;
  - **na tela da escrita, a legenda fica sempre embaixo da figura,** mesmo com "em cima" no modelo. É de antes.
- **O que a R27o-5 deixou** (`documentos/estado/R27o-5.md`):
  - **três estilos do catálogo param o processador** quando a lista tem um verbete sem autor: `organon`, `etudes-chinoises` e `sophiahemmet-hogskola`. É de antes, e acontece sem opção nenhuma mudada;
  - **estilos com defeito próprio:** o `german-journal-of-agricultural-economics` já escreve "ed.,." e continua com um ponto a mais; num estilo francês (`centre-de-recherche-sur-les-civilisations-de-l-asie-orientale-auteur-date`), a data provável fica com uma vírgula sobrando;
  - **o modelo de cima com a forma mudada:** um modelo novo com outro estilo, feito a partir dele, leva junto essas onze opções; os prenomes e o sobrenome, não;
  - **no Editor de modelo, clicar numa regra das referências** não leva à lista de exemplo, que fica no fim da página. É de antes.
- **O que a R27o-6 deixou** (`documentos/estado/R27o-6.md`):
  - **a Abertura pelo teclado com um leitor de tela de verdade** (o NVDA, no Windows): os nomes dos campos são os de antes, mas a ordem nova não foi ouvida;
  - **numa fórmula selecionada com uma vírgula colada,** no fim da linha, a vírgula ainda pode descer enquanto ela está selecionada.
- **O que a R27o-7 deixou** (`documentos/estado/R27o-7.md`):
  - **exportar cada figura num arquivo,** com o nome "Figura 1", para a revista que pede as imagens à parte. Com "só as legendas no fim", a pessoa ainda precisa mandar as imagens por conta dela;
  - **uma nota de rodapé na legenda de uma tabela de várias páginas** se repete a cada página, com outro número. É de antes, com a nota no título; vale agora também para a nota na linha do título;
  - **na tabela curta, a nota de rodapé com "só esta nota" ou com uma expressão latina** ("Ibid.") não se junta às outras e, no PDF, pode ir para a página seguinte;
  - **uma tabela sem nenhuma linha** no arquivo derruba o PDF. É de antes;
  - **o índice remissivo com um termo dentro de uma tabela que foi para o fim:** a ordem das páginas não foi conferida;
  - **trazer um texto simples ou um Markdown** com "Tabela II – …": o número em romanos fica no título, porque ali não dá para saber se é número.
- **O que a R27o-8 deixou** (`documentos/estado/R27o-8.md`):
  - **com a lista ao fim de cada capítulo** (é de antes): num estilo que troca o autor repetido por um traço, ou em autor e data, as letras do ano de cada lista são só dela, e podem não ser as das citações; e, no Markdown do jeito do Pandoc, ele põe no fim outra lista com todas as obras. Com uma lista em cada bloco, os dois já saem certos;
  - **uma referência escrita à mão e movida de lugar,** quando a obra passa para outra lista, leva o texto, e não o lugar.
- **O que a R27p deixou** (`documentos/estado/R27p.md`), os dois de antes dela:
  - **várias listas seguidas na mesma página da Abertura,** sem quebra entre elas: no Word recém-exportado, as páginas do sumário e das listas saem 1 a mais, porque a conta prevê uma folha que não existe. Atualizar corrige. Com cada lista na página dela, como o programa as põe, a conta bate;
  - **na APA, com o título na linha de baixo,** atualizar a lista no Word troca "Figura 1 – O caminho" por "Figura 1 O caminho": o Word copia a legenda, que não tem o traço.
- **O que a R27s deixou** (`documentos/estado/R27s.md`), de antes dela: o chapéu e o til comuns (`\hat{ABC}`, `\tilde{ABC}`) sobre várias letras saem, na tela, um pouco à direita do meio. É a conta da MathLive; no PDF saem certos.
- **O que a R27q deixou** (`documentos/estado/R27q.md`), de antes dela, achado na revisão:
  - **uma imagem em pé na largura toda da folha comum** (numa coluna só) pode ficar mais alta que a página: no Word, a legenda fica sozinha na página anterior. A medida que limita a altura só existe na folha deitada e no fim de um trabalho em duas colunas. Ver também a figura com partes na folha deitada, que tem outra conta.
- **O que a R27r deixou** (`documentos/estado/R27r.md`), os dois de antes dela e raros:
  - **mais de umas 500 siglas num parágrafo só,** com a hifenização ligada, impedem o PDF de sair (`MAIUSCULAS_INTEIRAS`, em `src/conversor/typst.ts`): o Typst tem um limite de trocas por parágrafo;
  - **o cabeçalho de uma tabela mais alto que a página, com uma nota de rodapé na tabela,** impede o PDF de sair, mesmo quando nenhuma palavra se parte.

## A conferir no Windows pelo Francisco
O que só dá para testar no instalador. **Se você já conferiu algum, diga, e ele vai para as resolvidas.**
- **O que a revisão final não pôde ver daqui** (R7a, R7b e R7c; a lista está no fim de `documentos/revisao-final/R7c-lista-final.md`): as letras do Windows (a IBM Plex Sans na moldura, a Times New Roman no texto e na Prévia, a Georgia e a Calibri no PDF); o Ctrl+F e o Ctrl+H abrem o Localizar do Apud, e não a busca do navegador embutido; o aviso "O modelo mudou", com "Ver o que mudou", ao abrir um trabalho antigo; arrastar um bloco e uma peça da Abertura pela alça ⠿ com o mouse; os acentos com as teclas mortas (´ e ~) no texto, no "@" e na "/"; quanto tempo a Prévia leva num trabalho longo; o NVDA ou o Narrador nas telas; a data de entrega em Configurações › Dados (dd/mm/aaaa); a dica do mouse como o cartão do Apud, nunca a amarela do Windows; exportar com o arquivo aberto no Word ou no leitor de PDF (a frase "Feche-o lá e tente de novo"); trocar a pasta dos trabalhos nas Preferências, numa pasta de teste; o ✕ da janela e arrastar arquivos do Explorador para as telas.
- **As obras que sobraram, as conferências e o "Sobre"** (R6m-2; o passo a passo está em `documentos/estado/R6m-2.md`, "A conferir no Windows"): copiar antes a pasta Documentos\Apud; importar um arquivo do Zotero com uma obra que você já tem; arrastar um PDF; colar do Word algo que não vem; o crédito no pé das três abas e o "Sobre o Apud"; minimizar, maximizar e fechar a janela.
- **O menu do tamanho, da entrelinha e do alinhamento** (R6k-4; o passo a passo está em `documentos/estado/R6k-4.md`, "A conferir no Windows"): trocar o alcance e ver as barras na margem (de mel desde a R10a); 14 em "Iguais", a Prévia e um Ctrl+Z; ligar e desligar a citação; "Igualar"; Ctrl+A e 11; o PDF e o Word iguais.
- **A Abertura, a tabela e as figuras** (R6c; o passo a passo está em `documentos/estado/R6c.md`, "A conferir no Windows"): montar uma Abertura do zero com o "+", tirar e pôr de volta uma quebra de página, Delete num cartão e "Desfazer", e exportar o PDF de um trabalho de antes para ver que nada mudou; a barra da tabela a 1000 px.
- **As obras** (R6j; o passo a passo está em `documentos/estado/R6j.md`, "A conferir no Windows"): copiar antes a pasta Documentos\Apud; juntar duas obras repetidas usadas em dois trabalhos e abrir os dois; colar uma citação de um trabalho no outro; travar e destravar pelo ⋯ e pelo menu Arquivo; o aviso da correção; arrastar um .bib para a Biblioteca.
- **A tela Trabalhos** (R6f; o passo a passo está em `documentos/estado/R6f.md`, "A conferir no Windows"): apagar um trabalho de teste e desfazer; apagar e deixar o aviso sair (ele vai para a Lixeira só depois dos 8 s, e volta de lá pelo Windows); mudar a cor de uma pasta, renomeá-la e fechar e abrir o Apud (a cor fica); as prévias aparecem e ficam depois de reabrir.
0. **O gancho do PR** (documentos/estado/gancho-antes-do-pr.md), no Claude Code do computador: `/hooks` mostra o gancho em `PreToolUse`; um PR pedido sem o `npm run conferir` é barrado com a frase "rode npm run conferir antes de abrir o PR"; e o `conferir` inteiro grava a marca no Windows.
1. **Um trabalho de antes abre e sai igual.** Abrir um trabalho seu em ABNT e um em APA, de antes da 5f: abrem (em APA, "o modelo mudou" pode perguntar a "data da obra original"; aceitar ou recusar não muda o PDF), a Prévia e o PDF saem iguais, e, depois de salvar, abrem de novo. Isso confere de uma vez a conversão de todas as versões (5f-3a, 5f-1b, 5f-1a, 5d, 5c, 5a-3, 4a).
2. **A biblioteca** (5f-1a, 5f-1b e 5e-5):
   - cadastrar uma obra na gaveta e no Painel; depois de fechar e abrir o Apud, a biblioteca abre;
   - Painel › Biblioteca: as obras dos seus trabalhos aparecem, a busca acha por autor e "usada em" mostra os trabalhos;
   - editar uma obra e abrir um trabalho que a usa: a correção chega sem pergunta (desde a R3g-2, a faixa "as obras mudaram" não existe mais);
   - cadastrar uma obra nova (à mão e pelo DOI), vê-la na aba Biblioteca da gaveta de um trabalho e usá-la;
   - apagar: uma obra em uso tem o botão desligado e diz em que trabalho; uma nova, que nenhum trabalho usa, apaga depois da confirmação;
   - "Fonte da obra…" numa figura e numa tabela: escolher a obra, a página e "Adaptado de"; a fonte aparece no editor e na Prévia; Ctrl+Z tira a citação.
3. **O bloco "Referência da obra"** (5f-3b): inserir pelo Inserir e pelo "/", trocar a obra, "também na lista", escrever à mão, e apagar uma obra que está num bloco (a gaveta avisa).
4. **O colar dentro de tabela** (PR #105): colar numa célula um texto com Tab (por exemplo, um item numerado do Word) entra inteiro na célula do cursor; colar um trecho de planilha ou de tabela do Word continua preenchendo várias células.
5. **Apagar um modelo de base** (PR #104):
   - apagar "Revista Psicologia Política": a janela diz que "[APA] Revista Psicologia Política" passa a valer sozinho; o cartão dele diz "vem de APA 7", e o PDF sai igual;
   - abrir no Editor de modelo um modelo seu feito a partir do Em branco: os valores aparecem e mudam;
   - "Novo modelo…" › "Criar e editar" abre o editor; "Só criar" fica na tela Modelos (a janela voltou na R11a).
6. **Citações e referências à mão** (5d):
   - a lista aparece como texto no bloco "Lista de referências", igual à do PDF; clicar numa referência, escrever à mão, exportar o PDF e "Voltar ao automático";
   - "Listas: ao fim de cada capítulo" e "Inserir as listas que faltam" (uma lista por capítulo no PDF, sem página nova e fora do sumário);
   - na gaveta, "adicionar nas referências" e "marcar como consultada" e as duas no PDF;
   - "+ texto antes e depois", "Escrever à mão…" e "Voltar ao automático" na citação; `@nome 15, grifos no original`; no apud, "Ou escolha uma obra cadastrada";
   - a ordem: uma referência à mão com outro sobrenome vai para o lugar pelo texto, se move com os botões e com Alt+↑ e Alt+↓, e "Voltar ao lugar automático"; no painel, "Ordem: pelo ano" e "alfabética".
7. **As formas do autor e o formulário** (5c):
   - as quatro formas na janelinha da citação, a mesma forma depois de editar na janela de citar, e `-@` com um nome;
   - o formulário com o "+" (nome conhecido, sigla, jurisdição, nome abreviado da revista, repositório da tese, lei dentro de outra obra) e a lista na Prévia;
   - Escolhas do autor na ABNT: "Sobrenome entre parênteses" nas duas formas;
   - Painel › Lista de referências: fonte, tamanho e alinhamento no PDF;
   - um modelo seu (`.apudmodelo`) continua na página Modelos e funciona.
8. **As telas dos modelos** (4b):
   - Editor de modelo: "Instituição e logo" › "Escolher a imagem…" (com uma foto grande), "Pôr a logo no Topo da capa", arrastar uma peça da capa, salvar o modelo e criar um trabalho com ele; trocar a logo do modelo e ver que o trabalho fica com a antiga até aceitar "o modelo mudou";
   - criar, duplicar, renomear e apagar um modelo; "Salvar como modelo"; renomear e reabrir o trabalho;
   - criar uma pasta e vê-la em Documentos\Apud; "Mover para…"; **arrastar um trabalho até a pasta com o mouse real**; abrir, salvar e voltar para a mesma pasta; "Apagar a pasta…" (antes "Desfazer a pasta…", R2d-2);
   - "Mandar…" e "Importar…" (as janelas do Windows); **arrastar um `.apudmodelo` do Explorador para a página Modelos** e soltar um arquivo fora dela (o Apud não pode sumir); o selo "Modelo novo", a faixa e a janela "o modelo mudou";
   - D · Ano e página › "Ano: não mostrar"; G › "Trocar o estilo…" com uma revista do catálogo;
   - "Novo modelo…" a partir da APA com "Criar e editar" (R11a): mudar o recuo da citação longa, "Salvar modelo" e "o modelo mudou" num trabalho;
   - o ⚙ de uma citação longa: "Personalizar…" no recuo (3,5) e no espaço ("6 pt" e "1,5 linha"); um Espaço (Ctrl+Shift+Enter) com ½ e "Outro…"; o PDF com os valores;
   - o tamanho do instalador (cerca de 3 MB a mais pelo catálogo); "Novo modelo…" › "O da revista" (a busca responde e escolher funciona); "Importar um arquivo .csl…"; um trabalho com o estilo da revista e o PDF.
9. **O crédito do citeproc-js e a lista** (5a): o crédito ao abrir o Apud, a janela "Sobre o Apud", a lista na Prévia em ABNT e em APA (na APA, a segunda linha de cada referência recuada 1,27 cm) e o PDF exportado.
10. **A pasta dos modelos** (4a-2): depois de abrir o Apud, a pasta Documentos\Apud\Arquivos do Apud\Modelos existe (desde a R3g-3; antes, Documentos\Apud\Modelos).
11. **A marca no WebView2** (0d; o desenho novo, da R16c, está no item 81): o ponto do "Salvo"; com "Reduzir o movimento" ligado nas Preferências (ou no Windows, se a pessoa nunca mexeu no interruptor), tudo parado e pronto (R6h-2).
12. **O teclado** (3m-1 e 3m-3): o Ctrl+Shift+Enter do Espaço (o Ctrl+Shift pode trocar o idioma), o Shift+Enter dentro da citação longa e do item de lista, o Alt+Enter e o Enter que sai da lista.
13. **As tabelas** (3l-2): arrastar a divisa entre as colunas com o mouse de verdade (o cursor de redimensionar e o balão com os números).
14. **A página e as afiliações** (3k-1a e 3k-2):
    - os números sobrescritos ("¹˒²") e as marcas \*, † e ‡ na prévia "Como sai" e na nota de rodapé, com as fontes do Windows;
    - num trabalho ABNT, "Várias afiliações…" com dois autores de afiliações diferentes, e a nota no PDF;
    - Modelo › Página e numeração…: frente e verso e papel Carta, na Prévia;
    - o "Figura 1.1" na referência cruzada do editor, com "Ilustrações › numeração: por capítulo".
15. **A Abertura** (3j-2): digitar muito rápido logo depois do Enter numa célula de texto da errata ou das listas; o seletor de data no idioma do Windows; arrastar as peças da folha de aprovação com o mouse real.
16. **A leitura do PDF no programa instalado** (5f-5a; o Francisco já conferiu em 06/12/2026 e achou o defeito do Cancelar, corrigido na 5f-5b): resta conferir os casos que ele não citou, um PDF escaneado, um com senha e a janela "Abrir" com vários .pdf.
17. **A busca por endereço e pelo Rust** (5f-5b; o passo a passo está em `documentos/estado/5f-5b.md`): ISBN brasileiro e estrangeiro (BrasilAPI e Open Library), um DOI (Crossref), o endereço de um artigo da SciELO, de um de revista OJS e de uma notícia, no campo da gaveta e no "@"; uma página sem dados; o mesmo endereço duas vezes; o Cancelar; e que o instalador instala e abre sem reclamação do antivírus. **Se a BrasilAPI ou a Open Library ainda recusarem, a correção vira a parte seguinte.**
18. **A troca ABNT ↔ APA com um trabalho seu** (5g-1; o passo a passo está em `documentos/estado/5g-1.md`): trocar para a APA e de volta, o PDF de antes e o de depois iguais, e o "[ênfase adicionada]" na citação narrativa com o destaque seu.
19. **Achar a lei pelo número** (5g-3; o passo a passo está em `documentos/estado/5g-3.md`), num trabalho com duas leis do mesmo ano: "@lei" e o número sem ponto, com Enter; a frase com o nome de uma das leis e "(Brasil, ano)" no fim, só a chamada sublinhada, o Tab e a letra do ano certa no PDF; a mesma frase com uma lei não cadastrada, sem sublinhado.
20. **O numérico** (14a-1 e 14a-2; o passo a passo está em `documentos/estado/14a-1.md` e `documentos/estado/14a-2.md`): um trabalho seu em ABNT no numérico, pelas Escolhas do autor, nas três formas, arrastar um parágrafo e o aviso das notas; o TCC de referência em Vancouver (`testes/artigos/tcc-saude-vancouver/`), com o PDF e o arrastar; e o editor sem travar ao escrever num trabalho grande em Vancouver.
21. **A citação dentro da nota de rodapé** (14c; o passo a passo está em `documentos/estado/14c.md`): o "@", o "(Sobrenome, ano)" com o Tab e o "#" numa nota; "Numérico (ABNT)" e a volta; uma obra citada só na nota aparece na lista.
22. **O sistema de notas** (14d-1; o passo a passo está em `documentos/estado/14d-1.md`): "Notas (ABNT)" em "Como citar"; a primeira nota com a referência completa e a segunda na forma curta; uma nota sua no meio, numa numeração só; a lista no fim; e a volta a "Autor e data (ABNT)" com o PDF igual.
23. **As expressões latinas, a numeração e o lugar das notas** (14d-2; o passo a passo está em `documentos/estado/14d-2.md`): o Ibid. na mesma página e a forma curta depois da quebra, o op. cit. e o loc. cit., o cartão com as duas formas; a numeração por capítulo no editor e no PDF; as notas no fim de cada capítulo e no fim do trabalho, com o sumário.
24. **Um estilo de notas de uma revista** (14d-3; o passo a passo está em `documentos/estado/14d-3.md`): o Chicago de notas pelo "Novo modelo…", as notas numeradas numa numeração só com as suas, a primeira completa e a segunda curta, o cartão, o PDF e a volta à ABNT.
25. **O Typst 0.15** (3n-0; o passo a passo está em `documentos/estado/3n-0.md`): dois trabalhos seus (o artigo em APA e um em ABNT) com a Prévia acompanhando a escrita; o PDF de um deles comparado com um exportado antes da atualização, igual ou só com as duas diferenças explicadas (o sumário e as listas com as linhas mais juntas; a quebra de linha depois de uma aspa antes da chamada).
26. **A página da 3n-1a** (o passo a passo está em `documentos/estado/3n-1a.md`): a numeração das linhas pelo Painel, nas duas contagens e nos dois lados; o título da seção no cabeçalho; o papel timbrado pelo Editor de modelo (Instituição e logo › Imagem de fundo) nos três lugares e "dentro das margens"; o artigo em duas colunas de `testes/exemplos/`; e a ficha catalográfica em frente e verso, com número ímpar nas páginas da frente.
27. **A Abertura da 3n-1b** (o passo a passo está em `documentos/estado/3n-1b.md`): o trabalho de exemplo de `testes/exemplos/abertura-por-dentro.apud` (a capa em PDF, a página em branco entre a capa e a folha de rosto, a epígrafe e a página em branco no texto); o PDF pronto na folha de rosto, posto e tirado; a posição da dedicatória; a folha "APÊNDICES" e a "ANEXOS" sem número; a folha de aprovação como a da Univali; e o artigo em ABNT com o texto logo depois do resumo.
28. **As telas da 3n-4b** (o passo a passo está em `documentos/estado/3n-4b.md`): o Fundo da página no Editor de modelo (a imagem escolhida liga "todas as páginas" sozinha); "Ocupar as duas colunas" na figura do artigo em duas colunas; a epígrafe escrita no texto (Enter da frase à autoria) e a página em branco com "mostrar o número"; duas páginas em branco na Abertura, movidas pela alça, pelas setas e pelo ⚙; a "Folha que separa" no ⚙ do apêndice e do anexo; as linhas da Univali no ⚙ das peças; e a seção "Artigo" nas Configurações › Dados.
29. **As ilustrações da 3n-2a** (o passo a passo está em `documentos/estado/3n-2a.md`): o trabalho de exemplo de `testes/exemplos/ilustracoes-por-dentro.apud` (as três listas, o mapa com a identificação embaixo e a fonte da tabela à direita); o "Chamar de" com as doze espécies da ABNT; uma "Lista de gráficos" posta pelo "+ Adicionar à abertura"; o "só esta figura" e o alinhamento de todas pelo Painel; e um trabalho antigo em ABNT, com o aviso "o modelo mudou" e o PDF igual.
30. **O sumário, o índice, o apêndice e os separadores da 3n-2b** (o passo a passo está em `documentos/estado/3n-2b.md`): o trabalho de exemplo de `testes/exemplos/indice-por-dentro.apud` (o índice geral na Prévia, os links das páginas, a Estrutura e as páginas que mudam sozinhas); o apêndice de um trabalho seu em ABNT com o travessão longo depois de aceitar "o modelo mudou"; as maiúsculas só no rótulo e o sumário recuado num modelo seu, pelo Editor de modelo; um trabalho seu em APA, igual.
31. **O texto da 3n-2c** (o passo a passo está em `documentos/estado/3n-2c.md`): o trabalho de exemplo de `testes/exemplos/texto-por-dentro.apud` (os títulos de nível 1 e 2 maiores, um título só de 16 pt, o espaço entre os parágrafos, as 2 linhas antes de um parágrafo só e a sub-lista sob o texto da alínea, na Prévia); as linhas novas no Painel do trabalho (o espaço do parágrafo com "só este", o tamanho do título, "sob o texto da alínea"); e um trabalho seu em ABNT e um em APA, com o aviso "o modelo mudou" e o PDF igual.
32. **As telas da 3n-4c-1** (o passo a passo está em `documentos/estado/3n-4c-1.md`): o ⚙ do parágrafo com "Espaço antes e depois"; o ⚙ do título com o tamanho; o ⚙ da lista com "Recuo da sub-lista" ("Sob o texto"); o ⚙ da figura e da tabela com o grupo "Legenda"; o ⚙ do apêndice e do anexo com as maiúsculas; o ⚙ do Sumário na Abertura; os botões do "Destaque, nível 1 a 5" do sumário no Painel; e a ordem das listas por espécie na Abertura.
33. **O índice remissivo da 3n-4c-2** (o passo a passo está em `documentos/estado/3n-4c-2.md`): marcar uma palavra com o Alt+I e pelo menu Inserir, a janelinha (forma "Freud, Sigmund", subcabeçalho, assunto ou nome), a marca pontilhada no texto, tirar a marca; o bloco pelo Inserir e pela "/"; a lista e as remissivas na barra do bloco; o ⚙ do índice com "Começar em página nova"; e o índice na Prévia e no PDF (`testes/exemplos/indice-por-dentro.apud`).
34. **A janela Exportar e o PDF/A** (6e; o passo a passo está em `documentos/estado/6e.md`): exportar um trabalho seu como PDF e como PDF/A pela janela nova, abrir os dois no leitor de PDF e ver que são iguais na aparência; o "Salvar como" do Windows abre com o nome certo ("… (PDF-A).pdf" no PDF/A).
35. **O Markdown da 6d** (o passo a passo está em `documentos/estado/6d.md`): exportar um trabalho seu em Markdown, com o .zip e com a pasta ao lado, nos dois jeitos de citar ("Texto pronto" e "Para o Pandoc"); o "Salvar como" do Windows abre com o nome certo ("Título.md" e "Título.zip"); o .zip abre com uma pasta com o .md, o .bib (no Pandoc) e as imagens; a pasta ao lado deixa o .md, o .bib e a pasta "Título-imagens" lado a lado; o .md abre limpo no Bloco de Notas e, se você usa, no Obsidian (os títulos, a tabela, as notas de rodapé e as imagens).36. **A Abertura no Word** (6b-1b; o passo a passo está em `documentos/estado/6b-1b.md`): um trabalho seu em ABNT, em frente e verso, com a logo e a ficha catalográfica, e o seu artigo em APA, exportados em Word e abertos no Word: a capa e a folha de rosto comparadas com o PDF (o Pé no fim da página, sem passar para a seguinte), a logo, as afiliações e a nota com \* e †, a ficha, a dedicatória e a epígrafe no pé da página, a banca com uma linha por membro, os resumos e a contagem das páginas em Arquivo › Imprimir.
36. **O Word dos trabalhos do marco** (6c; o passo a passo está em `documentos/estado/6c.md`): os três trabalhos de `testes/artigos` exportados em Word e abertos no Word, com o número de páginas, o sumário, a página 1 sem número na Univali, a primeira linha da página 3 da Univali (diz se o Word põe uma linha a menos por página, como o paginador), a nota, a tabela, a figura e o "Atualizar campo" do sumário e da lista de tabelas.
37. **Os esqueletos de texto** (16d; o passo a passo está em `documentos/estado/16d.md`): criar um trabalho com o esqueleto de estudo de caso e ver as orientações em cinza; inserir o fichamento no meio de outro trabalho; salvar um esqueleto seu (ele vira um arquivo `.apudesqueleto` em `Documentos\Apud\Modelos`), fechar e abrir o Apud e ver que ele continua lá; apagar. **Esta parte não pôde compilar o programa Tauri** (`src-tauri/src/lib.rs`, com os três comandos novos): se o instalador não gerar, é aí.
38. **O .docx da 16b** (o passo a passo está em `documentos/estado/16b.md`): abrir um trabalho seu do Word pelo "A partir de um arquivo…", de preferência com citações do Zotero ou do Mendeley, e conferir os títulos, as notas, as tabelas, as citações ligadas e a lista de referências montada pelo Apud; um .docx com controle de alterações e comentários; e, no programa instalado, colar do Word um trecho com imagem (ela entra como figura).
39. **O reconhecimento da 16f** (o passo a passo está em `documentos/estado/16f.md` e `documentos/estado/16f-2.md`): abrir um trabalho antigo seu, sem estilos, pelo "A partir de um arquivo…" e conferir as sugestões; colar de um trabalho seu no Word um trecho com um título só em negrito e uma citação "(Autor, ano)" de uma obra da biblioteca, abrir "Ver o que não veio" e confirmar as duas sugestões; colar um trecho do Word dentro de uma nota e num texto da Abertura (a dedicatória, o resumo).
40. **A contagem, o modo foco e o menu Exibir da 17c** (o passo a passo está em `documentos/estado/17c.md`): comparar a contagem de um trabalho seu com a do Word (sem a Abertura e sem as referências); selecionar um parágrafo e ver "N de M palavras"; entrar e sair do modo foco (Alt+M, Esc); abrir a Prévia pelo menu Exibir; conferir que Alt+E mexe só na Estrutura e Alt+X abre o Exportar.
41. **A moldura parada da R0a** (o passo a passo está em `documentos/estado/R0a.md`): com o touchpad e com a roda do mouse, rolar sobre o cabeçalho do Painel, sobre o cabeçalho e os menus do editor e dentro do painel de Referências, e ver que nada da moldura se mexe (o cabeçalho não sobe, nenhuma barra de rolagem aparece na borda da janela e o conteúdo não desliza para o lado); rolar a lista do Painel e o texto até o fim, e continuar a roda além do fim; abrir o menu Inserir e descer com as setas; apertar Tab no painel de Referências até o campo de busca. Repetir com o zoom do Windows em 125% e em 150%.
42. **O copiar e colar da R0c-1** (o passo a passo está em `documentos/estado/R0c-1.md`; é também a suspeita A-S1 da revisão do motor):
    - copiar um parágrafo com uma citação e uma nota de rodapé e colar com Ctrl+V e com Editar › Colar no mesmo trabalho: a citação e a nota voltam como eram (a citação sublinhada, a janelinha abre);
    - colar o mesmo parágrafo em outro trabalho, que não tem a obra: entra o texto que a citação mostrava ("(Silva, 2019, p. 5)"), e não "[citação]" nem "(referência apagada)";
    - colar o mesmo parágrafo no Word: sai o texto da citação na norma, sem "[citação]";
    - copiar do Word um texto com uma quebra manual de linha (Shift+Enter no Word) e colar com Ctrl+Shift+V: a quebra separa as linhas como um Enter (numa célula de tabela, vira um espaço), sem caractere estranho.
43. **Gravar sem perder, da R0c-4** (o passo a passo está em `documentos/estado/R0c-4.md`):
    - abrir o Apud de novo com ele já aberto (também minimizado): não abre outra janela, e a que está aberta vem para a frente;
    - abrir um trabalho feito antes desta versão, escrever uma letra e esperar o "Salvo": em Documentos › Apud › Arquivos do Apud › Cópias de segurança (até a R3g-3, Documentos › Apud › `.cópias de segurança`) está o arquivo de antes, com "(versão N)" no nome; no Painel, nem a pasta nem a cópia aparecem; arrastada de volta para Documentos › Apud, a cópia aparece no Painel e abre;
    - com o OneDrive sincronizando a pasta Documentos, trazer uma obra pela aba Biblioteca e fechar o Apud logo em seguida: se a biblioteca não puder ser gravada, a janela não fecha e avisa; fechar de novo sai. **Esta parte compilou o programa aqui (`cargo check`)**, mas o instalador só se gera no Windows: se ele não gerar, é no plugin novo (`tauri-plugin-single-instance`, em `src-tauri/Cargo.toml`).
44. **O Word da R0c-6** (o passo a passo está em `documentos/estado/R0c-6.md`):
    - num trabalho em APA, uma tabela de 14 colunas (o rótulo, os 12 meses e o total) exportada em Word: o Word abre sem pedir para reparar, com as 14 colunas na largura do texto;
    - copiar do Word um texto com uma quebra manual de linha (Shift+Enter), colar no Apud e exportar em Word: o Word abre sem pedir para reparar (se houver um trabalho antigo com texto colado assim antes da R0c-1, exportar esse também);
    - aspas retas no título do trabalho (`O "acolhimento" no SUS`), exportado em PDF e em Word: as aspas da capa saem curvas (“ ”) nos dois.
45. **As obras que entram de fora, da R0c-8** (o passo a passo está em `documentos/estado/R0c-8.md`; é também a suspeita A-S4 da revisão do motor):
    - numa rede que só sai por um proxy configurado no Windows (a da faculdade, por exemplo), "Adicionar pelo endereço" com o endereço de uma página: se der "sem internet" só nessa rede, o leitor de páginas não segue o proxy do Windows (o ureq 3 só lê as variáveis `HTTPS_PROXY` e `ALL_PROXY`), e ler o proxy do Windows entra no plano como trabalho novo.
46. **O Markdown da R0c-10** (o passo a passo está em `documentos/estado/R0c-10.md`):
    - exportar em Markdown ("Texto pronto") um trabalho com um endereço com `_` no texto, um `&copy;`, um parágrafo que começa com 4 espaços, um título que termina em " #" e um item de lista com Shift+Enter seguido de "- texto", e abrir o `.md` no Obsidian (ou no GitHub): o endereço é um link inteiro, o `&copy;` aparece escrito, o parágrafo não vira bloco de código, o título mostra o `#` e o "- texto" fica dentro do item;
    - exportar com "Para o Pandoc": no `.md`, o bloco `::: {#refs}` está vazio; com o Pandoc (`--citeproc`), a lista de referências sai uma vez só;
    - a janela Exportar, num trabalho com a lista cheia e nenhuma citação no texto, em "Para o Pandoc": aparece o grupo "Arquivos" (o `.zip` ou a pasta), porque o `.bib` vai junto.
47. **Os textos que entram, da R0c-9** (o passo a passo está em `documentos/estado/R0c-9.md`):
    - no Word, escrever uma frase com um símbolo pelo menu Inserir › Símbolo (um "α" e um "°" da fonte Symbol), salvar o .docx e abrir no Apud: o "α" e o "°" estão no texto; uma seta da Wingdings aparece na conferência, em "não veio";
    - na gaveta de obras, no Windows: "Trazer" abre a janela com o filtro "Obras (CSL-JSON, BibTeX, RIS) e PDFs" e mostra .json, .csl, .bib, .ris e .pdf; "Levar" nos três formatos abre o "Salvar como" com o nome do formato no filtro e a extensão certa no arquivo (a lista dos formatos passou a vir da interface, e só o Windows mostra a janela).
48. **O sumário, o índice e a citação longa, da R0c-11** (o passo a passo está em `documentos/estado/R0c-11.md`):
    - num trabalho seu em ABNT com títulos até o nível 3 ou mais, o sumário com "níveis: 2 níveis", exportado em PDF: os títulos começam logo depois do número mais longo que aparece;
    - num trabalho com o índice remissivo, um termo com aspas na forma (`Lei "Áurea"`) e outro no título de um apêndice, exportado em Word e aberto no Word: o índice mostra as aspas curvas e o termo do apêndice com a página dele; depois de "Atualizar campo" no índice, continua assim;
    - uma citação longa que termina com "… etc." seguida da chamada, em ABNT: no PDF, "… etc. (Sobrenome, ano).".
49. **A janela que não para e o Painel, da R0c-12** (o passo a passo está em `documentos/estado/R0c-12.md`):
    - apagar um trabalho pelo ⋯ do Painel e achá-lo na Lixeira do Windows; "Restaurar" o devolve para Documentos › Apud (ou para a pasta dele), e ele aparece no Painel;
    - num trabalho grande, com 30 ou 40 fotos, escrever sem parar e mexer nos menus e na rolagem enquanto ele grava: a janela responde o tempo todo;
    - com 20 ou 30 trabalhos, abrir o Painel, mover um trabalho e renomear uma pasta: cada mudança aparece na hora.
50. **O colar, da R0d-2** (o passo a passo está em `documentos/estado/R0d-2.md`; vale também pelo primeiro ponto do item 42):
    - copiar no Apud um parágrafo com uma citação e uma nota e escolher Editar › Colar no mesmo trabalho, duas vezes: o parágrafo entra inteiro, com a citação e a nota; se algum dia não colar, aparece a faixa "O Apud não conseguiu colar pelo menu… Use Ctrl+V", nunca nada sem aviso;
    - no Word, "Texto com uma nota¹. Linha um" (com nota de rodapé), copiar e colar no Apud com Ctrl+Shift+V e com Editar › Colar só o texto: "Texto com uma nota. Linha um", sem o espaço; com a nota entre duas palavras, um espaço só;
    - se der, gravar o texto simples do Word pelo `testes/colar/capturar.html` (o `colado.txt`): ele diz qual caractere o Word põe no lugar da nota.
51. **O Word do marco, da R0d-1** (o passo a passo está em `documentos/estado/R0d-1.md`):
    - exportar o .docx da revista APA (`testes/artigos/revista-apa/aqui-na-rua-nao-apa.apud`): "Página 1 de 40"; a página 20 começa por "urbano de forma democrática…", a 28 por "Essa leitura se expressa na fala de Juliana Pavan…", a 33 por "que legitimam sua exclusão…", e as Referências na 34. O PDF também com 40 páginas e as mesmas primeiras linhas;
    - exportar o .docx da Univali e do `testes/exemplos/artigo-em-duas-colunas.apud`: os dois "*" dos autores em sobrescrito, também depois de Ctrl+T e F9.
52. **Os arquivos que entram, da R0d-3** (o passo a passo está em `documentos/estado/R0d-3.md`):
    - salvar no Word um texto de 5 parágrafos, um por linha, com uma nota de rodapé, como "Texto sem Formatação" (.txt), e criar um trabalho com Novo trabalho › A partir de um arquivo…: a conferência diz 5 parágrafos (mais a nota) e o trabalho tem os mesmos; se o Word gravar a nota de outro jeito, mandar o .txt;
    - exportar em Markdown um trabalho com uma tabela sem título e abrir o .md pelo mesmo caminho: a conferência lista "Rótulo da tabela (o Apud numera sozinho; sai do texto)", desmarcada como todas, e marcando a caixa não sobra um parágrafo "Tabela 1" (se ele preferir que a volta seja exata sem o clique, a outra saída está em `documentos/estado/R0d-3.md`).
53. **As telas pequenas, da R0d-4** (o passo a passo está em `documentos/estado/R0d-4.md`):
    - exportar o PDF de um trabalho para Downloads; exportar o Word do mesmo trabalho: a janela já abre em Downloads; fechar e abrir o Apud: volta para Documentos › Apud. A janela de Trazer e a de Levar das obras continuam abrindo em Documentos › Apud;
    - com o Apud aberto no Painel, copiar um .apud pelo Explorador para Documentos › Apud (e para uma pasta de dentro): ao voltar para o Apud, o trabalho aparece sozinho; entrar na pasta também mostra o que chegou;
    - na gaveta de Referências, o ⋯ da última obra da lista abre para cima, inteiro.
55. **As janelas e as pastas da R2d-2** (o passo a passo está em `documentos/estado/R2d-2.md`):
    - cada janela do Windows abre no meio do Apud, e não no canto, com o Apud por trás: "Salvar como" do PDF, do Word e do Markdown, "Trazer obras ou PDFs" e "Levar", "Mandar…" e "Importar…" dos modelos e "A partir de um arquivo…";
    - "A partir de um arquivo…": a janela se chama "A partir de um arquivo" e o filtro diz os formatos; um .docx com autor nas propriedades já traz o nome no passo 2; a citação do Zotero sem dados aparece numa linha só no resumo;
    - arrastar um parágrafo com o mouse real perto da borda de baixo: o texto rola uns três parágrafos por segundo, no máximo, e dá para parar onde se quer (na folha da Abertura também).
56. **O teclado e o leitor de tela, da R2d-1** (o passo a passo está em `documentos/estado/R2d-1.md`):
    - criar um trabalho pelo assistente, por "Página em branco" e por "A partir de um arquivo…", e abrir um trabalho pelo Painel: digitar logo depois escreve no começo do texto, sem clique;
    - no texto, Alt+F, Alt+O e Alt+R: o foco vai para dentro da peça aberta (a janelinha dos ajustes, o painel "Opções do bloco", a gaveta de Referências); o Esc fecha e o cursor volta ao mesmo ponto do texto; apertar o mesmo atalho de novo também fecha;
    - com o Narrador do Windows ligado: no "@" e na "/", as setas leem a obra ou o bloco marcado; na lista de referências no texto e na gaveta, o botão lê a própria referência; as duas abas da gaveta (Neste trabalho e Biblioteca) são lidas como abas com o painel delas;
    - "Levar…" (Biblioteca e Painel): o clique fora fecha o menu, o Esc fecha com o foco em qualquer item, e as setas andam pelos itens;
    - no assistente, ir do passo 1 ao 2 e ao 3 numa janela baixa: a tela volta ao alto, com os passos à vista.
57. **A subpasta "Arquivos do Apud", da R3g-3** (o passo a passo está em `documentos/estado/R3g-3.md`):
    - antes de instalar a versão nova, olhar Documentos › Apud (a biblioteca, a pasta Modelos e a `.cópias de segurança` estão ali); instalar e abrir o Apud: Documentos › Apud fica só com os trabalhos, as pastas suas, as exportações antigas (.pdf, .docx, .md) e a pasta "Arquivos do Apud"; dentro dela, a biblioteca, a pasta Modelos e a pasta "Cópias de segurança";
    - a pasta "Arquivos do Apud" não aparece no Painel, nem na contagem, nem em "Mover para"; criar uma pasta com esse nome é recusado;
    - a Biblioteca abre com as suas obras; Painel › Modelos mostra os seus modelos; os esqueletos que você salvou estão em Arquivos do Apud › Modelos (desde a R3g-4, o Apud não os lê mais; ver o item 60);
    - abrir um trabalho feito numa versão antiga, escrever uma letra e esperar o "Salvo": a cópia de segurança aparece em Arquivos do Apud › Cópias de segurança;
    - com o OneDrive sincronizando Documentos: fechar e abrir o Apud de novo não muda mais nada, e nada some do OneDrive.
58. **A Abertura em blocos, da R3g-1** (o passo a passo está em `documentos/estado/R3g-1.md`):
    - abrir os seus trabalhos (o artigo em APA da revista, o relatório de estágio e o estudo de caso em ABNT): cada um abre como antes; a Abertura recolhida e aberta mostra as mesmas peças, na mesma ordem;
    - exportar o PDF e o .docx de cada um e comparar com os de antes (o .docx aberto no Word): as mesmas páginas, a capa, a folha de rosto, os resumos (no artigo, os dois na mesma página) e o sumário;
    - escrever uma letra, esperar o "Salvo", fechar e abrir de novo: abre igual;
    - pôr e tirar uma peça na Abertura e mudar o "página nova" de um resumo no ⚙: a Prévia junta e separa a página como antes.
59. **A biblioteca manda, da R3g-2** (o passo a passo está em `documentos/estado/R3g-2.md`):
    - abrir os seus trabalhos: nenhum mostra a faixa "as obras mudaram"; o PDF e o .docx de cada um saem iguais aos de antes;
    - editar em Painel › Biblioteca uma obra que um trabalho usa e abrir o trabalho: a correção chega, sem pergunta;
    - uma obra a que você tinha respondido "Manter as deste trabalho" continua com a versão do trabalho, mesmo corrigida na biblioteca;
    - fechar e abrir o Apud de novo: nada muda.
60. **A lista única de tipos, da R3g-4** (o passo a passo está em `documentos/estado/R3g-4.md`):
    - abrir os seus trabalhos (o artigo em APA, o relatório de estágio e o estudo de caso em ABNT): abrem como antes, com o mesmo tipo em Configurações › Trabalho; o PDF e o .docx de cada um saem iguais aos de antes (se algum veio de um esqueleto, só as dicas em cinza das seções vazias somem);
    - criar um trabalho novo de cada tipo, em ABNT: as seções chegam como títulos, sem as dicas; o artigo, a resenha e o fichamento sem capa, sem folha de rosto e sem a página nova antes de cada título principal; os outros com capa, folha de rosto e a página nova (o relatório de estágio e o TCC, também com o sumário); "Sem tipo" com o texto vazio e nada na Abertura;
    - o menu Inserir não tem mais "Esqueleto…" nem "Salvar como esqueleto…"; os esqueletos que você salvou continuam em Documentos › Apud › Arquivos do Apud › Modelos.

61. **As cinco correções da R7u** (o passo a passo está em `documentos/estado/R7u.md`):
    - escrever "@", clicar numa obra com o mouse; escrever "/tab" e clicar em "Tabela": os dois entram, e o cursor fica no texto;
    - clicar numa citação com duas obras, perto do pé da tela: os botões "Escrever à mão…", "Remover citação", "Mais opções…" e "OK" aparecem todos, e a janelinha não passa da barra de estado;
    - Biblioteca › "Nova obra", escrever um título, apertar Esc e clicar em "Continuar": a janela volta com o título;
    - escrever "@" e o começo de um sobrenome: a obra certa vem marcada;
    - criar um artigo e escrever direto: a frase entra embaixo de "Introdução".
62. **A etapa 9 inteira (R9a, R9b, R9d e R9c)**, com o instalador da tag `teste-NNN` que o `main` criou depois do merge da R9c (o número está em "Sobre o Apud" e na aba Releases do GitHub; ele tem tudo). O passo a passo de cada parte está no registro dela (`documentos/estado/R9a.md`, `R9b.md`, `R9d.md` e `R9c.md`, seção "A conferir no Windows"); aqui fica o que vale a pena ver primeiro. Antes, faça uma cópia da pasta Documentos › Apud.
    1. **Instalar e abrir** (R9d): instalar por cima do Apud que já está lá e abrir um trabalho de sempre; em "Sobre o Apud", a versão e o número do instalador, com "Copiar".
    2. **Meia tela** (R9a): encaixar o Apud em metade da tela (Win+←): a lista de trabalhos, Modelos e a Biblioteca mostram o nome; na tela do trabalho, o título, o Exportar e os botões da janela não se cobrem; abrir a Prévia e trocar para "Texto": a barra "Texto | Prévia" não cobre "Abertura" (a parte da W3 que não se reproduziu daqui). Na tela inicial, o ícone de Preferências fica longe do ✕ da janela.
    3. **Dois cliques e "Mostrar na pasta"** (R9d): dois cliques num .apud de Documentos › Apud, com o Apud fechado e depois aberto em outro trabalho (abre nele, uma janela só); dois cliques num .apud de Downloads (abre uma cópia); "Mostrar na pasta" em `AQUI NA RUA, NÃO` e em `[Artigo] Aqui Na Rua, Não` (pasta ARTIGOS): a pasta certa, com o arquivo escolhido.
    4. **Citar** (R9a e R9b): colar um DOI no "@" e apertar Enter quando a obra aparecer; depois de uma citação, ";" e o começo do sobrenome de uma obra que só está na Biblioteca; o "@" no modo foco (Alt+M) fica junto do cursor; "@silva" traz primeiro as obras em que Silva é o primeiro autor.
    5. **Obras** (R9b): exportar as obras em BibTeX com um nome como "SILVA, Maria Lucia Lopes da" e importar de volta (o nome volta igual); o aviso de depois diz só o nome do arquivo, com "Mostrar na pasta" (R9c, W39).
    6. **Textos e menus** (R9c): salvar um modelo novo com uma mudança só ("com a mudança que você fez"); trocar a cor de uma pasta (cada cor com a amostra); Inserir › buscar "sum" (o Sumário vem primeiro); Editar › Recortar e Copiar; o ⚙ de uma epígrafe da Abertura com "Tirar da abertura" à vista.
    7. **Tabela e substituir** (R9c): numa janela abaixo de 1360 px, selecionar duas células: "Juntar células" aparece na barra da tabela; juntadas, "Separar células". Ctrl+H, "frase" por "oracao", "Substituir todos": "Frase" vira "Oracao" e "FRASE" vira "ORACAO"; com "Diferenciar maiúsculas" ligado, só a escrita igual muda. O cartão do Ctrl+H não cobre a ponta das linhas.
    8. **O aviso e o cursor** (R9c, W40): escrever na última linha da tela e colar algo do Word: o aviso "Colado…" aparece e a linha do cursor sobe para cima dele.
    9. **Tabela** (R9a, W11, que não se reproduziu daqui): numa tabela de 2 colunas, arrastar o mouse de uma célula à do lado: se selecionar a tabela inteira, dizer qual tabela e como foi o arrasto.
    10. **Word** (R9c, W29): exportar em Word e abrir Propriedades › Detalhes do arquivo: "Autores" diz os autores do trabalho.
    11. **O resto** (R9a): arrastar dois parágrafos pela alça (vão juntos); exportar com uma citação de obra apagada ("1 citação aponta para uma obra apagada · Ver"); abrir um trabalho antigo e voltar à lista (a "Última edição" não muda); apagar um trabalho de teste: "foi para a Lixeira do Windows" (R9d), e a miniatura sai de `Arquivos do Apud\Prévias`.
63. **A etapa 10 inteira (R10a e R10b), o kit "tinta e mel"**, com o instalador da tag `teste-NNN` que o `main` criou depois do merge da R10b (o número está em "Sobre o Apud" e na aba Releases do GitHub; ele tem as duas partes). O que mudou está em `documentos/estado/R10a.md` e `R10b.md`. **O Windows guarda os ícones antigos por um tempo:** se algum continuar azul, reinicie o computador e olhe de novo.
    1. **Os ícones, o logo e o carregando** (os passos 1 a 4 de antes): ver o item 81, a marca nova da R16c.
    2. **As telas nos dois temas** (Preferências › Aparência): Trabalhos, um trabalho com a Estrutura aberta, a Prévia e as Configurações. O botão principal é preto no claro e claro no escuro; o lugar onde você está tem o traço de mel; as citações têm a letra em âmbar no claro e mel no escuro, sem fundo (desde a R10e), e o fundo claro só ao passar o mouse ou ao selecionar.
    3. **As pastas:** as que eram âmbar ficaram Mel, e as que eram petróleo, Azul. No "⋯" de uma pasta, as seis cores novas.
    4. **No tema escuro,** a prévia dos cartões em Trabalhos: o carregando pequeno aparece sobre a folha branca.

64. **O cabeçalho e o fundo (R10c)** (o passo a passo está em `documentos/estado/R10c.md`, "A conferir no Windows"):
    1. Num trabalho, ver o nome, o selo e os menus: "Exportar…" e o modo foco ficam na linha dos menus, embaixo dos botões da janela (–, □, ✕), e nada encosta neles.
    2. Em Trabalhos, Modelos e Biblioteca: o ícone das Preferências fica embaixo dos botões da janela, e arrastar pela faixa de cima move a janela.
    3. No Editor de modelo: "Descartar" e "Salvar modelo" na linha de "Vem de…".
    4. Encaixar a janela em meia tela (uns 695 px): o "Exportar…" fica só com o ícone e nada passa por baixo dos botões da janela.
    5. O fundo da tela de escrita no tema claro: mais claro, com bem menos amarelo.
66. **A etapa 11 (R11a e R11b)** (o passo a passo está em `documentos/estado/R11a.md` e `R11b.md`, "A conferir no Windows"):
    1. Em Modelos, "Novo modelo…": a janela pergunta o nome, de onde o modelo vem e como cita. Marcar a APA, escrever um nome e "Criar e editar": o alto do Editor mostra "Modelo:" com o nome que você escreveu e "Vem de APA · revisão 1". Mudar uma regra, "Salvar modelo", voltar e usar o modelo num trabalho novo.
    2. Antes, faça uma cópia da pasta Documentos › Apud (o .apud e a biblioteca passam para uma versão nova ao salvar). Num trabalho, numa obra sem páginas (ou sem outro dado), abra "Editar": embaixo da referência, "Faltam: …" e "Ignorar". Clique em "Ignorar" e "Salvar": a etiqueta "faltam dados" some. Feche e abra o trabalho de novo: a etiqueta não volta. Abra a Biblioteca: a obra também está sem a etiqueta.
67. **O "+ Adicionar" da Abertura (R11c)** (`documentos/estado/R11c.md`): abrir o artigo da revista, clicar em "+ Adicionar" e ver todos os nomes, com "O modelo não pede" uma vez só, embaixo.
68. **Menos amarelo, a citação em âmbar e o preto mais suave (R10e e R10f)** (o passo a passo está em `documentos/estado/R10e.md` e `R10f.md`): no tema claro, escrever uns minutos num parágrafo cheio de citações e ver se o âmbar agrada sem chamar atenção demais e se o preto ficou mais confortável; no escuro, ver se a cor das citações continua boa; abrir um trabalho, voltar para Trabalhos e conferir que nenhum cartão volta marcado.
69. **O nome "Apud Editor" (R12a)** (`documentos/estado/R12a.md`):
    1. Antes, copie a pasta `Documentos\Apud` para outro lugar, por garantia.
    2. Feche o Apud e instale o Apud Editor.
    3. Abra "Aplicativos instalados" no Windows: só deve existir o "Apud Editor".
    4. Abra o programa: os trabalhos, a biblioteca, os modelos e as preferências estão lá.
    5. Dê dois cliques num arquivo .apud: ele abre no Apud Editor, e o arquivo tem o ícone próprio.
    6. Se o ícone antigo estava preso na barra de tarefas, solte e prenda o novo.
    7. Com o Apud antigo aberto ao instalar: o instalador avisa e oferece fechá-lo.
70. **A palavra "editor" no logo (R12b)** (`documentos/estado/R12b.md`):
    1. Abrir "Sobre o Apud Editor": o logo tem "editor" embaixo, à direita, dá para ler e não encosta na frase de baixo.
    2. Olhar a tela de início: no alto, o logo continua só "apud".
71. **As teclas mais leves (R11d)** (`documentos/estado/R11d.md`): num trabalho, digitar "@" e um nome e ver se o pé da lista ficou leve e se dá para entender "autor na frase" e "só o ano"; andar com as setas e fechar com o Esc, que continuam funcionando sem estar escritos ali.
72. **O programa se atualiza (R12c)** (`documentos/estado/R12c.md`; o guia é `documentos/consulta/atualizacoes.md`):
    1. Baixar e instalar à mão, pela última vez, a versão mais nova da aba Releases (o `Apud-Editor-instalador.exe`).
    2. Ligar as versões de teste neste computador, uma vez só: fechar o programa, abrir o Terminal do Windows, colar `New-Item "$env:APPDATA\app.apud.editor\receber-testes" -Force` e apertar Enter. Ao abrir o programa, o "Sobre" mostra "Recebe versões de teste" ao lado da versão.
    3. Depois do próximo merge (pode ser uma mudança pequena), abrir um trabalho, escrever uma frase e clicar em "Atualizar" no aviso.
    4. O programa fecha, se atualiza e abre de novo. A frase está lá, e o "Sobre" mostra o número novo.
    5. Em "Aplicativos instalados" do Windows continua só um Apud Editor.
    6. No GitHub, em Actions › "Liberar versão" › "Run workflow", com o campo vazio: o último teste passa a aparecer como "Latest" na aba Releases.
73. **Cinco quebras na tela (R14a)** (`documentos/estado/R14a.md`):
    1. Num trabalho, abrir Arquivo › "Novo trabalho…" e digitar: o título aparece na janela. O Esc fecha.
    2. Com o cursor perto do pé da tela, digitar "@", depois "#" e depois "/": a lista fica encostada na linha, sem cobrir o que se digita.
    3. Criar um trabalho: a dica cinza aparece na linha vazia.
    4. Abrir um trabalho antigo: o "Desfazer" está apagado.
    5. Se tiver um PDF que pede senha para abrir, tentar usá-lo como capa: o programa explica e não aceita.
74. **Escrever, a capa e a troca de modelo (R14b)** (`documentos/estado/R14b.md`):
    1. Escrever no fim de um trabalho: sobram algumas linhas livres embaixo.
    2. Clicar num título distante na Estrutura: ele para no meio da tela.
    3. Preencher a capa só com o Tab.
    4. Trocar de ABNT para APA e clicar em "Voltar à ABNT": tudo como antes.
75. **Obras, trabalhos e acabamento (R14c)** (`documentos/estado/R14c.md`):
    1. Cadastrar uma obra na coluna Referências: ela aparece aberta.
    2. Duplicar um trabalho de nome comprido: o cartão começa com "(cópia)".
    3. Em "Nova obra", ler o exemplo de um livro e o de um artigo.
    4. Olhar a busca em Trabalhos, Biblioteca e Configurações: são iguais.
76. **Os movimentos da tela e o botão do PDF (R14e)** (`documentos/estado/R14e.md`):
    1. Arrastar um parágrafo pela alça por três outros: a cópia segue o mouse, a linha de mel desliza e ela pousa; um Ctrl+Z desfaz.
    2. Arrastar um trabalho para uma pasta e de volta para "Trabalhos": a etiqueta segue o mouse e entra na pasta. O Esc não leva nada.
    3. Trocar de aba e abrir e voltar de um trabalho: tudo passa macio, sem a barra antiga por cima e sem os botões da janela piscarem.
    4. Em Preferências › Aparência, ligar "Reduzir o movimento": tudo funciona sem deslizar.
    5. Ver o botão da Prévia (agora em cima de Referências): o "PDF" se lê nos dois temas, com o botão marcado e solto.
77. **O Editor de modelo, as janelinhas e "faltam dados" (R14f)** (`documentos/estado/R14f.md`):
    1. Num trabalho, abrir o ⚙ de um parágrafo e passar o mouse pelos outros: o ⚙ fica parado. Rolar a folha com a roda do mouse: a janelinha fecha.
    2. Clicar numa citação, escrever uma página e rolar até o trecho sumir: aparece "Citação não salva". Clicar em "Continuar": a janelinha volta com a página escrita.
    3. Num modelo seu, abrir "Texto" e "Estilo" na coluna da direita, na sua janela de sempre: nada termina em "…", e "como no estilo" vem com o valor.
    4. No mesmo modelo, clicar em "Fechar" sem mudar nada: volta direto. Mudar uma regra e clicar em "Cancelar": pergunta "Sair sem salvar?".
    5. Na lista de obras de um trabalho seu, abrir as que têm "faltam dados": o que ela pede falta mesmo.
78. **A citação aberta e o "+" na margem (R14g)** (`documentos/estado/R14g.md`):
    1. Num trabalho, digitar "@", parte de um sobrenome e Enter. A citação fica com fundo e contorno, com as teclas embaixo. Digitar ", 15": a página aparece dentro. Apertar espaço: a citação fecha, com a página nela.
    2. Citar de novo e digitar ";", parte de outro sobrenome, Enter e espaço: as duas obras ficam na mesma citação. Fazer o mesmo dentro de uma nota de rodapé.
    3. Citar e continuar a frase sem parar, com ", que afirma" e com ". Outra frase": nada some nem troca de lugar.
    4. Escrever um pouco: a margem fica vazia. Mexer o mouse: a alça e o ⚙ voltam no bloco em que ele está.
    5. Levar o mouse à margem esquerda, entre dois blocos, e clicar no "+": entra um parágrafo vazio ali, com o cursor dentro. Ctrl+Z o tira. Experimentar também entre duas tabelas e depois do último bloco.
    6. Na barra, ver se os ícones da nota de rodapé e da quebra de página se distinguem de longe.
79. **Renomear com o nome de outro (R14d)** (`documentos/estado/R14d.md`), **antes do "sim" para o merge.** Com dois trabalhos de teste, "Teste A" e "Teste B", cada um com um texto:
    1. Renomear "Teste B" para "Teste A" e clicar em "Manter os dois": ele fica "Teste A (2)".
    2. Renomear "Teste A (2)" para "Teste A" e clicar em "Substituir": sobra um só, com o texto do B.
    3. Clicar em "Desfazer": os dois voltam.
    4. Substituir outra vez, esperar o aviso sair e olhar a Lixeira do Windows: o substituído está lá.
80. **O título da APA é um bloco (R14h)** (`documentos/estado/R14h.md`), **antes do "sim" para o merge.** Com o instalador de teste do PR e uma **cópia** de um trabalho antigo em APA (o programa de antes não abre um trabalho já gravado por este):
    1. Abrir o trabalho: o título está no mesmo lugar, agora com a alça e o ⚙.
    2. Mudar uma palavra dele e exportar em PDF: o PDF sai com a palavra nova.
    3. Apagar o bloco, salvar, fechar e abrir: ele não volta.
81. **A marca nova, no desenho do Francisco (R16c)** (`documentos/estado/R16c.md`; toma o lugar da conferência da R16). **O Windows guarda os ícones antigos por um tempo:** se algum não mudar, reinicie o computador; se o da barra de tarefas continuar o de antes, desafixe e afixe de novo.
    1. O ícone na barra de tarefas, no menu Iniciar e na área de trabalho.
    2. Passar o mouse no programa, na barra de tarefas: no ícone pequeno ao lado do nome, o pingo e a bolinha estão nítidos.
    3. O ícone de um arquivo .apud no Explorador, em "Detalhes" e em "Ícones grandes".
    4. O logo no alto e no "Sobre o Apud Editor", nos dois temas.
    5. Dentro de um trabalho, passar o mouse no símbolo e tirar: o mel volta da esquerda para a direita.
    6. Abrir a Prévia de um trabalho pela primeira vez e exportar um PDF.
    7. Importar vários PDFs em "Importar obras" e ver o mel pingando.
82. **O sublinhado (R15a)** (`documentos/estado/R15a.md`), **antes do "sim" para o merge.** Com o instalador de teste do PR e uma **cópia** de um trabalho (o programa de antes não abre um trabalho já gravado por este):
    1. Sublinhar um trecho com o botão e outro com Ctrl+U.
    2. Exportar em PDF e em Word e ver os dois.
83. **Guardar as anotações (R15b)** (`documentos/estado/R15b.md`), **antes do "sim" para o merge.** Nada muda na tela. Com o instalador de teste do PR:
    1. Abrir o programa: os trabalhos, as pastas e a Biblioteca estão lá, como antes.
    2. Abrir um trabalho de teste, escrever uma palavra e fechar o programa pelo X: ele fecha. Abrir de novo: a palavra está lá.
    3. Renomear um trabalho de teste, movê-lo para uma pasta e clicar em "Desfazer": tudo funciona como antes.
    4. Em `Documentos\Apud\Arquivos do Apud`, ver que **não** apareceu a pasta "Anotações": ela só nasce com a primeira anotação.
84. **A aba Anotações (R15c)** (`documentos/estado/R15c.md`), **antes do "sim" para o merge.** Com o instalador de teste do PR:
    1. Abrir "Anotações", criar a página de uma obra e escrever uma conclusão, com acentos.
    2. Copiar um trecho de um PDF de verdade, pôr num bloco de citação e ver se ficou num parágrafo só.
    3. Comentar, arrastar o bloco, fechar e abrir o programa: está tudo lá, na mesma ordem.
    4. Na página do artigo, digitar "@", trazer um trecho que já existe e criar um novo de outra obra. O novo aparece na página da obra, uma vez só.
    5. Mudar o comentário desse trecho na página da obra: ele muda na do artigo.
    6. Abrir "com anotações", na linha "Obras" da página do artigo, e ver se estão todas.
    7. Apagar uma página de teste, esperar o aviso sair e olhar a Lixeira do Windows: ela está lá.
85. **As anotações no editor (R15d)** (`documentos/estado/R15d.md`). Com a versão de teste e uma **cópia** do seu artigo:
    1. Abrir a coluna com Alt+A e usar um trecho curto e um longo.
    2. Mudar um comentário na coluna e apertar Ctrl+Z: volta o comentário, e o texto do artigo não muda.
    3. Digitar "@" e o nome de uma obra anotada: com Enter direto, cita; com a seta para baixo, usa o trecho.
    4. Marcar um trecho como de outra obra e usá-lo: na APA, sai "como citado em".
    5. Exportar em Word e conferir as citações.
86. **As etiquetas e a Biblioteca (R15g)** (`documentos/estado/R15g.md`). Com a versão de teste:
    1. Na Biblioteca, ⋯ › "Selecionar", escolher três obras e pôr "para ler" nas três de uma vez.
    2. Filtrar por "para ler" na Biblioteca e nas Anotações.
    3. Numa obra, "Abrir anotações", e na página, "Ver na Biblioteca": ir e voltar.
    4. Olhar a Biblioteca: ficou mais leve sem sumir nada de que você precisa?
87. **O pop-up "Anotar lendo" em dois monitores** (R15e, R15h e R15i; `documentos/estado/R15i.md`). O resto passou no Windows do GitHub e está nas resolvidas. Só se você tiver um segundo monitor:
    1. Arrastar o pop-up para o outro monitor, da mesma escala e de outra: ele cresce para dentro, sem salto, e o clique bem ao lado dele chega ao programa de baixo?
    2. Num computador com placa de vídeo, crescer e encolher é suave?
90. **A Latin Modern no Word (R22)** (`documentos/estado/R22.md`). O PDF, o PDF/A e o que está dentro do .docx passaram no Windows do GitHub, que não tem o Word. Falta abrir: um trabalho seu em ABNT, com a Latin Modern, exportado em Word, aparece em Times New Roman, sem erro e com as páginas no lugar?
91. **O subscrito, a referência a uma seção e a hifenização no Word (R23)** (`documentos/estado/R23.md`). O Claude faz no seu computador, junto com os outros, quando você pedir:
    1. Num trabalho novo em ABNT, exportar em Word, abrir e apertar Ctrl+A e F9: "seção 2.1" continua certo, e os títulos e as Referências estão sem hífen?
    2. Abrir um trabalho antigo: o PDF saiu como antes, sem nenhuma pergunta?
    3. Escrever H₂O e x₁ e ler na tela e no PDF: o tamanho agrada?
92. **A página deitada no Word e na impressora (R26a)** (`documentos/estado/R26a.md`). O Claude faz no seu computador, junto com os outros, quando você pedir:
    1. Exportar em Word um trabalho com uma tabela deitada no meio e notas de rodapé: só aquela página está deitada, a numeração segue, e o traço em cima das notas tem o mesmo comprimento nas páginas em pé e na deitada?
    2. Imprimir essas páginas: o número e as margens agradam?
93. **A figura com partes no Word (R26b)** (`documentos/estado/R26b.md`). O Claude faz no seu computador, junto com os outros, quando você pedir:
    1. Exportar em Word uma figura com três imagens: elas ficam lado a lado, sem fios, com as letras certas?
    2. Mudar a ordem das imagens no Apud e exportar de novo: o "Figura 3.1b" do texto acompanhou?
94. **As equações no Word (R27b)** (`documentos/estado/R27b.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com o trabalho de prova de Física exportado em Word:
    1. As equações abrem, e clicar numa mostra as ferramentas de equação do Word?
    2. O "=" está alinhado, e o número, na margem, nas contas com um número só e nas com um por linha?
    3. Ctrl+A e F9: os números e as referências continuam certos?
    4. Copiar uma equação do Word e colar no Apud: ela entra como equação?
95. **Os teoremas no Word (R27c)** (`documentos/estado/R27c.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os três .docx de prova:
    1. O rótulo está em negrito, na mesma linha do texto, e o teorema em itálico, com os números e os parênteses retos?
    2. O □ está na margem direita da última linha, também quando ela está quase cheia ou cheia?
    3. Ctrl+A e F9: os números e as referências continuam certos?
    4. No Apud, sem ajuda: fica claro como sair do teorema e como trocar o tipo dele?
96. **O código de programação no Word (R27d-1)** (`documentos/estado/R27d-1.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova (um código com números, um sem, e uma linha comprida em cada um):
    1. A letra é a Courier New, e os números das linhas estão numa coluna à esquerda, em cinza?
    2. A linha comprida continua embaixo, mais para dentro, sem sair da margem?
    3. Selecionar só a coluna do código e copiar: vem o programa sem os números?
    4. Pôr uma linha no meio, Ctrl+A e F9: os números e "linha 7 do Código 1" acompanham?
97. **O algoritmo no Word (R27d-2)** (`documentos/estado/R27d-2.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. Os traços saem inteiros, sem falha entre uma linha e outra, também ao lado de uma fórmula alta?
    2. As fórmulas estão no meio das linhas, e os números, à esquerda, em cinza, na altura do texto?
    3. Pôr uma linha no meio, Ctrl+A e F9: os números e "linha 6 do Algoritmo 1" acompanham?
    4. No Apud, sem ajuda: escrever um algoritmo de cinco linhas. O Enter e o Tab fizeram o que você esperava?
98. **As unidades, a química e os atalhos (R27e-1)** (`documentos/estado/R27e-1.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. No Word, as reações abrem como equação, com o texto em cima e embaixo da seta no lugar?
    2. As medidas estão em letra reta, com o espaço entre o número e a unidade, sem quebrar no fim da linha?
    3. No Apud, sem ajuda: escrever uma medida e uma reação, e criar um atalho. O que não ficou claro?
99. **As tabelas de números e as figuras (R27e-2)** (`documentos/estado/R27e-2.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. No Word em português, as vírgulas ficam uma embaixo da outra, também em "3.168,2" e em "× 10⁻¹"?
    2. O gráfico em PDF e a figura em SVG aparecem, nítidos?
100. **A fórmula no título e nas referências (R27e-3)** (`documentos/estado/R27e-3.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. No Word, a capa mostra a fórmula no título, sem negrito e no tamanho certo?
    2. Na lista de referências, a fórmula e o subscrito estão no lugar?
105. **As duas logos e a folha de aprovação no Word (R27o-4)** (`documentos/estado/R27o-4.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com o .docx de prova:
    1. As duas logos estão na mesma linha, uma em cada lado, à mesma distância da beira, e a capa cabe numa página?
    2. O orientador e os coorientadores saem um por linha, sem espaços esticados, e os nomes da banca, em negrito?
106. **As tabelas e as figuras no Word (R27o-7)** (`documentos/estado/R27o-7.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. Na legenda corrida, a nota segue na mesma linha do título, e a lista de figuras mostra só o título?
    2. Ctrl+A e F9: os números em romanos continuam em romanos, na legenda, na lista e nas referências cruzadas?
    3. A tabela curta passa inteira para a página seguinte, com o título e a fonte?
    4. Com as figuras e as tabelas no fim, há uma por página, a deitada numa folha deitada, e as referências cruzadas levam até elas?
107. **A página e as listas no Word (R27o-8)** (`documentos/estado/R27o-8.md`). O Claude faz no seu computador, junto com os outros, quando você pedir, com os .docx de prova:
    1. No artigo 1, as linhas são numeradas desde o título, sem pular nenhuma, até a segunda lista?
    2. No artigo 4, nenhuma página tem número, e o resumo está em três partes, sem linha vazia entre elas?
    3. No artigo 3, a tabela mostra (6), (7) e (3), e a lista tem as obras nessa ordem?
