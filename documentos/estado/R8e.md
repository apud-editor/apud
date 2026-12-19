# Estado da V2: R8e (as janelinhas da nota e da citação, e o ⚙)

Modelo: **Opus 5.5**. Etapa 8, as correções da revisão final. Roda ao mesmo tempo que outras partes da etapa 8, em outras sessões; a que entrar por último refaz sobre o `main` e roda tudo de novo. Leva as linhas 6, 7, 8, 37, 40 e o resto da 4 da lista final (`documentos/revisao-final/R7c-lista-final.md`), com as pendências 34a e 43c. Segue as decisões do Francisco de 19/12/2026: (1) nas janelinhas da nota e da citação, só vale ao confirmar (os botões ficam; o Esc, o ✕ e o clique fora descartam); (2) a janelinha da citação fica enxuta, com o resto num "⋯" (aprovada nas fotos, "Aprovar como está"). O PDF, o Word, o Markdown e o formato do `.apud` não mudaram.

Alguns termos: **janelinha** é a peça pequena que abre embaixo do que foi clicado; **rascunho** é o que a pessoa escreveu e não salvou, guardado só na memória do programa (some ao fechar o Apud); **o "⋯"** é o botão de três pontos que abre as ações menos usadas.

## O que mudou
1. **Dois tipos de janelinha** (linha 6). A ficha do sistema de design passou a dizer:
   - **De ajustar** (o ⚙, as Propriedades da tabela, o idioma, "O modelo mudou"): sem botão de confirmar; tudo vale na hora, e o Ctrl+Z desfaz. Continua como estava.
   - **De escrever** (a nota, a citação, o termo do índice, a referência escrita à mão): "Cancelar" e o botão principal "Salvar" ("Inserir nota" numa nota nova). Só ele e o Enter gravam, cada gravação num passo só do Ctrl+Z. O Esc, o ✕, "Cancelar" e o clique fora fecham sem gravar.
   - **Nada escrito se perde sem volta:** se o Esc, o ✕ ou o clique fora descartam algo mudado, aparece o aviso "Nota não salva" ("Citação não salva", "Termo não salvo", "Referência não salva") com "Continuar", que reabre a janelinha como estava. É o mesmo jeito da obra pela metade (R7u e R8b). "Cancelar" descarta sem aviso; sem mudança, a janelinha fecha calada. Se a pessoa rolou a folha antes de apertar "Continuar", a folha volta ao bloco e a janelinha abre junto dele.
   - O "OK" da citação e o do termo viraram "Salvar", e os dois ganharam "Cancelar". Na referência escrita à mão, "Guardar" virou "Salvar".
   - Uma nota nova descartada não deixa número no texto; uma citação nova descartada não deixa nada (a janela "Citar" já não inseria nada ao fechar; conferido).
   - **Os ajustes da nota no PDF também esperam o "Salvar"**, nos dois alcances ("Só este" e "Iguais"; antes, "Iguais" mudava o modelo do trabalho na hora). A janelinha mostra o valor escolhido; no "Salvar", a nota e os "Iguais" entram num passo só do Ctrl+Z.
   - "Mais opções…", "Editar a obra" e "Escrever à mão…" levam junto o que já foi mudado, como antes.
   - O Esc da lista do "@", do "#" ou do aviso do Tab continua fechando só a lista.
   - Onde: `src/editor/rascunho-da-janelinha.ts` (o rascunho, o aviso e o "Continuar"), `JanelaDaNota.tsx`, `JanelinhaDaCitacao.tsx`, `JanelinhaDoTermo.tsx`, `JanelinhaDaReferencia.tsx`, `JanelinhaDaObraNoBloco.tsx`, `Editor.tsx` (guardar e reabrir), `notas.ts` (`notaNaTransacao`), e o caminho dos "Iguais" num passo (`Ajustes.tsx`, `TelaDoTrabalho.tsx`, `configuracao-do-trabalho.ts`: o `junto`).
2. **A citação enxuta** (linhas 7, 34a, 43c e o resto da 4).
   - À vista: por obra, o nome (um clique troca a obra), a página, o lápis "Editar a obra" e o "⋯" da obra; "Outra obra"; a forma no texto; o resultado "Na norma"; no pé, o "⋯" da janelinha, "Cancelar" e "Salvar".
   - No "⋯" da obra: "Texto antes e depois", "Não mostrar na lista de referências" (ou "Mostrar…", se já está fora) e, com mais de uma obra, "Tirar desta citação".
   - No "⋯" da janelinha: "Escrever à mão…" (ou "Voltar ao automático"), "Mais opções…" e "Remover citação".
   - **O que está em uso nunca fica escondido:** o texto antes e depois aparece aberto, e a obra fora da lista ganha a etiqueta "fora da lista de referências". A marca "fora da lista" também espera o "Salvar".
   - "cap.", "Tempo" e "Outro" continuam em "Mais opções…" (decisão do Francisco; fecha a pendência 34a).
   - **A janelinha não abre por cima do cabeçalho:** na tela de escrita, a beira de cima dela é a de baixo do cabeçalho e da barra (no modo foco, escondidos, não contam). **E não cobre a citação quando o conteúdo cresce depois de aberta** (o "Texto antes e depois"): ela se recoloca e, aberta para cima, cresce para cima (pendência 43c). Onde: `src/pecas/posicao.ts` (`topo`), `useFlutuar.ts` (`abaixoDe` e o observador do tamanho), `Janelinha.tsx`.
3. **"Remover nota" e "Remover citação" em letra vermelha sem fundo** (linha 40): a variante nova `quieto-perigoso` do botão (`Botao.tsx`, `pecas-botao.css`), na galeria das peças. A "Remover citação" da janela completa "Editar citação" já era assim pelo CSS; agora usa a mesma variante.
4. **O ⚙ diz o alcance** (linha 8): "Só este" ao lado do título, sem pôr a escolha "Só este / Iguais" no ⚙. No Editor de modelo não aparece (lá tudo muda o modelo). Vale também para o ⚙ das peças da folha (`FolhaEmFaixas.tsx`).
5. **A obra sem autor** (linha 37): na Biblioteca e na lista de obras da janelinha da citação, aparece pelo título, com "sem autor" embaixo, como na coluna Referências e na norma (`nomeNaLista`, em `src/referencias/lista.ts`).
6. **O foco volta sem rolar a tela** (achado na conferência no Chrome; já era assim antes desta parte): ao fechar uma peça leve, o foco voltava ao texto e a folha pulava para o começo dele. Na referência da lista, o Esc levava a folha para o alto do trabalho. Agora o foco volta sem rolar (`src/pecas/useCamadaLeve.ts`).

## O que a sessão decidiu sozinha
- **"Quando se abre outra":** abrir a janelinha de **outro** bloco não apaga o rascunho. O clique fora que fecha uma janelinha costuma ser o mesmo que abre a outra (clicar numa nota estando na citação), e o aviso com "Continuar" precisa ficar. Há um rascunho só por vez: um rascunho novo toma o lugar do antigo, e abrir de novo, do zero, a mesma nota (ou citação, ou termo) apaga o dela. O rascunho também some quando o aviso sai (o ✕ dele, os 8 segundos ou outro aviso) e quando o bloco é apagado do texto.
- **A referência escrita à mão:** o Enter salva (antes era Ctrl+Enter), como nas outras janelinhas de escrever. O Esc e "Cancelar" na escrita fecham a janelinha inteira (antes voltavam à vista da referência), pela regra única. Mover e "Voltar ao automático" continuam valendo na hora.
- **O nome da opção da linha 7:** "Não mostrar na lista de referências" (e "Mostrar na lista de referências"), com a dica que explica; a etiqueta à vista diz "fora da lista de referências".
- **O ⚙ não diz "Só este"** quando alguma linha dele vale para outro lugar (a folha que separa os apêndices): ali o "Só este" diria uma coisa errada.
- **A variante `quieto-perigoso`** é uma variante do botão que já existe, não uma peça nova: o prompt pediu a letra vermelha sem fundo, e as cores já existiam (`perigo`, `hover-perigo`; o contraste já era conferido).
- **O "Continuar" rola a folha até o bloco** antes de reabrir (o mínimo de rolagem), para a janelinha não abrir fora da tela.

## Os testes
Cada mudança tem teste; os que corrigem erro falham sem a correção:
- a regra das janelinhas de escrever: `janela-da-nota.test.tsx` (o Esc e o ✕ guardam o rascunho sem gravar, "Cancelar" calado, o rascunho volta como estava; os "Iguais" e o "Só este" esperam o "Salvar"), `janelinha-da-citacao.test.tsx` (o clique fora, o Esc e o ✕; "Cancelar" e "Salvar"; o rascunho; "Editar a obra" leva junto), `janelinha-do-termo.test.tsx`;
- o rascunho: `rascunho-da-janelinha.test.ts` (o aviso e "Continuar", o lugar que acompanha o texto, o bloco apagado, um por vez, abrir do zero, trazer para a vista);
- a nota e os "Iguais" num passo só do Ctrl+Z: `desfazer-unico.test.tsx`;
- a janelinha e o cabeçalho, e o conteúdo que cresce: `Janelinha.test.tsx` e `posicao.test.ts`; o foco que volta sem rolar: `Janelinha.test.tsx`;
- o "Só este" do ⚙ (e não no Editor de modelo): `foco-no-ajustes.test.tsx`;
- a obra sem autor: `tela-biblioteca.test.tsx` e `janelinha-da-citacao.test.tsx`;
- a variante do botão e onde ela está: `Botao.test.tsx`; os nomes da marca "fora da lista": `formas-do-autor.test.tsx`.

**Chrome** (o trabalho de teste, `npm run dev`): claro e escuro, a 1400 e a 1000 px, com e sem movimento reduzido, nenhum erro no console. Conferido:
- a nota: escrever, clicar no texto → "Nota não salva" → "Continuar" volta com o texto; "Cancelar" fecha sem aviso;
- a citação: a página e Enter gravam; de novo e Esc → a citação fica como era e aparece "Citação não salva"; rolar a folha e "Continuar" → a janelinha volta à vista com o que estava escrito; um Ctrl+Z desfaz a página gravada;
- a citação com duas obras a 60 px da barra de estado: a janelinha abre acima dela, abaixo da barra (1400: de 508 a 802 px, a citação em 810; 1000: de 368 a 662, a citação em 670), com "Salvar" à vista; abrir "Texto antes e depois" a faz crescer para cima, sem cobrir a citação;
- o ⚙ com "Só este";
- a referência escrita à mão: Esc com o texto mudado → "Referência não salva" → "Continuar" volta com o texto, à vista.

**As telas vizinhas** (antes e depois, nos dois temas, a 1400 px, em `/mnt/project-files/R8e-fotos/vizinhas/`): o ⚙ ganhou só o "Só este"; o ⚙ da tabela, igual com o "Só este"; a janela "Editar citação", igual; a Biblioteca, só a obra sem autor; a nota, "Remover nota" em letra vermelha e, perto do pé da tela, ela abre abaixo da barra (antes passava por cima dela), com o miolo rolando.

Fotos a 2× em `/mnt/project-files/R8e-fotos/` (o trabalho de teste, nunca um trabalho de verdade).

## A conferir no Windows
1. Escrever uma nota, clicar no texto: aparece "Nota não salva". Apertar "Continuar": a nota volta com o que estava escrito.
2. Mudar a página de uma citação e apertar Enter: a citação muda.
3. Mudar de novo e apertar Esc: a citação volta ao que era, e aparece "Citação não salva".
4. Uma citação com duas obras perto do pé da tela: a janelinha abre acima dela, abaixo da barra, com "Cancelar" e "Salvar" à vista.

## O que ficou
- Nada desta parte. As linhas da lista que fecharam: 6, 7, 8, 37, 40 e o resto da 4 (a coluna "Situação" diz "feito na R8e"); as pendências 34 e 43 foram para `pendencias-resolvidas.md`.
