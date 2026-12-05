# Instruções de trabalho: Apud

**Esta é a porta de entrada do projeto.** Toda conversa começa por aqui. A seção "Mapa dos documentos" diz o que ler, em que ordem e o que vale quando dois documentos discordam.

**Desde 05/12/2026, o plano e as pendências moram no repositório** (`documentos/plano-v2.md` e `documentos/pendencias.md`, no `main` de apud-editor/apud), junto com o registro de cada parte (`documentos/estado/`). Cada PR os atualiza no mesmo PR do código. No Projeto ficam esta porta de entrada, os prompts e os documentos de consulta e históricos. Os antigos claude/v2-modelos-configuraveis.md e claude/pendencias.md do Projeto viraram só um aviso.

## O projeto
- **Apud:** editor de texto acadêmico. O conteúdo fica separado da formatação, e o modelo do trabalho aplica a norma sozinho.
- **Objetivo (Francisco, 29/11/2026):** ser útil para o máximo possível de pessoas do meio acadêmico. Qualquer pessoa, de qualquer área, escreve e entrega no formato exigido (a norma pura ou a variação da faculdade ou da revista), em PDF e em Word.
- **Formato:** programa de computador feito com Tauri, com o Windows como primeiro sistema. A versão para Mac é uma conversa própria, depois da V2.
- **Normas:**
  - vêm prontos os modelos Em branco, ABNT (NBR 14724:2024, NBR 6023:2025, NBR 10520:2023 e demais) e APA 7ª edição;
  - a V2 acrescenta Vancouver e IEEE e deixa espaço para MLA e Chicago depois dela;
  - qualquer modelo pode herdar de outro e mudar só o que precisa (faculdade, revista, a própria pessoa);
  - as referências usam estilos CSL do Zotero, montados pelo citeproc-js (o processador do Zotero), pela licença CPAL (escolha do Francisco, 30/11/2026). **Desde a 5a (01/12/2026), o citeproc-js monta a lista fora do Typst**, num worker, e o crédito dele aparece na tela de início;
  - **desde a 5a-3 (01/12/2026), as regras de citação e referência são uma lista só, a mesma para todas as normas**, lida pelo valor (o Em branco dá o valor neutro);
  - **desde a 4a-3 (01/12/2026), um modelo pode usar o estilo CSL de uma revista, importado do Zotero** (com o estilo "pai", se for dependente), guardado no modelo e no trabalho. Num estilo importado, a citação no texto vem do estilo (o citeproc-js), e o Apud acrescenta o que é dele (apud, grifo nosso, tradução nossa, fala de participante, o localizador). A tela de importar é da 4b;
  - **desde a 4a-4 (01/12/2026):**
    - quando o modelo de um trabalho muda, o Apud sabe dizer o que mudou, valor a valor, e aplica só o que a pessoa aceita, lembrando o que ela recusou;
    - um modelo pode trazer a logo e os dados da instituição;
    - o arquivo de modelo (`.apudmodelo`) se manda a outra pessoa com os modelos de onde ele vem, e se importa com conferência.

    As telas são da 4b.
  - **desde a 5c-1 (02/12/2026), por dentro** (as telas são da 5c-2):
    - a citação com o autor no texto guarda a forma do autor ("nome completo" ou "só o ano"), e o cadastro, o nome pelo qual a pessoa é conhecida;
    - a ABNT segue a NBR 10520:2023 (6.1.5) com autores de mesmo sobrenome: "Segundo O. Barbosa (1958)" e, com as iniciais iguais, os prenomes por extenso;
    - as regras da lista que só valiam no estilo da ABNT do Apud e tinham uma igual entre as mudanças por cima (os prenomes, o sobrenome, "Disponível em", "Acesso em", os meses) viraram uma só, a `estilo, …`, que vale em qualquer estilo;
    - as Escolhas do autor são parte da lista única de regras;
    - entraram o nome curto da revista, a forma da própria lista (fonte, tamanho, alinhamento), a ordem do mesmo autor pela data também na lista da ABNT, a instituição em partes (jurisdição e sigla), a lei publicada dentro de outra obra e o repositório da tese.
  - **desde a 5c-2 (02/12/2026), as telas da 5c:**
    - a linha "Como entra no texto" na janelinha da citação e na janela de citar (as formas escritas com o nome da própria obra) e o `-@silva` no "@" para só o ano;
    - o formulário da referência com o "+" junto do campo (nome conhecido, sigla e jurisdição, nome abreviado da revista, repositório da tese e a lei publicada dentro de outra obra);
    - as regras novas nas Escolhas do autor e no Editor de modelo, com as notas ("neste estilo não muda nada", o aviso da ordem "pela data" sem o dia e o mês, a sigla) e a forma da lista (fonte, tamanho, alinhamento) no painel;
    - a ABNT (revisão 23) escreve o sobrenome entre parênteses como escolha ("maiúsculas e minúsculas", NBR 10520:2023, ou "maiúsculas", como até 2022), e o motor só põe maiúsculas entre parênteses, como a NBR 10520:2002 pedia. Nenhum PDF mudou.
  - **desde a 5d (02/12/2026), editar à mão citações e referências** (a 5d está feita):
    - **5d-1a, as citações, por dentro (PR #94):**
      - o texto livre antes e depois de cada obra da citação ("cf.", "grifos no original");
      - a obra original do apud como obra cadastrada (e, por escolha, na lista);
      - a citação escrita à mão, que vale por cima do montado e avisa quando o montado muda;
    - **5d-1b, a lista, por dentro (PR #95):**
      - as obras que entram na lista sem citação: "nas referências" ou "consultada", esta numa lista separada, "Obras consultadas";
      - a lista ao fim de cada capítulo, uma regra do trabalho;
      - a referência escrita à mão e a movida, guardadas no bloco da lista;
    - **5d-2, as telas (PR #96):**
      - o "+ texto antes e depois" e o "Escrever à mão" na citação, e a obra original cadastrada na janela de citar;
      - **a lista de referências como texto no bloco do editor**, igual à do PDF; clicar numa referência abre a janelinha dela (escrever à mão, mover, voltar ao automático);
      - as marcas "adicionar nas referências" e "marcar como consultada" na gaveta e no formulário da obra;
      - as linhas `listas` e `título das obras consultadas` no painel, "Inserir as listas que faltam" e os avisos por capítulo;
    - **5d-3, a ordem das referências (PR #97; pedido do Francisco depois da 5d-2):**
      - a ordem da lista é a regra Lista de referências › `ordem` (como o estilo manda, alfabética, pelo ano), e o mesmo autor e ano segue sempre as letras 2020a e 2020b das citações;
      - só a referência escrita à mão se move, e ela entra no lugar pelo próprio texto; o aviso "letra do ano";
    - o .apud está na versão 28 (na 5d), e o `.apudmodelo`, na 7.
  - **desde a 5e (02/12/2026), a biblioteca de referências da pessoa e o cadastro** (a 5e está feita; PRs #98, #99, #101, #102 e #103):
    - **5e-1 (PR #98), por dentro:** a biblioteca da pessoa, um arquivo só (`Documentos\Apud\Biblioteca.apudbiblioteca`, versão 1). **As obras continuam morando dentro de cada trabalho** (o trabalho abre igual em outro computador), e cada obra se liga à da biblioteca pelo código (.apud na versão 29). Quando a mesma obra muda, muda a biblioteca, e os outros trabalhos perguntam ao abrir ("as obras mudaram");
    - **5e-2 (PR #99):** a gaveta com as abas "Neste trabalho" e "Biblioteca", a faixa e a janela "as obras mudaram", a biblioteca indisponível com "Refazer";
    - **5e-3 (PR #101):** a referência pronta no pé do formulário, o sinal dos campos vazios (faixa âmbar), a dica "este modelo não mostra este dado" e o cartão ao passar o mouse na citação;
    - **5e-4 (PR #102):** "+ Capítulo" no livro, a ordem da gaveta, o "2020a" na gaveta, "Hoje" na data de acesso, "Passar para minúsculas", o nome abreviado da revista pelo DOI e as obras mais citadas primeiro no "@";
    - **5e-5 (PR #103):** a aba **Biblioteca** no Painel (ver, buscar, editar, cadastrar e apagar a obra que nenhum trabalho usa) e **"Fonte da obra…"** na figura e na tabela (a fonte ligada a uma obra, com a página e "Adaptado de"); a lista dos tipos de obra para a 5f está em claude/v2-tipos-de-obra-5f.md.
  - **desde o PR #104 (03/12/2026), apagar um modelo que serve de base** (pedido do Francisco): os modelos da pessoa que vêm do apagado **passam a valer sozinhos**, com tudo o que herdavam, e dão o mesmo PDF (`src/modelos/soltar.ts`, conferido antes de gravar). No mesmo PR: o modelo feito a partir do Em branco abre no Editor de modelo, e a janela "Novo modelo" tem "Criar e editar" e "Só criar". O registro está em claude/estado-v2-apagar-modelo-base.md. O `.apudmodelo` continua na 7, e o .apud na 29.
  - **desde o PR #105 (03/12/2026), o colar dentro de tabela** (feito noutra conversa; conferido no `main` em 05/12/2026, commit 38ec8ef): texto comum com Tab não vira mais planilha dentro de uma célula; só o que traz uma tabela no HTML copiado (Excel, Calc, Word, Google Docs) preenche várias células. Nada mudou no .apud, no PDF nem no Word; o registro está em documentos/pendencias.md.
  - **decisão 38 (03/12/2026), o manual da Univali contra o criador de modelos:** o Francisco aprovou nove itens, um na 5f (o bloco "Referência da obra") e oito na 3n (a folha de aprovação da faculdade, o subtítulo, a banca e o artigo em ABNT na 3n-1; a maiúscula do apêndice e do anexo e os nomes das ilustrações na 3n-2; o hífen na subalínea e a epígrafe no começo de um capítulo na 3n-4). Está no plano (documentos/plano-v2.md, decisão 38) e, com o detalhe de cada item, em claude/v2-manual-univali.md.
  - **desde a 5f-1a (05/12/2026; PR #106; documentos/estado/5f-1a.md), os campos e os papéis novos das obras, por dentro:** o tradutor e o ilustrador, a obra original, ISBN, ISSN, idioma, resumo, volume, número de volumes e de páginas, a coleção do livro, a chave legível (`freud2011`) e o que vier de fora sem lugar (`semForma`); o autor do livro no capítulo sem "(org.)" (`container-author`); a marca "fora da lista" (fora das letras 2020a e 2020b); a regra "citação, data da obra original" (APA: "(Freud, 1930/2011)"). O .apud na versão 30, a biblioteca na 2; Em branco 17, ABNT 27, APA 23. As telas são da 5f-4.
  - **desde a 5f-1b e a 5f-2 (05/12/2026; PRs #108 a #112; documentos/estado/5f-1b-1.md a 5f-2c.md), por dentro** (as telas são da 5f-4):
    - **5f-1b (PRs #108 e #109):** os 14 tipos novos de obra (26 ao todo), um tipo por item com a escolha dentro (por exemplo, filme ou vídeo), os papéis de cada tipo e a referência genérica (autor, título, data e o texto pronto). Em dúvida, segue-se a norma mais recente (Francisco, 05/12/2026);
    - **5f-2a (PR #110):** trazer e levar CSL-JSON, sem perder nada de Apud para Apud, e trazer para a biblioteca sem duplicar (mostra as que já estavam);
    - **5f-2b (PR #111):** trazer e levar BibTeX e RIS, pela citation-js (licença MIT);
    - **5f-2c (PR #112):** a busca pelo ISBN (BrasilAPI e, se falhar, Open Library) e pelo título (Crossref, até 10 para escolher);
    - o .apud na versão 32, a biblioteca na 4; Em branco 17, ABNT 29, APA 25.
  - **desde a 5f-3 (05/12/2026; PRs #113 e #114; documentos/estado/5f-3a.md e 5f-3b.md), o bloco "Referência da obra" para a resenha e o fichamento** (decisão 38):
    - **5f-3a (PR #113), por dentro:** o bloco aponta sempre para uma obra cadastrada (o que não tem cadastro completo é uma referência genérica); a referência é montada pelo mesmo processador da lista, na forma dela; por padrão a obra fica só no bloco, fora da lista e das letras 2020a e 2020b, e a marca "também na lista" a põe na lista no lugar do bloco; a referência se escreve à mão, como na lista. O .apud na versão 33;
    - **5f-3b (PR #114), a tela:** inserir pelo menu Inserir e pelo "/" (janelinha com busca da obra), o bloco mostra só a referência montada, a janelinha do bloco (trocar a obra, "também na lista de referências", escrever à mão, voltar ao automático), o aviso da obra apagada e a confirmação de apagar na gaveta. No mesmo PR, corrigiu-se um travamento ao abrir um trabalho no navegador (uma função de TelaDoTrabalho.tsx chamava a si mesma).
- **Próximo passo:** a **5f-4, as telas dos tipos de obra, dos campos novos, de trazer e levar, do ISBN e do título, do colar no "@" e da marca "fora da lista"** (Sonnet; é a parte que mexe também na decisão de como importar BibTeX e RIS com o citation-js carregado só quando preciso, e na linha de créditos em Sobre.tsx). O prompt da 5f é claude/prompt-v2-etapa-5f.md; o andamento e a divisão (5f-1a, 5f-1b, 5f-2 e 5f-3 feitas; 5f-4 com as telas e 5f-5 com o PDF arrastado) estão no item 13 de documentos/plano-v2.md, e o que cada parte deixou, em documentos/pendencias.md. Depois da 5f vêm a 5g (citar pelo nome) e os Sistemas, e a 3n antes do Word (ver o plano).
- **Comparação com outros programas (02/12/2026):** o Claude comparou o Apud com o Mettzer, o FastFormat (visto por dentro, na conta do Francisco), o SciSpace, o Essayist, o Overleaf, o LyX e os editores visuais de Typst. **O Francisco adotou 40 ideias** (decisão 37 de documentos/plano-v2.md): a parte nova **3n**, entre os Sistemas e o Word, e acréscimos na 5c-2, na 5d, na 5e, na 5f, nos Sistemas, na 6, no item 16 e no Polimento. O detalhe está em claude/v2-ideias-do-fastformat.md (as ideias 3, 5, 6, 7, 24, 27, 31, 32 e 33 e a lista da 8 já estão feitas; por dentro, também a 29, a 30 e a 34, na 5f-1a).
- **Marca (01/12/2026):** o kit v2 foi aprovado: o **favo de parágrafo** com a **abelha** (o ponto) e o nome **"apud"** em Outfit Medium. Tudo está em claude/v2-marca-revisao.md. **A marca nova está no app desde a parte 0d** (decisão 36), feita entre a 4a e a 4b em 01/12/2026: o favo, o logotipo, os ícones e a animação do mouse na 0d-1 (PR #76), e a abelha na interface (carregando, "Salvo" e telas vazias) na 0d-2 (PR #77). O registro está em claude/estado-v2-etapa-0d.md. **O voo da abelha da citação à lista** (em aberto) ficou para o Polimento (escolha do Francisco, 02/12/2026); a lista como texto no editor, que ele pedia, existe desde a 5d-2.
- **Plano do projeto (o mapa geral):** https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK. Foi reescrito em 30/11/2026 e traz o objetivo, os princípios, o que existe, a V2, o depois da V2 e o caminho até abrir ao público.
- **Checklist de regras das normas:** https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa
- **Guia visual da v2:** o protótipo aprovado em 23/11/2026, https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN. É um **guia, não um molde**: antes de fazer ou mexer em qualquer tela da v2, o Claude abre o protótipo e segue a proposta visual dele, com liberdade para pequenas alterações. O que o Claude pode decidir sozinho e o que precisa perguntar está em claude/v2-prototipo-guia.md. **O logo, o ícone e a animação do protótipo são os antigos:** desde a 0d, valem os do kit v2 (claude/v2-identidade-visual.md).
- **Referências de UX/UI (Francisco, 30/11/2026):** iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero. Em toda decisão nova de UX/UI, o Claude lembra delas e diz, ao propor, o que tomou de cada uma. O guia e o lugar de cada ideia no plano estão em claude/v2-ux-referencias.md. **Evitar avisos e linhas de explicação onde não são necessários** (Francisco, 02/12/2026: "tem muitos avisos já no app").
- **Testes:** o GitHub Actions monta o instalador para Windows a cada PR. Para ajustes visuais, há uma prévia que abre no navegador. **O Claude também confere cada tela nova num Chrome de verdade** (nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido, sem erros no console); nenhum teste automático renderiza a tela do trabalho inteira, então essa conferência é a que pega travamentos.

## Mapa dos documentos (05/12/2026, com o plano e as pendências no repositório)
**Ordem de leitura numa conversa nova:**
1. este documento;
2. **documentos/plano-v2.md, no repositório** (o plano da V2; clonar apud-editor/apud ou lê-lo no GitHub);
3. o prompt da parte em que se vai trabalhar;
4. **documentos/pendencias.md, no repositório**, e o registro da última parte, em documentos/estado/;
5. o resto, conforme o mapa abaixo.

| Documento | O que manda |
| --- | --- |
| claude/instrucoes-de-trabalho.md | Como o trabalho é feito, este mapa e os termos fixos |
| Plano do projeto (Claude Doc, link acima) | O mapa geral, para o Francisco: objetivo, princípios, V2, depois da V2 |
| **documentos/plano-v2.md (no repositório)** | **A ordem da V2, o marco e o que vem depois**, os princípios e as decisões dos modelos, das referências, do Word, da marca nova, das ideias vindas do FastFormat (decisão 37) e do manual da Univali (decisão 38), com o andamento de cada parte. **Desde 05/12/2026 mora no repositório** (antes, claude/v2-modelos-configuraveis.md, que no Projeto virou só um aviso). A 5f-1a, a 5f-1b, a 5f-2 e a 5f-3 estão marcadas como feitas (item 13) |
| **documentos/pendencias.md (no repositório)** | Correções combinadas que ainda não viraram PR e o que cada parte deixou, com o que o Francisco confere no Windows. **Desde 05/12/2026 mora no repositório** (antes, claude/pendencias.md, que no Projeto virou só um aviso). Tem um "Deixado pela …" para cada parte da 5f |
| **documentos/estado/ (no repositório)** | **O registro de cada parte, desde a 5f-1a** (documentos/estado/5f-1a.md a 5f-3b.md): as escolhas do Francisco, o que entrou, os números, o que ele confere no Windows e o que ficou. Escrito no mesmo PR do código |
| **claude/v2-ideias-do-fastformat.md** | **As ideias adotadas em 02/12/2026 (decisão 37):** para cada uma, o que o Apud já tem (conferido no código), o que falta, em que parte entra e qual modelo pede, e as perguntas para o começo de cada parte. Toda parte que recebe uma ideia lê este documento. **Feitas até agora:** a 3 (5c-2); a 24, a 31 e a 32 (5d); a 5, a 6, a 7, a 27 e a 33 (5e; da 33, só o sinal dos campos vazios) e a lista da 8 (5e); **por dentro, a 29, a 30 e a 34 (5f-1a; o documento ainda não as marca)**. **Da 8, a escolha dos 14 tipos é de 05/12/2026** |
| **claude/v2-tipos-de-obra-5f.md** | **A lista dos tipos de obra da 5f** (ideia 8): os 10 do Apud contra a NBR 6023:2025, o FastFormat, o Mettzer e o Zotero. **O Francisco escolheu o grupo A inteiro, os 14, em 05/12/2026;** entraram, por dentro, na 5f-1b. O grupo B fica para depois da V2 |
| **claude/v2-manual-univali.md** | **A decisão 38 (03/12/2026):** o manual da Univali contra o criador de modelos, os nove itens aprovados e a parte de cada um (um na 5f, feito na 5f-3; oito na 3n), o que fica de fora, o que se confere e o modelo da Univali para referência |
| claude/v2-concorrentes.md e claude/v2-fastformat-o-que-se-altera.md | **Consulta:** a comparação com os outros programas (o Mettzer, o FastFormat, o SciSpace, o Essayist, o Overleaf, o LyX, os editores visuais de Typst) e o inventário do FastFormat por dentro, de onde vieram as ideias da decisão 37 |
| claude/v2-paridade-entre-as-normas.md | A paridade entre as normas (decisão 24) |
| claude/v2-decisoes.md | As decisões 1 a 23 da V2, cópias curtas da 24, 25, 32 e 33 e o registro das partes feitas (etapas 0 a 3i). **A decisão 22 (a folha que separa os apêndices e os anexos não entra) foi revista pela decisão 37:** a folha entra, como escolha, na 3n-1 |
| claude/v2-identidade-visual.md e claude/v2-prototipo-guia.md | O visual e o uso do protótipo. **O logo, o ícone e as animações do app são os da 0d** (decisões 3, 4, 5 e 5b de v2-identidade-visual.md); os do protótipo são os antigos |
| **claude/v2-marca-revisao.md** | **A marca nova (kit v2, 01/12/2026):** o favo de parágrafo, a abelha, o nome "apud", as cores por fundo, o movimento "o parágrafo se escreve", os arquivos, os geradores e onde cada peça entrou no plano. Foi a fonte da 0d e continua valendo para toda peça nova da marca |
| claude/v2-ux-referencias.md | As referências de UX/UI (decisão 32) e onde cada ideia de UX entrou no plano |
| **claude/estado-v2-etapa-0d.md** | **O que a 0d entregou** (0d-1, PR #76; 0d-2, PR #77): a marca nova no app, as escolhas do Francisco, os nomes (`Logo`, `Simbolo`, `Escrevendo`, `FavoApagado`, o ponto do Salvo), o que foi conferido e os limites (a animação do mouse não anima no Mac) |
| claude/estado-v2-etapa-4-parte-2.md | **O registro da 4b, feita em 01/12/2026 (8 PRs, #82 a #91):** as escolhas do Francisco, o catálogo de estilos do Zotero medido e o que cada parte entregou (4b-1, PR #82: a galeria, "Salvar como modelo" e o seletor de modelo; 4b-2, PR #83: as pastas; 4b-3, PR #84: mandar e importar o `.apudmodelo` e "o modelo mudou"; 4b-4, PR #85: o estilo de uma revista, com o catálogo; 4b-5, PR #88: "Personalizar…"; 4b-6a, PR #89: o Editor de modelo; 4b-6b, PR #90: citações e referências no Editor de modelo; 4b-6c, PR #91: a instituição, a logo e a capa do modelo, e a logo guardada no trabalho) |
| **claude/estado-v2-etapa-5-parte-2.md** | **O registro da 5c, inteira (02/12/2026):** as escolhas do Francisco, o que a 5c-1 entregou (PR #92, por dentro), o que a 5c-2 entregou (PR #93, as telas e a ABNT 23), os nomes e o que o Francisco confere no Windows |
| **claude/estado-v2-etapa-5-parte-3.md** | **O registro da 5d, inteira (02/12/2026):** as escolhas do Francisco, o que a 5d-1a (PR #94), a 5d-1b (PR #95), a 5d-2 (PR #96) e a 5d-3 (PR #97) entregaram, os nomes, o que foi conferido, o que o Francisco confere no Windows e o que a 5d deixou para a 5e |
| **claude/estado-v2-etapa-5e-5.md** | **O fechamento da 5e (02/12/2026):** o índice dos registros da 5e e o que a 5e-5 entregou (PR #103: a aba Biblioteca e a fonte da obra), as escolhas do Francisco, os números, o que ele confere no Windows e o que a 5e deixou (**copiado para as pendências em 05/12/2026**) |
| **claude/estado-v2-etapa-5-parte-4.md, estado-v2-etapa-5e-2.md, estado-v2-etapa-5e-3.md e estado-v2-etapa-5e-4.md** | **Os registros da 5e, um por parte** (5e-1, PR #98, com as escolhas do Francisco do começo da 5e, as contas da biblioteca em `src/biblioteca` e o arquivo; 5e-2, PR #99; 5e-3, PR #101; 5e-4, PR #102, com as duas pendências postas na 5f, feitas na 5f-1a). Não foram copiados para um documento só: o índice está em estado-v2-etapa-5e-5.md |
| **claude/estado-v2-apagar-modelo-base.md** | **O registro do PR #104 (03/12/2026):** apagar um modelo que serve de base (o de baixo passa a valer sozinho, `src/modelos/soltar.ts`), o Em branco no Editor de modelo e o "Criar e editar"; as escolhas do Francisco, os números, o que ele confere no Windows e o que ficou |
| **claude/prompt-v2-etapa-5f.md** | **O prompt da 5f, trazer e levar referências** (as escolhas do Francisco de 05/12/2026, a divisão, os tipos de obra, os campos e papéis novos, importar CSL-JSON, BibTeX, RIS e ISBN, levar, as duas pendências da 5e-4 e o bloco "Referência da obra"). Opus por dentro, Sonnet nas telas. **A 5f-1a, a 5f-1b, a 5f-2 e a 5f-3 já foram feitas: o andamento está no item 13 do plano, e o que elas fecharam não se faz de novo** |
| claude/prompt-v2-servico-de-documentos-5f.md | O prompt histórico do serviço de documentos que antecedeu a 5f (feito em 05/12/2026; o último: desde então, a documentação vai no mesmo PR do código) |
| claude/prompt-v2-etapa-5e.md, -5e-4.md | Os prompts históricos da 5e (feita): a 5e inteira (as regras que valem e os limites do ambiente, que a 5f também segue) e a 5e-4. Onde forem mais velhos que o estado da 5e, vale o estado |
| claude/prompt-v2-etapa-5d.md e claude/prompt-v2-etapa-5d-2.md | Os prompts históricos da 5d (feita). A 5d-3 não teve prompt próprio (foi pedida na conversa) |
| claude/prompt-v2-etapa-5c-2.md e claude/prompt-v2-etapa-5c.md | Os prompts históricos da 5c (feita) |
| claude/prompt-v2-etapa-4b.md | O prompt histórico da 4b (feita); onde ele for mais velho que o estado da 4b, vale o estado |
| claude/v2-notas-do-francisco-02-12.md | As notas do Francisco no uso (02 e 03/12/2026): o que já foi feito, o que ficou e o lugar aprovado de cada uma (atualizado em 05/12/2026) |
| claude/prova-v2-word.md | **Consulta:** a prova do Word (30/11/2026): como cada caso difícil vai para o .docx, a biblioteca, o tamanho da etapa 6 e o que cada parte guarda para o Word. A conferência do Francisco no Word de verdade foi feita em 30/11/2026 |
| claude/prova-v2-motor-referencias.md | **Consulta:** a prova do motor de referências (30/11/2026): por que o citeproc-js, as medidas, as opções por cima de um estilo importado, os dados em CSL-JSON e a licença. O resto serve à 5f |
| claude/v2-modelos-configuraveis.md e claude/pendencias.md (no Projeto) | **Só um aviso desde 05/12/2026:** apontam para documentos/plano-v2.md e documentos/pendencias.md, no repositório |
| claude/estado-do-projeto.md e claude/estado-v2-etapas-0-e-1.md, estado-v2-etapas-1-5-e-2.md, estado-v2-etapa-3.md, estado-v2-etapa-3-parte-2.md a -8b-3m-3.md, estado-v2-etapa-5-parte-1.md, estado-v2-etapa-4-parte-1.md, estado-v2-etapa-0d.md, estado-v2-etapa-4-parte-2.md, estado-v2-etapa-5-parte-2.md, estado-v2-etapa-5-parte-3.md | O que já foi entregue, parte por parte (registro). A 3i está em estado-v2-etapa-3-parte-4.md; a 3j, em -parte-5.md; a 3k, em -parte-6.md; a 3l, em -parte-7.md; a 3m, em -parte-8.md e -8b-3m-3.md; a 5a, em estado-v2-etapa-5-parte-1.md; a 4a, em estado-v2-etapa-4-parte-1.md; a 0d, em estado-v2-etapa-0d.md; a 4b, em estado-v2-etapa-4-parte-2.md; a 5c, em estado-v2-etapa-5-parte-2.md; a 5d, em estado-v2-etapa-5-parte-3.md; a 5e, nos documentos da linha acima; o PR #104, em estado-v2-apagar-modelo-base.md; as provas, no estado do projeto e nos dois documentos delas; **desde a 5f-1a, no repositório (documentos/estado/)** |
| claude/plano-v2-etapa-3.md | O plano da etapa 3 aprovado em 24/11/2026 (3a a 3j feitas); a partir da 3k vale a ordem de documentos/plano-v2.md |
| Repositório apud-editor/apud | O código; os modelos em modelos/, com o guia modelos/LEIA-ME.md; os estilos reais do Zotero usados nos testes, em testes/estilos; **o plano, as pendências e os registros das partes em documentos/** (com o guia documentos/LEIA-ME.md) |

**Quando dois documentos discordam, vale o mais novo, nesta ordem:**
1. documentos/plano-v2.md, no repositório (30/11/2026, reescrito depois das provas; no repositório desde 05/12/2026, com a 5f-1a; o detalhe de cada parte está nos registros, e o de cada ideia da decisão 37, em claude/v2-ideias-do-fastformat.md);
2. claude/v2-paridade-entre-as-normas.md (29/11/2026);
3. claude/v2-decisoes.md;
4. os documentos de estado.

**Na marca:** claude/v2-marca-revisao.md vale sobre claude/v2-identidade-visual.md e sobre o protótipo, no símbolo, no nome, no ícone e na animação.

**Trechos velhos conhecidos (não seguir):**
- **"claude/v2-modelos-configuraveis.md" e "claude/pendencias.md"** (em todos os documentos até 05/12/2026): o plano e as pendências moram em documentos/plano-v2.md e documentos/pendencias.md, no repositório.
- **"Antes da 5f, um serviço de documentos"** (claude/prompt-v2-servico-de-documentos-5f.md e o prompt da 5f): foi o último. Desde a 5f-1a, cada PR atualiza o registro, a linha do plano e as pendências no próprio PR.
- **"A 5f-1, por dentro, num PR"** (o prompt da 5f): virou três, a 5f-1a, a 5f-1b-1 e a 5f-1b-2 (todas feitas); e a 5f-2 virou três, a 5f-2a, a 5f-2b e a 5f-2c (todas feitas); e a 5f-3 virou dois, a 5f-3a (por dentro) e a 5f-3b (a tela), também feitos.
- **Checklist de regras:** "Depende da faculdade" quer dizer "ajustável" (Decisão 19), e o "verificador da versão 2" não existe mais (Decisão 11). Uma nota no topo do checklist já avisa.
- **Documentos históricos:** as listas "Decisões já tomadas (não reabrir)" deles valiam na época (ver abaixo).
- **"A lista de referências é montada dentro do Typst"** (estados e planos até a 3m): desde a 5a-1, quem monta é o citeproc-js, fora do Typst.
- **"Cada norma tem o seu esquema de regras de citação" e "a norma do modelo"** (estados e planos até a 5a-2): desde a 5a-3, as regras de citação são uma lista só, e as ligações com o CSL são do estilo.
- **"Os espaços só aceitam linhas inteiras" e "o Espaço vai de 1 a 5 linhas"** (estados e planos até a 5a): desde a 4a-1, também meia linha e pontos.
- **"O motor do Apud ainda monta todas as citações" e "um estilo que não é do Apud não tem ligações: as regras não mudam nada nele"** (estados e planos da 5a-3 à 4a-2): desde a 4a-3, num estilo importado, a citação no texto vem do processador, e as mudanças por cima (`estilo, …`) valem em qualquer estilo.
- **"A logo é uma imagem do trabalho" e "o modelo não guarda imagens"** (estados e planos até a 4a-3): desde a 4a-4, o modelo pode trazer a logo, que sai na capa pelas faixas dele.
- **"A com linha, cursor e ponto", o logotipo "Apud." e a animação "Digitando"** (o protótipo e os documentos até a 0d-1, como claude/v2-decisoes.md): foram trocados na 0d pelo kit v2 (claude/v2-marca-revisao.md e claude/v2-identidade-visual.md).
- **"O Painel só tem Seus trabalhos", "a coluna Norma" e "a etiqueta do modelo no cabeçalho não é um botão"** (documentos até a 4a): desde a 4b-1, o Painel tem as abas Trabalhos e Modelos, a coluna se chama "Modelo" e a etiqueta do cabeçalho é o seletor de modelo; desde a 4b-2, os trabalhos podem ficar em pastas de verdade (o arquivo é "Pasta/Trabalho.apud"); **desde a 5e-5, o Painel tem também a aba Biblioteca**.
- **"Um modelo de que outro vem não pode ser apagado" (a galeria recusava, `mensagemDeQuemDepende`)** e **"Criar o modelo" como único botão do Novo modelo** (documentos até a 5e): desde o PR #104, o de baixo passa a valer sozinho, e a janela tem "Criar e editar" e "Só criar".
- **As regras `referências, prenomes`, `referências, sobrenome`, `referências, rótulo do endereço`, `referências, rótulo do acesso` e `meses`** (documentos até a 4b): desde a 5c-1, são as `estilo, …` (`estilo, prenomes`, com "iniciais" no lugar de "abreviados"); os arquivos antigos são convertidos ao abrir. **"A ABNT escreve Barbosa, O. (1958) na citação narrativa"**: desde a 5c-1, "O. Barbosa (1958)", como a NBR 10520:2023.
- **"As formas do autor (nome completo, só o ano), o nome conhecido, a jurisdição e a sigla, o nome curto da revista, o repositório e a lei publicada não têm tela" e "a `citação, autor na chamada` só se troca no Editor de modelo"** (documentos até a 5c-1): desde a 5c-2, têm tela (a linha "Como entra no texto", o "+" do formulário, as Escolhas do autor); e a ABNT 23 faz o sobrenome em maiúsculas só entre parênteses, como a NBR 10520:2002 pedia.
- **"A folha divisória dos apêndices e anexos não entra" (decisão 22 de claude/v2-decisoes.md), "reiniciar a numeração das notas a cada página fica fora" (decisão 29) e "a ordem é … Sistemas → 6 (Word)"** (documentos até 02/12/2026): desde a decisão 37, a folha entra como escolha (3n-1), as notas a cada capítulo e a cada página entram nos Sistemas, e a parte 3n vem entre os Sistemas e o Word.
- **"A obra original do apud é só um texto e nunca entra na lista", "a citação de citação, nas referências só diz o que a norma pede" e "a lista só tem as obras citadas"** (documentos até a 5c-2): desde a 5d-1a, a original pode ser uma obra cadastrada (e, por escolha, entrar na lista); desde a 5d-1b, a obra pode entrar sem citação ("nas referências" ou "consultada"). **Desde a 5f-1a, uma obra citada pode ficar fora da lista** ("fora da lista"). **Desde a 5f-3, a obra de um bloco "Referência da obra" também fica fora da lista por padrão, mesmo citada.**
- **"O conversor recebe a lista pronta (`lista`)" e "`doProcessador` devolve `{ lista, citacoes }`"** (documentos até a 5d-1a): desde a 5d-1b, são as listas (`listas: ListasProntas`, uma por bloco que sai e as consultadas à parte). **"Um segundo bloco da lista não repete a lista"** continua valendo no fim do trabalho; ao fim de cada capítulo, cada bloco tem a sua.
- **"O bloco da lista de referências mostra 'lista montada pela norma'" e "o editor ainda chama `avisosDoTexto` sem as opções, e o painel da lista ainda não mostra `listas`"** (documentos até a 5d-1b): desde a 5d-2, o bloco mostra as referências montadas (a mesma conta do PDF), a Estrutura diz "obras citadas, na forma da norma", os avisos do editor sabem do modo por capítulo e das obras sem citação, e o painel mostra `listas` e `título das obras consultadas`.
- **"Escrever à mão e mover uma referência não têm tela", "o texto livre antes e depois da citação não tem tela" e "o 'Escrever à mão' da janelinha é só um lugar reservado"** (documentos até a 5d-1b): desde a 5d-2, têm tela (a janelinha da citação, a da referência na lista, a gaveta e o formulário).
- **"A ordem da lista vem do estilo, e a pessoa pode mover qualquer referência", "Voltar ao lugar do estilo" e "`comAsMudancas(referencias, bloco)`"** (documentos até a 5d-2, inclusive a decisão 15 antiga): desde a 5d-3, a ordem é a regra `ordem` do modelo, só a escrita à mão se move ("Voltar ao lugar automático"), e `comAsMudancas` recebe também a ordem das listas (`ListasProntas.ordem`).
- **"As obras moram dentro de cada trabalho" e "a biblioteca de referências da pessoa não existe"** (documentos até a 5d): desde a 5e-1, as obras continuam dentro de cada trabalho, mas há também a biblioteca da pessoa (um arquivo só), ligada às obras pelo código; desde a 5e-5, ela tem tela própria no Painel. **"O formulário da referência não mostra a referência pronta, nem o que falta"** e **"a fonte da figura se escreve à mão"** (documentos até a 5e-2): desde a 5e-3 e a 5e-5, o formulário mostra a referência pronta e os campos vazios, e a fonte da figura se liga a uma obra por "Fonte da obra…".
- **"A 5e está em andamento", "os itens 12 e 13 do plano não têm a 5e feita nem as pendências da 5e-4" e "o plano não traz a decisão 38"** (documentos entre 02 e 05/12/2026): o serviço de documentos de 05/12/2026 corrigiu o plano, as pendências e as ideias; os prompts e os estados de antes de 05/12 podem ainda dizer "o plano ainda não registra" (por exemplo, o fim de claude/estado-v2-etapa-5e-5.md foi atualizado, mas os prompts históricos não).
- **"A biblioteca na versão 1" e "o .apud na versão 29"** (documentos até a 5f-1a): desde a 5f-1a, a biblioteca está na 2 e o .apud na 30. **"A biblioteca na versão 2" e "o .apud na versão 30"** (documentos da 5f-1a): desde a 5f-1b, o .apud está na 32 e a biblioteca na 4. **"O .apud na versão 32"** (documentos da 5f-1b e da 5f-2): desde a 5f-3a, o .apud está na 33.
- **"O Apud tem 10 tipos de obra"** (documentos até a 5f-1a, como claude/v2-tipos-de-obra-5f.md): desde a 5f-1b, são 26, por dentro; o formulário só ganha os novos na 5f-4.

**Documentos históricos (registram o que foi feito e não orientam mais o trabalho):**
- **Da versão 1:** claude/plano-fase-3.md, claude/prompt-fase-2.md, claude/prompt-fase-2-parte-4.md, claude/prompt-fase-2-parte-5.md, claude/prompt-fase-3.md.
- **Das partes da V2 já feitas:**
  - claude/prompt-v2-etapa-0.md, -1.md, -1-5.md, -2.md e -3.md;
  - claude/plano-v2-etapa-1.md e -2.md;
  - claude/prompt-v2-etapa-3c-2.md, -3d.md, -3e.md, -3f.md, -3f-2.md, -3g.md, -3g-2.md, -3h.md, -3h-2.md, -3i.md, -3j.md (a 3j-1), -3j-2.md, -3k.md (a 3k-1, dividida em 1a e 1b), -3k-1b.md, -3k-2.md, -3l.md (a 3l-1), -3l-2.md, -3m.md (a 3m-1) e -3m-2.md;
  - **claude/prompt-v2-provas.md** (as provas, feitas em 30/11/2026);
  - **claude/prompt-v2-etapa-5a.md** (a 5a-1 e a 5a-2) e **claude/prompt-v2-etapa-5a-3.md** (a 5a-3), feitas em 01/12/2026;
  - **claude/prompt-v2-etapa-4a.md** (a 4a inteira; a 4a-1 e a 4a-2 foram feitas por ele), **claude/prompt-v2-etapa-4a-3.md** (a 4a-3) e **claude/prompt-v2-etapa-4a-4.md** (a 4a-4), feitas em 01/12/2026;
  - **claude/prompt-v2-etapa-0d.md** (a 0d inteira, a marca nova), feita em 01/12/2026.
  - **claude/prompt-v2-etapa-4b.md** (a 4b inteira, as telas dos modelos), feita em 01/12/2026.
  - **claude/prompt-v2-etapa-5c.md** (a 5c inteira) e **claude/prompt-v2-etapa-5c-2.md** (a 5c-2, as telas), feitas em 02/12/2026.
  - **claude/prompt-v2-etapa-5d.md** (a 5d inteira) e **claude/prompt-v2-etapa-5d-2.md** (a 5d-2, as telas), feitas em 02/12/2026.
  - **claude/prompt-v2-etapa-5e.md** (a 5e inteira) e **claude/prompt-v2-etapa-5e-4.md** (a 5e-4), feitas em 02/12/2026.
  - **claude/prompt-v2-apagar-modelo-base.md** (apagar um modelo que serve de base, PR #104), feito em 03/12/2026.
  - **claude/prompt-v2-servico-de-documentos-5f.md** (o serviço de documentos antes da 5f), feito em 05/12/2026.

As listas "Decisões já tomadas (não reabrir)" desses documentos valiam na época, e algumas foram reabertas depois. Por exemplo: na versão 1, os títulos e as quebras de página eram sempre manuais; desde a etapa 2, o modelo pode numerar os títulos e abrir página nova.

**Termos fixos (30/11/2026):**
- **modelo**, e não "perfil" (o perfil era da versão 1);
- a V2 se divide em **etapas** (4, 5, 6) e **partes** (3i, 5a); "fase" é só da versão 1 (fases 0 a 3);
- **V2** é a versão em construção, e o que vem depois dela se chama **depois da V2**. A "versão 2" do plano antigo e a "v2.1" não se usam mais;
- **ajustável**, e não "depende da faculdade".

## Quem faz o quê
- O Claude programa. O Francisco não programa: ele testa, decide e aprova.
- A cada parte, o Claude explica com clareza e em linguagem simples:
  - o que mudou;
  - por que mudou;
  - que decisões foi preciso tomar;
  - como testar.
- Todo termo técnico vem explicado na primeira vez em que aparece.
- **Testes do Francisco (22/11/2026):** o Claude testa tudo o que consegue sozinho (testes automáticos, PDFs, o editor num Chrome de verdade). Ao Francisco, pede só o que não dá para testar daqui: por exemplo, o instalador no Windows, as fontes do Windows, a janela "Salvar como", a impressão de verdade e o .docx no Word. O PR diz o que o Claude já testou.
- **Merge dos pull requests:** o Claude faz o merge, mas sempre pergunta antes e só faz depois do "sim" do Francisco, com os testes verdes.
- **Documentação no próprio PR (Francisco, 05/12/2026):** todo PR leva, junto com o código, o registro da parte (documentos/estado/), a linha da parte no plano (documentos/plano-v2.md) e as pendências (documentos/pendencias.md). Não há mais serviço de documentos separado. No Projeto, só se mexe quando a porta de entrada (este documento) ou um documento de consulta precisar mudar, e de preferência em poucas linhas.
- **Normas, na dúvida (Francisco, 05/12/2026):** quando a regra não está clara, o Claude segue o que a norma mais recente determina (NBR 6023:2025, NBR 10520:2023, APA 7ª edição), sem perguntar, e registra a escolha no estado da parte.
- **Licenças (30/11/2026):** o Claude não decide licença sozinho. Quando uma biblioteca nova não for livre sem condições para distribuir, ele explica as opções e pergunta. (Uma biblioteca livre sem condições, como as de licença MIT, não precisa de decisão: basta dizer qual é a licença.)
- **Ordem do trabalho (Francisco, 30/11/2026):** a ordem das partes é decidida pela lógica de chegar ao objetivo final, nunca por urgência. Os seis princípios estão em documentos/plano-v2.md. Toda ideia nova ganha um lugar no plano por esses princípios.
- **Visual da v2 (Francisco, 23/11/2026):** o protótipo é um guia, e pequenos ajustes são bem-vindos.
  - **O Claude decide e conta no PR:** pequenos ajustes (espaçamentos, tamanhos, detalhes que o código real exige, estados que o protótipo não mostra).
  - **O Claude explica e pergunta antes:** mudança de disposição, de elemento importante, de cor, tipografia, ícone, logo, animação ou do jeito de uma funcionalidade. **Quando for animação ou ícone, mostre GIFs das opções** (como na 0d): o Francisco escolhe pelo que vê.

  O que for aprovado e valer para as próximas telas entra no protótipo e nos documentos. **Nas decisões de UX/UI, o Claude lembra das referências do Francisco** (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero; claude/v2-ux-referencias.md).

## Uso de modelos: Opus só quando necessário
O Claude não troca o próprio modelo no meio da conversa: quem escolhe é o Francisco, no seletor de modelo. Por isso:

1. **No início de cada parte, o Claude diz qual modelo basta para ela.** Se a conversa estiver no Opus e o Sonnet for suficiente, o Claude avisa para trocar. Cada parte do plano da V2 já diz o modelo.
2. **Opus para:**
   - decisões de arquitetura e planejamento;
   - código central: o conversor para Typst, o motor de citações, o motor de referências (os estilos CSL) e os modelos de norma;
   - o exportador para Word;
   - interpretação das regras das normas;
   - erros difíceis de encontrar;
   - qualquer coisa que envolva perder ou corromper os arquivos dos trabalhos (formato do .apud, conversão de arquivos antigos).
3. **Sonnet para:**
   - telas e ajustes visuais;
   - textos da interface;
   - testes, configuração e montagem do instalador;
   - pequenas correções;
   - documentação e atualização do plano.
4. **Na dúvida, começar pelo Sonnet.** Se ele travar, ou errar duas vezes na mesma coisa, passar para o Opus.
5. **Tarefas isoladas e bem definidas durante uma parte no Opus** podem ser delegadas a um agente com Sonnet, desde que isso economize de verdade. Para tarefas pequenas não vale, porque cada agente começa do zero.
