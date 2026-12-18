# Estado da V2: R6l (o Editor de modelo)

Modelo: **Sonnet 5.5**, como o prompt pede. Rodou junto com a **R6k-4** (o menu do tamanho, em outra sessão): a barra de ferramentas, `src/modelos/painel.ts` e o `mudarTodos` da `TelaDoTrabalho` são dela, e esta parte não mexeu neles. Quem entrar depois no `main` refaz o PR sobre ele e roda tudo de novo.

## O que mudou
O Editor de modelo era uma tela de antes da reforma: botões `.btn`, faixas de erro e de aviso, a `Janela` antiga e três arquivos de estilo só dele. Agora ele segue o desenho da R4b-6 ("opção A") e usa só as peças do sistema de design.

1. **O alto.** "Modelo: ABNT" com a etiqueta "Editando"; embaixo, "Vem de ABNT · usado em N trabalhos" (o número é um botão que abre uma janelinha com a lista dos trabalhos) ou "ainda não salvo"; à direita, "Descartar" e "Salvar modelo" (os dois ficam apagados enquanto não há nada por salvar).
2. **O índice "Regras do modelo"** (à esquerda, recolhe com o ✕, com o botão da barra e com Alt+E): a busca; o interruptor "Só o que mudou" com o número ao lado; os assuntos com ícone e, em `destaque`, quantas regras mudaram em cada um. Os assuntos: Página e texto (com "Número da página"), Títulos, Abertura, Citações (com "Citação longa"), Ilustrações, Notas, Referências, Depois do texto e Idiomas. Sem as letras "A · módulo" e sem os pontos de "alterado". O assunto "Geral" das Configurações não existe no Editor de modelo.
3. **A coluna da direita** com as regras do elemento escolhido, agora em cartões (`CartaoDeLinhas`), no mesmo jeito das Configurações. A **Prévia** abre no lugar da coluna das regras; a 1360 px ou mais ela leva o índice embora (como na Estrutura), e abaixo disso ela é uma camada e o índice fica como a pessoa deixou.
4. **O pé:** "Texto de exemplo" à esquerda e "N mudanças por salvar" em `destaque` à direita.
5. **Capa, instituição, logo, imagem de fundo, idiomas, "Como citar" e o estilo das referências** viraram cartões e janelas com as peças comuns (`CampoDeTexto`, `Interruptor`, `Janela`, `Janelinha`, `Botao`, `Etiqueta`, `Icone`, `Vazio`, `avisar()`).
6. **"Sair sem salvar?"** é uma `Janela` com três botões: "Voltar ao modelo", "Sair sem salvar" e "Salvar…". "Salvar como modelo…" (no trabalho) e o nome do modelo novo usam a mesma `JanelaDoNome` refeita (`src/telas/trabalhos/JanelasDaTela.tsx`); a `JanelaDoNome` antiga saiu.
7. **O que se fez com o "como no texto"** (um defeito achado aqui, ver abaixo): ele conta como um valor comum no índice, no "Só o que mudou", no "Alterado" e no número de mudanças.
8. **O Ctrl+Z** (R6k-2) continua valendo nas regras do modelo (teste na tela).
9. **O painel das regras (`PainelCompleto`)** perdeu as abas: cada aba virou um cartão. Isso vale também para a gaveta "Opções do bloco" que ainda existe para o Editor de modelo.

## Os assuntos do índice, antes e depois
Nenhuma configuração se perdeu nem entrou. Um teste (`src/telas/editor-de-modelo-configuracoes.test.ts`) lista as regras que o editor mostra para a ABNT e para a APA e compara com a lista tirada do editor **antigo** (`editor-de-modelo-configuracoes-antes.json`, 1020 entradas em cada modelo): as duas listas são iguais.

## O que a sessão decidiu sozinha
- **Os ícones dos assuntos** reaproveitam os que já existem nas Configurações; "Depois do texto" usa `apendice` e "Idiomas" usa `glossario`. Nenhum ícone novo. **Para o Francisco aprovar** (ou trocar).
- **A etiqueta "Editando"** usa o tom `pasta-azul` da `Etiqueta`; nenhuma peça nova entrou.
- **O índice e a Estrutura guardam a mesma preferência** (`estruturaRecolhida`): recolher um recolhe o outro. É o mesmo casco de gaveta (`GavetaDaMoldura`).
- **A tira da direita** passou de "Regras do modelo" para **"Regras do elemento"**: o botão do índice já se chama "Regras do modelo", e dois botões com o mesmo nome confundiam o leitor de tela (teste novo).
- **A 1000 px o índice começa recolhido** (as três colunas não cabem) e abre "por cima".
- **Pendência 37(f):** o Editor de modelo **não** passa para a página do bloco; fica com a coluna da direita (decisão do prompt).
- As **regras do espaçamento dos cartões** (`.pc-linhas`: `--esp-16`) e os cartões de "Imagem de fundo" (sem título repetido) foram acertados nas fotos.
- Texto das mensagens ao salvar ("Modelo salvo (revisão N)…", "O modelo “X” foi criado em Seus modelos…") ficou como era.
- O nome do modelo é limpo (`trim` e espaços repetidos viram um só).
- Sobras de CSS sem uso e nomeadas no prompt saíram: `.faixa-erro` e `.faixa-ok`.

## Defeitos achados e corrigidos (cada um com teste escrito antes)
1. **"Como no texto" não acendia nada.** O painel resolve o "como no texto" para o valor do Texto e dizia que a regra vinha do modelo, então o índice, o "Alterado", o "Só o que mudou" e a conta não viam a mudança. Corrigido em `src/editor/como-no-texto-do-modelo.ts` (sem mexer no `painel.ts` da R6k-4). Teste: `como-no-texto-do-modelo.test.tsx`.
2. **A janela de trocar o estilo de citação não fechava com Esc.** O foco apontava para um campo desligado enquanto o catálogo carregava. Teste: `controles-do-modelo.test.tsx`.
3. **Dois botões com o nome "Regras do modelo"** (acima). Teste: `editor-de-modelo-na-tela.test.tsx`.
4. **"Sair sem salvar?" aparecia com o corpo vazio** (a frase ficava no pé). Agora a frase é o corpo.

## Os testes
- `npx tsc -p tsconfig.node.json` sem erros; `npx vitest run`: 441 arquivos, 6101 testes passam (2 pulados, como antes).
- Novos: `editor-de-modelo-configuracoes.test.ts` (a contagem, ABNT e APA), `editor-de-modelo-na-tela.test.tsx` (13 testes da tela montada: o alto, "usado em N trabalhos", assuntos e ícones, as contagens, "Só o que mudou", a busca, recolher o índice, nomes únicos, "Descartar", Ctrl+Z, as janelas de sair e de salvar, o índice a 1000 px e a 1500 px), `controles-do-modelo.test.tsx` (11), `como-no-texto-do-modelo.test.tsx`, `editor-de-modelo-sem-pecas-antigas.test.ts` (nada de `.btn`, `.faixa-*`, `Janela` antiga, `JanelaDoNome` antiga ou ícones de `src/editor/icones` no Editor de modelo), mais as listas do `estilo-das-pecas.test.ts` (o `editor-de-modelo.css` entra em `TELAS_REFEITAS`) e do teste de esperas.
- PDF, Word e Markdown: os gabaritos não mudaram (o `conferir-tudo` roda todos).

## Conferido no Chrome
Nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, sem erros no console. Fotos a 2× em `/mnt/project-files/R6l-fotos/` (`antes-*` e `depois-*`: índice e regras, "Só o que mudou", Prévia, o índice por cima a 1000 px, e a janela "Salvar como modelo…"). Comparação com o `main` (outro servidor, 24 pares: Trabalhos, Modelos, Novo trabalho, trabalho aberto, menu do modelo, "Salvar como modelo…", × 2 temas × 2 larguras): **pixel a pixel igual**, menos a janela "Salvar como modelo…", que agora é a `Janela` e o `Interruptor` (esperado).

## O que ficou (para a R6m e a R6n)
- A `Janela` antiga (`src/telas/Janela.tsx`) e o `.btn` continuam em outras telas (cronograma, remissivas, conferência, contagem): R6m.
- `src/estilo/notas-e-fora-da-norma.css` (ex-`editor-de-modelo-paineis.css`): `.pc-nota` e `.pc-fora` (com as cores de antes, ainda usadas pelas Configurações) e `.fora-*` (a lista de "Fora da norma" do trabalho).
- CSS sem nenhum uso no código: `.gl-*` e `.janela-do-novo-modelo` (`modelos-importar-exportar.css`): a R6n tira. `.janela-do-nome*` (`painel-trabalhos-e-modelos.css`) é usada ainda pelo cronograma e pelas remissivas.
- O `PainelDoCursor` (a gaveta "Opções do bloco") continua para o Editor de modelo, agora com cartões em vez de abas.

## A conferir no Windows
1. Abra a tela Modelos, escolha "Novo modelo" a partir da APA e dê um nome. O Editor de modelo abre com "Modelo: …", "Editando" e "Vem de APA".
2. Mude duas coisas (por exemplo, o recuo da citação longa e o alinhamento do parágrafo). O pé diz "2 mudanças por salvar" e os dois assuntos mostram o número em azul.
3. Ligue "Só o que mudou": o índice mostra só os assuntos mudados.
4. Aperte Ctrl+Z: uma das mudanças volta e o pé diz "1 mudança por salvar".
5. Clique em "Salvar modelo". Depois abra um trabalho que usa o modelo e confira que a mudança está lá (o aviso "O modelo mudou" aparece nos trabalhos que já o usavam).
6. De passagem: com a janela estreita (1000 px), o índice começa fechado e abre pelo botão da barra.
