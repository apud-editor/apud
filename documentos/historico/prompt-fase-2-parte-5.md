Vamos fazer a **parte 5 da fase 2 do Apud: busca pelo DOI (Crossref) e a conferência final com os dois artigos de teste**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples;
- diga no início de cada etapa qual modelo ela pede;
- só faça o merge depois do meu "sim", com os testes verdes.

Esta parte tem **duas etapas, com modelos diferentes**:
- **5a, DOI pelo Crossref: basta o Sonnet.** É tela, uma chamada de rede e a conversão de uma resposta para o modelo de `Referencia`.
- **5b, conferência final com os dois artigos: use o Opus.** Aqui se decide se as citações e a lista saem certas nas duas normas. Qualquer diferença pode ser erro de regra de norma, e isso pede o Opus.

Comece a conversa pela 5a no Sonnet. Quando a 5a estiver mergeada, me avise para eu abrir outra conversa no Opus para a 5b. Se travar numa regra de norma, ou errar duas vezes na mesma coisa, me avise para eu trocar de modelo.

## Antes de qualquer código
1. Leia `claude/estado-do-projeto.md` no projeto, principalmente a seção "Fase 2 (Citações)": as decisões do Francisco e as decisões técnicas das partes 1 a 4 (a parte 4 foi feita nos PRs #10 e #11).
2. Leia `claude/instrucoes-de-trabalho.md`.
3. Veja o protótipo aprovado (https://claude.ai/artifact/42CoyDbR2cHgdTyisQdLwq), arquivo `project/Main.dc.html`: a gaveta "Referências" tem o **campo do DOI no topo**.
4. Clone `apud-editor/apud` com a ferramenta de repositório e leia o que vai tocar:
   - **`src/referencias/formulario.ts`:** a lógica pura do formulário de referência (`formularioVazio`, `formularioParaReferencia`, `referenciaParaFormulario`, `camposDoTipo`). Ela já **mantém o campo DOI** de uma referência ao editar, mas não tem campo de DOI na tela.
   - **`src/telas/Gaveta.tsx` e `src/telas/FormularioDeReferencia.tsx`:** a gaveta e o formulário por tipo. O DOI entra no topo da gaveta, antes de "Adicionar à mão".
   - **`src/documento/referencias.ts`:** o modelo `Referencia` (10 tipos, autores como `Pessoa` ou `Instituicao`, `Data`, `Publicacao`) e `src/arquivos/formato.ts` com `conferirReferencia`. Use `conferirReferencia` para validar o que o Crossref devolver.
   - **`src/telas/TelaDoTrabalho.tsx`:** guarda as referências num ref e tem `salvarReferencia`. O que o DOI trouxer entra por ela.
   - **`src-tauri`:** veja se o programa já pode fazer pedidos de rede (permissões e política de segurança do Tauri). Se não puder, é preciso liberar **só** o endereço do Crossref (`api.crossref.org`). O `cargo check` não roda aqui; o GitHub compila no Windows.

## 5a. O que a busca pelo DOI entrega
- **Campo "DOI" no topo da gaveta**, como no protótipo: a pessoa cola um DOI (aceite também `https://doi.org/10....` e `doi:10....`) e clica em buscar.
- **O Apud consulta o Crossref** e **abre o formulário já preenchido**, para a pessoa **conferir e corrigir antes de salvar**. Nunca salva sozinho.
- **Conversão da resposta do Crossref para `Referencia`**, em funções puras:
  - o tipo (artigo, capítulo, livro, evento, etc.) vira um dos 10 tipos do Apud;
  - autores: pessoa (sobrenome e prenomes) ou instituição; a ordem do Crossref é mantida;
  - data (ano, mês e dia, quando houver), revista, volume, número, páginas, editora e cidade;
  - o **DOI fica guardado na referência**, em forma normalizada.
- **Dado que o Crossref não traz:** o formulário fica em branco nesse campo, e o Apud não inventa nada. Os avisos de dado faltando continuam os do motor ("monta e avisa").
- **Erros em linguagem simples:** DOI que não existe, sem internet, resposta fora do esperado e DOI já cadastrado no trabalho. No último caso, mostre a fonte que já existe, sem criar uma repetida.
- **Nada trava a digitação:** a busca é assíncrona, com aviso de "buscando…" e uma forma de cancelar.

### Testes da 5a
- **O ambiente de testes não tem internet.** Os testes usam respostas do Crossref **simuladas** (um arquivo de exemplo por tipo: artigo, livro, capítulo, trabalho em evento), sem rede.
- A conversão é testada para cada tipo, e o resultado passa por `conferirReferencia`.
- Teste o que vem faltando: sem autor, sem data, sem páginas, autor só com nome, título com HTML ou símbolos (o Crossref às vezes devolve `<i>` no título).
- Teste a normalização do DOI (maiúsculas, `https://doi.org/`, espaços, `doi:`).
- Teste a tela por `renderToStaticMarkup`, como em `src/telas/gaveta.test.ts` (sem navegador).

## 5b. Conferência final com os dois artigos de teste (Opus)
Esta etapa fecha a fase 2.
- **Eu preciso anexar de novo os PDFs dos dois artigos.** Eles não estão no repositório nem no projeto. Peça-os no início da 5b:
  - o artigo em **APA**, para a Revista Psicologia Política;
  - o artigo em **ABNT**, para a UNIVALI.
- **O que fazer:** montar cada artigo como um `.apud` (texto, referências cadastradas, citações e o bloco "Lista de referências"), gerar o PDF nas duas normas e **comparar com os PDFs de referência**, ponto a ponto:
  - o texto de cada citação (autor, ano, página, et al., letras 2020a, apud, grifo e tradução);
  - a lista de referências: ordem, forma de cada tipo, pontuação, itálico;
  - o que depende das escolhas do autor e de revista (prenomes, todos os autores na primeira citação, cidade da editora).
- **Cada diferença é um de três casos:** erro do Apud, regra de perfil errada ou escolha do autor/revista. Corrija o código ou o perfil (**sem reabrir as decisões já tomadas**) e anote o motivo. Se a correção mudar um perfil, suba a revisão do perfil.
- **Entrega da 5b:** os dois artigos como `.apud` para eu abrir no instalador, o PDF gerado de cada um e uma lista curta do que ficou diferente do original e por quê (se ainda sobrar algo).
- **Ao fim da fase:** atualize `claude/estado-do-projeto.md` (fase 2 concluída, com as decisões da parte 5) e o plano (https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK).

## Fora desta parte
- Citação longa em bloco, notas, figuras e tabelas ficam para a fase 3.
- Assistente completo, capa e folha de rosto também ficam para a fase 3.
- Busca por ISBN ou por título (só DOI nesta parte).

## Pendências pequenas que já conhecemos (não são desta parte, só não esqueça)
- Um atalho de teclado para abrir a gaveta.
- A janela do "@" não prende o foco do Tab: a tecla pode sair para o texto de trás.

## Decisões já tomadas (não reabrir)
- O Apud monta as citações com as regras do perfil, e o CSL só monta a lista. A tela nunca escreve regra de norma: ela usa o motor (`criarMotor` e `montar`) e os perfis.
- Tudo o que aparece no PDF tem uma correspondência no editor. As quebras de página e a lista de referências são blocos que eu ponho.
- O modelo do documento (`src/documento`) é do Apud e independente do TipTap. O .apud não pode perder nem corromper nada. Se precisar mudar o formato, a versão sobe e os arquivos antigos são convertidos, com testes.
- O editor nunca guarda as referências: elas ficam na tela do trabalho e entram no documento na hora de gravar.
- A gaveta mostra um **resumo legível** das fontes (autores, ano, título, tipo, quantas vezes é citada), não a forma exata da norma.

## Como quero que você trabalhe
- **Antes de programar a 5a**, me mostre o plano e pergunte, em múltipla escolha e em linguagem simples, o que depender de mim. Candidatos:
  - o que fazer se o Crossref trouxer um tipo que o Apud não tem;
  - se a busca deve avisar quando o título vier todo em maiúsculas;
  - se o programa deve mandar um e-mail de contato nas consultas (o Crossref pede isso para o acesso "educado", e o e-mail seria do projeto, nunca da pessoa).
- **Um PR para a 5a** e **um PR para a 5b** (que traz as correções e os `.apud` dos artigos).
- **Cada PR vem com:**
  - o que mudou;
  - por quê;
  - as decisões tomadas;
  - **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (aba Actions → Artifacts → `instalador-apud-pr-N`).
  - Mande também, se ajudar, um `.apud` de teste. O documento de prova fica em Checks → Testes → Artifacts → documento-de-prova.
- **Verificação:** rode `npm test`, `npm run conferir-perfis`, `npm run prova` e `npx vite build` antes de abrir o PR.
- **Merge:** faça só depois de perguntar e de eu responder "sim".
- **Limites do ambiente que já conhecemos:**
  - o `gh` GraphQL está bloqueado; use `gh api` REST para os PRs;
  - não dá para apagar branches remotas;
  - o `cargo check` do Tauri não roda localmente; o GitHub compila no Windows;
  - o ambiente não tem internet livre (só os repositórios de pacotes e o GitHub), por isso o Crossref é simulado nos testes;
  - não há jsdom: ponha a lógica em funções puras. Como conferência extra, dá para abrir o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`.
