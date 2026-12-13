# Estado da V2: R2b (o diagnóstico da UX: configurar, trazer e levar obras, exportar e organizar)

Modelo: **Opus**. É a segunda parte da etapa 2 da reforma de UX e UI (o diagnóstico), na rodada 1. Correu ao mesmo tempo que a R2a (começar, escrever, citar e montar a Abertura), noutra sessão. Partiu do `main` com a R0d-5 (PR #199). **Esta parte não muda o código:** só escreve um relatório e tira fotos.

## O que entrou
- **O relatório `documentos/diagnostico/R2b-configurar-obras-exportar-organizar.md`**, com sete seções:
  1. como foi feito;
  2. um capítulo por caminho, com o caminho de hoje, o que funciona bem e os problemas;
  3. as tarefas medidas;
  4. a acessibilidade;
  5. a tabela das peças;
  6. o B-M8;
  7. as perguntas para a etapa 3.
- **Os problemas:** 30 de uso (R2b-1 a R2b-30) e 7 de acessibilidade (R2b-A1 a R2b-A7).
  - Cada um diz onde, o que acontece, as conferências que fere, quem viu, a causa com o arquivo, onde mais aparece e o peso.
  - **Os dois de peso alto:**
    - o Painel esconde os trabalhos das pastas e não tem os recentes (R2b-22);
    - o Alt+F, o Alt+O e o Alt+R abrem a peça, mas o foco fica no texto, e quem usa o teclado não chega a ela (R2b-A3).
- **As notas do Francisco:**
  - **confirmadas:** a N4 (as obras repetidas: 24 títulos duas vezes nas 106 obras de teste), a N5 (apagar uma obra em uso), a N7 (os recentes), a N8, a N9, a N10 e a N14;
  - **não confirmada ao pé da letra:** a N6. Dá para excluir a pasta, mas a opção se chama "Desfazer a pasta…";
  - **as das duas partes** (N13, N15, N16, N17 e N18): o que os quatro caminhos mostram delas está na seção 2.5.
- **As percepções:**
  - a P7 e a P8 estão resolvidas: a moldura não rola, e a janelinha perto do pé abre para cima;
  - a P10 continua: o modelo só mostra ABNT e APA, e o Vancouver mora em "Como citar";
  - a P18 e a P20 estão confirmadas.
- **Os itens da revisão do motor:**
  - os volumes iguais na lista "Trazer obras": confirmado (R2b-14);
  - o "Para o Pandoc", que some sem citação: confirmado (R2b-20);
  - o aviso "falta o dia e o mês" pelo primeiro autor não foi visto nesta parte: ele aparece ao citar, no caminho da R2a.
- **O B-M8 (quem manda, a biblioteca ou a cópia do trabalho):**
  - o que a pessoa vê hoje;
  - quatro opções, com o efeito de cada uma no formato dos arquivos;
  - **sem decidir**.
- **As fotos:** 45, em `documentos/diagnostico/fotos/R2b/`. São só os três trabalhos de teste de `testes/artigos/` e as obras deles; nenhum trabalho do Francisco.
- **Os outros documentos:**
  - **o plano:** a etapa 2 entrou no item 17, com a tabela das rodadas (a R2b feita; a R2a e a R2c sem data);
  - **o guia dos documentos:** a pasta `diagnostico/` entrou em `documentos/LEIA-ME.md`;
  - **as pendências não mudaram:** elas e o marco ficam com a R2a, e os problemas do diagnóstico não entram nelas.

## Como foi feita
- **A prévia do navegador** (`npm run dev`) num Chrome de verdade, pelo Playwright. O axe-core verificou a acessibilidade, nas regras A e AA do WCAG 2.0 a 2.2. Os dois ficaram numa pasta temporária, fora do projeto.
- **Os trabalhos de teste** entraram na memória do navegador: os três de `testes/artigos/` e as obras deles, uma biblioteca de 106 obras.
- **Para trazer obras,** usei um `.bib` e um `.ris` feitos para a parte; eles não ficaram no repositório.
- **As telas olhadas:** nos dois temas, a 1400 e a 1000 px, com a árvore de acessibilidade do Chrome e o teclado.
- **A tabela das peças** saiu da leitura do código, por um agente que só leu.
- **Um tropeço do método, que não é defeito do Apud:**
  - gravar as fotos dentro da pasta do projeto, com a prévia aberta, fazia a prévia recarregar a página. O app parecia voltar sozinho ao Painel depois de exportar;
  - passei a gravar as fotos fora e copiá-las no fim;
  - de novo, o PDF e o Word exportaram em menos de 2 segundos.
- **Do arquivo de teste, e não do Apud:** as quatro citações "(referência apagada)" do artigo da Univali citam obras que não estão nele.

## Decisões do Claude
- **Os pesos são propostas.** O alto ficou só com o que acontece a cada abertura do Apud (R2b-22) ou trava uma tarefa comum para quem usa o teclado (R2b-A3).
- **Os problemas que só a R2a vê** entram como "visto de passagem": a Abertura, as barras da tabela e da figura e o nome das citações no leitor de tela.
- **As causas citam o arquivo e a linha** do `main` de 13/12/2026. Elas servem para achar o lugar, e não para propor a correção.

## O que não deu para ver daqui
- a janela "Salvar como" e a "Abrir" do Windows;
- o botão "Abrir" depois de exportar, que só existe no programa;
- a Lixeira do Windows;
- o .docx no Word;
- as fontes do Windows;
- um leitor de tela de verdade (NVDA ou Narrador).

Nas tarefas medidas, esses passos estão contados como o mínimo provável e marcados com "(Windows)".

## O que o Francisco confere
Só o relatório: ler e responder, antes da etapa 3, ao B-M8 (seção 6) e às 14 perguntas (seção 7). Nada para conferir no Windows.

## O que vem depois
- **A R2a,** se ainda não entrou.
- **Depois, a R2c:** junta os dois relatórios num mapa só.
