# Estado da V2: R6b (o texto e os blocos)

Modelo: **Sonnet**, como o prompt pediu. Trilha A, depois da R6a; rodou junto com a R6f (a segunda a entrar no `main` refaz a sua em cima do `main` e roda tudo de novo). **A próxima da trilha:** R6c (a Abertura, a tabela e as figuras).

## O que mudou
O texto do trabalho e o que mora junto dele (os blocos, a "/", o Inserir, a citação e a nota) foram refeitos com o sistema de design. O estilo novo está em `src/estilo/texto-do-editor.css` (na lista de telas refeitas do `src/pecas/estilo-das-pecas.test.ts`); as regras de antes saíram de `estrutura-barra-esquerda.css`, `marcas-no-texto.css`, `bloco-ajustes.css`, `opcoes-do-bloco.css`, `citacao-longa-nota-figura-tabela.css`, `lista-de-referencias-no-texto.css` e `partes-do-trabalho.css`.

1. **A letra:** o texto, os títulos, a citação longa, a epígrafe, as listas e a lista de referências usam a IBM Plex Sans nos passos `texto-*` (pendência 15); a tabela e a legenda usam `texto-tabela`, e a fonte e a nota da figura, `texto-fonte`. O texto da tela **não muda** com a entrelinha nem com o tamanho do modelo (isso fica só na Prévia e no PDF).
2. **O bloco selecionado** usa `--contorno-selecao` (borda de 1 px em `destaque` mais o halo de 3 px). O contorno tracejado do mouse saiu. A alça e o ⚙ ficam na margem esquerda; o ⚙ fica em `destaque` quando o bloco difere do modelo (`data-diferente`).
3. **Vários blocos (M-11):** Shift+setas seleciona vários; **Alt+↑ e Alt+↓ levam todos juntos** (`moverSelecao`, em `mover.ts`), numa mudança só (o Ctrl+Z desfaz tudo). Apagar vários é o Delete da seleção, que já existia.
4. **Inserir, um jeito só (M-20, M-69):** o "Inserir ▾" da barra, o menu Inserir do cabeçalho e a "/" mostram **a mesma lista** (`src/editor/lista-de-inserir.ts`), na peça `Menu`: busca no alto, três grupos (No texto, Página, Partes do trabalho), ícone, atalho, e "ir até" no que já existe e é único (a lista de referências e o glossário). A "/" usa `papel="lista"`, e a linha marcada rola até ficar à vista. O "Inserir ▾" aparece sempre; os cinco botões de inserir continuam como atalhos a partir de 1360 px.
5. **O aviso das exceções** (`AvisoDasExcecoes`) saiu: virou `avisar()` com "Desfazer" (`src/editor/aviso-do-tipo.ts`).
6. **A citação no texto (M-28):** fundo `citacao`, letra `destaque`, canto de 4 px; o fundo não ocupa lugar e o ponto encosta no parêntese; selecionada, ganha contorno de 1,5 px em `destaque`. A janelinha da citação é da R6i.
7. **A nota de rodapé (M-19):** deixou de ser janela com véu; é uma `Janelinha` embaixo da marca da nota (`JanelaDaNota.tsx`). O Esc continua guardando o que foi escrito, "Cancelar" descarta, e o clique fora faz o mesmo que o Esc (mas não fecha a nota quando o clique é na lista do "@" ou na janela da citação). O pé (Remover, Cancelar, Salvar) fica sempre à vista; só o meio rola.
8. **"Ver elementos":** o rótulo na margem, só texto, a 66 px do bloco; sem espaço, sobe para cima do bloco, à esquerda; segunda linha com o que difere do modelo ("na ABNT: …", de `oQueMudouNoBloco`); a contagem de palavras só no bloco selecionado, no alto à direita.
9. **As quebras:** a linha tracejada fina na cor `quebra`; selecionada, ganha o contorno do bloco.
10. **As partes do trabalho** (apêndice, anexo, glossário, lista de referências no texto) usam as variáveis novas e a mesma letra. A lista de referências já se lia bem (cada referência é um botão lido pelo próprio texto, M-71).

## O que a sessão decidiu por não estar nos documentos
Para o Francisco conferir nas fotos.
1. **O Sumário não está no Inserir:** o motor não o insere hoje. Fica fora até haver o que ligar.
2. **O Alt+T e o Alt+N não existem no código**, então não foram criados (o desenho os citava).
3. **O cadeado das quebras fixas e o "+" entre blocos moram na Abertura** (R6c); no texto não há quebra fixa. Não mexi neles.
4. **A segunda linha do rótulo** ("na ABNT: …") é de uma cor só (`texto-2`); duas cores quebravam quando a linha dava a volta. Quem difere do modelo se vê também pelo ⚙ em `destaque`.
5. **O rótulo mede 80 px** (62 px da caixa do bloco): a segunda linha se corta com reticências, e o texto inteiro fica no `title` do bloco. Por isso o espaço pedido pelo texto à esquerda passou de 134 para 142 px (`useTextoNoLugar.ts`).
6. **Parágrafo e Títulos** ficam só na "/" (grupo "Tipo do bloco") e no campo do tipo da barra; o Inserir é só do que se acrescenta ao texto.
7. **A nota abre para cima** quando não cabe embaixo da marca, como toda janelinha.

## Erros corrigidos, cada um com o teste
- **A "/" e o Inserir tinham listas diferentes** (`src/editor/lista-de-inserir.test.ts`, `src/telas/menus.test.ts`).
- **A etiqueta de três linhas cobria a do bloco de baixo** no "Ver elementos" (`src/editor/texto-do-editor-estilo.test.ts`, mais o conferido no Chrome).
- **A nota fechava duas vezes com o Esc** ao passar para a janelinha (`src/editor/janela-da-nota.test.tsx`).

## As variáveis de antes da reforma (para a R6n)
Nenhuma saiu do `tema.css` nesta parte. Perderam uso nas regras removidas: `--tinta-suave` e `--borda-forte` do texto (ainda usadas por outras telas), e as de `.menu-blocos`. A lista fica para a R6n conferir.

## O que ficou para outras partes
- O que abre no ⚙ e a janelinha dele: **R6k**. A janelinha da citação: **R6i**. A Abertura, a tabela e as figuras (e o "+" e o cadeado): **R6c**. O modo foco: **R6d**.
- A leitura da lista de referências por leitor de tela de verdade: **R6n**.

## Testes
Novos: `lista-de-inserir.test.ts`, `mover-varios.test.ts`, `aviso-do-tipo.test.tsx`, `texto-do-editor-estilo.test.ts`; casos em `fora-da-norma.test.ts` (o que mudou no bloco), `destaque.test.ts` (a contagem), `contraste.test.ts` (os pares da citação). Os testes da "/" e do Inserir foram refeitos para a lista nova.

**No Chrome** (Chromium, pelo Playwright), com o trabalho de teste: nos dois temas, a 1400 e a 1000 px; o texto, a citação longa, a nota aberta, a citação selecionada, vários blocos selecionados, a "/" aberta, o "Inserir ▾" aberto e o "Ver elementos" ligado; sem erros no console.

## A conferir no Windows
1. **A letra do texto:** abra um trabalho. O texto, os títulos e a citação longa devem estar na IBM Plex Sans (sem serifa). Mude a entrelinha do modelo: o texto da tela não deve mudar; só a Prévia muda.
2. **Escrever um parágrafo longo:** escreva umas dez linhas seguidas e veja se nada pula ou treme (o texto, os rótulos, a alça).
3. **Vários blocos:** selecione três blocos com Shift+↓ e aperte Alt+↑ e Alt+↓: eles andam juntos. Ctrl+Z desfaz.
4. **Inserir:** o botão "Inserir ▾", o menu Inserir e a "/" mostram a mesma lista. Digite na busca "tab": só a Tabela fica.
5. **A nota:** clique no número de uma nota: a janelinha abre perto dele. Escreva algo e aperte Esc: a nota guarda.
