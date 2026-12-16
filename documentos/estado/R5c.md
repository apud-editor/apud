# Estado da V2: R5c (dividir o estilo por peça)

Modelo: **Sonnet**, como a parte pede (arrumação do CSS, sem mudar o que a tela mostra, mais documentação). É a primeira parte de código da etapa 5, o sistema de design; roda sozinha. As partes seguintes (R5d, o tema novo; R5e-1 e R5e-2, as peças comuns) mexem nos arquivos que esta parte cria, por isso só começam depois que esta entrar no `main`.

**Nada muda no que a tela mostra.** O estilo do app inteiro, que morava todo em `src/App.css` (8.179 linhas), foi dividido em 38 arquivos menores, um por peça ou por tela, dentro de `src/estilo/`. Nenhum seletor, propriedade ou valor foi reescrito, juntado ou apagado: as regras só mudaram de arquivo, na mesma ordem de antes.

## Por que esta parte existe
A etapa 6 vai refazer a cara do Apud tela por tela, e precisa achar e trocar o estilo de uma peça sem mexer nas outras. Um arquivo de 8.179 linhas não dá: esta parte divide o `App.css`, sem mudar nenhuma regra, para que a etapa 6 comece de um CSS organizado.

## Como a divisão foi feita
O `App.css` tinha comentários de seção marcando o começo de cada peça. Eles foram usados como pontos de corte: cada um dos 38 arquivos novos é um **trecho contínuo** do arquivo antigo (um intervalo de linhas), copiado sem alterar um caractere. Como os trechos são contínuos e cobrem o arquivo inteiro, uma vez só cada um, a concatenação deles na ordem de antes reproduz o `App.css` original **byte a byte** — não há risco de trocar a ordem de nenhuma regra.

Quando uma peça tinha trechos em dois pontos distantes do arquivo (uma correção de uma parte anterior, como as da R0 e da R2, que ficava no fim do arquivo para ganhar de uma regra de cima), os dois trechos foram guardados em dois arquivos, para não arriscar trocar a ordem com outra peça no meio. É o caso de `abertura-em-blocos.css` (a Abertura por dentro) e de `abertura-recolhida.css` (que inclui correções e acréscimos de partes depois, como a errata, a folha de aprovação e a tabela), por exemplo: nomes diferentes para trechos que, por ordem, não podiam virar um arquivo só.

### Os 38 arquivos de `src/estilo/`

| Arquivo | Linhas do `App.css` antigo | O que guarda |
| --- | --- | --- |
| `base.css` | 1–113 | A página travada (`html`, `body`), os campos de texto, o foco e a estrutura geral da tela (`.tela`, `.topo`, `.area`, `.colunas`). |
| `editor-barra-superior.css` | 114–367 | A barra de ferramentas do editor, os botões `.fb`, a pílula do tipo do bloco, a lista de tipos, "Transformar em…", os avisos de exceção e de idioma, a coluna de ícones e os controles genéricos (`.btn`, `.seletor`, `.divisor`). |
| `estrutura-barra-esquerda.css` | 368–799 | A coluna Estrutura (a barra da esquerda), o texto do editor, o tipo do bloco na margem, a quebra de página, o Espaço entre blocos, os títulos automáticos, o texto de ajuda nos blocos vazios e a barra "/". |
| `topo-e-painel-do-trabalho.css` | 800–993 | O topo da tela do trabalho e o Painel. |
| `telas-vazias-e-sobre.css` | 994–1084 | As telas vazias (o favo apagado com a abelha), o crédito do citeproc-js e a janela "Sobre o Apud". |
| `exportacao-e-previa.css` | 1085–1232 | A Exportação e a Prévia do PDF (as páginas em SVG e as regras que o Typst manda dentro delas). |
| `marcas-no-texto.css` | 1233–1285 | O termo do índice remissivo, o trecho em outro idioma, a citação no texto, a citação com aviso e a citação que aponta para uma referência que não existe mais. |
| `norma-e-fonte.css` | 1286–1327 | A escolha da norma (ABNT \| APA) no topo do editor e a fonte e o tamanho do trabalho nas Configurações. |
| `lista-de-referencias-no-texto.css` | 1328–1432 | O bloco da Lista de referências dentro do texto e as marcas de uma obra sem citação. |
| `gaveta-de-referencias.css` | 1433–1865 | A gaveta lateral Referências inteira: a busca e a ordem, a busca por DOI, a lista da busca por título, a lista de fontes, a aba Biblioteca da gaveta, o cartão da citação ao passar o mouse e a nota do apud. |
| `formulario-de-fonte.css` | 1866–2194 | O formulário de uma fonte: os campos raros, o tipo de obra, o rótulo do campo aberto pelo "+" e o que a obra tem que o tipo não mostra. |
| `escolhas-do-autor.css` | 2195–2269 | As Escolhas do autor e a faixa de avisos sobre o texto. |
| `janela-da-citacao.css` | 2270–2469 | A janela da citação ("@") e a obra original do apud cadastrada. |
| `citacao-longa-nota-figura-tabela.css` | 2470–2806 | A citação longa, a nota de rodapé, a figura e a tabela no editor (fase 3, parte 3). |
| `configuracoes-do-trabalho.css` | 2807–3214 | O assistente de "Novo trabalho" e a janela de Configurações do trabalho. |
| `abertura-em-blocos.css` | 3215–3490 | A Abertura em blocos (etapa 3, parte 3a). |
| `capa-e-folha-de-rosto.css` | 3491–3824 | A capa, a folha de rosto e a página de título, em faixas (topo, meio, pé). |
| `dados-do-trabalho.css` | 3825–4148 | As peças de vários campos (afiliação, nota do autor), a ficha catalográfica, Configurações › Dados e o seletor de tema. |
| `cabecalho-do-editor.css` | 4149–4342 | O cabeçalho do editor em dois andares, a barra de menus e os controles da janela (sem a barra do Windows). |
| `citar-no-texto.css` | 4343–4419 | O "@" rápido (a lista de obras embaixo do cursor) e a citação escrita à mão que o Apud reconheceu. |
| `janela-de-citar.css` | 4420–4923 | A janela completa de citar (parte 3i): as seções, as listas de obras e o texto livre antes e depois da obra. |
| `como-entra-no-texto.css` | 4924–5027 | A linha "Como entra no texto" (as formas da citação de uma obra só). |
| `bloco-ajustes.css` | 5028–5168 | O ⚙ na margem do bloco, a janelinha de ajustes e o selo "só este" / "fora da norma". |
| `painel-de-fonte-e-estilo.css` | 5169–5374 | "O trabalho todo" (a fonte e o tamanho) no painel de ajustes do bloco. |
| `opcoes-do-bloco.css` | 5375–5641 | O quadro de valores da barra, o contorno do bloco, a alça de arrastar e o painel completo das opções do bloco. |
| `editor-de-modelo-paineis.css` | 5642–5859 | Os painéis do Editor de modelo: o grupo Notas, a aba sem título e a lista com o "padrão" / "fora da norma". |
| `partes-do-trabalho.css` | 5860–6048 | As partes do trabalho no editor: o divisor do apêndice e do anexo, o termo e a definição do glossário e as listas de ilustrações, de tabelas e de referência cruzada. |
| `abertura-recolhida.css` | 6049–6698 | A Abertura recolhida numa linha só, a errata, as listas de siglas e de símbolos, a folha de aprovação, o título repetido, as afiliações e a tabela (a divisa das colunas, a largura e o "fio embaixo"). |
| `painel-trabalhos-e-modelos.css` | 6699–7037 | As abas do Painel (Trabalhos \| Modelos), a galeria de modelos e a tela Trabalhos (as pastas, a lista e o "⋯"). |
| `modelos-importar-exportar.css` | 7038–7312 | Mandar e importar modelos e a janela "o modelo mudou". |
| `editor-de-modelo-capa.css` | 7313–7605 | O Editor de modelo: o cabeçalho, o nome/curso/cidade/logo da instituição e a imagem de fundo da página. |
| `biblioteca.css` | 7606–7736 | A aba Biblioteca da tela inicial e a referência da obra no texto (sem moldura de bloco de lista). |
| `trazer-e-levar-obras.css` | 7737–7852 | Trazer e levar obras entre o trabalho e a biblioteca (parte 5f-4b). |
| `cronograma-e-indice.css` | 7853–7900 | A janela do Cronograma e a das Remissivas do índice. |
| `editor-de-modelo-idiomas-e-exportar.css` | 7901–7963 | A tabela de um idioma no Editor de modelo e a janela Exportar. |
| `importar-colar.css` | 7964–8051 | O aviso do colar ("Ver o que não veio") e as sugestões a confirmar. |
| `barra-de-status.css` | 8052–8152 | A barra de status, a janela da contagem por parte e o modo foco. |
| `ajuda.css` | 8153–8179 | O "?" pequeno das explicações longas. |

`src/estilo/indice.css` importa os 38 arquivos acima, com `@import`, exatamente nessa ordem — a mesma em que os trechos apareciam no `App.css` antigo. `src/main.tsx` passou a importar `./estilo/indice.css` no lugar de `./App.css`.

## A prova de que a tela sai igual
1. **O CSS montado, comparado byte a byte.** Antes de mexer, rodei `npm run build` e guardei o `.css` que saiu em `dist/assets/`. Depois da divisão, rodei de nenhuma outra forma a não ser `npm run build` de novo: o arquivo saiu com o **mesmo nome de hash** (`index-CZF-Qi2o.css`) e o `diff` entre os dois arquivos deu vazio — `sha256sum` confirma: os dois têm o mesmo hash (`9b5cdd18…`). Como o nome do arquivo final carrega um hash do conteúdo, isso já bastaria; o `diff` e o `sha256sum` foram a conferência extra.
2. **A concatenação dos 38 arquivos, comparada com o `App.css` de antes.** Um script conferiu, linha a linha, que os 38 trechos, colados na ordem do índice, reproduzem o `App.css` original sem nenhuma diferença (nenhuma regra a mais, a menos ou fora de ordem).
3. **Os testes que liam o `App.css`** (listados abaixo) passam a chamar `lerOEstilo()`, de `src/estilo/ler-o-estilo.ts`, que lê `indice.css` e concatena os 38 arquivos na mesma ordem — e continuam a testar exatamente o que testavam antes.

## O helper `lerOEstilo()` e o teste do índice
- `src/estilo/ler-o-estilo.ts` exporta `nomesDoIndice()` (os nomes na ordem que `indice.css` importa, lidos do próprio arquivo) e `lerOEstilo()` (o texto de todos eles, concatenado nessa ordem).
- `src/estilo/indice.test.ts` é o teste novo pedido pela parte: confere que todo arquivo `.css` de `src/estilo/` está no índice, uma vez só (um arquivo esquecido fora do índice sumiria da tela sem nenhum erro).
- `src/tema/tema.test.ts` (as cores só nas variáveis do tema, as medidas só nas variáveis nomeadas, a moldura parada) passou a ler `lerOEstilo()` no lugar do `App.css`; os testes continuam os mesmos, agora olhando para todos os 38 arquivos juntos.

## Os arquivos que citavam o `App.css` pelo nome
Os 15 arquivos de código e de teste que liam ou citavam `App.css` (conferidos de novo no começo desta parte, com `grep -rl "App\.css" src scripts testes`) foram atualizados:
- **Os testes** (`src/tema/tema.test.ts`, `src/editor/barras-do-bloco.test.ts`, `src/editor/texto-guia-sobre-o-texto.test.ts`, `src/citacoes/notas.test.ts` e, em `src/telas/`, `barra-de-status.test.tsx`, `titulo-repetido-selecionado.test.ts`, `apagar-trabalho.test.tsx`, `previa-automatica.test.ts`, `tabela-da-abertura-css.test.ts` e `menu-de-adicionar-cabe.test.tsx`) passaram a chamar `lerOEstilo()` no lugar de `readFileSync("src/App.css", …)`.
- **Os comentários** em `src/conversor/motor.ts`, `src/editor/destaque.ts`, `src/editor/extensoes.ts` e `src/editor/idioma-do-trecho.ts` passaram a citar o arquivo novo em que a regra ficou (`src/estilo/exportacao-e-previa.css` e `src/estilo/marcas-no-texto.css`, achados pelo nome da classe).
- **`src/main.tsx`** importa `./estilo/indice.css` no lugar de `./App.css`.

## O que foi testado
- `npx vitest run`: os 344 arquivos de teste passam (5.115 testes, 2 pulados), os mesmos números de antes da divisão.
- `npx tsc -p tsconfig.node.json`: sem erros.
- `npm run build`: o CSS montado saiu idêntico, byte a byte, ao de antes (ver "A prova de que a tela sai igual").
- **Num Chrome de verdade** (`npm run dev`), nos dois temas (claro e escuro, por `prefers-color-scheme`), a 1400 e a 1000 px, com e sem movimento reduzido, sem nenhum erro no console: a tela Trabalhos; um trabalho novo (TCC em ABNT) com a Abertura aberta (capa e folha de rosto preenchidas); uma tabela inserida no texto; uma obra cadastrada e citada (a janelinha da citação com "Como entra no texto"); a gaveta de Referências com a obra cadastrada; a Prévia do PDF (a capa com o nome do autor e o título, a folha branca nos dois temas); e a janela "Configurações do trabalho" (a coluna de assuntos a 1400 px e o seletor "Mais usadas" a 1000 px).

## Para o Francisco
**Nada muda na tela.** Esta parte só arruma o arquivo de estilo por dentro; não há nada para testar no Windows.

A próxima parte é a **R5d** (o tema novo e o documento do sistema de design, trazendo as decisões da R5a e da R5b para o repositório). O prompt dela está em `apud-documentos/prompts/prompt-v2-etapa-R5d.md`.
