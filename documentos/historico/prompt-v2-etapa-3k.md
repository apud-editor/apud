Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3k-1, página e numeração, por dentro**. É o item 4 da ordem de `claude/v2-modelos-configuraveis.md`. A 3j (a Abertura completa) foi feita em 30/11/2026: 3j-1 no PR #57 (commit 8f09372) e 3j-2 no PR #58 (commit 27b301a).

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3k-1 é do Opus:** ela muda o formato do .apud, o conversor, os modelos e as contas de `src/conversor`. **A 3k-2 (as telas) é do Sonnet** e vem em outra conversa, com o prompt que a 3k-1 vai escrever ao terminar.

**Não comece as partes seguintes** (3k-2, 3l, 3m, 5a…). Um PR para a 3k-1, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **Confira no `main`** que os PRs #57 e #58 estão lá.
- **Hoje:**
  - .apud na **versão 14**;
  - gabarito do código Typst com **27 casos**;
  - **1373 testes**;
  - modelos: Em branco revisão 6, ABNT 15, APA 12, exemplo 7.
- **Leia `claude/estado-v2-etapa-3-parte-5.md`:** o que a 3j deixou pronto, com os nomes das funções, e o que a 3j-2 decidiu (a Abertura recolhida só vale na sessão, por exemplo).
- **Leia `claude/v2-modelos-configuraveis.md`:** o item 4 da ordem (a 3k), as decisões 8 (regra nova entra `desligada`), 16 (o espaço para MLA e outras normas), 18 (o "Personalizar…") e 33 (o Word).
- **Leia `claude/prova-v2-word.md`**, em especial "O que a 3j, a 3k, a 3l e a 3m devem guardar para o Word". É a lista do que a 3k-1 **precisa** deixar pronto para a etapa 6 não refazer nada. Está repetida mais abaixo.
- **Leia `claude/v2-paridade-entre-as-normas.md`:** tudo o que a 3k acrescentar tem de existir em qualquer norma, com a nota discreta quando a norma não pede.
- **Leia `claude/pendencias.md`** e confira se algum item cai nesta parte.
- **Leia o código antes de planejar.** O que já existe de numeração, de frente e verso, de papel, de sumário e de hifenização no modelo ABNT e no APA (muitas dessas regras já estão no modelo, algumas `desligadas`) está em `modelos/`, `src/modelos/` e `src/conversor/typst.ts`. Diga ao Francisco, no começo, o que já existe e o que é novo.

## O que a 3k-1 entrega (por dentro)
**1. Numeração e sumário**
- **Numeração das páginas como lista de partes** (a prova do Word pede este desenho):
  - cada parte tem formato (romanos, arábicos ou nenhum), começo, "aparece ou não", lado e distância;
  - a folha que conta e não mostra o número continua valendo;
  - algarismos romanos nas páginas antes do texto, arábicos recomeçando em 1 no texto.
- **Numeração das ilustrações por capítulo** (Figura 2.1, Tabela 3.4), como opção do modelo.
- **A forma do número dos títulos** (1, 1., I, A): guardar **só entre as formas que o Word tem** (decimal, romano, letra; espaço ou ponto depois).
- **Sumário até que nível:** guardado como um número, que o Word usa direto como o nível do campo.

**2. Página**
- **Papel aplicado:** hoje `papel: A4` é só anotação, e o conversor tem `paper: "a4"` fixo. O papel passa a valer, com **Carta** além do A4. O Carta é só o tamanho da página: nenhuma regra pode depender de outra coisa dele (MLA, Chicago e a APA dos Estados Unidos).
- **Hifenização:** uma opção do **documento inteiro**, e não por bloco (é assim no Word).
- **Formato da data:** como a data aparece nas peças (capa, folha de rosto, folha de aprovação). Diga ao Francisco quais formas entram.
- **Frente e verso:**
  - guardado como **valores**: margem interna e externa, lado do número no verso e "seção primária em página ímpar";
  - as regras já estão no modelo ABNT (`desligadas`), com a fonte na norma, e passam a ter efeito;
  - o PDF precisa ficar igual ao de hoje nos trabalhos que não usam frente e verso (gabarito).

**3. Autores e afiliações**
- **Várias afiliações com números sobrescritos**, ligando cada autor às suas afiliações (APA profissional e artigos de revista).
- Desenhe o dado de modo que **um trabalho de um autor só, com uma instituição, continue sendo o caso simples** e abra igual. Nada de perder o que já está escrito.
- **A tela é da 3k-2.** Aqui entram o dado, o arquivo, o conversor e a conta do PDF.

**4. Preparado para o MLA (decisão 16)**
- **A peça "sobrenome do autor" no cabeçalho** (MLA: "Silva 3"), em Página › Cabeçalho, **desligada** nos modelos que vêm no Apud.
- **A opção "a página de título ocupa uma página própria: sim ou não"**, ligada em todos os modelos de hoje. Com "não", a identificação vai no alto da primeira página, e o título logo abaixo (MLA: nome, professor, disciplina e data; serve também para o "bloco de abertura da faculdade" da UNIVALI).
- Nenhum modelo de MLA entra agora. Só as marcas.

## Para o Word: o que guardar (da prova de 30/11/2026)
- **Numeração:** lista de partes, cada uma com formato, começo, "aparece ou não", lado e distância. Esses valores viram direto as seções do Word.
- **Frente e verso:** margem interna e externa, lado do número no verso e seção primária em página ímpar, como valores.
- **Número dos títulos:** só entre as formas do Word.
- **Sumário "até que nível":** vira o nível do campo do Word.
- **Hifenização:** do documento inteiro.
- **Papel Carta:** só o tamanho da página.
- **Em todas as regras:** nenhuma pode depender de algo que só o Typst faz (medir um texto na hora, dividir o espaço que sobra). **Cada regra que ganha efeito diz, no modelo, como sai no PDF e como vai sair no Word** (decisão 8).

## Regras que valem
- **Regra nova entra primeiro `desligada`**, com a fonte na norma (NBR 14724:2024, NBR 6024, APA 7ª edição…), e só depois ganha efeito. O valor do Em branco mantém o PDF dos trabalhos antigos.
- **Gabarito do código:** os 27 casos ficam **iguais** nos trabalhos que não usam o que é novo. Os casos novos entram **no fim** do gabarito, com um nome claro.
- **Nenhum dado se perde:**
  - o .apud sobe para a **versão 15**, com a conferência de tudo o que é novo;
  - um arquivo até a 14 abre e é gravado na 15 sem mudar nada do que a pessoa escreveu (a cópia do modelo é completada, como na 3j-1);
  - um exemplo de verdade de arquivo da versão 14 entra nos testes, como o da 13 entrou na 3j-1;
  - um arquivo de um Apud mais novo é recusado, explicando.
- **Paridade:** ABNT e APA (e o Em branco) recebem tudo; a norma que não pede mostra a nota discreta, como nas partes anteriores.
- **Painel e "fora da norma":** as linhas novas entram em `src/modelos/painel.ts` (a tela completa é da 3k-2), e o que sair da norma aparece na lista de "fora da norma" como já aparece.
- **Os trabalhos de teste** (TCC ABNT e artigo APA) continuam abrindo e saindo em PDF. Atualize o trabalho de teste para usar o que é novo (numeração em partes, uma segunda afiliação, uma figura numerada por capítulo) **sem mudar o PDF dos casos antigos do gabarito**, como se fez com `documentoDeTesteDa3g`.

## Perguntar antes ao Francisco
- **Se, no formato da data, entram só as formas comuns** (por exemplo, "30 de novembro de 2026" e "30/11/2026") ou também outras.
- **Se a "página de título que não ocupa uma página própria" (MLA)** deve aparecer já como opção no painel dos modelos de hoje (desligada) ou ficar escondida até o MLA existir.
- Qualquer mudança que **mude o PDF** dos trabalhos antigos: não pode acontecer sem ele saber.
- Se achar que a parte ficou grande demais para um PR, **proponha a divisão** (por exemplo, numeração e página numa 3k-1a, autores e MLA numa 3k-1b) antes de seguir.

## Ao fim da 3k-1
1. **PR** com a explicação em linguagem simples, o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, o trabalho de teste em PDF olhado página a página, o arquivo da versão 14 abrindo) e o que só o Windows mostra.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** em um documento novo `claude/estado-v2-etapa-3-parte-6.md` (ou acrescente em `estado-v2-etapa-3-parte-5.md`, se ficar curto) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 4 da ordem em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da 3k-2** (`claude/prompt-v2-etapa-3k-2.md`, Sonnet): as telas da página, da numeração e das afiliações, com as referências de UX (decisão 32) e o que a 3k-1 deixou pronto, com os nomes das funções.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim".
  - Push com `git -c push.negotiate=true push`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes (npm, pip, crates) e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: os testes de tela usam `renderToStaticMarkup`. **O projeto não usa prettier: não rode.**
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`.
  - Um 404 no console ao abrir um trabalho **já existe no `main`** (claude/pendencias.md).
- **PDF:** o `codigo` e o `prova` rodam o Typst do repositório; olhe os PDFs página a página (o trabalho de teste, em ABNT e em APA).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
