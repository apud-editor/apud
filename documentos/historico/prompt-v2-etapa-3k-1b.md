Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3k-1b: autores com várias afiliações e as marcas do MLA, por dentro**. É a segunda metade da 3k-1 (item 4 da ordem de `claude/v2-modelos-configuraveis.md`). A primeira metade, a **3k-1a**, foi feita em 30/11/2026 no PR #59.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3k-1b é do Opus:** muda o formato do .apud (versão 16), o conversor e os modelos. **A 3k-2 (as telas) é do Sonnet** e vem em outra conversa, com o prompt que esta parte vai escrever ao terminar.

**Não comece as partes seguintes** (3k-2, 3l, 3m, 5a…). Um PR, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **Confira no `main`** que o PR #59 (3k-1a, commit e246efb) está lá.
- **Depois da 3k-1a:** .apud na **versão 15**, gabarito do código com **31 casos**, **1400 testes**; modelos Em branco revisão 7, ABNT 16, APA 13, exemplo 8.
- **Leia `claude/estado-v2-etapa-3-parte-6.md`:** o que a 3k-1a entregou, com os nomes das funções (`numeracaoDasPaginas`, `paginaImpressa`, `numerarIlustracoes`…), e como sai no PDF.
- **Leia `claude/prompt-v2-etapa-3k.md`:** o prompt original da 3k-1, de onde esta parte vem (as seções "Autores e afiliações" e "Preparado para o MLA").
- **Leia `claude/v2-modelos-configuraveis.md`:** o item 4 da ordem e as decisões 8 (regra nova entra `desligada`), 16 (o espaço para MLA e outras normas), 18 e 33 (o Word).
- **Leia `claude/prova-v2-word.md`**, em "O que a 3j, a 3k, a 3l e a 3m devem guardar para o Word".
- **Leia `claude/v2-paridade-entre-as-normas.md`** e `claude/pendencias.md` (inclusive "Deixado pela 3k-1a").
- **Leia o código antes de planejar:** como a capa, a folha de rosto e a página de título guardam autor e instituição hoje (`src/documento/modelo.ts`, `src/conversor/pecas.ts`, `src/conversor/abertura.ts`), o cabeçalho (`pagina.cabecalho`, `cabecalhoComTituloCurto`) e a página de título (APA, em faixas).

## O que a 3k-1b entrega (por dentro)
**1. Autores e afiliações**
- **Várias afiliações com números sobrescritos**, ligando cada autor às suas afiliações (APA profissional e artigos de revista): "Ana Souza¹, Bruno Lima¹˒²" e, embaixo, "¹ Universidade A  ² Universidade B".
- Desenhe o dado de modo que **um trabalho de um autor só, com uma instituição, continue sendo o caso simples** e abra igual. Nada de perder o que já está escrito.
- **Para o Word:** as afiliações e a ligação autor-afiliação guardadas como **dados**, e o sobrescrito como marca de texto (o Word tem o sobrescrito).
- **A tela é da 3k-2.** Aqui entram o dado, o arquivo, o conversor e a conta do PDF, e o painel/modelo (onde cada norma põe as afiliações).

**2. Preparado para o MLA (decisão 16)**
- **A peça "sobrenome do autor" no cabeçalho** (MLA: "Silva 3"), em Página › Cabeçalho, **desligada** nos modelos que vêm no Apud.
- **A opção "a página de título ocupa uma página própria: sim ou não"**, **ligada** em todos os modelos de hoje e **aparecendo no painel** (escolha do Francisco, 30/11/2026). Com "não", a identificação vai no alto da primeira página, e o título logo abaixo (MLA: nome, professor, disciplina e data; serve também para o "bloco de abertura da faculdade" da UNIVALI).
- Nenhum modelo de MLA entra agora. Só as marcas.

## Regras que valem
- **Regra nova entra primeiro `desligada`** (ou com o valor que mantém o PDF), com a fonte na norma, e só depois ganha efeito.
- **Gabarito do código:** os 31 casos ficam **iguais** nos trabalhos que não usam o que é novo. Casos novos entram **no fim**.
- **Nenhum dado se perde:** o .apud sobe para a **versão 16**; um arquivo até a 15 abre e é gravado na 16 sem mudar nada do que a pessoa escreveu (a cópia do modelo é completada, como na 3k-1a); um **exemplo de verdade de arquivo da versão 15** entra nos testes (gere do `main` com `npm run trabalho-de-teste`, depois do merge da 3k-1a); um arquivo de um Apud mais novo é recusado, explicando.
- **Paridade:** ABNT, APA e Em branco recebem tudo; a norma que não pede mostra a nota discreta.
- **Painel e "fora da norma":** as linhas novas entram em `src/modelos/painel.ts` (a tela completa é da 3k-2).
- **Os trabalhos de teste** (TCC ABNT e artigo APA) continuam abrindo e saindo em PDF. Atualize o trabalho de teste para usar o que é novo (uma segunda afiliação num artigo APA) **sem mudar o PDF dos casos antigos do gabarito**.

## Perguntar antes ao Francisco
- **Como cada norma põe as afiliações** (APA profissional: sobrescritos e a lista logo abaixo dos autores; revistas: varia). Mostre o desenho antes de implementar.
- Qualquer mudança que **mude o PDF** dos trabalhos antigos.

## Ao fim da 3k-1b
1. **PR** com a explicação em linguagem simples, o que o Claude testou e o que só o Windows mostra.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** (acrescente em `claude/estado-v2-etapa-3-parte-6.md`) e atualize o mapa em `claude/instrucoes-de-trabalho.md`, o item 4 em `claude/v2-modelos-configuraveis.md` e `claude/pendencias.md`.
4. **Escreva o prompt da 3k-2** (`claude/prompt-v2-etapa-3k-2.md`, Sonnet): as telas da página (papel, impressão, hifenização), da numeração em partes, do número dos títulos, do sumário, do formato da data, da numeração das ilustrações e das afiliações, com as referências de UX (decisão 32) e o que a 3k-1a e a 3k-1b deixaram, com os nomes das funções.

## Limites do ambiente que já conhecemos
- **GitHub:** o `gh` GraphQL está bloqueado: use `gh api` REST. Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`. Push com `git -c push.negotiate=true push`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre; o clone precisa de `npm ci`. Sem jsdom: os testes de tela usam `renderToStaticMarkup`. **O projeto não usa prettier: não rode.**
- **PDF:** o `codigo` e o `prova` rodam o Typst do repositório; olhe os PDFs página a página (`pdftoppm`, `montage`).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
