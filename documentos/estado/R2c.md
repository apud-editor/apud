# Estado da V2: R2c (o diagnóstico: o mapa)

Modelo: **Fable**, escolha do Francisco em 13/12/2026, porque esta parte junta tudo e acha as causas comuns. (O `CLAUDE.md` fala só de Opus e Sonnet; esta parte não muda essa regra.) É a terceira e última parte da etapa 2 da reforma de UX e UI, o diagnóstico; rodou sozinha, na rodada 2, com a R2a e a R2b já no `main`.

**Nenhuma linha de código mudou.** Nada em `src/`, `src-tauri/`, `modelos/` ou `testes/`, nenhuma dependência nova e nenhuma foto nova. O PDF, o Word, o Markdown e o formato dos arquivos ficam como estavam.

## O que entrou
- **`documentos/diagnostico/mapa.md` (novo), o mapa.** Junta os dois relatórios, as 18 notas do Francisco de 13/12/2026 e a passada no Windows em **77 itens** (M-1 a M-77), em oito capítulos, um por caminho. Cada item diz de onde veio, o que acontece (com a foto da R2a ou da R2b), as conferências que fere, quem viu, a causa comum, o peso proposto e para onde vai. O mapa tem ainda:
  - **em poucas linhas:** os 14 itens de peso alto e as quatro causas que mais pesam;
  - **as onze causas comuns** (A a K), cada uma com os itens que explica;
  - **o que funciona bem e deve ficar,** das duas partes e do Windows;
  - **a acessibilidade,** junta e sem repetição;
  - **a linha de base das tarefas T1 a T8,** com o que a passada no Windows viu e uma coluna em branco para o Francisco (etapa 6);
  - **25 perguntas para a etapa 3,** com as opções: as 13 da R2a e as 14 da R2b juntas, as que o Windows mostrou, os esqueletos, o B-M8 e as regras 8 e 9;
  - **o que ficou de fora,** com o porquê;
  - **as notas e as percepções, uma por uma,** com os itens do mapa.
- **`documentos/diagnostico/pecas.md` (novo), o inventário das peças.** Uma tabela só, de 100 linhas: toda janela, janelinha, menu, barra, coluna, cartão e aviso, com onde aparece, como abre, como fecha, se rola, se tapa o texto, o arquivo e a base. No fim, a conta: 30 usam uma peça comum (23 a `Janela`, 7 o `MenuSuspenso`), 7 são do Windows e 63 são feitas à mão; 7 jeitos de abrir, 12 de fechar e 7 de rolar.
- **As regras 8 e 9, como proposta** (mapa, seção 9): a conferência 8 (a tela se explica sozinha) aparece em 46 dos 77 itens, e a 9 (o caminho acompanha quem escreve), em 30; 35 itens não ferem nenhuma das sete regras da costura, só a 8 ou a 9. **O documento da reforma não mudou.**
- **Os outros documentos:**
  - `documentos/plano-v2.md`, item 17: a R2c feita, a etapa 2 inteira, e a frase do roteiro do Francisco na etapa 6;
  - `documentos/pendencias.md`: uma linha em "Depois da V2", item 8 (o diagnóstico conferiu o que a revisão do motor deixou para a reforma); o item 15 de "Sem parte ainda" (a entrada de título vazia no Word); e, em "Ver no uso", as duas linhas da R0d-4 dizem agora o que se confirmou;
  - `documentos/LEIA-ME.md`: o mapa e o inventário na linha da pasta `diagnostico/`.

## A passada no Windows, em resumo
Feita em 13/12/2026, das 18h15 às 18h20, pelo Claude do Projeto, no Apud instalado no Windows do Francisco (tela de 1920 × 1128, janela maximizada, tema claro), só com trabalhos de teste. Conferiu o que a R2a e a R2b marcaram como "não visto daqui". As fotos ficaram só na conversa do Projeto: não há fotos desses itens no repositório. O resultado chegou a esta parte no prompt, e eu não o refiz.

**O que foi conferido:** as janelas do sistema (abrir, salvar, trazer obras), a pasta dos trabalhos no Explorador, o Esc do ⚙, o arrastar com o mouse de verdade, o Painel com pastas, um trabalho antigo com o modelo mudado, as faixas depois de exportar, apagar um trabalho e a Lixeira, o assistente, a Prévia, as fontes e o .docx no Word.

**O que se achou** (dez achados; entre parênteses, o item do mapa):
- W-1: as janelas do Windows abrem pequenas, no canto da tela (M-8);
- W-2: o filtro do "A partir de um arquivo…" se chama "Arquivos personalizados" (M-6);
- W-3: a pasta dos trabalhos mistura os trabalhos, a biblioteca, os modelos, as cópias de segurança e as exportações (M-58);
- W-4: o Esc não fecha o ⚙ com o cursor no texto, **confirmado**; e a janelinha tapa o próprio parágrafo (M-39, M-42);
- W-5: ao arrastar um bloco, a rolagem automática corre rápido demais (M-12);
- W-6: ao sair de um trabalho que está numa pasta, o Painel volta para "Seus trabalhos" (M-59);
- W-7: a etiqueta "Modelo novo" e a faixa "O modelo mudou" (M-67);
- W-8: duas faixas empurram o texto para baixo (M-54, M-55);
- W-9: depois de apagar um trabalho, nada avisa nem desfaz (M-68);
- W-10: no assistente, o passo 2 abre rolado (M-9);
- e o texto que pula quando a Prévia abre, **confirmado** (M-16).

**O que funciona no Windows:** as fontes, os acentos e as aspas na Prévia; o .docx no Word (o verificador de acessibilidade só aponta os endereços da lista, e o idioma vem certo); os nomes das janelas de salvar e de trazer; a janela Exportar; abrir um trabalho de 7.816 palavras em cerca de 2 segundos; e a Lixeira (conferida pelo Francisco).

**Fora da UX:** a entrada de título vazia no painel de navegação do Word, no .docx da revista em APA. Foi para as pendências ("Sem parte ainda", item 15).

**Não visto nem no Windows:** o movimento reduzido, um leitor de tela de verdade, a janela a 1000 px e o instalador.

## Como foi feito
- Li os dois relatórios inteiros, o documento da reforma, os registros da R2a e da R2b, a linha da etapa 2 no plano e as pendências.
- **Nada se perde na junção:** um pequeno programa, rodado fora do repositório, conferiu que todo código de origem aparece no "Veio de" de algum item: os 31 e os 13 da R2a, os 30 e os 7 da R2b, os 10 do Windows e as 18 notas. O mesmo programa contou os pesos, as conferências e os itens de cada causa (os números do mapa são os dele) e conferiu que toda foto citada existe.
- **O inventário das peças:** juntei as duas tabelas e procurei no código onde a `Janela`, o `MenuSuspenso` e as janelas do sistema são usados (`src/telas/`, `src/editor/` e `src-tauri/src/lib.rs`). Isso mostrou 14 peças que as duas partes não tinham aberto; estão na tabela com a marca "código", e o comportamento escrito para elas é o da base.
- **Não abri o app nesta parte:** as fotos e as descrições dos dois relatórios bastaram, e a regra era não repetir o diagnóstico.

## Decisões do Claude
- **Os códigos novos:** M-1 a M-77, na ordem dos oito caminhos; os de acessibilidade que não cabiam num caminho ficam no fim (M-69 a M-77). As causas da R2a (C1 a C6) viraram letras (A a K), para não confundir com as conferências.
- **O que juntei:** os problemas que as duas partes viram do mesmo jeito viraram um item só (a aba da gaveta, o texto que pula, o Esc e o foco do ⚙, as faixas). Os achados do Windows entraram no item do mesmo problema, quando havia, ou ganharam um item.
- **Os pesos:** mantive os das duas partes, com duas mudanças e duas ressalvas, ditas no item:
  - as faixas que empurram o texto (M-55) subiram de baixo para médio: a R2b e o Windows viram a mesma coisa em lugares diferentes, e elas se empilham;
  - a aba da gaveta (M-77) ficou baixo (a R2a propôs médio, e a R2b, baixo);
  - o aviso de "fora da norma" (M-38) e apagar uma obra em uso (M-45) ficaram em médio, mais baixo do que uma nota do Francisco pode sugerir; o item diz por quê e quando sobe.
- **As correções pequenas antes da etapa 3:** propus 15, só defeitos claros que não dependem da estrutura nova (a lista está na pergunta 1 do mapa). É proposta: o Francisco diz quais entram.
- **Para onde vão os itens das peças comuns** (a causa A): o prompt dá quatro destinos; pus "etapa 3" (a regra de comportamento) e disse que as peças comuns nascem na etapa 5.
- **Uma pergunta nova, que nenhuma das duas partes fez:** se a coluna do texto se mexe quando uma coluna abre (pergunta 11). É a causa G, e ficaria sem pergunta.
- **Em "Ver no uso",** mexi só nas duas linhas da R0d-4 que o diagnóstico e o Windows confirmaram, para dizerem o que se sabe hoje. Os problemas do mapa não viraram pendências.
- **As causas prováveis no código** (as janelas do Windows sem a janela do Apud como dona; o filtro "Arquivos personalizados"; o título vazio no Word) estão escritas como "a conferir": li o código, mas não testei.

## Conferido daqui
- O programa de conferência acima (as origens, as contas e as fotos).
- `npm run conferir-tudo` antes do PR (nada de código mudou).
- Nenhuma tela nova ou mexida: não há o que conferir no Chrome.

## O que o Francisco confere
Nada no Windows. Ler o mapa no Projeto, de preferência pelas seções 1 (em poucas linhas), 2 (as causas) e 7 (as perguntas), e decidir, antes da etapa 3:
1. os pesos (os 14 altos e os que ele subiria ou desceria);
2. quais das 15 correções pequenas entram antes da etapa 3 (pergunta 1);
3. o B-M8 (pergunta 5) e os esqueletos (pergunta 2);
4. as outras perguntas da seção 7;
5. se as conferências 8 e 9 viram regras 8 e 9 no documento da reforma (pergunta 25).

## O que ficou
- **A decisão das prioridades,** com o Francisco, no Projeto.
- **A etapa 3,** a reforma da UX, depois dela.
- **O roteiro do Francisco** (as tarefas T1 a T8), na etapa 6, com os colegas.
- **O que ninguém viu:** o movimento reduzido, um leitor de tela de verdade, a janela a 1000 px no Windows e o instalador (mapa, seção 8).
