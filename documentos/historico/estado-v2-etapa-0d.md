# Estado da V2: parte 0d, a marca nova (decisão 36)

Registro da 0d, entre a 4a e a 4b. **A 0d está inteira no `main` (0d-1, PR #76; 0d-2, PR #77; ajuste da abelha do carregando, PR #78; ajuste da espera curta, PR #79; prévia sem travar, PR #80; a página vira colmeia, PR #81; o encaixe com batida e o carregando em todas as esperas, PR #86; os dois tamanhos de espera, PR #87).** A fonte da marca é claude/v2-marca-revisao.md; o visual que vale, claude/v2-identidade-visual.md (decisões 3, 4 e 5 reescritas na 0d-1).

## 0d-1, trocar a marca: feita (PR #76, commit 5f9cae2, 01/12/2026)
Feita no Sonnet, com o fim (as ideias de animação e a animação escolhida) no Opus.

**Escolhas do Francisco (01/12/2026):**
- dois PRs, 0d-1 e 0d-2, como no plano;
- **o logotipo é a versão horizontal do kit, o favo + "apud"**, no Painel, no assistente e na janela "Sobre o Apud";
- **sem tela de abertura nova:** o Painel é a abertura; o "Sobre" ganhou o logotipo pequeno no alto;
- **a animação "o favo vira página"**, na versão que fica enquanto o mouse estiver em cima (detalhes abaixo). Antes, ele aprovou e depois recusou duas versões mais próximas do kit:
  - as cinco linhas se escrevendo por cima de um rastro (1,3 s): "muito longa e ao mesmo tempo rápida";
  - só a última linha se escrevendo, com a abelha na ponta (0,75 s): pediu ideias "diferentes e com personalidade";
  - viu dez ideias em GIF (A voltinha, B grifo, C recuo, D pulinho, E polinização, F esconde-esconde, G justificar, H leitura, I olhar, J carimbo), escolheu **G, justificar**, e pediu para a colmeia virar uma página com parágrafos; das três versões disso (ida e volta, enquanto o mouse fica, com a folha), escolheu **a 2, enquanto o mouse fica**.

**O que entrou:**
- **src/marca/desenho.ts (novo):** o desenho do kit v2: `LINHAS_DO_FAVO` (as cinco linhas, de 4-simbolo/cobalto.svg), `ABELHA`, `CAIXA_DO_FAVO`, `LETRAS_DO_NOME` (de 3-nome/grafite.svg), `LOGO_HORIZONTAL` (as posições de 1-imagotipo-horizontal) e a forma de página da animação: `LINHAS_DA_PAGINA` (os mesmos pontos de cada linha, com as mesmas alturas; as pontas retas em x 190 e 834, recuo de 99 na primeira, a última até 520, cantos macios de 20,5) e `ABELHA_NA_PAGINA` (cx 615,6). Saiu src/marca/letras.ts.
- **src/marca/Marca.tsx:** `Logo` (favo + nome) e `Simbolo` (o favo), SVG na tela. Cada linha leva a forma de página na variável `--mk-pagina`, e a abelha, o passo em `--mk-passo`.
- **src/marca/marca.css:** favo na cor de destaque, nome e abelha em `--logo`; a animação por transição do CSS `d` (0,45 s, 35 ms entre as linhas) e do `translate` da abelha (0,14 s depois), com o quique (`mk-quique`, 0,8 s, uma vez); tudo dentro de `prefers-reduced-motion: no-preference`.
- **Telas:** o Painel e o assistente usam o `Logo` novo (32 px); a janela "Sobre o Apud" (src/telas/Sobre.tsx) ganhou o `Logo` (34 px, `.sobre-marca`); o cabeçalho do editor usa o `Simbolo` (34 px).
- **Ícones do programa (src-tauri/icons):** todos refeitos do kit: favo branco e abelha azul claro sobre cobalto, cantos arredondados e transparentes; abaixo de 24 px, a versão desenhada no grid. O .ico com 16, 20, 24, 32, 48, 64 e 256; o .icns de 16 a 1024. Gerados por um roteiro do Claude fora do repositório (rsvg-convert e Pillow; ver a decisão 3 de claude/v2-identidade-visual.md para refazer).
- **Favicon da prévia:** public/favicon.ico (o do kit: 16 no grid, 32 e 48), ligado em index.html (antes, a prévia não tinha ícone).
- **Testes (src/marca/marca.test.ts):** o desenho (cinco linhas, uma abelha, tudo dentro da caixa, nome sem texto), as cores do tema, a largura mínima do logotipo, a forma de página (mesmos pontos, mesmas alturas, linhas alinhadas, recuo, a última curta, a abelha depois dela), o quique uma vez e o "reduzir movimento".

**Conferido:**
- 1808 testes; gabarito do código com os **47 casos iguais**; nenhum arquivo do conversor, dos modelos ou do documento mudou (o PDF e o .apud são os mesmos; o .apud segue na versão 24).
- Chrome de verdade: Painel, assistente, "Sobre" e cabeçalho do editor, nos dois temas, a 1400 e a 1000 px, com "reduzir movimento" ligado e desligado; sem erros nem avisos no console; com "reduzir movimento", as linhas e a abelha não mudam. A animação conferida quadro a quadro (vira página ao entrar, fica enquanto o mouse está em cima, volta ao sair).
- O logotipo desenhado bate com o do kit (0,5% de pixels diferentes, só da suavização).
- Os testes do PR (os dois "testes" e o "windows") verdes.
- **O Francisco aprovou o merge** (01/12/2026). O ícone no Windows (barra de tarefas, menu Iniciar, janela, instalador) fica com ele no instalador.

**Limites e notas:**
- **No Mac,** o WebKit não anima a propriedade `d` do CSS: lá o favo trocaria de forma sem transição. Na conversa do Mac, fazer o mesmo movimento por código (ou por SMIL).
- O kit pedia "o parágrafo se escreve" ao passar o mouse; ficou "o favo vira página" por escolha do Francisco. O parágrafo se escrevendo (cerca de 0,4 s por linha, com a abelha na ponta) é o carregamento da 0d-2.
- A abelha do logotipo e do símbolo usa a cor do logo (grafite no claro, branca no escuro), como o kit; a abelha em cobalto na interface é da 0d-2.
- O protótipo não foi atualizado (o logo e a animação dele continuam os antigos); os documentos dizem que valem os da 0d.

## 0d-2, a abelha na interface: feita (PR #77, commit ddf66d9, 01/12/2026)
Feita no Sonnet. Só visual: o .apud (versão 24), o PDF e o Word não mudaram.

**Escolhas do Francisco (01/12/2026), vistas em GIF** (protótipos com as formas reais do kit, nos dois temas):
- **Carregando: B, o favo se escreve uma vez e a abelha respira devagar** até a espera acabar (a outra opção era o laço do kit: escreve, segura e apaga a cada 5 s);
- **"Salvo": B, o ponto fica sempre ao lado do texto**: apagado enquanto salva, firme e com um pulso quando salva (a outra era a abelha que desce, pousa e pulsa);
- **Telas vazias: A, o favo apagado e a abelha esperando, parados** (as outras: escrever ao entrar, com ou sem a abelha respirando);
- **A regra "uma abelha só por tela":** a logo e o símbolo são a assinatura e **não contam**; no resto da tela, no máximo uma abelha em movimento por vez (a outra opção era não pôr abelha no estado vazio onde há logo).

**O que entrou:**
- **src/marca/abelha.css (novo, importado em main.tsx):** todo o movimento da interface, dentro de `prefers-reduced-motion: no-preference`. Fica separado de marca.css de propósito: o teste da marca proíbe "infinite", e a respiração da abelha é a única repetição.
- **`Escrevendo` (src/marca/Marca.tsx):** o favo se escrevendo, só enfeite (`aria-hidden`; o texto ao lado diz o que acontece). Cada linha se revela da esquerda para a direita por `clip-path: inset()` (0,425 s, uma a cada 525 ms, ao todo 2,525 s); a abelha segue um ponto à frente da escrita por `translate` (os pontos do kit, `mk-escreve-abelha`, 2,525 s, só desce de linha em linha; ver o ajuste do PR #78 abaixo) e termina no ponto final, onde respira (`mk-respira`, `scale` até 1,16, 1,9 s, repetindo até a espera acabar). Favo e abelha na cor de destaque; dentro de um botão cheio, na cor do texto dele. Parado e pronto com "reduzir movimento".
  - **Onde aparece:** na Prévia, o "Montando as páginas…" (48 px, centralizado, a versão de 2,5 s) e o "atualizando…" (14 px, no topo); no botão "Montando o PDF…" (14 px). **Desde o PR #79, os dois de 14 px só aparecem se a espera passar de 0,3 s; desde a 0d-4 (PR #81), os três são "a abelha monta a página e ela vira colmeia" quando a espera acaba** (ver abaixo).
- **O ponto do Salvo (`Situacao`, src/telas/TelaDoTrabalho.tsx, agora exportada para os testes):** `.mk-ponto`, 7 px, na cor de destaque. Salvando (ou "pendente", ou erro) = apagado (opacidade 0,3, escala 0,85); salvo = firme, com um pulso de 0,6 s, uma vez (`mk-pulso`, escala até 1,7). O pulso só vale depois de ter visto "Salvando" ou o erro (`data-pulsa`): ao abrir um trabalho já salvo, o ponto não pulsa. No erro ("Não salvo: tentando de novo") o ponto fica apagado: a abelha nunca usa cor de aviso. Com "reduzir movimento", muda de apagado para firme sem transição nem pulso.
- **`FavoApagado` (src/marca/Marca.tsx):** as cinco linhas num tom claro do destaque (`color-mix` 20% do destaque sobre a folha; `--destaque-claro` de reserva) e a abelha firme, parados. Entrou no "Seus trabalhos" sem trabalhos (72 px) e na gaveta de fontes sem nenhuma fonte (56 px; com a busca sem resultado, não aparece).
- **CSS de layout (src/App.css):** `.aviso-com-ponto`, `.previa-espera` (coluna centralizada), `.dica-com-favo`, `.vazio-com-favo`, `.vazio-da-gaveta`.
- **Testes (src/marca/abelha.test.ts, 13 novos; mais 1 em gaveta.test.ts):** as cinco linhas e a abelha só, o favo apagado parado, os estados do ponto (inclusive o erro e o "não pulsa ao abrir"), a abelha só desce e termina em 0 0, a única repetição é a respiração, nenhuma cor fixa nem amarelo, nada se mexe sem `no-preference`, nada de scaleY, translateY, rotate, blink, shake ou skew.

**Decisões pequenas do Claude (contadas no PR):**
- **Não há tela "Abrindo o trabalho":** abrir um .apud é imediato e uma tela a mais só piscaria. A espera de verdade é a primeira montagem da Prévia ("leva alguns segundos para começar"), que ganhou o favo.
- "Procurando os trabalhos…" ficou só texto (dura um instante).
- Em Referências, só a gaveta de fontes tem estado vazio de tela cheia; as janelinhas de busca da citação ("Você ainda não cadastrou nenhuma obra") continuam só com o texto.
- **Funciona também no Mac:** `clip-path` e `translate` o WebKit entende (diferente do `d:` do "favo vira página").

**Conferido:**
- 1821 testes (109 arquivos); gabarito do código com os **47 casos iguais**; nenhum arquivo do conversor, dos modelos ou do documento mudou; os três "testes" do PR verdes (windows e dois testes).
- Chrome de verdade, nos dois temas, a 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console (só o aviso antigo do motor Typst, "using deprecated parameters"): o Painel vazio (cores medidas: linhas claras e abelha cobalto no claro, azul claro no escuro); o ponto do Salvo (apagado, firme, pulso até 1,7 e volta; com "reduzir movimento", sem pulso); o favo se escrevendo na Prévia ("Montando as páginas…" visto de verdade).
- **O botão "Montando o PDF…" e o "atualizando…" foram vistos com o favo posto à mão no lugar**, quadro a quadro (o PDF exporta rápido demais no navegador para pegar a espera): o CSS é o mesmo, as cores medidas (a do texto do botão; destaque na Prévia).
- **O Francisco aprovou o merge** (01/12/2026).

**Ainda com o Francisco (Windows):** a animação no WebView2 (deve sair igual à do Chrome) e, da 0d-1, os ícones da barra de tarefas, do menu Iniciar, da janela e do instalador.

**Limites e notas:**
- A abelha em movimento por vez vale no código só por convenção: se um dia a Prévia atualizar e o PDF exportar ao mesmo tempo, haverá duas abelhas pequenas (a espera é curta; deixado assim de propósito).
- O voo da abelha da citação à lista de referências continua em aberto (decisão 36); o progresso das seções em células e as peças de fora do app ficam para o polimento e para depois da V2.
- O protótipo continua com o logo, o ícone e as animações antigos.

## Ajuste da 0d-2: a abelha do carregando acompanha a escrita (PR #78, commit 5df6f97, 01/12/2026)
**Achado pelo Francisco ao ver o carregando:** "as linhas não acompanham o ponto". **Causa:** os quadros-chave da abelha tinham 2,97 s (0,57 s por linha), mas as linhas começam a cada 0,525 s: a abelha ia ficando para trás e chegava à última linha depois de a escrita acabar. **Correção:** a duração da abelha passou a 2,525 s e os tempos dos quadros-chave seguem os das linhas (começo da linha i em i × 0,525 s, fim 0,425 s depois); a respiração começa em 2,6 s. As posições não mudaram (a abelha fica ~95 unidades do favo à frente da escrita, o mesmo vão do favo pronto). **Conferido:** num Chrome de verdade, quadro a quadro, o vão entre a abelha e a frente da escrita é constante nas cinco linhas; teste novo em abelha.test.ts confere os tempos; 1822 testes, gabarito com 47 casos iguais, três checks verdes. **Lição:** ao mudar o tempo de uma animação, medir a abelha contra a frente da escrita (getAnimations pausado, currentTime) em vez de conferir só o quadro final.

## Ajuste da 0d-2: o favo só aparece se a espera demorar, e a versão rápida (PR #79, commit 82835db, 01/12/2026)
**Achado pelo Francisco ao ver a Prévia no Windows:** o carregando da Prévia "ainda está bugado", e a espera é rápida demais para a animação completar. **Medido no Chrome:** uma atualização comum da Prévia dura 20 a 30 ms; o favo (2,5 s) aparecia, mostrava a primeira linha e sumia, como um piscar.

**Escolha do Francisco (vendo um GIF de comparação): "só aparece se demorar, e rápida":**
- **`src/marca/espera.ts` (novo):** `criarEspera` e o hook `useEsperaVisivel`. A espera só aparece depois de 0,3 s (`ATRASO_DA_ESPERA`) e, aparecendo, fica pelo menos 0,87 s (`MINIMO_DA_ESPERA`), o tempo de o favo se escrever; se a espera recomeça enquanto ainda aparece, continua sem sumir e voltar. Usada no "atualizando…" da Prévia (`avisarAtualizando`) e no favo do botão "Montando o PDF…" (`favoNoPdf`; o texto do botão muda na hora).
- **`<Escrevendo rapida />` (classe `.mk-rapida`, abelha.css):** cada linha 0,15 s, uma a cada 0,18 s, 0,87 s ao todo; a abelha junto (`mk-escreve-abelha-rapida`, mesmas posições, só os tempos mudam) e a respiração começa em 0,97 s. A de 2,5 s fica só na primeira montagem da Prévia ("Montando as páginas…", 48 px).
- **Efeito esperado:** no uso normal a Prévia quase não mostra mais o favo (a atualização é mais curta que 0,3 s); ele aparece em trabalhos grandes ou na primeira montagem. Se parecer "muda" demais, as saídas são diminuir o atraso ou mostrar só o ponto (perguntar antes).

**Conferido:** Chrome de verdade com o foco no editor: edição comum, o favo nunca aparece; com o worker atrasado (450 ms e 1500 ms), aparece depois de ~0,3 s e fica 875 ms e 1206 ms; a classe e as animações reais (`mk-rapida`, 150 ms por linha, abelha de 870 ms); com "reduzir movimento", sem animação. Testes novos (espera.test.ts, com relógio falso; o sincronismo da versão rápida em abelha.test.ts); 1829 testes, gabarito com 47 casos iguais, três checks verdes.

**Lições:** (1) animação de espera tem de ser pensada para o tempo real da espera (medir antes: aqui eram 20 ms, e não os segundos que se supunha); (2) nos roteiros do Chrome, devolver o foco ao editor antes de digitar: depois de clicar no botão "Prévia", a barra de espaço clica no botão e fecha a Prévia (as primeiras medições deste ajuste saíram falsas por isso); (3) para simular uma montagem lenta, atrasar `Worker.prototype.postMessage`; o limitador de CPU não pega os workers.

## Ajuste da 0d-2: a prévia não trava ao carregar (PR #80, commit 1de6c05, 01/12/2026)
Feito no Sonnet. **Achado pelo Francisco:** o favo da primeira montagem da Prévia ainda era o lento, e o ponto travava quando o PDF carregava, até as páginas aparecerem.

**Causa (medida no Chrome, trabalho de 300 parágrafos, 38 páginas, ~5 MB de SVG, mais de 100 mil elementos):** a tela parava ~1,6 s quando o SVG entrava (tarefas longas de 1035 e 628 ms). Duas partes: (1) o bloco `<style>` que o Typst põe dentro do SVG; cada vez que um `<style>` entra na página, o navegador refaz o estilo da janela inteira, editor incluído (~0,65 s sozinho, mesmo com o SVG quase vazio); (2) o estilo e o desenho das dezenas de milhares de peças das páginas. As animações do favo (SVG) rodam na linha principal e param junto.

**Correção:**
- **`tirarEstilos` (src/conversor/motor.ts):** `motor.previa()` devolve o SVG sem os `<style>`. As regras que valem foram para o App.css, presas a `.previa-paginas` (`svg { fill: none }` agora só na prévia; a seleção do texto usa `color-mix` do `--destaque` a 35%, em vez do azul fixo do Typst, porque o teste do tema proíbe cor solta).
- **src/telas/paginas-do-svg.ts (novo):** `dividirPaginas` separa o SVG em esqueleto (as páginas `g.typst-page` vazias, no lugar) e o conteúdo de cada página (devolve null se não reconhecer a forma, e aí entra o SVG inteiro, como antes); `paginasParaMontar` diz quais páginas estão à vista ou a menos de meia altura da janela.
- **Previa.tsx:** a tela recebe o esqueleto; `montarAsVisiveis` põe o conteúdo nas páginas à vista ao montar e ao rolar ou redimensionar (um `requestAnimationFrame` por vez). As páginas já montadas ficam montadas. O `acompanhar` (seguir o cursor) não mudou.
- **O favo de 48 px da primeira montagem usa a versão rápida** (`<Escrevendo altura={48} rapida />`). A versão de 2,5 s não é mais usada em nenhum lugar (fica no CSS).

**Conferido:** as paradas caíram de ~1,6 s para ~0,1–0,3 s (as que sobram são o desenho das primeiras páginas e de quem rola); no Chrome, as páginas aparecem certas no topo e no meio, sem `<style>` na prévia; texto curto igual. Testes novos (paginas-do-svg.test.ts, motor-estilos.test.ts: esqueleto + conteúdos refazem o SVG exatamente); 1838 testes, gabarito com 47 casos iguais, tsc limpo, três checks verdes. **O Francisco aprovou o merge.** Falta ver no WebView2 do Windows.

## 0d-4: a abelha monta a página e ela vira colmeia (PR #81, commit 9ec217d, 01/12/2026)
Feita no Opus. **Ideia do Francisco:** a abelha monta os parágrafos em forma de página e depois eles viram a colmeia. Viu três versões em GIF (A: escreve a página e depois vira colmeia; B: cascata, cada linha vira colmeia logo depois de escrita; C: como a A, com uma folha branca atrás) e escolheu **a A**. Ao ver a A pronta (1,38 s, sozinha), achou **rápida demais** e pediu que **a colmeia só viesse quando o carregamento terminasse**, e que na Prévia as páginas aparecessem logo depois disso ("dá a sensação de que a abelha está montando a página").

**Como ficou:**
- **Enquanto espera (abelha.css):** as linhas se escrevem na forma de página (`d: var(--mk-pagina)`, a mesma de `LINHAS_DA_PAGINA`), no ritmo calmo (0,425 s por linha, uma a cada 0,525 s, 2,525 s); a abelha segue a frente da escrita (`mk-escreve-abelha`, posições da página: -223/322 na primeira, -322/322 nas do meio, termina em 8px 0, o ponto da página) e respira ali (`mk-respira`, a partir de 2,6 s).
- **Quando a espera acaba (`terminarAEscrita`, Marca.tsx, por Web Animations):** as animações da escrita andam 5× mais rápido (`ACELERAR_AO_TERMINAR`) até acabar; a respiração para; as linhas viram favo, todas juntas (`d` da página para o do favo, `VIRAR_COLMEIA` = 450 ms, `cubic-bezier(0.65, 0, 0.35, 1)`), a abelha vai do ponto da página ao ponto final; a colmeia fica à vista `COLMEIA_A_VISTA` = 200 ms e o desenho avisa (`aoTerminar`). Sem movimento (reduzir movimento, ou sem `getAnimations`), avisa na hora. `Escrevendo` ganhou `pronto` e `aoTerminar`; saiu a versão `rapida`.
- **src/marca/espera.ts:** `useEspera(ativa)` → `{ visivel, pronto, terminou }`; estados escondida / esperando / terminando. Aparece depois de 0,3 s (igual); quando a espera acaba, fica "terminando" até o desenho avisar (folga de 3 s, `FOLGA_PARA_TERMINAR`). Saiu o `MINIMO_DA_ESPERA`.
- **Prévia:** a primeira montagem mostra o carregando até a página virar colmeia (`entregue`); só então as páginas. O "atualizando…" segue a mesma regra (as páginas novas entram na hora; o favo pequeno acaba depois).
- **Botão do PDF:** segue "Montando o PDF…" (desligado) até a colmeia terminar.
- **Lugar e tamanho:** o carregando da primeira montagem fica **no meio do espaço livre da janela da Prévia** (`.previa` em coluna flexível, `.previa-espera` com `flex: 1 0 auto`, `justify-content: center`, `padding-bottom: 8vh`), **no tamanho original, 48 px** (o Francisco viu 96 px e preferiu o original).

**Conferido:** Chrome de verdade com a montagem atrasada: a página espera, vira colmeia e as páginas aparecem (GIF gravado); botão do PDF (o `d` da página enquanto espera, a virada em ~0,45 s, o botão volta 0,2 s depois); com reduzir movimento, favo parado e volta na hora; as páginas da Prévia e a rolagem iguais depois da coluna flexível. Testes novos (estados da espera; `terminarAEscrita` com um desenho de mentira); 1841 testes, gabarito com 47 casos iguais, três checks verdes. **O Francisco aprovou o merge.**

**Limites e notas:**
- Quando a espera acaba, o resultado aparece ~0,65 s depois (0,45 s de colmeia + 0,2 s), mais o que faltar de escrita (no máximo ~0,5 s). Falta o Francisco ver se isso incomoda no Windows.
- **No Mac** (WebKit não anima `d`): as linhas ficam na forma do favo e a virada não aparece; o resto funciona.
- O `d` dentro de `@keyframes`/Web Animations funciona no Chrome e no WebView2 (Chromium).

## 0d-5: a página se encaixa na colmeia com uma batida, e o carregando em todas as esperas (PR #86, commit f2e9e89, 01/12/2026)
Feita no Opus, durante a 4b (que corria em outra conversa: 4b-1 a 4b-3 já no `main`). **Pedido do Francisco:** a virada para colmeia com mais impacto, "um click mesmo sem som, como se tudo estivesse no lugar" (ele citou como referência de sensação a animação da logo do Nintendo Switch 2: duas peças que se atraem e travam; nada do desenho dela foi copiado).

**As rodadas de GIFs (em /tmp/colmeia/gera*.py, fora do repositório):**
1. Encaixe / Dominó / Pouso com onda → "o Encaixe é o que mais entra na minha visão";
2. Seco / Clique / Clique-claque → **A2, Clique**;
3. Ímã / Recua e encaixa / Ímã com batida → **Ímã com batida** (foi o primeiro estado do PR #86);
4. ritmos de escrita (atenção: os GIFs das rodadas 1 a 3 mostravam a escrita acelerada, 0,9 s, só para ficarem curtos; o programa escrevia em 2,5 s, e isso confundiu o Francisco; **nos próximos GIFs, usar o ritmo de verdade ou dizer na legenda**) → "a escrita pode ser um pouco mais rápida";
5. Tensão e estalo / Onda nas linhas / A abelha carrega → **onda nas linhas + a abelha carrega (mais sutil) + uma pausa maior antes**; das pausas 0,5 s e 0,8 s, escolheu **0,5 s**.

**Como ficou:**
- **Escrita (abelha.css):** 0,34 s por linha, uma a cada 0,42 s, 2,02 s ao todo (antes 2,525 s); a abelha em 2,02 s (mesmas porcentagens) e a respiração a partir de 2,1 s.
- **O encaixe (`terminarAEscrita`, Marca.tsx), depois que a página está pronta:** `PAUSA_ANTES` 500 ms com a página parada; nos últimos `CARGA.duracao` 350 ms dela, a abelha encolhe até `CARGA.ate` 0,85; `ATRACAO` 150 ms com as linhas puxadas acelerando (`cubic-bezier(0.5, 0, 0.75, 0)`); a batida corre as linhas **de baixo para cima** (`ONDA` 30 ms de uma para a outra); cada uma volta um fio (`RECUO` 7% do caminho, para o lado da página) em `TRANCO` 60 ms e assenta em `ASSENTAR` 90 ms; na batida, a abelha solta (`MOLA_DA_ABELHA`: 0,85 → 1,5 em 30 ms → 0,93 → 1,04 → 1 em 310 ms); depois `COLMEIA_A_VISTA` 200 ms. Peças novas: `misturarCaminhos` (o caminho do tranco; só a largura muda, nunca a altura) e `quadrosDoEncaixe` (os momentos de cada peça). Saiu `VIRAR_COLMEIA`.
- **O carregando igual em todas as esperas** (pedido do Francisco: "aplique de forma consistente"): a regra de `useEspera` (aparece só depois de 0,3 s; aparecendo, o texto fica até a colmeia) agora vale também em "Buscando no Crossref…" (Gaveta), "Lendo a imagem…" (a logo da faixa da capa e "Trocar a imagem…", FolhaEmFaixas), "Lendo o arquivo…" (a ficha da biblioteca, AberturaEmBlocos), "Procurando os trabalhos…" (Painel) e "Procurando os modelos…" (Galeria; `.vazio-esperando`). Os botões ficam desligados até a colmeia. Um teste em abelha.test.ts lista toda espera da interface e confere que cada uma tem `<Escrevendo … pronto … aoTerminar>`: **uma espera nova precisa entrar nessa lista**.
- **Defeito corrigido na Prévia:** na primeira montagem, o "atualizando…" do alto aparecia logo depois do carregando grande e fazia a virada de novo (a espera dele ficava "terminando" sem o desenho na tela e só sumia na folga de 3 s). Agora é `useEspera(atualizando && entregue)`: na primeira montagem, só o grande.

**Conferido:** Chrome de verdade, quadro a quadro, nos dois temas (a linha de baixo bate em 680 ms e a de cima em 840 ms, contando a pausa; a abelha 1 → 0,85 → 1,5 → 0,95 → 1); com a primeira montagem atrasada, só o carregando grande; numa atualização demorada depois, só o pequeno do alto; sem erros no console. 1901 testes, gabarito com 47 casos iguais, três checks verdes (uma falha de tipo no teste, na primeira rodada, corrigida). **O Francisco aprovou o merge.**

**Limites e notas:**
- Depois que o PDF fica pronto, ele aparece ~1,2 s mais tarde (pausa 0,5 s, encaixe ~0,45 s, colmeia à vista 0,2 s), mais o que faltar de escrita. Falta o Francisco sentir no Windows.
- As esperas da imagem, da ficha e do Crossref não foram provocadas no Chrome daqui (dependem de escolher arquivos e de internet): conferir no Windows.
- No Mac, a virada (o `d`) continua sem animar; o pulso da abelha (scale) anima.

## 0d-6: dois tamanhos de espera; nas pequenas, a abelha escreve palavrinhas e volta voando (PR #87, commit 0aae24c, 01/12/2026)
Feita no Opus. **Pedido do Francisco:** o carregando completo (escreve, pausa e encaixa) é "pesado" demais para toda espera.

**As rodadas de GIFs (/tmp/colmeia/leve.py, abelhas.py, voo.py, voo2.py, palavras.py, fora do repositório):**
1. Hoje / A só a abelha / B favo sem encaixe → "só a abelha, mas me dê mais opções"; e a animação completa vale na **Prévia e no "Montando o PDF…"**;
2. Respira / Ponto final / Batida / A abelha escreve → respondeu "Ponto final" sem querer (o PR #87 chegou a ter essa versão); preferia **"A abelha escreve"**, ligada **à ideia do voo**;
3. 4 / Volta voando / Voa até o ponto final / As duas → **"Volta voando"**, "desenvolva mais";
4. Volta voando / Recolhe a linha / Pouso macio / Palavras → **"Palavras"**, com **mais espaço para os passinhos e as palavrinhas do mesmo tamanho**.

**Como ficou:**
- **Esperas grandes (`Escrevendo`, a animação completa):** a primeira montagem da Prévia e o "Montando o PDF…".
- **Esperas pequenas (`AbelhaDaEspera`, Marca.tsx; `.mk-palavras`, abelha.css):** antes do texto, a abelha escreve três palavrinhas iguais (4 px, a 0, 7 e 14 px), com um saltinho (1,5 px) de uma para a outra, e volta voando num arco (até 8 px para cima) para o começo, enquanto as palavrinhas se apagam; ciclo de 1,35 s. Quadros-chave gerados por roteiro (51 quadros, ~27 ms), por isso tantos no CSS. Quando a espera acaba, `terminarAsPalavras` pausa tudo onde está e a abelha dá um pulso (`PULSO_DAS_PALAVRAS`: até 1,7 em 350 ms); então some. Parada (reduzir movimento): as três palavrinhas e a abelha depois delas. No código, o texto da espera vem sem "…": as reticências voltam enquanto a abelha não aparece (`Buscando no Crossref{visivel ? "" : "…"}`). Vale em "atualizando" (Prévia), "Buscando no Crossref", "Lendo a imagem" (logo da capa e "Trocar a imagem"), "Lendo o arquivo" (ficha), "Procurando os trabalhos" e "Procurando os modelos".
- **O voo:** o primeiro movimento da abelha para cima (as linhas continuam sem subir nem descer). Prepara o voo da citação à lista, ainda em aberto.
- **O teste das esperas (abelha.test.ts)** tem duas listas, grandes (`<Escrevendo … pronto … aoTerminar>`) e pequenas (`<AbelhaDaEspera pronto … aoTerminar … />`): **uma espera nova precisa entrar numa delas**. Saíram `PontoDeEspera`, `terminarOPonto` e `.vazio-esperando`.

**Conferido:** Chrome de verdade nos dois temas, com a montagem atrasada: primeira montagem só o carregando grande; atualização demorada só as palavrinhas no alto (GIF gravado do programa); sem erros no console. 1908 testes, gabarito com 47 casos iguais, três checks verdes. **O Francisco aprovou o merge.**

**Limites e notas:** as esperas da imagem, da ficha e do Crossref não foram provocadas daqui (conferir no Windows). Agora há duas abelhas com repetição infinita no CSS (a respiração do carregando e as palavrinhas); o teste conta 5 `infinite`.

## Fim da 0d: documentos atualizados (01/12/2026)
claude/instrucoes-de-trabalho.md (o mapa: o próximo passo é a 4b; o prompt da 0d virou histórico), o trecho da 0d em claude/v2-modelos-configuraveis.md, claude/pendencias.md ("Deixado pela 0d"), claude/v2-identidade-visual.md (a abelha na interface), claude/v2-marca-revisao.md e claude/prompt-v2-etapa-4b.md (o que a 0d mudou no Painel e no cabeçalho e o estado vazio da galeria).
