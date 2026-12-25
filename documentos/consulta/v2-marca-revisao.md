# Marca do Apud: a regra do kit v5, "a colmeia que pinga" no desenho do Francisco (23/12/2026), com o registro dos kits v2, v3 e v4

Continuação de claude/v2-identidade-visual.md (decisão 3). O Francisco aprovou o **favo de parágrafo com recuo e abelha maior** (quadro 22) e o nome em **Outfit Medium**. O kit completo, com aplicações, está no **quadro 23**. **A troca da marca no app entrou no plano da V2 como a parte 0d**, entre a 4a e a 4b (decisão 36 de claude/v2-modelos-configuraveis.md). **A 0d-1 (PR #76, 01/12/2026) já trocou a marca no app** (claude/estado-v2-etapa-0d.md).

**Kit atual: o kit v5, "a colmeia que pinga" no desenho do Francisco** (23/12/2026; no programa desde a R16c): https://claude.ai/artifact/9vBGDGfANYghjBYR1bDPq6 (só o Francisco abre). A regra dele está logo abaixo, em "A regra da marca, kit v5". O resto deste documento é registro: onde discordar dela, vale ela.

**Kit de antes: o kit v4** (22/12/2026; no programa só na R16): https://claude.ai/artifact/7xjKjBXiofjv7kdg5CByRA (só o Francisco abre).

**Kit de antes: o kit v3, "tinta e mel"** (20/12/2026): https://claude.ai/artifact/LKidM3xLdmNqfybLAzrBPA (só o Francisco abre).

Canvas dos kits de antes: https://claude.ai/artifact/RMdQK1BABxVrZfoyvLdxYs
- quadro 23 = kit v2, substituído pelo kit v3 em 20/12/2026;
- quadro 18 = kit v1, substituído.

Apresentação do kit (20 slides): https://claude.ai/artifact/LoZ5GEu9tFgTZX235focP7

> **Nota (etapa 10, 20/12/2026).** O aplicativo passou para o kit de cores "tinta e mel" (R10a): o cobalto saiu das telas, e o mel ficou só para a marca, a letra da citação e do valor mudado, o "onde você está" e a pasta Mel (R10e, 21/12/2026: a citação é só a letra em mel escuro, sem fundo) (`documentos/consulta/sistema-de-design.md`, seção 2). A regra do kit v3 entrou na R10b, a do kit v4 a substituiu na R16, e a do kit v5, na R16c. O texto de depois não foi apagado: onde ele discorda da regra do kit v5, vale a do kit v5.

## A regra da marca, kit v5 "a colmeia que pinga", no desenho do Francisco (aprovada por ele em 23/12/2026)
- **O desenho:** uma colmeia de **quatro linhas** de cantos macios, com recuo na primeira. A segunda linha traz um **pingo de mel**, que desce até perto da **abelha**: a bolinha embaixo dele, no lugar do ponto final. A terceira linha se curva para dar lugar ao pingo. Tudo é feito de curvas de verdade e mora em `src/marca/desenho.ts`, que saiu do kit: **não redesenhar à mão**, e nunca escrever a quantidade de linhas como número fixo.
- **O nome "apud":** como desenho, com as **pontas retas e um canto arredondado em cada letra** (decisão do Francisco). A colmeia fica **no meio da altura do nome**, do alto do "d" ao pé do "p".
- **A bolinha nunca encosta no pingo,** parada ou em movimento (um teste confere). A única hora em que os dois se tocam é quando a gota nasce de dentro do pingo, no mel pingando.
- **A abelha** é sempre a bolinha, uma só por tela, sem asas, listras nem carinha. Junto da colmeia, de tinta (branca no escuro); sozinha, de mel.
- **As cores:** um mel só, `#ffb113`, igual nos dois temas. O nome e a bolinha são de tinta (`#271602`) no claro e brancos no escuro. Nenhum outro amarelo entra na marca. O nome nunca vai em mel, e branco sobre mel não pode. Numa cor só, tudo em tinta ou tudo em branco.
- **A palavra "editor":** `#6b5a48` no claro e `#c9b8a3` no escuro (`--logo-2`), pequena, embaixo do nome, à direita. Só nas versões grandes do logo (hoje, a janela "Sobre o Apud Editor"); no alto do programa, só "apud".
- **O movimento do mel:** ele **sempre entra da esquerda para a direita**: nasce na linha, corre por ela enquanto engrossa e só então pinga no lugar. **Nunca desce direto da linha.** Os números estão em `src/marca/mel.ts`, também do kit: não ajustar à mão.
- **O resto do movimento:** só a largura das linhas muda, nunca a altura; a única exceção é o mel. A abelha não pisca, não treme e não gira. Com "Reduzir o movimento", tudo aparece parado e pronto.
- **O mouse em cima do símbolo, "o favo vira página":** o pingo se recolhe, as linhas viram um parágrafo e a bolinha vai para o fim da última. Na volta, a bolinha chega antes, e o mel corre pela linha e pinga por último.
- **As três esperas,** cada uma no seu lugar:
  - **a página que se escreve e vira colmeia** (`Escrevendo`): só onde o programa monta páginas, a primeira montagem da Prévia e o exportar. No fim, o mel chega pela linha e pinga;
  - **a abertura do logo** (`LogoSeAbrindo`): só na tela de abertura do programa (25/12/2026, escolha do Francisco). As linhas se escrevem, o mel chega, a gota cai e vira a abelha, e as letras do nome sobem uma a uma;
  - **o mel pingando** (`MelPingando`, uma volta a cada 2 s): as outras esperas com espaço, a troca da pasta dos trabalhos e as duas janelas de Importar obras. O pingo solta a gota, que cai e vira a bolinha;
  - **as palavrinhas e a abelha** (`AbelhaDaEspera`): todas as outras, sempre antes do texto.
- **O vazio:** a colmeia apagada, com o lugar da bolinha em pontilhado, e a abelha longe. Parado.
- **O ícone do programa:** um quadrado de cantos redondos cor de mel (`#ffb113`), com a colmeia e a bolinha de tinta (`#271602`), sem folha, sem borda e sem sombra. É igual nos dois temas do Windows. Nos tamanhos pequenos, a mesma colmeia tem as linhas encaixadas em pixels inteiros, para não borrar. As medidas estão em `scripts/icone-do-programa.ts`, que grava todos os arquivos.
- **O ícone do .apud:** a folha de canto dobrado, com a colmeia de mel e a bolinha de tinta (`scripts/icone-do-trabalho.ts`).

## A regra de antes, kit v4 "a colmeia que pinga" (aprovada pelo Francisco em 22/12/2026)
> **Substituída pelo kit v5 na R16c (23/12/2026).** Fica como registro. Mudaram o desenho da colmeia e do nome, as cores, o jeito de o mel chegar e os ícones; os lugares das três esperas são os mesmos.

- **O desenho:** uma colmeia de **quatro linhas** de cantos macios, com recuo na primeira. A segunda linha traz um **pingo de mel**, que desce até perto da **abelha**: a bolinha no fim da última linha. O nome "apud" é em Outfit SemiBold, como desenho. Tudo mora em `src/marca/desenho.ts`, que saiu do kit: **não redesenhar à mão**, e nunca escrever a quantidade de linhas como número fixo.
- **A bolinha nunca encosta no pingo,** parada ou em movimento (um teste confere).
- **A abelha** é sempre a bolinha, uma só por tela, sem asas, listras nem carinha. Junto da colmeia, de tinta (branca no escuro); sozinha, de mel.
- **As cores são as do kit v3:** colmeia de mel (`#e8a200` no claro, `#f4b92a` no escuro), nome e bolinha de tinta (`#201e19`) no claro e brancos no escuro. Nenhum outro amarelo. O nome nunca vai em mel, e branco sobre mel não pode. Numa cor só, tudo em tinta ou tudo em branco.
- **A palavra "editor":** em Outfit Regular, cinza (`--texto-2`), pequena, embaixo do nome, à direita. Só nas versões grandes do logo (hoje, a janela "Sobre o Apud Editor", 34 px); no alto do programa, só "apud", com 30 px.
- **O movimento:** só a largura das linhas muda, nunca a altura. **A única exceção é o pingo,** que desce e se recolhe. A abelha não pisca, não treme e não gira. Com "Reduzir o movimento", tudo aparece parado e pronto.
- **O mouse em cima do símbolo, "o favo vira página":** o pingo se recolhe primeiro, as linhas viram um parágrafo e a bolinha vai para o fim da última. Na volta, a bolinha chega antes, e o mel pinga por último.
- **As três esperas,** cada uma no seu lugar:
  - **a página que se escreve e vira colmeia** (`Escrevendo`): só onde o programa monta páginas, a primeira montagem da Prévia e o exportar;
  - **o mel pingando** (`MelPingando`): as outras esperas com espaço, a troca da pasta dos trabalhos e as duas janelas de Importar obras. A gota se solta, cai e vira a bolinha;
  - **as palavrinhas e a abelha** (`AbelhaDaEspera`): todas as outras, sempre antes do texto.
- **O vazio:** a colmeia apagada, com o lugar da bolinha em pontilhado, e a abelha longe. Parado.
- **O ícone do programa:** um quadrado de cantos redondos cor de mel (`#f4b92a`), com a colmeia e a bolinha de tinta, sem folha, sem borda e sem sombra. É igual nos dois temas do Windows. Em 16, 20 e 24 px, cada tamanho tem um desenho próprio, na grade dele. As medidas estão em `scripts/icone-do-programa.ts`, que grava todos os arquivos.
- **O ícone do .apud:** a folha de canto dobrado do kit v3, com a colmeia nova (`scripts/icone-do-trabalho.ts`).

## A regra de antes, kit v3 "tinta e mel" (aprovada pelo Francisco em 20/12/2026)
> **Substituída pelo kit v4 na R16 (23/12/2026).** Fica como registro (as cores valeram até a R16c).

- **Entra:** o favo é de mel; o nome "apud" é de tinta, e branco no escuro. O mel é a cor da marca, e a tinta, a da letra.
- **Continua:** o desenho do favo e do nome, sem mexer (`src/marca/desenho.ts`); a abelha é o ponto, uma só por tela, sem asas, listras nem carinha; o movimento.
- **A palavra "editor" (R12b, decisão do Francisco, 21/12/2026):** em Outfit Regular, como desenho, em cinza (`--texto-2`, nunca mel), pequena, embaixo do nome, alinhada à direita com o fim do "d". Entra só nas versões grandes do logo (hoje, a janela "Sobre o Apud Editor"); o cabeçalho do programa fica só com "apud".
- **A abelha:** junto do favo, de tinta (branca no escuro); sozinha, de mel.
- **Um mel só:** `#e8a200` no claro e `#f4b92a` no escuro, no logo, nas animações, no "Salvo" e nos ícones. Nenhum outro amarelo entra na marca. O teste `scripts/icones.test.ts` confere que o roteiro dos ícones usa o mesmo `mel` do tema.
- **Por fundo:** no claro, favo de mel, nome e abelha de tinta (`#201e19`); no escuro, favo no mel do escuro, nome e abelha brancos; sobre o mel ou numa cor só, tudo em tinta (ou tudo em branco, sobre foto escura). O nome nunca vai em mel, e branco sobre mel não pode (2,2:1).
- **Espaço e tamanhos:** os de antes (abaixo). A colmeia (a padronagem) fica ao lado do logo e do texto, nunca por baixo.
- **O ícone do programa, "papel":** uma folha clara (`#fffdf7`) de cantos redondos, sem borda, solta do fundo por uma sombra leve (`#4a3a10`), com o favo de mel e a abelha de tinta. Três desenhos pelo tamanho: o grande (acima de 64 px), o médio (de 32 a 64 px, com a sombra mais forte) e o pequeno (16, 20 e 24 px, na grade de 16, com a sombra virando só o fio de baixo). Desde a R10g (21/12/2026), a folha ocupa 99% do quadro e o favo, cerca de 74% da folha (no pequeno, a folha ocupa os 16 px de largura, e o favo, 12 deles). As medidas estão no roteiro `scripts/icone-do-programa.ts`, que grava todos os arquivos. Igual nos dois temas do Windows. Há nove ícones de reserva, em outras cores, guardados no kit: não entram no programa.
- **O ícone do arquivo .apud:** a mesma folha com o canto dobrado (folha `#fffdf7`, dobra `#f4f2ea`, borda `#a39b86`), o favo de mel e a abelha de tinta, também em 16 px (`scripts/icone-do-trabalho.ts`).
- **Sai:** o cobalto, o azul claro e a regra "o amarelo fica fora da marca, e a abelha nunca é amarela".

> **Nota (R4c, 15/12/2026).** A etapa 4 da reforma (a direção visual, `documentos/consulta/reforma-decisoes-visual.md`) mudou quatro coisas deste kit, dentro do aplicativo. O texto abaixo não foi apagado; vale como estava, fora do que as quatro notas diante dele dizem.
> - **A letra dentro do aplicativo muda (R4a):** a IBM Plex Sans (licença OFL) troca a Open Sans (interface) e a Source Serif 4 (texto longo) da decisão "Letras" do kit (item 4, abaixo). O logo (o favo e o nome "apud" em Outfit Medium, como desenho) não muda.
> - **O vermelho entra no kit, só para as ações perigosas** (apagar, sem volta; R4b-4 e R4b-5): #C83C3C no tema claro e #F28B82 no escuro, com a letra do botão em #3B0A0A no escuro. Ele nunca entra como cor da marca nem em avisos comuns; a decisão "amarelo, vermelho e verde ficam fora da marca" (item 3 do kit) continua valendo para a marca, e passa a valer com esta exceção para o aplicativo.
> - **O vazio novo troca o da 0d-2** (o favo apagado com a abelha parada, decisão 5b de `v2-identidade-visual.md`): agora é "a abelha saiu de casa" — o favo apagado, um anel de pontos no lugar da abelha, e o voo pontilhado até a abelha, que pousa longe, parado, sem animação. Entra no item 7 do kit ("estado vazio"), para todos os vazios do Apud. Os arquivos estão em `documentos/consulta/reforma-visual/vazio-claro.svg` e `vazio-escuro.svg`.
> - **O ponto (a abelha) fica só para o "Salvo"** (R4b-3): a regra "a abelha é o ponto, uma só por peça" (seção "A abelha", abaixo) continua, mas no aplicativo o ponto não aparece mais em outra marca (como "diferente da norma", que passou a ser só a cor do valor, sem ponto).

## A marca
- **Símbolo: favo de parágrafo.**
  - Cinco linhas cortadas pelas bordas de um hexágono de topo reto (como texto justificado), com cantos macios (soft 0,26 da espessura).
  - **Recuo** na primeira linha (1,25 vez a espessura), como o recuo de parágrafo da ABNT.
  - A última linha vai até o meio e termina na **abelha**: o ponto, com 1,32 vez o raio do ponto antigo.
  - Não usar cápsulas centralizadas: parecem equalizador de app de música.
  - História: Sêneca, carta 84 (as abelhas colhem de muitas flores e fazem um mel próprio). A abelha leva uma ideia de um texto a outro, o "citado por" de *apud*.
- **Nome:** "apud" em Outfit Medium (500), track −8 em 920, sem ponto, sem efeitos.
- **Favo e nome:**
  - mesma altura (topo do "d" ao pé do "p");
  - linha do favo com a espessura da haste (fill_ratio 0,60);
  - vão de 0,24 da largura do favo;
  - na versão vertical, vão de 150 para um favo de 1000 de altura.
- **Cores por fundo** (substituídas pelo kit v3, acima):
  - claro: favo cobalto, nome e abelha grafite;
  - escuro: favo azul claro, nome e abelha brancos;
  - sobre o cobalto: favo e nome brancos, abelha azul claro;
  - uma cor só: grafite ou branco.
- **Ícone** (substituído pelo "papel" do kit v3, acima):
  - principal: favo branco e abelha azul claro sobre cobalto;
  - escuro: favo azul claro e abelha branca sobre grafite;
  - claro: favo cobalto e abelha grafite sobre branco.
- **Ícone de 16 a 23 px, desenhado no grid:** linhas de 2 px nas alturas 2/5/8/11, nas faixas x 6–12, 3–13, 3–13 e 4–8 (recuo na primeira); abelha 2×2 em x 10, y 11.

## A abelha (regras)
- É sempre o ponto: nunca asas, listras ou carinha. Assim respeita a regra inicial de "sem mascote".
- Uma só por peça (a cor: kit v3, acima).
- Pousa no fim da linha.
- Voa em pontilhado curvo.
- Cor (substituída pelo kit v3, acima: junto do favo, de tinta; sozinha, de mel):
  - no claro, grafite no logo e cobalto na interface;
  - no escuro, branco ou azul claro;
  - sobre o cobalto, azul claro ou branco;
  - nunca amarelo.

## Movimento: o parágrafo se escreve
O Francisco lembrou que, nas animações, a colmeia é formada por **linhas de parágrafo**. Por isso, o favo nunca aparece pronto: **é escrito**.
- As linhas nascem da esquerda para a direita, uma por vez, na ordem de leitura. A primeira começa no recuo; cada uma leva cerca de 0,4 s.
- **"A abelha escreve"** (padrão, também usada como carregamento; no app, desde a 0d-2, o favo se escreve uma vez e a abelha respira até a espera acabar, em vez de repetir): a abelha vai na ponta de cada linha e no fim fica como ponto final, com um pequeno quique.
- **"Ponto final"**: as linhas se escrevem sozinhas e a abelha chega voando em curva para fechar.
- **"Colmeia sendo escrita"** (abertura do site): as células são escritas uma a uma, e só a última, inteira e à direita do meio, ganha a abelha em cobalto (no kit v3, de mel).
- **Nunca:**
  - linhas subindo e descendo, crescendo a partir do centro ou mudando de altura (vira equalizador de som);
  - abelha piscando, tremendo ou girando.
- Movimento sai rápido e chega macio. Com "reduzir movimento", o favo aparece escrito, com a abelha parada.
- **Ao passar o mouse, no app: "o favo vira página"** (escolha do Francisco na 0d-1, 01/12/2026, entre dez ideias; PR #76). Enquanto o mouse está em cima do favo, as linhas se alinham num parágrafo justificado (pontas retas, recuo na primeira, a última curta) e a abelha anda até o fim da última, com um quique; ao sair, volta a ser favo. Só a largura muda, nunca a altura. **"A abelha escreve" fica para o carregamento** (0d-2). Detalhes em claude/v2-identidade-visual.md (decisão 5) e claude/estado-v2-etapa-0d.md.
- **Implementação de referência:** apps.py
  - escrevendo(fim='pousa' ou 'chega'): ciclo de 5 s; cada linha é revelada por um clipPath de largura animada;
  - colmeia_escrita: ciclo de 9 s;
  - ambas em SVG SMIL.
  - No app, reproduzir com CSS/JS respeitando prefers-reduced-motion.

## Kit v2 (quadro 23; as cores foram substituídas pelo kit v3, acima)
1. Versões: horizontal, vertical, nome e símbolo.
2. Ícone, com o de 16 px ampliado.
3. Cores e contrastes:
   - paleta: cobalto #1248D2, grafite #262626, branco #FFFFFF, azul claro #8EABFF;
   - fundos de apoio: #F6F8FC e #1A1B1E;
   - pares permitidos: grafite/branco 15,1; cobalto/branco 7,3; azul claro/fundo escuro 7,7; branco/fundo escuro 17,2; azul claro/grafite 6,8; azul claro/cobalto 3,3 (só formas);
   - pares proibidos: azul claro/branco 2,2; cobalto/grafite 2,1; cobalto/fundo escuro 2,4;
   - amarelo, vermelho e verde ficam fora da marca.
4. Letras, todas OFL:
   - Outfit: marca e títulos;
   - Open Sans: interface;
   - Source Serif 4: texto longo e o itálico de *apud*, porque a Outfit não tem itálico.
5. A abelha: regras e as animações em que o parágrafo se escreve.
6. Padronagem: a colmeia, com versões claro, escuro, cobalto e com voo. Os tons saem do cobalto misturado ao fundo (86% nas linhas, 78% nos pontos).
7. No app:
   - carregando (a abelha escreve);
   - "Salvo" pulsando;
   - estado vazio;
   - da citação à referência: num *apud*, a abelha pousaria na obra consultada, que é a que vai para a lista segundo a NBR 10520. **Ideia em aberto:** o Francisco ainda não sabe se funciona e decide depois;
   - progresso das seções como células.
8. Fora do app:
   - site, com a colmeia sendo escrita ("Você escreve. O Apud cuida da norma.");
   - post 1080×1080;
   - capa de slides;
   - adesivos: favo, nome, "apud · citado por" e "(Eu, 2026)".
9. Regras:
   - área de proteção: altura-x;
   - mínimos: horizontal 100 px/25 mm, vertical 72 px/18 mm, nome 56 px/14 mm, ícone 24 px, pequeno 16–23 px;
   - proibido: esticar; abelha em cor de aviso; ponto no nome; cobalto no escuro; efeitos; tirar o recuo; desenhar a abelha; redigitar o nome; girar.
10. Arquivos.

**Arquivos:** apud-kit-v2.zip, também na pasta kit-v2 do apud-marca.zip.
- Pastas 1-imagotipo-horizontal, 2-imagotipo-vertical, 3-nome, 4-simbolo, 5-icone, 6-padronagem, 7-animacoes, 8-aplicacoes e 9-regras.
- Em 7-animacoes: abelha-escreve claro/escuro/ícone, ponto-final claro/escuro, carregando claro/escuro e colmeia-sendo-escrita.
- favicon.ico com 16/32/48.
- LEIAME.txt.
- **Para a 0d:** os arquivos precisam chegar ao repositório. O Francisco anexa o apud-kit-v2.zip na conversa da 0d (o Claude não guarda arquivos entre conversas), ou o Claude os gera de novo pelos geradores abaixo. **Na 0d-1**, o desenho do favo, da abelha e do nome entrou em src/marca/desenho.ts, os ícones em src-tauri/icons e o favicon em public/favicon.ico; a 0d-2 ainda precisa do zip, se quiser partir das animações do kit (7-animacoes).

**Geradores (Python, com shapely):**
- kit2.py: versões, ícones, 16 px e regras;
- apps.py: padronagem, adesivo, escrevendo e colmeia_escrita;
- favo2.py: paragrafo;
- letra4.py: nome.

## Onde cada peça entra no plano (decisão 36)
- **0d-1, trocar a marca: feita** (PR #76, 01/12/2026): símbolo do cabeçalho, logotipo favo + "apud" (Painel, assistente e "Sobre"), ícones do programa e favicon, e a animação "o favo vira página" no lugar do "Digitando". claude/v2-identidade-visual.md (decisões 3, 4 e 5) atualizado.
- **0d-2, a abelha na interface: feita** (PR #77, 01/12/2026): o carregamento ("A abelha escreve" numa versão em que o favo se escreve uma vez e só a abelha respira até a espera acabar: Prévia e botão do PDF), o ponto ao lado do "Salvo" (apagado ao salvar, firme com um pulso ao salvar) e o favo apagado com a abelha parada nas telas vazias (Seus trabalhos sem trabalhos e a gaveta sem fontes). Tudo com "reduzir movimento". Ver claude/v2-identidade-visual.md (decisão 5b) e claude/estado-v2-etapa-0d.md.
- **4b:** a galeria e o seletor de modelo já nascem com a marca nova.
- **Redesenho (depois da V2; decisão 39, 07/12/2026):** o progresso das seções como células, para julgar com o visual novo.
- **Depois da V2, na abertura ao público:** site, posts, capa de apresentação e adesivos.
- **Em aberto, sem lugar no plano:** o voo da abelha da citação à lista de referências. O Francisco decide depois se entra. Se entrar, só na 5d ou depois dela, porque precisa da lista como texto no editor.

## Histórico das rodadas (resumo)
- **Quadros 1 a 8:**
  - diagnóstico: o ponto sobre o cursor formava "Ai";
  - três direções;
  - kit da direção 1;
  - escrita, imagotipos, tipos de símbolo;
  - favo de parágrafos (quadro 7);
  - favo e nome conversando, com um ponto só no favo (quadro 8).
- **Quadros 9 a 17 (letra do nome):**
  - recusados: bico de pena, respiro, Source Sans, mel, célula, itálico/mono/grifo;
  - escolhida a **Outfit Medium** entre seis letras limpas (quadro 17).
- **Quadro 18:** kit v1, com o favo de quinas vivas.
- **Quadro 19:** favo mais redondo (cantos suaves, cápsulas, redondo, cúpula).
- **Quadro 20:** aplicações e a ideia do ponto-abelha, sugerida pelo Francisco.
- **Quadro 21:** favo amigável em cápsulas com 4 jeitos de abelha. Escolhida a **abelha maior**.
- **Quadro 22:** favo de parágrafo (justificado, com recuo, com palavras). Escolhido o **com recuo**, porque as cápsulas pareciam app de música.
- **Quadro 23:** kit completo v2. Em seguida, as animações foram refeitas para "o parágrafo se escreve".
- **Apresentação:** 20 slides com o kit inteiro, com as animações tocando ao apresentar.
- **0d-1 (01/12/2026), a animação do mouse no app:** as cinco linhas se escrevendo (longa e rápida demais), só a última linha (pouca personalidade), dez ideias em GIF e a escolha de "justificar", que virou **"o favo vira página"**, enquanto o mouse fica.
