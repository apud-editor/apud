# Estado da V2: 5e-4 (a gaveta e o formulário)

Continuação de claude/estado-v2-etapa-5e-3.md. Esta nota registra só a 5e-4. Quando a 5e acabar (na 5e-5), os registros se juntam em claude/estado-v2-etapa-5-parte-4.md, e as pendências abaixo vão para claude/pendencias.md, em "Deixado pela 5e".

**Feita: PR #102, merge em 02/12/2026 (commit dd0df2d, squash).** O merge veio depois do "sim" do Francisco, com as três verificações verdes ("testes" duas vezes e "windows").

## Escolhas do Francisco (02/12/2026)
- **A 5e-4 virou dois PRs.**
  - **5e-4 (este):** a gaveta e o formulário.
  - **5e-5:** a biblioteca na tela inicial com edição, a fonte da ilustração ligada a uma obra, a lista dos tipos de obra (ideia 8) e o fechamento da 5e.
- **Data de acesso (decisão 21):** o Apud não preenche sozinho. Há um botão "Hoje", e o campo vazio continua vazio, de modo que a obra sai sem "Acesso em".
- **Revisão cega:** não entra como recurso próprio. Para o Francisco, resolvem a citação e a referência escritas à mão (5d) e a possibilidade de tirar da lista uma obra citada. Esta segunda ainda não existe e foi posta na 5f (ver abaixo).
- **"+ Capítulo":** os autores do capítulo ficam sempre em branco (pedido depois da primeira versão do PR).
  - Num livro organizado, os nomes do livro vão para "Organizadores do livro".
  - Num livro de autores, os nomes não vão para lugar nenhum, porque como organizadores sairiam com "(org.)".
- **As duas pendências novas vão para a 5f** (pedido do Francisco: "aloque as duas pendências em etapas da V2"; o lugar foi proposto pelo Claude). Ver "Postas na 5f", abaixo.

## 5e-4: o que entrou (PR #102)
- **"+ Capítulo" em cada livro da gaveta** (decisão 22). Usa `capituloDoLivro` (src/referencias/formulario.ts) e a prop `rascunho` do `FormularioDeReferencia`, que é uma fonte nova já preenchida, com o título "Novo capítulo deste livro".
  - Vão do livro: o título, o subtítulo, a edição, a cidade, a editora e a data.
  - Não vão: o endereço, o DOI, o acesso e as notas.
- **A ordem da gaveta:** "Autor (A–Z)", "Ano (mais novas)" e "Cadastro (últimas)".
  - Usa `ordenarParaGaveta(refs, ordem)` e `ORDENS_DA_GAVETA` (src/referencias/lista.ts).
  - A escolha fica lembrada neste computador, em `apud:ordem-da-gaveta` (src/telas/ordem-da-gaveta.ts).
- **O "2020a" na gaveta:** `anosComLetra(doc, modelo)` (src/citacoes/dados-da-lista.ts) dá as mesmas letras das citações e da lista. A Gaveta lê com `lerAnosComLetra` junto com a contagem das citações.
- O formulário abre do começo, e não na altura em que a lista estava rolada.
- **"Hoje"** embaixo da data de acesso.
- **"Passar para minúsculas"** embaixo do título, e também no título do livro no capítulo (src/referencias/minusculas.ts: `pedeMinusculas`, `paraMinusculas`).
  - Aparece só com o título todo em maiúsculas ou com Todas As Palavras Em Maiúsculas.
  - As siglas e as palavras com maiúscula no meio ficam como estão.
  - O subtítulo vai junto e guarda a primeira letra como veio.
  - Depois de usar, o botão vira "Desfazer as minúsculas".
- **Busca pelo DOI:** o `short-container-title` do Crossref entra em `publicacao.tituloAbreviado`. O aviso do título em maiúsculas aponta para o botão.
- **"@" com as mais citadas primeiro** (decisão 32): `obrasDoArroba(refs, busca, vezes)`, `vezesDasObras` e `citacoesDoEditor`, que lê as citações direto do editor.
- **Não muda** o .apud, o `.apudmodelo`, o PDF nem o Word. O gabarito do código tem os 53 casos iguais.

## Números (no PR #102)
- **2199 testes** (151 arquivos), dos quais 16 são novos: src/referencias/gaveta-5e4.test.ts e um em src/editor/arroba.test.ts. Os dois `tsc` e o `vite build` passaram.
- **Chrome de verdade** (Playwright), no artigo de teste em ABNT com uma segunda obra de Engels (2008). Rodou no claro e no escuro, a 1400 e a 1000 px, com "reduzir movimento" ligado e desligado. **Sem erros no console.** O roteiro está em /home/claude/medir/5e4/gaveta.py, fora do repositório.

## Postas na 5f (item 13 da ordem; por dentro, no Opus)
**No fechamento da 5e (5e-5), estas duas entram no item 13 de claude/v2-modelos-configuraveis.md e no prompt da 5f.** O plano ganha as duas linhas junto com o item 12, numa gravação só do documento grande.

**Por que a 5f (os seis princípios):**
- as duas mudam a lista de referências e o formato do .apud. Por isso vêm antes do Word (princípio 2: nada refeito);
- a 5f é a próxima parte das referências e já tem uma parte por dentro, no Opus, para os campos e os papéis novos das obras (princípio 4: código vizinho junto);
- nenhuma é pré-requisito da 5e-5.

1. **Tirar da lista de referências uma obra citada no texto** (Francisco, 02/12/2026). Serve para a revisão cega (esconder as autocitações, junto com a citação escrita à mão) e para outros casos.
   - **Hoje:** só há o contrário, pôr na lista uma obra sem citação ("nas referências", "consultada"). A referência escrita à mão continua aparecendo na lista.
   - **Desenho provável, a confirmar na 5f:** uma terceira marca da obra no trabalho, "fora da lista", ao lado das duas da 5d (`Documento.obrasSemCitacao`). Ela é do trabalho, e não da obra, como as outras (pronta para a biblioteca). A obra continua citada no texto e sai da conta da lista, inclusive na lista por capítulo e nas letras 2020a e 2020b (a decidir na 5f se as letras mudam).
   - **Muda:** o formato do .apud e a montagem da lista (o PDF e o Word de quem usar). A tela pode ser a mesma das marcas, na gaveta e na janelinha da referência na lista.
2. **O autor do livro no capítulo, sem "(org.)"** (Francisco, 02/12/2026): o prefácio ou o capítulo de uma pessoa num livro de outro autor.
   - **Hoje:** o capítulo só tem "Organizadores do livro", que vira `editor` no CSL-JSON e sai com "(org.)". Conferido no motor:
     - ABNT: "In: HOLANDA, Sérgio Buarque de (org.). *Raízes do Brasil*";
     - APA: "Em S. B. de Holanda (Org.), *Raízes do Brasil*".
   - **O que deveria sair:**
     - ABNT: "In: HOLANDA, Sérgio Buarque de. *Raízes do Brasil*";
     - APA: "Em S. B. de Holanda, *Raízes do Brasil*".
   - **Falta:** dizer, no capítulo, se os nomes do livro são autores ou organizadores, como a caixa do livro já faz. Isso daria o `container-author` do CSL-JSON: o apa.csl do Apud já o usa, e o abnt.csl precisa aprender. Entra junto dos papéis novos das obras (o tradutor, ideia 29). Com o campo, o "+ Capítulo" de um livro de autores passa a levar os nomes para "autores do livro".
   - **Muda:** o formato do .apud e o estilo da ABNT (o PDF e o Word só de quem preencher).
   - **Até lá:** cadastrar sem os nomes do livro e usar "Escrever à mão" na referência da lista para acrescentar o autor depois do "In:".

## Outras pendências (vão para claude/pendencias.md no fechamento da 5e)
- **As pontas da 5e-3** continuam para depois:
  - a conta dos campos usados quando a norma troca com o formulário aberto;
  - o cartão da citação pelo teclado.

## A conferir no Windows pelo Francisco (5e-4)
- **Ordem:** trocar para "Cadastro (últimas)", fechar e abrir o Apud. A ordem continua.
- **"+ Capítulo":** abrir num livro e ver o formulário vir com o livro e os autores do capítulo em branco. Salvar e ver o capítulo na lista e no PDF.
- **DOI:** buscar o DOI de um artigo. O "Nome abreviado da revista" vem preenchido quando o Crossref o tem.
- **Minúsculas:** escrever um título em maiúsculas e usar "Passar para minúsculas" e "Desfazer".
- **"@":** digitar "@" no texto. As obras mais citadas aparecem primeiro.
