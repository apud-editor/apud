# R2b: o diagnóstico da UX em quatro caminhos (configurar, trazer e levar obras, exportar e organizar)

13/12/2026. É a segunda das três partes da etapa 2 da reforma, o diagnóstico (`documentos/consulta/reforma-ux-ui.md`, "As etapas, na ordem", item 3). A R2a cobre começar, escrever, citar e montar a Abertura, e a R2c junta as duas num mapa só.

**O que é este documento:** um retrato do Apud de hoje, caminho por caminho, para a etapa 3 desenhar a estrutura nova. **Ele não desenha soluções.** Diz o que atrapalha, onde, por quê, onde mais aparece e quanto pesa. A pergunta de cada item é a do princípio do Apud: **isto guia ou atrapalha?** Nenhuma linha de código mudou.

## Como ler

Cada problema tem um código (`R2b-1`, `R2b-2`…; os de acessibilidade, `R2b-A1`…) e diz:
- **Onde:** a tela e a foto. As fotos estão em `fotos/R2b/`.
- **O que acontece:** do jeito que a pessoa vê.
- **Fere:** as conferências que ele não cumpre, de 1 a 9 (a lista está logo abaixo).
- **Quem viu:**
  - N1 a N18: as notas do Francisco de 13/12/2026;
  - P1 a P21: as percepções de 10/12/2026, no anexo do documento da reforma;
  - 17a: a revisão de usabilidade, `documentos/consulta/v2-revisao-de-usabilidade.md`;
  - "revisão do motor": `documentos/pendencias.md`, "Depois da V2", item 8;
  - "eu": achado nesta parte.
- **Causa:** só quando ela é comum a outras telas, com o arquivo do código.
- **Onde mais:** outros lugares com o mesmo problema.
- **Peso proposto:**
  - *alto*: tira a pessoa do texto, acontece toda hora, faz perder trabalho ou trava uma tarefa comum;
  - *médio*: atrapalha uma tarefa comum, mas há caminho;
  - *baixo*: acabamento.
- **Referência:** como um programa de referência faz melhor, em uma linha, só quando ajuda. Para a biblioteca, a referência principal é o Zotero.

**As nove conferências:**
1. Tudo o que se cria se edita, se apaga e mostra que está selecionado.
2. O trabalho acadêmico é plural: o app aceita "vários".
3. Cada obra existe uma vez só, e a citação leva a obra junto aonde for.
4. Tudo é bloco do editor, com um só jeito de inserir, mover e apagar.
5. Janela, janelinha e menu têm um só comportamento.
6. A moldura do app nunca se mexe: só a área de conteúdo rola, e só na vertical.
7. As configurações se dividem em básicas e avançadas, com um caminho claro entre elas.
8. A tela se explica sozinha.
9. O caminho acompanha quem escreve.

**Algumas palavras:**
- **Janela:** o quadro que abre no meio da tela e escurece o resto. Exemplos: as Configurações e o Exportar.
- **Janelinha:** o quadro pequeno que abre junto de um bloco, como a do ⚙ (Alt+F).
- **Painel:** a faixa que abre na coluna da direita sem tapar o texto, como as "Opções do bloco" (Alt+O).
- **Gaveta:** o painel das Referências (Alt+R).
- **Faixa:** a linha colorida que aparece embaixo do cabeçalho, com um aviso e um botão.
- **Foco:** o lugar que recebe o que se digita no teclado. "Foco visível" é o contorno que mostra onde ele está.
- **Leitor de tela:** o programa que lê a tela em voz alta para quem não enxerga. Ele lê a **árvore de acessibilidade**, a lista de nomes e papéis ("botão", "lista", "campo") que o navegador monta a partir da página.

---

## 1. Como foi feito

**O que usei:**
- **A prévia do navegador** (`npm run dev`, o mesmo programa sem o Windows), num Chrome de verdade controlado pelo **Playwright**. O Playwright é um programa que clica, digita e tira fotos sozinho, como na 17a.
- **O axe-core**, um verificador automático de acessibilidade, nas regras A e AA do WCAG 2.0 a 2.2. O Playwright e o axe-core rodaram numa pasta temporária, fora do projeto.
- **As telas olhadas:** nos dois temas, a 1400 e a 1000 px de largura, sem erros no console.

**Os trabalhos de teste,** postos na memória do navegador como arquivos `.apud`:
- os três de `testes/artigos/`: a revista em APA, o artigo da Univali em ABNT e o TCC em Vancouver;
- as obras desses três, que formam uma biblioteca de **106 obras**;
- um `.bib` com três obras (uma já na biblioteca) e um `.ris` com os volumes 1 e 2 da mesma obra. Os dois arquivos foram criados para esta parte e ficaram fora do repositório.

Nenhum trabalho do Francisco aparece nas fotos.

**O que li no código:**
- para achar as causas comuns;
- para montar a tabela das peças (seção 5), com a ajuda de um agente que só leu o código;
- para explicar o B-M8 (seção 6).

**O que não deu para ver daqui:**
- a janela "Salvar como" e a "Abrir" do Windows: na prévia, o arquivo vai para os downloads, e a escolha do arquivo é a do navegador;
- o botão "Abrir" da faixa depois de exportar: só existe no programa;
- a Lixeira do Windows, ao apagar um trabalho;
- o .docx no Word;
- as fontes do Windows;
- um leitor de tela de verdade (NVDA ou Narrador): olhei só a árvore de acessibilidade do Chrome.

**O que ficou para a R2a:** o aviso "falta o dia e o mês", que a revisão do motor pediu para conferir pelo primeiro autor, aparece ao citar. É o caminho da R2a, e não foi visto aqui.

**Os dois temas e as duas larguras.** Cada tela foi vista no tema claro e no escuro, a 1400 e a 1000 px. O tema escuro não mostrou problema próprio: as mesmas telas, com o contraste aprovado pelo axe-core. A largura de 1000 px só muda o que o capítulo de cada caminho conta (a lista de assuntos das configurações, a coluna do texto com a gaveta aberta). As fotos dessa conferência, além das que os capítulos citam:
- o Painel: `painel-1000-claro.png`, `painel-1000-escuro.png` e `painel-1400-escuro.png`;
- a Biblioteca: `biblioteca-1000-claro.png` e `biblioteca-1000-escuro.png`;
- as Configurações: `configuracoes-1000-escuro.png` e `configuracoes-1400-escuro.png`;
- a gaveta: `gaveta-1000-claro.png` e `gaveta-1400-escuro.png`;
- a janelinha do parágrafo: `janelinha-paragrafo-1000-claro.png` e `janelinha-paragrafo-1400-escuro.png`.

Nas tarefas medidas, os passos do Windows estão contados como o mínimo provável e marcados com "(Windows)".

**Um tropeço do método, que não é defeito do Apud:** gravar as fotos dentro da pasta do projeto, com a prévia aberta, fazia a prévia recarregar a página e voltar ao Painel. Isso apareceu duas vezes, ao exportar. As fotos passaram a ser gravadas fora e copiadas no fim. Repetido sem esse tropeço, o Exportar funcionou em menos de 2 segundos.

**De passagem (R2a):** o artigo da Univali de teste abre com duas citações "(referência apagada)". Não é defeito do Apud: o próprio arquivo de teste cita quatro obras que não estão nele (`cavalcante2024`, `spinkmedrado1999`, `brasil2025` e `brasil2019`).

---

## 2. Os quatro caminhos

### 2.1 Configurar

#### As portas de hoje

Contadas de novo depois da 17d e da 17e. A 17a contou "uma dúzia"; hoje são 13 portas, mas as três que abriam abas diferentes da mesma janela agora abrem a janela de configurações nova, cada uma no assunto certo.

| # | Porta | Como abre | O que abre | Foto |
|---|---|---|---|---|
| 1 | ⚙ de cada bloco | Clicar no ⚙ na margem; **Alt+F**; clicar na faixa "No PDF" | Janelinha com o nome do bloco ("Parágrafo", "Citação longa"), com "Todos os iguais" × "Só este" e 4 a 7 escolhas. A do parágrafo traz também "O trabalho todo: Fonte, Tamanho" | `janelinha-paragrafo-so-este-1400-claro.png` |
| 2 | Painel "Opções do bloco" | **Alt+O**; Exibir › Opções do bloco; "Mais opções…" no ⚙; o ícone da coluna da direita | Painel da direita "Opções: Citação longa", com "Todos os iguais" × "Só esta citação longa", as abas Aparência/Montagem/Opções e "O que a norma diz" | `painel-opcoes-citacao-longa-1400-claro.png` |
| 3 | Janela "Configurações do trabalho" | **Ctrl+,**; Arquivo › Configurações do trabalho… | Janela com busca e 11 assuntos: Trabalho, Mais usadas, Página e texto, Títulos, Abertura, Citações, Ilustrações, Notas, Referências, Fora da norma e Dados do trabalho. Abre em "Mais usadas" | `configuracoes-mais-usadas-1400-claro.png` |
| 4 | Modelo › Página e numeração… | Menu | A mesma janela, no assunto da página | — |
| 5 | Modelo › O que está fora da norma… | Menu | A mesma janela, em "Fora da norma" | — |
| 6 | Referências › Escolhas do autor… e o botão da gaveta | Menu ou gaveta | A mesma janela, em "Citações" | — |
| 7 | O selo "ABNT ▾" no cabeçalho | Clique | Menu com "Modelo do trabalho: ABNT, APA" e "Salvar como modelo…". A troca vale na hora | `troca-de-modelo-1400-claro.png` |
| 8 | Modelo › Modelo do trabalho | Menu | Os mesmos rádios ABNT e APA do selo (e "Seus modelos") | `menu-modelo-1400-claro.png` |
| 9 | Configurações › Trabalho › Modelo | Janela | ABNT e APA, de novo. É o terceiro lugar para a mesma escolha | `configuracoes-aba-trabalho-1400-claro.png` |
| 10 | A Abertura: o ⚙ de cada folha e de cada peça, e Modelo › Adicionar à abertura… | Na Abertura | Janelinhas próprias (R2a; visto de passagem) | — |
| 11 | As barras de contexto da tabela e da figura ("Do modelo", "Fio embaixo") | Cursor na tabela ou na figura | Barra flutuante (R2a; visto de passagem) | — |
| 12 | As preferências do programa | Arquivo › Preferências (tema e corretor, dentro do menu); o seletor "Tema: Claro, Escuro, Sistema" no cabeçalho do Painel | Não há uma janela de preferências | `painel-1400-claro.png` |
| 13 | O Editor de modelo | Modelos › ⋯ › Editar o modelo; "Novo modelo…" › "Criar e editar"; Modelo › Salvar como modelo… | Tela inteira, com o índice A a H, a busca de regra e "Só o que mudou" | — |

**Em resumo:**
- **O trabalho inteiro tem um lugar claro:** a janela (portas 3 a 6).
- **O bloco tem dois:** o ⚙ e o painel.
- **O modelo do trabalho tem três** (portas 7 a 9), e nenhum deles mostra o Vancouver, que mora em Citações › "Como citar?".
- **As preferências do programa estão espalhadas** entre o cabeçalho do Painel e o menu Arquivo.

#### O caminho de hoje, passo a passo (T5)

1. **A entrelinha só da citação longa:**
   - clicar na citação longa e apertar Alt+F;
   - a janelinha abre embaixo do bloco, tapando o parágrafo seguinte;
   - "Aplicar a" já vem em "Todos os iguais";
   - clicar em "1,5" em "Entrelinha". O "1,5" fica marcado e nada mais muda à vista (foto `aviso-ao-mudar-entrelinha-citacao-1400-claro.png`). O aviso "A ABNT pede “simples” (NBR 14724:2024). Com “1,5”, o trabalho sai da norma neste ponto." entrou no **fim** da janelinha, fora da área que aparece; só rolando até o fim se chega a ele (foto `aviso-fora-da-norma-na-janelinha-1400-claro.png`).
2. **O tamanho dos títulos de nível 2:**
   - clicar num título de nível 2 e apertar Alt+F;
   - em "Tamanho", escolher 12, 14, 16 ou 18;
   - o mesmo aviso aparece ("A ABNT pede “12 pt”…").
3. **Um parágrafo com outro alinhamento:**
   - clicar no parágrafo e apertar Alt+F;
   - clicar em "Só este", depois em "À esquerda".
   - Sem aviso: o "só este" não é avaliado contra a norma.
4. **Desfazer uma mudança:** o Ctrl+Z no texto desfaz o "Só este" (conferido). O botão "Voltar ao do modelo" só existe no painel e, no ⚙, só quando há "só este".
5. **Achar a margem:** Ctrl+, e escrever "margem" na busca dão as quatro margens (foto `configuracoes-busca-margem-1400-claro.png`). Elas também estão à vista em "Mais usadas". Quem não sabe o Ctrl+, vai por Arquivo › Configurações do trabalho….

#### O que funciona bem e deve ficar

- **A janela de configurações da 17d e da 17e:**
  - a busca, com o foco nela ao abrir: escrever "margem" dá as quatro margens com o caminho delas ("Página e texto › Página");
  - "Mais usadas" com a página, o texto e os títulos numa rolagem só;
  - o Ctrl+,;
  - na largura de 1000 px, a lista de assuntos vira uma escolha no alto (foto `configuracoes-1000-claro.png`).
- **A moldura parada (R0a):** rolando a Biblioteca (foto `biblioteca-rolada-1400-claro.png`: o cabeçalho e as abas ficam no lugar) ou abrindo o ⚙ perto do pé da tela, a página do app não se mexe.
  - A janelinha perto do pé abre **para cima**, sem empurrar nada (foto `janelinha-perto-do-pe-1400-claro.png`).
  - **As percepções 7 e 8 estão resolvidas.**
- **O pé da janelinha com "Mais opções…" sempre à vista** (17e-B).
- **"Todos os iguais" × "Só este"** é o jeito certo de dizer a mesma coisa nos dois lugares (com a diferença de nome do R2b-2).
- **A troca de modelo pelo selo não assusta:** vale na hora, sem aviso, e o texto se arruma (o título repetido da APA aparece).
- **O Ctrl+Z** desfaz a mudança de configuração como desfaz uma letra.

#### Os problemas

**R2b-1. O mesmo valor se escolhe com controles diferentes, com opções e nomes diferentes**
- **Onde:**
  - o ⚙ (`janelinha-citacao-longa-1400-claro.png`);
  - o painel (`painel-opcoes-citacao-longa-1400-claro.png`);
  - a janela (`configuracoes-mais-usadas-1400-claro.png`).
- **O que acontece:** a entrelinha da citação longa aparece de três jeitos.

  | Onde | Controle | Opções | Nomes |
  |---|---|---|---|
  | ⚙ | Botões | "1", "1,5", "2" e "Personalizar…" | "Só este"; "Espaço antes e depois" num controle; "10" |
  | Painel | Lista | "simples · padrão", "1,15", "1,5", "duplo" e "Personalizar…" | "Só esta citação longa"; "Espaço antes" e "Espaço depois" em dois; "10 pt" |
  | Janela | Lista | As do painel | As do painel |

  Quem muda no ⚙ e depois abre o painel não reconhece o que mudou: o "2" do ⚙ vira "duplo" no painel. O "1,15" não existe no ⚙.
- **Fere:** 5 e 8.
- **Quem viu:** N9 e N10 ("parecem complicadas mesmo sendo simples"; "não fica claro para que servem"); a 17a, item 5 (a 17e-A aproximou os nomes, mas os controles e as listas continuam diferentes); eu.
- **Causa comum:**
  - o ⚙ monta botões com listas curtas próprias (`src/editor/Ajustes.tsx`);
  - o painel e a janela desenham as linhas do modelo pelo mesmo componente (`src/editor/PainelCompleto.tsx`, lendo `src/modelos/painel.ts`).
  - **São duas fontes para a mesma escolha.**
- **Onde mais:** o tamanho, o recuo, o espaço antes e depois e o alinhamento ("À esquerda" no ⚙; "à esquerda", minúsculo, no painel). O "Tamanho" do título tem "12/14/16/18" no ⚙ e "9 a 14 pt" na janela.
- **Peso:** médio.
- **Referência:** o Word mostra o mesmo controle de entrelinha (a mesma lista, os mesmos nomes) na faixa e na janela "Parágrafo".

**R2b-2. "Todos os iguais" vem marcado, e a janelinha mistura o bloco e o trabalho todo**
- **Onde:** o ⚙ do parágrafo (`janelinha-paragrafo-so-este-1400-claro.png`).
- **O que acontece:**
  - quem abre o ⚙ de um parágrafo para mudar "este" parágrafo muda, sem perceber, todos os parágrafos: "Todos os iguais" é o padrão, e o rótulo "Aplicar a" fica longe da escolha que a pessoa faz;
  - com "Só este" marcado, a mesma janelinha ainda mostra o grupo "O trabalho todo: Fonte, Tamanho", que muda o trabalho inteiro. Três alcances (este, todos os parágrafos, o trabalho) convivem numa janelinha de 340 px;
  - o nome do "Só este" muda de um lugar para outro: "Só este" no ⚙, "Só esta citação longa" no painel, e nenhum "só este" na janela.
- **Fere:** 7 e 8.
- **Quem viu:** N9 e N10; eu.
- **Causa comum:** a escolha "Aplicar a" é um estado da janelinha, e não de cada controle (`src/editor/Ajustes.tsx`). O grupo "O trabalho todo" entra como extra no parágrafo.
- **Onde mais:** o painel (o "Aplicar a" fica no alto, e as linhas embaixo); as janelinhas da Abertura.
- **Peso:** médio.

**R2b-3. O aviso de "fora da norma" assusta e aparece fora da vista**
- **Onde:** `aviso-fora-da-norma-na-janelinha-1400-claro.png` (o aviso está na janelinha, mas abaixo da área que aparece) e `painel-opcoes-citacao-longa-1400-claro.png` (no painel, embaixo da linha).
- **O que acontece:**
  - no ⚙, o aviso entra no fim do corpo da janelinha, depois de todas as escolhas. Medido: a área visível vai até 805 px, e o aviso fica entre 1006 e 1044 px. Quem mudou a entrelinha no alto não o vê sem rolar;
  - quando a pessoa o vê, ele é uma frase longa que cita a norma e diz que "o trabalho sai da norma". É uma escolha que o modelo permite e que muitos manuais pedem, mas a frase soa como erro;
  - no ⚙ não há "Voltar ao do modelo" para a mudança de "Todos os iguais"; só no painel.
- **Fere:** 8 (um aviso que existe deve informar sem assustar) e 9.
- **Quem viu:** N14 ("os avisos ao mudar uma configuração deixam a pessoa insegura"); N13; eu.
- **Causa comum:** um texto só para o aviso, `avisoParaOModelo` e as notas de `src/modelos/notas-das-regras.ts`, desenhado como parágrafo em cada peça: `.janelinha-aviso` em `src/editor/Ajustes.tsx:312` e `.pc-aviso` no painel.
- **Onde mais:**
  - o painel e a janela (a mesma frase, embaixo da linha);
  - o Editor de modelo ("o modelo sai da norma neste ponto");
  - a aba "Fora da norma" da janela;
  - o selo laranja de "Abertura" na lista de assuntos, que só diz o que é para o leitor de tela ("tem linhas diferentes do modelo").
- **Peso:** médio.

**R2b-4. O Esc não fecha a janelinha do ⚙ quando o cursor está no texto**
- **Onde:** o ⚙ aberto por Alt+F.
- **O que acontece:**
  - o Alt+F abre a janelinha e deixa o cursor no texto. O Esc não a fecha (conferido no Chrome).
  - Ela fecha com o Esc só depois de um clique dentro dela, ou com um clique no texto seguido de Esc.
  - Quem abre pelo teclado precisa do mouse para fechar.
- **Fere:** 5 e 9.
- **Quem viu:** `documentos/pendencias.md`, "Ver no uso" (R0d-4). Confirmado aqui.
- **Causa:** o editor trata o Esc antes, e a janelinha ignora o Esc já tratado (`src/editor/Ajustes.tsx:629`).
- **Onde mais:** é o mesmo caso do foco que não vai para a peça aberta (R2b-A3).
- **Peso:** médio.

**R2b-5. O "Modelo" do trabalho mostra só ABNT e APA, em três lugares**
- **Onde:** o selo `ABNT ▾`, o menu Modelo (`menu-modelo-1400-claro.png`) e Configurações › Trabalho (`configuracoes-aba-trabalho-1400-claro.png`).
- **O que acontece:**
  - a pessoa que quer Vancouver procura em "Modelo" e só acha ABNT e APA. O Vancouver mora em Configurações › Citações › "Como citar?";
  - o trabalho em Vancouver aparece no Painel como "ABNT com o Vancouver", que é a resposta certa, mas não ajuda a achar o lugar;
  - a mesma escolha (o modelo) tem três portas, e a escolha que a pessoa entende como "a norma" (Vancouver) não está em nenhuma delas.
- **Fere:** 7 e 8.
- **Quem viu:** P10 (pela decisão 16 não é defeito: um modelo do Apud só aparece se herdar direto do Em branco); a revisão do motor (A-A5 = B-6.1). **A pessoa entende o que vê?** Pelo que se vê na tela, não: nada nos três lugares diz que o Vancouver é um jeito de citar dentro da ABNT.
- **Onde mais:** "Novo modelo…" separa "Vem de" (ABNT, APA, "Em branco (sem estilo das referências)") de "Como citar" (Vancouver, IEEE, "O de uma revista"). É o mesmo par, ali bem explicado.
- **Peso:** médio.

**R2b-6. Explicações e rótulos que poluem as configurações**
- **Onde:** a janela (`configuracoes-mais-usadas-1400-claro.png`, `configuracoes-aba-trabalho-1400-claro.png`).
- **O que acontece:**
  - **"padrão" em cada linha** (oito numa tela de "Mais usadas"), em cinza claro (ver R2b-A1);
  - **frases de explicação embaixo dos controles:**
    - "Em frente e verso, as margens esquerda e direita viram interna e externa, o número do verso vai para o outro lado e cada seção primária começa numa página ímpar.";
    - "A ABNT oferece: só frente, frente e verso.";
    - "Trocar de modelo não apaga nada: só o PDF muda de forma.";
    - "Os nomes dos autores e do orientador e as afiliações ficam guardados, mas não saem no PDF.";
    - "A ABNT aceita mais de uma forma nestes pontos. A escolha vale só para este trabalho.";
  - **uma descrição embaixo de cada tipo de trabalho** ("Um trabalho entregue ao professor de uma disciplina.").
- **Fere:** 8.
- **Quem viu:** N13 e N15; a 17a, item 7 (as Escolhas do autor ficaram mais curtas, e o resto continua); eu.
- **Onde mais:** os rótulos do Exportar (R2b-23) e as explicações das janelas do Painel (R2b-31).
- **Peso:** baixo.

**R2b-7. Abrir uma peça de configuração aperta ou tapa o texto**
- **Onde:** `janelinha-paragrafo-so-este-1400-claro.png`, `gaveta-1000-escuro.png` e `janelinha-paragrafo-1000-escuro.png`.
- **O que acontece:**
  - **a janelinha do ⚙:**
    - tapa o parágrafo vizinho e às vezes metade do próprio bloco;
    - a 900 px de altura, só mostra dois ou três grupos de cada vez: o meio rola;
  - **o painel e a gaveta (440 px):**
    - empurram o texto para o lado;
    - a 1000 px, com a Estrutura aberta, a coluna do texto fica com cerca de 180 px, umas três palavras por linha;
  - **a janela de configurações** tapa tudo.
- **Fere:** 9.
- **Quem viu:** P20 ("as janelinhas de configurações são longas"); a 17a (o texto que muda de lugar ao abrir a coluna da direita foi para o redesenho); N17; eu.
- **Onde mais:** a gaveta de Referências (caminho 2).
- **Peso:** médio.
- **Referência:** o Ulysses abre os painéis sem mexer na coluna do texto.

**R2b-8. Painel, gaveta e janelas fecham cada um de um jeito**
- **Onde:** veja a tabela das peças (seção 5).
- **O que acontece:**

  | Peça | Esc | Clique fora |
  |---|---|---|
  | Janelinha do ⚙ | Fecha (menos com o cursor no texto, R2b-4) | Fecha |
  | Painel "Opções do bloco" | Não fecha | — |
  | Gaveta | Não fecha | — |
  | Janela de configurações | Fecha (com texto na busca, limpa a busca primeiro) | Não fecha |
  | As outras janelas | Fecham | Fecham |

  Quem aprende o Esc num lugar erra no outro.
- **Fere:** 5.
- **Quem viu:** a regra 5 da reforma; eu, pela tabela das peças.
- **Causa:** a janela de configurações copia o código da `Janela` e muda o clique fora (`src/telas/Configuracoes.tsx:434`). O painel e a gaveta não têm Esc (`src/editor/PainelCompleto.tsx`, `src/telas/Gaveta.tsx`).
- **Peso:** médio.

### 2.2 Trazer e levar obras

#### O caminho de hoje, passo a passo (T6)

1. **Trazer de um arquivo:**
   - na Biblioteca do Painel, ou na gaveta do trabalho (Alt+R), clicar em "Trazer…" e escolher o arquivo;
   - a lista "Trazer obras" substitui o conteúdo e diz "3 obras em “obras-teste.bib”. Marque as que quer trazer; clique em “Conferir” para ver ou corrigir uma obra antes.";
   - a obra que já está na biblioteca vem desmarcada, com "já está na biblioteca";
   - "Trazer 2 obras", e depois "2 obras entraram na biblioteca." e "Pronto".
   - Com o `.ris`, os dois volumes da mesma obra aparecem iguais (foto `trazer-ris-volumes-iguais-1400-claro.png`).
2. **Editar uma obra na Biblioteca:**
   - "Editar" abre o formulário no lugar da lista (o mesmo da gaveta);
   - "Salvar obra" volta à lista **do começo**: a posição se perde;
   - nada diz que os trabalhos que usam a obra vão perguntar.
   - Ao abrir o TCC, a faixa "1 obra deste trabalho mudou na biblioteca. Ver o que mudou" (foto `faixa-obras-mudaram-1400-claro.png`) e a janela "Uma obra mudou na biblioteca", com "Páginas: 1-12 → 1-14" e três botões (foto `as-obras-mudaram-1400-claro.png`).
3. **Levar as obras de um trabalho para outro:** há dois caminhos.
   - **Pela gaveta do trabalho B:** aba "Biblioteca" (foto `gaveta-aba-biblioteca-1400-claro.png`), "Usar neste trabalho" **uma obra por vez**.
   - **Por um arquivo:**
     - no trabalho A: "Levar…" e um formato;
     - no Windows: salvar o arquivo;
     - voltar ao Painel e abrir B;
     - no trabalho B: Alt+R, "Trazer…" e o arquivo.
   - Não há "todas as obras deste trabalho" nem marcar várias.
4. **Apagar uma obra que não está em uso:**
   - na Biblioteca, ⋯ › "Apagar…" abre uma caixa vermelha na própria linha: "Apagar esta obra da biblioteca? Nenhum trabalho a usa. Isso não pode ser desfeito." (foto `biblioteca-confirmar-apagar-obra-1400-claro.png`);
   - "Apagar a obra" apaga.
5. **Tentar apagar uma obra em uso:**
   - o ⋯ abre um menu com um só item, "Apagar…", **desativado**, sem dizer por quê (foto `biblioteca-apagar-obra-em-uso-1400-claro.png`);
   - o motivo ("Esta obra está em uso (…)") só aparece passando o mouse sobre o item.

#### O que funciona bem e deve ficar

- **"Trazer obras" com a lista marcável, o "Conferir" e o "já está na biblioteca" desmarcado.** A obra repetida não entra de novo (a P5 está resolvida). É o jeito do Zotero de importar.
- **A gaveta mais limpa que na 17a:**
  - em cada obra, só "Editar" e o "⋯" (o item 14 da 17a entrou);
  - "citada 1 vez" e "usada em …" dizem onde a obra está, como o "Related" do Zotero.
- **O "Apagar" de uma obra sem uso pede confirmação e diz que nenhum trabalho a usa.**
- **A janela "as obras mudaram"** mostra o campo, o antes e o depois ("Páginas: 1-12 → 1-14"), obra por obra.
- **A busca por DOI, ISBN, endereço ou título** num campo só, no alto.

#### Os problemas

**R2b-9. Não dá para apagar uma obra em uso, e o app não diz por quê nem como**
- **Onde:** Biblioteca, ⋯ da obra (`biblioteca-apagar-obra-em-uso-1400-claro.png`).
- **O que acontece:**
  - "Apagar…" aparece desativado;
  - o motivo só aparece passando o mouse sobre ele. Quem usa o teclado e o leitor de tela não o recebe (ver R2b-A5);
  - para apagar de verdade, a pessoa precisa:
    1. descobrir em que trabalhos a obra está (a linha diz "usada em …");
    2. abrir cada um;
    3. apagar a obra na gaveta (as citações viram "(referência apagada)");
    4. voltar à Biblioteca.
  - O ⋯ da Biblioteca só tem este item: um menu com uma escolha desativada.
- **Fere:** 1 e 8.
- **Quem viu:** N5 (confirmada); eu.
- **Causa:** `motivoDeNaoApagar` (`src/telas/biblioteca-da-gaveta.ts:21`) vira só uma dica (`dica`, o `title` do item) em `src/telas/menu-da-obra.ts:37`. A regra "só apaga sem uso" está em `src/biblioteca/biblioteca.ts:614`.
- **Onde mais:**
  - a mesma regra não vale na gaveta, onde a obra citada se apaga com aviso ("Esta obra é citada 1 vez no texto. A citação fica marcada como referência apagada.");
  - o mesmo verbo, "Apagar", faz coisas diferentes nos dois lugares.
- **Peso:** médio. Há caminho, mas longo e escondido.
- **Referência:** o Zotero apaga o item da biblioteca e o manda para a Lixeira; os documentos guardam a cópia da citação.

**R2b-10. A mesma obra aparece duas ou mais vezes na biblioteca**
- **Onde:** Biblioteca (`biblioteca-1400-claro.png`, `biblioteca-confirmar-apagar-obra-1400-claro.png` e `biblioteca-1000-escuro.png`, onde os dois "Adorno (2016)" aparecem um embaixo do outro).
- **O que acontece:**
  - das 106 obras dos três trabalhos de teste, **24 títulos aparecem duas vezes**. Por exemplo:
    - "Adorno (2016) De vestígios e de poder…", com aspas retas no artigo da Univali e curvas no da revista;
    - "Pereira e Guareschi (2017)" e "Bernardes e Menegon (2007)", uma vez por trabalho;
  - a lista não mostra o que as diferencia;
  - não há "juntar";
  - na gaveta, a aba "Biblioteca" oferece a versão do outro trabalho como se fosse outra obra.
- **Fere:** 3.
- **Quem viu:** N4 ("a gestão das obras na biblioteca precisa melhorar"); `documentos/pendencias.md`, "Sem parte ainda", item 8 (juntar repetidas, completar enquanto digita); eu.
- **Causa:** a regra de 02/12/2026 ("as idênticas viram uma só, e as parecidas ficam duas") e a falta da ferramenta de juntar (`src/biblioteca/biblioteca.ts`, cabeçalho).
- **Onde mais:** cresce a cada trabalho novo que traz obras parecidas (um .docx com citações do Zotero, um .bib).
- **Peso:** médio.
- **Referência:** o Zotero tem "Itens duplicados", com "Juntar itens" escolhendo a versão de cada campo.

**R2b-11. Três listas de obras, cada uma com o seu jeito**
- **Onde:**
  - Biblioteca do Painel (`biblioteca-1400-claro.png`);
  - gaveta "Neste trabalho" (`gaveta-neste-trabalho-1400-claro.png`);
  - gaveta "Biblioteca" (`gaveta-aba-biblioteca-1400-claro.png`).
- **O que acontece:**

  | Lista | Ações em cada obra | Busca DOI | "Trazer…", "Levar…" e "Adicionar à mão" | Ordem | Diz |
  |---|---|---|---|---|---|
  | Biblioteca do Painel | "Editar" e um ⋯ só com "Apagar…" | Tem | Têm | Tem | "usada em" |
  | Gaveta, "Neste trabalho" | "Editar" e um ⋯ com mais itens | Tem | Têm | Tem | "citada N vezes" |
  | Gaveta, "Biblioteca" | Só "Usar neste trabalho"; não edita nem apaga | Não tem | Não têm | Não tem | — |

  É a mesma obra com três comportamentos.
- **Fere:** 3 e 5.
- **Quem viu:** N4; eu.
- **Causa:** três componentes: `src/telas/BibliotecaDaPessoa.tsx`, `src/telas/Gaveta.tsx` e `src/telas/BibliotecaNaGaveta.tsx`.
- **Peso:** médio.
- **Referência:** o Zotero tem uma lista só, com a biblioteca inteira e as coleções como filtros à esquerda.

**R2b-12. Levar as obras de um trabalho para outro só uma por vez, ou por um arquivo**
- **Onde:** gaveta › Biblioteca; "Levar…" e "Trazer…".
- **O que acontece:**
  - não se marcam várias obras;
  - não há "as obras do trabalho A";
  - pela lista são 43 cliques para o artigo da Univali; pelo arquivo, cerca de 15 passos, com duas janelas do Windows.
  - Também não se apagam várias de uma vez.
- **Fere:** 2 e 9.
- **Quem viu:** N4; a regra 2 da reforma ("várias obras na gaveta"); eu.
- **Onde mais:** mover trabalhos para uma pasta (R2b-30).
- **Peso:** médio.
- **Referência:** no Zotero, marcam-se várias obras e arrasta-se para a coleção; o "usada em" de lá é a coleção.

**R2b-13. Editar uma obra muda outros trabalhos, sem dizer na hora**
- **Onde:** Biblioteca, formulário da obra; depois, a faixa e a janela no trabalho (`faixa-obras-mudaram-1400-claro.png`, `as-obras-mudaram-1400-claro.png`).
- **O que acontece:**
  - **Quando se edita:**
    - na Biblioteca, nada avisa que os trabalhos que usam a obra vão perguntar;
    - num trabalho, nada avisa que a mudança vai para a biblioteca e para os outros trabalhos.
  - **Depois, ao abrir o outro trabalho:**
    - a faixa ocupa uma linha inteira e fica até a pessoa decidir;
    - a janela pede uma de três escolhas: "Agora não", "Manter as deste trabalho" e "Atualizar as marcadas";
    - quem abriu o trabalho para escrever é interrompido por uma decisão sobre uma obra que mudou noutro lugar.
- **Fere:** 8 e 9.
- **Quem viu:** N13 e N14; B-M8 (seção 6); eu.
- **Causa:** a escolha de 02/12/2026 ("os outros trabalhos perguntam ao abrir, como em 'o modelo mudou'"), em `src/biblioteca/biblioteca.ts` (`ligarAoAbrir`, `decidirAsMudancas`) e `src/telas/JanelaAsObrasMudaram.tsx`.
- **Onde mais:** a faixa "o modelo mudou", com a mesma forma.
- **Peso:** médio.

**R2b-14. Na lista "Trazer obras", os volumes de uma obra aparecem iguais**
- **Onde:** `trazer-ris-volumes-iguais-1400-claro.png`.
- **O que acontece:** o volume 1 e o volume 2 de "Obras completas" aparecem como "Freud (2010) Obras completas · Livro", duas vezes. A regra as separa (as duas entram), mas a pessoa não sabe qual é qual.
- **Fere:** 8.
- **Quem viu:** a revisão do motor (visto na R0c-3); confirmado.
- **Onde mais:**
  - a Biblioteca e a gaveta usam o mesmo resumo da linha (autor, ano, título, tipo);
  - o R2b-10 tem a mesma raiz: a linha não mostra o que diferencia duas obras parecidas.
- **Peso:** baixo.

**R2b-15. O menu "Levar…" não fecha como os outros**
- **Onde:** `levar-menu-nao-fecha-1400-claro.png`.
- **O que acontece:**
  - clicar fora não fecha o menu, e o Esc só fecha com o foco no botão;
  - as setas não andam pelos itens;
  - cada item tem uma frase de explicação ("Não perde nada: serve para o Zotero e outros programas de referências.").
- **Fere:** 5 e 8.
- **Quem viu:** eu, pela tabela das peças.
- **Causa:** o menu é feito à parte, sem a peça comum `MenuSuspenso.tsx` (`src/telas/LevarObras.tsx:27` e `:73`).
- **Peso:** baixo.

**R2b-16. A confirmação de apagar uma obra é diferente de todas as outras**
- **Onde:** `biblioteca-confirmar-apagar-obra-1400-claro.png`.
- **O que acontece:**
  - **a obra:** uma caixa vermelha dentro da própria linha (`role=alertdialog`), que não fecha com Esc. O foco vai para o corpo da página: quem usa o teclado perde o lugar (R2b-A6);
  - **o trabalho, a pasta e o modelo:** uma janela com o foco em "Cancelar".
- **Fere:** 5.
- **Quem viu:** eu.
- **Causa:** `src/telas/Gaveta.tsx:477` e `src/telas/BibliotecaDaPessoa.tsx:307` (CSS em `.confirmar-apagar`), à parte da `Janela`.
- **Peso:** baixo.

**R2b-17. O formulário da obra é longo e ensina demais**
- **Onde:** Biblioteca › Editar (e o mesmo na gaveta).
- **O que acontece:**
  - **cerca de 30 controles visíveis num artigo de revista:**
    - sete botões de tipo;
    - em cada autor: tipo, sobrenome, prenomes, "+ Nome pelo qual é conhecida", ↑, ↓ e "Tirar";
    - "+ Pessoa", "+ Instituição", "+ Tradutor" e "+ Obra original";
    - duas datas completas;
    - "Mais dados: + ISSN + Idioma + Resumo + Chave para outros programas";
  - **frases de ajuda sempre abertas:**
    - "Partículas como de, da e dos vão no fim dos prenomes: Lucas Freitas de. A ordem aqui é a ordem na referência.";
    - "Para obras da internet: o dia em que você viu a página.";
  - **o "E-mail para o Crossref (opcional)"** aparece em toda gaveta e na Biblioteca.
- **Fere:** 8 e 9.
- **Quem viu:** N13 e N15; eu.
- **Peso:** baixo.
- **Referência:** o Zotero mostra só os campos do tipo, na coluna da direita, sem frases de ajuda.

### 2.3 Exportar

#### O caminho de hoje, passo a passo (T7)

1. **Alt+X** (ou o botão "Exportar…" do cabeçalho, ou Arquivo › Exportar…) abre a janela "Exportar" (foto `exportar-1400-claro.png`), com quatro formatos, cada um com uma frase de explicação:
   - "PDF: Para ler, imprimir e enviar.";
   - "Word (.docx): Para continuar no Word ou entregar a quem pede o arquivo em Word.";
   - "Markdown (.md): Para continuar no Obsidian, no Pandoc ou em outro editor de texto simples.";
   - "PDF para o repositório (PDF/A): Para entregar tese ou dissertação em repositório de universidade que pede PDF/A."
2. **"Salvar…"** abre o "Salvar como" do Windows (não visto daqui; na prévia, o arquivo vai para os downloads).
3. **A janela fecha sozinha** e aparece a faixa "PDF salvo em Downloads/Aqui na rua, não (UNIVALI, ABNT).pdf", com "Fechar aviso". No programa, ela também tem "Abrir", que abre o arquivo.
4. **Para o Word:** Alt+X de novo, escolher "Word", "Salvar…". A janela mostra "Sai simplificado: No Word, a tabela que passa de página repete o cabeçalho, mas não escreve “(continua)”." Depois vem a faixa "Documento do Word salvo em …", **no lugar** da do PDF.
5. **O Markdown** abre mais duas escolhas ("Citações: Texto pronto / Para o Pandoc"; "Arquivos: Um .zip com tudo / Uma pasta ao lado do .md") e dois parágrafos de "Sai simplificado" (foto `exportar-markdown-1400-claro.png`).

#### O que funciona bem e deve ficar

- **A janela é curta e clara;** o PDF já vem escolhido; Alt+X a abre de qualquer lugar.
- **"Sai simplificado"** diz, só quando há, o que não sai igual, e não aparece no PDF.
- **Exportar é rápido:** menos de 2 segundos no artigo da Univali (9.028 palavras), na prévia.
- **A faixa diz onde o arquivo ficou.**

#### Os problemas

**R2b-18. Achar o arquivo depois: só o último, e só até fechar o aviso**
- **Onde:** a faixa depois de exportar.
- **O que acontece:**
  - a faixa diz onde ficou o último arquivo: exportar o Word apaga o aviso do PDF;
  - "Abrir" abre o arquivo (o PDF ou o Word), e não a pasta, e só existe no programa;
  - fechado o aviso, nada no Apud lembra onde o arquivo foi salvo: nem o Exportar, nem o Painel;
  - quem exporta PDF e Word para entregar precisa achar os dois fora do Apud.
- **Fere:** 9.
- **Quem viu:** eu. O "Salvar como" e o "Abrir" ficam como "não visto daqui".
- **Causa:** um só "último exportado" (`ultimo_exportado` em `src-tauri/src/lib.rs:548`; `exportado` em `src/telas/TelaDoTrabalho.tsx:1134`).
- **Peso:** médio.
- **Referência:** o Word lembra a última pasta usada no "Salvar como" e mostra "Abrir local do arquivo".

**R2b-19. As faixas empurram o texto para baixo e ficam até alguém fechar**
- **Onde:**
  - a faixa de exportar;
  - a de "as obras mudaram" (`faixa-obras-mudaram-1400-claro.png`);
  - a de "o modelo mudou".
- **O que acontece:**
  - as faixas entram entre o cabeçalho e a barra de ferramentas e empurram tudo para baixo;
  - não somem sozinhas: só com "Fechar aviso" ou com uma decisão;
  - três tipos de aviso convivem no app, cada um com o seu jeito de sumir: as faixas (sem tempo), um aviso flutuante (some em 6 s) e o aviso das exceções, que segue o bloco.
- **Fere:** 5 e 6 (a moldura muda de altura).
- **Quem viu:** eu, pela tabela das peças.
- **Causa:** não há uma peça comum de aviso. Ver `.faixa-ok` (`src/App.css:1107`), `.faixa-erro` (`:848`) e `.aviso-do-tipo` (`src/editor/Editor.tsx:474`).
- **Onde mais:** o Painel, a Galeria e o Editor de modelo usam as mesmas faixas.
- **Peso:** baixo.

**R2b-20. O Markdown esconde a escolha "Texto pronto" × "Para o Pandoc" quando não há citação**
- **Onde:** a janela Exportar, com o Markdown.
- **O que acontece:**
  - num trabalho com citações, a escolha aparece (conferido);
  - num trabalho só com a lista cheia, ela some, e a última escolha continua valendo sem aparecer (conferido no código);
  - no jeito "Para o Pandoc", a lista sai no estilo do Pandoc, e não no da norma.
- **Fere:** 8.
- **Quem viu:** a revisão do motor (visto na R0c-10).
- **Causa:** `temCitacoes`, na janela de exportar (`src/telas/JanelaDeExportar.tsx`).
- **Peso:** baixo.

**R2b-21. Uma frase de explicação em cada formato**
- **Onde:** `exportar-1400-claro.png`.
- **O que acontece:** cada formato traz uma frase. Três delas repetem o que o nome já diz. A do PDF/A ajuda quem nunca ouviu falar de PDF/A; as outras são lidas uma vez e depois só ocupam lugar.
- **Fere:** 8.
- **Quem viu:** N12 e N13.
- **Peso:** baixo.

### 2.4 Organizar

#### O caminho de hoje, passo a passo (T8)

1. **Criar uma pasta:** "Nova pasta" (um cartão tracejado acima da tabela) abre a janela "Nova pasta", com "Uma pasta guarda trabalhos juntos. Você pode mover trabalhos para ela."; escrever o nome e Enter.
2. **Pôr dois trabalhos nela:**
   - para cada trabalho: ⋯ › "Mover para…" › a pasta, numa janela que lista as pastas;
   - arrastar a linha até o cartão da pasta também funciona;
   - o ⋯ do trabalho tem só "Mover para…" e "Apagar…" (foto `menu-do-trabalho-1400-claro.png`).
   - Na lista geral, os dois trabalhos somem; o cartão diz "2 trabalhos" (foto `painel-pasta-com-dois-1400-claro.png`).
3. **Renomear a pasta:** ⋯ da pasta › "Renomear" (foto `menu-da-pasta-1400-claro.png`); a janela já vem com o nome selecionado.
4. **Apagar a pasta:**
   - ⋯ da pasta › "**Desfazer a pasta…**" abre a janela "Desfazer a pasta “Métodos 2026”?" (foto `desfazer-pasta-1400-claro.png`), que diz: "2 trabalhos voltam para a lista geral, e só a pasta sai. Nenhum trabalho é apagado.";
   - "Desfazer a pasta" a apaga.
5. **Achar o trabalho aberto por último:**
   - abri um trabalho de dentro da pasta e voltei ao início;
   - **ele não aparece em "Seus trabalhos"**: a lista mostra só os trabalhos fora das pastas (foto `painel-recente-escondido-na-pasta-1400-claro.png`);
   - é preciso lembrar em que pasta ele está e abri-la.
6. **Fazer um modelo a partir da ABNT:**
   - Modelos › "Novo modelo…" abre uma janela com "Nome do modelo", "Vem de" (ABNT já marcada) e "Como citar" (foto `novo-modelo-1400-claro.png`);
   - escrever o nome e escolher "Criar e editar";
   - abre o Editor de modelo, com "Vem de ABNT · revisão 1 · nada por salvar" e o caminho "Em branco › ABNT › este modelo";
   - "Salvar modelo".

#### O que funciona bem e deve ficar

- **Apagar um trabalho existe** (R0c-12; P11 resolvida): ⋯ › "Apagar…", com confirmação. No programa, vai para a Lixeira (não visto daqui).
- **"Desfazer a pasta" nunca apaga trabalhos** e diz isso na hora.
- **As janelas de nome** (Nova pasta, Renomear, Novo modelo) abrem com o foco no campo e o nome selecionado, e o Enter confirma.
- **Arrastar um trabalho até a pasta.**
- **A galeria de Modelos** mostra a norma com as datas ("NBR 14724:2024 · 6023:2025 · 10520:2023 · conferido em 02/12/2026"). O "Novo modelo…" explica bem o par "Vem de" e "Como citar".
- **O foco sempre visível** no Painel, na Biblioteca e nos Modelos, com o Tab na ordem da leitura.

#### Os problemas

**R2b-22. "Seus trabalhos" esconde os trabalhos das pastas e não tem os recentes**
- **Onde:** `painel-recente-escondido-na-pasta-1400-claro.png` e `painel-pasta-com-dois-1400-claro.png`.
- **O que acontece:**
  - quem usa pastas não vê, ao abrir o Apud, o trabalho em que estava escrevendo;
  - a lista geral mostra só os trabalhos fora das pastas, e não há uma seção de recentes nem etiqueta de pasta;
  - quem guarda tudo em pastas abre o Apud numa lista vazia.
- **Fere:** 9.
- **Quem viu:** N7 (confirmada); P18; `documentos/pendencias.md`, Polimento, item 3 ("a lista geral mostra só os trabalhos fora das pastas").
- **Causa:** a lista filtra pela pasta (`src/telas/Painel.tsx`).
- **Onde mais:** a abertura do programa, todo dia.
- **Peso:** alto. Acontece a cada abertura do Apud, para quem usa pastas.
- **Referência:** o Word abre com "Recentes", com a pasta de cada arquivo embaixo do nome.

**R2b-23. Apagar uma pasta se chama "Desfazer a pasta…"**
- **Onde:** `menu-da-pasta-1400-claro.png` e `desfazer-pasta-1400-claro.png`.
- **O que acontece:**
  - a opção existe, mas o nome não é o que a pessoa procura ("Apagar", "Excluir");
  - quem procura "apagar a pasta" lê "Desfazer" como "voltar atrás" e não reconhece.
  - **A N6 não se confirma ao pé da letra:** dá para excluir a pasta. O que falha é o nome.
- **Fere:** 8.
- **Quem viu:** N6; eu.
- **Onde mais:** no Painel, apagar um trabalho é "Apagar…", e apagar um modelo também. Só a pasta tem outro verbo.
- **Peso:** médio.

**R2b-24. A lista se ordena por uma data e mostra outra**
- **Onde:** "Seus trabalhos" (`painel-1400-claro.png`).
- **O que acontece:**
  - a lista vem na ordem da última gravação do arquivo. Abrir um trabalho já o grava (a biblioteca liga as obras), e ele sobe para o alto;
  - a coluna "Última edição" mostra a data da última mudança no texto;
  - visto: depois de desfazer a pasta, o primeiro da lista mostrava "20/11/2026", e os outros também. A ordem não batia com a coluna.
- **Fere:** 8.
- **Quem viu:** eu.
- **Causa:** a lista ordena por `modificado` (o arquivo) e mostra `trabalho.modificadoEm` (o texto) (`src/telas/Painel.tsx:504` e `:598`).
- **Peso:** baixo.

**R2b-25. A tela "Trabalhos" não se organiza à vista**
- **Onde:** `painel-1400-claro.png`, `painel-1000-escuro.png` e `pasta-vazia-1400-claro.png`.
- **O que acontece:**
  - **as três abas do Painel mostram as coisas de três jeitos:**
    - Trabalhos: tabela com cabeçalho e ⋯ em quadradinhos;
    - Modelos: cartões com "Usar este modelo";
    - Biblioteca: lista com links azuis "Editar";
  - **as pastas são cartões tracejados** soltos acima da tabela, e "Nova pasta" tem a mesma forma de uma pasta;
  - **na linha do trabalho:**
    - o selo do modelo quebra em duas linhas ("ABNT com o / Vancouver");
    - não há o tipo do trabalho (TCC, artigo), nem a pasta, nem o tamanho;
  - **o rodapé tem duas linhas de texto miúdo:** "Os trabalhos ficam…" e a atribuição do citeproc-js, que fica de propósito pela licença;
  - **a pasta vazia explica como usar:** "Esta pasta está vazia. Na lista geral, use “Mover para…” no ⋯ de um trabalho, ou arraste o trabalho até a pasta."
- **Fere:** 8.
- **Quem viu:** N8 ("precisa de uma organização visual melhor"); N15; N16; eu.
- **Onde mais:** ver "Para o app todo".
- **Peso:** médio.

**R2b-26. O trabalho não se renomeia, não se duplica e não se abre pelo ⋯**
- **Onde:** `menu-do-trabalho-1400-claro.png`.
- **O que acontece:**
  - o ⋯ do trabalho tem só "Mover para…" e "Apagar…";
  - renomear só se faz dentro do trabalho, no nome do cabeçalho;
  - duplicar (a versão em APA do artigo em ABNT) não existe no app: o modelo da biblioteca (`OrigemDaObra`) cita quem copia o .apud no Windows para isso.
  - O modelo tem "Renomear" e "Duplicar" na galeria. O trabalho, não.
- **Fere:** 1.
- **Quem viu:** a regra 1 da reforma; eu.
- **Peso:** baixo.

**R2b-27. Pôr vários trabalhos numa pasta é um por um, e só há um nível**
- **Onde:** ⋯ › "Mover para…".
- **O que acontece:**
  - cada trabalho leva três passos (⋯, "Mover para…", a pasta);
  - não se marcam vários;
  - uma pasta não tem pastas dentro.
- **Fere:** 2.
- **Quem viu:** a regra 2 da reforma ("vários trabalhos para uma pasta"); `documentos/pendencias.md`, Polimento, item 3 (um nível só, "ver no uso").
- **Peso:** baixo.

**R2b-28. As explicações das janelas do Painel**
- **Onde:** "Nova pasta", a pasta vazia, "Novo modelo…" (`novo-modelo-1400-claro.png`) e Modelos ("Seus modelos").
- **O que acontece:** cada janela abre com uma frase que explica a ideia:
  - "Uma pasta guarda trabalhos juntos.";
  - "O modelo novo começa igual ao modelo de onde vem e guarda só o que você mudar nele. Quando a base ganhar uma revisão, os seus trabalhos perguntam se querem a mudança.";
  - "Os seus modelos ficam na pasta Modelos, dentro da pasta dos trabalhos, como arquivos .apudmodelo. Para receber um modelo de alguém, clique em “Importar…” ou arraste o arquivo para esta página."
- **Fere:** 8.
- **Quem viu:** N13 e N15.
- **Peso:** baixo.

**R2b-29. O "Em branco" aparece para quem faz um modelo**
- **Onde:** Editor de modelo ("Em branco › ABNT › este modelo") e "Novo modelo…" ("Em branco (sem estilo das referências)").
- **O que acontece:** quem fez o modelo a partir da ABNT lê que ele vem de "Em branco". A 17a tirou o "Em branco" do trabalho, mas ele continua no caminho do Editor de modelo.
- **Fere:** 8.
- **Quem viu:** a 17a, item 6; eu.
- **Peso:** baixo.

**R2b-30. As preferências não têm lugar, e o Sobre só abre pelo rodapé**
- **Onde:** o Painel (`painel-1400-claro.png`) e o menu Arquivo.
- **O que acontece:**
  - **o tema** está sempre à vista no cabeçalho do Painel ("Tema: Claro, Escuro, Sistema", três botões) e, dentro do trabalho, como itens de Arquivo › Preferências;
  - **o corretor ortográfico** só está no menu;
  - **"Sobre o Apud"** é um link no rodapé do Painel e não está em nenhum menu;
  - **o "Sobre"** fecha com o clique fora de um jeito diferente das outras janelas (pelo clique solto, e não pelo apertar do botão).
- **Fere:** 5 e 7.
- **Quem viu:** a 17a (porta 11); eu.
- **Peso:** baixo.

### 2.5 Para o app todo (as notas das duas partes)

Estas notas valem para o app inteiro. Aqui está o que os meus quatro caminhos mostram delas; a R2a traz a parte dela, e a R2c junta.

- **N13 e N15, os avisos e a poluição.** Contados nos quatro caminhos:
  - frases de explicação fixas: 12 (R2b-6, R2b-15, R2b-17, R2b-21 e R2b-28);
  - avisos que aparecem depois de uma ação: 9 (R2b-3, R2b-13, R2b-18 e "Trazer obras").
  - Nenhum deles impede a tarefa. Juntos, fazem a tela falar o tempo todo.
- **N16, as famílias diferentes.** Cinco jeitos de mostrar a mesma ideia:
  - **escolher um valor:** botões lado a lado no ⚙; listas no painel e na janela; rádios no Novo modelo e no Exportar;
  - **uma ação na linha:** link azul ("Editar"); quadradinho com borda (⋯ do Painel); ⋯ sem borda (Biblioteca, que aparece só ao passar o mouse);
  - **apagar:** uma caixa na linha (obra) ou uma janela (trabalho, pasta, modelo);
  - **avisar:** uma faixa, um aviso flutuante ou uma frase dentro da peça;
  - **listar:** uma tabela, cartões ou uma lista.
  - Os cantos e as bordas também mudam: o cartão tracejado da pasta, o selo de modelo arredondado e o botão retangular.
- **N17 e N18, a navegação e os atritos.**
  - Os atritos mais repetidos nos meus caminhos:
    - o foco não vai para a peça que um atalho abre (R2b-A3);
    - o Esc fecha umas peças e outras não (R2b-4, R2b-8);
    - o que se faz com várias coisas é feito uma por vez (R2b-12, R2b-27);
    - salvar uma obra volta ao começo da lista.
  - O caminho mais fluido é o da janela de configurações (Ctrl+, e a busca).

---

## 3. As tarefas medidas

**Como contei:**
- **Passos:** cada clique, atalho ou escolha numa lista conta um; digitar um texto seguido também conta um.
- **Trocas de mão:** as vezes em que a mão sai do teclado para o mouse.
- **Interrupções:** as vezes em que uma janela tapa o texto ou a pessoa sai do lugar onde escrevia.
- **Avisos:** os que aparecem no caminho, sem contar as frases fixas.
- **Ponto de partida:** o cursor num parágrafo do artigo da Univali, ou o Painel aberto na T8.
- **"(Windows)":** o passo que só dá para ver no Windows, contado como o mínimo provável.

| Tarefa | Passos | Trocas de mão | Interrupções | Avisos |
|---|---|---|---|---|
| **T5, configurar** | **17** | **6** | **4** | **2** |
| a. Entrelinha só da citação longa | 4: clicar na citação, Alt+F, "1,5", Esc | 2 | 1 (a janelinha tapa o texto) | 1 ("sai da norma", fora da vista) |
| b. Tamanho dos títulos de nível 2 | 4: clicar no título, Alt+F, "14", Esc | 2 | 1 | 1 ("sai da norma") |
| c. Um parágrafo com outro alinhamento | 5: clicar, Alt+F, "Só este", "À esquerda", Esc | 2 | 1 | 0 |
| d. Desfazer uma das mudanças | 2: clicar no texto, Ctrl+Z | 0 | 0 | 0 |
| e. Achar a margem | 2: Ctrl+, e "margem" na busca. Sem saber o atalho: Arquivo e Configurações do trabalho… | 0 | 1 (a janela tapa o texto) | 0 |
| **T6, trazer e levar obras** | **34** | **9** | **5** | **7** |
| a. Trazer de um .bib | 6: Alt+R, "Trazer…", o arquivo (2, Windows), "Trazer 2 obras", "Pronto" | 1 | 1 (a janela do Windows) | 2 ("já está na biblioteca"; "2 obras entraram") |
| b. Editar uma obra na Biblioteca | 6: a aba Biblioteca, a busca, "Editar", o campo, digitar, "Salvar obra". No outro trabalho, depois: mais 2 ("Ver o que mudou", "Atualizar as marcadas") | 2 | 1 (no outro trabalho, a janela ao abrir) | 3 (a faixa, a janela e "A obra foi atualizada…") |
| c. Levar as obras de um trabalho para outro | 15, pelo arquivo: Alt+R, "Levar…", CSL-JSON, salvar (2, Windows), voltar ao Painel, abrir B, Alt+R, "Trazer…", o arquivo (2, Windows), "Trazer N obras", "Pronto", e mais 2 para trocar de trabalho. Pela lista: 3 + uma por obra (43 no artigo da Univali) | 4 | 2 (as janelas do Windows; sair do trabalho A) | 1 ("N obras entraram") |
| d. Apagar uma obra sem uso | 5: a aba Biblioteca, a busca, ⋯, "Apagar…", "Apagar a obra" | 1 | 0 | 1 (a confirmação) |
| e. Tentar apagar uma obra em uso | 2: ⋯, "Apagar…" desativado. Para apagar de verdade: cerca de 6 por trabalho que a usa, mais os 5 da "d" | 1 | 1 por trabalho aberto | 0 (o motivo só passando o mouse) |
| **T7, exportar** | **8** | **2** | **4** | **3** |
| PDF | 3: Alt+X, "Salvar…", "Salvar" (Windows) | 1 | 2 (a janela Exportar e o "Salvar como") | 1 (a faixa) |
| Word | 4: Alt+X, "Word", "Salvar…", "Salvar" (Windows) | 1 | 2 | 2 ("Sai simplificado"; a faixa, que substitui a do PDF) |
| Achar os dois | 1: "Abrir" na faixa, só para o último (Windows). O PDF só se acha fora do Apud | 0 | 0 | 0 |
| **T8, organizar** | **23** | **3** | **0 no texto** (6 janelas no Painel) | **3** |
| a. Criar uma pasta | 3: "Nova pasta", o nome, Enter | 1 | — | 1 (a frase da janela) |
| b. Pôr dois trabalhos nela | 6: (⋯, "Mover para…", a pasta) × 2. Arrastando: 2 | 0 | — | 0 |
| c. Renomear a pasta | 4: ⋯, "Renomear", o nome, Enter | 1 | — | 0 |
| d. Apagar a pasta | 3: ⋯, "Desfazer a pasta…", "Desfazer a pasta" | 0 | — | 1 (a confirmação) |
| e. Achar o trabalho aberto por último | 2, se a pessoa lembra a pasta: a pasta, o trabalho. Se não lembra, abrir as pastas uma a uma | 0 | — | 0 |
| f. Um modelo a partir da ABNT | 5: Modelos, "Novo modelo…", o nome, "Criar e editar", "Salvar modelo" | 1 | — | 1 (a frase da janela) |

**O que as contas mostram:**
- **Configurar no bloco** custa pouco em passos e muito em trocas de mão: cada mudança pelo ⚙ leva a mão ao mouse duas vezes, porque o foco não vai para a janelinha (R2b-A3).
- **Levar obras** é a tarefa mais longa.
- **Achar o trabalho de ontem** depende de a pessoa lembrar a pasta.

---

## 4. A acessibilidade

### O que o axe-core achou

Rodei o axe-core nos dois temas, nas regras A e AA do WCAG 2.0 a 2.2, nestas telas:
- o Painel;
- a Biblioteca;
- os Modelos;
- a janela "Novo modelo";
- a janelinha do ⚙;
- o painel "Opções do bloco";
- a gaveta;
- a janela de configurações;
- o Exportar.

Só dois problemas:

| Problema | Onde | Tema |
|---|---|---|
| Contraste baixo | O "padrão" ao lado de cada lista: 10 no "Mais usadas" e 5 no painel da citação longa | Claro |
| Atributo ARIA inválido | Na aba da gaveta | Os dois |

O resto passou, inclusive o contraste no tema escuro.

**O que olhei à mão:**
- **Os estados selecionados:**
  - o "Todos os iguais" e o "Só este" marcados, em azul claro com letra azul;
  - a aba ativa da gaveta, sublinhada;
  - o item ativo da lista de assuntos.
  - Todos aparecem nos dois temas.
- **O item desativado** ("Apagar…" da obra em uso) fica em cinza claro. O WCAG não cobra contraste de item desativado, mas aqui ele é a única pista de que há um motivo (R2b-9).

### O teclado

**Os quatro caminhos só pelo teclado:**
- **No Painel, na Biblioteca e nos Modelos:**
  - o Tab percorre tudo na ordem da leitura (o logo, as abas, o tema, os botões, as pastas e as linhas);
  - o foco é sempre visível.
- **No trabalho, os atalhos abrem as peças, mas o foco não vai para elas** (R2b-A3).
- **As janelas** prendem o Tab e devolvem o foco ao texto quando fecham.

**Os problemas do teclado e do leitor de tela:**

**R2b-A1. O "padrão" em cinza claro não tem contraste suficiente**
- **Onde:** a janela de configurações e o painel, no tema claro.
- **O que acontece:**
  - "padrão" (`.pc-padrao`) sai em #7f848f sobre branco: 3,75:1, com letra de 11,5 px;
  - o AA pede 4,5:1 para letra desse tamanho;
  - são 10 ocorrências na tela "Mais usadas" e 5 no painel de uma citação longa.
- **Fere:** 8.
- **Quem viu:** o axe-core.
- **Onde mais:** em toda linha do painel e da janela.
- **Peso:** médio.

**R2b-A2. As abas da gaveta apontam para um painel que não existe**
- **Onde:** a gaveta, a aba "Neste trabalho".
- **O que acontece:**
  - a aba diz que controla `painel-da-gaveta` (`aria-controls`), mas não há elemento com esse nome quando a aba está ativa;
  - o leitor de tela pode não achar o conteúdo da aba;
  - o mesmo nos dois temas.
- **Fere:** 8.
- **Quem viu:** o axe-core.
- **Causa:** `src/telas/Gaveta.tsx`, a aba `#aba-da-gaveta-trabalho`.
- **Peso:** baixo.

**R2b-A3. Os atalhos abrem a peça, mas o foco fica no texto**
- **Onde:** Alt+F (o ⚙), Alt+O (o painel), Alt+R (a gaveta).
- **O que acontece:**
  - depois do atalho, o foco continua no texto;
  - o Tab não vai para a peça aberta: vai para a primeira citação do texto ("Referência. Enter abre as opções."), e o Shift+Tab vai para a linha da Abertura;
  - quem usa só o teclado abre o ⚙ e não consegue chegar a ele, e precisa do mouse para mudar qualquer coisa;
  - é o que faz as trocas de mão da T5.
- **Fere:** 5 e 9.
- **Quem viu:** eu.
- **Causa:** as três peças deixam o foco no editor de propósito (para não tirar a pessoa do texto). Elas ficam longe na ordem do Tab: a janelinha num lugar absoluto da folha (`src/editor/Ajustes.tsx:767`) e o painel e a gaveta na coluna da direita.
- **Onde mais:** R2b-4, o Esc, é o mesmo caso.
- **Peso:** alto. Para quem usa o teclado, trava a tarefa comum de configurar um bloco.

**R2b-A4. As listas do Painel e da Biblioteca não andam pelas setas, e a tabela não é tabela**
- **Onde:** "Seus trabalhos" e a Biblioteca.
- **O que acontece:**
  - **as setas não fazem nada nas duas listas:**
    - cada trabalho são duas paradas de Tab (a linha e o ⋯);
    - cada obra também são duas ("Editar" e o ⋯): 106 obras são 212 Tabs;
  - **para o leitor de tela, a tabela dos trabalhos não é uma tabela:**
    - "Nome, Modelo, Última edição" é texto solto;
    - cada linha é um botão cujo nome junta tudo ("Aqui na rua, não (UNIVALI, ABNT) ABNT 20/11/2026");
  - **a lista da Biblioteca** é uma lista sem nome.
- **Fere:** 8 e 9.
- **Quem viu:** eu.
- **Causa:** `src/telas/Painel.tsx` (as linhas como botões, em divs) e `src/telas/BibliotecaDaPessoa.tsx`.
- **Peso:** médio.
- **Referência:** a lista de itens do Zotero anda pelas setas, e Enter abre o item.

**R2b-A5. Por que não dá para apagar: só para o mouse**
- **Onde:** Biblioteca, ⋯ da obra em uso.
- **O que acontece:**
  - o item "Apagar…" desativado não traz o motivo no nome nem numa descrição;
  - o motivo está só no texto que aparece ao passar o mouse;
  - o teclado e o leitor de tela recebem "Apagar…, desativado".
- **Fere:** 8.
- **Quem viu:** eu.
- **Causa:** `src/telas/menu-da-obra.ts:37` (o `dica`, desenhado como `title`).
- **Onde mais:** todo item desativado com `dica` no `MenuSuspenso`.
- **Peso:** médio.

**R2b-A6. A confirmação de apagar uma obra perde o foco**
- **Onde:** Biblioteca e gaveta, "Apagar…" de uma obra.
- **O que acontece:**
  - a caixa de confirmação abre na linha, e o foco vai para o corpo da página: o leitor de tela não anuncia a pergunta como o lugar atual;
  - o próximo Tab recomeça do alto da página;
  - o Esc não cancela.
- **Fere:** 5.
- **Quem viu:** eu.
- **Causa:** `src/telas/BibliotecaDaPessoa.tsx:307` e `src/telas/Gaveta.tsx:477`.
- **Peso:** médio.

### O leitor de tela (a árvore de acessibilidade do Chrome)

**O que está bem:**
- **os botões só com ícone têm nome:** "Mais opções de Aqui na rua, não (UNIVALI, ABNT)", "Fechar os ajustes", "Fechar o painel", "Voltar para o início" e "Modelo do trabalho: ABNT";
- **as janelas são "dialog" com o título como nome;**
- **as escolhas são grupos com nome:** "Aplicar a", "Entrelinha" e "Formato";
- **os menus são "menu" com "menuitem", e o item desativado diz que está desativado;**
- **a gaveta é uma região com nome:** "Referências do trabalho", com "tablist" e "tab".

**R2b-A7. Nomes que confundem no leitor de tela**
- **Onde:** o formulário da obra, a janela de configurações e o texto.
- **O que acontece:**
  - **no formulário da obra, campos com o mesmo nome:**
    - a data de publicação e a de acesso têm três campos cada, chamados os dois "Ano", "Mês" e "Dia";
    - o campo do DOI se chama "DOI Tirar DOI", porque o botão × entra no nome do campo;
  - **na janela de configurações, a aba "Abertura"** se chama "Abertura tem linhas diferentes do modelo". O ponto laranja só é explicado ao leitor de tela; quem vê, vê só o ponto;
  - **no texto, cada citação é anunciada como "Referência. Enter abre as opções.",** sem o autor e o ano (R2a; visto de passagem).
- **Fere:** 8.
- **Quem viu:** eu.
- **Causa:** `src/telas/FormularioDeReferencia.tsx` (os grupos de data e o campo com botão de tirar).
- **Peso:** baixo.

---

## 5. As peças

Uma linha para cada janela, janelinha, menu, barra, gaveta, cartão e aviso dos quatro caminhos. Esta tabela é a base do sistema de design (etapa 5).

**Legenda:**
- **J:** feita com a peça comum de janela (`src/telas/Janela.tsx`). Ela fecha com Esc e com o clique fora, prende o Tab e não tem X: fecha pelo botão "Cancelar" ou "Fechar". O fundo é que rola.
- **MS:** feita com a peça comum de menu (`src/telas/MenuSuspenso.tsx`). Ela fecha com Esc e com o clique fora, devolve o foco ao botão, anda pelas setas, abre para cima quando não cabe embaixo e rola.
- **Própria:** feita do seu jeito, com Esc e clique fora próprios.

### Configurar

| Peça | Onde aparece | Como abre | Como fecha | Rola? | Tapa o texto? | Código | Base |
|---|---|---|---|---|---|---|---|
| Janelinha do ⚙ (o nome do bloco) | Junto do bloco, em cima ou embaixo | ⚙; Alt+F; a faixa "No PDF" | Esc (menos com o cursor no texto); clique fora; X; abrir outra janelinha | Só o meio; o pé "Mais opções…" fica fixo | Tapa o bloco vizinho | `src/editor/Ajustes.tsx:236` | Própria |
| Aviso dentro da janelinha ("sai da norma") | No fim do meio da janelinha | Ao escolher um valor | Ao voltar ao do modelo ou trocar "Aplicar a" | Com a janelinha | — | `src/editor/Ajustes.tsx:312` | — |
| Faixa "No PDF: …" | Barra de ferramentas | Sempre à vista | — | — | Não | `src/editor/Ajustes.tsx:381` | Própria |
| Painel "Opções do bloco" | Coluna da direita, 440 px | Alt+O; Exibir; "Mais opções…"; ícone | X; Alt+O. **Esc não fecha** | O painel inteiro | Não; aperta o texto | `src/editor/PainelCompleto.tsx:229` | Própria |
| Janela "Configurações do trabalho" | Meio da tela, 960 px | Ctrl+,; Arquivo; Modelo › Página e numeração…; Modelo › O que está fora da norma…; Referências › Escolhas do autor…; botão da gaveta | Esc (primeiro limpa a busca); "Fechar". **Clique fora não fecha** | A lista e o conteúdo, cada um | Sim | `src/telas/Configuracoes.tsx:434` | Própria (copia a J) |
| Seletor do modelo (selo "ABNT ▾") | Cabeçalho | Clique | Esc; clique fora | Sim | Menu | `src/telas/TelaDoTrabalho.tsx:1042` | MS |
| Troca de norma ("o que entra e sai da Abertura") | Meio da tela | Depois de trocar o modelo, quando a Abertura muda | Esc ("Manter"); "Aplicar". **Clique fora não fecha** | O fundo | Sim | `src/telas/TrocaDeNorma.tsx:51` | Própria |
| Preferências | Não há janela: itens do menu Arquivo e o seletor de tema do Painel | Menu | — | — | — | `menus.ts:196`; `src/telas/Painel.tsx:360` | — |
| Editor de modelo | Tela inteira | Galeria › Editar o modelo; "Criar e editar" | "Voltar" (pergunta "Sair sem salvar?", J) | — | — | `src/telas/EditorDeModelo.tsx:195` | J nas janelas dele |
| ⚙ das peças da Abertura e "Adicionar à abertura" | Sobre a folha | ⚙ da peça; Modelo › Adicionar à abertura… | Esc; clique fora | Sim | Tapa a folha | `src/telas/AberturaEmBlocos.tsx:1218` e `:523`; `src/telas/FolhaEmFaixas.tsx:1106` | Própria |
| Aviso das exceções (o bloco mudou de tipo) | Junto do bloco | Sozinho | X; some quando o bloco sai da vista | — | Pode tapar | `src/editor/AvisoDasExcecoes.tsx:51` | Própria |

### Trazer e levar obras

| Peça | Onde aparece | Como abre | Como fecha | Rola? | Tapa o texto? | Código | Base |
|---|---|---|---|---|---|---|---|
| Gaveta "Referências" (abas "Neste trabalho" e "Biblioteca") | Coluna da direita, 440 px | Alt+R; Exibir; Referências › Abrir a lista | "Fechar"; Alt+R. **Esc não fecha** | A gaveta inteira | Não; aperta o texto | `src/telas/Gaveta.tsx:223` | Própria |
| Busca de obra (DOI, ISBN, endereço, título) e "E-mail para o Crossref" | No alto da gaveta e da Biblioteca | Sempre à vista | "Voltar" nos resultados | Com a gaveta | Não | `src/telas/BuscaDeObra.tsx:89` | — |
| Formulário da obra | No lugar do conteúdo da gaveta ou da Biblioteca | "Adicionar à mão"; "Editar"; "@" | "Cancelar"; "Salvar obra". Esc não fecha | Com a gaveta ou a página | Não | `src/telas/FormularioDeReferencia.tsx:118` | — |
| ⋯ da obra | Na linha da obra | ⋯ | Esc; clique fora | Sim | Menu | `src/telas/Gaveta.tsx:460`; `src/telas/BibliotecaDaPessoa.tsx:298` | MS |
| Confirmação de apagar a obra | Dentro da linha | ⋯ › "Apagar…" | "Cancelar"; "Apagar a obra". **Esc não fecha** | — | Não | `src/telas/Gaveta.tsx:477`; `src/telas/BibliotecaDaPessoa.tsx:307` | Própria |
| Aba "Biblioteca" da gaveta | Na gaveta | A aba | — | Com a gaveta | Não | `src/telas/BibliotecaNaGaveta.tsx:34` | — |
| Biblioteca da pessoa | Aba do Painel (uma página) | A aba | — | A página | — | `src/telas/BibliotecaDaPessoa.tsx:58` | — |
| "Trazer obras" e "Trazer PDFs" | No lugar do conteúdo | "Trazer…"; soltar arquivos | "Cancelar"; "Trazer N obras"; "Pronto" | Com a página | Não | `src/telas/TrazerObras.tsx:380`; `src/telas/TrazerPdfs.tsx:54` | — |
| Menu "Levar…" (formatos) | Sob o botão | "Levar…" | O botão de novo; Esc só com o foco no botão. **Clique fora não fecha; sem setas** | Não | Menu | `src/telas/LevarObras.tsx:27` | Própria |
| Faixa "N obras deste trabalho mudaram na biblioteca" | Embaixo do cabeçalho | Sozinha, ao abrir o trabalho | Só com a decisão | — | Empurra | `src/telas/TelaDoTrabalho.tsx:1108` | Própria |
| Janela "As obras mudaram na biblioteca" | Meio da tela | "Ver o que mudou" | Esc; clique fora; "Agora não" | A lista; a janela tem no máximo 90 % da altura | Sim | `src/telas/JanelaAsObrasMudaram.tsx:29` | J |

### Exportar

| Peça | Onde aparece | Como abre | Como fecha | Rola? | Tapa o texto? | Código | Base |
|---|---|---|---|---|---|---|---|
| Janela "Exportar" | Meio da tela, 520 px | Alt+X; Arquivo; botão do cabeçalho | Esc; clique fora; "Cancelar"; sozinha ao terminar. Enquanto exporta, nada fecha | O fundo | Sim | `src/telas/JanelaDeExportar.tsx:63` | J |
| Faixa "… salvo em …", com "Abrir" (no programa) e "Fechar aviso" | Embaixo do cabeçalho | Depois de exportar | "Fechar aviso"; a próxima exportação a troca | — | Empurra | `src/telas/TelaDoTrabalho.tsx:1134` | Própria |
| "Salvar como" do Windows | Do sistema | "Salvar…" | Do sistema | — | Sim | `src-tauri` | Não visto daqui |

### Organizar

| Peça | Onde aparece | Como abre | Como fecha | Rola? | Tapa o texto? | Código | Base |
|---|---|---|---|---|---|---|---|
| Painel inicial (abas Trabalhos, Modelos e Biblioteca) | Tela inicial | Abrir o Apud; "Voltar para o início" | — | A página | — | `src/telas/Painel.tsx:66` | — |
| Cartões das pastas e "Nova pasta" | Acima da tabela | — | — | — | — | `src/telas/Painel.tsx:381` | — |
| ⋯ da pasta (Renomear, Desfazer a pasta…) | Cartão da pasta e título da pasta aberta | ⋯ | Esc; clique fora | Sim | Menu | `src/telas/Painel.tsx:381` e `:432` | MS |
| ⋯ do trabalho (Mover para…, Apagar…) | Linha da tabela | ⋯ | Esc; clique fora | Sim | Menu | `src/telas/Painel.tsx:518` | MS |
| "Nova pasta" e "Renomear a pasta" | Meio da tela | "Nova pasta"; ⋯ | Esc; clique fora; "Cancelar" | O fundo | — | `src/telas/Painel.tsx:543` e `:559` (`JanelaDoNome`) | J |
| "Mover para…", "Desfazer a pasta?" e "Apagar o trabalho?" | Meio da tela | ⋯ | Esc; clique fora; "Cancelar" | O fundo | — | `src/telas/JanelasDasPastas.tsx:36`, `:79` e `:133` | J |
| Galeria: ⋯ do modelo (Usar, Editar, Novo a partir deste, Duplicar, Renomear, Mandar, Apagar…) | Cartões dos modelos | ⋯ | Esc; clique fora | Sim | Menu | `src/telas/Galeria.tsx:223` | MS |
| "Novo modelo" | Meio da tela, 620 px | "Novo modelo…"; ⋯ | Esc; clique fora; "Cancelar" | A janela (até 92 % da altura) | — | `src/telas/JanelaDoNovoModelo.tsx:37` | J |
| "Importar o modelo" | Meio da tela | "Importar…"; soltar o arquivo | Esc; clique fora | O fundo | — | `src/telas/JanelaDeImportar.tsx:48` | J |
| "Apagar o modelo?" | Meio da tela | ⋯ › "Apagar…" | Esc; clique fora; "Cancelar" | O fundo | — | `src/telas/JanelasDosModelos.tsx:126` | J |
| "Sobre o Apud" | Meio da tela, 620 px | Link no rodapé do Painel | Esc; clique fora (pelo clique solto); "Fechar" | Sim | — | `src/telas/Sobre.tsx:109` | Própria |
| Barra de menus do trabalho | Cabeçalho do trabalho | Clique; Tab; setas | Esc; clique fora | Cada menu rola | Menu | `src/telas/BarraDeMenus.tsx:14` | Própria (repete o código da MS) |

### O que a tabela mostra

- **As peças comuns:**
  - a `Janela` é usada em cerca de 20 janelas;
  - o `MenuSuspenso`, em 9 menus.
- **Três janelas grandes não usam a `Janela`,** e cada uma tem uma regra diferente para o clique fora:
  - a de configurações não fecha;
  - a troca de norma não fecha (o Esc vale "Manter");
  - o "Sobre" fecha pelo clique solto.
- **Pelo menos 15 janelinhas e menus têm o próprio Esc e o próprio clique fora.**
  - Nos meus caminhos, 5: o ⚙ do bloco, o ⚙ da peça da Abertura, o ⚙ da folha, "Adicionar à abertura" e "Levar…".
  - No editor, mais 10: as janelinhas da citação, da obra no bloco, da referência, do idioma e do termo; a largura da tabela; o menu do tipo; a escolha do tipo; o colado; a fonte da obra.
  - A barra de menus repete o código do `MenuSuspenso`.
- **Os dois painéis da direita (a gaveta e as Opções do bloco) não fecham com Esc;** a janelinha do ⚙ fecha.
- **Não há peça comum de aviso nem de confirmação na linha.** Os avisos têm três formas: a faixa, o aviso flutuante e a frase dentro da peça.
- **O botão X:** a `Janela` não tem; a janelinha do ⚙, o painel e os avisos têm.

---

## 6. B-M8: quem manda, a biblioteca ou a cópia do trabalho

Isto é para o Francisco decidir antes da etapa 3. **Aqui não há recomendação**, só as opções e o que cada uma muda.

### Como é hoje (no código e na tela)

**Os dados:**
- cada `.apud` guarda a **cópia inteira** de cada obra que usa. Assim, o trabalho abre igual em outro computador, e o PDF não depende da biblioteca;
- cada cópia tem uma ligação com a obra da biblioteca: o código da obra e a **revisão** que o trabalho viu (`Referencia.biblioteca = { codigo, revisao }`);
- a biblioteca (`Biblioteca.apudbiblioteca`) guarda a obra com um número de revisão, que sobe a cada mudança.

**O que acontece quando se muda uma obra:**
- **Mudar a obra dentro de um trabalho** (na gaveta, "Editar" › "Salvar obra"):
  - a mudança vai para a biblioteca, e a revisão sobe (`gravarNaBiblioteca`);
  - **a pessoa não vê nada disso** na hora.
- **Mudar a obra na Biblioteca do Painel:** a revisão sobe do mesmo jeito (`mudarNaBiblioteca`). **Nada diz** quais trabalhos vão perguntar.
- **Abrir um trabalho que usa a obra mudada** (foto `faixa-obras-mudaram-1400-claro.png` e `as-obras-mudaram-1400-claro.png`):
  - aparece a faixa "1 obra deste trabalho mudou na biblioteca. Ver o que mudou";
  - a janela mostra, obra por obra, o campo, o antes e o depois ("Páginas: 1-12 → 1-14"), com a caixa já marcada;
  - os botões são três:
    - "Atualizar as marcadas": a cópia do trabalho passa a ser a da biblioteca;
    - "Manter as deste trabalho": a cópia fica, e desde a R0c-3 (B-D2) a biblioteca guarda que este trabalho manteve esta versão, e não pergunta de novo até a obra mudar outra vez;
    - "Agora não": pergunta de novo na próxima abertura.
  - Depois, um aviso diz o que aconteceu: "A obra foi atualizada neste trabalho."
- **Quando a cópia do trabalho é mais nova** (mudada em outro computador, ou quando a biblioteca não abriu), ela passa para a biblioteca ao abrir, sem perguntar.

**O que fica registrado:**
- **no `.apud`:** a cópia e a revisão vista;
- **na biblioteca:** a obra, a revisão e, para cada trabalho que manteve a sua versão, a "origem" (o trabalho, o código e os dados).

### As opções

| Opção | Como funciona | O que muda para a pessoa | Mexe no formato? |
|---|---|---|---|
| **A. Como hoje: a cópia do trabalho manda, e a biblioteca propõe** | A mudança vai para a biblioteca, e cada trabalho pergunta ao abrir | A faixa e a janela continuam (R2b-13). O trabalho entregue nunca muda sem ela decidir | Não |
| **B. A biblioteca manda, sem perguntar** | Ao abrir, a cópia do trabalho passa a ser a da biblioteca, sempre; a cópia fica só para abrir em outro computador | Nenhuma faixa nem janela; a correção de uma obra chega a todos os trabalhos. Um trabalho já entregue pode mudar sem a pessoa perceber (o PDF de amanhã sai diferente do de ontem). Para evitar isso, precisaria de um jeito de "congelar" um trabalho | Para só trocar a regra, não: a ligação e a revisão já existem. Para "congelar" um trabalho, sim: um campo novo no `.apud` (sobe a versão do formato e pede a conversão) |
| **C. O trabalho manda, e a biblioteca é só um catálogo** | Mudar a obra num trabalho não muda a biblioteca nem os outros trabalhos. A biblioteca é de onde se traz uma obra; levar uma correção para ela é uma ação da pessoa ("Atualizar na biblioteca") | Nenhuma faixa nem janela. A correção não se espalha sozinha: quem corrige o DOI num trabalho corrige de novo no outro | O `.apud` não precisa mudar (a ligação pode ficar como "de onde veio"). A biblioteca deixa de usar a revisão e as origens para perguntar; o arquivo pode ficar igual |
| **D. A biblioteca manda, e o trabalho pode fixar uma obra** | Como a B, mas a pessoa pode fixar a versão de uma obra num trabalho (ou o trabalho inteiro, por exemplo depois de entregar). A mudança chega sem janela; o fixado não muda | O aviso vira, por exemplo, uma marca discreta na obra da gaveta ("mudou na biblioteca"), e não uma janela ao abrir. A decisão é só de quem quer fixar | Depende de onde se guarda o "fixado": no `.apud` (um campo na ligação: sobe a versão do formato) ou na biblioteca, como a origem do B-D2 já faz (o `.apud` fica igual; a biblioteca ganha um campo, e sobe a versão dela) |

**Junto da escolha, o Francisco decide também:**
1. se a mudança feita **dentro de um trabalho** vai para a biblioteca (hoje vai sempre, sem aviso);
2. o que acontece com as **obras repetidas** (R2b-10), que em qualquer opção fazem a mesma obra existir duas vezes.

---

## 7. Perguntas para a etapa 3

Decisões que o diagnóstico mostrou e que só o Francisco pode tomar. Cada uma vem com as opções que vejo, sem desenho de tela.

**1. B-M8.** As opções A a D da seção 6, e as duas perguntas que vêm junto.

**2. Apagar uma obra em uso** (R2b-9):
- (a) continuar proibido, com o motivo à vista e o caminho até os trabalhos que a usam;
- (b) permitir, tirando a obra dos trabalhos (as citações ficam marcadas, como na gaveta hoje);
- (c) permitir só na biblioteca: a obra sai da lista da biblioteca, e os trabalhos continuam com a cópia deles;
- (d) uma lixeira de obras, de onde ela volta.

**3. Desfazer e lixeira** para o que se apaga no app:
- hoje o trabalho vai para a Lixeira do Windows;
- a obra e o modelo não têm volta ("não pode ser desfeito");
- a pasta não apaga nada.
- Opções: uma lixeira própria do Apud, para tudo; a Lixeira do Windows onde houver arquivo; ou continuar com a confirmação.

**4. A tela "Trabalhos"** (R2b-22, R2b-24, R2b-25):
- (a) os recentes no alto, de todas as pastas, com a etiqueta da pasta, e as pastas embaixo;
- (b) uma lista só, de todos os trabalhos, com a pasta como coluna ou filtro;
- (c) como hoje, com uma linha de recentes.
- E qual data a lista mostra e usa para ordenar: a última abertura ou a última edição.

**5. As obras repetidas** (R2b-10):
- (a) uma ferramenta "Juntar", que a pessoa usa quando quer, como no Zotero;
- (b) o Apud junta sozinho as quase iguais (as aspas, a caixa das letras), perguntando antes;
- (c) só mostrar que há repetidas.

**6. Uma lista de obras ou três** (R2b-11):
- (a) a mesma lista e as mesmas ações na Biblioteca e na gaveta, com "neste trabalho" como filtro;
- (b) duas listas, uma da biblioteca e uma do trabalho, com as mesmas ações;
- (c) como hoje.

**7. Um controle por escolha** (R2b-1):
- (a) o ⚙ passa a usar as listas do painel (as mesmas opções e nomes);
- (b) o painel e a janela passam a usar os botões do ⚙ onde couberem;
- (c) o ⚙ fica com botões e as mesmas opções do painel, e só o controle muda.

**8. O que o ⚙ de um bloco mostra** (R2b-2):
- só o que é deste tipo de bloco;
- ou também o que é do trabalho todo ("O trabalho todo: Fonte, Tamanho");
- e se "Todos os iguais" continua o padrão.

**9. O aviso de "fora da norma"** (R2b-3):
- (a) a frase de hoje, posta junto do controle mudado;
- (b) uma marca discreta no valor (como o "padrão"), com a frase ao passar o mouse ou no "O que a norma diz";
- (c) só na lista "Fora da norma".
- E quem vê esse aviso: todo mundo, ou só quem pede.

**10. Os nomes:**
- "Desfazer a pasta" × "Apagar a pasta" (R2b-23);
- "Modelo" × "Como citar" para o Vancouver (R2b-5);
- "Levar…" e "Trazer…" × "Exportar…" e "Importar…" (o jeito comum dos programas: N12).

**11. Vários de uma vez** (R2b-12, R2b-27): marcar várias obras e vários trabalhos para levar, mover e apagar. Onde isso vale primeiro.

**12. As preferências do programa** (R2b-30):
- (a) uma janela de preferências;
- (b) como hoje, no menu Arquivo e no Painel;
- (c) o tema só num lugar.

**13. Achar o arquivo exportado** (R2b-18):
- (a) o Apud lembra a pasta e os últimos arquivos de cada trabalho;
- (b) a faixa ganha "Mostrar na pasta";
- (c) como hoje.

**14. Os painéis e as janelinhas com o teclado** (R2b-A3, R2b-4):
- o atalho leva o foco para a peça aberta e o Esc o devolve ao texto;
- ou o foco fica no texto, e há outra tecla para entrar na peça;
- é a troca entre "não tirar a pessoa do texto" e "chegar a tudo pelo teclado".
