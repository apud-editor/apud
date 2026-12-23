# Apud v2: identidade visual e interface (decisões de 23/11/2026; marca trocada na 0d-1, 01/12/2026)

> **Marca nova no app desde a 0d-1 (PR #76, 01/12/2026; claude/v2-marca-revisao.md e claude/estado-v2-etapa-0d.md).** O favo de parágrafo com a abelha e o nome "apud" em Outfit Medium substituíram o "A com linha, cursor e ponto" e o "Apud.". **As decisões 3 (ícone), 4 (o logotipo no Painel) e 5 (a animação) abaixo já são as novas.** Continuam valendo: a paleta e as cores dos dois temas, a Open Sans da interface, o cabeçalho de dois andares, a barra, a disposição, o tema escuro e a Prévia sempre branca. **A abelha na interface (carregando, "Salvo", telas vazias) entrou na 0d-2 (PR #77, 01/12/2026): ver a decisão 5b.**
>
> **Nota (R4c, 15/12/2026).** A etapa 4 da reforma (a direção visual) escolheu um visual novo para dentro do aplicativo, descrito inteiro em `documentos/consulta/reforma-decisoes-visual.md`, que passa a valer sobre o que este documento diz da interface: a IBM Plex Sans troca a Open Sans e a Source Serif 4 (decisão 2, abaixo); o cobalto, o branco e o fundo #F9FAFD do editor trocam a paleta de cores da decisão 1 e a tabela de cores da seção "Cores dos dois temas"; a disposição (gavetas em vez de painéis, a barra de ferramentas e o cabeçalho numa peça só) troca a decisão 7; os ícones da Iconoir trocam os Tabler da seção "Notas para a implementação". O texto abaixo fica como registro do visual anterior à reforma.

Continuação de claude/v2-decisoes.md. Decisões tomadas com o Francisco numa conversa de planejamento, com mockups. **A etapa 0 aplicou este visual ao app em 23/11/2026** (PRs #24 a #26), e cada parte seguinte nasce nele. O visual do protótipo foi aprovado em 23/11/2026; **o logo, o ícone e a animação do protótipo são os antigos** e valem os da 0d.

**Referências de UX/UI (Francisco, 30/11/2026, decisão 32):** iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero guiam toda decisão nova de UX/UI. O guia está em claude/v2-ux-referencias.md. Mudar a cor ou a tipografia aprovadas aqui (por exemplo, o tema opcional "papel" ou a coluna mais estreita, previstos no Polimento) só com o aval do Francisco, depois de ver lado a lado.

## Ponto de partida
- A interface deve **se parecer com o Google Docs, sem ser igual**, para baixar a barreira inicial de uso.
- O kit de marca é um **blueprint**: pode ser refeito ou complementado quando melhorar a aplicação na interface. **Foi refeito em 01/12/2026** (kit v2, claude/v2-marca-revisao.md) e aplicado na 0d-1.

> **A marca mudou de novo na R16 (23/12/2026):** o símbolo é a colmeia que pinga, de quatro linhas, e "o favo vira página", os carregandos, o vazio e os ícones foram refeitos. As decisões 3, 4, 5 e 5b abaixo ficam como registro; vale a regra em vigor no começo de `v2-marca-revisao.md` (desde a R16c, a do kit v5, no desenho do Francisco).

## Decisões
1. **Paleta (do kit):** azul-cobalto #1248D2, grafite #262626, branco #FFFFFF, cobalto claro #8EABFF (acento só em fundo escuro). Os neutros da interface (fundo, bordas, textos de apoio) são derivados do grafite e não estão no kit. O texto é sempre grafite, nunca preto puro.
2. **Tipografia:** Open Sans (Semibold para títulos e controles, Regular para textos), como no guia. Vem **dentro do programa** (licença OFL), como as fontes Liberation: o Apud não baixa nada da internet. Substitui o Inter da v1. **A Outfit não entra como fonte da interface:** o nome "apud" é desenho (SVG).
3. **Símbolo e ícone (kit v2, 0d-1):** o **favo de parágrafo**: cinco linhas cortadas pelas bordas de um hexágono de topo reto, com recuo na primeira, e a última curta terminando na **abelha** (o ponto).
   - **No cabeçalho do programa:** o favo sem bloco, SVG na tela, nas cores do tema: favo na cor de destaque (cobalto no claro, azul claro #8EABFF no escuro) e abelha na cor do logo (grafite no claro, branco no escuro). Acompanha Claro / Escuro / Sistema sozinho.
   - **Ícone do programa (Windows) e favicon:** o favo branco e a abelha azul claro sobre o cobalto, com cantos arredondados (kit: 5-icone/principal-cobalto.svg). **De 16 a 23 px, a versão desenhada no grid** (linhas de 2 px; kit: pequeno-16-23px-cobalto.svg); de 24 px em diante, a normal. O .ico leva 16, 20, 24, 32, 48, 64 e 256; o .icns, de 16 a 1024. **(Substituído na R10b, 20/12/2026, pelo ícone "papel" do kit v3 "tinta e mel": a regra está em `v2-marca-revisao.md`.)**
   - **Desenho:** src/marca/desenho.ts, tirado dos SVG do kit (4-simbolo/cobalto.svg e 3-nome/grafite.svg); não redesenhar à mão. Os ícones do Tauri foram gerados do kit por um roteiro do Claude (rsvg-convert e Pillow), fora do repositório: para refazer, renderizar principal-cobalto.svg (24 px ou mais) e pequeno-16-23px-cobalto.svg (abaixo de 24 px) nos tamanhos de src-tauri/icons.
4. **Cabeçalho em dois andares, como o Docs (ajustado pelo Francisco com uma imagem do Docs, 23/11/2026):**
   - **símbolo (o favo) de 34 px de altura à esquerda, centralizado na altura dos dois andares**, e é um botão que volta ao Painel; cerca de 27 px de espaço até o título;
   - andar de cima: **título editável do trabalho em 20 px, Semibold** (mais forte que o resto do cabeçalho, que é leve), o nome do modelo em uma etiqueta ao lado e, à direita, o estado "Salvo agora", o seletor de tema, e o botão Exportar. Os dois andares são compactos (38 e 30 px, com uma folga no topo);
   - andar de baixo: menus **Arquivo, Editar, Inserir, Modelo, Referências** (13 px), começando na mesma linha vertical do título (o menu Modelo é o lugar de "Salvar como modelo" e das configurações do trabalho; o conteúdo dos menus cresce com as partes);
   - à direita: seletor ABNT | APA e o botão primário "Exportar PDF". **Na 4b, o seletor "ABNT | APA" vira um seletor de modelo** (claude/v2-modelos-configuraveis.md).
   - **O logotipo (0d-1): a versão horizontal do kit, o favo + "apud"** (Outfit Medium como desenho, sem ponto: o ponto mora no favo), no topo do **Painel** e do **assistente** (32 px de altura, cerca de 118 px de largura; o mínimo do kit é 100 px) e no alto da janela **"Sobre o Apud"** (34 px). Nome em grafite no claro e branco no escuro; favo na cor de destaque. **Não há tela de abertura própria:** o Painel ("Seus trabalhos") é a abertura (escolha do Francisco, 01/12/2026). Nunca texto digitado no lugar do logotipo.
5. **Animação "o favo vira página" (escolha do Francisco, 01/12/2026, entre dez ideias), no símbolo do cabeçalho e no logotipo:** enquanto o mouse está em cima (ou o teclado está no botão), as cinco linhas se alinham num **parágrafo justificado**: as pontas cortadas pelo hexágono ficam retas, a primeira linha com o recuo e a última curta; a **abelha anda até o fim da última linha**, como ponto final, com um quique. Ao sair, tudo volta a ser favo.
   - 0,45 s para mudar, com 35 ms de atraso entre as linhas; a abelha sai 0,14 s depois; o quique toca uma vez a cada vez que o mouse entra.
   - Só a largura das linhas muda, nunca a altura (viraria um equalizador de som); nada pisca, treme ou gira.
   - Quem ativa "reduzir movimento" no Windows vê o favo parado e pronto.
   - É só CSS: a forma de cada linha muda pela propriedade `d` (a forma de página está em `LINHAS_DA_PAGINA`, com os mesmos pontos do favo). O WebView2 do Windows anima essa propriedade; **no Mac** (WebKit) ainda não, e lá o mesmo movimento terá de ser feito por código.
   - O ícone da barra de tarefas e o favicon ficam parados.
   - **O parágrafo inteiro se escrevendo** (as linhas nascendo uma por uma, com a abelha na ponta), do kit, é o **carregamento** da 0d-2 (decisão 5b).
   - Histórico: a primeira proposta (as cinco linhas se escrevendo sobre um rastro, 1,3 s) foi achada longa e rápida ao mesmo tempo; o Francisco pediu algo mais sutil, com personalidade, viu dez ideias (voltinha, grifo, recuo, pulinho, polinização, esconde-esconde, justificar, leitura, olhar, carimbo) e escolheu "justificar", transformado em "o favo vira página", na versão que fica enquanto o mouse estiver em cima.
5b. **A abelha na interface (0d-2, escolhas do Francisco, 01/12/2026, vistas em GIF; PR #77):** a abelha é sempre o ponto (sem asas, listras ou carinha), na cor de destaque (cobalto no claro, azul claro no escuro) e nunca em cor de aviso. Movimento calmo; nada pisca, treme ou gira; as linhas nunca mudam de altura nem sobem e descem. Com "reduzir movimento", tudo fica parado e pronto. A logo e o símbolo são a assinatura e não contam na regra "uma abelha só por tela": no resto da tela, no máximo uma em movimento por vez. Código: src/marca/abelha.css e Marca.tsx.
   - **Carregando: o favo se escreve uma vez e a abelha respira devagar até a espera acabar.** As linhas nascem da esquerda para a direita (0,425 s cada, 2,7 s ao todo), com a abelha na ponta; depois ela respira (1,9 s por respiração). Aparece na Prévia ("Montando as páginas…" grande e "atualizando…" pequeno) e no botão "Montando o PDF…" (na cor do texto do botão). Não há tela "Abrindo o trabalho": abrir é imediato.
   - **"Salvo": o ponto fica sempre ao lado do texto** (7 px): apagado enquanto salva ou tenta de novo, firme com um pulso (0,6 s, uma vez) quando salva; ao abrir um trabalho já salvo, não pulsa.
   - **Telas vazias: o favo apagado com a abelha esperando, parados** ("Seus trabalhos" sem trabalhos e a gaveta de fontes sem fontes).
   - Funciona também no Mac (usa `clip-path` e `translate`).
6. **Barra de ferramentas** (sem controles de fonte, tamanho ou alinhamento; essas coisas são do modelo):
   - desfazer e refazer; estilo do bloco (Texto, Título 1..5, Citação longa); **quadro de valores** (opção B): mostra "No PDF: Times New Roman · 12 · esp. 1,5 · Justificado" só para leitura, com borda tracejada; clicar abre a janelinha do ⚙ (Decisão 12 de v2-decisoes) com "todos / só este" e "Mais opções…";
   - negrito, itálico, lista; Citar (@), tabela, figura, nota de rodapé;
   - **Ver elementos** (à direita): liga as etiquetas do tipo de cada elemento na margem esquerda; desligado por padrão (Decisão 16 de v2-decisoes). Em janelas estreitas (abaixo de cerca de 1180 px) o botão fica só com o ícone, e o quadro de valores encolhe com reticências, para nada sair da tela.
7. **Disposição da tela de escrita:** estrutura à esquerda; **texto direto sobre o fundo da tela, sem o quadrado da folha** (Francisco, 23/11/2026, à noite: mais espaço para o texto, que é o principal; a ideia de página só existe na Prévia), com a coluna de texto **centralizada** na área de escrita; coluna estreita de ícones à direita (Prévia e Referências). **Margem esquerda de cada elemento** (uma faixa de cerca de 164 px, dentro da área visível): etiqueta do tipo (ao passar o mouse, ao selecionar, ou em todos com "Ver elementos"), alça de arrastar ⋮⋮ e ícone ⚙ (ao passar o mouse). **Contorno do elemento (aprovado):** tracejado fino ao passar o mouse, contínuo em cobalto quando selecionado, envolvendo só a coluna do texto. Não há linha ao redor da página inteira. **O editor não imita o PDF** (correção de 23/11/2026, à noite): o texto no editor aparece em Open Sans, alinhado à esquerda, com espaçamento confortável e sem recuo; só a hierarquia (tamanho e peso de título, citação longa com barra lateral, legenda em cinza) e as marcas do modelo (número do título em cinza, página nova, "Exceção") aparecem ali. Fonte, espaçamento, alinhamento e recuo do modelo só aparecem na **Prévia** e no PDF. Mudar espaçamento ou alinhamento na janelinha do ⚙ abre a Prévia para mostrar o efeito.
8. **Tema escuro, desde o início**, com as cores montadas em duas versões. A área de escrita escurece; a **Prévia fica sempre branca**, porque é o PDF como sairá impresso. O símbolo do cabeçalho troca de cores com o tema (decisão 3); o ícone da barra de tarefas é fixo.
9. **Escolha do tema (Francisco, 23/11/2026): três opções, Claro, Escuro e Sistema** (Sistema segue o tema do Windows e muda junto com ele). A escolha é do programa, não de cada trabalho.
10. **Quando fazer (23/11/2026):** o trabalho visual vem **antes da etapa 1** da ordem de construção (etapa 0, só com o que não depende do mecanismo novo) e **evolui ao longo do resto da v2**: cada etapa nova já nasce no visual novo, e o que depende da árvore de elementos (quadro de valores, janelinha do ⚙, etiquetas e arrastar) entra na etapa 2.

**Protótipo navegável do app completo:** https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN (ver também claude/v2-decisoes.md). O logo, o ícone e a animação dele são os antigos; valem os desta página.

## Etapa 0: o que entrou
- **0a, base visual (PR #24, 23/11/2026):** Open Sans embutida; cores como variáveis CSS nos dois temas; tema escuro com a escolha Claro / Escuro / Sistema (padrão Sistema; guardada só no computador, como o e-mail do Crossref; antes de existir a barra de menus, um seletor simples no topo do Painel); as telas atuais (Painel, editor, Configurações, gaveta, janela do "@", assistente) passam para as cores novas; Prévia sempre branca.
- **0b, ícone e cabeçalho (PR #25, 23/11/2026):** ícones do programa e cabeçalho de dois andares no estilo do Docs, com o símbolo animado à esquerda, o título, o estado de salvamento e os menus; barra de menus com o que já existia (a escolha do tema foi para Arquivo › Preferências); logotipo completo no Painel, com a animação. (A marca dela, o "A com linha, cursor e ponto", foi trocada na 0d-1.)
- **0c, barra de ferramentas e disposição (PR #26, 23/11/2026):** estilo do bloco, negrito, itálico, lista, Citar, tabela, figura e nota na barra nova; coluna de ícones à direita (Prévia e Referências); texto sem o quadrado da folha. Sem o quadro de valores (entrou na etapa 2).
- **0d-1, a marca nova (PR #76, 01/12/2026; claude/estado-v2-etapa-0d.md):** o favo no cabeçalho, o logotipo favo + "apud" no Painel, no assistente e no "Sobre", os ícones do programa e o favicon do kit v2 e a animação "o favo vira página" (decisões 3, 4 e 5 acima).
- **0d-2, a abelha na interface: feita** (PR #77): carregando, "Salvo" e telas vazias (decisão 5b; claude/estado-v2-etapa-0d.md).
- O PDF e os testes automáticos não mudaram em nenhuma delas. O Claude testa os dois temas num Chrome de verdade; ao Francisco, pede só o que depende do Windows (fonte, ícone na barra de tarefas, tema do Windows).

## Cores dos dois temas (valores usados nos mockups)
| Papel | Claro | Escuro |
|---|---|---|
| Fundo da tela (inclui a área de escrita) | #F6F8FC | #1A1B1E |
| Cabeçalho e barra | #FFFFFF | #262626 (grafite da marca) |
| Folha (hoje só em cartões e janelas; o editor não tem folha) | #FFFFFF | #2D2E31 |
| Borda / borda forte | #E3E7F0 / #C9D1E3 | #3A3C42 / #4A4D56 |
| Texto | #262626 | #ECEDEF |
| Texto de apoio | #5F6573 | #A9AFBD |
| Texto discreto | #6B7280 | #8B90A0 |
| Acento (links, foco, citação, o favo) | #1248D2 | #8EABFF |
| Selecionado / citação (fundo) | #E8EEFD | #2B3555 |
| Quadro de valores (fundo / borda) | #F4F7FE / #AFC0EC | #262E4A / #4A5A8F |
| Botão primário (fundo / texto) | #1248D2 / #FFFFFF | #8EABFF / #0B1A4A |
| Passar o mouse | #EEF1F8 | #33353A |
| O nome "apud" e a abelha do logotipo (`--logo`) | #262626 | #FFFFFF |

Contrastes medidos (mínimo de leitura 4,5:1): cobalto sobre branco 7,3; branco sobre cobalto 7,3; grafite sobre branco 15,1; cobalto sobre o selecionado claro 6,3; texto sobre cabeçalho escuro 12,9; texto sobre folha escura 11,6; apoio escuro 6,9; discreto escuro 4,75; discreto claro 4,8; cobalto claro sobre grafite 6,9; botão escuro 7,5; cobalto claro sobre selecionado escuro 5,4; citação sobre folha escura 6,1. Como o editor agora escreve sobre o fundo da tela (e não sobre a folha), **falta conferir** o contraste do texto, da citação e das etiquetas da margem sobre #F6F8FC e #1A1B1E.
Avisos de citação (âmbar e vermelho, da v1) são cores funcionais fora da marca e precisam de versão clara e escura.

## Notas para a implementação
- Cores como variáveis CSS, uma versão por tema. "Sistema" lê o tema do Windows (prefers-color-scheme) e acompanha a mudança com o programa aberto.
- **A marca (0d-1):** src/marca/Marca.tsx (`Logo` e `Simbolo`), src/marca/desenho.ts (o desenho do kit e a forma de página) e src/marca/marca.css (as cores e a animação, com as classes `mk-*`). O favo é SVG inline na tela, com cada linha como peça separada, para a animação alcançar. O gatilho da animação é a classe `mk-gatilho` no elemento de fora (o botão do cabeçalho, o `.topo-logo`).
- **Ícones de interface:** conjunto de traço fino (Tabler, licença MIT, traço 1,75), embutido no programa, aprovado com o merge da 0c (PR #26).
- O quadro de valores só lê o modelo e abre a janelinha que já existe; esforço pequeno. A barra de menus é um componente novo (esforço médio).
- Cuidado ao implementar: não reutilizar nomes de classes CSS entre telas (no protótipo, o nome "ver" do botão "Ver elementos" colidiu com o do quadro do aviso "o modelo mudou" e desenhou uma borda em volta do texto).
- Trabalho visual é de Sonnet, a não ser que mexa na arquitetura (modelos, conversor).

## Em aberto (visual)
- Painel no jeito do Typst (Decisão 14 de v2-decisoes): galeria de modelos e pastas entram na 4b, já com a marca nova.
- O seletor "ABNT | APA" do cabeçalho vira um seletor de modelo na 4b.
- **A abelha na interface:** feita na 0d-2 (decisão 5b).
- **A animação no Mac:** a mudança de forma pelo CSS `d` não anima no WebKit; refazer por código na conversa do Mac.

**Resolvidos:**
- **A marca nova no app:** 0d-1 (PR #76).
- **Ícone a 16 e 24 px:** o kit v2 tem a versão desenhada no grid, usada abaixo de 24 px.
- **Ícones de interface:** Tabler, aprovados com a 0c (PR #26).
- **Conteúdo dos menus:** cresce com as partes.
- **Janelinha e painel completo do ⚙:** feitos na etapa 2 e na 3e.
- **Janela do "@", Referências, assistente e Configurações no visual novo:** feitos ao longo das etapas 0 a 3.
