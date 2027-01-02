# Modelos do Apud (versão 2)

Esta pasta guarda os modelos que vêm no Apud. Um modelo diz como cada elemento
do trabalho fica no PDF: a fonte do texto, o destaque dos títulos, o recuo da
citação longa, os campos da capa. Cada modelo é um arquivo de texto, que abre no
Bloco de Notas.

| Arquivo | O que é |
| --- | --- |
| `em-branco.txt` | O modelo **Em branco**: a raiz de todos os outros, com valores neutros |
| `abnt.txt` | ABNT (NBR 14724:2024, 6023:2025, 10520:2023, 6024:2012, 6027:2012, 6028:2021) = Em branco + diferenças |
| `apa.txt` | APA 7ª edição = Em branco + diferenças |
| `exemplos/` | Exemplos: o modelo de uma faculdade, que herda da ABNT, e o da peça trocável das citações (a forma da ABNT com as citações da APA) |
| `estilos/abnt.csl` e `estilos/apa.csl` | Estilos de citação no formato do Zotero (CSL), que montam a lista de referências |
| `estilos/vancouver-nlm.csl`, `estilos/nlm-citation-sequence.csl` e `estilos/ieee.csl` | Os estilos prontos (14a-2): o Vancouver (o dependente e o pai) e o IEEE, cópias sem mudança do repositório de estilos do CSL (CC BY-SA 3.0). Ver "Os estilos prontos" abaixo |
| `estilos/termos/` | Os termos do CSL dos seis idiomas do trabalho, pt-BR, en-US, es-ES, fr-FR, it-IT e de-DE ("Disponível em", os meses, "org."; os cinco de fora entraram na 3n-3a), do repositório citation-style-language/locales (CC BY-SA 3.0). Desde a parte 5a, a lista é montada pelo citeproc-js, fora do Typst, e ele lê estes termos. Depois de trocar um arquivo, rode `npm run termos-do-csl`. **O `locales-pt-BR.xml` tem uma mudança do Apud** (R27o-2): a edição é feminina ("42ª ed.", e não "42º ed."), por duas linhas marcadas com um comentário no arquivo; ao trocá-lo, ponha-as de novo (`src/citacoes/edicao-e-numero-do-artigo.test.ts` avisa) |

Os modelos ABNT e APA continuam os perfis da versão 1: cada regra foi para o
elemento a que pertence, com a mesma origem, a mesma situação e o mesmo
comentário, e nenhum valor mudou (um teste conferiu regra por regra na etapa 1;
os perfis antigos ficam no histórico do GitHub, até a revisão `1c3d1b3`). A
garantia de hoje é o gabarito do código: o documento de prova, os dois artigos e
três trabalhos extras precisam sair com o mesmo código Typst da versão 1, letra
por letra (`testes/prova/codigo/`, `npm run codigo`).

## A árvore de elementos

Os elementos formam uma árvore. Cada um segue o de cima até ser mudado: o
Nível 2 que não diz a fonte usa a de Títulos, que usa a do Texto. O Texto é a
raiz, e tudo herda dele (até a capa e o número da página).

```
Texto
├ Página › Número da página
├ Parágrafo
├ Títulos › Nível 1 (› Título sem número, › Título repetido), Nível 2 … Nível 5
├ Listas · Citação longa · Nota de rodapé · Equações
├ Ilustrações › Figura, Tabela (› Quadro), Identificação, Fonte e nota
├ Lista de referências
├ Abertura › Capa, Folha de rosto, Página de título (cada uma com as suas peças),
│            Dedicatória, Epígrafe, Agradecimentos, Resumo (› Palavras-chave),
│            Sumário, Ficha catalográfica, Errata, Folha de aprovação (com as
│            peças Data de aprovação e Banca), Listas (› de ilustrações, de
│            tabelas, de siglas, de símbolos), Página em branco (solta)
├ Depois do texto › Glossário, Apêndice, Anexo
└ Citações e referências
```

O "Título repetido" ("repetir no começo do texto") diz só se um trabalho novo começa pelo título
do trabalho. Na tela, a regra se chama "Trabalho novo começa pelo título".

A lista completa, com o que cada elemento aceita, está em
`src/modelos/elementos.ts`.

## Como ler um modelo

```
modelo: ABNT
herda de: Em branco, revisão 1
versão: 2025
normas: NBR 14724:2024 · 6023:2025 · 10520:2023
conferido em: 02/12/2026
revisão: 10
data da revisão: 24/11/2026
nota da revisão: o que mudou nesta revisão

== Títulos › Nível 1 ==
# A NBR 6024 manda diferenciar os níveis, mas não diz como.
destaque: maiúsculas, negrito | NBR 6024:2012 (UFSCar) | ajustável
```

- **A ficha**, no começo: o nome do modelo, de quem ele herda (o Em branco não
  herda de ninguém), a versão da norma, a revisão, a data e o que mudou.
  Os modelos que vêm no Apud ainda levam duas linhas opcionais (17b), que o
  cartão do modelo mostra na galeria e no seletor: `normas:` (as normas com o
  ano, como estão no cartão) e `conferido em:` (o dia, no formato dia/mês/ano,
  em que alguém conferiu o modelo com as normas). Elas não vão para o .apud
  nem para o .apudmodelo: o trabalho e o modelo da pessoa não carregam as
  normas do modelo de onde vêm; o cartão deles diz "sobre a ABNT, revisão 23".
  O nome do modelo é só "ABNT" (sem o ano); o ano da norma mora em `normas:`.
- **A peça trocável das citações** (desde a parte 4a-2, decisão 12): a linha
  `citações de: APA 7, revisão 17`, na ficha, traz de outro modelo as regras
  de Citações e referências inteiras (com o estilo CSL) e a forma da Lista de
  referências (o título, a entrelinha, o espaço entre as referências e o recuo
  das linhas seguintes). Assim sai, por exemplo, a forma da ABNT com as
  citações e as referências da APA (`exemplos/abnt-com-citacoes-da-apa.txt`).
  O que o próprio modelo escreve vale por cima. Como `herda de`, ela fica presa
  a uma revisão, e o Apud avisa quando o outro modelo muda.
- **Cada seção** (`== ... ==`) é um elemento, pelo caminho na árvore.
- **Cada linha** é `propriedade: valor | origem | situação`:
  - a **origem** diz de onde vem o valor (a norma e o manual onde foi conferido);
  - a **situação** é opcional: sem nada, o valor é confirmado; `ajustável`
    quer dizer que a norma não fixa: o valor é o padrão, e cada trabalho pode
    trocar (vale para faculdades, revistas e para quem não está numa faculdade); `escolha: a, b`
    dá as opções; `desligada` guarda a regra sem efeito.
- **O comentário** (`#`) logo acima de uma linha, sem linha em branco no meio,
  fica guardado junto com o valor: é a decisão por trás dele.

Um modelo guarda só o que muda em relação ao modelo de onde vem. O que ele não
disser vem do modelo de cima, e assim até o Em branco.

### Atalhos

Algumas linhas escrevem várias propriedades de uma vez:

| Atalho | Onde | Escreve |
| --- | --- | --- |
| `margens` | Página | as quatro margens |
| `fonte e tamanho` | Texto | a fonte e o tamanho ("Arial 11 pt") |
| `distância das bordas` | Número da página | a distância vertical e a lateral |
| `espaço antes e depois` | qualquer elemento | o espaço antes e o depois |
| `marcador` | Listas | o marcador das listas em sequência e sem sequência |

Um atalho é só um jeito de escrever: cada valor fica por si, e a pessoa muda um
sem mudar o outro. Por isso a situação `escolha: …` não vale num atalho (o
programa mostra o erro): escreva cada valor na sua linha.

### Os espaços

Os espaços (antes, depois, entre as referências, para a assinatura) aceitam
linhas em branco do Texto, como `1 linha`, `2 linhas`, `1 linha em branco` e
`nenhuma`, e, desde a parte 4a-1 (decisão 18), também a meia linha e os pontos,
como o Word mede: `meia linha`, `1,5 linha`, `2,5 linhas`, `6 pt`, `4,5 pt`.
As linhas vão de meia em meia, até 5; os pontos, até 72 pt. A linha é a do
Texto: na ABNT (12 pt e 1,5), 20,7 pt; na APA (12 pt e duplo), 27,6 pt.

### Os quatro grupos

Cada propriedade é de um grupo (decisão 3 da versão 2):

- **Aparência:** fonte, tamanho, entrelinha, alinhamento, recuos, destaque e
  espaço em volta.
- **Montagem:** as partes e a ordem delas (rótulos, separadores, campos da capa).
- **Opções:** comportamentos prontos (numerar os títulos, pôr em maiúsculas,
  começar em página nova, título na mesma linha do texto, ponto final da
  citação longa). Só as que a norma ainda não pede ficam sem efeito, e o
  modelo diz isso na própria linha.
- **O que a norma diz:** regras que o Apud guarda e ainda não aplica sozinho
  (a extensão do resumo, a pontuação das alíneas), com o mesmo nome que tinham
  nos perfis.

As regras de **Citações e referências** são uma lista só, a mesma em qualquer
modelo, de qualquer norma (desde a parte 5a-3; a lista fica em
`src/modelos/citacoes.ts`), com os nomes dos perfis da versão 1. Cada regra que
o Apud aplica tem um valor em todo modelo: o Em branco dá o valor neutro (o que
vale quando a norma não diz nada), e a ABNT e a APA escrevem o seu. Exemplo:
`citação, entidade subordinada` é `o nome inteiro` no Em branco e `só a
entidade principal` na ABNT (na APA, desde a 5g-2, `só a entidade mais
específica`, com os órgãos de cima como editora na lista: APA 7, 9.11). Por isso uma regra dessas não pode ficar
`desligada`: para não aplicar, escreva o valor neutro. As regras que só dizem o
que a norma pede (`citação, várias obras`, os modelos de referência) podem ficar
desligadas.

O MLA e o Chicago (depois da V2) saem só com os valores das mesmas regras:
`citação, ano: não mostrar`, `citação, depois do autor: espaço` e `citação,
rótulo da página: nenhum` dão "(Silva 23)".

O que cada valor muda num estilo CSL é do próprio estilo, e não da norma: a
marca `<!-- apud: nome da regra -->` fica no arquivo .csl, logo antes do
elemento que a regra comanda, e o ajuste de cada valor está em
`src/citacoes/estilos.ts`. A mesma regra pode mudar coisas diferentes em cada
estilo. Desde a 5c, as regras que só valiam pelas marcas e tinham uma igual
entre as mudanças por cima do estilo (os prenomes, o sobrenome em maiúsculas,
"Disponível em", "Acesso em" e os meses) viraram uma só: as `estilo, …`, que
valem em qualquer estilo (ver "O estilo importado de uma revista"). Nos
estilos do Apud, o sobrenome em maiúsculas continua escrito pelo Apud, por
causa da entidade subordinada (BRASIL. Ministério da Saúde).

Desde a 5c, também:
- **as Escolhas do autor** são parte desta lista: o nome curto e a explicação
  de cada uma ficam junto da regra (`src/modelos/citacoes.ts`), e a tela segue
  a ordem da lista;
- **autores diferentes com o mesmo sobrenome:** `citação, mesmo sobrenome e
  iniciais` diz o que fazer quando as iniciais também coincidem (a ABNT, os
  prenomes por extenso; a APA, só o sobrenome);
- **a instituição em partes** (a jurisdição e a sigla, quando o cadastro as
  tem à parte): `referências, jurisdição do órgão` (antes do órgão ou não) e
  `citação, sigla da instituição` (não usar, só a sigla, ou apresentar na
  primeira citação);
- **a ordem do mesmo autor** (`citação, mesmo autor e ano, ordem das letras`)
  vale também na lista do abnt.csl: "pela data" põe a lista em ordem
  cronológica, com as letras 2020a e 2020b na mesma ordem.

Desde a 5c-2:
- **`citação, autor na chamada: maiúsculas`** põe em maiúsculas só a entrada
  entre parênteses, (SILVA, 2019), e deixa a da frase em maiúsculas e
  minúsculas, Silva (2019), como a NBR 10520:2002 fazia (antes, o motor punha
  as duas em maiúsculas, o que nenhuma norma pede). No modelo ABNT, a regra é
  uma escolha: maiúsculas e minúsculas (NBR 10520:2023, o padrão) ou
  maiúsculas (a forma até 2022);
- **as notas na tela** (`src/modelos/notas-das-regras.ts`): uma regra que só
  um estilo do Apud lê pelas marcas (as palavras sem
  local e sem editora) mostra "neste estilo não muda nada" num modelo com
  outro estilo; a sigla, a jurisdição e a ordem "pela data" dizem quando
  dependem do cadastro.

## Os modelos da pessoa

Desde a parte 4a-2, a pessoa pode ter os próprios modelos, feitos a partir de
outro, em quantos níveis quiser (APA › revista › a cópia dela). Eles ficam em
`Documentos\Apud\Arquivos do Apud\Modelos` (até a R3g-3, em `Documentos\Apud\Modelos`),
um arquivo `.apudmodelo` por modelo, e são o mesmo
arquivo que se manda para outra pessoa. As telas para criar, mudar, mandar e
importar chegam na parte 4b.

- Um modelo da pessoa guarda o que muda em relação ao de onde vem, como os
  desta pasta, e fica preso à revisão dele.
- Ele é escrito pelo Apud, em JSON (como a cópia do modelo dentro do .apud), e
  não à mão.
- Cada um tem um **código** próprio (`m-` e 12 letras e números), que não muda
  quando o modelo é renomeado: é por ele que os modelos de baixo e os
  trabalhos o acham. Os desta pasta se acham pelo nome.
- Um modelo da pessoa não pode ter o nome de um que vem no Apud (ABNT, APA, Em
  branco).
- Desde a parte 4a-4, ele pode trazer **os dados da instituição** (decisão 5):
  a logo, o nome da instituição, o curso e a cidade. Um trabalho novo recebe o
  nome, o curso e a cidade já preenchidos (depois, são do trabalho), e a logo
  sai na capa quando as faixas do modelo pedem `logo` (por exemplo, `peças do
  topo: logo, instituição, curso, autor`). Sem logo no modelo, a peça não sai.
  Uma segunda logo (a do instituto, R27o-4) entra como `segunda logo`, logo
  depois da primeira: `peças do topo: logo, segunda logo, instituição`. As duas
  saem na mesma linha, uma em cada lado.
  A logo vai inteira no arquivo do modelo e na cópia do modelo dentro do
  trabalho.
- Desde a parte 3n-1a, os dados da instituição podem trazer também **a imagem
  de fundo** (o papel timbrado, a moldura), que viaja como a logo. Onde ela
  aparece é regra da Página (`imagem de fundo: em nenhuma página | todas as
  páginas | só a capa | só as páginas do texto` e o tamanho); sem a imagem no
  modelo, a regra não tem efeito.
- **O arquivo para mandar a outra pessoa** é o mesmo `.apudmodelo`, com os
  modelos da pessoa de onde ele vem (`deCima`), para quem recebe conseguir
  usar. Os modelos que vêm no Apud não vão: quem recebe já os tem.
- **Importar** confere o arquivo e recusa, explicando, um arquivo estragado,
  de um Apud mais novo ou sem um modelo de cima. Quando a pessoa já tem um
  modelo com o mesmo código, o Apud compara: igual, nada muda; o recebido é
  mais novo, ele oferece atualizar o dela; mais velho ou diferente, o recebido
  entra como cópia, com "(recebido)" no nome, sem mexer no dela
  (`src/modelos/importar.ts`).
- O formato está explicado em `src/modelos/arquivo-de-modelo.ts`.

## O estilo importado de uma revista

Desde a parte 4a-3, um modelo da pessoa pode usar o estilo CSL de uma revista
ou universidade (um dos estilos do Zotero, ou o arquivo `.csl` que a revista
manda), no lugar do `abnt.csl` e do `apa.csl` do Apud. A tela para importar
chega na parte 4b.

- **O modelo guarda o estilo** no arquivo `.apudmodelo` e, se ele for
  dependente (só aponta para outro estilo, o "pai"), o pai também. **O
  trabalho leva uma cópia dos dois** dentro do `.apud`, para abrir igual mesmo
  sem o modelo.
- **A regra `estilo csl`** diz o nome do arquivo do estilo importado. Um estilo
  importado não pode ter o nome de um estilo do Apud: a APA do Zotero entra
  como `apa-importado.csl`.
- **Os dados vão como o Zotero os daria.** As regras de Citações e referências
  que mudam a lista pelas marcas do Apud (`referências, sem local`,
  `referências, sem editora`...) não mexem num estilo importado, que não tem
  marcas. Ao importar, as mudanças por cima que o modelo de cima escreve para o
  estilo dele (a ABNT: o sobrenome em maiúsculas, os prenomes, as palavras, os
  meses) voltam a `como no estilo`; o que o próprio modelo escreve continua.
- **As mudanças por cima do estilo** funcionam em qualquer estilo, também nos
  do Apud. O Apud muda o arquivo do estilo por programa, ao carregar, e o
  arquivo guardado não muda. `como no estilo` (o valor do Em branco) não muda
  nada: sem pedido, a lista sai como no Zotero. Valem só na lista de
  referências, menos o et al., que tem uma regra para a citação e outra para
  a lista:
  - `estilo, et al. na citação` e `estilo, et al. na lista`: `todos os
    autores`, `a partir de 4 autores` (o primeiro e et al.) ou `a partir de 7
    autores, os 6 primeiros`;
  - `estilo, prenomes`: `por extenso` ou `iniciais`;
  - `estilo, antes do último autor`: `e`, `&` ou `nenhum`;
  - `estilo, sobrenome`: `maiúsculas` ou `como escrito`;
  - `estilo, rótulo do endereço` ("Disponível em"), `estilo, rótulo do
    acesso` ("Acesso em"), `estilo, in` ("In") e `estilo, meses` (as 12
    abreviaturas). São termos do idioma: só mudam quando o estilo usa o termo,
    e não a palavra escrita direto (199 dos 2.866 estilos do catálogo, nenhum
    em pt-BR). Desde a 5c, o Apud acerta a palavra ao jeito do estilo: tira os
    dois-pontos quando o estilo já os põe depois do termo, e, quando o estilo
    escreve o acesso em dois termos ("acesso" e "em", como a UFRGS), tira o
    segundo;
  - `estilo, nome da revista` (desde a 5c): `abreviado` pede a forma curta,
    que vem do campo da referência (sem ela, sai o nome inteiro), e `por
    extenso` tira a forma curta de um estilo que a pede (o Vancouver);
  - **a forma das referências** (R27o-5), onze regras que servem para chegar à
    forma que uma revista pede, a partir do estilo mais parecido:
    `estilo, título do artigo`, `estilo, título do livro`, `estilo, nome da
    revista, destaque`, `estilo, ano`, `estilo, volume e páginas`, `estilo,
    páginas`, `estilo, data do artigo`, `estilo, entre a cidade e a editora`,
    `estilo, data do acesso`, `estilo, endereço entre < >` e `estilo,
    partículas nas iniciais`. Os valores estão em `src/modelos/citacoes.ts`.
    As duas de destaque ficaram no lugar de `referências, destaque do título`,
    que só valia nos estilos do Apud; um arquivo antigo é convertido ao abrir.
- **As maiúsculas nos títulos** (a 5c conferiu): o citeproc-js só muda a caixa
  dos títulos de obras em inglês, e o Apud não diz o idioma da obra; os títulos
  saem como escritos em qualquer estilo. Por isso não há regra para elas.
- **O recuo das linhas seguintes da lista** aceita `como no estilo`: 1,27 cm
  se o estilo pede o recuo, nenhum se não pede. Ao importar, o modelo passa a
  ter esse valor; a pessoa pode trocar.
- **A citação no texto vem do estilo** (desde a 4a-3b): "(Silva, 2019, p.
  15)", "(1)", "(Silva 15)", como a revista faz. As regras de Citações e
  referências que montam a chamada no motor do Apud (o separador entre os
  autores, o et al. da chamada, o rótulo da página...) não mexem num estilo
  importado. O Apud acrescenta só o que é dele, pelas regras do modelo: o apud
  (`citação de citação, …`), o grifo (`citação, destaque seu`), a tradução
  (`citação, tradução sua`), a fala de participante e o localizador que não é
  página ("art. 5", "local. 7"). Os avisos (página que falta, obra sem data)
  também continuam do Apud.
- **Um estilo de notas** (a citação numa nota de rodapé, como o Chicago notas
  e a ABNT notas) entra desde a 14d-3: o estilo manda, e cada citação vira uma
  nota, seja qual for o `sistema de chamada`. O Apud conta as notas (as da
  pessoa e as do estilo numa numeração só), e o processador escreve o conteúdo.

## Os estilos prontos

Desde a parte 14a-2 (decisão 16 da V2), o Vancouver e o IEEE vêm no Apud como
**estilos prontos**: servem a qualquer modelo, sem importar nada. O MLA e o
Chicago vão pelo mesmo caminho, depois da V2.

- **Os arquivos** são cópias sem mudança do repositório de estilos do CSL
  (https://github.com/citation-style-language/styles, commit `92058423`, de
  30/11/2026; licença Creative Commons Attribution-ShareAlike 3.0, dita no
  bloco `<rights>` de cada um):
  - o **Vancouver** é o dependente `vancouver-nlm.csl` ("Vancouver – NLM
    (citation-sequence)", as recomendações do ICMJE), com o pai
    `nlm-citation-sequence.csl`. Desde jan/2026, o repositório não tem mais o
    `vancouver.csl` independente;
  - o **IEEE** é o `ieee.csl`.
- **Os nomes** são os que o estilo ganha ao ser importado do catálogo: importar
  o mesmo estilo pelo catálogo dá o mesmo nome.
- **Contam como estilos importados** (a seção acima vale para eles): o
  processador do Zotero monta a citação e a lista, e o modelo que usa um
  deles guarda uma cópia do estilo e do pai, que o `.apud` também leva. A
  cópia vence a do programa: o trabalho abre igual mesmo se o Apud trocar o
  arquivo depois. Um modelo escrito à mão pode pôr `estilo csl:
  vancouver-nlm.csl` sem a cópia: o Apud usa o do programa.
- **O estilo manda no sistema de chamada:** com o Vancouver ou o IEEE, a
  chamada e a lista saem numeradas, seja qual for a regra `sistema de
  chamada`; com um estilo de revista em autor e data, a regra "numérico" não
  muda nada, e "notas" também não (desde a 14d-1, o sistema de notas do Apud
  só vale nos estilos dele; as expressões latinas da 14d-2 também). A lista segue a ordem dos números, mesmo com a `ordem`
  "alfabética", e a lista por capítulo continua a numeração do trabalho.
- **A lista dos estilos** fica em `ESTILOS_PRONTOS`
  (`src/citacoes/estilo-importado.ts`). Para trocar um arquivo por uma versão
  nova do repositório do CSL, copie-o sem mudança, anote o commit aqui e rode
  `npm run conferencia`.

## Uma letra nova
As letras do trabalho são as de `FONTES_DO_TRABALHO` (`src/editor/janelinha.ts`),
no fim da lista. A Latin Modern (R22) é o exemplo de uma letra que vem com o
Apud. Uma nova precisa de:

- **O arquivo,** nos quatro estilos, em `public/fontes/`, sem conversão nem
  corte, e na lista `FONTES_DO_APUD` (`src/conversor/motor.ts`). Sem isso, o
  PDF sai em outra letra, sem aviso.
- **A licença,** ao lado do arquivo e na janela "Sobre" (`src/telas/Sobre.tsx`).
  Tem de permitir que a letra vá junto com o programa e dentro do PDF.
- **Os três nomes,** em `src/forma/letras.ts`: o da tela (que vai no .apud), o do
  Typst e o do Word. Eles vêm de linhas diferentes da tabela de nomes do
  arquivo, e muitas vezes não são iguais.
- **Os desenhos por tamanho, se a letra os tiver:** a Latin Modern usa o desenho de
  12 a partir de 11 pt (R27o-3). `nomeNoTypst` escolhe o desenho pelo tamanho, e
  por isso todo `size:` novo do conversor (`src/conversor/typst.ts`) passa por
  `comODesenho`. O desenho de 12 não tem negrito itálico nem um sobrescrito
  próprio: esses dois vêm do de 10.
- **A reserva:** a letra que entra quando falta um sinal (`fontes()`, em
  `src/conversor/typst.ts`), parecida com ela.
- **A amostra na tela:** um `@font-face` com o nome da tela (`src/tema/tema.css`).
- **A tabela de larguras,** lida do arquivo, normal e negrito
  (`src/word/largura-do-texto.ts`). O Word a usa para as colunas e as listas.
- **O que acontece no Word** de quem não a tem: a letra que fica no lugar, no
  `fontTable.xml` (`src/word/pos.ts`), e o aviso no Exportar
  (`src/exportar/formatos.ts`).
- **As normas:** nada a mudar nas regras. A letra e o tamanho são duas escolhas,
  livres em todas (R22b). Se a norma cita a letra como exemplo, ela entra no
  comentário da linha `fonte:` do modelo (como em `modelos/apa.txt`), com a
  revisão do modelo.
- **O teste que lê o PDF,** como `src/pdf/latin-modern.test.ts`: confere o nome da
  letra dentro do arquivo, só com as letras do programa.
- **A letra das equações,** se ela tiver a dela: sem isso, as fórmulas saem na
  STIX Two Math, que combina com quase todas (`src/equacoes/typst.ts`). As
  letras de matemática ficam em `public/fontes/matematica/` e na lista
  `FONTES_DAS_EQUACOES` (`src/conversor/motor.ts`), e o programa só as carrega
  quando o trabalho tem fórmula.

## Como atualizar um modelo quando a norma muda

1. Abra o arquivo (`abnt.txt` ou `apa.txt`) e troque o valor na seção do
   elemento. Exemplo: para mudar o recuo da citação longa, troque `4 cm` na
   linha `recuo à esquerda` da seção `== Citação longa ==`.
2. Atualize a origem da linha, se ela mudou.
3. Na ficha, some 1 à `revisão`, troque a `data da revisão` e escreva na
   `nota da revisão`, em uma linha, o que mudou.
4. Confira o modelo (veja abaixo). Um modelo com erro nunca é aplicado.
5. Confira o documento de prova: um valor que mudou de propósito muda também o
   gabarito do código; regrave com `npm run codigo -- --gravar` e explique no
   pull request.

Os trabalhos já criados guardam uma cópia do modelo dentro do .apud e não mudam
sozinhos. Desde a parte 4a-4 (a tela chega na 4b), o Apud compara a cópia com o
modelo de agora e mostra o que mudou, valor a valor, com o antes e o depois.
A pessoa aceita ou recusa cada mudança (`src/modelos/mudou.ts`):

- vale para qualquer nível: a revisão nova pode ser da ABNT, de um modelo da
  pessoa, de um modelo de cima dele ou do modelo de onde vêm as citações;
- o que não muda o PDF entra sozinho, sem pergunta: a fonte da regra, o
  comentário e as anotações da norma (o grupo "norma"). Uma revisão nova sem
  nenhuma diferença só atualiza o número na cópia;
- o que a pessoa recusa fica guardado no trabalho, e o Apud não pergunta de
  novo, a não ser que o modelo mude aquele valor outra vez.

Por isso, a `nota da revisão` e a origem de cada linha importam: são o que a
pessoa lê para decidir.

### Conferir sem instalar nada (pelo GitHub)

1. No GitHub, abra o arquivo do modelo e clique no lápis para editar.
2. Ao salvar, escolha "Create a new branch" e abra o pull request.
3. A verificação "Testes" roda sozinha. Se aparecer um X vermelho, clique em
   "Details": a conferência mostra cada erro com a linha e o que fazer.
4. Com tudo verde, os PDFs do documento de prova ficam para baixar na página da
   verificação, em "Artifacts".

### Conferir no computador

```
npm run conferir-modelos   # confere os modelos e mostra os erros, com a linha
npm run codigo             # o código Typst da prova e dos artigos, contra o gabarito
npm run prova              # o documento de prova, contra os gabaritos das listas
npm test                   # todos os testes
```
