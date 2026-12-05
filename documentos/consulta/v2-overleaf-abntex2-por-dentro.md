# Overleaf com o abnTeX2 por dentro: o que a ABNT em LaTeX oferece e o que falta no Apud (02/12/2026)

Complementa claude/v2-concorrentes.md (onde o Overleaf com o abnTeX2 já aparece na tabela), claude/v2-fastformat-o-que-se-altera.md, claude/v2-mettzer-por-dentro.md e claude/v2-zotero-por-dentro.md. **O Francisco escolheu 4 das 5 ideias em 02/12/2026** (seção 7): três viraram as ideias 35 a 37 de claude/v2-ideias-do-fastformat.md (decisão 37 de claude/v2-modelos-configuraveis.md), e as equações foram para depois da V2.

**Por que olhar:** o abnTeX2 é o jeito mais antigo e mais usado de fazer ABNT em LaTeX, e o Overleaf é onde quase todo mundo o usa. É também o caminho que as exatas escolhem, e o mais parecido por dentro com o Apud (um motor de composição escondido atrás do texto: LaTeX lá, Typst aqui).

**Como foi visto (02/12/2026):**
- **O código do abnTeX2** (github.com/abntex/abntex2, a classe `abntex2.cls`, o pacote de citações `abntex2cite.sty`, o arquivo de opções da bibliografia e os modelos de exemplo), lido inteiro no computador do Claude. Último commit no repositório: setembro de 2023.
- **A galeria de modelos do Overleaf** marcados com abnTeX e as páginas de planos do Overleaf, pela busca na web.
- **Sem conta no Overleaf:** não fez falta, porque o que interessa (as opções da ABNT) está no código do abnTeX2, e os recursos do Overleaf estão nas páginas públicas.

## Em cinco linhas
1. **O abnTeX2 parou nas normas antigas:** o próprio README diz seguir a NBR 6023:2002, a 10520:2002 e a 14724:2011. O Apud segue a 6023:2025, a 10520:2023 e a 14724:2024. **Estar em dia com a norma é um diferencial real do Apud.**
2. **No Overleaf, a ABNT vive em dezenas de modelos de universidades feitos pela comunidade**, cada um uma cópia do abnTeX2 com mudanças, muitos com "não é o modelo oficial" ou "use por sua conta". É o problema que a herança dos modelos do Apud resolve (a base da ABNT melhora, e o modelo da faculdade herda).
3. **Quase todas as opções do abnTeX2 o Apud já tem**, e com mais escolhas: títulos em maiúsculas por nível, o sumário da NBR 6027, o et al. na citação e na lista, o "e" ou "&", o destaque do título, o alinhamento da lista, o sobrescrito, as alíneas e subalíneas, o glossário, as listas de siglas e de símbolos, a ficha, a errata, a folha de aprovação e a folha que separa apêndices e anexos (ideia 22).
4. **O que o abnTeX2 tem e o Apud não:** **equações numeradas** (o ponto forte do LaTeX), **índice remissivo** (NBR 6034), **duas colunas** (eventos e algumas revistas) e **modelos para outros tipos de documento da ABNT**: projeto de pesquisa (NBR 15287), relatório técnico (NBR 10719), livro e folheto (NBR 6029) e slides.
5. **O Overleaf cobra pelo que o orientador mais usa:** os comentários são grátis, mas o controle de alterações e o histórico completo são pagos (no plano grátis, o histórico guarda só as últimas 24 horas), e a ligação com o Zotero e o Mendeley também. Serve de lição para o depois da V2 (orientador e histórico).

## 1. O abnTeX2: o que é e em que normas está
- **Uma classe de LaTeX** (`abntex2`, construída sobre a `memoir`), **um pacote de citações** (`abntex2cite`, com os estilos de bibliografia `abntex2-alf` e `abntex2-num` para o BibTeX) e **modelos de exemplo**: artigo, trabalho acadêmico, projeto de pesquisa, relatório técnico, livro, documento com glossário e slides.
- **As normas que ele segue** (segundo o README): NBR 6022:2018, **6023:2002**, 6024:2012, 6027:2012, **6028:2003**, 6029:2006, 6034:2004, **10520:2002**, 10719:2015, **14724:2011** e 15287:2011.
- **O que isso quer dizer na prática:** quem usa o abnTeX2 de fábrica escreve o autor em maiúsculas dentro dos parênteses, "(SILVA, 2020)", como a NBR 10520 pedia até 2023, e pode usar o traço no lugar do autor repetido na lista, que a NBR 6023 deixou de aceitar em 2018. A comunidade remenda com o pacote biblatex-abnt e com os modelos das universidades.
- **O pacote de citações também está nas normas antigas:** a opção `abnt-nbr10520` só vai até 2002, e a `abnt-nbr6023` até 2002.

## 2. As opções do abnTeX2, uma a uma, contra o Apud

**Da classe (a forma do trabalho):**

| Opção do abnTeX2 | O que faz | No Apud |
|---|---|---|
| `article` | forma de artigo (sem capa, seções sem página nova) | sim: a natureza do trabalho e os "menos em artigo" (página nova, referências) |
| `twocolumn` | texto em duas colunas | **não tem** (vem com a ideia 36, 3n-1) |
| `chapter=TITLE`, `section=TITLE`… | títulos de cada nível em maiúsculas | sim, e mais: o destaque de cada nível (negrito, itálico, maiúsculas) |
| `sumario=tradicional` ou `abnt-6027-2012` | o sumário do LaTeX ou o da NBR 6027 | sim (NBR 6027); o estilo e o recuo do sumário vêm com a ideia 20 (3n-2) |
| capa, folha de rosto, errata, folha de aprovação, dedicatória, agradecimentos, epígrafe, resumo, siglas, símbolos, ficha | os elementos da Abertura | sim, todos |
| `\partapendices`, `\partanexos` | a folha que separa os apêndices e os anexos | vem com a ideia 22 (3n-1) |
| `\tituloestrangeiro` | o título em outra língua | sim (o resumo em língua estrangeira, com o título dele) |
| alíneas, subalíneas, incisos | as listas da NBR 6024 | sim (a), b), c) e o travessão na sub-lista) |
| `\IBGEtab`, `\fonte`, `\nota` | a tabela do IBGE, a fonte e a nota | sim |
| glossário (com o pacote `glossaries`) | o glossário | sim (pares de termo e definição, em ordem alfabética) |
| índice (NBR 6034) | o índice remissivo | **não tem** (a regra está no modelo ABNT, `desligada`; vem com a ideia 35, 3n-2) |
| equações numeradas | a fórmula com "(1)" à direita | **não tem** (a regra está no modelo ABNT, `desligada`; o Apud não tem bloco de equação; depois da V2) |

**Do pacote de citações e da bibliografia:**

| Opção do abnTeX2 | O que faz | No Apud |
|---|---|---|
| `alf` ou `num` | autor-data ou numérico | autor-data, sim; numérico, nos Sistemas |
| `foot` | as referências em nota de rodapé | nos Sistemas (o sistema de notas) |
| `overcite` | a chamada numérica em sobrescrito | nos Sistemas |
| `abnt-etal-cite`, `abnt-etal-list` (0 a 5) | quantos autores antes do et al., na citação e na lista | sim (`estilo, et al. na citação` e `na lista`) |
| `abnt-etal-text` (normal, itálico, nenhum) | como se escreve o et al. | sim (o itálico do et al. é do estilo) |
| `abnt-and-type` (e, &) | "e" ou "&" | sim (`estilo, antes do último autor`) |
| `abnt-emphasize` (negrito, itálico) | o destaque do título na lista | sim |
| `bibjustif` ou `bibleftalign` | a lista justificada ou alinhada à esquerda | sim (o alinhamento da lista, 5c-1) |
| `abnt-full-initials` | prenomes por extenso ou iniciais | sim (`estilo, prenomes`) |
| `abnt-missing-year` (s.d. ou nada) | a obra sem data | sim (o marcador "s.d." e as datas incertas) |
| `abnt-repeated-author-omit` | o traço no lugar do autor repetido | **não, de propósito:** a NBR 6023 deixou de aceitar em 2018 |
| `abnt-thesis-year` | qual ano da tese sai (o da defesa, o do título ou os dois) | não (pouco usado) |
| `abnt-doi` (link, expandido) | como sai o DOI | o estilo decide |
| `abnt-substyle` (COPPE, UFLA) | variações de duas instituições, escritas no próprio pacote | sim, e melhor: qualquer instituição faz o seu modelo (herança, decisão 4) |
| `\citeonline`, `\citeauthor`, `\citeyear` | o autor no texto, só o autor, só o ano | sim (a narrativa, "nome completo" e "só o ano", 5c-1) |
| `\apud` | citação de citação | sim |
| `\cfcite` (cf.) | "cf." antes da citação | vem com a ideia 31 (texto livre antes da citação, 5d) |
| `\Idem`, `\Ibidem`, `\opcit`, `\loccit`, `\passim`, `\etseq` | as expressões latinas das notas | nos Sistemas ("expressões latinas que o estilo não tiver"); hoje `desligadas` no modelo ABNT |
| `\citeifnotcited`, `\nocite` | a obra na lista sem citação | vem com a ideia 32 (obras consultadas, 5d) |

**Conclusão da conferência:** o modelo ABNT do Apud cobre tudo o que o abnTeX2 cobre na forma, menos as equações, o índice e as duas colunas, e está nas normas de agora.

## 3. Os modelos de documento do abnTeX2
- **Trabalho acadêmico** (tese, dissertação, TCC: NBR 14724) e **artigo** (NBR 6022): o Apud já faz os dois com o modelo ABNT.
- **Projeto de pesquisa (NBR 15287):** muda a Abertura (sem folha de aprovação, sem resumo obrigatório) e o texto (tema, problema, objetivos, justificativa, metodologia, **cronograma**, **orçamento**). No Apud, fica sendo o modelo ABNT ajustado pela pessoa (a proposta de um modelo pronto ficou de fora); o cronograma vem com a ideia 26 e o esqueleto de texto com a ideia 11.
- **Relatório técnico ou científico (NBR 10719):** folha de rosto própria e, no fim, o **formulário de identificação** (um quadro com os dados do relatório). O Apud não tem esse elemento (a proposta ficou de fora).
- **Livro e folheto (NBR 6029):** falsa folha de rosto, verso da folha de rosto, colofão. Fora do público do Apud por enquanto.
- **Slides (beamer):** fora do Apud.

## 4. O Overleaf
- **O editor:** o código LaTeX de um lado e o PDF do outro, com a compilação a cada mudança; um **editor visual** para iniciantes; ajuda nas fórmulas.
- **A galeria:** dezenas de modelos ABNT de universidades (UFC, UFPR, UFMG, UTFPR, UNISINOS, Mackenzie, UFOP, UFPA, UDESC…), quase todos cópias do abnTeX2 feitas por alunos ou professores, com avisos como "não é o modelo oficial", "em constante desenvolvimento", "use por sua conta". Um deles descreve a ABNT como normas "impossíveis de seguir".
- **Colaborar:** projetos compartilhados e comentários no plano grátis; **controle de alterações, histórico completo, ligação com o Zotero e o Mendeley, Git e Dropbox, só nos planos pagos**. No grátis, o histórico guarda as últimas 24 horas. Há plano de estudante.
- **IA:** recursos de IA com limite diário no grátis.

## 5. O que isso confirma no Apud
- **A norma em dia** (as fontes de cada regra, a revisão de cada modelo): o abnTeX2 mostra o que acontece quando a ferramenta para no tempo.
- **A herança dos modelos e o `.apudmodelo`** (decisões 4 e 6): no Overleaf, cada universidade copia o abnTeX2 e fica presa à cópia; no Apud, o modelo da faculdade herda da ABNT e recebe as correções.
- **A forma escondida e o texto limpo** (o Typst escondido): o Overleaf precisou criar um editor visual para os iniciantes.
- **As escolhas com fonte e o "fora da norma":** no abnTeX2, as opções são nomes em inglês dentro do código (`abnt-etal-cite=3`); no Apud, cada regra diz a norma de onde vem.

## 6. O que o Overleaf ensina para o depois da V2
- **O orientador:** os comentários são a parte grátis e mais usada; o controle de alterações é o que se paga. Para o Apud local, o caminho barato continua sendo o Word (claude/v2-concorrentes.md, lição 9).
- **O histórico:** o Overleaf limita o grátis a 24 horas. Um Apud no computador pode guardar o histórico inteiro de graça (lição 10), o que é um argumento a favor dele.

## 7. As ideias e o que o Francisco escolheu (02/12/2026)

| Proposta | Escolha | No plano |
|---|---|---|
| **O1.** Equações (fórmulas) numeradas | **adotada para depois da V2**, numa parte própria ("nos permite focar especificamente nelas para implementar da melhor forma possível") | depois da V2; a etapa 6 deixa o conversor do Word aberto a blocos novos |
| **O2.** Modelos ABNT de projeto de pesquisa (NBR 15287) e de relatório técnico (NBR 10719) | fora | — |
| **O3.** Índice remissivo (NBR 6034) | **adotada** | ideia 35, 3n-2 |
| **O4.** Texto em duas colunas | **adotada** | ideia 36, 3n-1 |
| **O5.** As normas com o ano e a data de conferência no cartão do modelo | **adotada** | ideia 37, Polimento |

O detalhe de cada ideia adotada (o que falta, o que muda no .apud, no PDF e no Word, e o modelo, Sonnet ou Opus) está na Parte 5 de claude/v2-ideias-do-fastformat.md, e o das equações na seção "Depois da V2" do mesmo documento.
