# Estado da V2: etapa 5, parte 1 (a 5a: o motor de referências fora do Typst e a lista única de regras)

Registro da 5a, feita no Opus em 30/11 e 01/12/2026. Os prompts eram claude/prompt-v2-etapa-5a.md (5a-1 e 5a-2) e claude/prompt-v2-etapa-5a-3.md (5a-3). **A 5a está feita.**

- **5a-1 (trocar o motor):** PR #67, merge em 01/12/2026 (commit 17ee1f6). As verificações "testes" (duas) e "windows" passaram, e o merge veio depois do "sim" do Francisco.
- **5a-2 (os dados direto no CSL-JSON e o recuo da APA):** PR #68, merge em 01/12/2026 (commit cf972d0). As verificações passaram, e o merge veio depois do "sim" do Francisco.
- **5a-3 (a lista única de regras de citação):** PR #69, merge em 01/12/2026 (commit efd51a8). As verificações "testes" (duas) e "windows" passaram, e o merge veio depois do "sim" do Francisco.

## Números de hoje (no `main`, depois da 5a-3)
- .apud na **versão 19** (a 5a-3 subiu a versão; a 5a-1 e a 5a-2 não mexeram no formato).
- Gabarito do código: **40 casos**. Gravados de novo duas vezes: na 5a-1, só o trecho da lista e as marcas invisíveis mudaram; na 5a-2, cada referência passou de `block[…]` para `block(par[…])`. **Na 5a-3, iguais, sem gravar de novo.**
- **1649 testes** (eram 1594 antes da 5a; 1635 depois da 5a-2).
- Modelos: **Em branco revisão 11, ABNT 20, APA 17, exemplo 12** (a 5a-1 e a 5a-2 não os mudaram; mudaram os estilos abnt.csl e apa.csl, que não têm revisão).

## Escolhas do Francisco (30/11 e 01/12/2026)
- **As aspas tipográficas nos títulos:** aceitas. Mudaram 2 referências do artigo da UNIVALI (o gabarito dos artigos foi gravado com o motivo).
- **A versão do citeproc-js:** o código do GitHub (`Juris-M/citeproc-js`, preso ao commit `56e7ef3`, o mesmo que o Zotero usa), pelo npm (`"citeproc": "github:Juris-M/citeproc-js#56e7ef3…"`). O pacote antigo do npm (2023) tirava a vírgula antes do "&" com duas instituições na APA; o citeproc-ts dava o mesmo resultado do GitHub, com a APA pronta em 0,03 s, mas é uma cópia mantida por uma pessoa.
- **A divisão:** primeiro dois PRs; depois, ao medir a 5a-2, três (5a-1, 5a-2 e 5a-3), porque a lista única de regras mexe em 133 regras, nos três modelos e no motor.
- **O crédito na tela:** uma linha no pé de "Seus trabalhos" e "Sobre o Apud" no fim dela, que abre uma janela com as licenças.
- **As letras 2020a e 2020b continuam do Apud** (e não do citeproc-js), porque o editor as mostra enquanto a pessoa digita e o citeproc-js roda no worker.
- **O recuo da lista da APA:** corrigido na 5a-2 (de 0,63 cm para 1,27 cm).
- **Na 5a-3 (01/12/2026), todas as recomendadas, menos uma:**
  - o .apud sobe para a **versão 19** (um Apud antigo recusa o trabalho novo com o aviso "feito numa versão mais nova");
  - os **nomes e os valores novos** das regras ficam como o Claude propôs (a lista está em "5a-3: o que entrou");
  - **um PR só**;
  - **a citação num estilo importado: o editor espera o worker** para mostrá-la (a recomendação era decidir na 4a). A 4a faz isso.

## 5a-1: o que entrou (PR #67)
- **O citeproc-js monta a lista** fora do Typst, **num worker próprio** (src/citacoes/lista.worker.ts), e o Typst recebe a lista pronta, uma referência por bloco. O citeproc-js fica só no worker (441 KB); o pacote da tela cresceu 4 KB.
- **O estilo fica pronto ao abrir o trabalho** (`motorDaLista.preparar`, em TelaDoTrabalho.tsx): a APA leva 0,4 s, uma vez por sessão. Com as mesmas obras e o mesmo estilo, a lista nem vai ao worker: digitar não refaz a lista.
- **Os termos do CSL** (pt-BR e en-US) em modelos/estilos/termos/, do repositório citation-style-language/locales (CC BY-SA 3.0), viram o módulo src/citacoes/termos-do-csl.ts (`npm run termos-do-csl`; um teste confere que está em dia).
- **O formato de saída "apud"** no citeproc-js: o HTML dele, sem trocar o "º" e o "ª" por letra sobrescrita.
- **O acabamento** (src/citacoes/lista.ts, `acabamento`): o ponto de "*et al*." fora do itálico (como o Typst escrevia) e o ponto depois de "?" ou "!" tirado. Antes, eram duas regras em código Typst (`PONTUACAO_DA_LISTA`, que saiu).
- **Três ajustes nos estilos:** sem a chave de ordem no campo `note` (o citeproc-js ordena acentos e números sozinho); na ABNT, o título como chave depois do autor (NBR 6023:2025, 9.1); o organizador no lugar do autor com o próprio `<name>`, nos dois estilos (sem isso, os prenomes por extenso não valiam nele).
- **Uma marca invisível no lugar da antiga** (`MARCA_DA_OBRA`, `#metadata("apud-obra")`): até a 3m, cada citação levava `#cite(…, form: none)`, que punha a obra na lista do Typst. Sem marca nenhuma, o Typst justificava as linhas com citação até 1 ponto diferente. Com a marca neutra no mesmo lugar, o PDF ficou idêntico. Na tabela e sem o bloco da lista, não vai marca (como antes).
- **O crédito do citeproc-js** (src/telas/Sobre.tsx): "Referências: (c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org · Sobre o Apud" no pé de "Seus trabalhos" (Painel.tsx), e a janela "Sobre o Apud" com as peças de outros, a licença de cada uma, o endereço do código e o texto inteiro da CPAL (src/licencas/). Os endereços vão como texto, para copiar: o Apud não tem como abrir o navegador (faltaria o plugin "opener" do Tauri).
- **Na APA, duas leis do mesmo autor:** "Lei nº 9.979" vem antes de "Lei nº 12.384", como o Zotero e a ABNT. Antes, a comparação era letra por letra. Nenhum trabalho de teste tinha o caso; mudou um teste do código.

## 5a-2: o que entrou (PR #68)
- **O conversor direto** do formato do Apud para o CSL-JSON, em duas camadas:
  - src/citacoes/csl-json.ts: a conversão pura, sem regra de norma, como o Zotero exportaria (`paraCslJson`). É o que um estilo importado recebe (4a) e o ponto de partida da 5f;
  - src/citacoes/preparar.ts: os ajustes para os estilos do Apud, pelas regras do modelo (`prepararReferencias`).

  Saíram src/citacoes/hayagriva.ts e a ponte da 5a-1. O resultado foi o mesmo, campo por campo, nas 2180 obras dos trabalhos de teste (61 combinações de trabalho e modelo).
- **A forma dos dados vem do estilo, e não da norma** (`FORMA_DOS_DADOS`: abnt.csl → "abnt", apa.csl → "apa", qualquer outro → "csl", a forma do Zotero). Saiu o "se é ABNT" da preparação.
- **As letras 2020a e 2020b** continuam do Apud, com a comparação do citeproc-js (sem diferença de maiúsculas, de acentos e de pontuação; os números pelo valor). Um teste confere que, nos trabalhos de teste, as letras saem na lista na ordem a, b, c.
- **O recuo da lista da APA:** cada referência é um parágrafo de verdade (`block(par[…])`), e o recuo das linhas seguintes do modelo vale no PDF. Na APA, de 0,63 cm (o recuo que o Typst punha por causa do estilo) para 1,27 cm. Na ABNT e no exemplo, o PDF ficou idêntico; na APA, só as páginas da lista mudaram.

## 5a-3: o que entrou (PR #69)
- **A lista única de regras de citação e referência** (src/modelos/citacoes.ts, `REGRAS_DE_CITACAO`): as mesmas regras em qualquer modelo (paridade, decisão 24), com os nomes da versão 1. O elemento "Citações e referências" lê dela. Duas espécies:
  - **com efeito** (`aplicada`): o Apud aplica o valor. O Em branco dá o **valor neutro** a todas (são 52, `REGRAS_COM_VALOR_NEUTRO`), menos o "estilo csl", que é da norma. A conferência dos modelos confere isso e recusa uma regra dessas "desligada";
  - **só o que a norma diz** (sem `aplicada`): guardada com a fonte, sem efeito ("citação, várias obras", os modelos de referência). Pode ficar desligada.
- **O motor lê valores, e não a presença** (`LeitorDeCitacoes`, com `texto`, `e`, `textoOuVazio`, `itens`, `sim`, `numero`). Uma regra que falta num modelo é erro com o motivo, como no conversor: todo modelo conferido tem o valor, e a cópia antiga é completada ao abrir. O leitor vale para o motor (citacoes/motor.ts), a preparação (citacoes/preparar.ts), o aviso da citação longa (citacoes/limite.ts) e o conversor (`Leitor.citacao`, src/conversor/typst.ts).
- **O valor neutro** é o que o código fazia quando a regra faltava. Na lista de referências, as palavras e o destaque do título são o que o abnt.csl já escreve.
- **Saíram:**
  - as seções de citações e referências dos esquemas da versão 1 (src/perfis/esquema-abnt.ts e esquema-apa.ts ficaram só com as regras do grupo "o que a norma diz");
  - src/perfis/normas.ts (`ESQUEMAS`) e src/perfis/csl.ts;
  - `normaDoModelo`, `esquemaDeCitacoes` e o campo `norma` da identificação do perfil.
- **As ligações com o CSL são do estilo** (src/citacoes/estilos.ts): `LIGACOES_DOS_ESTILOS` ("abnt.csl", "apa.csl"), `ligacoesDoEstilo`, `aplicarRegrasNoCsl`, `marcasDoEstilo`, `LigacaoCsl` (o campo `porValor`). Um estilo importado não tem ligações. "referências, prenomes" aceita "abreviados" (ABNT) e "iniciais" (APA), com o mesmo sentido.
- **As regras novas e as que mudaram de forma** (nomes aprovados pelo Francisco):
  - `citação, ano`: mostrar | não mostrar (MLA);
  - `citação, depois do autor`: vírgula | espaço (MLA e Chicago);
  - `citação, lugar das iniciais` e `citação narrativa, lugar das iniciais`: antes do sobrenome (Em branco, APA) | depois do sobrenome (ABNT);
  - `citação, mesmo sobrenome`: não acrescentar (Em branco) | acrescentar iniciais no mesmo ano (ABNT; junta a antiga "citação, mesmo sobrenome e ano") | acrescentar iniciais em qualquer ano (APA);
  - `citação, mesmo autor e ano, ordem das letras`: pelo título (Em branco, ABNT) | pela data (APA);
  - `referências, doi dispensa endereço e acesso`: não (Em branco, ABNT) | sim (APA; antes vinha escondido na regra do título da obra);
  - `citação, rótulo da página` e `de várias páginas` aceitam "nenhum"; `citação curta, até` e `citação em bloco, a partir de` aceitam "sem limite";
  - e um valor de "não fazer" nas que funcionavam pela presença: "o nome inteiro", "pelo autor", "o título inteiro", "todos os autores", "só o primeiro autor", "nenhum", "o mesmo do título", "como escrito", "entra pelo título", "nenhuma", "não avisar".
- **A obra sem autor na ABNT:** a primeira palavra em maiúsculas na lista vem de `referências, obra sem autor`, e o "[...]" da chamada, de `citação, obra sem autor`. Antes, as duas coisas vinham de uma regra só.
- **O subtítulo sem destaque** (o "genre" do abnt.csl) só vale na forma dos dados da ABNT.
- **O MLA e o Chicago** (decisão 16) saem só com os valores, num modelo de teste (src/citacoes/lista-unica.test.ts): "(Silva 23)", "Silva (23)", "(Lima et al. 7)"; "(Silva 2019, 23)", "(Silva 2019, 2020)".
- **As marcas para a 5c:**
  - as formas do autor no motor: `FormaDoAutor` ("sobrenome", "nome completo", "só o ano"), em `motor.montar(c, forma)`. A citação ainda não guarda a forma no .apud;
  - o lugar das iniciais (duas regras) e a ordem das letras (um valor);
  - `OrigemDasCitacoes` ("apud" | "estilo") e `origemDasCitacoes(perfil)`, com `Motor.origem`. Um estilo com a forma dos dados "csl" (importado) dá "estilo". O motor do Apud ainda monta todas: a 4a liga o "estilo".
- **O .apud na versão 19** (src/arquivos/formato.ts):
  - `copiaDaVersao18` (src/modelos/arquivo.ts) muda as duas regras de forma;
  - `neutroNasDesligadas` dá o valor do Em branco a uma regra com efeito que estava desligada (era como se não existisse);
  - `completarCopia` passou a completar também as regras de citação com efeito, pelo modelo da mesma norma.
- **Os modelos:** Em branco revisão 11 (a seção nova, com as expressões primeiro, porque as Escolhas do autor seguem a ordem desta seção), ABNT 20, APA 17, exemplo 12. modelos/LEIA-ME.md explica a lista única.
- **Exemplos novos da versão 18** em src/arquivos/exemplos/: trabalho-de-teste-versao-18.apud (gravado pelo `main` em cf972d0) e artigo-apa-versao-18.apud (o .apud do artigo da Psicologia Política). Os .apud dos dois artigos de teste foram gravados de novo, na versão 19.
- **Nada muda na tela:** as Escolhas do autor continuam as mesmas (5 na ABNT, 3 na APA), com os mesmos nomes, valores e ordem.

## Os nomes que as próximas partes usam
- **src/citacoes/lista.ts (conta pura, roda no worker, no Node e nos testes):**
  - `ListaPronta` (`referencias`, `recuoDoEstilo`), `ReferenciaPronta` (`id`, `pedacos`), `PedacoDaLista` (`texto` e as marcas `italico`, `negrito`, `sublinhado`, `versalete`, `sobrescrito`, `subscrito`, `endereco`);
  - `montarLista(csl, itens)`, `prepararEstilo(csl)`, `pedacosDoHtml`, `acabamento`, `textoDaReferencia`.
- **src/citacoes/lista.worker.ts e lista-no-worker.ts:** `motorDaLista` (`preparar`, `montar`) e `listaDoTrabalhoNoWorker(doc, modelo, csl)`.
- **src/citacoes/dados-da-lista.ts:** `itensDoTrabalho(doc, modelo)` (sem carregar o citeproc-js).
- **src/conversor/com-lista.ts (scripts e testes):** `documentoParaTypstComLista`, `listaDoTrabalho`, `OpcoesComEstilo`.
- **src/conversor/typst.ts:** `OpcoesDoConversor.lista` (no lugar de `csl`), `referenciaParaTypst`, `MARCA_DA_OBRA`.
- **src/citacoes/csl-json.ts:** `ItemCsl`, `NomeCsl`, `paraCslJson`, `nomeNoCsl`, `dataNoCsl`, `TIPO_NO_CSL`, `PARTICULAS`.
- **src/citacoes/preparar.ts:** `prepararReferencias(referencias, perfil)`, `FORMA_DOS_DADOS`, `formaDosDados`, `anoDoItem`, `primeirasPalavras`, `designacaoDosAnais`.
- **src/citacoes/motor.ts:** `Motor.itens` (no lugar de `referenciasDoTypst`), `Obra.item`; desde a 5a-3, `FormaDoAutor`, `OrigemDasCitacoes`, `origemDasCitacoes`, `Motor.origem` e `montar(c, forma)`.
- **src/telas/Sobre.tsx:** `CREDITO_DO_CITEPROC`, `CODIGO_DO_CITEPROC`, `PECAS_DE_OUTROS`, `CreditoDoCiteproc`, `JanelaSobre`.
- **scripts/prova-lib.ts:** `referenciaComoTexto`; `rodarTrabalho` usa a lista pronta; `carregarPerfil` sem o esquema (5a-3).
- **src/modelos/citacoes.ts (5a-3):** `REGRAS_DE_CITACAO`, `RegraDeCitacao` (`aplicada`), `regraDeCitacao`, `REGRAS_COM_VALOR_NEUTRO`, `LeitorDeCitacoes`, `MESMO_SOBRENOME`, `LUGAR_DAS_INICIAIS`, `ORDEM_DAS_LETRAS`.
- **src/citacoes/estilos.ts (5a-3):** `LIGACOES_DOS_ESTILOS`, `ligacoesDoEstilo`, `aplicarRegrasNoCsl`, `marcasDoEstilo`, `LigacaoCsl`.
- **src/modelos/valores.ts (5a-3):** `textoOuNenhum("nenhum")`, `quantidadeOuSemLimite`, `SEM_LIMITE` e `listaOuNenhuma()` sem vocabulário.
- **src/modelos/arquivo.ts (5a-3):** `copiaDaVersao18`, `neutroNasDesligadas`.

## Para o Word (etapa 6), guardado
- **A lista sai pronta como `ListaPronta`:** cada referência em pedaços de texto com as marcas (itálico, negrito, sublinhado, versalete, sobrescrito, o endereço que se clica), na ordem do estilo, com o código da obra. O conversor do Word pede a mesma lista (`listaDoTrabalhoNoWorker`) e escreve cada referência como um parágrafo do estilo "Referências", sem refazer a conta.
- **O recuo das linhas seguintes** é o do modelo (a regra da Lista de referências), como no PDF desde a 5a-2.
- **A 5a-3 não muda nada do que vai para o Word:** as citações e a lista saem iguais. O conversor do Word lê as regras de citação pelo mesmo `LeitorDeCitacoes`.

## Lições
- **O citeproc-js não relê uma obra que já tem:** para mudar uma obra, ela sai e volta (`montarLista` faz isso sozinho, comparando o texto de cada obra).
- **No Typst 0.14, o texto dentro de um `block[…]` não é parágrafo:** o recuo das linhas seguintes (`par(hanging-indent)`) não vale nele. É preciso `par[…]`.
- **Uma marca invisível muda a justificação da linha:** tirar ou pôr um elemento no meio do texto mexe nas posições (menos de 1 ponto).
- **Na prévia do navegador, o Vite recarrega a página** na primeira vez que vê uma dependência nova (o citeproc-js): só na prévia de desenvolvimento, não no programa.
- **Comparar PDFs sem pdftotext no GitHub:** nos testes, a sonda no Typst (`compilador.query`, como a do recuo em src/citacoes/lista.test.ts).
- **(5a-3) A ordem das Escolhas do autor segue a ordem das regras no modelo resolvido**, que começa pelo Em branco. Pôr regras novas no Em branco pode mudar a ordem na tela: um teste (src/referencias/referencias.test.ts) confere.
- **(5a-3) Uma regra que valia pela presença às vezes fazia duas coisas:** "referências, título da obra" também tirava o endereço quando havia DOI, e "citação, obra sem autor" também punha a primeira palavra em maiúsculas na lista. Ao virar valor, cada coisa ganhou a sua regra.

## Conferido
- **Os testes:** npm test (1635), tsc, conferir-modelos, codigo (40), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir, vite build. No GitHub, "testes" e "windows" passaram nos dois PRs.
- **Antes e depois, os 53 trabalhos** (os 40 casos e os 13 .apud de verdade que abrem):
  - **5a-1:** o código fora da lista igual nos 53; o PDF idêntico, palavra por palavra e na posição, em 49 (nos outros 4, só as 2 referências das aspas);
  - **5a-2:** o PDF idêntico nos 37 em ABNT e no exemplo; nos 16 em APA, só as páginas da lista.
- **O Chrome de verdade,** nos dois temas, em 1400 e 1000 px, sem erros no console: o crédito, a janela Sobre (foco no Fechar, Esc fecha, a licença abre), a Prévia em ABNT (1,6 s) e em APA (1,1 s) com as referências conferidas, digitar sem refazer a lista e Exportar PDF com a lista.
- **5a-3:**
  - npm test (1649), tsc, conferir-modelos, codigo (40 iguais, sem gravar), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir e vite build. No GitHub, "testes" e "windows" passaram;
  - **antes e depois, o PDF de 55 trabalhos** (os 40 casos, os 13 .apud de verdade que abrem e os 2 exemplos novos da versão 18), palavra por palavra e na posição: **idêntico nos 55**, e o código Typst também. Os roteiros ficaram em /home/claude/medir, fora do repositório: `gerar.mts` monta o PDF de cada trabalho e tira o texto com as posições (`pdftotext -bbox`), e `comparar.sh` compara duas medições;
  - **o Chrome de verdade,** nos dois temas, em 1400 e 1000 px, sem erros no console. Os dois .apud da versão 18 abrem com as citações certas, a Prévia monta, as Escolhas do autor continuam iguais, e ao digitar o trabalho é salvo na versão 19.

## A conferir no Windows pelo Francisco
- No instalador do PR: o crédito ao abrir, a janela "Sobre o Apud", a lista na Prévia em ABNT e em APA (com o recuo de 1,27 cm na APA) e o PDF exportado.
- **5a-3:** abrir um trabalho seu de antes, conferir as citações e a Prévia em ABNT e em APA, exportar o PDF e, depois de salvar, abrir de novo.

## O que vem depois
- **A 4a (Opus), numa conversa nova:** os modelos por dentro (o item 8 da ordem). Prompt: claude/prompt-v2-etapa-4a.md.
