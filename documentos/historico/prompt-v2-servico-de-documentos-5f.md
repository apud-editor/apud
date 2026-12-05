# Prompt: o serviço de documentos antes da 5f (Sonnet)

Escrito em 05/12/2026, no começo da 5f (conversa no Opus). O Francisco escolheu fazer este serviço **numa conversa no Sonnet** e voltar ao Opus para construir a 5f. **Só documentos: nenhum código muda.**

Comece por `claude/instrucoes-de-trabalho.md`. Documentos grandes: `project_read` e depois `project_write` com o conteúdo inteiro (não há edição por partes). Ao terminar, diga ao Francisco em linguagem simples o que mudou em cada documento e lembre que a 5f volta no Opus, pelo `claude/prompt-v2-etapa-5f.md`.

## 1. Marcar o que está feito
- **A 5e** (PRs #98, #99, #101, #102 e #103): o que fazer está no início de `claude/estado-v2-etapa-5e-5.md`:
  - no plano (`claude/v2-modelos-configuraveis.md`): o item 12 feito, e as duas pendências da 5e-4 no item 13;
  - em `claude/pendencias.md`: a seção "Deixado pela 5e" (copiada do fim de estado-v2-etapa-5e-5.md);
  - em `claude/v2-ideias-do-fastformat.md`: as ideias 5, 6, 7, 27 e 33 (só o sinal dos campos vazios) e a lista da 8 feitas.
- **O "apagar um modelo que serve de base"** (PR #104, merge 9c2956b): o que fazer está em "Deixado" de `claude/estado-v2-apagar-modelo-base.md` (o plano, as pendências com o "A conferir no Windows" e `claude/v2-notas-do-francisco-02-12.md`, onde o apagar e as duas notas de 03/12 ficam marcados como feitos).
- **O PR #105** (o colar dentro de tabela, feito noutra conversa): conferir no `main` (`gh api repos/apud-editor/apud/pulls/105`) e registrar numa linha onde couber (pendências ou notas).

## 2. A decisão 38 no plano
O que fazer está no início de `claude/v2-manual-univali.md`: um parágrafo depois da decisão 37, apontando para esse documento, e cada item na parte dele (5f, 3n-1, 3n-2 e 3n-4, pela tabela de lá).

## 3. As escolhas do Francisco para a 5f (05/12/2026)
Registrar no plano (item 13) e no começo de `claude/prompt-v2-etapa-5f.md` (seção nova "Escolhas do Francisco (05/12/2026)"):
- **Tipos de obra:** o **grupo A inteiro** de `claude/v2-tipos-de-obra-5f.md` (14): jurisprudência; filme e vídeo; documento sonoro; entrevista e correspondência; norma técnica; software e conjunto de dados; pré-impressão; verbete; imagem e obra de arte; mapa; patente; documento de arquivo; apresentação de slides; referência genérica. Marcar a pergunta da seção 7 desse documento como respondida.
- **O bloco "Referência da obra":** por padrão a obra fica **só no começo** (fora da lista do fim); uma marca no bloco a põe também na lista.
- **Arrastar o PDF do artigo:** **entra na 5f**, como parte pequena no fim: o Apud acha o DOI dentro do PDF, busca no Crossref e abre para conferir antes de salvar; sem DOI, diz isso e oferece a busca pelo título.
- **A licença do citation-js** (BibTeX e RIS): conferida pelo Claude, é **MIT** (pacotes `@citation-js/core`, `plugin-bibtex` e `plugin-ris`, versão 0.9.0), livre sem condições: não precisa de decisão.

## 4. A divisão da 5f proposta pelo Claude (para o item 13 do plano; o Francisco confirma no começo da 5f)
1. **5f-1 (Opus, por dentro):** os 14 tipos novos, os campos e papéis novos (tradutor e outros papéis, data e editora originais, ISBN, ISSN, idioma, série, volume, número de páginas, a chave legível), a referência genérica, o autor do livro no capítulo (`container-author`) e o "fora da lista"; o .apud e a biblioteca sobem de versão; o abnt.csl e as provas.
2. **5f-2 (Opus, por dentro):** importar e levar CSL-JSON, BibTeX e RIS (citation-js), o ISBN e a busca por título com lista.
3. **5f-3 (Opus por dentro, Sonnet na tela):** o bloco "Referência da obra".
4. **5f-4 (Sonnet):** as telas: os tipos em botões com as perguntas curtas, importar e levar na gaveta e no Painel.
5. **5f-5 (Sonnet, talvez Opus na leitura do PDF):** arrastar o PDF.

## 5. As instruções de trabalho
Em `claude/instrucoes-de-trabalho.md`: tirar o aviso de que o plano, as pendências e as ideias estão atrasados (nas linhas do mapa e na lista "Quando dois documentos discordam"), pôr `claude/v2-manual-univali.md` e este prompt no mapa, e mudar o "Próximo passo" para a 5f-1 (Opus).
