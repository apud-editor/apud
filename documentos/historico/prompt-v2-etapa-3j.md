Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3j, Abertura completa**, que vem logo depois das duas provas pequenas (feitas em 30/11/2026). A 3j tem duas partes:
- **3j-1, por dentro (Opus):** é esta conversa;
- **3j-2, as telas (Sonnet):** outra conversa, com o prompt que esta conversa escreve no fim.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3j-1 precisa do Opus:** mexe no formato do .apud, nos modelos, no conversor e no PDF, e corrige um erro do modelo (a citação longa da APA).

**Não comece as partes seguintes** (3j-2, 3k, 3l, 3m, 5a…). Um PR para a 3j-1, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **A 3i terminou:** PR #56, merge em 30/11/2026, commit 6ab679a (claude/estado-v2-etapa-3-parte-4.md). **Confira no `main` que ela está lá.**
- **As provas terminaram em 30/11/2026:** claude/prova-v2-word.md e claude/prova-v2-motor-referencias.md. Elas não mudaram o código.
- **Hoje:**
  - .apud na **versão 13**;
  - gabarito do código Typst com **21 casos**;
  - **1300 testes**;
  - modelos: Em branco revisão 5, ABNT 14, APA 11, exemplo 6.
- **Leia `claude/v2-modelos-configuraveis.md`:** o item 3 da ordem (a 3j), as decisões 8 (regra nova entra `desligada` e mantém o PDF antigo), 19 (o título repetido da APA visível) e 33 (o Word).
- **Leia `claude/v2-paridade-entre-as-normas.md`:** tudo o que a 3j acrescentar à Abertura entra pelo "+ Adicionar à abertura" em qualquer norma, com a nota discreta quando a norma não pede, e passa pelo teste de paridade.
- **Leia `claude/prova-v2-word.md`, a seção "O que a 3j, a 3k, a 3l e a 3m devem guardar":** a folha de aprovação, as listas e o Resumo ficam guardados como **dados**, e não como código Typst pronto, para a etapa 6 escrever o mesmo no Word.
- **Leia `claude/pendencias.md`:** os dois itens marcados para a 3j-1 estão lá.

## O que a 3j-1 entrega (por dentro)
**1. Folha de aprovação (ABNT; em qualquer norma pela paridade).**
- **É um bloco da Abertura,** com peças em faixas como a folha de rosto: autor, título, natureza, data da aprovação e a banca.
- **A banca são linhas de assinatura,** com nome, titulação e instituição de cada membro, e o orientador marcado.
- **Os dados da banca e a data da aprovação ficam no trabalho** (Configurações › Dados), e não no modelo (decisão 5).
- **As regras já estão no `abnt.txt` como `desligada`** (Abertura › Folha de aprovação). Elas ganham efeito com a fonte (NBR 14724:2024).
- **O lugar na Abertura** é o que a norma diz (depois da ficha e da errata, antes da dedicatória). **Confira na norma.**

**2. Errata.**
- **É um bloco da Abertura, opcional,** logo depois da folha de rosto (conferir na NBR 14724).
- **As linhas da errata são dados:** folha, linha, onde se lê e leia-se. Saem no PDF como uma tabela com essas colunas (regra `errata, colunas`, hoje `desligada`).

**3. Lista de abreviaturas e siglas, e lista de símbolos.**
- **Cada uma é um bloco da Abertura,** com pares de **dados** (a sigla ou o símbolo, e o significado), entre as listas de ilustrações e de tabelas e o sumário.
- **A ordem:** a de siglas é alfabética (regra já escrita, `desligada`); a de símbolos segue a ordem do texto. **Confira as duas na NBR 14724** antes de escrever a regra.
- **O conversor escreve as listas no PDF;** o Apud não procura siglas sozinho no texto.
- **Decida e conte no PR:** se o par se escreve à mão no bloco (como o glossário) ou se há outra entrada.

**4. Um elemento "Resumo" só.**
- **No lugar de um item por idioma,** um Resumo em que a pessoa escolhe o idioma: os seis de hoje (`IDIOMAS_DO_RESUMO`) e "Outro idioma…", com o título e o rótulo das palavras-chave escritos pela pessoa.
- **Por dentro, isso pede** guardar o título e o rótulo próprios no bloco, quando o idioma é "outro".
- **Os resumos dos trabalhos antigos** abrem como estão, sem perder nada.

**5. O título repetido da APA visível (decisão 19).**
- **O título repetido no começo do texto** (Títulos › Nível 1 › Título repetido, no `apa.txt`) ganha uma representação no documento, para a 3j-2 mostrar uma linha fina no alto do texto.
- **Delete** cria o "só este: não repetir" (exceção guardada no trabalho).
- **Nesta parte, só por dentro:** a exceção no arquivo e no PDF, com teste.

**6. As pendências da 3j-1 (claude/pendencias.md):**
- **O tamanho da citação longa na APA não muda em "Todos os iguais"** (`aplicarAjustes` e `foraDaNorma` em `src/modelos/ajustes.ts`):
  - o atalho "fonte e tamanho" do Texto não pode travar o tamanho de outro elemento que só herda dele (Citação longa; conferir Nota, Tabela e Legendas);
  - entram um caso no gabarito do código e um teste de `aplicarAjustes`.
- **Os comentários "o verificador da versão 2 vai avisar"** no `modelos/abnt.txt` (linhas 48 e 129) passam a dizer que o Apud não confere isso (Decisão 11). São só comentários, sem mudar nenhum valor.

## Regras que valem
- **O formato do .apud** provavelmente sobe para a **versão 14** (blocos novos, dados da banca, o Resumo com idioma "outro", a exceção do título repetido):
  - as versões 5 a 13 abrem como estão e são gravadas na 14 na primeira mudança;
  - um Apud antigo recusa a 14;
  - se uma chave do modelo mudar de nome, converta a cópia do modelo dos arquivos antigos ao abrir, como `copiaDaVersao12`;
  - **teste com .apud antigos de verdade** (src/arquivos/exemplos).
- **Gabarito do código:** os 21 casos antigos continuam **iguais**, a não ser de propósito, com a explicação no PR. Entram casos novos, um para cada bloco novo e um para a citação longa da APA.
- **Paridade:** os blocos novos entram no `src/conversor/paridade.test.ts` sozinhos (todos os modelos, todos os elementos).
- **Decisão 8:** cada regra que ganha efeito diz como sai no PDF e como vai sair no Word. A prova do Word mostrou que tudo isso existe no Word: a tabela da errata, as listas com pontilhado e a folha em faixas.
- **O trabalho de teste** (`npm run trabalho-de-teste`) ganha a folha de aprovação, a errata e as duas listas, e é mandado ao Francisco no fim.

## Decisões que o Claude pode tomar e depois contar no PR
- Os nomes das peças e dos campos por dentro.
- A forma padrão das peças da folha de aprovação, dentro do que a norma diz.
- Como o "outro idioma" guarda o título e o rótulo.

## Perguntar antes ao Francisco
- **Se a folha de aprovação entra sozinha nos trabalhos novos** de TCC, dissertação e tese na ABNT (a norma diz "obrigatória"), ou se entra só pelo "+ Adicionar à abertura", como a ficha.
- **Os campos de cada membro da banca** (nome, titulação, instituição; a assinatura é uma linha) e **onde se escreve a data da aprovação**.
- Qualquer coisa que mude a ordem ou o conteúdo das partes do plano.

## Ao fim da 3j-1
1. **PR** com a explicação em linguagem simples, o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, trabalho-de-teste, Chrome real) e o que só o Windows mostra.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** em `claude/estado-v2-etapa-3-parte-5.md` (a 3j) e atualize o mapa em `claude/instrucoes-de-trabalho.md`.
4. **Tire de `claude/pendencias.md`** os dois itens resolvidos.
5. **Escreva o prompt da 3j-2** (`claude/prompt-v2-etapa-3j-2.md`, Sonnet), com as telas:
   - os blocos novos na Abertura;
   - o Resumo único com a escolha do idioma no "+ Adicionar à abertura";
   - a linha fina do título repetido da APA, que se apaga com Delete;
   - os campos da banca e da data em Configurações › Dados;
   - **a Abertura recolhida por padrão** (decisão 32), numa linha ("Abertura: capa, folha de rosto… · Editar") que abre ao clicar. Referências: Ulysses e Notion (claude/v2-ux-referencias.md).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim".
  - Push com `git -c push.negotiate=true push`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes (npm, pip, crates) e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom. Para olhar páginas, o Chrome de verdade está em `/usr/bin/google-chrome` (Playwright em Python). O LibreOffice existe no ambiente (útil só para abrir .docx, que não é desta parte).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro. O `claude/estado-do-projeto.md` e o `claude/v2-decisoes.md` são grandes: grave-os em partes, ou use documentos separados, para não estourar o limite de uma resposta.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
