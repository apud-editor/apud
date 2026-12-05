Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pelas **duas provas pequenas**, que vêm logo depois da parte 3i (já feita e com merge). Elas **respondem perguntas e não entregam recursos**: o resultado de cada uma vai para um documento do projeto e pode **mudar o plano**.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que foi testado, por quê, o que descobriu, o que muda no plano);
- diga no início se basta o Sonnet ou se precisa do Opus. **Esta conversa precisa do Opus:** as duas provas decidem a arquitetura do motor de referências e da exportação em Word.

**Não comece as partes seguintes** (3j, 3k, 3l, 3m, 5a, 4a…). **Não mude o código do Apud nem os modelos:** as provas ficam em scripts descartáveis, fora do repositório. Se alguma coisa precisar entrar no repositório (por exemplo, um estilo de teste), **pergunte antes**. Como não há PR de código, não há merge; o produto de cada prova é um documento do projeto.

## Onde estamos
- A 3i terminou: PR #56, merge em 30/11/2026, commit 6ab679a. O estado dela está em `claude/estado-v2-etapa-3-parte-4.md`. **Confira no `main` que ela está lá.**
- Hoje: .apud na **versão 13**; gabarito do código Typst com **21 casos**; **1300 testes**; modelos: Em branco revisão 5, ABNT 14, APA 11, exemplo 6.
- **Leia `claude/v2-modelos-configuraveis.md`**: a ordem da V2, o que o código mostrou em 29 e 30/11/2026 e as decisões 9 a 17 (o caminho 2 das referências) são a base destas provas. Leia também `claude/v2-paridade-entre-as-normas.md` e `claude/v2-ux-referencias.md` (as referências de UX/UI do Francisco; as provas não mexem em tela, mas valem se uma delas sugerir uma).
- Esta conversa vem logo antes da **3j (Abertura completa)**. O resultado das provas pode mudar a 5a, a etapa 4, as partes "Sistemas" e a etapa 6 (Word), e a ordem delas.

## Por que as provas existem (princípio 3: risco cedo)
O plano apostou em duas coisas que podem derrubá-lo se estiverem erradas, e testar cada uma custa pouco:
1. **O Word:** o PDF sai do Typst, e a etapa 6 vai gerar um .docx a partir do mesmo documento. Se algum caso difícil não couber no Word, é melhor saber agora, antes de as partes 3j, 3k, 3l e 3m fecharem o que vai para ele.
2. **O motor de referências:** a decisão 9 diz que a lista de referências passa a ser montada **fora do Typst, por um processador de CSL pronto**, e vai pronta como texto para o PDF e para o Word. Falta escolher o processador e confirmar que serve.

## Prova 1: o Word
**Pergunta:** os casos difíceis do Apud saem bem num .docx feito por um gerador de Word, e quanto custa fazê-los?

**Como fazer:**
- Monte um .docx pequeno de teste (script descartável; a biblioteca `docx` do npm é a candidata, mas **escolha e justifique**, olhando licença e o que ela cobre) com os casos abaixo.
- Gere também o PDF do mesmo conteúdo no Apud (conversor atual) para comparar lado a lado.
- **Abra o .docx no que houver no ambiente** (por exemplo, o LibreOffice, se existir ou se instalar) e converta para PDF para olhar as páginas. **Diga com clareza o que isso prova e o que não prova:** o LibreOffice não é o Word. O que só o Word de verdade mostra, peça ao Francisco (veja "O que depende do Windows").

**Casos a testar (os que o plano já citou):**
1. **Título na mesma linha do parágrafo** (níveis 4 e 5 da APA): o título em negrito, com ponto, seguido do texto.
2. **Recuo das referências:** a primeira linha na margem e as seguintes recuadas (recuo "deslocado"), com espaço entre elas.
3. **Nota de rodapé com filete** (o fio curto antes da nota), na forma da ABNT.
4. **Páginas antes do texto em algarismos romanos** e o texto em algarismos arábicos recomeçando em 1: a mudança de numeração por seção, com o número que **conta mas não aparece** (a folha de rosto, por exemplo).
5. **Frente e verso:** margens invertidas (interna e externa), número à esquerda no verso, seção primária em página ímpar.

**Mais, se couber sem esforço:**
- o número de página no cabeçalho, à direita, a 1,27 cm do topo (APA);
- a entrelinha "como no Word" (1,5 em Times 12 = 20,7 pt), que o Apud já calcula assim;
- sumário e listas com pontilhado e página (campo do Word ou texto fixo: **diga qual** e o que cada um custa);
- tabela com bordas só em cima e embaixo, e o "(continua)" em tabela longa (provavelmente fica de fora: diga se sim ou não).

**O que entregar:** o documento **`claude/prova-v2-word.md`** com:
- uma tabela, caso a caso: sai bem / sai com ressalva / não sai, com a explicação em uma ou duas frases e **como o gerador faz** (qual recurso do Word usa);
- a biblioteca escolhida e por quê (licença, manutenção, o que não cobre);
- o que isso muda no plano da etapa 6 (por exemplo, "o sumário vai como campo do Word, e o número das páginas só aparece depois de atualizar", ou "os filetes da nota saem iguais");
- uma estimativa honesta do tamanho da etapa 6 (pequena, média, grande) e do que a 3j, 3k, 3l e 3m devem **guardar** no formato para o Word conseguir fazer depois;
- **se algum caso não sai, o que o Apud deve fazer** (avisar na exportação? sair simplificado?).

## Prova 2: o motor de referências
**Pergunta:** qual processador de CSL monta a lista de referências do Apud **fora do Typst**, com a mesma forma de hoje, e com quais ressalvas?

**Candidatos (decisão 9):**
- **citeproc-js** (o do Zotero): o mais completo; licença CPAL/AGPL, **a conferir com cuidado** (dá para distribuir dentro do Apud?);
- **hayagriva** (o que o Typst já usa): MIT/Apache; menos completo; rodaria do lado Rust do Tauri.

**Como fazer:**
- Use os **trabalhos de teste**: o TCC ABNT (`npm run trabalho-de-teste`, 27 obras) e os dois artigos de `testes/artigos/` (UNIVALI/ABNT e Revista de Psicologia Política/APA), com as referências já no formato do Apud (`src/documento/referencias.ts`, `src/citacoes/hayagriva.ts`).
- Converta as referências para o que cada processador aceita (CSL-JSON para o citeproc-js; o formato do hayagriva) e monte a lista **como texto**, fora do Typst.
- Compare com **a lista que o Apud monta hoje** (o gabarito dos artigos e o PDF atual): item por item.
- Estilos e termos: os estilos CSL do Apud estão em `modelos/estilos/abnt.csl` e `apa.csl`. Os estilos de revistas e universidades e os termos em pt-BR (locales) vêm do repositório do Zotero/CSL no **GitHub** (`citation-style-language/styles` e `citation-style-language/locales`), que o ambiente alcança. Os pacotes saem do npm e do crates.io.

**Perguntas que a prova precisa responder (as do plano):**
1. **Qual sai igual ao que o Apud monta hoje** nos dois trabalhos de teste (ABNT e APA)? Liste as diferenças, uma por uma, e diga se são do processador ou do estilo CSL do Apud.
2. **A licença serve** para distribuir o Apud (instalador de computador, e depois possivelmente uma versão na nuvem)? Se a resposta for "depende", diga do que e **peça ao Francisco para decidir**; não decida licença sozinho.
3. **Tamanho e velocidade dentro do app:** quanto o instalador cresce, quanto tempo leva montar uma lista de 30 obras e de 200, e se roda no worker do navegador ou só do lado Rust.
4. **Quantas opções do módulo G funcionam num estilo importado.** Teste com **dois ou três estilos reais** do repositório do Zotero: uma variação da ABNT de universidade e uma revista de Psicologia que usa APA. Diga quais opções (o limite do et al., prenomes por extenso ou iniciais, "e" ou "&", as maiúsculas, o nome abreviado da revista, as palavras como "Disponível em:") dá para mudar **por cima** do estilo sem editá-lo, e quais só funcionam nos estilos do Apud (as marcas, decisão 10).
5. **Os termos em pt-BR estão completos?** (meses, "Disponível em", "Acesso em", "In:", "org.", "ed.").
6. **Como ficariam as notas e o numérico:** a forma completa na primeira vez e a curta depois, o "Ibid." e a renumeração. Teste com um estilo de notas e um numérico (Vancouver) do repositório.
7. **Os estilos de MLA, Chicago (notas e autor-data) e Vancouver saem bem?** Isso confirma que eles entram **depois da V2 só como modelos** (decisão 16).
8. **O que o processador aceita como dados** (CSL-JSON) e como isso casa com o formato de referência do Apud. É a base da importação e da exportação de referências (5f): diga o que se perde nas duas direções (campos do Apud sem lugar no CSL-JSON e o inverso).
9. **A citação no texto num estilo importado** (decisão 17): o processador faz? Fica igual ao motor do Apud (`src/citacoes/motor.ts`) para o caso comum? Isso decide qual das duas soluções a 5a vai usar.
10. **A ordem da lista e as letras (2020a, 2020b):** o processador acerta a ordem da ABNT 6023:2025 (obras do mesmo autor pelo título, e não pelo ano) e a da APA? E consegue **mover uma referência "só esta"** (decisão 15), ou isso é por cima do processador?

**O que entregar:** o documento **`claude/prova-v2-motor-referencias.md`** com:
- a **recomendação**: qual processador, e por quê, em um parágrafo que o Francisco entenda sem saber programar;
- uma tabela com as 10 perguntas e as respostas, com os números medidos (tamanho, tempo) e os casos que **falharam**;
- a lista de diferenças por item nos dois trabalhos de teste;
- o que isso muda na **5a**, na 4a/4b (estilo importado), na 5c, na 5f e nas partes "Sistemas";
- os riscos que sobram e o **plano B** da decisão 14: se a prova mostrar um bloqueio sério (nenhum processador com licença que sirva, ou a ABNT saindo errada demais), **pare e volte a conversar com o Francisco antes de escrever a 5a**.

## O que depende do Windows (peça só isto, no fim)
- **Abrir o .docx de teste no Word de verdade** e dizer o que se vê (o Claude manda o arquivo e uma lista de 5 a 8 coisas a conferir, em linguagem simples). Mande o arquivo com `SendUserFile` e, se o Francisco pedir, salve também na pasta dele.
- Mais nada: o processador de referências se testa por inteiro no ambiente.

## Decisões que o Claude pode tomar e depois contar
- A biblioteca de .docx, desde que a licença permita distribuir.
- Quais estilos reais do repositório do Zotero usar na prova (dois ou três, e diga quais).
- Quais casos extras do Word incluir.

## Perguntar antes ao Francisco
- **Licença** (se não for livre sem condições para distribuir).
- Qualquer coisa que **mude a ordem ou o conteúdo das partes** do plano de `claude/v2-modelos-configuraveis.md`: apresente o que a prova mostrou, **proponha** a mudança e espere a resposta (o documento só é reescrito depois do "sim").
- Um bloqueio sério em qualquer prova: pare e converse.

## Ao fim das provas
1. **Grave** `claude/prova-v2-word.md` e `claude/prova-v2-motor-referencias.md` no projeto (cada uma pode sair assim que ficar pronta; **mande a primeira ao Francisco antes de começar a segunda**, para ele poder redirecionar).
2. **Proponha, em linguagem simples, o que muda no plano** e, depois do "sim", reescreva inteiro `claude/v2-modelos-configuraveis.md` (as decisões 9 a 17 e a ordem). Se a prova decidir o processador, a **decisão 9** passa a dizer qual.
3. Acrescente um parágrafo em `claude/estado-do-projeto.md` (seção "Versão 2") e o mapa em `claude/instrucoes-de-trabalho.md` (as duas provas viram documentos de consulta).
4. **Tire de `claude/pendencias.md`** o que for resolvido e anote o que as provas deixaram.
5. **Faça a "Arrumação dos documentos" que ainda falta** em `claude/pendencias.md` (itens 1 a 7), se sobrar tempo e o Francisco quiser: são só documentos. O `claude/v2-decisoes.md` é grande: grave em partes.
6. Se o Francisco pedir, **escreva o prompt da próxima parte: a 3j (Abertura completa)**. A 3j-1 (por dentro, **Opus**) inclui a correção da citação longa da APA (`claude/pendencias.md`, item 1) e a troca dos comentários "o verificador da versão 2 vai avisar" no `modelos/abnt.txt`. A 3j-2 (telas, Sonnet) inclui a **Abertura recolhida por padrão** (decisão 32).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Não deve ser preciso abrir PR nesta conversa. Se abrir (por exemplo, se o Francisco aprovar levar um estilo de teste ao repositório): `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`; merge só depois do "sim"; push com `git -c push.negotiate=true push`; se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes (npm, pip, crates) e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom. Para olhar páginas, o Chrome de verdade está em `/usr/bin/google-chrome` (Playwright em Python).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro. O `claude/estado-do-projeto.md` e o `claude/v2-decisoes.md` são grandes: grave-os em partes, ou use documentos separados, para não estourar o limite de uma resposta.
- **Commits e PRs (se houver):** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
