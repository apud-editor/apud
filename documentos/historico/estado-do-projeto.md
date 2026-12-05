# Estado do projeto Apud (30/11/2026)

**Este documento foi dividido em 29/11/2026, porque ficou grande demais.** Aqui ficam a visão geral, as fases 0 a 3 da versão 1, as pendências e os combinados de trabalho. O estado da **versão 2** está em cinco documentos, mais os das provas:
- **claude/estado-v2-etapas-0-e-1.md:** etapa 0 (identidade visual) e etapa 1 (o mecanismo novo por dentro).
- **claude/estado-v2-etapas-1-5-e-2.md:** etapa 1.5 (citar sem parar de escrever), etapa 2 (os títulos) e o trabalho de teste.
- **claude/estado-v2-etapa-3.md:** etapa 3 (todos os elementos), partes 3a a 3d, com o panorama e a ordem das partes.
- **claude/estado-v2-etapa-3-parte-2.md** (3e e 3f) e **claude/estado-v2-etapa-3-parte-3.md** (3g e 3h).
- **claude/estado-v2-etapa-3-parte-4.md:** a 3i, citar mais leve (feita em 30/11/2026).
- **claude/prova-v2-word.md** e **claude/prova-v2-motor-referencias.md:** as duas provas pequenas (feitas em 30/11/2026).

**A ordem do que vem depois e do marco da V2 está em claude/v2-modelos-configuraveis.md** (3j, 3k, 3l, 3m, 5a e as demais). Vale sobre qualquer outro documento.

## Fase 0 (Definição): o que está pronto
- **Plano:** https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK (reescrito em 30/11/2026 com a visão atual)
- **Checklist de regras:** https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa (atualizado em 22/11/2026: linhas "Lei", "Obras do mesmo autor" e "Tabela em mais de uma página")
- **Protótipo das telas (aprovado):** https://claude.ai/artifact/42CoyDbR2cHgdTyisQdLwq. São o Painel, o Assistente, o Editor (com as referências e a prévia), as Configurações e a Exportação.
- **Perfis de norma no repositório apud-editor/apud** (na fase 0 chegaram à revisão 9 da ABNT e 8 da APA; **desde a etapa 1 da v2 viraram os modelos em modelos/, e as revisões de hoje estão neles**):
  - PR #1: perfis, conferência e documento de prova.
  - PR #2: posição do número da página, que agora depende da faculdade. Também a escolha da APA de citar todos os autores na primeira citação.
  - PR #3: tese, nota técnica, trabalho em anais, notícia e rede social. Também as escolhas de revista na APA: prenomes por extenso e cidade da editora.
- **Trabalho de teste:** o mesmo artigo em duas versões, APA para a Revista Psicologia Política e ABNT para a UNIVALI. Os dois estão montados no repositório, em testes/artigos/ (texto, referências, .apud, gabarito e diferencas.md). Os PDFs originais não estão no repositório; só servem para rever algo.
- **NBR 6023:2025:** o Francisco mandou o texto da norma em 21/11/2026 (Referencias-NBR-6023-2025.pdf, anexo da conversa da parte 5). Não está no repositório nem no projeto.

## Decisões que o protótipo registrou
- **Capa e folha de rosto:** são opcionais. Sem capa, o título vai para o topo da primeira página.
- **Dados do trabalho:** o trabalho aceita vários autores. Curso, instituição, orientador e cidade são opcionais.
- **Revistas:** título e resumo em quantos idiomas a revista pedir. Há também uma versão sem identificação, para avaliação cega.
- **Regras de revista:** entram sempre como escolha opcional, e o padrão segue a norma.
- **Deixado para depois:** o bloco de abertura da faculdade (logo e campos próprios no lugar da capa).

## Pendente na fase 0
- Mais 1 ou 2 trabalhos de teste, de outro tipo.
- Domínio alternativo e marca no INPI.

## Fase 1 (Esqueleto): concluída em 20/11/2026
**Entrega:** o caminho inteiro, do texto ao PDF, ainda só com o básico. O critério de pronto foi cumprido: um texto simples sai certo em ABNT. O Francisco testou e aprovou o merge. Instalador de referência: "Apud (teste 15)", na aba Releases.

**Decisões do Francisco:**
- Painel simples já na fase 1 (lista de trabalhos e "Novo"); o assistente completo fica na fase 3.
- Arquivos .apud na pasta Documentos\Apud, com opção de mudar depois.
- Instalador sem assinatura digital até a abertura ao público (o Windows mostra um aviso).
- Só ABNT na fase 1; a APA entra na fase 2, junto com as citações.
- Teste final com o artigo da UNIVALI (versão ABNT).
- Número da página: segue a ABNT, no canto superior direito, a 2 cm das bordas. O manual da UNIVALI não padroniza.
- Listas: Backspace num item vazio apaga o item e fica na lista; Shift+Enter sai da lista para um parágrafo novo; Enter num item vazio continua saindo da lista.
- Shift+Enter fora da lista (título ou parágrafo): vai para o parágrafo de baixo se ele estiver em branco; se não estiver, não faz nada.
- **Títulos e páginas ficam a critério da pessoa** (revisto na v2, decisão 10: desde a etapa 2, o modelo pode numerar, pôr maiúsculas e começar página nova):
  - Não há quebra de página automática, nem por tipo de trabalho. A pessoa insere a quebra de página onde quiser (Ctrl+Enter, barra "/" ou botão).
  - O Apud não põe os títulos em maiúsculas: as letras saem como a pessoa escreveu.
  - O número do título é o que a pessoa escreve no começo ("1.1 Contexto"). Sem número escrito, o título sai sem número. Substituiu o botão "Numerar", que existiu por pouco tempo.

**Partes (um PR cada):**
1. Editor com blocos e modelo do documento: **PR #4, merge feito em 20/11/2026**. Também faz o instalador sair em todo PR, para testar antes do merge, e atualizou as ações do GitHub para a versão 7 (Node.js 24).
2. Salvar e abrir .apud, salvamento automático e painel simples: **PR #5, merge feito em 20/11/2026**.
3. Conversor (blocos + perfil ABNT → Typst), prévia lado a lado e Exportar PDF: **PR #6, merge feito em 20/11/2026**. Inclui a quebra de página manual e os títulos como a pessoa escreve.

**Decisões técnicas da parte 1:**
- O modelo do documento (src/documento) é do Apud, separado do TipTap, com versão de formato.
- A lista guarda se é "em sequência": a ABNT usa alíneas nos dois casos, mas a APA numera só as listas em sequência.
- Ficam fora do editor: quebra de linha manual, citação em bloco, código, tachado, sublinhado e link.
- O editor sempre mantém um parágrafo vazio no fim do texto; o conversor ignora parágrafos vazios.

**Decisões técnicas da parte 2:**
- O .apud é texto JSON legível, com versão do arquivo e o perfil usado (perfil, versão e revisão). Para recuperar à mão, se preciso.
- As figuras (fase 3) podem exigir uma versão nova do formato. Os arquivos antigos serão convertidos ao abrir.
- A gravação fica num módulo Rust separado (src-tauri/arquivos), com testes próprios rodando no GitHub. Ela grava num temporário e troca o arquivo só no fim, nunca passa por cima de outro arquivo e só aceita nomes dentro da pasta.
- Arquivo estragado ou de versão mais nova é recusado com o motivo e nunca alterado.
- O nome do arquivo acompanha o nome do trabalho. Um nome repetido vira "(2)", e o painel mostra o nome do arquivo quando dois trabalhos têm o mesmo nome.
- Ainda não existe apagar trabalho pelo Apud nem histórico de versões. Por enquanto, apagar é pela pasta.

**Decisões técnicas da parte 3:**
- O conversor (src/conversor/typst.ts) lê as medidas do perfil; nada de norma fica no código.
- **Entrelinha como no Word:** a linha simples mede 1,15 vez a fonte, então 1,5 em Times 12 dá 20,7 pt. O conversor usa caixas de linha de 1,15 em. (A prova do Word, em 30/11/2026, confirmou que o Word dá os mesmos 20,7 pt.)
- **Visual de Word:** a pontuação não "pendura" na margem e o texto não é hifenizado.
- **Alíneas:** montadas pelo próprio Apud (a) a 1,25 cm; sub-alínea com travessão a 2,5 cm). O Apud não reescreve a pontuação das alíneas e não confere isso (a Decisão 11 tirou o verificador de norma).
- **Quebra de página:** é um bloco {"tipo": "quebra"} no .apud. Vira uma quebra "fraca" no Typst: duas seguidas não deixam página em branco.
- **Títulos:** o número digitado é separado do texto (1, 1.1, 2.3.1, aceita "1.") e vai como a numeração do título no Typst. Assim, a segunda linha fica sob a primeira letra do texto, e o número estará pronto para o sumário. Um título não fica sozinho no pé da página.
- **Regras do perfil que o Apud não aplica sozinho:** "seção primária, página nova", maiúsculas nos títulos e numeração automática. Elas ficam no abnt.txt como referência, com comentários da decisão (sem mudar a revisão). Negrito, itálico e sublinhado de cada nível continuam aplicados. (Desde a etapa 2 da v2, são aplicadas pelo modelo.)
- **Fontes:** a Times New Roman e a Arial vêm do Windows. A reserva é a Liberation Serif e a Liberation Sans, com as mesmas medidas, na pasta public/fontes, com licença OFL. Nada vem da internet.
- **Motor Typst (web) num worker**, para a digitação não travar. O instalador passou de 2 MB para 12 MB por causa do motor.
- **Prévia:** monta numa pausa de 0,7 s da digitação e só quando está aberta (começa fechada). Atalho Alt+P (fase 2).
- **Exportar:** janela "Salvar como" do Windows, aberta pela parte Rust, com gravação segura e botão "Abrir o PDF".
- **Sem capa e folha de rosto (fase 3):** o PDF começa no texto, na página 1.
- O GitHub gera um PDF de exemplo a cada mudança (Checks → Testes → Artifacts → documento-de-prova).

## Fase 2 (Citações): concluída em 21/11/2026
**Entrega:** cadastro de referências, busca pelo DOI, citação com "@" e lista final automática, em ABNT e APA. O critério de pronto foi cumprido: os dois artigos de teste saem com as citações e a lista certas nas duas normas, e cada diferença com o original está explicada em testes/artigos/*/diferencas.md. O Francisco testou cada PR no instalador e aprovou os merges.

**O que já existia (da fase 0):** src/citacoes monta as chamadas e prepara as referências; o documento de prova sai igual ao gabarito em ABNT e APA. Mas lia as citações escritas como texto ([@silva2019, p. 15]) e as referências de um arquivo de teste (referencias.yml). Na APA, os nomes das chamadas ainda vinham do CSL pelo Typst.

**Descoberto no planejamento:** o conversor de página não funcionava com o perfil APA (procura regras com nomes da ABNT, como "fonte menor"), e a APA tem regras de página que a ABNT não tem: espaço duplo, título nível 1 centralizado, níveis 4 e 5 na mesma linha do texto, listas numeradas, Referências em página nova com recuo nas linhas seguintes. Virou uma parte própria.

**Decisões já tomadas antes da fase (não reabrir):**
- O Apud monta as citações no texto com regras do próprio perfil, nas duas normas; o CSL segue só na lista de referências.
- APA: todos os autores na primeira citação, prenomes por extenso e cidade da editora são opções de revista; o padrão segue a norma.
- Números de título e quebras de página continuam manuais; o Apud não põe títulos em maiúsculas.
- Novo bloco ou marca de citação entra primeiro no modelo do Apud (src/documento), com testes de ida e volta.
- Se o formato do .apud mudar, os arquivos antigos são convertidos ao abrir; estragado ou de versão mais nova continua recusado sem ser alterado.

**Decisões do Francisco (20/11/2026):**
- **Tipos de referência:** os 10 já na fase 2 (livro, capítulo, artigo, site, lei, tese, relatório ou nota técnica, trabalho em evento, notícia e rede social).
- **Janela do "@":** além da obra, direta/indireta e página, entram autor no texto (Silva (2019)), várias obras numa citação, grifo e tradução, apud e fala sem referência.
- **Dado faltando:** o Apud monta e avisa. Usa a forma da norma quando existe ([S. l.], [s. n.], entrada pelo título, s.d. na APA); quando não existe (ano na ABNT, página na citação direta), mostra um aviso no editor, sem impedir o PDF.
- **Escolhas do autor e de revista:** já na fase 2, numa seção pequena "Escolhas do autor", só com as que mexem em citações e referências.
- **Seguem o protótipo:** gaveta lateral "Referências" (DOI no topo, "Adicionar à mão", lista já na norma, Editar); "Referências" no fim da barra de estrutura, "montada pelo Apud"; janela do "@" com busca, Indireta/Direta e Página; citação em destaque azul no editor, já escrita na norma.
- **Citação longa (bloco):** continua na fase 3, como no roteiro.
- **Lista de referências é inserida pela pessoa (20/11/2026):** a quebra de página continua manual, e a lista de referências também entra manualmente, como um bloco no texto, onde a pessoa quiser. Princípio: tudo o que aparece no PDF tem uma correspondência no editor. Isso substitui a nota do protótipo ("Referências" no fim da estrutura, "montada pelo Apud"): o bloco aparece na estrutura como os títulos. O título da lista vem no próprio bloco, com a forma da norma (REFERÊNCIAS na ABNT, Referências na APA), e muda sozinho ao trocar a norma.
- **Gaveta (parte 4, 20/11/2026):** a lista de fontes mostra um **resumo legível** (autores, ano, título, tipo, quantas vezes é citada), não a forma exata da norma; a forma exata está na prévia e no PDF. As fontes aparecem em ordem alfabética. As **escolhas do autor ficam no fim da gaveta** (na fase 3, parte 5, foram para as Configurações do trabalho).

**Partes (um PR cada):**
1. Modelo e arquivo: **PR #7, merge feito em 20/11/2026**. Testado pelo Francisco no instalador: os trabalhos da fase 1 abrem inteiros, e as citações continuam lá depois de apagar, desfazer e salvar.
2. Motor de citações e lista: **PR #8, merge feito em 20/11/2026**. O Apud monta todas as chamadas a partir do modelo, nas duas normas; o CSL só a lista; documento de prova vira .apud e gera o PDF inteiro em ABNT.
3. APA na página, troca de norma (botão ABNT | APA no editor) e o bloco "Lista de referências" inserido pela pessoa: **PR #9, merge feito em 20/11/2026**.
4. Gaveta de referências e "@" no editor, com a seção "Escolhas do autor", a citação na norma no editor, os avisos e a colagem que mantém citações: **concluída em 20/11/2026, em dois PRs, feitos com o Sonnet**.
   - **4a, PR #10:** gaveta de referências, cadastro à mão dos 10 tipos e escolhas do autor.
   - **4b, PR #11:** janela do "@", "Citar @", editar e remover citação, citação escrita na norma no editor, avisos e colagem.
   - Testado pelo Francisco no instalador de cada PR, com merge depois do "sim".
5. DOI pelo Crossref e conferência final com os dois artigos: **concluída em 21/11/2026**.
   - **5a, PR #12: merge feito em 21/11/2026.** Busca da referência pelo DOI.
   - **Pendências de teclado, PR #14: merge feito em 21/11/2026.** Alt+R abre e fecha a gaveta de Referências; Alt+P, a Prévia; o Tab fica preso na janela do "@" (dá a volta e não sai para o texto de trás).
   - **5b, PR #15: merge feito em 21/11/2026.** Continuação do PR #13, que foi fechado sem merge quando o Francisco pediu para deixar para depois.

**Decisões técnicas da parte 1:**
- Referências no formato do próprio Apud (src/documento/referencias.ts), com nomes em português; src/citacoes/hayagriva.ts converte para o Typst. As 27 obras do documento de prova estão nesse formato em testes/prova/referencias.json, e um teste confere que saem idênticas ao referencias.yml.
- A página da citação guarda só o número ("15"); o rótulo ("p.", "pp." na APA) vem do perfil. Outros localizadores guardam o rótulo ("local. 7").
- .apud versão 2: documento com "referencias" e trechos {"citacao": ...}; "ajustes" do trabalho separados por norma ({"ABNT": {...}, "APA": {...}}), para a troca de norma não perder as escolhas.
- Arquivo da versão 1 é lido normalmente e só é regravado (já na versão 2) quando o trabalho muda. Referência estragada, código repetido ou citação estragada recusam o arquivo, com o motivo. Citação de referência apagada é aceita (o motor avisa). Campos de referência desconhecidos são mantidos.
- O editor cuida só dos blocos; a tela do trabalho guarda as referências e monta o documento ao gravar.

**Decisões técnicas da parte 2:**
- src/citacoes/motor.ts monta cada citação em "pedaços" (texto, com ou sem itálico); o conversor escreve os pedaços no Typst e o editor mostra o mesmo texto. Uma marca invisível (#cite com form: none) põe a obra na lista.
- Só as obras citadas entram na lista, nos desempates por iniciais e nas letras (2020a).
- Perfis na revisão 4: "citação, rótulo de várias páginas" (ABNT p., APA pp.), "citação, traço entre páginas" (APA –), "citação, mesmo sobrenome" (APA: iniciais antes, em qualquer ano), "citação, obra sem autor, título em itálico / entre aspas" (APA, por tipo), "citação, lei: pelo título" (APA), "citação, sem data, marcador: s.d." e "rótulo das referências: REFERÊNCIAS" (ABNT).
- APA: "[ênfase adicionada]" entra logo depois do último trecho em itálico antes da citação com grifo.
- Avisos do motor (aparecem no editor desde a parte 4b): referência apagada, citação direta sem página, obra sem data na ABNT, fala sem referência vazia.
- src/perfis/norma.ts junta perfil + ajustes do trabalho + CSL; a tela do trabalho usa a norma do próprio trabalho (trabalho.perfil.perfil). (Hoje, src/modelos/norma.ts.)
- Documento de prova: o texto continua em documento-de-prova.md (forma curta das citações) e as referências em referencias.json; o referencias.yml saiu. O npm run prova gera também documento-de-prova-abnt.pdf e documento-de-prova.apud (GitHub: Checks → Testes → Artifacts → documento-de-prova).

**Decisões técnicas da parte 3:**
- O conversor lê as regras de página das duas normas (a classe Regras aceita os dois nomes: "margens, esquerda" e "margens", "família da fonte" e "fonte").
- APA: nível 1 centralizado; níveis 4 e 5 com recuo e na mesma linha do texto (junta com o parágrafo seguinte; com ponto, se a pessoa não pôs pontuação); listas numeradas só "em sequência"; número da página no cabeçalho, a 1,27 cm do topo, alinhado à margem direita.
- Perfil APA na revisão 5: "número de página, distância do topo", "listas em sequência, marcador: 1.", "listas sem sequência, marcador: •", "listas, recuo" e "sub-listas, recuo a mais". "referências, página nova" fica como referência, com comentário: não é aplicada (quebras manuais). (Aplicada desde a 3g, PR #51.)
- Bloco {"tipo": "referencias"}: .apud versão 3. Arquivo da versão 2 com citações ganha o bloco no fim ao abrir (o PDF continua igual). Sem o bloco, o PDF não tem lista (o editor avisa). Bloco sem obras citadas não mostra nada.
- Ajustes por norma: trocar a norma guarda as escolhas da anterior.
- Para a fase 3: na APA, repetir o título do trabalho no começo do texto e a página de título.

**Decisões técnicas da parte 4 (a e b):**
- **Formulário de referência** é lógica pura em src/referencias/formulario.ts (só o título é obrigatório; linhas de autor em branco somem; datas conferidas; campos que o formulário não gerencia, como o DOI, são mantidos ao editar). A tela (Gaveta, FormularioDeReferencia) só desenha.
- **Escolhas do autor** (src/referencias/escolhas.ts): só as regras do perfil com situação "escolha" e chave começando por citação, referências ou autores. ABNT tem 5, APA tem 3. O trabalho guarda em ajustes só o que difere do padrão; uma escolha é conferida contra o perfil antes de ser gravada.
- **Apagar uma fonte** pede confirmação sempre; as citações dela ficam no texto e o motor as marca como "referência apagada".
- **Janela do "@" sem regra de norma:** src/citacoes/janela.ts transforma o que a pessoa preenche numa Citacao, validada por conferirCitacao. Só recusa o que não dá para montar (sem obra, sem "quem fala", mesma obra duas vezes). Direta sem página só avisa. Abrir e salvar uma citação sem mexer devolve a mesma citação (nada se perde).
- **"@":** abre a janela no começo do parágrafo ou depois de espaço, como a barra "/"; o "@" não entra no texto ("Escrever só o @" é o escape). Clicar na citação, ou Enter com ela selecionada, edita ou remove. (Na 3i, o "@" passou a inserir na hora e a janelinha ganhou o lugar da janela cheia no caso comum: ver claude/estado-v2-etapa-3-parte-4.md.)
- **Citação na norma no editor:** src/citacoes/todas.ts monta TODAS as citações de uma vez, na ordem do texto, com o mesmo motor do PDF, depois de uma pausa de 300 ms (src/editor/citacoes.ts, CitacoesNoTexto). Refaz quando mudam texto, referências, norma ou escolhas do autor. Cada peça do editor guarda o texto num WeakMap por nó: as que não mudaram mantêm o texto até a próxima pausa. Se o motor falhar, o editor continua com "[citação]".
- **Avisos:** na citação, cor âmbar (vermelha para referência apagada) com explicação ao passar o mouse; no texto, faixa quando há citações de obras e nenhum bloco "Lista de referências", ou mais de um. Falas sem referência não contam para a lista. Nada impede o PDF.
- **Colar:** trecho com data-citacao (copiado do próprio Apud) é colado como está, com as citações; todo o resto continua como texto simples. Colar para outro programa escreve a citação na norma.
- **Testes sem navegador:** a lógica do editor é testada com EditorState do ProseMirror e com renderToStaticMarkup (arquivos .test.ts). O editor também é conferido num Chrome de verdade (Playwright, só no ambiente do Claude, sem entrar no repositório).

**Decisões da parte 5a (DOI):**
- Campo "Buscar pelo DOI" no topo da gaveta. Aceita o código puro, doi:..., https://doi.org/... e maiúsculas; guarda o DOI em minúsculas.
- A resposta do Crossref é convertida em funções puras (src/referencias/doi.ts, crossref.ts, buscaDoi.ts) e abre no formulário já preenchido, com avisos. Nada é salvo sozinho.
- **Decisões do Francisco:** tipo que o Apud não tem vira o mais parecido, com aviso; título todo em maiúsculas só gera aviso.
- Busca assíncrona, com "Buscando…", botão Cancelar e tempo limite de 15 s. Erros em linguagem simples (DOI inexistente, sem internet, serviço fora do ar, resposta estranha); DOI já cadastrado mostra a fonte que existe.
- Sem permissão nova no Tauri: o pedido é um GET simples ao Crossref. Testes sem internet, com respostas simuladas em src/referencias/crossref-exemplos/.
- Livro organizado do Crossref ("edited-book"): desde o PR #21, os organizadores entram como autores com a caixa "São os organizadores do livro" marcada.
- **E-mail de contato (resolvido no PR #23, 23/11/2026):** em vez de um e-mail fixo do projeto, cada pessoa coloca o próprio, se quiser (ver "Pendências resolvidas").

**Decisões da parte 5b (conferência com os dois artigos):**
- Os dois artigos estão em testes/artigos/ (univali-abnt e revista-apa): texto, referências, .apud, gabarito e diferencas.md. `npm run artigos` compara com o gabarito e com o original; o GitHub roda e guarda o artefato artigos-de-teste.
- **Correções achadas na conferência:** subtítulo junto do título em capítulo, artigo e notícia (ABNT); [S. l.] na revista sem cidade; entidade subordinada (só a principal na chamada e em maiúsculas na lista); desempate do primeiro autor só quando as chamadas ficariam iguais; lei sem data na chamada da APA; letras 2020a pela data completa na APA; "(2023)" sem vírgula sobrando; "pp." nos capítulos da APA; forma curta "+direta".
- **Decisões do Francisco (20 e 21/11/2026):**
  - lei na lista da APA segue o modelo do site da APA;
  - "Em" na APA (não "In"), sem opção de revista;
  - **livro organizado inteiro:** caixa "São os organizadores do livro" (campo autoresOrganizadores); sai "(org.)" na ABNT e "(Org.)" na APA, e a chamada continua pelos nomes;
  - **campo "Notas"** em todos os tipos (campo notas, texto livre como escrito): antes do "Disponível em" na ABNT, no fim na APA. Os dois campos são opcionais; o .apud continua na versão 3;
  - **onde o texto da pessoa e a norma divergem, vale a norma:** sigla igual na lista e na chamada (o que for cadastrado), sobrenome no texto (iniciais na APA quando há dois iguais), espaço duplo na APA, "[Tese de doutorado, Universidade]" na APA.
- **Conferido no texto da NBR 6023:2025 (perfil ABNT revisão 6):**
  - lei e Constituição com a epígrafe em negrito (7.11.1 e 7.11.2): BRASIL. **Lei nº 10.216…**; BRASIL. [Constituição (1988)]. **Constituição da República…** O "[Constituição (1988)]." é escrito no começo do título, e o Apud tira o negrito dele;
  - obras do mesmo autor pelo título, com os números em ordem crescente, e não pelo ano (9.1). As letras (2020a) seguem essa ordem. Na APA continua pelo ano.
- **Erro corrigido:** na ABNT, com a letra do ano, a data perdia o dia e o mês ("2025a" em vez de "30 jul. 2025a").
- **Janela do "@":** opção "Tempo do vídeo ou áudio" (1:56, 1:02:30, 1:56-2:10), guardada como localizador sem tipo; sai igual nas duas normas.
- **Ainda em aberto (anotado em diferencas.md):**
  - o Francisco completa as fontes que faltam no original (Cavalcante et al., 2024; Brasil, 2019; Brasil, 2025; Spink e Medrado, 1999) e cita as que estão na lista sem citação (lei de Itajaí, Tomalih, Lei 13.840 na APA);
  - lei publicada dentro de outra obra (Diário Oficial, vade-mécum), com o negrito na obra: o formulário não tem esse caso;
  - APA: nome do repositório da tese e o "Disoc" da nota técnica do Ipea ainda não têm campo;
  - APA: sigla apresentada na primeira citação e usada depois (opcional na norma) não é feita sozinha.

## Fase 3 (Trabalho completo): concluída em 22/11/2026, sem a parte 6
**Entrega:** blocos novos (citação longa, figura, tabela, nota de rodapé), elementos antes do texto (capa, folha de rosto, página de título, resumos em vários idiomas, dedicatória, epígrafe, agradecimentos, sumário), versão sem identificação, assistente de novo trabalho e Configurações do trabalho, tudo em ABNT e APA. O plano completo, com as decisões de cada parte, está em claude/plano-fase-3.md.

**Partes (um PR cada), todas com merge em 22/11/2026:**
1. Modelo e .apud versão 4: **PR #16**.
2. Blocos novos no PDF: **PR #17** (perfis na revisão 7).
3. Blocos novos no editor: **PR #18** (inclui a correção da largura de 100% da figura, achada pelo Francisco).
4. Elementos antes do texto e sumário no PDF: **PR #19** (perfis na revisão 8).
5. Assistente, Configurações e "Abertura do trabalho": **PR #20**. As Escolhas do autor saíram da gaveta para as Configurações.
6. Conferência com trabalhos reais: **pulada por decisão do Francisco (22/11/2026).**

**O que isso deixa em aberto:**
- O critério de pronto ("um trabalho real escrito do início ao fim no Apud, que sai certo em PDF") só foi verificado com o documento de prova, com os dois artigos de teste e com um trabalho feito pela tela no ambiente do Claude. Não houve conferência com um trabalho real do Francisco com capa, sumário, figura e tabela.
- Cabeçalho com título curto e nota do autor (APA profissional) esperavam dados ainda não coletados (**feitos na 3h da v2, PRs #53 e #54**).

**Para a versão 2 (fora da fase 3):** listas de figuras e tabelas, apêndices, anexos e glossário (feitos na 3g); exportação em Word (etapa 6); frente e verso (na 3k); referência cruzada automática (feita na 3g); juntar células da tabela (feito na 3f); bloco de abertura da faculdade (3k). **O verificador de norma saiu do plano pela Decisão 11:** o Apud não confere a pontuação das alíneas nem outras regras que a pessoa escreve.

## Pendências resolvidas (depois da fase 3)
- **PR #21 (Sonnet), merge feito em 22/11/2026:**
  - Crossref "edited-book": a caixa "São os organizadores do livro" vem marcada.
  - Aviso de fonte faltando também para a Arial (src/telas/fonte.ts).
  - Aviso de número de título fora de ordem na barra Estrutura (avisosDeNumeracao em src/documento/estrutura.ts). Um engano gera um aviso só, e título sem número é ignorado.
- **PR #22 (Opus), merge feito em 22/11/2026:**
  - **Tabela em mais de uma página (IBGE, 8.3), ABNT, perfil na revisão 9:**
    - em cada página, o número, o título e o cabeçalho se repetem;
    - abaixo do título vai "(continua)", "(continuação)" ou "(conclusão)";
    - o fio de baixo, a fonte e as notas só aparecem na última página;
    - a posição das indicações (à direita) é padrão da faculdade;
    - técnica: o título vai numa linha do cabeçalho que se repete; duas marcas (primeira e última linha do corpo) dizem em que página da tabela se está; o fio do fim é a borda da última linha, fechada por uma linha vazia de altura zero, porque o Typst repete no pé de cada página o fio da borda da tabela.
  - **"?." e "!." na lista de referências:** o ponto depois de título terminado em "?" ou "!" sai, nas duas normas.
    - técnica: PONTUACAO_DA_LISTA em typst.ts, uma regra de texto mais uma regra de bloco que percorre a referência;
    - o script de prova faz o mesmo no HTML do gabarito (semPontoDobradoNoHtml);
    - o gabarito dos artigos mudou em três referências.
  - **Endereços da lista:** o hífen da quebra de linha não se repete (show link: set text(lang: "en"), só dentro da lista).
  - **A prévia acompanha o cursor:**
    - o conversor põe marcas por bloco só na prévia (marcarBlocos), e o PDF sai idêntico;
    - o worker monta e consulta as posições na mesma montagem (runWithWorld);
    - a prévia rola até o bloco do cursor quando ele não está à vista (src/telas/acompanhar.ts).
  - **Checklist de regras:** linhas "Lei", "Obras do mesmo autor" e "Tabela em mais de uma página".
- **PR #23 (Sonnet), merge feito em 23/11/2026: e-mail para o Crossref.**
  - Cada pessoa coloca o próprio e-mail, se quiser: item "E-mail para o Crossref (opcional)" na gaveta de Referências, abaixo de "Buscar pelo DOI". Substitui a ideia de um e-mail fixo do projeto (EMAIL_DE_CONTATO saiu de buscaDoi.ts).
  - O e-mail fica só no computador (localStorage, chave apud:email-do-crossref), nunca vai para o .apud e só sai com a busca pelo DOI (parâmetro mailto do Crossref). Sem e-mail, a busca funciona do mesmo jeito, só um pouco mais lenta.
  - E-mail incompleto não é guardado, com aviso; "Apagar" remove.
  - Técnica: src/referencias/contato.ts (emailValido, lerEmailDeContato, gravarEmailDeContato) e componente EmailDoCrossref em Gaveta.tsx; testes em contato.test.ts (652 testes no total).
- **PR #41 (Opus), merge feito em 28/11/2026: Exportar PDF com "?" no nome do trabalho** (achado em 25/11/2026).
  - O problema: no Windows, `?` e `*` na janela "Salvar como" viram filtro de busca, e o PDF do trabalho "Onde fica o sujeito?" não era gravado, sem erro.
  - A correção: `nomeSemCaracteresProibidos` e `nomeDoPdf` (src/arquivos/armazenamento.ts) tiram os caracteres proibidos do nome sugerido ("Onde fica o sujeito.pdf"; "???" vira "Trabalho sem título.pdf"); o Rust faz o mesmo em `exportar_pdf` (segunda proteção). O nome do trabalho dentro do Apud continua com o "?".
- **Arrumação dos documentos (30/11/2026, depois das provas):** v2-decisoes.md (topo apontando para o plano, cópias das decisões 24, 25, 32 e 33, a Decisão 7 anotada, a "Ordem de construção" virou o registro das partes feitas, a "v2.1" saiu, a 3i em "Em aberto" e em "A testar no Windows"), estado-v2-etapa-3.md, estado-v2-etapa-3-parte-3.md, plano-v2-etapa-3.md, v2-identidade-visual.md e v2-prototipo-guia.md atualizados.

## Pendências que continuam
- **Erro conhecido, a corrigir na 3j-1:** tamanho da citação longa na APA não muda (detalhes em claude/pendencias.md).
- Ficam também os itens "em aberto" da parte 5b e da fase 3 acima, e a fase 0 (mais trabalhos de teste, domínio e marca no INPI).
- **A testar no Windows (Francisco), das etapas recentes da v2:** a lista está em "Em aberto" de claude/v2-decisoes.md (da 3c-2 à 3i). Mais recente: a **3i** (PR #56: a janelinha da citação, "+ Outra obra" e ";", `@silva` com a página junto, ", 15" depois da citação com Ctrl+Z, Inserir › Lista de referências).
- **A conferir no Word (Francisco):** os dois .docx da prova do Word, com a lista de 8 itens de claude/prova-v2-word.md.

## Versão 2 (em andamento desde 23/11/2026)
O planejamento está em claude/v2-decisoes.md, claude/v2-identidade-visual.md e claude/v2-prototipo-guia.md (protótipo aprovado: https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN). A ordem das partes, o marco e as decisões a partir da 24 estão em claude/v2-modelos-configuraveis.md. A v2 evolui o mesmo projeto, peça por peça, com os testes da v1 protegendo o que funciona. O que cada etapa entregou está nos documentos listados no começo deste.

**Resumo (30/11/2026):**
- **Etapa 0** (identidade visual, Sonnet): feita em 23/11/2026, PRs #24 a #26.
- **Etapa 1** (mecanismo novo por dentro, Opus): feita em 24/11/2026, PRs #27 a #31 (.apud versão 5).
- **Etapa 1.5** (citar sem parar de escrever, Sonnet): feita em 24/11/2026, PRs #32 e #33.
- **Etapa 2** (os títulos, Opus e Sonnet): feita em 24/11/2026, PRs #34 a #38 (.apud versão 6).
- **Etapa 3** (todos os elementos): 3a a 3i feitas (PRs #39 a #56; .apud versão 13; 21 casos no gabarito do código; 1300 testes). O frente e verso saiu da etapa 3 e vai para a 3k.
- **As duas provas pequenas (Opus): feitas em 30/11/2026, sem mudar o código.**
- **Depois das provas, pela ordem de claude/v2-modelos-configuraveis.md:** 3j (Abertura completa; prompt em claude/prompt-v2-etapa-3j.md), 3k (página e numeração), 3l (tabelas), 3m (escrever com fluidez), 5a (motor de referências fora do Typst), 4a e 4b (modelos), 5c a 5f (referências), os sistemas numérico e de notas, 6 (Word), colar do Word, Polimento e o marco.

**As provas pequenas (30/11/2026, Opus; claude/prova-v2-word.md e claude/prova-v2-motor-referencias.md).** Duas provas responderam às duas apostas do plano que podiam derrubá-lo, com scripts descartáveis fora do repositório. O código, os modelos e o .apud não mudaram.
- **Word:** os casos difíceis cabem num .docx feito pela biblioteca `docx` do npm (MIT): título na mesma linha, recuo das referências, nota com filete, romanos com a folha que conta e não mostra, e frente e verso. Duas linhas do formato o Apud acrescenta sozinho. A biblioteca calcula as páginas como o Word, e o sumário sai já com os números. A entrelinha calculada é a mesma do Apud (20,7 pt na 1,5). Só o "(continua)" da tabela longa não existe no Word: sai simplificado, com aviso. A etapa 6 é média. O Francisco ainda confere os dois .docx no Word de verdade.
- **Motor de referências:** o hayagriva fora do Typst dá as 145 referências dos três trabalhos de teste iguais às de hoje. O citeproc-js (o do Zotero) dá 143 iguais e 2 com aspas tipográficas, depois de três ajustes nos estilos do Apud. Com estilos reais do Zotero, o citeproc-js é muito melhor (3% de referências com defeito visível, contra 20% no hayagriva) e acerta sozinho a ordem com acentos, os números e as letras 2020a e 2020b da ABNT 6023:2025. Os termos em pt-BR estão completos; notas, "Ibid." e numérico saem certos; MLA, Chicago, Vancouver e IEEE saem bem.
- **Escolha do Francisco (30/11/2026):** o motor é o **citeproc-js pela licença CPAL**, com uma linha de crédito ao citeproc-js na tela de início toda vez que o Apud abre. A licença do próprio Apud continua livre para decidir depois. O plano foi atualizado (decisões 9 a 17 e 33 de claude/v2-modelos-configuraveis.md), sem mudar a ordem das partes.

## Combinados de trabalho
- **Instruções:** ficam em claude/instrucoes-de-trabalho.md.
- **Merge:** o Claude faz o merge dos PRs, mas sempre pergunta antes.
- **Onde o texto e a norma divergem, vale a norma** (Francisco, 21/11/2026).
- **Decisões de UX/UI lembram as referências do Francisco** (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero; claude/v2-ux-referencias.md).
