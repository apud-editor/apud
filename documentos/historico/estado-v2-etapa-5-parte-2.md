# Estado da V2: etapa 5, parte 2 (a 5c: as palavras e as opções das citações e das referências)

Registro da 5c, o item 10 da ordem de claude/v2-modelos-configuraveis.md. O prompt é claude/prompt-v2-etapa-5c.md; onde ele for mais velho, vale este documento. A 5a (o motor de referências e a lista única de regras) está em claude/estado-v2-etapa-5-parte-1.md.

- **5c-1 (por dentro, Opus): feita.** PR #92, merge em 02/12/2026 (commit d452265), depois do "sim" do Francisco, com as três verificações verdes ("testes" duas vezes e "windows").
- **5c-2 (as telas): feita.** PR #93, merge em 02/12/2026 (commit 0d59fa9, squash), depois do "sim" do Francisco, com as três verificações verdes. O que entrou está em "5c-2: o que entrou". **A seguir: a 5d** (claude/prompt-v2-etapa-5d.md).

## Escolhas do Francisco (02/12/2026, antes de começar)
- **A 5c em duas partes:** a 5c-1 por dentro (citações e referências juntas, num PR só, no Opus) e a 5c-2 com as telas (no Sonnet). A recomendação do Claude eram três partes; o Francisco preferiu duas.
- **As iniciais na citação narrativa da ABNT: "O. Barbosa (1958)"**, como o exemplo 4 da NBR 10520:2023 (6.1.5), conferido no texto da norma (o arquivo da UFPA) e no guia da USP. Junto, os prenomes por extenso quando as iniciais também coincidem, como a norma pede ("(Barbosa, Cássio, 1965)", "Cássio Barbosa (1965)"). Muda o PDF só nesse caso; nenhum dos 47 casos do gabarito o tinha.
- **As regras repetidas da lista viram uma só:** ficam as `estilo, …`, que valem em qualquer estilo, com a condição de o PDF de todos os trabalhos sair idêntico (saiu).
- **"Nome completo" e "só o ano": uma linha na janelinha e na janela de citar** (com as formas escritas com o nome da própria obra, como o "Suprimir autor" do Zotero) **e `-@pavan` no "@"** (como no Pandoc e no Obsidian) para só o ano. O Enter e o Shift+Enter do "@" ficam como estão. É tela: 5c-2.

## Escolhas do Francisco na 5c-2 (02/12/2026)
- **A forma do autor na janelinha: quatro formas** ("Sobrenome (2025)", "Nome completo (2025)", "(2025)" e entre parênteses), como botões numa linha só.
- **Os campos novos do formulário da referência: um "+" junto do campo** (o campo raro só aparece quando a pessoa o pede), e não uma seção "Mais campos".
- **Autores em maiúsculas na chamada (ideia 3):** o motor foi corrigido para só escrever em maiúsculas **entre parênteses** (NBR 10520:2002, 5: "(SILVA, 2019)"); na frase, o sobrenome sai como escrito ("Silva (2019)"). A NBR 10520:2023 (4.1.1) usa maiúsculas e minúsculas nos dois lugares.
- **O texto da escolha:** "Sobrenome entre parênteses: (Silva, 2019), como a NBR 10520:2023 pede, ou (SILVA, 2019), como a ABNT pedia até 2022. Na frase, continua Silva (2019)." (o Francisco aprovou o texto: "Serve").

## Números de hoje (no `main`, depois da 5c-2)
- .apud na **versão 25**; `.apudmodelo` na **versão 4** (a 5c-2 não mudou os formatos).
- Gabarito do código: **48 casos**, todos iguais, sem gravar de novo.
- **2014 testes** (130 arquivos); `cargo test` sem mudança (16).
- Modelos: **Em branco revisão 13, ABNT 23, APA 19, Universidade Exemplo 15, ABNT com citações da APA 4.**

## 5c-1: o que entrou (PR #92)
**Nas citações do texto**
- **A forma do autor na citação narrativa** (`Citacao.autor`: "nome completo" | "só o ano", `FormaDoAutorNoTexto`, `FORMAS_DO_AUTOR_NO_TEXTO`, src/documento/referencias.ts). O motor lê a forma da própria citação (`formaDaCitacao`, src/citacoes/motor.ts); `motor.montar(c, forma?)` continua aceitando a forma de fora.
- **O nome pelo qual a pessoa é conhecida** (`Pessoa.nomeConhecido`): o "nome completo" usa esse nome quando existe; a lista continua com o nome inteiro. O CSL-JSON não o leva (a 5f decide).
- **Num estilo importado** (src/citacoes/do-estilo.ts): "só o ano" fica só com o resto do processador (o `suppress-author`); o "nome completo" vem do Apud (`Motor.nomesNaNarrativa(referencia, forma)`).
- **NBR 10520:2023, 6.1.5:** a ABNT passou a `citação narrativa, lugar das iniciais: antes do sobrenome`; a regra nova **`citação, mesmo sobrenome e iniciais`** ("só as iniciais" no Em branco, "prenomes por extenso" na ABNT, "só o sobrenome" na APA, APA 7, 8.20). No motor, `coincidencias` e `prenomesQueDistinguem` no lugar de `precisaDeIniciais`.
- **"Sempre com a inicial":** na ABNT, `citação, mesmo sobrenome` virou escolha (no mesmo ano | em qualquer ano).
- **As Escolhas do autor são parte da lista única** (decisão 11): `RegraDeCitacao.naTela` (o nome e a explicação), e `escolhasDoAutor` segue a ordem de `REGRAS_DE_CITACAO` (src/referencias/escolhas.ts saiu do `TEXTOS` e do filtro pelos começos das chaves).
- **O aviso "obra sem data"** usa `quemPede` (passou para src/perfis/texto.ts; src/telas/abertura.ts o reexporta).

**Nas referências**
- **As regras repetidas viraram uma só** (`REGRAS_QUE_VIRARAM_UMA`, src/modelos/arquivo.ts): `referências, prenomes` → `estilo, prenomes` ("abreviados" vira "iniciais"); `referências, sobrenome` → `estilo, sobrenome` ("maiúsculas e minúsculas" vira "como escrito"); `referências, rótulo do endereço`, `referências, rótulo do acesso` e `meses` → `estilo, …`.
  - O abnt.csl e o apa.csl perderam essas marcas; o abnt.csl usa os termos "available at" e "accessed" (com "Disponível em:" e "Acesso em:" no bloco do pt-BR dele).
  - Nos estilos do Apud, o sobrenome em maiúsculas continua escrito pelo Apud nos dados (src/citacoes/preparar.ts, por causa da entidade subordinada), e as mudanças por cima pulam o sobrenome (`formaDosDados`).
  - **A ordem da lista usa as cópias das macros** (`separarAsMacrosDaLista` muda também o `<sort>`): a lista se ordena como escreve os nomes, como as marcas faziam.
  - **Ao importar um estilo, as escolhas da lista do modelo de cima voltam a "como no estilo"** (`REGRAS_DA_LISTA_DO_MODELO_DE_CIMA`, `comEstiloImportado`); o que o próprio modelo escreve fica. `comEstiloDeCima` tira esses valores.
  - **A ABNT escreve os valores explícitos:** `estilo, sobrenome: maiúsculas`, `estilo, prenomes: por extenso` (escolha: por extenso, iniciais), os rótulos e os meses; a APA, `estilo, prenomes: iniciais` (escolha); a Universidade Exemplo, `estilo, prenomes: iniciais`.
- **"Pela data" também na lista da ABNT:** a marca `citação, mesmo autor e ano, ordem das letras` no `<sort>` do abnt.csl (título ou `issued`), com o título no fim para desempatar.
- **O nome curto da revista:** `Publicacao.tituloAbreviado` → `container-title-short`; a regra `estilo, nome da revista` (como no estilo | por extenso | abreviado; `mudarRevista`, src/citacoes/por-cima.ts).
- **As palavras acertadas ao estilo** (`palavrasNoEstilo`, src/citacoes/por-cima.ts), medidas nos 2.866 estilos independentes do catálogo (roteiro em /home/claude/medir/palavras.mts, fora do repositório): os dois-pontos tirados quando o estilo já os põe (138 estilos); o termo "at" depois de "accessed" trocado por um espaço (6 estilos, 4 em pt-BR, como a UFRGS); os 199 que escrevem a palavra direto (nenhum em pt-BR) ficam sem a troca.
- **As maiúsculas nos títulos:** testadas em seis estilos reais. O citeproc-js só aplica o `text-case="title"` em obras em inglês (`language: "en"`), e o Apud não diz o idioma: os títulos saem como escritos. Nenhuma regra nova; a decisão 13 continua.
- **A forma da própria lista** (`listaDeReferencias`, src/conversor/typst.ts): a fonte e o tamanho da Lista de referências (`set text`, só quando são outros que os do Texto) e o alinhamento (justificado, à esquerda, centralizado, à direita). As propriedades vêm do Texto por herança; o modelo pode escrevê-las na seção Lista de referências.
- **A instituição em partes** (decisão 23; src/citacoes/instituicao.ts): `Instituicao.jurisdicao` e `Instituicao.sigla`; as regras `referências, jurisdição do órgão` (antes do órgão | não mostrar) e `citação, sigla da instituição` (não usar | só a sigla | apresentar na primeira citação). ABNT: antes do órgão; a sigla é escolha (não usar, só a sigla). APA: não mostrar; a sigla é escolha (não usar, apresentar na primeira citação). Na primeira citação: "(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)" e, na narrativa, "Instituto Brasileiro de Geografia e Estatística (IBGE, 2020)"; depois, "(IBGE, 2020)". O CSL-JSON leva o nome inteiro, com a jurisdição antes.
- **Os casos em aberto da fase 2:**
  - **a lei publicada dentro de outra obra**, na ABNT (NBR 6023:2025, 7.11): a lei com `publicacao` (o Diário Oficial, com a seção no subtítulo, a cidade, o volume como escrito, "ano 139", e o número) e `paginas`; o destaque vai na obra. Na APA, a lei sai como antes (pelo título e o ano);
  - **o repositório da tese**, na APA (`Referencia.repositorio` → `archive`): "… [Tese de doutorado, Universidade …]. Repositório Institucional da UFRN. https://…". A ABNT não o pede;
  - **a lei vai sempre como "legislation"** (antes, sem editora nem cidade, ia como "bill"; nos estilos do Apud as duas saem iguais, conferido);
  - **o "Disoc" da nota técnica** já cabe no campo da série ("Nota Técnica Disoc"): nada a mudar.
- **As formas da ABNT** ("*In*", "[*S. l.*]", "[*s. n.*]"): conferidas, iguais (o gabarito não mudou).

**No arquivo e nos modelos**
- **O .apud na versão 25** (`VERSAO_DO_ARQUIVO` e `VERSAO_DO_FORMATO`). Um arquivo até a 24:
  - a cópia do modelo passa as regras antigas da lista para as novas (`copiaAntesDa5c` em src/arquivos/formato.ts, com `regrasDaVersao24`), só quando a antiga mudava o estilo de quem lê (abnt.csl: as cinco; apa.csl: os prenomes; um estilo importado: nenhuma); as recusadas dessas regras saem;
  - as escolhas do trabalho também (`ajustesDaVersao24`);
  - as regras novas (`REGRAS_NOVAS_DA_5C`) entram assim (`copiaDaVersao24`): `citação, mesmo sobrenome e iniciais` com o neutro (pode mudar o PDF; "o modelo mudou" pergunta); as outras (a sigla, a jurisdição, o nome da revista), com o valor do modelo da mesma norma (dependem de dados que um trabalho antigo não tem).
- **O `.apudmodelo` na versão 4:** a mesma conversão ao ler (`modeloAntesDa5c`); um modelo com estilo importado ganha as regras da lista em "como no estilo".
- **"O modelo mudou" nos 15 .apud de verdade:** 2 perguntas nos trabalhos em ABNT (`citação narrativa, lugar das iniciais` e `citação, mesmo sobrenome e iniciais`), 1 nos em APA (a segunda). As outras mudanças entram sozinhas.
- **A janela "o modelo mudou" mostra só a nota da revisão nova** (`notaDaUltimaRevisao`, src/telas/o-modelo-mudou.ts): com o histórico inteiro, o texto passava da altura da janela (defeito antigo, que a revisão longa da 5c mostrou).
- **O Editor de modelo:** as regras novas entraram nas listas de src/telas/editor-de-modelo.ts (`citação, mesmo sobrenome e iniciais` e `citação, sigla da instituição` em D · Autores na chamada; `referências, jurisdição do órgão` em G · Autores e títulos; `estilo, nome da revista` em G · Estilo das referências); as antigas saíram.
- **modelos/LEIA-ME.md:** a lista única e o estilo importado contam o que mudou.

## Para o Word (decisão 33)
- A Lista de referências pode ter fonte, tamanho e alinhamento próprios: o conversor do Word lê os mesmos valores (`r.texto("referencias", "fonte")`, `r.medida("referencias", "tamanho")`, `r.texto("referencias", "alinhamento")`) para o estilo "Referências".
- O resto chega pronto: as citações (com a forma do autor e a sigla) vêm do motor ou do processador, e a lista, do citeproc-js (`ListaPronta`).

## Conferido (5c-1)
- `npm test` (1990), os dois `tsc`, `conferir-modelos`, `codigo` (47 iguais e 1 novo), `prova` e `artigos` (iguais aos gabaritos; os .apud dos artigos foram restaurados depois), `termos-do-csl --conferir`, `vite build`. No GitHub, "testes" (duas) e "windows" passaram.
- **Antes e depois, o código Typst de 62 trabalhos** (os 47 casos e os 15 .apud de verdade, lidos pela conversão da versão 25): idêntico, letra por letra. Os roteiros ficaram em /home/claude/medir (fora do repositório; refeitos nesta conversa): `zz-medir.test.ts` (copiado para src/ só para rodar, com `MEDIR=<pasta>`; grava o código inteiro de cada caso e de cada .apud) e `comparar.sh <antes> <depois>`.
- **O caso novo, conferido de olho no PDF:** "(2018)", "Eva Dias e Ivo Lopes (2025, p. 4)", "Segundo J. Silva (2021) e M. Silva (2021)" e a lista em Arial 10 pt, justificada.
- **O Chrome de verdade** (claro a 1400 px; escuro a 1000 px com "reduzir movimento"), sem erros nem avisos no console: o trabalho de teste da versão 18 abre, é salvo na versão 25, mostra a faixa "o modelo mudou" com as 2 mudanças, a janela cabe na tela, e as Escolhas do autor aparecem na ordem nova (com "Sigla da instituição autora"). Roteiro em /home/claude/medir/5c1/roteiro.py.

## A conferir no Windows pelo Francisco (5c-1)
- Abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (versão 25), abrir de novo.
- A faixa e a janela "o modelo mudou" com as 2 mudanças das iniciais: aceitar ou recusar.
- Um modelo seu (`.apudmodelo`) continua na página Modelos e funciona.

## 5c-2: o que entrou (PR #93)
Só tela, mais uma correção no motor e a revisão 23 da ABNT. O .apud (versão 25) e o `.apudmodelo` (versão 4) não mudaram.

**A forma do autor, na tela** (`src/editor/FormasDoAutor.tsx`, nova)
- **A linha "Como entra no texto"**, com quatro botões escritos com o nome da própria obra (como o "Suprimir autor" do Zotero): "(Pavan, 2025)", "Pavan (2025)", "Leonel Pavan (2025)" e "(2025)". Aparece na janelinha da citação (só quando a citação tem uma obra, embaixo da lista de obras e em cima da prévia) e na janela de citar (no lugar da caixa "Autor no texto", na seção "Como a obra entra no texto"). Com várias obras, a citação fica entre parênteses, e a janela diz isso.
- **Por dentro** (src/citacoes/leve.ts): `FormaNoTexto`, `FORMAS_NO_TEXTO` ("parenteses", "sobrenome", "nome completo", "só o ano"), `formaNoTexto(c)`, `comFormaNoTexto(c, forma)` e `exemploDaForma(c, forma)`. Grava `Citacao.autor`.
- **`-@pavan` no "@"** (src/editor/arroba.ts, `tracoDoSoOAno`): o traço antes do "@" insere a citação só com o ano (narrativa, "só o ano"); o rodapé do "@" diz `-@` · só o ano. O Enter e o Shift+Enter ficam como estavam.
- **Defeito antigo achado e corrigido:** ao editar na janela de citar uma citação com o autor no texto ("nome completo" ou "só o ano"), a forma se perdia ao salvar. Agora `FormularioDeCitacao.autor` vai e volta (src/citacoes/janela.ts), e o resumo da seção mostra a forma (src/citacoes/secoes.ts). `citacaoRapida(referencia, localizador, autorNoTexto, autor?)` também leva a forma.
- **Fica para a 5d:** o texto livre antes e depois da citação (ideia 31). A janelinha tem o lugar reservado (a linha das formas fica entre a lista de obras e a prévia).

**O formulário da referência** (src/referencias/formulario.ts, src/telas/FormularioDeReferencia.tsx)
- **O "+" junto do campo** (escolha do Francisco): `CampoDeTexto.raro/dica/grupo`; o campo raro fica escondido e o "+ …" o abre, no mesmo lugar. O mecanismo (`pedacosDosCampos`, os botões `mais-campo` e `mover-mais`) é de todos os formulários; **a 5e e a 5f o reusam** para os campos novos delas. Não há sinal de campo vazio (ideia 33 é da 5e).
- **Em cada autor pessoa:** "+ Nome pelo qual é conhecido" (`Pessoa.nomeConhecido`).
- **Em cada autor instituição:** "+ Sigla" e "+ Jurisdição" (`Instituicao.sigla` e `jurisdicao`); a dica da decisão 23 saiu. Um erro novo: "Escreva o nome da instituição; a sigla e a jurisdição vêm junto com ele."
- **No artigo:** "+ Nome abreviado da revista" (`Publicacao.tituloAbreviado`). **Na tese:** "+ Repositório" (`Referencia.repositorio`).
- **Na lei:** a pergunta "Foi publicada dentro de outra obra?" (`GrupoDoFormulario = "lei-publicada"`, `PERGUNTA_DO_GRUPO`) abre o Diário Oficial: o título, a seção (no subtítulo), a cidade, o volume como escrito, o número e as páginas. Na lei não há o "+ Nome conhecido" (`comPartes` é falso).

**As Escolhas do autor e o Editor de modelo**
- **As notas das regras** (src/modelos/notas-das-regras.ts, nova): `notaDoEstilo` ("neste estilo não muda nada" nas `referências, …` que só o abnt.csl usa, quando o estilo é outro), `avisoDosDados` / `obrasSemDiaEMes` (o aviso da ordem "pela data" quando alguma obra não tem o dia e o mês) e `notaDosDados` (a sigla só faz sentido quando alguma instituição tem sigla). Aparecem no painel completo (`pc-nota-da-regra`), nas Escolhas do autor (`EscolhaDoAutor.nota`; a tela recebe agora `referencias`) e no Editor de modelo.
- **A busca do Editor de modelo** acha também as opções e o nome da escolha na tela ("Sobrenome entre parênteses" leva à regra).
- **A `citação, autor na chamada`** é agora uma escolha do modelo ABNT e aparece como a primeira nas Escolhas do autor ("Sobrenome entre parênteses").

**A forma da própria lista no painel e no Editor de modelo**
- A Lista de referências ganhou as linhas **fonte**, **tamanho** e **alinhamento** (a fonte e o tamanho com o "Personalizar…" da 4b-5), que gravam no elemento `referencias`.
- **Defeito achado e corrigido:** o atalho "fonte e tamanho" do painel, quando aberto na Lista de referências da APA, mudava o Texto em vez da lista (`situacaoNaNorma` só dá o atalho do par quando o elemento é o da regra).
- Conferido no Chrome: "Lista de referências › tamanho: 10 pt" grava só na lista.

**Por dentro: a ABNT, revisão 23** (modelos/abnt.txt; src/citacoes/motor.ts)
- **O defeito do motor:** a regra `citação, autor na chamada: maiúsculas` escrevia em maiúsculas também na frase ("SILVA (2019)"). A NBR 10520:2002 (5) só pede maiúsculas **entre parênteses**; na frase, o nome sai como escrito. Agora só as formas "(…)" levam maiúsculas (`emMaiusculas`).
- **A obra sem autor:** a primeira palavra do título vai em maiúsculas só entre parênteses (`primeiraPalavraEmMaiusculas`, `tituloNaChamada`): "(GUIA […], 2025)".
- **A ABNT 23:** `citação, autor na chamada: maiúsculas e minúsculas`, com a fonte "NBR 10520:2023, 4.1.1 (Furb); NBR 10520:2002, 5" e a escolha "maiúsculas e minúsculas | maiúsculas". O valor de hoje não muda nenhum PDF. A Universidade Exemplo (revisão 15) e o ABNT com citações da APA (revisão 4) foram refeitos sobre a ABNT 23. As explicações do grifo e da tradução nas Escolhas dizem "Silva", e não "SILVA".

**Conferido (5c-2)**
- **`npm test`: 2014 testes (130 arquivos)**, os dois `tsc`, `conferir-modelos`, `codigo` (48 iguais), `prova` e `artigos` (iguais aos gabaritos; os dois .apud de teste foram restaurados), `termos-do-csl --conferir`, `vite build`. No GitHub, "testes" (duas) e "windows" passaram.
- **Antes e depois, o código Typst de 63 trabalhos** (os 48 casos e os 15 .apud de verdade): idêntico, letra por letra, **menos a primeira linha** (o comentário "revisão 23") nas 12 variantes `.embutido.typ`. **Nenhum PDF mudou.**
- **"O modelo mudou" nos 15 .apud de verdade:** as mesmas perguntas de antes. A escolha nova da ABNT entra sozinha, com o mesmo valor (o número de "sozinhas" sobe 1).
- **O Chrome de verdade** (claro a 1400 px; escuro a 1000 px; com e sem "reduzir movimento"), sem erros nem avisos no console (só o aviso conhecido "using deprecated parameters for the initialization function"): a linha das formas na janelinha e na janela de citar, o `-@` no "@", o formulário com o "+" (pessoa, instituição, artigo, tese e lei), as Escolhas do autor e o painel da Lista de referências. Roteiros em /home/claude/medir/5c2/ (base.py, forma.py, form2.py, editor3.py).
- **As referências de UX** lembradas: iA Writer e Bear (a linha quieta, sem caixas a mais); Ulysses (o campo raro escondido até a pessoa pedir); Notion e Obsidian (o `-@` no teclado, sem sair do texto); Zotero (as formas escritas com o nome da obra, como o "Suprimir autor").

## A conferir no Windows pelo Francisco (5c-2)
- Abrir um trabalho seu de antes: a Prévia e o PDF exportado iguais (a ABNT 23 não muda nada) e, depois de salvar, abrir de novo.
- Numa citação, escolher cada uma das quatro formas na janelinha e conferir a Prévia; editar a mesma citação na janela de citar e ver que a forma continua; digitar `-@` e um nome (só o ano).
- O formulário da referência com o "+" (nome conhecido, sigla, jurisdição, nome abreviado da revista, repositório da tese e a lei publicada dentro de outra obra), a lista na Prévia com esses dados.
- Escolhas do autor na ABNT: "Sobrenome entre parênteses" nas duas formas; a Prévia e o PDF.
- Painel › Lista de referências: fonte, tamanho e alinhamento, e o PDF exportado.

## Os nomes que a 5d usa (da 5c-2)
- **src/editor/FormasDoAutor.tsx:** a linha "Como entra no texto" (`NOME_DA_FORMA`); o lugar do texto livre antes e depois da citação (ideia 31) é na janelinha, junto dela.
- **src/citacoes/leve.ts:** `FormaNoTexto`, `FORMAS_NO_TEXTO`, `formaNoTexto`, `comFormaNoTexto`, `exemploDaForma`.
- **src/citacoes/janela.ts:** `FormularioDeCitacao.autor`.
- **src/modelos/notas-das-regras.ts:** `notaDoEstilo`, `avisoDosDados`, `obrasSemDiaEMes`, `notaDosDados`.
- **src/telas/FormularioDeReferencia.tsx:** o "+" (`pedacosDosCampos`) e o grupo `lei-publicada`, que a 5e e a 5f reusam.

## Os nomes que a 5c-2 usa (da 5c-1; histórico)
- **src/documento/referencias.ts:** `FormaDoAutorNoTexto`, `FORMAS_DO_AUTOR_NO_TEXTO`, `Citacao.autor` (só na narrativa), `Pessoa.nomeConhecido`, `Instituicao.jurisdicao`, `Instituicao.sigla`, `Publicacao.tituloAbreviado`, `Referencia.repositorio`; a lei aceita `publicacao` e `paginas`.
- **src/citacoes/motor.ts:** `formaDaCitacao(c)`, `Motor.nomesNaNarrativa(referencia, forma?)`.
- **src/citacoes/instituicao.ts:** `nomeDaInstituicao`, `siglaDaInstituicao`, `UsoDaSigla`, `USOS_DA_SIGLA`, `autoresComAInstituicao`.
- **src/modelos/citacoes.ts:** `RegraDeCitacao.naTela`, `MESMO_SOBRENOME_E_INICIAIS`; as regras novas `citação, mesmo sobrenome e iniciais`, `citação, sigla da instituição`, `referências, jurisdição do órgão`, `estilo, nome da revista`.
- **src/modelos/arquivo.ts:** `REGRAS_NOVAS_DA_5C`, `copiaDaVersao24`, `REGRAS_QUE_VIRARAM_UMA`, `regrasDaVersao24`, `ajustesDaVersao24`.
- **src/modelos/arquivo-de-modelo.ts:** `REGRAS_DA_LISTA_DO_MODELO_DE_CIMA`; `VERSAO_DO_ARQUIVO_DE_MODELO = 4`.
- **src/citacoes/por-cima.ts:** `MudancasPorCima.nomeDaRevista`.
- **src/referencias/escolhas.ts:** `escolhasDoAutor` na ordem da lista única.
- **src/telas/o-modelo-mudou.ts:** `notaDaUltimaRevisao`.

## O que ficava para a 5c-2 (as telas): feito (PR #93)
1. **A forma do autor** (escolha do Francisco): na janelinha da citação e na janela de citar, uma linha com as formas escritas com o nome da própria obra ("Pavan (2025)", "Leonel Pavan (2025)", "(2025)"), como o "Suprimir autor" do Zotero; no "@", `-@pavan` insere só o ano. Grava `Citacao.autor`. **Feito.**
2. **O formulário da referência:** o nome pelo qual a pessoa é conhecida, a jurisdição e a sigla (a dica da decisão 23 saiu), o nome curto da revista, o repositório na tese e a lei publicada dentro de outra obra. **Feito.**
3. **As Escolhas do autor e o Editor de modelo:** as regras novas na tela, a nota "neste estilo não muda nada", o aviso da ordem "pela data" sem o dia e o mês e a nota da sigla. **Feito.**
4. **A forma da própria lista** (fonte, tamanho, alinhamento) no painel e no Editor de modelo, com o "Personalizar…" da 4b-5. **Feito.**
5. **Conferir o que a lista única já cobre na tela** (pontuação, caixa do sobrenome, rótulo da página, separadores e et al.). **Conferido:** estão no painel e no Editor de modelo (D · Autores na chamada e D · Ano e página); a única que faltava, a `citação, autor na chamada`, entrou como escolha.
6. **Ideia 3 (decisão 37):** autores em maiúsculas na ABNT como escolha. **Feito** (ABNT 23).
7. **O prompt da 5d** (item 11 da ordem): **escrito** (claude/prompt-v2-etapa-5d.md), com as ideias 24, 31 e 32.

## Para a 5d e as partes seguintes
- **Deixado pela 5c-2:** a janela "o modelo mudou" mostra só a nota da revisão mais nova; quando um trabalho pula várias revisões do modelo, as notas das intermediárias não aparecem (claude/pendencias.md).
- **O "+" do formulário** é o mecanismo para os campos novos da 5e e da 5f (o sinal visual dos campos vazios, ideia 33, é da 5e).
