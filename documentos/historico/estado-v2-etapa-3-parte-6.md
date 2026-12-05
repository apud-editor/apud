# Estado da V2: etapa 3, parte 6 (3k: a página, a numeração e os autores)

Registro do que a 3k entregou (30/11/2026), em três PRs:
- **3k-1a** (página e numeração, por dentro): **PR #59**, merge em 30/11/2026 (commit e246efb).
- **3k-1b** (autores com várias afiliações e as marcas do MLA, por dentro): **PR #60**, merge em 30/11/2026 (commit 0cfcf61).
- **3k-2** (as telas): **PR #61**, merge em 30/11/2026 (commit 6d72b35).

Os três merges vieram depois do "sim" do Francisco. **A 3k está completa.**

## Números de hoje (no `main`, depois da 3k-2)
- .apud na **versão 16** (documento na 16 também). A 3k-2 não mudou o formato.
- Gabarito do código: **34 casos** (32 iguais aos da 3k-1b; 2 mudados de propósito na 3k-2, ver abaixo).
- **1441 testes**. tsc, build, conferir-modelos, prova e artigos sem diferença.
- Modelos: Em branco revisão 8, ABNT 17, APA 14, exemplo da universidade 9 (a 3k-2 não mudou nenhum).

---

# 3k-1a: página e numeração (PR #59)

## O que entrou (por dentro)
Todas as propriedades novas entram com o valor que o PDF já tinha. O que a pessoa muda sai do valor inicial.

| O quê | Onde no modelo | Valor de antes |
| --- | --- | --- |
| Papel A4 ou Carta | Página › papel | A4 |
| Impressão só frente ou frente e verso | Página › impressão | só frente |
| Margens invertidas no verso | Página › margens, inverter no verso | sim (só vale em frente e verso) |
| Número do verso do outro lado | Número da página › página no verso, posição do número | canto superior esquerdo |
| Seção primária em página ímpar | Títulos › Nível 1 › seção primária, em frente e verso | ABNT: página ímpar; Em branco: qualquer página (só vale em frente e verso) |
| Hifenização do documento | Texto › hifenização | não |
| Algarismos antes do texto | Número da página › Antes do texto › algarismos | arábicos |
| Algarismos e contagem no texto | Número da página › No texto › algarismos, contagem | arábicos, continua |
| Forma do número do título | Títulos › forma do número, ponto depois do número | arábicos, sem ponto |
| Sumário até que nível | Abertura › Sumário › níveis | 5 |
| Formato da data | Abertura › formato da data | por extenso (a outra é numérica, "30/11/2026") |
| Figuras e tabelas por capítulo | Ilustrações › numeração | sequência |

Decisões do Francisco (30/11/2026): só as duas formas comuns de data; o MLA "a página de título ocupa uma página própria" aparece no painel, ligada (feito na 3k-1b); a 3k-1 se divide em 1a e 1b.

## Os nomes que a etapa 6 usa
- **src/conversor/numeracao.ts** (a conta que o PDF usa e o Word vai usar):
  - `numeracaoDasPaginas(modelo)`: lista de partes (`antesDoTexto`, `texto`), cada uma com `algarismos`, `formato` ("1", "i", "I"), `contagem`, `aparece` e `lugar`; mais `contarACapa` e `lugarNoVerso`. Cada parte vira uma seção do Word.
  - `paginaImpressa(modelo)`: `papel`, `tamanho` em cm, `margens`, `frenteEVerso`, `invertidasNoVerso`, `secaoPrimariaEmPaginaImpar`.
  - `emFrenteEVerso`, `papelDoModelo`, `TAMANHO_DO_PAPEL`.
- **src/modelos/algarismos.ts:** `numeroRomano` (1 a 3999), `numeroEmLetra` (A a Z, depois AA, BB), `numeroNaForma(n, forma)`.
- **src/modelos/titulos.ts:** `formaDoNumeroDosTitulos(modelo)`; `formaDosTitulos` escreve o número do nível 1 na forma do modelo (I, A) e os de baixo em arábicos (I.1).
- **src/modelos/ilustracoes.ts:** `numerarIlustracoes` devolve também `numeroEscrito` ("2.1", "A.1"); `numeracaoPorCapitulo(modelo)`. O PDF, as listas de ilustrações e de tabelas, a referência cruzada e o editor (`ilustracoesDoEditor`, em src/editor/partes.ts, agora leva também títulos de nível 1 e as partes) usam a mesma conta.
- **src/conversor/abertura.ts:** `dataNumerica`, `dataDoModelo(d, modelo)`.

## Como sai no PDF
- Papel: `paper: "a4"` ou `"us-letter"`.
- Frente e verso: margens `inside`/`outside` do Typst (a paridade é a da folha de papel); número do verso do outro lado; `pagebreak(weak: true, to: "odd")` para a seção primária (a folha em branco só quando precisa); o fim de cada parte da abertura vai para a página ímpar.
- Numeração em partes: o número da página usa o formato da parte, e o marcador `<apud-texto>` diz onde o texto começa; "recomeça em 1" zera a contagem ali. No sumário e nas listas, a página sai nos algarismos da parte.
- A capa que não conta (ABNT) não leva número, mesmo se o número aparecer desde a primeira página contada. **Desde a 3k-2, a ficha catalográfica que não conta também não** (ver abaixo).
- Páginas em branco que o "página ímpar" insere mostram o número (como o Word).
- O cabeçalho com o título curto (APA) não segue o verso.

## Por que o PDF antigo não mudou
O gabarito (27 casos) ficou idêntico. Os 4 casos novos: `numeracao-em-partes-abnt`, `frente-e-verso-abnt`, `carta-e-hifenizacao-apa` e `titulos-romanos-e-figuras-por-capitulo-abnt`. O trabalho de teste (TCC ABNT) usa "figuras por capítulo" e "romanos antes do texto, o texto recomeçando em 1" nas escolhas dele (`ajustes` de `trabalhoDeTeste`); `documentoDeTesteDa3g` mantém o PDF antigo.

## O arquivo .apud versão 15
- Nenhum dado se perde: um arquivo até a 14 abre como está; ao gravar, só a versão muda e a cópia do modelo ganha as 9 propriedades novas (a ABNT já tinha papel, impressão, margens invertidas, número do verso e a seção primária como notas; a APA não).
- Exemplo de verdade da versão 14 nos testes: `src/arquivos/exemplos/trabalho-de-teste-versao-14.apud` (gerado do `main` em 27b301a).

## Limites e o que fica
Em claude/pendencias.md, "Deixado pela 3k-1a": a conferência no Windows e o que o Word faz com o frente e verso. O "Figura 0.1" e a página que não conta repetindo o número foram resolvidos na 3k-2.

---

# 3k-1b: autores com várias afiliações e as marcas do MLA (PR #60)

## Escolhas do Francisco (30/11/2026)
- **APA, como o site da APA (APA 7, 2.6):**
  - números sobrescritos depois dos nomes só quando os autores têm afiliações diferentes;
  - cada afiliação numa linha, centralizada, com o número na frente;
  - sem números quando todos têm as mesmas (ou quando é um autor só, com duas).
- **ABNT, a nota de rodapé já agora (NBR 6022:2018):**
  - os dados de vínculo vão em nota, com chamada própria (\*, †, ‡, §, depois \*\*, ††), diferente da das notas do texto;
  - é a sequência que o Word tem pronta (formato "chicago" das notas).
- **Os números seguem a ordem dos autores:** o 1 é a primeira afiliação do primeiro autor; nunca sai um 2 antes de um 1.

## O dado
- **`DadosDoTrabalho.afiliacoes?: Afiliacao[]`**, cada uma com `{ texto, autores: number[] }`:
  - os autores são as posições em `autores`, em ordem e sem repetir;
  - se nenhuma afiliação tem autores, todas são de todos;
  - sem a lista, a afiliação é "Curso, Instituição", de todos (o caso simples, como até a versão 15).
- **Os autores continuam `string[]`:** nada mais que lê os autores mudou.
- **`moverAutor`, `tirarAutor` e `reordenarAutores`** (src/documento/modelo.ts) levam a ligação junto:
  - os botões ↑, ↓ e Tirar de Configurações › Dados já os usam (`CamposDosDados.tsx`);
  - `limparDados` também os usa, para tirar os autores em branco e as afiliações sem texto.
- **No arquivo**, um autor que não existe (ou fora de ordem, ou repetido) estraga os dados: o Apud recusa, com o motivo.

## A conta e as peças (os nomes que a etapa 6 usa)
- **src/conversor/afiliacoes.ts:**
  - `afiliacoesDoTrabalho(dados, forma, numeros)` devolve `{ forma, comMarcas, afiliacoes: [{ marca, texto, autores }], dosAutores }`;
  - `marcaDaAfiliacao(n, forma)` dá "1", "2"… ou "\*", "†"…;
  - `separadorDasMarcas` (vírgula entre números, nada entre símbolos);
  - `marcasEmSobrescrito` ("¹˒²", só para a tela).
  - Uma afiliação de ninguém vai para o fim da lista. Na nota, ela não sai, porque não teria chamada.
- **src/conversor/pecas.ts:**
  - `afiliacoesDaFolha(modelo, folha, faixas, dados, semIdentificacao)` lê a forma da peça Afiliação. Devolve undefined sem essa peça (com o dado); sem os autores visíveis, a lista sai sem marcas;
  - `textoDaPeca(…, afiliacoes)` devolve, a mais, `pedacos` (o texto e as marcas, `PedacoDaPeca`) e `emNota` (a afiliação que vai na nota não ocupa lugar). As `linhas` levam as marcas em sobrescrito, para a tela.
- **src/modelos/elementos.ts:**
  - `FORMAS_DAS_AFILIACOES` ("lista com números", "nota de rodapé");
  - `QUANDO_NUMERAR_AS_AFILIACOES` ("quando as afiliações dos autores são diferentes", "sempre");
  - `SOBRENOME_NO_CABECALHO` ("não", "antes do número").
- **src/conversor/abertura.ts:** `sobrenomeDoAutor`, `sobrenomeNoCabecalho(modelo, dados, semIdentificacao)`, `paginaDeTituloPropria(modelo)`, `ocupaAFolha(tipo, modelo)`; `paginaNovaPodeSair` aceita o modelo; `tituloRepetido` aceita a abertura (motivo novo: "a página de título fica no alto do texto").

## No modelo
| O quê | Onde | Em branco | ABNT | APA |
| --- | --- | --- | --- | --- |
| Forma das afiliações | Abertura › Peças › Afiliação › forma (e na Página de título › Peças) | lista com números | nota de rodapé (NBR 6022, ajustável) | lista com números (APA 7, 2.6) |
| Quando a lista leva números | … › Afiliação › números | quando diferentes | (do Em branco) | quando diferentes (ajustável) |
| Sobrenome do autor no cabeçalho (MLA) | Página › Cabeçalho › sobrenome do autor | não | não | não |
| A página de título ocupa uma página própria (MLA) | Abertura › Página de título › ocupa uma página própria | sim | sim | sim |

A forma e os números valem para o trabalho todo (sem "só esta peça"). As quatro linhas aparecem no painel (`src/modelos/painel.ts`: `DA_AFILIACAO`, `pagina.cabecalho`, `abertura.paginaDeTitulo`).

## Como sai no PDF
- **Lista (APA):** `Ana Souza#super[1]\, Bruno Lima#super[1,2] e Carla Dias#super[2]` e `#super[1] Universidade A`, uma por linha.
- **Nota (ABNT):**
  - `#footnote(numbering: (..n) => "*")[Universidade A]<apud-afiliacao-<folha>-1>`;
  - o segundo autor da mesma afiliação repete a chamada com `#footnote(<etiqueta>, numbering: …)`;
  - depois da folha vem `#counter(footnote).update(0)`, e as notas do texto começam em 1;
  - a folha com notas sai no fluxo da página (com `v(1fr)`), e não na grade da altura da página, para as notas caberem no pé. As folhas sem notas saem com o mesmo código de antes.
- **Sobrenome no cabeçalho:** `[Souza #counter(page).display("1")]`, do lado do número.
- **Página de título sem página própria:**
  - as peças das três faixas vão uma embaixo da outra, num bloco no alto da primeira página, e o texto vem logo abaixo;
  - o elemento seguinte da Abertura segue a regra de página nova dele;
  - o título não se repete.

## Por que o PDF antigo não mudou
- Os 31 casos ficaram idênticos.
- Os 3 casos novos:
  - `afiliacoes-apa-profissional`;
  - `afiliacoes-em-nota-abnt` (o documento de prova como artigo ABNT, com a página de título no alto do texto);
  - `marcas-do-mla-apa`.
- `AFILIACOES_DE_TESTE` (scripts/codigo-lib.ts): três autores, duas afiliações, escritas na ordem contrária à dos autores.
- **A mudança combinada com o Francisco:** um trabalho ABNT que tenha a peça Afiliação numa folha (inclusive a página de título posta numa ABNT, pela paridade) passa a sair com a nota.

## O arquivo .apud versão 16
- Um arquivo até a 15 abre como está, sem afiliações.
- Ao gravar, só a versão muda, e a cópia do modelo ganha as 6 propriedades novas.
- Exemplo de verdade da versão 15 nos testes: `src/arquivos/exemplos/trabalho-de-teste-versao-15.apud` (gerado do `main` em e246efb).
- Um arquivo da versão 17 é recusado, explicando.

## Trabalho de teste
- A autora tem duas afiliações: o curso e o CAPS II de Itajaí (testes/trabalho-de-teste/abertura.json).
- Na ABNT, o código sai igual com e sem elas.
- Trocado para APA, a página de título mostra as duas, uma por linha, sem números.
- `documentoDeTesteDa3g` tira as afiliações (os casos antigos não mudam).

---

# 3k-2: as telas (PR #61)

Feita no Opus (a parte era de tela, para o Sonnet; as duas mudanças no PDF abaixo pediram o Opus). Nenhuma mudança no formato do .apud nem nos modelos.

## Escolhas do Francisco (30/11/2026)
- **Ligar autores e afiliações:** os números ao lado de cada autor (um botão por afiliação; clicar liga ou desliga).
- **Onde ficam a página e a numeração:** um item no menu Modelo, "Página e numeração…", que abre o painel completo.
- **Versão sem identificação:** as afiliações somem junto com os autores (numa avaliação cega, a instituição também identifica). Muda o PDF da versão sem identificação.
- **"Figura 0.1" antes do primeiro capítulo:** "faça como a norma". Nenhuma norma trata do caso: a ABNT pede a numeração em sequência (o padrão dos modelos), e a numeração por capítulo é costume, em que o Word e o LaTeX também escrevem 0.1. **Fica "Figura 0.1"**, para o PDF e o Word darem o mesmo número.

## O que entrou
**Afiliações (Configurações › Dados)**
- **Caso simples:** só a frase discreta "Autores de lugares diferentes, ou mais de um vínculo? Várias afiliações…" (revelação progressiva). O assistente não mostra nada disso.
- **"Várias afiliações…"** abre a lista com a afiliação de hoje (curso e instituição, numa linha, de todos) e uma em branco (`abrirAfiliacoes`).
- **A lista** (`ListaDeAfiliacoes.tsx`): um campo por afiliação, com ↑, ↓ e Apagar, e "+ Afiliação". Apagando todas, a lista sai dos dados e a afiliação volta a ser o curso e a instituição.
- **Os números ao lado de cada autor** (`MarcasDoAutor`): o número é o lugar da afiliação na lista; os números do PDF seguem a ordem dos autores (a prévia mostra). Sem ligação escrita (todos têm todas), todos aparecem ligados; ao desligar um, a ligação passa a ser escrita para todos (`alternarLigacao`), e a tela não muda de repente.
- **"Como sai":** a linha dos autores e as afiliações como no PDF, pela mesma conta (`previaDasAfiliacoes`, sobre `afiliacoesDoTrabalho`), com "as afiliações vão em nota de rodapé" na ABNT.
- **Avisos:** a afiliação que não é de ninguém (na nota ela não sai) e o autor com nome que ainda não tem afiliação.
- **O curso e a instituição** continuam valendo para a capa e a folha de rosto (uma frase na lista diz isso).
- **A forma** vem do modelo (`formaDasAfiliacoes`): a da página de título, se ela está na Abertura; senão, a das peças da capa.
- **A peça Afiliação da Abertura**, com a lista, edita a mesma lista ali mesmo (como a banca: cada letra já vale, "Pronto" fecha), com a ligação dos autores numa linha por autor.
- As contas da tela estão em `src/telas/afiliacoes.ts` (puras).

**Página e numeração**
- **Modelo › Página e numeração…** abre o painel completo com o elemento `pagina` e as partes dele (`PARTES` em src/modelos/painel.ts): Página, Número da página, Antes do texto, No texto e Cabeçalho. O alvo é `{ tipo: "página" }` em src/telas/alvo-da-abertura.ts.
- **O painel abre na aba em que o elemento tem opções** (a Página só tem Opções).
- **Frases de exemplo** (`src/editor/exemplos-do-painel.ts`), com o valor de agora:
  - impressão: o que muda em frente e verso;
  - margens invertidas, número do verso e seção primária: "Só vale quando a impressão é frente e verso" (some em frente e verso);
  - No texto: "Exemplo, com três páginas antes do texto: i, ii, iii… e depois 1, 2, 3…" (ou "elas contam, mas o número não aparece");
  - forma do número dos títulos: "Ex.: I. Introdução e I.1. Objetivos";
  - sumário: "até o nível 3 (até 1.1.1)";
  - formato da data, numeração das ilustrações ("Figura 2.1"), hifenização, "ocupa uma página própria" e "sobrenome do autor" ("Souza 3").
- **A hifenização** aparece também no painel do parágrafo, ao lado da fonte e do tamanho ("vale para o texto todo").
- Os controles são os do painel que já existiam. Nada pediu um "Personalizar…" novo além do que a 4b já tem anotado (decisão 18).

**Marcas do MLA**
- **"Ocupa uma página própria"** no ⚙ da página de título (`PaginaPropriaNoAjuste`, em AberturaEmBlocos.tsx), com a frase do que muda; vale para o trabalho todo (escreve nas escolhas do trabalho).
- **No editor:** com "não", a página de título mostra "Fica no alto da primeira página, sem página própria: o que vem depois começa logo abaixo (muda no ⚙)". A linha "Página nova" seguinte segue a regra do elemento que vem depois (já era assim por dentro), e o título repetido mostra o motivo.
- **"Sobrenome do autor"** no painel do Cabeçalho (já estava lá), com o exemplo.

**Pendências resolvidas**
- **O 404 no console da prévia:** era o `/favicon.ico`. O index.html agora diz que não há ícone (`<link rel="icon" href="data:,">`). O programa usa os ícones do Tauri.
- **A página que não conta e mostrava o número** (3k-1a, item 2): a ficha catalográfica com "contada: não", quando o número aparece desde a primeira página contada, leva a marca `<apud-sem-numero>` e fica sem número. Na ABNT padrão, nada muda no código.
- **"Figura 0.1":** fica assim (escolha acima).

## O que mudou no PDF (de propósito)
- **`artigo-apa-sem-identificacao`:** a afiliação some na versão sem identificação (`afiliacao` entrou em `QUEM_ESCREVEU`, src/conversor/pecas.ts).
- **`numeracao-em-partes-abnt`:** a ficha catalográfica deixou de repetir o "i" (conferido no PDF: a página 3 ficou sem número).
- Os outros 32 casos ficaram idênticos.

## Testes
- 15 testes novos: `src/telas/afiliacoes.test.tsx` (lista, ligação, prévia, avisos, forma, Configurações › Dados com `renderToStaticMarkup`, as frases do painel e salvar e reabrir) e um caso em `src/conversor/pagina.test.ts` (a ficha sem número, com sonda no Typst).
- **Chrome de verdade, nos dois temas:** Dados com três autores, números, "+ Afiliação", autor e afiliação mudados de lugar, **salvar, voltar e reabrir** (a prévia saiu igual), Página e numeração, os painéis do título e do parágrafo, a peça Afiliação na página de título da APA e o ⚙ com "Ocupa uma página própria".

## A conferir no Windows (Francisco)
1. Os números sobrescritos (¹˒²) e as marcas \* † ‡ na prévia "Como sai", com as fontes do Windows.
2. O seletor de data no idioma do Windows.
3. Num trabalho ABNT: "Várias afiliações…", dois autores com números diferentes e a nota de rodapé no PDF.
4. Modelo › Página e numeração…: frente e verso e papel Carta, na Prévia.

## O que vem depois
- **3l-1 (Opus):** as tabelas por dentro (largura das colunas e o Quadro feito como tabela). Prompt: claude/prompt-v2-etapa-3l.md.
