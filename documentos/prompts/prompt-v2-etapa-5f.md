Vamos continuar o **desenvolvimento da V2 do Apud** com a **5f: trazer e levar referências** (o item 13 da ordem de `claude/v2-modelos-configuraveis.md`). Este prompt foi escrito no fim da 5e (02/12/2026), para a conversa que vem **depois de "apagar um modelo que serve de base"** (feito em 03/12/2026, PR #104). **Atualizado em 03/12/2026** com o bloco "Referência da obra" (item 9 abaixo; decisão 38, claude/v2-manual-univali.md) e **em 05/12/2026** com as escolhas do Francisco para a 5f (a seção logo abaixo), depois do serviço de documentos.

## Escolhas do Francisco (05/12/2026)
Feitas antes de começar a 5f e já registradas no plano (item 13). **Não precisam ser perguntadas de novo.**
1. **Os tipos de obra novos: o grupo A inteiro, os 14** (claude/v2-tipos-de-obra-5f.md, seção 5; a pergunta da seção 7 está respondida): jurisprudência; filme e vídeo; documento sonoro; entrevista e correspondência; norma técnica; software e conjunto de dados; pré-impressão; verbete; imagem e obra de arte; mapa; patente; documento de arquivo; apresentação de slides; e a **referência genérica**. O grupo B fica para depois da V2.
2. **O bloco "Referência da obra" (item 9): por padrão a obra fica só no começo**, fora da lista do fim; **uma marca no bloco a põe também na lista.**
3. **Arrastar o PDF de um artigo** para cadastrar a obra **entra na 5f**, como uma parte pequena no fim: o Apud procura o DOI dentro do PDF, busca os dados no Crossref e **abre o formulário para conferir antes de salvar**. Se não achar o DOI, diz isso e oferece a busca por título.
4. **A licença do citation-js é a MIT** (`@citation-js/core`, `@citation-js/plugin-bibtex` e `@citation-js/plugin-ris`, versão 0.9.0): livre sem condições, **sem decisão do Francisco**. O que a biblioteca cobre (os campos e as perdas) ainda se confere na 5f-2.
5. **A divisão proposta da 5f, que o Francisco confirma no começo** (é a primeira pergunta; ele pode juntar ou separar):
   - **5f-1, por dentro (Opus):** os 14 tipos novos; os campos e os papéis novos (o tradutor e outros papéis, a data e a editora originais, o ISBN, o ISSN, o idioma da obra, a série e o número, o volume, o número de páginas e a chave legível); a referência genérica; o `container-author`; o "fora da lista"; o .apud e a biblioteca sobem de versão; o abnt.csl e as provas.
   - **5f-2, importar e levar (Opus):** CSL-JSON, BibTeX e RIS pelo citation-js, o ISBN e a busca por título com lista, entregando na biblioteca.
   - **5f-3, o bloco "Referência da obra" (Opus por dentro, Sonnet na tela).**
   - **5f-4, as telas (Sonnet):** os tipos em botões com perguntas curtas; importar e levar na gaveta e no Painel; colar um DOI, ISBN ou endereço no "@".
   - **5f-5, arrastar o PDF (Sonnet; Opus se a leitura do PDF pedir).**

**Modelo:** a 5f é **Opus por dentro** (o formato do .apud e da biblioteca, o motor das referências, o CSL-JSON, os conversores de BibTeX e RIS) e **Sonnet nos formulários e nas telas**. Diga ao Francisco no início de cada PR qual dos dois basta.

**Comece por `claude/instrucoes-de-trabalho.md`** e siga o que ele pede: explicar cada passo em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar); **medir antes e perguntar ao Francisco antes de construir**; merge só depois do "sim" dele e das três verificações verdes ("testes" duas vezes e "windows").

**O serviço de documentos que vinha antes foi feito em 05/12/2026** (claude/prompt-v2-servico-de-documentos-5f.md): o plano, as pendências e as ideias registram a 5e, o PR #104 e a decisão 38, e o PR #105 (o colar dentro de tabela) foi conferido no `main`. Os documentos estão em dia; se algum discordar de outro, vale o que o mapa de claude/instrucoes-de-trabalho.md manda.

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-5e-5.md` (o fechamento da 5e e as notas de cada PR) e `claude/estado-v2-etapa-5-parte-4.md` (a biblioteca por dentro, `src/biblioteca`).
2. `claude/v2-tipos-de-obra-5f.md` (**a lista dos tipos de obra; o grupo A está escolhido**: as perguntas que restam são os campos e a forma de cada tipo).
3. `claude/v2-zotero-por-dentro.md` (seções 1, 2 e 7: os tipos, os campos e o que se perde ao trazer), `claude/v2-mettzer-por-dentro.md` (o cadastro) e `claude/v2-concorrentes.md` (a lição 2, arrastar o PDF; a 19).
4. `claude/prova-v2-motor-referencias.md` (o CSL-JSON, o citation-js e as perdas), `claude/v2-modelos-configuraveis.md` (o item 13 e as decisões 21, 29, 30, 35, 37 e 38) e `claude/v2-ideias-do-fastformat.md` (as ideias 8, 29, 30, 33 e 34).
5. `claude/estado-v2-etapa-5e-4.md` (as duas pendências postas na 5f, com o desenho provável) e `claude/pendencias.md` ("Deixado pela 5e").
6. `claude/v2-manual-univali.md` (o item 1: o bloco "Referência da obra").

## Onde estamos (confira no `main`)
- .apud na **versão 29**; `.apudmodelo` na **7**; a biblioteca (`Biblioteca.apudbiblioteca`) na **1**.
- Gabarito do código com **53 casos** iguais (`npm run codigo`); **2241 testes** (157 arquivos) depois do PR #104 (apagar um modelo que serve de base). O PR #105 (o colar dentro de tabela) veio depois: confira os números no `main`.
- Nomes: `paraCslJson` (src/citacoes/csl-json.ts), `gravarNaBiblioteca`, `trazerParaOTrabalho`, `cadastrarNaBiblioteca`, `mudarNaBiblioteca` (src/biblioteca), `TIPOS_DE_REFERENCIA` e `Referencia` (src/documento/referencias.ts), `FormularioDeReferencia` (src/referencias/formulario.ts; o "+" dos campos raros) e as abas da gaveta e do Painel.

## O que a 5f entrega (a decisão de cada item é do Francisco, exceto o que a seção de cima já fechou)
1. **Os tipos de obra novos** (ideia 8): **os 14 do grupo A** (seção "Escolhas do Francisco"), com a "referência genérica" como saída. Cada tipo traz os campos que usa, o tipo do CSL-JSON, o modelo na ABNT e na APA e um caso nas provas. A tela pode usar as perguntas curtas do Mettzer ("o livro inteiro ou uma parte?", "é tradução?", "é online?") e os tipos em botões.
2. **A "referência genérica"** é também o caminho proposto para a **referência escrita à mão que não é de nenhuma obra cadastrada** (nota do Francisco de 02/12/2026; a 5f confere).
3. **Os campos e os papéis novos** (ideias 29, 30 e 34): o tradutor e os outros papéis das pessoas, a data e a editora originais, o ISBN e o ISSN, o idioma, a série e o número, o volume e o número de páginas do livro, e a **chave legível** (`silva2020`). O que não couber em campo vai para um lugar sem forma, como a decisão prevista.
4. **Importar:** CSL-JSON, BibTeX e RIS (Zotero e Mendeley) e o ISBN, convertidos e **abertos para conferir antes de salvar**, como o DOI, entregando na **biblioteca** (`gravarNaBiblioteca`). **A licença do citation-js está conferida (MIT); falta conferir o que ele cobre.** **Arrastar o PDF do artigo** para cadastrar a obra (lição 2) está decidido (seção de cima): é a 5f-5.
5. **Levar:** CSL-JSON (`paraCslJson`), BibTeX e RIS, da biblioteca e do trabalho.
6. **A busca por título com lista** e o ISBN (ideia 33): o Crossref devolve vários resultados; a pessoa escolhe, nunca o primeiro sozinho.
7. **As duas pendências da 5e-4, por dentro (Opus):**
   - **"Fora da lista":** uma terceira marca da obra no trabalho, ao lado de "nas referências" e "consultada" (`Documento.obrasSemCitacao`), para tirar da lista uma obra **citada** no texto (revisão cega; comunicação pessoal). A marca é do trabalho, e não da obra. A obra sai da conta da lista, inclusive na lista por capítulo; a 5f decide se as letras 2020a e 2020b mudam. Muda o .apud e a montagem da lista.
   - **O autor do livro no capítulo, sem "(org.)":** dizer, no capítulo, se os nomes do livro são autores ou organizadores, como a caixa do livro já faz, e levar ao `container-author` do CSL-JSON (o apa.csl do Apud já o usa; o abnt.csl precisa aprender). Resultado esperado: ABNT "In: HOLANDA, Sérgio Buarque de. *Raízes do Brasil*"; APA "Em S. B. de Holanda, *Raízes do Brasil*". Com o campo, o "+ Capítulo" de um livro de autores passa a levar os nomes.
8. **Para o Word (6):** a 5f só escreve nos mesmos dados das referências; diga na entrega o que o conversor do Word precisa saber dos tipos e papéis novos **e do bloco do item 9**.
9. **O bloco "Referência da obra" (decisão 38, item 1 de claude/v2-manual-univali.md; aprovado pelo Francisco em 03/12/2026):** para a resenha e o fichamento, que põem a referência da obra **antes do texto** (manual da Univali, Parte 1, 1.3 e 2.4; Parte 2, 3.1).
   - Um bloco do texto, em qualquer lugar (menu Inserir e "/"), ligado a uma obra cadastrada (a mesma busca da gaveta e do "@"), que mostra a referência **montada pelo estilo**, pelo mesmo processador da lista (`doProcessadorNoWorker`), na forma da lista (fonte, entrelinha, alinhamento e recuo do elemento `referencias`).
   - **Uma escolha do bloco: a obra entra também na lista do fim, ou não. O valor de início está decidido (05/12/2026): fora da lista; uma marca a põe também.** A obra que não entra na lista sai da conta das letras 2020a e 2020b? Decida junto com o "fora da lista" do item 7, que mexe na mesma conta.
   - Funciona também com a referência genérica e a escrita à mão (itens 1 e 2): a 5f decide se o bloco aceita uma referência sem obra.
   - Muda o .apud (bloco novo: a versão sobe), o PDF e o Word (o bloco é mais uma referência pronta, um parágrafo). **Opus** por dentro, **Sonnet** na tela.

## Regras que valem
- As de sempre: todo trecho de interface que espera usa `useEspera`/`AbelhaDaEspera`, registrado em `src/marca/abelha.test.ts`; **o Chrome de verdade em cada tela nova** (os dois temas, 1400 e 1000 px, "reduzir movimento" ligado e desligado, sem erros no console; o único aviso conhecido é o do motor Typst); **evite avisos e linhas de explicação**; janelinhas não ficam cortadas pelo cabeçalho (`topoLivre()` em src/editor/seguir.ts).
- Tudo o que muda o .apud sobe a versão, e um Apud mais velho recusa o arquivo novo em vez de jogar fora o que não entende; um .apud de antes abre como está. Antes e depois, o código Typst dos 53 casos e dos .apud de verdade tem de ficar idêntico quando nada novo é usado.
- Os 15 .apud de verdade (src/biblioteca/mesmo-pdf.test.ts) continuam abrindo e dando o mesmo código.
- Documentos grandes do projeto: `project_read` e depois `project_write` com o conteúdo inteiro.

## Limites do ambiente
- O GitHub pelo `gh api` REST, com o `add_repo` antes de clonar; o merge pelo `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
- `npm ci` no clone; os dois `tsc` (`npx tsc --noEmit && npx tsc -p tsconfig.node.json`) antes do push; sem prettier; sem jsdom.
- `npm run artigos` regrava os .apud de teste: restaurar com `git checkout -- testes/artigos/*/*.apud`.
- O Chrome com Playwright (`/usr/bin/google-chrome`); a prévia no navegador guarda os trabalhos no localStorage (`apud:previa:<nome>`) e a biblioteca em `apud:biblioteca-da-previa`.
- O programa em Rust (src-tauri) não compila no ambiente; uma linha nova em src-tauri/src/lib.rs se confere antes num programa pequeno com `rustc`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo em uso e a `Claude-Session`; os corpos de PR, com `🤖 Generated with [Claude Code](https://claude.com/claude-code)` e o endereço da sessão.
