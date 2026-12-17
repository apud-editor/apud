# Estado da V2: R6f (a tela Trabalhos)

Modelo: o prompt pede **Sonnet**; a sessão rodou no Opus 5.5 (o Francisco foi avisado no começo). Trilha B da etapa 6, ao mesmo tempo que a R6b (trilha A). **A próxima da trilha B:** a R6g (Novo trabalho, Importar e Exportar).

## O que mudou
A tela que abre o Apud foi refeita com as peças de `src/pecas/` e o estilo novo em `src/estilo/trabalhos.css` (o segundo arquivo de `TELAS_REFEITAS`). O código está em `src/telas/trabalhos/`; o `Painel.tsx` ficou só como a casca das três abas.

1. **A barra do alto (60 px),** igual nas três abas: a colmeia (volta para a tela Trabalhos, fora das pastas), as abas Trabalhos, Modelos e Biblioteca, e o ícone das Preferências no canto (os três controles deslizantes). A janela Preferências de verdade é da R6h; até lá, o ícone abre uma janelinha com o que antes ficava à vista na tela: o tema, a pasta dos trabalhos (com "Mostrar na pasta", que era o botão "Abrir a pasta") e "Sobre o Apud". Nada sumiu.
2. **As pastas em cima,** em cartões de 68 px: o quadrado do ícone (40 px) na cor da pasta, o nome e quantos trabalhos; "Nova pasta" é um botão quieto ao lado do título. Clicar abre a pasta: o alto vira "Trabalhos › (ícone) nome ⋯", e "Trabalhos" volta.
3. **Os trabalhos embaixo, todos, de todas as pastas** (M-59), em cartões com a prévia da primeira página (no mínimo 236 px, 18 px entre eles: 5 colunas a 1400 px, 3 a 1000 px) ou em lista (o botão ao lado; a lista é a caixa branca com o cabeçalho de 34 px e as linhas de 46 px, com as colunas Nome, Tipo, Modelo e a data). No cartão: o nome, o rótulo da pasta (na cor dela; clicar abre a pasta), o cadeado das obras travadas, "Modelo mudou", "Não abre" e a data.
4. **A ordem** (M-61): "Última edição" (o padrão, os recentes primeiro: os recentes ficam à vista), "Aberto por último" e "Nome (A a Z)". A data mostrada é a da ordem escolhida. A vista e a ordem ficam lembradas.
5. **O ⋯ de um trabalho** (M-63): Abrir, Renomear… (F2), Duplicar, Mover para… / Apagar (Delete), em vermelho. **O ⋯ de uma pasta:** Renomear…, a cor (uma de seis, com a escolhida marcada), Apagar a pasta… (pergunta, com o foco em Cancelar e o botão vermelho; os trabalhos ficam em Trabalhos).
6. **Selecionar e mover vários** (M-64): o círculo aparece com o mouse ou o foco, e fica em todos no modo de escolher ("Selecionar" aceso, Ctrl+clique ou Shift+clique). O cartão escolhido ganha a borda e o fundo da prévia de escolhido. As ações num cartão que flutua no pé da tela, como o do aviso: "N escolhidos", Selecionar todos, Mover para ▾, Apagar e Cancelar (Esc também). Arrastar um trabalho (ou os escolhidos) até o cartão de uma pasta, ou até "Trabalhos" no alto, move.
7. **O teclado** (M-73): cada lista (as pastas, os trabalhos) é uma parada do Tab; as setas andam (na grade, ↑ e ↓ pulam uma linha), Home e End; Enter abre; Espaço escolhe no modo de escolher; a tecla de menu (ou Shift+F10) abre o ⋯; Delete apaga; F2 renomeia; Ctrl+N abre "Novo trabalho". Ao fechar um menu, o foco volta ao ⋯; ao apagar, passa ao vizinho.
8. **Ao voltar de um trabalho,** ele fica marcado com o contorno do bloco selecionado e com o foco.
9. **Apagar e desfazer** (M-68): apagar não pergunta; o aviso diz "“Nome” foi para a Lixeira." com "Desfazer". Mover, renomear e duplicar também avisam com "Desfazer".
10. **O vazio** (peça `Vazio`): sem trabalho nenhum, "Nenhum trabalho ainda" (96 px) com Novo trabalho e Importar…; dentro de uma pasta vazia, "Esta pasta está vazia" (96 px) com Novo trabalho; uma busca sem resultado, "Nenhum trabalho com esse nome" (64 px).
11. **O que a R6a deixou:** a faixa de erro do Painel virou `avisar()` (o erro só sai pelo ✕); "Sobre o Apud" continua no pé (o crédito do citeproc-js, que a licença pede) e nas Preferências; "Importar…" do menu Arquivo do editor continua levando a esta tela com a janela de conferência.

## Decisões desta parte
1. **A Lixeira (pendência 4):** o Apud **não** tira um arquivo da Lixeira do Windows. A biblioteca que o Apud usa (`trash` 5.4) até tem um jeito, mas ele acha o arquivo lá pelo nome e pela hora, e não dá para conferir daqui que acharia o certo. Então, como o prompt pede: **o trabalho espera o aviso sair antes de ir para a Lixeira.** Enquanto o aviso está na tela (8 s, mais se o mouse ou o foco estiverem nele), o arquivo fica na pasta, só escondido da lista; "Desfazer" o devolve sem tocar no disco. Quando o aviso sai (os 8 s, o ✕ ou outro aviso no lugar), ele vai para a Lixeira; se o Apud for fechado antes, vai na hora (`src/telas/sair.ts`). Nada nesta parte apaga um arquivo de vez. (Na prévia do navegador não existe Lixeira: lá o trabalho sai da memória do navegador.)
2. **A prévia da primeira página (pendência 6):** medida no Chromium: montar o PDF custa de 20 ms (um trabalho pequeno) a 350 ms (o trabalho de prova grande, com o motor já aberto; a primeira vez, até 860 ms), e desenhar a primeira página em 480 px, uns 20 ms (a primeira vez, 400 ms). Fazer isso a cada gravação pesaria no editor, que grava sozinho. **Escolha:** a prévia é feita na tela Trabalhos, sem pressa, uma por vez, só para os trabalhos sem prévia ou com prévia mais velha que o arquivo, o mais recente primeiro (o trabalho de onde se acabou de sair entra primeiro). Ela mora em "Arquivos do Apud/Prévias/<pasta>/<nome>.apud.png" (cerca de 26 KB cada). Sem prévia, o cartão mostra a folha em branco com o nome do trabalho; se a espera aparecer, o carregando pequeno fica no canto da folha. Renomear e mover levam a prévia junto. Um trabalho cuja prévia não sai não é tentado de novo até o arquivo mudar.
3. **A cor da pasta (pendência 20):** um arquivo novo, "Arquivos do Apud/Pastas.json" (`{"formato": "apud-pastas", "versao": 1, "pastas": {"Nome": {"cor": "verde"}}}`), fora da pasta da pessoa. A azul é a padrão e não é gravada. Renomear no Apud leva a cor; apagar a pasta tira. No Windows o nome da pasta não diferencia maiúsculas, e a cor também não. Um arquivo de versão mais nova é lido, mas não é gravado por cima. **Mudança no formato:** é um arquivo novo (versão 1), sem conversão de antes; o exemplo está em `src/arquivos/exemplos/pastas-versao-1.json` e o teste o lê. O .apud, a biblioteca e o `.apudmodelo` não mudaram.
4. **"Aberto por último"** fica lembrado com as preferências do programa (no navegador do programa), e não no .apud (pendência 10, a parte desta tela). Acompanha o trabalho renomeado ou movido.
5. **Uma cor nova no sistema de design:** `folha-letra` (#262626 nos dois temas), a letra do nome na folha em branco, que é branca nos dois temas. Está na ficha (seção 2) e no `tema.css`.
6. **A peça `Vazio`** aceita `nivel={1}` (o título vira `h1` quando o vazio é a tela inteira). Nenhuma peça nova: o cartão de Selecionar é feito de peças (`Botao`, `BotaoDeMenu`, `BotaoDeIcone`) com o estilo do aviso, só nesta tela.
7. **"Selecionar" aceso** usa o fundo `marcado` e a letra em `destaque`, como o botão de ícone ligado. A regra ficou só na tela, porque na peça mudaria também o "Ver elementos" da moldura, que hoje não acende (anotado nas pendências).

## O que a sessão decidiu sozinha (pequenos ajustes)
- O círculo de Selecionar fica no canto de cima, à esquerda, da prévia; o ⋯ no canto de baixo, à direita, do cartão.
- **A prévia como no Google Docs** (pedido do Francisco, 17/12/2026, depois das primeiras fotos): a folha ocupa o alto inteiro do cartão (200 px), na largura dele, cortada embaixo, sem o fundo azul em volta (as cores `previa-fundo` e `previa-escolhida` não são mais usadas nesta tela). O cartão se destaca do fundo pela linha e pela sombra leve (`sombra-relevo`; com o mouse, `sombra-folha`). O escolhido ganha a borda em `destaque` e o nome e o pé em `marcado`. O círculo de Selecionar, sobre a folha branca, leva um anel na cor do cartão (no escuro, o cobalto claro não se destacaria do branco). A prévia passou a ser desenhada com 640 px de largura (era 480), para ficar nítida no cartão maior.
- Na lista, o rótulo da pasta e as marcas ficam na ponta direita da coluna do nome.
- A tela tem 40 px de margem dos lados e 36 px entre as seções; o conteúdo vai até 1840 px de largura.
- O crédito do citeproc-js fica no pé, em letra de apoio.

## Erros corrigidos, cada um com o teste
- **"Mover para…" no ⋯ não abria a lista das pastas:** o menu fecha antes de chamar a escolha, e a lista procurava a âncora no menu já fechado (`TelaTrabalhos.test.tsx`, "Mover para… no ⋯ de um trabalho").
- **Ao apagar pelo teclado, o foco se perdia** (ia para o corpo da página); agora passa ao vizinho (`TelaTrabalhos.test.tsx`, "o teclado").
- **As abas Modelos e Biblioteca mudaram de letra** com a barra nova (a letra da interface valia para a tela toda); agora a letra nova vale só na tela Trabalhos. Achado na comparação das fotos com o `main`.

## Os testes
- `src/telas/trabalhos/TelaTrabalhos.test.tsx` (19): o vazio, todas as pastas com o rótulo, a pasta vazia, abrir, o ⋯ (e o foco que volta), apagar com Desfazer, o aviso que sai, a cor e o renomear da pasta, Selecionar e mover, o ⋯ "Mover para…", arrastar, Ctrl+clique e Esc, as setas, F2 e Delete, Ctrl+N, o de onde veio, renomear, a prévia, duplicar e a colmeia.
- `dados-das-pastas.test.ts`, `lembrancas.test.ts`, `apagar-depois.test.ts` (com o fechar do Apud), `usePrevias.test.ts`, `andar.test.ts`.
- Rust: `src-tauri/arquivos/src/da_tela_trabalhos.rs` (4 testes: as prévias guardadas, lidas, listadas e movidas; os nomes que saem da subpasta são recusados). Os comandos novos do programa (`listar_previas`, `ler_previa`, `guardar_previa`, `mover_previa`, `mover_previas_da_pasta`, `ler_dados_das_pastas`, `salvar_dados_das_pastas`) não compilam aqui (falta o GTK do Linux); o check do GitHub os compila.
- Atualizados: `apagar-a-pasta.test.tsx`, `apagar-trabalho.test.tsx` (a janela de confirmar saiu), `painel-rele-a-pasta.test.tsx` (entrar numa pasta lê de novo), `lista-dos-trabalhos.test.ts` (o tipo e o cadeado), `abelha.test.ts` (as duas esperas novas), `contraste.test.ts` (os pares da tela) e `estilo-das-pecas.test.ts` (`trabalhos.css`).

## Conferido no Chrome
Nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, sem erros no console: a tela com pastas de cores diferentes e prévias, a lista, Selecionar com três escolhidos, o ⋯ de um trabalho e de uma pasta, o vazio de tudo, a pasta vazia, apagar com "Desfazer", arrastar até uma pasta, as Preferências e a volta de um trabalho. **Comparação com o `main`:** a tela de escrita (a moldura da R6a) e "Novo trabalho" saíram iguais pixel a pixel; Modelos e Biblioteca saíram iguais abaixo da barra (só descem 5 px, porque a barra nova tem 60 px em vez de 55).

## O estilo que saiu
De `painel-trabalhos-e-modelos.css`: `.topo-abas` e `.topo-aba*` (as abas de antes), `.pa-*` (as pastas e a janela de mover), `.linha-trabalho*`, `.linha-acoes` e `.tabela > .linha.cabecalho`. O arquivo `src/telas/JanelasDasPastas.tsx` saiu (as janelas novas estão em `src/telas/trabalhos/JanelasDaTela.tsx`).

## As variáveis de antes da reforma (para a R6n)
Nenhuma ficou sem uso com esta parte (`--tinta-suave`, `--hov`, `--destaque-claro`, `--destaque-escuro`, `--borda-antes`, `--folha-antes` e `--borda-forte` continuam em uso em outras telas).

## A conferir no Windows
1. **Apagar e desfazer:** num trabalho de teste, ⋯ › Apagar. Ele some da lista e o aviso aparece com "Desfazer". Clique em "Desfazer": ele volta, e no Explorador o arquivo nunca saiu da pasta.
2. **Apagar e deixar ir:** apague de novo e não clique em nada. Durante os 8 s, o arquivo continua na pasta (veja no Explorador); depois que o aviso some, ele está na Lixeira do Windows, e "Restaurar" lá o devolve à pasta (e à lista do Apud, ao voltar para a janela).
3. **Apagar e fechar:** apague um trabalho de teste e feche o Apud antes de o aviso sumir: ele vai para a Lixeira na hora.
4. **A cor e o nome da pasta:** ⋯ de uma pasta › Verde; ⋯ › Renomear…; feche e abra o Apud: a pasta continua verde com o nome novo, e "Arquivos do Apud" tem o arquivo "Pastas.json".
5. **As prévias:** a primeira vez, os cartões mostram a folha com o nome e, aos poucos, a primeira página. Feche e abra o Apud: elas aparecem logo. Edite um trabalho e volte: a prévia dele é refeita. "Arquivos do Apud/Prévias" tem os .png.
6. **Mostrar na pasta:** Preferências (o ícone no canto) › "Mostrar na pasta" abre o Explorador na pasta dos trabalhos.
