# Pendências abertas do Apud

Só o que ainda está aberto, agrupado pela parte em que vai ser feito (na ordem de `documentos/plano-v2.md`). Cada item diz de onde veio, entre parênteses; o detalhe está no registro daquela parte (`documentos/estado/` ou `apud-documentos/historico/`).

**Como usar:**
- Ao começar uma parte, leia o grupo dela.
- Ao resolver um item, tire-o daqui e acrescente-o no fim de `documentos/pendencias-resolvidas.md`, com a parte e o PR.
- O que uma parte deixar entra no grupo da parte em que vai ser feito, e não numa seção "Deixado pela …".
- Conferido no código em 07/12/2026 (depois da 14b-2). A lista como estava antes, com as resolvidas, está em `apud-documentos/historico/pendencias-ate-05-12-2026.md`.

## Sistemas numérico e de notas
1. **Se fizer falta no uso (14b-2 e 14e):**
   - o estilo pronto escolhido no trabalho não leva cópia no .apud (vem do programa; o de um modelo leva). Se o Apud trocar o arquivo, o trabalho segue o novo. A cópia entraria na cópia do modelo do trabalho (`estiloEscolhido`, src/modelos/ajustes.ts);
   - o cartão da citação de várias obras ("(1, 2)") não mostra os números: o motor só diz as obras, e não qual número é de qual (src/editor/cartao-da-citacao.ts).
   - **a nota antes da fonte na APA** (a ordem na tabela, 07/12/2026): com "*Nota.*" e a fonte dentro dela (APA 7, 7.14), o PDF mostra a nota antes da fonte, mas o editor e o motor seguem título, células, fonte, nota (a ordem das peças do editor, igual em todo modelo). A diferença só aparece com a mesma obra citada na nota e na fonte da mesma tabela, numa regra de primeira vez. A saída possível: só na APA, montar na ordem do PDF e devolver na ordem das peças (`montarTodas`, src/citacoes/todas.ts; `identificacao`, src/conversor/typst.ts);
   - **"Fonte:¹" na ABNT numérica sobrescrita** (a ordem na tabela, 07/12/2026): a fonte de uma tabela que é só uma citação sobrescrita cola no rótulo, porque a chamada sobrescrita cola na palavra de antes (`pedacosParaTypst`, 14a-1); desde a 6c, o Word faz o mesmo.
   - **O "Cf." da citação narrativa** (14e): o botão escreve "Cf." com maiúscula, e na narrativa ele fica no texto, antes do nome, no meio da frase. A pessoa troca a caixa em "Antes".
   - **A prévia da primeira vez só mostra a referência completa depois que o processador montou a lista** (14e): uma obra ainda não citada no texto mostra a forma curta. Dentro da janela da nota e no ";" do "@", a prévia continua montada no fim do texto.
   - **O estilo de notas importado não leva o itálico do Apud** em cf., passim e et seq. (14e): o destaque é do estilo.

## 3n, o conversor e as telas que a 3n-4a, a 3n-1a, a 3n-1b, a 3n-4b, a 3n-2a, a 3n-2b, a 3n-2c, a 3n-4c, a 3n-3a, a 3n-3b e a 3n-4d deixaram
1. **O cronograma só numera os meses** (3n-4a): o cabeçalho é 1, 2, 3… (a pessoa troca por "jan", "fev"… como em qualquer quadro). Um mês inicial ("a partir de março de 2027") entraria como melhoria, se fizer falta no uso. A janela vai até 24 meses.

## 16, trazer de outros programas (o que o item 16 deixou: os exemplos de verdade e o que espera o programa instalado)
1. **Os exemplos de verdade do Word e do Google Docs** (16a): `testes/colar/word.html` e `google-docs.html` foram refeitos à mão no formato deles (daqui não dá para copiar do Word). O Francisco grava os de verdade com `testes/colar/capturar.html` (guia em `testes/colar/LEIA-ME.md`), e eles entram no lugar dos refeitos, com os testes ajustados ao que mudar.
2. **A imagem da internet no colar** (16a; a imagem colada do Word foi resolvida na 16b): o Google Docs põe na área de transferência o endereço da imagem na internet (`https://lh3.googleusercontent.com/…`), e ela fica em "não veio" ("Imagem (insira pela Figura)"). Buscar a imagem pede a internet, com aviso: fica para depois (com a busca, a pessoa precisa saber que o Apud vai buscar fora). Também fica em "não veio" a imagem colada do Word na prévia do navegador, que não pode ler arquivos do computador.
3. **A pasta de imagens ao lado do .md** (16c): o navegador e a janela do programa só leem o que a pessoa escolhe, então o Markdown solto acha as imagens que vieram na mesma escolha, no .zip ou pelo botão "Procurar as imagens numa pasta…" da conferência. No programa instalado, o Tauri poderia ler a pasta ao lado do arquivo pelo caminho, sem a pessoa escolher nada (junto com a pendência 2, a imagem colada do Word).
4. **A equação do Markdown (`$…$`, `$$…$$`) não vem** (16c): fica em "não veio", com a fórmula à vista; o Apud ainda não tem equação (o .docx da 16b tem o mesmo caso: a equação do Word fica em "não veio").
5. **Os exemplos de verdade do Zotero e do Mendeley** (16b): `testes/docx/zotero.docx` e `mendeley.docx` foram feitos à mão no formato dos plugins (`scripts/exemplos-do-word.ts`), porque daqui não dá para usar o Word com eles. O Francisco manda um .docx de verdade de cada um (uma página com duas ou três citações), e eles entram em `testes/docx/` com um teste.
6. **As citações do Zotero e do Mendeley no colar do Word** (16b; a 16f-2 não recebeu o exemplo, e ela continua): ao abrir o .docx, elas entram ligadas às obras; ao colar do Word, entram como texto. O HTML que o Word põe na área de transferência guarda os códigos dos campos em comentários próprios (`<!--[if supportFields]>`), e lê-los pede um exemplo de verdade (o `testes/colar/capturar.html`, pendência 1) e ligar as obras no meio do colar (cadastrar na biblioteca e no trabalho aberto, como a gaveta faz).
7. **Os exemplos de verdade do LibreOffice com o Zotero e do Word salvo como .odt** (16e): as citações do Zotero do `testes/odt/` foram escritas à mão, no formato que o plugin grava (a marca de referência `ZOTERO_ITEM CSL_CITATION {…}` e a seção `ZOTERO_BIBL`), em `odt.test.ts`, porque daqui não dá para usar o plugin. O .odt salvo pelo Word (Arquivo › Salvar como › Texto OpenDocument) também não saiu daqui. O Francisco manda um .odt de verdade de cada um (uma página com duas ou três citações do Zotero), e eles entram em `testes/odt/` com um teste.
8. **As citações do Zotero "como favoritos" do LibreOffice** (16e): o plugin tem a opção de guardar as citações como favoritos (bookmarks, com os dados numa propriedade do documento), e não como marcas de referência. A citação guardada assim fica como o texto que o plugin escreveu, sem os dados da obra. Ler esse jeito pede um exemplo de verdade (pendência 10).
9. **Um trabalho antigo de verdade, sem estilos** (16f-1): o `testes/escrito-a-mao/` foi feito aqui (um .html convertido pelo LibreOffice; desde a 16f-2, também em .odt). O Francisco manda um ou dois trabalhos antigos dele (pode ser só um pedaço), e eles entram lá com um teste.

## Polimento (decisão 26; desde a decisão 39, só o acabamento do que já existe)
**A 17a julgou os itens 4 a 7** (`documentos/consulta/v2-revisao-de-usabilidade.md`, seção 4): o que fazer em cada um, ou "deixar como está". Eles saem daqui quando a parte escolhida pelo Francisco os fizer, ou quando ele aprovar o "deixar como está". **A 17e-A resolveu o 4 e o 7 inteiro** (7b e 7e ficam como estão, por escolha do Francisco; 7c e 7d feitos; estão em `pendencias-resolvidas.md`). **A 17e-C resolveu o 6** (a barra da tabela numa linha, com o "⋯"; está em `pendencias-resolvidas.md`; o que sobrou dele ficou como o novo 6). **A 17e-B resolveu o 7a** (o aviso das exceções; está em `pendencias-resolvidas.md`). **A 17b resolveu os antigos 1, 2, 8 e 9** (as revisões do meio, os endereços do "Sobre", as duas abelhas e a miniatura do PDF; estão em `pendencias-resolvidas.md`). Os que ficaram mantêm o número (3, 6, 8 e 9).

3. **Só um nível de pastas**, como a decisão 14 pedia (4b). A lista geral mostra só os trabalhos fora das pastas. Ver no uso se faz falta mais de um nível.
6. **A barra da tabela e as barras do bloco, vistas no uso** (17e-C): a barra da tabela cabe numa linha até uns 920 px de largura do texto e abaixo disso quebra em duas (flutuando, sem empurrar o texto). As barras flutuam sobre o topo do texto (e da Estrutura): ver se cobrir a primeira linha incomoda ou se vale reservar o espaço só enquanto a barra está aberta.
8. **O modo foco e a contagem, vistos no uso** (17c): o esmaecer é por bloco de cima (uma tabela ou uma lista longa é um bloco só); ver se faz falta por parágrafo dentro da lista. A janela da contagem não separa as palavras da Abertura (só os resumos). Ver se faz falta contar as palavras de um "só este".
9. **A janela de configurações, vista no uso** (17d-1 e 17d-2): clicar fora da janela não a fecha (só o Esc e o "Fechar"), como era antes. Com muitas folhas ligadas na Abertura, a lista da esquerda rola e "Fora da norma" e "Dados do trabalho" (embaixo) saem da vista: ver se faz falta fixá-los. Os dados de "Instituição e logo" e as regras de cada peça da capa (a posição, o afastar, o destaque de cada peça) ficam no ⚙ da peça e no Editor de modelo, como o desenho da revisão mandou; ver se alguém os procura na janela.

## R0c, as correções da revisão do motor
Os códigos são os dos dois relatórios da R0b, em `documentos/revisao/`: A-D1 é o defeito D1 do relatório A (`revisao-do-motor-A.md`), B-M5 é a melhoria M5 do B (`revisao-do-motor-B.md`), A-S1 é uma suspeita, e assim por diante. "A-10" e "B-10" são as seções 10 dos relatórios (problemas de tela vistos de passagem). A ordem e as rodadas estão no plano (item 17, 0c). **A R0c-1, a R0c-2, a R0c-3, a R0c-4, a R0c-5, a R0c-6, a R0c-7, a R0c-8, a R0c-9, a R0c-10, a R0c-11 e a R0c-12 resolveram os grupos delas inteiros** (estão em `pendencias-resolvidas.md`; o A-S1 da R0c-1 ficou para o Francisco conferir no Windows, item 42 de "A conferir no Windows", e o proxy do Windows da A-S4, da R0c-8, no item 45; o Markdown da R0c-10, no item 46, e o símbolo do Word e as janelas de obras da R0c-9, no item 47; o sumário, o índice no Word e a citação longa da R0c-11, no item 48, e a Lixeira e a janela que não para da R0c-12, no item 49; o A-S7 da R0c-9, um .docx enorme que trava a tela, vai para a reforma, "Depois da V2", item 8, e o termo numa nota de título, visto na R0c-11, também).

## R0d, as correções do roteiro
As correções que o roteiro de teste da V2 mostrou no Windows (12/12/2026). O número entre parênteses é o do roteiro (a planilha "Apud V2: roteiro de teste"). A ordem e as rodadas estão no plano (item 17, 0d). **A R0d-1, a R0d-2, a R0d-3 e a R0d-4 resolveram os grupos delas inteiros** (estão em `pendencias-resolvidas.md`; o que só dá para ver no Windows, nos itens 50, 51, 52 e 53 de "A conferir no Windows").

## Depois da V2
1. **O modelo de MLA** (3k-1b e 5d-3):
   - a ordem das peças da página de título é fixa (`ORDEM_DA_PAGINA_DE_TITULO`, src/forma/pecas.ts), com o título primeiro. O MLA pede nome, professor, disciplina e data, à esquerda, e o título depois. O modelo vai precisar que a ordem venha dele, e o "espaço antes" do título em zero;
   - o título curto na chamada como jeito de separar o mesmo autor e ano.
2. **O BibTeX clássico** (o do abnTeX2), além do BibLaTeX, se fizer falta (5f-2b).
3. **A versão do Mac** (0d): a animação "o favo vira página" usa a propriedade `d` do CSS, que o WebKit não anima. Refazer o mesmo movimento por código (ou por SMIL).
4. **Na abertura ao público** (0d): as peças de fora do app (o site com a colmeia sendo escrita, posts, capa de apresentação e adesivos).
5. **Ler o texto de um PDF escaneado (só imagem)** (OCR; 5f-5a): hoje o Apud diz que não achou texto e abre a busca por título.
6. **Ler o PDF direto do endereço colado** (5f-5b): hoje a mensagem pede para baixar o PDF e arrastar para a gaveta (o leitor de Rust devolve só texto). Guardar o PDF junto da obra também fica para depois.
7. **Páginas que só mostram os dados depois de rodar scripts** (5f-5b): o leitor de Rust não executa JavaScript; a página chega sem dados e a mensagem oferece "Adicionar à mão".
8. **O redesenho e a revisão completa (decisão 39, 07/12/2026)** (plano, "O redesenho e a revisão completa"): depois da V2, uma revisão completa do código e da UI/UX, com o sistema de design como primeiro passo (a escala das letras e dos espaçamentos, os componentes e a documentação), sobre as variáveis de medida da 0e. Entram nele:
   - **o que a 0e deixou escrito à mão, de propósito:** os valores acima de 28 px (medidas de uma peça só: larguras, recuos), os tamanhos em `em` e `rem` (0,72em, 0,85em, 0,9rem e 0,95em de letra; 0,5em e outros de espaço), os `vh`, o 1,5 px do canto do desenho da abelha, as alturas de linha, os pesos da letra e as bordas de 1 px. O redesenho decide sobre eles;
   - **a escala:** os valores quase iguais (11, 11,5 e 12 px; 12, 12,5 e 13 px de letra; os 20 espaçamentos de 1 a 28 px) viram uma escala curta, e os nomes das variáveis (que hoje trazem o valor em px) mudam junto;
   - **a citação mais quieta no texto** (só a cor do acento, com o fundo ao passar o mouse ou ao selecionar; iA Writer e Bear);
   - **a coluna de texto de 62 a 68 caracteres e o tema opcional "papel"** (branco quente; muda cor e tipografia aprovadas em 23/11/2026: só com o aval do Francisco, depois de ver lado a lado);
   - **o voo da abelha da citação à lista de referências** (decisão 36; escolha do Francisco, 02/12/2026). A lista como texto no editor já existe desde a 5d-2; falta o movimento, e o Francisco ainda decide se ele funciona;
   - **o progresso das seções em células do favo** (ideia do kit da marca);
   - **o protótipo ainda tem o logo, o ícone e as animações antigos.** Atualizar só se o Francisco quiser.
   - **o que a revisão do motor (R0b) deixou para a reforma** (os códigos são os de `documentos/revisao/`; ver o grupo "R0c", acima):
     - **colar levando a obra** (A-M11 = B-M6): a citação copiada leva só o código da obra; colada em outro trabalho onde a obra não está, hoje entra como o texto que mostrava (R0c-1). A reforma decide levar a obra junto;
     - **tudo como bloco no formato** (A-M12): a Abertura (com o sumário) e o título repetido não são blocos do texto, e têm conferência própria;
     - **quem manda, a biblioteca ou a cópia do trabalho** (B-M8): cada .apud guarda uma cópia de cada obra ligada à biblioteca por revisão. Desde a R0c-3, "manter a versão deste trabalho" fica registrado na biblioteca e não volta atrás (B-D2), mas o modelo da cópia ligada é o mesmo. **Decidir com o Francisco antes da etapa 3;**
     - **na lista "Trazer obras", os volumes de uma obra aparecem iguais** (visto na R0c-3): o resumo da linha (autor, ano, título, tipo) não mostra o volume, e "Obras completas" v. 1 e v. 2 parecem a mesma obra (a regra já as separa). A reforma decide o que a linha mostra;
     - **as imagens fora do texto do .apud, num pacote** (o segundo passo de B-M3): desde a R0c-4, o texto de cada imagem fica pronto, mas cada gravação ainda grava o arquivo inteiro, com as imagens em base64;
     - **a cópia da biblioteca antes de uma conversão** (ideia da R0c-4): o trabalho de versão antiga ganha uma cópia em `Documentos\Apud\.cópias de segurança` antes da primeira gravação (B-M4); a biblioteca também é convertida ao abrir e gravada por cima na primeira mudança, sem cópia. Pela mesma razão (um erro numa conversão não pode ficar sem volta), ela pode ganhar a cópia do mesmo jeito;
     - **o Vancouver e o IEEE em "Modelo", e os modelos do Apud que herdam da ABNT** (A-A5 = B-6.1 e A-M9; percepção 10 do Francisco). Não é defeito: é a decisão 16. Um modelo do Apud só aparece se herdar direto do Em branco;
     - **um .docx enorme trava a tela** (A-S7, da R0c-9): abrir um .docx lê e traduz na mesma linha da tela. Medido no Chromium de verdade: 3.000 parágrafos (uma tese grande) levam 0,17 s; 30.000, 1,3 s; 150.000, 6,6 s, com a janela parada. Um trabalho de verdade não chega perto; só um livro enorme. Tirar a leitura da linha da tela pede um leitor de XML que rode num worker (o `DOMParser` não existe lá) ou ler em pedaços, e nenhum dos dois é pequeno. O .odt lê do mesmo jeito (não medido), e o Markdown também lê na linha da tela;
     - **o termo marcado numa nota de rodapé de um título** (visto na R0c-11): o índice conta a nota do título (`textosDoIndice`, `src/documento/indice.ts`), mas o PDF monta o título sem as marcas dos termos (`semNota`, `src/conversor/typst.ts`), e a nota de dentro herda isso: o índice sai com "Freud ," (o termo e a vírgula, sem página). A correção tem de deixar a marca só na nota do título que aparece (não na cópia que o sumário mostra, nem no título escondido que leva o título 4 e 5 da APA ao sumário), e conferir o Word, que já põe o XE na nota;
     - **a CSP da janela** (A-A3 = B-6.3): uma regra de segurança de conteúdo (`"csp": null` em `src-tauri/tauri.conf.json`), como segunda tranca. A primeira, o link só para http, https e mailto, entrou na R0c-1.
     - **o aviso "falta o dia e o mês" pelo primeiro autor** (visto na R0c-5): na janela de configurações, o aviso da ordem "pela data" junta as obras do mesmo autor e ano pelo primeiro autor só (`autorEAno`, `src/modelos/notas-das-regras.ts`), e não pela regra de "mesmo autor" das citações (`chaveDoAutor`). Não muda nenhuma saída, só pode avisar a mais; a reforma, ao refazer a janela, pode usar a regra das citações.
     - **o estilo da lista de referências no jeito "Para o Pandoc"** (visto na R0c-10): o bloco `refs` fica vazio e o Pandoc monta a lista dele, no estilo dele (ou no do `--csl` que a pessoa der), e não no da norma do Apud. Levar o estilo da norma seria escrever `csl:` nos dados do `.md` e pôr o arquivo do estilo no pacote. A janela também só mostra a escolha "Texto pronto" × "Para o Pandoc" quando há citação no texto (`temCitacoes`): um trabalho só com a lista cheia fica com a última escolha valendo, sem mostrá-la. A reforma da janela decide os dois.
9. **Ideias novas que saíram do Polimento (decisão 39, 07/12/2026)** (plano, "Ideias novas que saíram do Polimento"):
   - **"ir até a citação" não existe** (14c): nem a gaveta nem o cartão da obra levam à citação. Quando existir, a citação de uma nota de rodapé leva ao número da nota e abre a janela dela (escolha do Francisco, 07/12/2026);
   - **escrever a nota de rodapé no pé da página, dentro do editor** (pedido na 14c), em vez da janela da nota;
   - **a prévia ao vivo das regras** (ideia 28, do Mettzer);
   - **as escolhas prontas como atalho** (ideia 10);
   - **a miniatura de verdade dos modelos** (ideia 13), feita pelo Typst e guardada por revisão;
   - **clicar na Prévia leva ao trecho no editor** (ideia 39, do Typst app);
   - **a paleta de comandos Ctrl+K.**

## Sem parte ainda: decidir com o Francisco
1. **A tabela longa no pé da página pode não se acertar** (3l-1). Quando só a primeira linha cabe no fim da página, o "(continua)" aumenta o cabeçalho, a tabela pula de página, o "(continua)" some, e ela volta. O Typst desiste depois de 5 tentativas ("layout did not converge"), e a tabela sai repetindo o título sem o "(continua)". A correção muda o PDF das tabelas de hoje. Na 3m, o Francisco preferiu deixar fora; a recomendação do Claude é uma parte curta própria, no Opus.
2. **A parte seguinte da tabela longa sem larguras escolhidas fica encostada à esquerda** nas páginas seguintes (3l-1): o `align` do Typst não alinha os pedaços de um bloco que passa de página. Corrigir muda o PDF das tabelas longas de hoje. Continua igual no Typst 0.15 (3n-0).
3. **Um teste de fumaça que abre a TelaDoTrabalho inteira** (5f-3b), por exemplo no jsdom. Nenhum teste a desenha inteira, e foi assim que o travamento de abrir o trabalho passou no main sem ninguém ver.
4. **As escolhas do trabalho são guardadas pelo nome do modelo** (`Trabalho.ajustes[nome]`; 4a-2). Desde a 4a-4, renomear o modelo leva as escolhas para o nome novo. Mudar a chave para o código do modelo continua sendo uma opção; ela muda o .apud, então é Opus.
5. **O capítulo de um livro sem autor nem organizador entrar pelo título**, sem negrito ("In: TÍTULO do livro"), como o verbete já entra (NBR 6023:2025; 5f-1b-1). Não mudou na 5f-1b-1, para os PDFs de antes saírem iguais.
6. **O idioma da obra e as maiúsculas dos títulos em inglês na APA** (decisão 10; 5f-1a), quando houver tela para o idioma.
7. **As pontas da 5e-3:** a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação pelo teclado (5e).
8. **Da biblioteca** (5e): juntar obras repetidas e completar enquanto digita ficaram de fora (as obras parecidas dos trabalhos de antes ficam duas na biblioteca). Também não há lixeira nem desfazer do "Apagar" (a confirmação é a segurança).
9. **A cada versão do Apud, gerar de novo o catálogo de estilos do Zotero** (4b-4): `npm run catalogo -- <clone de citation-style-language/styles>` (o clone raso basta). Hoje ele é uma fotografia do commit aa3089d8 (01/12/2026).
10. **O Plano do projeto** (o artefato) pode ganhar uma linha com o motor escolhido (citeproc-js pela CPAL) e o resultado das provas, se o Francisco quiser.
11. **O título curto trazido de fora chega aos estilos importados** (achado na 5g-3). Um `title-short` que veio do Zotero, do BibTeX ou do RIS fica no `semForma` e vai ao processador dos estilos importados (`paraCslJson`, src/citacoes/csl-json.ts), que pode usá-lo na citação curta. O comentário do `semForma` (src/documento/referencias.ts) diz que ele nunca chega aos estilos. Os estilos do Apud não o usam. Decidir se ele fica de fora do processador (muda o PDF de quem trouxe obras assim num estilo importado) ou se o comentário muda.
12. **Reconhecer a lei escrita à mão na forma da APA** (5g-3): "(Lei nº 13.840, 2019)" e "Lei nº 13.840 (2019)". O reconhecimento não sabe o modelo do trabalho (ele recebe só as obras), e reconhecer essa forma num trabalho em ABNT faria o Tab trocar o texto por outra coisa. Ficou de fora; para fazer, o reconhecimento precisa saber se o modelo cita a lei pelo título (`entraPeloTitulo`, src/citacoes/motor.ts) e ser refeito quando o modelo troca.
13. **O idioma do trabalho e as palavras traduzidas** (3n-3a):
   - o idioma do documento vai no `w:lang` dos estilos (o do texto e o dos resumos, que têm idioma próprio), para a revisão ortográfica do Word seguir o idioma; o código está em `idiomaDoApud(doc.dados.idioma)` (src/modelos/idiomas.ts), com o código do CSL ("en-US") e o do Typst ("en");
   - as palavras do modelo saem traduzidas pelo mesmo `modeloNoIdioma(modelo, idioma)` que o conversor usa na entrada: o Word chama a mesma função e recebe "Contents", "Figure", "Source:";
   - as citações e a lista já chegam traduzidas do processador (o estilo no idioma, `normaDoTrabalho(…, idioma)`);
   - o trecho em outro idioma (3n-3b) ganha o `w:lang` só no pedaço dele: o idioma está no `idioma` do trecho (`TrechoDeTexto`), e o código, em `idiomaDoApud`. Os vizinhos do mesmo idioma podem sair num pedaço só, como no Typst (`comOsIdiomas`, src/conversor/typst.ts).
14. **O typst.ts e o PDF/UA junto do PDF/A, quando a 0.8 estável sair** (3n-0 e 6e; estava no grupo "6, Word" até a 6c): o Apud está numa versão de teste do typst.ts (0.8.0-rc4, no `package.json`), e a 0.8 estável ainda não tinha saído em 08/12/2026. Quando sair: trocar os quatro pacotes, refazer a comparação dos PDFs (o método está em `documentos/estado/3n-0.md`) e ver se a `set_pdf_opts` já aceita dois padrões juntos (o PDF/A e o PDF/UA; hoje ela aceita um só: `pdf_standard` é um texto, e "a-2b,ua-1" é recusado). O Apud chega nela por dentro, em `pdfNoPadrao` (src/conversor/padrao-do-pdf.ts); o teste `padrao-do-pdf.test.ts` avisa se uma versão nova mexer nesse caminho.

## Ver no uso (limites conhecidos; só mudam se incomodarem)
- **Da R0d-4 (as telas pequenas):**
  - **a errata a 1000 px, com a Estrutura e a Prévia abertas:** a coluna do editor tem 228 px, e as palavras longas das células ainda partem. Fica para a reforma (a disposição da errata e das siglas numa coluna estreita);
  - **o Esc e os ajustes do Alt+F:** com o cursor no texto, o Esc não fechou a janelinha dos ajustes no Chrome (o editor trata o Esc antes, e a janelinha ignora o Esc já tratado). Igual no `main`. Confirmar no Windows e, se for o caso, corrigir na reforma.
- **Da 6c (o Word):**
  - **o espaço entre dois blocos com espaço depois e espaço antes** (o resto da pendência 16): o Word soma os dois; o PDF usa o maior. No alto da página, o Word já sai como o PDF. Nos três trabalhos do marco, as páginas saíram iguais;
  - **a figura e a tabela que ocupam as duas colunas** (6b-2a) ficam no lugar no Word, numa seção de uma coluna, com o texto de antes em duas colunas em cima; no PDF, elas vão para o alto ou para o pé da página (`nasDuasColunas`, src/conversor/typst.ts; `emUmaColuna`, src/word/word.ts);
  - **as medidas estimadas** (6b-2a): a coluna do prefixo das listas ("Figura 10 – ") e a largura de partida das colunas no AutoAjuste do Word vêm das medidas das letras da Times New Roman e da Arial (src/word/largura-do-texto.ts); com outra fonte, ver se o tab da lista pula a coluna;
  - **"Atualizar o índice inteiro" na lista de ilustrações** (6b-2a) refaz as linhas do jeito do Word: o prefixo e o título juntos, sem a coluna, e com a citação ou a nota que estiver no título da legenda;
  - **"Atualizar campo" no índice remissivo** (6b-2b) refaz as linhas do jeito do Word: as páginas uma a uma ("9, 10" no lugar de "9-10"; o campo INDEX não junta as páginas), e a remissiva "Ver também" pode perder o ponto antes e o destaque da palavra. As páginas continuam as mesmas (`indiceNoWord`, src/word/indice.ts);
  - **a página 1 do artigo sem número vale pela página que o paginador estima** (a sonda do começo do texto, src/word/medicao.ts): se o Word de verdade quebrar a página 1 em outro lugar, o número pode aparecer ou sumir nela.
- **Da 6b-1c:**
  - **um PDF que não se desenha sai em branco, sem aviso:** a ficha ou a capa num PDF estragado ou com senha não vira imagem, e a folha sai em branco no Word e no PDF/A. A janela Exportar não sabe antes de salvar (o desenho acontece na hora de montar). O Apud já confere o PDF quando ele chega, então é raro;
  - **"Atualizar o índice inteiro" no Word refaz o sumário do jeito do Word:** o número e um espaço, sem a coluna, e a página com o destaque do nível. "Atualizar apenas os números de página" mantém tudo;
  - **a coluna do número no sumário do Word é estimada** pela largura dos algarismos, dos pontos e das letras dos romanos nas fontes do Apud (com serifa, como a Times New Roman, ou sem, como a Arial e a Calibri). Numa fonte de algarismos mais largos, o título pode encostar no número;
  - **a imagem desenhada de um PDF é um retrato a 300 ppp:** no Word e no PDF/A, o texto da ficha não se seleciona nem se pesquisa (no PDF comum, o PDF vai inteiro).
- **Da 6b-1b:**
  - **o artigo com a Abertura de três páginas ou mais antes do texto:** no Word, a página 1 fica sem número (a primeira página diferente da seção) e a do texto com ele, como no PDF; as do meio mostrariam o número, que o PDF não mostra. Com duas páginas, sai igual ao PDF (pendência 18 da 6b-1a). Um artigo assim é raro;
  - **o espaço que sobra nas folhas em faixas é medido pelo paginador da `docx`:** o Pé da capa fica até meia linha acima do lugar do PDF (a folga, para uma diferença pequena de medida no Word não levar o Pé para a página seguinte). Se a pessoa mudar a fonte no Word, o espaço não se refaz;
  - **a logo e as folhas prontas em SVG não saem no Word** (como a imagem de fundo da 6b-1a); a janela avisa da logo. O WEBP sai desde a 6b-1c.
- **Da 6b-1a:**
  - **o título da seção no cabeçalho do Word procura o estilo "Título 1"** (o campo STYLEREF): nas referências que começam em página nova, o Apud escreve "REFERÊNCIAS" no cabeçalho de uma seção própria; nas referências sem página nova (o artigo) e no título das notas de fim, o cabeçalho continua com o último capítulo, porque esses títulos não são "Título 1";
  - **a imagem de fundo em SVG não sai no Word** (o svg pede um png junto, e o worker do Word não sabe desenhar um svg sem a página); a janela Exportar avisa. Se alguém usar, o Apud converte para png antes, como já faz com o WEBP (6b-1c);
  - **em frente e verso com as margens invertidas, o título curto começa em lugares diferentes no verso:** no Word, na margem esquerda de cada página (no verso, a externa, pelas margens espelhadas); no PDF, sempre na distância da margem esquerda da frente (`cabecalhoParaTypst`). A diferença só aparece com o título curto ligado em frente e verso, e a regra do PDF talvez seja a errada.
- **Da 6d:**
  - **a pasta ao lado do .md sobrescreve em silêncio** as imagens e o .bib que já estão ali com o mesmo nome (o "Salvar como" pergunta só pelo .md): exportar duas vezes o mesmo trabalho na mesma pasta é seguro, mas dois trabalhos de mesmo nome na mesma pasta se misturam. O .zip não tem esse limite. Se incomodar, o Apud pergunta antes de gravar sobre uma pasta que já existe.
  - **o sobrescrito, o subscrito e o sublinhado saem em HTML** (`<sup>`, `<sub>`, `<u>`): o Obsidian e o Pandoc leem; um editor de texto simples mostra as marcas. O Markdown comum não tem outro jeito.
  - **o Markdown não tem página:** as expressões latinas saem por extenso, e o índice remissivo e as folhas da Abertura não saem (a janela avisa).
  - **a numeração das figuras e tabelas "por capítulo"** sai no texto da identificação ("Figura 3.1 – …"), como no PDF, mas o nome do arquivo da imagem é o do capítulo (`figura-3-1.png`).
- **Da 6a-2b:**
  - **as expressões latinas no Word valem pelas páginas estimadas:** o Apud escolhe entre a latina (Ibid., op. cit.) e a forma de sempre pela página que o paginador da biblioteca `docx` estima (escolha 2 do Francisco, 08/12/2026). O Word não refaz a escolha: se a pessoa editar no Word e as páginas mudarem, uma latina pode ficar numa página diferente da nota de que ela depende. Também o "ref." da numeração que recomeça a cada página guarda o número estimado (o campo NOTEREF se atualiza no Word, mas pela página que o Word der);
  - **o recuo das notas "sob a primeira letra" é um só:** no Word, o número fica numa coluna de largura fixa (a de dois algarismos na letra das notas; `recuoDaNota`, src/word/estilos.ts); no PDF, a coluna tem a largura do número de cada nota. A nota 100 em diante passa um pouco da coluna.
- **Da 6a-2a:**
  - **as alíneas depois do "z" no Word:** numa lista com mais de 26 itens, o Word continua "aa), bb), cc)", e o Apud (no PDF) "aa), ab), ac)". As alíneas saem pela numeração do Word, que a pessoa pode mudar lá; só muda se alguém tiver uma lista tão longa.
- **Da 6e:**
  - **o nível do PDF/A (2b) não foi conferido na página do repositório de ninguém:** os sites da UFPA, da UFU e da UFMG não abrem da sessão. O 2b é o que o Typst recomenda e o veraPDF valida; se o repositório da faculdade pedir outro (o 1b, por exemplo, que o Word e o LibreOffice geram), são duas linhas: `PADRAO_DO_PDFA` (src/conversor/padrao-do-pdf.ts) e o perfil do veraPDF em `scripts/pdfa.ts`. Vale perguntar à biblioteca da faculdade qual nível ela aceita;
  - o PDF/A também leva o título dos Dados e os autores nas propriedades do arquivo; o PDF comum segue com o nome do trabalho só. Se o Francisco preferir os autores no PDF comum, é a mesma função (`propriedadesDoPdf`, src/conversor/typst.ts).
- **Da 3n-4d:**
  - a marca do trecho em outro idioma não tem botão na barra de ferramentas (o menu Inserir e o Alt+L bastam; entra se fizer falta);
  - a janelinha do idioma aplica na hora, sem OK: se o clique cair no idioma errado, troca-se com o Alt+L de novo.
- **Da 3n-3b:**
  - a revisão ortográfica do editor segue o `lang` do trecho só se o Windows tiver o dicionário do idioma;
  - colar um texto de fora não traz o idioma dele (escolha desta parte): a pessoa marca o trecho depois.
- **Da 3n-3a:**
  - num trabalho em inglês na APA, o citeproc-js põe em maiúsculas cada palavra dos títulos em português ("Jornal Do Litoral"), porque acha que a obra também é inglesa. Liga-se ao item 6 de "Sem parte ainda" (o idioma da obra, que o citeproc-js respeita), ainda aberto;
  - a ordem alfabética da lista e do índice continua pela regra do português, em qualquer idioma;
  - o tipo de trabalho e o grau de uma tese, escritos pela pessoa, ficam como ela escreveu;
  - as palavras que um modelo da pessoa inventou ("Lista de quadros e tabelas") ficam em português até ela escrever a tradução na tabela do idioma;
  - os avisos e as mensagens do Apud continuam em português: são da interface, e não do trabalho.
- **Da 3n-2c:**
  - o espaço antes do parágrafo some no alto da página (o Word, por padrão, o mantém); ao lado de um bloco que não é parágrafo (um título, uma citação longa, uma figura), vale o maior dos dois espaços, e não a soma;
  - um `.apudmodelo` antigo que escreve o espaço do Texto e vem de outro modelo da pessoa que não veio junto: a citação longa e as palavras-chave ficam como estão (não dá para saber se elas herdavam o espaço); o parágrafo fica sem espaço, como antes;
  - na ABNT, um título com tamanho diferente do texto mostra "fora da norma": a regra do tamanho é fixa na ABNT (NBR 14724:2024, 12 pt).
- **Da 3n-2b:**
  - o índice não põe o "(continuação)" quando os subcabeçalhos de um termo passam para a página seguinte, nem as letras ou as entradas no alto da página: a NBR 6034:2004 diz que os dois são opcionais ("pode");
  - o índice mostra a página, e não o número da seção no lugar dela (a NBR 6034 aceita os dois);
  - um termo marcado no cabeçalho de uma tabela que se repete conta a página de cada repetição;
  - o Apud não confere o artigo no começo do termo nem o singular e o plural (decisão 11): a forma é a que a pessoa escreve.
- **Da 3n-4c-2 (o índice remissivo nas telas):**
  - a linha do índice no texto diz "Índice: assuntos e nomes · 2 remissivas", e não o título que o modelo dá ao índice (o da Estrutura já é o do modelo); mostrar o título pede uma visão própria do bloco;
  - a marca do termo só vale num trecho de um parágrafo (uma seleção que atravessa dois parágrafos é recusada, com o motivo); e não vale no termo do glossário, na epígrafe e na identificação, na fonte e na nota das ilustrações (o arquivo ou o índice não leem esses textos); na definição do glossário e nas notas de rodapé vale;
  - a marca não tem botão na barra de ferramentas: só o menu Inserir › "Marcar no índice…" e o Alt+I (que só vale com o cursor no texto);
  - as sugestões da janela das remissivas são os termos já marcados (a forma, ou o próprio texto); um termo que não existe no texto também pode ser escrito, e o índice o monta com o que as remissivas dizem;
  - um índice posto logo depois de um apêndice conta, para a Estrutura e para a numeração dos títulos, como parte dele até o próximo divisor, a lista de referências ou o glossário (como um parágrafo ali dentro).
- **Da 3n-4c-1:**
  - o ⚙ da epígrafe no texto: o recuo e o tamanho dela vêm da regra da epígrafe da Abertura (Editor de modelo); falta um ⚙ no bloco do texto, se fizer falta;
  - a "folha que separa" escolhida por apêndice: a chave do ⚙ vale para todos os apêndices (ou todos os anexos), porque a regra não tem "só este"; o mesmo vale para as "maiúsculas" do apêndice e do anexo;
  - o ⚙ do Sumário (Entradas) vale para o sumário do trabalho todo; na ABNT, ele mostra o aviso de que a regra é fixa na norma, como em qualquer outra regra fixa;
  - o "Chamar de" da figura continua sendo um seletor com todas as espécies do modelo (doze na ABNT): com poucas opções, botões; com doze, a lista nativa tem teclado e leitor de tela.
- **Da 3n-4b:**
  - a alça de arrastar a página em branco da Abertura mostra um traço onde ela vai cair, mas não rola a tela sozinha: numa Abertura comprida, arrastar de longe pede soltar e arrastar de novo (as setas e o ⚙ movem um lugar por vez);
  - na epígrafe do texto, a frase se escreve num parágrafo só (Enter vai para a autoria); uma epígrafe de um trabalho antigo com vários parágrafos mostra todos, e eles se editam, mas não dá para abrir outro com Enter;
  - as linhas da Univali no ⚙ das peças (subtítulo, cidade antes da data, função e instituição da banca) mudam o modelo todo; para uma peça só, a pessoa usa o texto "escrito diferente só aqui".
- **Da 3n-1b:**
  - o PDF pronto da capa, da folha de rosto e da página em branco ocupa a página inteira; um PDF de outro tamanho (Carta num trabalho A4) entra inteiro, sem esticar, e sobra uma faixa branca num dos lados;
  - a folha que separa sai só antes do primeiro apêndice e do primeiro anexo; um trabalho que quer uma folha antes de cada um usa a página em branco com um PDF;
  - o título em outro idioma vem dos resumos em outro idioma: sem um resumo em outro idioma, a peça não mostra nada.
- **Da 3n-1a:**
  - a figura e a tabela nas duas colunas são blocos flutuantes: o Typst as põe no alto ou no pé da página onde couberem, que pode ser a seguinte. Uma tabela nas duas colunas precisa caber numa página (um bloco flutuante não se parte);
  - numa coluna estreita, a citação longa (recuo de 4 cm na ABNT) fica com pouco espaço; a pessoa pode ajustar o recuo no modelo;
  - com o título curto e o título da seção ligados, um título de capítulo comprido pode passar da linha do cabeçalho.
- **Da 5g-3:**
  - o número só acha os tipos da tabela de src/citacoes/pelo-numero.ts (lei, lei complementar, decreto, decreto-lei, medida provisória, emenda constitucional, súmula, súmula vinculante, RE, REsp, HC, MS, ADI, ADPF e NBR), e a Constituição pela palavra. Uma portaria ou uma resolução escrita antes da chamada não desempata;
  - a frase termina num ".", "!" ou "?" seguido de maiúscula, menos depois das abreviaturas mais comuns ("art.", "n.", "Rel.", "Min.", "et al.", uma inicial). Uma abreviatura fora da lista, seguida de maiúscula, corta a frase, e a lei escrita antes dela não desempata;
  - com uma obra só para a chamada, o reconhecimento é o de antes: a lei escrita na frase não é conferida;
  - a chamada escrita à mão passou a aceitar a jurisdição e a sigla do autor ("(Brasil, 2006)" na decisão do Supremo, "(ABNT, 2018)"), como o Apud a escreve. Antes, só o nome da instituição.
- **Da 5g-2:**
  - na pergunta "o modelo mudou" de um trabalho em APA, o valor de antes da regra "referências, entidade subordinada" aparece como "o nome inteiro em maiúsculas" (o nome do valor vem da ABNT; a APA nunca pôs em maiúsculas);
  - na janela de citar, o resumo da seção "Citação direta e autor no texto" mostra o nome da forma guardada ("nome completo", "nome do cadastro"), e não o nome do botão.
- **Os dados que só o Apud guarda** voltam da cópia mesmo quando a obra foi editada no Zotero. A exceção são os que ficam dentro dos nomes: o nome conhecido e as partes da instituição só voltam com a cópia inteira; na jurisprudência, a jurisdição volta pelo tribunal (5f-2a).
- **Um modelo de baixo que já tem um problema impede apagar o de cima**, com o motivo (PR #104). Se acontecer, dá para soltar pela soma das camadas, sem a conferência pelo resultado.
- **Da 5d:**
  - depois de "Guardar" o texto à mão de uma referência, a janelinha fica aberta e fecha com Esc ou clicando fora;
  - o texto à mão da referência guarda só itálico, negrito e endereço: o versalete e o sobrescrito do texto montado se perdem;
  - os avisos "capítulo sem lista" são um por capítulo, e a faixa fica alta quando são muitos (o "Inserir as listas que faltam" resolve de uma vez). Se incomodar, juntar numa frase só; os testes de `avisosDoTexto` esperam o começo da frase;
  - o "@" só entende o texto livre "depois" (`@silva 15, grifos no original`); o "antes" fica na janelinha da citação;
  - num estilo importado, o "Automático: …" da citação e o da referência vêm do processador. A conferência com o estilo de uma revista de verdade fica para o uso;
  - as consultadas saem numa lista separada na ABNT e na APA. Se uma faculdade pedir juntas, é a escolha "Obras consultadas: junto das referências";
  - a ordem "alfabética" segue o texto como ele sai, e "pelo ano" usa só o ano. A referência escrita à mão entra no lugar pelo próprio texto só numa lista que segue o texto.
- **Da 5c:**
  - num estilo importado, as formas "nome completo" e "só o ano" valem; a conferência com um estilo de revista fica para o uso;
  - num trabalho antigo, as Escolhas do autor só mostram "Autores diferentes com o mesmo sobrenome" depois que a pessoa aceita "o modelo mudou";
  - num estilo importado, a sigla "apresentar na primeira citação" não vale; a lista do estilo leva o nome inteiro, com a jurisdição antes;
  - a lei publicada dentro de outra obra, na APA, sai como antes (pelo título e o ano).
- **Num estilo importado, o que o CSL não sabe dizer sai como o estilo faz** (4a-3; decisão 17): na APA do Zotero, o "&" também na narrativa ("Dias & Lopes (2025)") e o título inteiro da lei. A saída é a edição à mão ou uma mudança por cima nova.
- **Da 4b:**
  - o arrastar de trabalhos para as pastas usa o DnD do HTML5. Se no Windows não pegar mesmo com `dragDropEnabled: false`, o ⋯ › "Mover para…" faz o mesmo;
  - o nome "Modelos" é reservado (a pasta dos modelos), e pastas com ponto no começo não aparecem;
  - "Agora não" na janela "o modelo mudou" não registra recusa: a faixa volta a cada abertura até a pessoa decidir;
  - a entrelinha (1 | 1,5 | 2) só tem os três botões, sem "Personalizar…". O recuo da primeira linha: "Sim" só acende quando o recuo é o do Texto;
  - "Tirar a logo" só aparece quando a logo é do próprio modelo (uma herdada não tem como sair num modelo de baixo);
  - um trabalho arrumado à mão antes da 4b-6c e nunca salvo de novo, cujo modelo troque a logo, mostra "Logo não encontrada no arquivo". Basta abrir e salvar o trabalho antes de trocar a logo;
  - o texto do exemplo do Editor de modelo não é salvo, nem os dados da instituição escritos nele (o lugar deles é "Instituição e logo").
- **Na lista de afiliações, o número da tela é o lugar na lista**, e o do PDF segue a ordem dos autores (3k-2). Se confundir, a lista pode se pôr sozinha na ordem do PDF.
- **Das expressões latinas, da numeração e do lugar das notas (14d-2):**
  - o editor não sabe a página: o cartão, o rótulo e a conferência mostram a latina e a forma de outra página, e só a Prévia e o PDF mostram a que vale;
  - com a numeração a cada página, o editor mostra o número contínuo;
  - as citações dentro de uma nota da pessoa contam para o op. cit. e o loc. cit., mas não ganham latina;
  - com as notas no fim de cada capítulo, as notas de um elemento antes do texto (o Resumo) saem no fim do primeiro capítulo; com as notas no fim do trabalho, as de um apêndice saem num segundo bloco "Notas", no fim.
- **Dos estilos de notas importados (14d-3):**
  - o "Ibid." do estilo não confere a página (quem decide é o estilo, e o processador não sabe as páginas);
  - com a numeração a cada capítulo, o estilo não sabe dos capítulos: a primeira nota de uma obra no capítulo seguinte sai como vez seguinte;
  - o nome na narrativa segue as regras do modelo ("Lima, Costa e Reis" no texto e "Lima et al." na nota do Chicago);
  - a obra fora da lista sai na nota no autor e data do Apud ("Garcia, 2015, p. 7").
- **Do sistema de notas (14d-1):**
  - sem um bloco da lista no texto, o editor mostra a nota na forma curta (o processador só monta a lista quando há bloco); o PDF sai certo;
  - na referência de um capítulo, a página da citação vem depois das páginas do capítulo: "… p. 9-30. p. 12." (a referência inteira, depois o localizador, como a norma pede);
  - a obra original de um apud escrita à mão ("Freud, 1915") fica na nota como a pessoa escreveu; só a original cadastrada sai em maiúsculas.
- **Os esqueletos da pessoa não se editam** (16d): para mudar um, a pessoa abre um trabalho com ele, ajusta os títulos e salva de novo com outro nome (ou apaga o velho). Ver se faz falta renomear ou editar sem passar pelo trabalho.
- **As sugestões do colar valem só enquanto o trecho colado está como entrou** (16f-2): se a pessoa escrever dentro dele (ou desfizer o colar) antes de abrir "Ver as sugestões", a janela diz que elas não valem mais, e é preciso colar de novo. O texto escrito fora do trecho não atrapalha. Ver se faz falta aplicar uma sugestão de cada vez, no lugar.
- **A dedicatória e a epígrafe sem título no alto do texto** (16f-2): a autoria só é reconhecida na última linha com travessão ("— Clarice Lispector", o jeito do Markdown do Apud); a primeira citação longa sem autoria é a dedicatória, e a segunda, a epígrafe. Ver se outros programas escrevem a autoria de outro jeito.
- **As propriedades do Notion** (16f-2): só as que o Notion põe em inglês e em português ("Created", "Tags", "Criado em", "Etiquetas"…) fazem o parágrafo ser reconhecido, logo abaixo do título da página. Uma página do Notion em outro idioma fica com elas como parágrafos.
- **"Salvar como esqueleto…" mora no menu Inserir** (16d), ao lado de "Esqueleto…", e não no Arquivo. Ver se a pessoa o procura no Arquivo.
- **A folha do texto e a Estrutura ainda rolam para os dois lados** (R0a): a moldura, a tabela do Painel, o Painel e a gaveta de Referências só rolam na vertical, mas o texto do editor e a Estrutura ficaram como estavam (`overflow: auto`), porque um quadro largo ou um título comprido ficaria cortado, sem como ver o resto. Se no uso o texto deslizar para o lado, a causa é um bloco mais largo que a folha, e se corrige no bloco.
- **O PDF e o Word quebram as linhas do parágrafo justificado de um jeito diferente** (R0d-1): o PDF justifica o parágrafo inteiro de uma vez e pode apertar um pouco os espaços; o Word quebra linha por linha. Às vezes o PDF cabe um parágrafo numa linha a menos, e as páginas começam por linhas diferentes (na Univali), com os títulos nas mesmas páginas. Duas diferenças pequenas, medidas, hoje compensam isso e ficaram como estão: embaixo da citação longa, o Word põe 6,9 pt a menos (ABNT); e o primeiro título no alto da página do artigo leva no Word o espaço de antes (20,7 pt). Corrigidas sozinhas, a Univali ficava com uma página a mais no Word. Também ficaram: as linhas da tabela, meio ponto mais altas no paginador; a nota dentro da figura da APA, 13,8 pt mais alta no Word (o fim da figura cai no mesmo lugar); e o endereço comprido, que o PDF quebra depois de uma barra e o Word passa inteiro para a linha de baixo. O detalhe está em `documentos/estado/R0d-1.md`.


## A conferir no Windows pelo Francisco
O que só dá para testar no instalador. **Se você já conferiu algum, diga, e ele vai para as resolvidas.**
0. **O gancho do PR** (documentos/estado/gancho-antes-do-pr.md), no Claude Code do computador: `/hooks` mostra o gancho em `PreToolUse`; um PR pedido sem o `npm run conferir-tudo` é barrado com a frase "rode npm run conferir-tudo antes de abrir o PR"; e o `conferir-tudo` inteiro grava a marca no Windows.
1. **Um trabalho de antes abre e sai igual.** Abrir um trabalho seu em ABNT e um em APA, de antes da 5f: abrem (em APA, "o modelo mudou" pode perguntar a "data da obra original"; aceitar ou recusar não muda o PDF), a Prévia e o PDF saem iguais, e, depois de salvar, abrem de novo. Isso confere de uma vez a conversão de todas as versões (5f-3a, 5f-1b, 5f-1a, 5d, 5c, 5a-3, 4a).
2. **A biblioteca** (5f-1a, 5f-1b e 5e-5):
   - cadastrar uma obra na gaveta e no Painel; depois de fechar e abrir o Apud, a biblioteca abre;
   - Painel › Biblioteca: as obras dos seus trabalhos aparecem, a busca acha por autor e "usada em" mostra os trabalhos;
   - editar uma obra e abrir um trabalho que a usa: a faixa "as obras mudaram" aparece;
   - cadastrar uma obra nova (à mão e pelo DOI), vê-la na aba Biblioteca da gaveta de um trabalho e usá-la;
   - apagar: uma obra em uso tem o botão desligado e diz em que trabalho; uma nova, que nenhum trabalho usa, apaga depois da confirmação;
   - "Fonte da obra…" numa figura e numa tabela: escolher a obra, a página e "Adaptado de"; a fonte aparece no editor e na Prévia; Ctrl+Z tira a citação.
3. **O bloco "Referência da obra"** (5f-3b): inserir pelo Inserir e pelo "/", trocar a obra, "também na lista", escrever à mão, e apagar uma obra que está num bloco (a gaveta avisa).
4. **O colar dentro de tabela** (PR #105): colar numa célula um texto com Tab (por exemplo, um item numerado do Word) entra inteiro na célula do cursor; colar um trecho de planilha ou de tabela do Word continua preenchendo várias células.
5. **Apagar um modelo de base** (PR #104):
   - apagar "Revista Psicologia Política": a janela diz que "[APA] Revista Psicologia Política" passa a valer sozinho; o cartão dele diz "vem de APA 7", e o PDF sai igual;
   - abrir no Editor de modelo um modelo seu feito a partir do Em branco: os valores aparecem e mudam;
   - "Novo modelo…" › "Criar e editar" abre o editor; "Só criar" fica na galeria.
6. **Citações e referências à mão** (5d):
   - a lista aparece como texto no bloco "Lista de referências", igual à do PDF; clicar numa referência, escrever à mão, exportar o PDF e "Voltar ao automático";
   - "Listas: ao fim de cada capítulo" e "Inserir as listas que faltam" (uma lista por capítulo no PDF, sem página nova e fora do sumário);
   - na gaveta, "adicionar nas referências" e "marcar como consultada" e as duas no PDF;
   - "+ texto antes e depois", "Escrever à mão…" e "Voltar ao automático" na citação; `@nome 15, grifos no original`; no apud, "Ou escolha uma obra cadastrada";
   - a ordem: uma referência à mão com outro sobrenome vai para o lugar pelo texto, se move com os botões e com Alt+↑ e Alt+↓, e "Voltar ao lugar automático"; no painel, "Ordem: pelo ano" e "alfabética".
7. **As formas do autor e o formulário** (5c):
   - as quatro formas na janelinha da citação, a mesma forma depois de editar na janela de citar, e `-@` com um nome;
   - o formulário com o "+" (nome conhecido, sigla, jurisdição, nome abreviado da revista, repositório da tese, lei dentro de outra obra) e a lista na Prévia;
   - Escolhas do autor na ABNT: "Sobrenome entre parênteses" nas duas formas;
   - Painel › Lista de referências: fonte, tamanho e alinhamento no PDF;
   - um modelo seu (`.apudmodelo`) continua na página Modelos e funciona.
8. **As telas dos modelos** (4b):
   - Editor de modelo: "Instituição e logo" › "Escolher a imagem…" (com uma foto grande), "Pôr a logo no Topo da capa", arrastar uma peça da capa, salvar como modelo novo e criar um trabalho com ele; trocar a logo do modelo e ver que o trabalho fica com a antiga até aceitar "o modelo mudou";
   - criar, duplicar, renomear e apagar um modelo; "Salvar como modelo"; renomear e reabrir o trabalho;
   - criar uma pasta e vê-la em Documentos\Apud; "Mover para…"; **arrastar um trabalho até a pasta com o mouse real**; abrir, salvar e voltar para a mesma pasta; "Desfazer a pasta";
   - "Mandar…" e "Importar…" (as janelas do Windows); **arrastar um `.apudmodelo` do Explorador para a página Modelos** e soltar um arquivo fora dela (o Apud não pode sumir); o selo "Modelo novo", a faixa e a janela "o modelo mudou";
   - D · Ano e página › "Ano: não mostrar"; G › "Trocar o estilo…" com uma revista do catálogo;
   - "Editar o modelo" da APA: mudar o recuo da citação longa, "Salvar como modelo novo…", "Salvar modelo" e "o modelo mudou" num trabalho;
   - o ⚙ de uma citação longa: "Personalizar…" no recuo (3,5) e no espaço ("6 pt" e "1,5 linha"); um Espaço (Ctrl+Shift+Enter) com ½ e "Outro…"; o PDF com os valores;
   - o tamanho do instalador (cerca de 3 MB a mais pelo catálogo); "Novo modelo…" › "O da revista" (a busca responde e escolher funciona); "Importar um arquivo .csl…"; um trabalho com o estilo da revista e o PDF.
9. **O crédito do citeproc-js e a lista** (5a): o crédito ao abrir o Apud, a janela "Sobre o Apud", a lista na Prévia em ABNT e em APA (na APA, a segunda linha de cada referência recuada 1,27 cm) e o PDF exportado.
10. **A pasta dos modelos** (4a-2): depois de abrir o Apud, a pasta Documentos\Apud\Modelos existe.
11. **A marca no WebView2** (0d): "o favo vira página" ao passar o mouse no logotipo e no símbolo; o favo se escrevendo na Prévia e no "Montando o PDF…"; o ponto do "Salvo"; com "reduzir movimento" ligado no Windows, tudo parado e pronto.
12. **O teclado** (3m-1 e 3m-3): o Ctrl+Shift+Enter do Espaço (o Ctrl+Shift pode trocar o idioma), o Shift+Enter dentro da citação longa e do item de lista, o Alt+Enter e o Enter que sai da lista.
13. **As tabelas** (3l-2): arrastar a divisa entre as colunas com o mouse de verdade (o cursor de redimensionar e o balão com os números).
14. **A página e as afiliações** (3k-1a e 3k-2):
    - os números sobrescritos ("¹˒²") e as marcas \*, † e ‡ na prévia "Como sai" e na nota de rodapé, com as fontes do Windows;
    - num trabalho ABNT, "Várias afiliações…" com dois autores de afiliações diferentes, e a nota no PDF;
    - Modelo › Página e numeração…: frente e verso e papel Carta, na Prévia;
    - o "Figura 1.1" na referência cruzada do editor, com "Ilustrações › numeração: por capítulo".
15. **A Abertura** (3j-2): digitar muito rápido logo depois do Enter numa célula de texto da errata ou das listas; o seletor de data no idioma do Windows; arrastar as peças da folha de aprovação com o mouse real.
16. **A leitura do PDF no programa instalado** (5f-5a; o Francisco já conferiu em 06/12/2026 e achou o defeito do Cancelar, corrigido na 5f-5b): resta conferir os casos que ele não citou, um PDF escaneado, um com senha e a janela "Abrir" com vários .pdf.
17. **A busca por endereço e pelo Rust** (5f-5b; o passo a passo está em `documentos/estado/5f-5b.md`): ISBN brasileiro e estrangeiro (BrasilAPI e Open Library), um DOI (Crossref), o endereço de um artigo da SciELO, de um de revista OJS e de uma notícia, no campo da gaveta e no "@"; uma página sem dados; o mesmo endereço duas vezes; o Cancelar; e que o instalador instala e abre sem reclamação do antivírus. **Se a BrasilAPI ou a Open Library ainda recusarem, a correção vira a parte seguinte.**
18. **A troca ABNT ↔ APA com um trabalho seu** (5g-1; o passo a passo está em `documentos/estado/5g-1.md`): trocar para a APA e de volta, o PDF de antes e o de depois iguais, e o "[ênfase adicionada]" na citação narrativa com o destaque seu.
19. **Achar a lei pelo número** (5g-3; o passo a passo está em `documentos/estado/5g-3.md`), num trabalho com duas leis do mesmo ano: "@lei" e o número sem ponto, com Enter; a frase com o nome de uma das leis e "(Brasil, ano)" no fim, só a chamada sublinhada, o Tab e a letra do ano certa no PDF; a mesma frase com uma lei não cadastrada, sem sublinhado.
20. **O numérico** (14a-1 e 14a-2; o passo a passo está em `documentos/estado/14a-1.md` e `documentos/estado/14a-2.md`): um trabalho seu em ABNT no numérico, pelas Escolhas do autor, nas três formas, arrastar um parágrafo e o aviso das notas; o TCC de referência em Vancouver (`testes/artigos/tcc-saude-vancouver/`), com o PDF e o arrastar; e o editor sem travar ao escrever num trabalho grande em Vancouver.
21. **A citação dentro da nota de rodapé** (14c; o passo a passo está em `documentos/estado/14c.md`): o "@", o "(Sobrenome, ano)" com o Tab e o "#" numa nota; "Numérico (ABNT)" e a volta; uma obra citada só na nota aparece na lista.
22. **O sistema de notas** (14d-1; o passo a passo está em `documentos/estado/14d-1.md`): "Notas (ABNT)" em "Como citar"; a primeira nota com a referência completa e a segunda na forma curta; uma nota sua no meio, numa numeração só; a lista no fim; e a volta a "Autor e data (ABNT)" com o PDF igual.
23. **As expressões latinas, a numeração e o lugar das notas** (14d-2; o passo a passo está em `documentos/estado/14d-2.md`): o Ibid. na mesma página e a forma curta depois da quebra, o op. cit. e o loc. cit., o cartão com as duas formas; a numeração por capítulo no editor e no PDF; as notas no fim de cada capítulo e no fim do trabalho, com o sumário.
24. **Um estilo de notas de uma revista** (14d-3; o passo a passo está em `documentos/estado/14d-3.md`): o Chicago de notas pelo "Novo modelo…", as notas numeradas numa numeração só com as suas, a primeira completa e a segunda curta, o cartão, o PDF e a volta à ABNT.
25. **O Typst 0.15** (3n-0; o passo a passo está em `documentos/estado/3n-0.md`): dois trabalhos seus (o artigo em APA e um em ABNT) com a Prévia acompanhando a escrita; o PDF de um deles comparado com um exportado antes da atualização, igual ou só com as duas diferenças explicadas (o sumário e as listas com as linhas mais juntas; a quebra de linha depois de uma aspa antes da chamada).
26. **A página da 3n-1a** (o passo a passo está em `documentos/estado/3n-1a.md`): a numeração das linhas pelo Painel, nas duas contagens e nos dois lados; o título da seção no cabeçalho; o papel timbrado pelo Editor de modelo (Instituição e logo › Imagem de fundo) nos três lugares e "dentro das margens"; o artigo em duas colunas de `testes/exemplos/`; e a ficha catalográfica em frente e verso, com número ímpar nas páginas da frente.
27. **A Abertura da 3n-1b** (o passo a passo está em `documentos/estado/3n-1b.md`): o trabalho de exemplo de `testes/exemplos/abertura-por-dentro.apud` (a capa em PDF, a página em branco entre a capa e a folha de rosto, a epígrafe e a página em branco no texto); o PDF pronto na folha de rosto, posto e tirado; a posição da dedicatória; a folha "APÊNDICES" e a "ANEXOS" sem número; a folha de aprovação como a da Univali; e o artigo em ABNT com o texto logo depois do resumo.
28. **As telas da 3n-4b** (o passo a passo está em `documentos/estado/3n-4b.md`): o Fundo da página no Editor de modelo (a imagem escolhida liga "todas as páginas" sozinha); "Ocupar as duas colunas" na figura do artigo em duas colunas; a epígrafe escrita no texto (Enter da frase à autoria) e a página em branco com "mostrar o número"; duas páginas em branco na Abertura, movidas pela alça, pelas setas e pelo ⚙; a "Folha que separa" no ⚙ do apêndice e do anexo; as linhas da Univali no ⚙ das peças; e a seção "Artigo" nas Configurações › Dados.
29. **As ilustrações da 3n-2a** (o passo a passo está em `documentos/estado/3n-2a.md`): o trabalho de exemplo de `testes/exemplos/ilustracoes-por-dentro.apud` (as três listas, o mapa com a identificação embaixo e a fonte da tabela à direita); o "Chamar de" com as doze espécies da ABNT; uma "Lista de gráficos" posta pelo "+ Adicionar à abertura"; o "só esta figura" e o alinhamento de todas pelo Painel; e um trabalho antigo em ABNT, com o aviso "o modelo mudou" e o PDF igual.
30. **O sumário, o índice, o apêndice e os separadores da 3n-2b** (o passo a passo está em `documentos/estado/3n-2b.md`): o trabalho de exemplo de `testes/exemplos/indice-por-dentro.apud` (o índice geral na Prévia, os links das páginas, a Estrutura e as páginas que mudam sozinhas); o apêndice de um trabalho seu em ABNT com o travessão longo depois de aceitar "o modelo mudou"; as maiúsculas só no rótulo e o sumário recuado num modelo seu, pelo Editor de modelo; um trabalho seu em APA, igual.
31. **O texto da 3n-2c** (o passo a passo está em `documentos/estado/3n-2c.md`): o trabalho de exemplo de `testes/exemplos/texto-por-dentro.apud` (os títulos de nível 1 e 2 maiores, um título só de 16 pt, o espaço entre os parágrafos, as 2 linhas antes de um parágrafo só e a sub-lista sob o texto da alínea, na Prévia); as linhas novas no Painel do trabalho (o espaço do parágrafo com "só este", o tamanho do título, "sob o texto da alínea"); e um trabalho seu em ABNT e um em APA, com o aviso "o modelo mudou" e o PDF igual.
32. **As telas da 3n-4c-1** (o passo a passo está em `documentos/estado/3n-4c-1.md`): o ⚙ do parágrafo com "Espaço antes e depois"; o ⚙ do título com o tamanho; o ⚙ da lista com "Recuo da sub-lista" ("Sob o texto"); o ⚙ da figura e da tabela com o grupo "Legenda"; o ⚙ do apêndice e do anexo com as maiúsculas; o ⚙ do Sumário na Abertura; os botões do "Destaque, nível 1 a 5" do sumário no Painel; e a ordem das listas por espécie na Abertura.
33. **O índice remissivo da 3n-4c-2** (o passo a passo está em `documentos/estado/3n-4c-2.md`): marcar uma palavra com o Alt+I e pelo menu Inserir, a janelinha (forma "Freud, Sigmund", subcabeçalho, assunto ou nome), a marca pontilhada no texto, tirar a marca; o bloco pelo Inserir e pela "/"; a lista e as remissivas na barra do bloco; o ⚙ do índice com "Começar em página nova"; e o índice na Prévia e no PDF (`testes/exemplos/indice-por-dentro.apud`).
34. **A janela Exportar e o PDF/A** (6e; o passo a passo está em `documentos/estado/6e.md`): exportar um trabalho seu como PDF e como PDF/A pela janela nova, abrir os dois no leitor de PDF e ver que são iguais na aparência; o "Salvar como" do Windows abre com o nome certo ("… (PDF-A).pdf" no PDF/A).
35. **O Markdown da 6d** (o passo a passo está em `documentos/estado/6d.md`): exportar um trabalho seu em Markdown, com o .zip e com a pasta ao lado, nos dois jeitos de citar ("Texto pronto" e "Para o Pandoc"); o "Salvar como" do Windows abre com o nome certo ("Título.md" e "Título.zip"); o .zip abre com uma pasta com o .md, o .bib (no Pandoc) e as imagens; a pasta ao lado deixa o .md, o .bib e a pasta "Título-imagens" lado a lado; o .md abre limpo no Bloco de Notas e, se você usa, no Obsidian (os títulos, a tabela, as notas de rodapé e as imagens).36. **A Abertura no Word** (6b-1b; o passo a passo está em `documentos/estado/6b-1b.md`): um trabalho seu em ABNT, em frente e verso, com a logo e a ficha catalográfica, e o seu artigo em APA, exportados em Word e abertos no Word: a capa e a folha de rosto comparadas com o PDF (o Pé no fim da página, sem passar para a seguinte), a logo, as afiliações e a nota com \* e †, a ficha, a dedicatória e a epígrafe no pé da página, a banca com uma linha por membro, os resumos e a contagem das páginas em Arquivo › Imprimir.
36. **O Word dos trabalhos do marco** (6c; o passo a passo está em `documentos/estado/6c.md`): os três trabalhos de `testes/artigos` exportados em Word e abertos no Word, com o número de páginas, o sumário, a página 1 sem número na Univali, a primeira linha da página 3 da Univali (diz se o Word põe uma linha a menos por página, como o paginador), a nota, a tabela, a figura e o "Atualizar campo" do sumário e da lista de tabelas.
37. **Os esqueletos de texto** (16d; o passo a passo está em `documentos/estado/16d.md`): criar um trabalho com o esqueleto de estudo de caso e ver as orientações em cinza; inserir o fichamento no meio de outro trabalho; salvar um esqueleto seu (ele vira um arquivo `.apudesqueleto` em `Documentos\Apud\Modelos`), fechar e abrir o Apud e ver que ele continua lá; apagar. **Esta parte não pôde compilar o programa Tauri** (`src-tauri/src/lib.rs`, com os três comandos novos): se o instalador não gerar, é aí.
38. **O .docx da 16b** (o passo a passo está em `documentos/estado/16b.md`): abrir um trabalho seu do Word pelo "A partir de um arquivo…", de preferência com citações do Zotero ou do Mendeley, e conferir os títulos, as notas, as tabelas, as citações ligadas e a lista de referências montada pelo Apud; um .docx com controle de alterações e comentários; e, no programa instalado, colar do Word um trecho com imagem (ela entra como figura).
39. **O reconhecimento da 16f** (o passo a passo está em `documentos/estado/16f.md` e `documentos/estado/16f-2.md`): abrir um trabalho antigo seu, sem estilos, pelo "A partir de um arquivo…" e conferir as sugestões; colar de um trabalho seu no Word um trecho com um título só em negrito e uma citação "(Autor, ano)" de uma obra da biblioteca, abrir "Ver o que não veio" e confirmar as duas sugestões; colar um trecho do Word dentro de uma nota e num texto da Abertura (a dedicatória, o resumo).
40. **A contagem, o modo foco e o menu Exibir da 17c** (o passo a passo está em `documentos/estado/17c.md`): comparar a contagem de um trabalho seu com a do Word (sem a Abertura e sem as referências); selecionar um parágrafo e ver "N de M palavras"; entrar e sair do modo foco (Alt+M, Esc); abrir a Prévia pelo menu Exibir; conferir que Alt+E mexe só na Estrutura e Alt+X abre o Exportar.
41. **A moldura parada da R0a** (o passo a passo está em `documentos/estado/R0a.md`): com o touchpad e com a roda do mouse, rolar sobre o cabeçalho do Painel, sobre o cabeçalho e os menus do editor e dentro do painel de Referências, e ver que nada da moldura se mexe (o cabeçalho não sobe, nenhuma barra de rolagem aparece na borda da janela e o conteúdo não desliza para o lado); rolar a lista do Painel e o texto até o fim, e continuar a roda além do fim; abrir o menu Inserir e descer com as setas; apertar Tab no painel de Referências até o campo de busca. Repetir com o zoom do Windows em 125% e em 150%.
42. **O copiar e colar da R0c-1** (o passo a passo está em `documentos/estado/R0c-1.md`; é também a suspeita A-S1 da revisão do motor):
    - copiar um parágrafo com uma citação e uma nota de rodapé e colar com Ctrl+V e com Editar › Colar no mesmo trabalho: a citação e a nota voltam como eram (a citação sublinhada, a janelinha abre);
    - colar o mesmo parágrafo em outro trabalho, que não tem a obra: entra o texto que a citação mostrava ("(Silva, 2019, p. 5)"), e não "[citação]" nem "(referência apagada)";
    - colar o mesmo parágrafo no Word: sai o texto da citação na norma, sem "[citação]";
    - copiar do Word um texto com uma quebra manual de linha (Shift+Enter no Word) e colar com Ctrl+Shift+V: a quebra separa as linhas como um Enter (numa célula de tabela, vira um espaço), sem caractere estranho.
43. **Gravar sem perder, da R0c-4** (o passo a passo está em `documentos/estado/R0c-4.md`):
    - abrir o Apud de novo com ele já aberto (também minimizado): não abre outra janela, e a que está aberta vem para a frente;
    - abrir um trabalho feito antes desta versão, escrever uma letra e esperar o "Salvo": em Documentos › Apud › `.cópias de segurança` está o arquivo de antes, com "(versão N)" no nome; no Painel, nem a pasta nem a cópia aparecem; arrastada de volta para Documentos › Apud, a cópia aparece no Painel e abre;
    - com o OneDrive sincronizando a pasta Documentos, trazer uma obra pela aba Biblioteca e fechar o Apud logo em seguida: se a biblioteca não puder ser gravada, a janela não fecha e avisa; fechar de novo sai. **Esta parte compilou o programa aqui (`cargo check`)**, mas o instalador só se gera no Windows: se ele não gerar, é no plugin novo (`tauri-plugin-single-instance`, em `src-tauri/Cargo.toml`).
44. **O Word da R0c-6** (o passo a passo está em `documentos/estado/R0c-6.md`):
    - num trabalho em APA, uma tabela de 14 colunas (o rótulo, os 12 meses e o total) exportada em Word: o Word abre sem pedir para reparar, com as 14 colunas na largura do texto;
    - copiar do Word um texto com uma quebra manual de linha (Shift+Enter), colar no Apud e exportar em Word: o Word abre sem pedir para reparar (se houver um trabalho antigo com texto colado assim antes da R0c-1, exportar esse também);
    - aspas retas no título do trabalho (`O "acolhimento" no SUS`), exportado em PDF e em Word: as aspas da capa saem curvas (“ ”) nos dois.
45. **As obras que entram de fora, da R0c-8** (o passo a passo está em `documentos/estado/R0c-8.md`; é também a suspeita A-S4 da revisão do motor):
    - numa rede que só sai por um proxy configurado no Windows (a da faculdade, por exemplo), "Adicionar pelo endereço" com o endereço de uma página: se der "sem internet" só nessa rede, o leitor de páginas não segue o proxy do Windows (o ureq 3 só lê as variáveis `HTTPS_PROXY` e `ALL_PROXY`), e ler o proxy do Windows entra no plano como trabalho novo.
46. **O Markdown da R0c-10** (o passo a passo está em `documentos/estado/R0c-10.md`):
    - exportar em Markdown ("Texto pronto") um trabalho com um endereço com `_` no texto, um `&copy;`, um parágrafo que começa com 4 espaços, um título que termina em " #" e um item de lista com Shift+Enter seguido de "- texto", e abrir o `.md` no Obsidian (ou no GitHub): o endereço é um link inteiro, o `&copy;` aparece escrito, o parágrafo não vira bloco de código, o título mostra o `#` e o "- texto" fica dentro do item;
    - exportar com "Para o Pandoc": no `.md`, o bloco `::: {#refs}` está vazio; com o Pandoc (`--citeproc`), a lista de referências sai uma vez só;
    - a janela Exportar, num trabalho com a lista cheia e nenhuma citação no texto, em "Para o Pandoc": aparece o grupo "Arquivos" (o `.zip` ou a pasta), porque o `.bib` vai junto.
47. **Os textos que entram, da R0c-9** (o passo a passo está em `documentos/estado/R0c-9.md`):
    - no Word, escrever uma frase com um símbolo pelo menu Inserir › Símbolo (um "α" e um "°" da fonte Symbol), salvar o .docx e abrir no Apud: o "α" e o "°" estão no texto; uma seta da Wingdings aparece na conferência, em "não veio";
    - na gaveta de obras, no Windows: "Trazer" abre a janela com o filtro "Obras (CSL-JSON, BibTeX, RIS) e PDFs" e mostra .json, .csl, .bib, .ris e .pdf; "Levar" nos três formatos abre o "Salvar como" com o nome do formato no filtro e a extensão certa no arquivo (a lista dos formatos passou a vir da interface, e só o Windows mostra a janela).
48. **O sumário, o índice e a citação longa, da R0c-11** (o passo a passo está em `documentos/estado/R0c-11.md`):
    - num trabalho seu em ABNT com títulos até o nível 3 ou mais, o sumário com "níveis: 2 níveis", exportado em PDF: os títulos começam logo depois do número mais longo que aparece;
    - num trabalho com o índice remissivo, um termo com aspas na forma (`Lei "Áurea"`) e outro no título de um apêndice, exportado em Word e aberto no Word: o índice mostra as aspas curvas e o termo do apêndice com a página dele; depois de "Atualizar campo" no índice, continua assim;
    - uma citação longa que termina com "… etc." seguida da chamada, em ABNT: no PDF, "… etc. (Sobrenome, ano).".
49. **A janela que não para e o Painel, da R0c-12** (o passo a passo está em `documentos/estado/R0c-12.md`):
    - apagar um trabalho pelo ⋯ do Painel e achá-lo na Lixeira do Windows; "Restaurar" o devolve para Documentos › Apud (ou para a pasta dele), e ele aparece no Painel;
    - num trabalho grande, com 30 ou 40 fotos, escrever sem parar e mexer nos menus e na rolagem enquanto ele grava: a janela responde o tempo todo;
    - com 20 ou 30 trabalhos, abrir o Painel, mover um trabalho e renomear uma pasta: cada mudança aparece na hora.
50. **O colar, da R0d-2** (o passo a passo está em `documentos/estado/R0d-2.md`; vale também pelo primeiro ponto do item 42):
    - copiar no Apud um parágrafo com uma citação e uma nota e escolher Editar › Colar no mesmo trabalho, duas vezes: o parágrafo entra inteiro, com a citação e a nota; se algum dia não colar, aparece a faixa "O Apud não conseguiu colar pelo menu… Use Ctrl+V", nunca nada sem aviso;
    - no Word, "Texto com uma nota¹. Linha um" (com nota de rodapé), copiar e colar no Apud com Ctrl+Shift+V e com Editar › Colar só o texto: "Texto com uma nota. Linha um", sem o espaço; com a nota entre duas palavras, um espaço só;
    - se der, gravar o texto simples do Word pelo `testes/colar/capturar.html` (o `colado.txt`): ele diz qual caractere o Word põe no lugar da nota.
51. **O Word do marco, da R0d-1** (o passo a passo está em `documentos/estado/R0d-1.md`):
    - exportar o .docx da revista APA (`testes/artigos/revista-apa/aqui-na-rua-nao-apa.apud`): "Página 1 de 40"; a página 20 começa por "urbano de forma democrática…", a 28 por "Essa leitura se expressa na fala de Juliana Pavan…", a 33 por "que legitimam sua exclusão…", e as Referências na 34. O PDF também com 40 páginas e as mesmas primeiras linhas;
    - exportar o .docx da Univali e do `testes/exemplos/artigo-em-duas-colunas.apud`: os dois "*" dos autores em sobrescrito, também depois de Ctrl+T e F9.
52. **Os arquivos que entram, da R0d-3** (o passo a passo está em `documentos/estado/R0d-3.md`):
    - salvar no Word um texto de 5 parágrafos, um por linha, com uma nota de rodapé, como "Texto sem Formatação" (.txt), e criar um trabalho com Novo trabalho › A partir de um arquivo…: a conferência diz 5 parágrafos (mais a nota) e o trabalho tem os mesmos; se o Word gravar a nota de outro jeito, mandar o .txt;
    - exportar em Markdown um trabalho com uma tabela sem título e abrir o .md pelo mesmo caminho: a conferência lista "Rótulo da tabela (o Apud numera sozinho; sai do texto)", desmarcada como todas, e marcando a caixa não sobra um parágrafo "Tabela 1" (se ele preferir que a volta seja exata sem o clique, a outra saída está em `documentos/estado/R0d-3.md`).
53. **As telas pequenas, da R0d-4** (o passo a passo está em `documentos/estado/R0d-4.md`):
    - exportar o PDF de um trabalho para Downloads; exportar o Word do mesmo trabalho: a janela já abre em Downloads; fechar e abrir o Apud: volta para Documentos › Apud. A janela de Trazer e a de Levar das obras continuam abrindo em Documentos › Apud;
    - com o Apud aberto no Painel, copiar um .apud pelo Explorador para Documentos › Apud (e para uma pasta de dentro): ao voltar para o Apud, o trabalho aparece sozinho; entrar na pasta também mostra o que chegou;
    - na gaveta de Referências, o ⋯ da última obra da lista abre para cima, inteiro.
