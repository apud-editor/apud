# Estado da V2: etapa 4, parte 1 (a 4a: os modelos por dentro)

Registro da 4a, feita no Opus em 01/12/2026. O prompt é claude/prompt-v2-etapa-4a.md; onde ele for mais velho, vale este documento. **A 4a está feita: 4a-1, 4a-2, 4a-3 (em dois PRs) e 4a-4 (em dois PRs).** A próxima parte é a **0d, a marca nova** (Sonnet; decisão 36), com o prompt claude/prompt-v2-etapa-0d.md. Depois dela vem a 4b (as telas dos modelos, Sonnet), com o prompt claude/prompt-v2-etapa-4b.md, já escrito no fim da 4a-4.

- **4a-1 (os espaços em pontos e meia linha):** PR #70, merge em 01/12/2026 (commit e80fb96). As verificações "testes" (duas) e "windows" passaram, e o merge veio depois do "sim" do Francisco.
- **4a-2 (os modelos da pessoa e a peça trocável das citações):** PR #71, merge em 01/12/2026 (commit 0fa5d07). As verificações "testes" (duas) e "windows" passaram, e o merge veio depois do "sim" do Francisco.
- **4a-3 (o estilo CSL importado), em dois PRs** (escolha do Francisco, 01/12/2026), os dois com o merge depois do "sim" dele e com as verificações verdes:
  - **4a-3a (o estilo guardado, as mudanças por cima e o recuo):** PR #72, merge em 01/12/2026 (commit aec00b2). O "windows" falhou uma vez num download do próprio GitHub (o arquivo baixado veio com outro código) e passou ao rodar de novo.
  - **4a-3b (a citação no texto vinda do processador):** PR #73, merge em 01/12/2026 (commit 112f6f2).
- **4a-4, em dois PRs** (escolha do Francisco, 01/12/2026), os dois com o merge depois do "sim" dele e com as verificações verdes:
  - **4a-4a ("o modelo mudou" por dentro):** PR #74, merge em 01/12/2026 (commit 037b313).
  - **4a-4b (o arquivo para mandar, a logo e os dados da instituição, e importar):** PR #75, merge em 01/12/2026 (commit ff0a80c). Foi aberto sobre o ramo do #74 e passou para o `main` depois do merge dele (rebase e as verificações de novo).

## Escolhas do Francisco (01/12/2026, antes de começar)
Todas as recomendadas.
- **A divisão em 4 partes**, cada uma com um PR:
  - **4a-1:** os espaços em pontos e meia linha, com o Espaço entre blocos (decisão 18);
  - **4a-2:** os modelos da pessoa, em vários níveis, presos à revisão da base (decisão 4), e a peça trocável das citações (decisão 12);
  - **4a-3:** o estilo importado (decisões 9, 10 e 17): o estilo e o "pai", as mudanças por cima e a citação no texto montada pelo citeproc-js no worker;
  - **4a-4:** o "o modelo mudou" por dentro, o arquivo de modelo (decisão 6) e importar com conferência.
- **Os modelos da pessoa ficam em Documentos\Apud\Modelos**, uma pasta própria ao lado dos trabalhos.
- **O arquivo de modelo se chama `.apudmodelo`** (por exemplo, "APA – Revista X.apudmodelo").
- **A peça trocável das citações:** uma linha no topo do modelo, "citações de: APA 7, revisão 17". De lá vêm as regras de Citações e referências, o estilo CSL e a forma da Lista de referências (recuo, espaço entre as referências, entrelinha e título). O que o próprio modelo escreve vale por cima.
- **As mudanças por cima de um estilo importado:** as 5 já provadas entram na 4a-3: et al., prenomes, "e" ou "&", sobrenome em maiúsculas e as palavras ("Disponível em", "Acesso em", "In", os meses). O nome curto da revista (precisa do campo novo no cadastro) e as maiúsculas nos títulos (não testadas) ficam para a 5c.
- **O recuo da lista num estilo importado: segue o estilo.** Se o .csl pede o recuo das linhas seguintes (hanging-indent), sai 1,27 cm; se não pede, sai sem recuo. A pessoa pode trocar no painel. (A pergunta foi refeita com um exemplo; a primeira versão não ficou clara.)
- **Estilo de notas** (Chicago notas, ABNT notas): recusado na importação, com o aviso de que chega na parte Sistemas, onde a citação vira nota. A 4a aceita os estilos com a citação no texto (autor e data, numérico, autor e página).
- **O .apud pode subir de versão em cada parte que precisar.** Cada PR fica completo e pode ir para o `main` sozinho.

## Escolhas do Francisco na 4a-3 (01/12/2026)
Todas as recomendadas.
- **A 4a-3 em dois PRs:** 4a-3a (guardar o estilo e o pai, as mudanças por cima, o recuo e a recusa do estilo de notas) e 4a-3b (a citação no texto vinda do processador, no editor, nas janelas de citar e no PDF).
- **As mudanças por cima valem só na lista de referências.** A citação no texto fica como o estilo da revista faz. O et al. é a exceção: tem uma regra para a citação e outra para a lista. (Na prova, cada mudança valia nas duas; com o sobrenome em maiúsculas também na citação, sairia "(SILVA, 2020)", a forma antiga da ABNT.)

## Escolhas do Francisco na 4a-4 (01/12/2026)
Todas as recomendadas.
- **A 4a-4 em dois PRs:** 4a-4a ("o modelo mudou") e 4a-4b (o arquivo para mandar, a logo e importar, com o prompt da 4b).
- **O que a pessoa recusou fica dentro do trabalho** (o .apud na versão 23), e não no computador: vai junto quando o trabalho é mandado ou muda de computador.
- **Um modelo recebido cujo código já existe na pasta: comparar.** Igual, nada a fazer. O recebido é mais novo: o Apud oferece atualizar o da pessoa (os trabalhos com ele mostram "o modelo mudou"). Mais velho, ou diferente na mesma revisão: guarda como cópia, com outro código e "(recebido)" no nome, sem mexer no dela.
- **A logo e os dados da instituição no modelo** (decisão 5): a logo, o nome da instituição, o curso e a cidade. Um trabalho novo já sai com a logo na capa e os dados preenchidos. (Antes da 4a-4, a logo era uma imagem do trabalho, posta na capa à mão, e o modelo só sabia a largura dela.)

## Decisões do Claude contadas ao Francisco (01/12/2026)
- **O trabalho leva uma cópia do estilo importado**, como já leva a cópia do modelo. Assim o trabalho mandado a outra pessoa, ou com o modelo apagado, continua abrindo igual (4a-3).
- **O modelo da pessoa tem um código próprio** além do nome, para poder ser renomeado e para dois modelos de mesmo nome não se confundirem (4a-2).
- **Ao aceitar parte do "o modelo mudou",** o Apud lembra o que a pessoa recusou e não pergunta de novo, a não ser que o modelo mude aquele valor outra vez (4a-4).
- **Estilos reais do Zotero:** o repositório público citation-style-language/styles abre daqui só para leitura (clone raso e esparso), com os estilos independentes e os dependentes (mais de 8 mil). Não é preciso pedir .csl ao Francisco.
- **(4a-3)** O nome das regras novas começa por "estilo," (`estilo, prenomes`), para não se confundir com as regras da ABNT do Apud, que só valem no estilo dela.
- **(4a-3)** As mudanças por cima ficam no modelo, como as outras regras de citação: o trabalho não as troca sozinho, e a tela "Escolhas do autor" não ganhou linhas novas. A 4b pode mudar isso.
- **(4a-3)** Ao lado do "e" e do "&", entrou "nenhum" (só o separador: "SILVA, A.; SOUZA, B.").
- **(4a-3)** A APA do Zotero entra como `apa-importado.csl`: um estilo importado não pode ter o nome de um estilo do Apud.
- **(4a-3b)** O que o CSL não sabe dizer sai como o estilo faz (decisão 17): na APA do Zotero, a narrativa sai "Dias & Lopes (2025)" e a lei com o título inteiro. O Apud não corrige; o caso raro se resolve escrevendo à mão (5d).
- **(4a-3b)** Numa citação sobrescrita ("texto¹"), o que o Apud acrescenta fica fora do número: "Freud, 1915 *apud* ²" e "² (grifo nosso)". O sistema numérico de verdade é da parte Sistemas.
- **(4a-4) O Apud avisa quando a revisão de qualquer modelo da cadeia muda,** também a de um modelo de cima ou a do modelo de onde vêm as citações, com o antes e o depois de cada valor e de qual modelo veio a mudança.
- **(4a-4) O que não muda o PDF entra sozinho, sem pergunta:** a fonte da regra, o comentário, as anotações da norma (o grupo "norma", as regras reservadas e os elementos guardados para depois) e a situação sozinha (fixo, ajustável, escolha). A exceção é a situação de um valor em que o trabalho tem uma escolha própria. Uma revisão nova sem diferença só atualiza o número na cópia.
- **(4a-4) Uma escolha do trabalho num valor que mudou** aparece na mudança ("seu trabalho usa outro valor aqui") e continua valendo por cima. **Uma escolha que o modelo novo não aceita mais sai**, e a tela fica sabendo (uma escolha com erro faria todas pararem de valer).
- **(4a-4) Um modelo da pessoa renomeado leva as escolhas do trabalho para o nome novo** (resolve a pendência da 4a-2, no momento em que o trabalho percebe o novo nome).
- **(4a-4) Falta um modelo de cima num arquivo recebido:** recusado, explicando ("falta o modelo X, revisão N, de onde este vem; peça o arquivo de novo").
- **(4a-4) Um arquivo feito sobre uma revisão de um modelo do Apud mais nova que a deste Apud** entra com um aviso ("atualize o Apud; até lá, pode sair um pouco diferente").
- **(4a-4) O nome da instituição, o curso e a cidade do modelo só preenchem um trabalho novo:** depois, os dados são do trabalho, e uma mudança neles no modelo entra sozinha na cópia, sem mexer no trabalho. A logo é forma (sai na capa pelo modelo), e uma logo nova é perguntada.

## Números de hoje (no `main`, depois da 4a)
- .apud na **versão 24** (a 4a-1 subiu para a 20; a 4a-2, para a 21; a 4a-3a, para a 22; a 4a-4a, para a 23; a 4a-4b, para a 24). O `.apudmodelo` na **versão 3** (2 na 4a-3a; 3 na 4a-4b).
- Gabarito do código: **47 casos**. A 4a-1 acrescentou dois (`espacos-em-pontos-e-meia-linha-abnt` e `-apa`); a 4a-2, um (`prova-abnt-com-citacoes-da-apa`); a 4a-3a, dois (`prova-estilo-importado-dependente` e `-com-mudancas`, gravados de novo na 4a-3b, quando as citações passaram a vir do estilo); a 4a-3b, um (`prova-estilo-importado-numerico`); a 4a-4b, um (`logo-do-modelo-abnt`). Os 43 de antes da 4a-3, sempre iguais, sem gravar de novo.
- **1800 testes** (1649 antes da 4a; 1668 depois da 4a-1; 1700 depois da 4a-2; 1738 depois da 4a-3a; 1750 depois da 4a-3b; 1776 depois da 4a-4a).
- Modelos: **Em branco revisão 12, ABNT 21, APA 18, exemplo 13, ABNT com citações da APA 2** (a 4a-4 não mudou nenhum).
- O lado de dentro (src-tauri/arquivos): 9 testes (`cargo test`), sem mudança na 4a-3 nem na 4a-4.
- **Estilos reais do Zotero em `testes/estilos`** (CC BY-SA 3.0, sem mudança, com um LEIA-ME): APA, Vancouver (`nlm-citation-sequence.csl`), IEEE, MLA, Chicago autor e data, ABNT da UFRGS, Elsevier autor e data, ABNT notas e, em `dependentes/`, a Revista Brasileira de Ciências do Esporte e os Arquivos Brasileiros de Cardiologia.

## 4a-1: o que entrou (PR #70)
- **Os espaços do modelo aceitam meia linha e pontos** (decisão 18): "meia linha", "1,5 linha", "2,5 linhas" (de meia em meia, até 5) e "6 pt", "4,5 pt" (até 72 pt), além de "1 linha", "2 linhas", "1 linha em branco" e "nenhuma", que ficam como eram, com o mesmo texto. Vale para o espaço antes e depois (títulos, citação longa, ilustrações, peças da capa e das folhas, palavras-chave), o espaço entre as referências e o espaço para a assinatura. O atalho "espaço antes e depois" acompanha.
- **A linha é a do Texto** (ABNT: 20,7 pt; APA: 27,6 pt). Na lista de referências, a linha em branco é a simples (13,8 pt), como já era.
- **O Espaço entre blocos acompanha:** `{ "tipo": "espaco", "linhas": 0.5 }` ou `{ "tipo": "espaco", "pontos": 6 }`. No editor, o rótulo diz "Espaço · meia linha" ou "Espaço · 6 pt", e a altura na tela é aproximada. As teclas 1 a 5 continuam e voltam para linhas inteiras; um tamanho em meia linha ou pontos não acende botão. O "Personalizar…" é da 4b.
- **Com os valores de hoje, o código Typst é o mesmo, letra por letra.**
- **O .apud na versão 20:** a 19 só aceitava linhas inteiras de 1 a 5 no Espaço; um arquivo da 19 abre como está.
- **modelos/LEIA-ME.md** ganhou a seção "Os espaços".

## 4a-2: o que entrou (PR #71)
- **Os modelos da pessoa** (decisão 4): arquivos `.apudmodelo` em Documentos\Apud\Modelos, um por modelo; o mesmo arquivo serve para mandar a outra pessoa (a 4a-3 pôs nele o estilo importado; a 4a-4, os dados da instituição e os modelos de cima).
  - Em JSON, como a cópia do modelo no .apud (o Apud escreve; os modelos do Apud continuam em texto): `formato: "apud-modelo"`, `versao: 1` (2 desde a 4a-3a, 3 desde a 4a-4b), e o `modelo` com a ficha (`id`, `nome`, `revisao`, `dataDaRevisao`, `notaDaRevisao`, `herdaDe`, `citacoesDe`), os `valores` (as diferenças, sem o `de`: são todas do modelo), os `atalhos` e as `notas` das seções.
  - **Um código próprio** (`m-` e 12 letras e números), que não muda quando o modelo é renomeado. Os modelos da pessoa se acham pelo código; os do Apud, pelo nome (o `id` deles é tirado do nome).
  - **Em vários níveis** (APA › revista › cópia da pessoa), cada um preso à revisão do de cima: a revisão nova do de cima dá um aviso (sem o "atualize o número", que é dos modelos em texto).
  - **Recusados, com o motivo:** o arquivo estragado ou de um Apud mais novo (formato, versão, ficha, código, data, elemento ou valor que não existe, escolha fora das opções, regra de citação com efeito "desligada"); o nome de um modelo do Apud; o código repetido (um arquivo copiado na mão); o modelo de cima que não existe; uma volta.
- **A peça trocável das citações** (decisão 12): a linha `citações de: APA 7, revisão 17` na ficha dos modelos em texto, e o `citacoesDe` nos da pessoa.
  - Traz o elemento Citações e referências **inteiro** (as regras que só o modelo de cima tinha saem), com o estilo CSL, e a forma da Lista de referências: o título, a entrelinha, o espaço entre as referências e o recuo das linhas seguintes (`PECA_DAS_CITACOES`). O que o modelo escreve vale por cima.
  - A citação longa, o alinhamento e a página nova da lista ficam com a forma do modelo.
  - Presa à revisão, como o "herda de": aviso na revisão nova, erro em outra versão, erro no modelo que não existe e nas voltas.
- **A lista de referências usa a entrelinha dela** (antes, a simples ou a do texto): com a peça, a lista da APA sai dupla num trabalho da ABNT. Nos modelos de hoje, o código é idêntico.
- **"Salvar como modelo" por dentro:** `modeloDoTrabalho` (as escolhas do trabalho viram um modelo da pessoa feito a partir do modelo do trabalho), com `camadaDosAjustes` (o que `aplicarAjustes` põe por cima, separado).
- **A pasta dos modelos:**
  - no programa, os comandos `pasta_dos_modelos`, `listar_modelos`, `ler_modelo`, `criar_modelo`, `salvar_modelo` e `renomear_modelo` (src-tauri/src/lib.rs), com a mesma gravação segura dos trabalhos (`Pasta::abrir_modelos`, src-tauri/arquivos);
  - na prévia, a memória do navegador (chave `apud:modelo:`).

  Apagar um modelo fica para a 4b (galeria).
- **O .apud na versão 21:** a ficha da cópia do modelo guarda o código do modelo de cima (`herdaDe.id`) e de onde vêm as citações (`citacoesDe`). Um arquivo da 20 abre como está.
- **modelos/LEIA-ME.md:** a linha "citações de" e a seção "Os modelos da pessoa".
- **conferir-modelos** mostra "citações de APA, revisão 17" ao lado da cadeia.

## 4a-3a: o que entrou (PR #72)
- **O estilo importado lido e conferido** (src/citacoes/estilo-importado.ts, sem o citeproc-js, porque a conferência roda na tela):
  - `fichaDoEstilo` lê o código (`<id>`), o nome (`<title>`), a classe (no texto ou em nota), o tipo da citação (autor e data, numérico, autor) e, num dependente, o código do pai (`<link rel="independent-parent">`). Recusa, explicando, o que não é um estilo CSL, o que não tem código, citação ou lista;
  - `importarEstilo(texto, pai?)` é o que a 4b vai chamar: confere o estilo e o pai (o certo, e não dependente), **recusa o estilo de notas** com o aviso de que chega na parte Sistemas (`AVISO_DO_ESTILO_DE_NOTAS`) e dá o nome do arquivo, tirado do código (`nomeDoEstiloImportado`; "-importado" quando é o nome de um estilo do Apud);
  - `estiloParaMontar` acha o estilo do modelo (o importado, ou o do Apud) e, num dependente, devolve o pai, que é quem monta.
- **O estilo guardado no modelo e no trabalho:**
  - `Modelo.estilos` e `ModeloResolvido.estilos`: o estilo e o pai, como vieram. O modelo somado leva só os de que precisa (`estilosNecessarios`, pela regra "estilo csl"; o de baixo vale por cima). Um modelo de baixo herda o estilo; a peça das citações traz o estilo do modelo de onde vem; voltar para um estilo do Apud tira o importado;
  - **o `.apudmodelo` na versão 2**, com `estilos: [{ nome, conteudo }]`. Um da versão 1 abre como está;
  - **o `.apud` na versão 22**: a cópia do modelo leva `estilos`, para abrir igual sem o modelo (conferido: lido sem nenhum modelo por perto, o código Typst sai o mesmo). Um arquivo da 21 (ou anterior) abre como está, e a cópia ganha as regras novas "como no estilo" (`completarCopia` agora vale até a 21);
  - **a conferência dos modelos** recusa o estilo que não está guardado, o dependente sem o pai e o estilo de notas;
  - `comEstiloImportado(modelo, importado)` escreve no modelo a regra "estilo csl" e o recuo "como no estilo" (a 4b chama ao importar).
- **As mudanças por cima do estilo** (decisão 10; src/citacoes/por-cima.ts), aplicadas por programa numa cópia do estilo, ao montar a norma (`normaDoTrabalho`):
  - **as regras novas**, na lista única, com efeito, "como no estilo" no Em branco: `estilo, et al. na citação`, `estilo, et al. na lista` ("todos os autores", "a partir de 4 autores", "a partir de 7 autores, os 6 primeiros"), `estilo, prenomes` (por extenso, iniciais), `estilo, antes do último autor` (e, &, nenhum), `estilo, sobrenome` (maiúsculas, como escrito), `estilo, rótulo do endereço`, `estilo, rótulo do acesso`, `estilo, in` e `estilo, meses`;
  - **só na lista** (escolha do Francisco): o Apud copia as macros que a lista usa, com o nome começando por `apud-lista-` (`PREFIXO_DA_LISTA`), e muda só a cópia; a ordem da lista (`<sort>`) fica com as de antes. O et al. da citação muda o `<citation>` e as macros dela;
  - **as opções dos nomes da raiz** (`<style>`) descem para a citação e a lista antes da mudança (`OPCOES_QUE_DESCEM`): o citeproc-js não deixa a lista desfazer um `initialize="false"` da raiz, e não há "and" vazio;
  - **as palavras** entram como termos do pt-BR dentro do estilo (no bloco `<locale xml:lang="pt-BR">` dele, se houver, ou num novo). Só mudam quando o estilo usa o termo;
  - **sem pedido, o estilo volta como veio, letra por letra** (conferido nos 7 estilos reais e nos 2 do Apud);
  - **valem em qualquer estilo** (paridade), também nos do Apud, depois das marcas;
  - **num estilo importado, as regras com marcas do Apud** (`referências, prenomes`…) não mexem, e os dados vão como o Zotero os daria (`FORMA_DOS_DADOS` dá "csl").
- **O recuo da lista "como no estilo"** (`recuoDaLista`, o valor `COMO_NO_ESTILO`): 1,27 cm se o estilo pede o recuo, nenhum se não pede (`recuoDaListaEmCm`, src/conversor/fluidez.ts, com `ListaPronta.recuoDoEstilo`), para o PDF e o Word. A pessoa pode trocar (o valor é ajustável no modelo importado).
- **Num estilo numérico,** a lista saía com uma quebra de linha e espaços antes do número (a forma do HTML do processador): `pedacosDoHtml` deixa isso de lado. Nos estilos do Apud, nada muda.
- **Os modelos:** Em branco 12 (as regras novas, "como no estilo"), ABNT 21, APA 18, exemplo 13, ABNT com citações da APA 2 (conferidos sobre o Em branco novo, sem mudar valor).
- **O teste de paridade** ganhou um modelo da pessoa com o estilo da Revista Brasileira de Ciências do Esporte (dependente, com o pai).
- **modelos/LEIA-ME.md** ganhou a seção "O estilo importado de uma revista".

## 4a-3b: o que entrou (PR #73)
- **A citação no texto num estilo importado vem do processador** (decisão 17), montada **junto com a lista, no mesmo processador** (`montarCitacoes`, src/citacoes/lista.ts, com o `rebuildProcessorState` do citeproc-js): as letras (2020a), a numeração e os desempates batem entre o texto e a lista.
- **O pedido e a resposta** (src/citacoes/do-estilo.ts, sem o citeproc-js):
  - `pedidoAoEstilo(doc, perfil, csl)`: as obras citadas e uma chamada por citação, na ordem do texto. A página vai como página do estilo (`locator`, `label: "page"`); o que é do Apud vai antes ou depois (`prefix`, `suffix`): o apud ("Freud, 1915 *apud*", com a expressão, a vírgula e o itálico do modelo), o grifo nosso (quando o modelo o põe na chamada), a tradução nossa e o localizador que não é página ("art. 5");
  - **a narrativa em duas chamadas:** só o autor (`author-only`) e o resto (`suppress-author`). Num estilo numérico, que não tem "só o autor", o nome vem do motor do Apud (`Motor.nomesNaNarrativa`): "Lima, Costa e Reis (2)". No MLA sem página, sai só o autor ("Lima et al."). A pontuação que o estilo deixa depois do autor sai ("Silva; Souza, " na UFRGS);
  - **a fala de participante** não vai ao processador; a obra apagada sai como no Apud;
  - **numa citação sobrescrita** (`citacaoSobrescrita`: o layout da citação com `vertical-align="sup"`), o que é do Apud fica fora do número;
  - `citacoesDoEstilo(doc, perfil, csl, resposta)`: as citações prontas, na ordem do texto, com os avisos e as obras do motor do Apud (`montarTodas`).
- **Os pedaços da citação** (`Pedaco`, src/citacoes/motor.ts) podem ter negrito, sobrescrito, subscrito e versalete, além do itálico. O conversor (`pedacosParaTypst`) e a tela (`PedacosDaCitacao`, `pedacosNoDom`, src/editor/previa-da-citacao.tsx) escrevem cada um. Nos estilos do Apud, o código é o mesmo.
- **No worker:** o pedido `citar` (src/citacoes/lista.worker.ts) e, em src/citacoes/lista-no-worker.ts, `motorDaLista.citar`, `citacoesDoEstiloNoWorker` e `doProcessadorNoWorker` (a lista e, num estilo importado, as citações, para o conversor). Nos scripts e nos testes, `doProcessador` (src/conversor/com-lista.ts), que `documentoParaTypstComLista` já usa.
- **O editor espera o worker** (escolha do Francisco): `CitacoesNoTexto` aceita uma resposta que chega depois (`CalcularCitacoes`); até lá, cada citação fica com o texto que tinha, e uma resposta velha que chega depois de um pedido novo fica de lado. **As janelas de citar também esperam** (o "@", a janelinha e a janela completa): `PreviaDaCitacao` e `usePrevia`.
- **O conversor pede as citações prontas** num estilo importado (`OpcoesDoConversor.citacoes`; sem elas, para com o motivo, como a lista) e acha cada uma pela própria citação. A Prévia e o PDF exportado as recebem do worker.
- **modelos/LEIA-ME.md:** a citação no texto num estilo importado.

## 4a-4a: o que entrou (PR #74)
- **"O modelo mudou" por dentro** (decisão 4; src/modelos/mudou.ts, conta pura, sem tela):
  - `modeloAtualDaCopia(copia, embutido, daPessoa)`: o modelo de agora de onde a cópia veio (um da pessoa pelo código, um do Apud pelo nome). Sem ele (apagado, de outra pessoa, com erros), não há o que comparar;
  - `oQueMudou(copia, atual, ajustes?)` e `oQueMudouNoTrabalho(trabalho, atual)`: `undefined` quando nada muda o trabalho; senão, `ModeloMudou` com `cadeia` (cada modelo com a revisão de antes e a de agora, o nome antes quando foi renomeado, a nota da revisão nova), `perguntar` (as mudanças a decidir), `sozinhas` e `jaRecusadas` (quantas);
  - **a comparação é nos valores já somados** (todos os níveis, com a peça das citações): uma mudança aparece no elemento em que o modelo a escreveu (a fonte do Texto, uma vez só), com o antes e o depois que valem ali (`LadoDaMudanca`: o texto, a situação, a origem, o modelo, o comentário e `herdadoDe` quando o valor vem de um elemento de cima). `MudancaNoValor` diz quem mudou (`quem`), o atalho que a escreveu (`atalho`, para a tela juntar as linhas) e a escolha do trabalho nela (`escolhaDoTrabalho`). `MudancaNoEstilo`: o arquivo do estilo importado (ou do pai) que mudou;
  - **o que não muda o PDF entra sozinho** (ver "Decisões do Claude");
  - `aplicarMudancas(copia, atual, aceitas, ajustes?)`: a cópia nova, com a ficha e a cadeia de agora e as mudanças não aceitas de volta como estavam. As recusadas ficam guardadas (`ModeloResolvido.recusadas`: o valor recusado, com a situação, ou a impressão digital do estilo, `impressaoDigital`). Os atalhos continuam valendo só quando os valores ficam como eles dizem;
  - `trabalhoComModeloNovo(trabalho, atual, aceitas)`: o trabalho com a cópia nova, as escolhas levadas para o nome novo de um modelo renomeado e, em `escolhasQueSairam`, as que o modelo novo não aceita mais.
- **O .apud na versão 23:** a cópia do modelo pode levar `recusadas`. Um arquivo da 22 (ou anterior) abre como está.
- **Nos 15 .apud de verdade:** 8 sem nada a perguntar; os 7 mais antigos com 1 ou 2 perguntas (por exemplo, "a lista de referências começa em página nova: não → menos em artigo"; "espaço antes da data de aprovação: nenhuma → 1 linha"). Recusando tudo e abrindo de novo, nenhum pergunta mais.
- **modelos/LEIA-ME.md:** "Como atualizar um modelo quando a norma muda" diz como o Apud mostra a mudança aos trabalhos, e que a nota da revisão e a origem são o que a pessoa lê para decidir.

## 4a-4b: o que entrou (PR #75)
- **Os dados da instituição no modelo** (decisão 5): `DadosDaInstituicao` (src/modelos/tipos.ts: `instituicao`, `curso`, `cidade` e a `logo`, uma `Imagem` inteira), em `Modelo.dadosDaInstituicao` e `ModeloResolvido.dadosDaInstituicao`, herdados campo a campo (`somarDadosDaInstituicao`, src/modelos/herdar.ts). `comDadosDaInstituicao(modelo, dados)` escreve no modelo (a 4b chama).
  - **A logo na capa:** as faixas do modelo aceitam `logo` (`PECA_DA_LOGO`, src/modelos/elementos.ts), e `faixasDoModelo` (src/conversor/pecas.ts) a põe como uma peça "logo" com a imagem do modelo. Sem logo no modelo, a peça não sai.
  - **A imagem vem do modelo, e não do trabalho:** `imagensDoTrabalho(doc, modelo)` (src/conversor/elementos.ts) soma as imagens do trabalho e a logo do modelo, no fim; `caminhosDasImagens` e `arquivosDasImagens` aceitam o modelo; o conversor, a Prévia e o PDF exportado usam. No editor, `ImagensNoEditor` também acha a logo do modelo (TelaDoTrabalho).
  - **Um trabalho novo** recebe o nome da instituição, o curso e a cidade do modelo no que a pessoa deixou em branco (`comDadosDoModelo`, usado por `trabalhoNovo`, src/telas/trabalho.ts).
  - **Para o "Salvar como modelo" (4b):** `dadosDaInstituicaoDoTrabalho(doc)` (src/modelos/da-pessoa.ts) acha no trabalho a instituição, o curso, a cidade e a logo da capa.
  - **"O modelo mudou" conhece a logo** (`MudancaNaLogo`, chave `CHAVE_DA_LOGO`; a recusa é `{ logo: código }`).
- **O arquivo para mandar** (decisão 6): `modelosDeCima(modelo, daPessoa)` (os modelos da pessoa de onde ele vem, também o das citações, de cima para baixo, sem os do Apud) e `arquivoParaMandar(modelo, daPessoa)` (src/modelos/da-pessoa.ts), com `escreverArquivoParaMandar` (src/modelos/arquivo-de-modelo.ts). `lerArquivoDeModelo` devolve também `deCima`.
- **O `.apudmodelo` na versão 3:** `dadosDaInstituicao` no modelo e, no arquivo para mandar, `deCima`. Na pasta, cada modelo continua no próprio arquivo.
- **Importar com conferência** (src/modelos/importar.ts):
  - `planejarImportacao(texto, doApud, pasta, { atualizar? })`: confere sem gravar e devolve o `PlanoDeImportacao` (a ação de cada modelo: `novo`, `jaTem`, `atualizar` ou `copia`, com o modelo como fica na pasta, os avisos e `atualiza`) ou o erro explicado. Com `atualizar: false`, o mais novo entra como cópia;
  - a cópia ganha outro código e "(recebido)" no nome ("(recebido 2)" se já houver), e os modelos que vieram junto passam a apontar para ela;
  - `importarModelo(plano, pasta)`: grava cada um no próprio arquivo (criar ou salvar).
- **O .apud na versão 24:** a cópia do modelo pode levar `dadosDaInstituicao`, com a logo. Um arquivo da 23 (ou anterior) abre como está.
- **Gabarito:** o caso novo `logo-do-modelo-abnt` (o documento de prova num modelo da pessoa com a logo no alto da capa). Os ajudantes `normaDoModeloDaPessoa` e `modeloDaUniversidadeComLogo` estão em scripts/prova-lib.ts; `mapearImagens` aceita o modelo.
- **O teste de paridade** ganhou o modelo com a logo (`universidade-com-logo.apudmodelo`).
- **modelos/LEIA-ME.md:** "Os modelos da pessoa" fala dos dados da instituição, do arquivo para mandar e de importar.

## Os nomes que as próximas partes usam
- **src/documento/modelo.ts:** `TamanhoDoEspaco` (`{ linhas }` ou `{ pontos }`), `Espaco` (`{ tipo: "espaco" } & TamanhoDoEspaco`), `MAIOR_ESPACO`, `tamanhoDoEspacoValido`, `textoDoTamanho`, `mesmoTamanho`; `LINHAS_DO_ESPACO` ficou só para as teclas e os botões (1 a 5). `LinhasDoEspaco` saiu.
- **src/modelos/valores.ts:** `espacoEmBranco` (no lugar de `linhasEmBranco`), `tamanhoDoValor`, `semEspaco`, `MAIOR_ESPACO_EM_PONTOS`; **(4a-3)** `COMO_NO_ESTILO`, `ehComoNoEstilo`, `recuoDaLista`, `RECUO_DO_ESTILO_EM_CM`, `textoOuComoNoEstilo`, `mesesOuComoNoEstilo`, `EtAlPorCima`, `lerEtAl`, `textoDoEtAl`, `etAlPorCima`.
- **src/perfis/valores.ts:** `lerNumero` passou a ser exportado.
- **src/conversor/typst.ts:** `Leitor.espaco`, `espacoTypst`, `comEspaco` (no lugar de `comLinhas`); **(4a-3b)** `OpcoesDoConversor.citacoes`.
- **src/documento/tiptap.ts:** `tamanhoDoNo`, `atributosDoTamanho` (o nó do Espaço tem os atributos `linhas` e `pontos`).
- **src/editor/fluidez.ts:** `rotuloDoEspaco(tamanho)`, `espacoSelecionado` devolve `{ pos, tamanho }`, `mudarEspaco(state, tamanho)`.
- **src/conversor/fluidez.ts:** `espacoEmPontos(tamanho, modelo, linha?)`, `alturaDaLinhaSimplesEmPontos`; **(4a-3a)** `recuoDaListaEmCm(modelo, recuoDoEstilo)`.
- **scripts/prova-lib.ts:** `::: espaço meia /`, `::: espaço 1,5 /`, `::: espaço 6 pt /`; **(4a-3)** `PASTA_DOS_ESTILOS_DO_ZOTERO`, `estiloDoZotero`, `estilosDoApud`, `modeloComEstiloDoZotero(base, estilo, pai?, nome?, regras?)`, `normaComEstiloDoZotero(base, estilo, pai?, regras?, ajustes?)`; **(4a-4)** `normaDoModeloDaPessoa(modelo, ajustes?)`, `modeloDaUniversidadeComLogo()`, `mapearImagens(compilador, doc, raiz?, modelo?)`.
- **(4a-2) src/modelos/tipos.ts:** `ReferenciaAModelo` (`id?`, `nome`, `versao?`, `revisao`), `IdentificacaoDoModelo.citacoesDe`, `Modelo.pecaDasCitacoes`; **(4a-3a)** `Modelo.estilos`, `ModeloResolvido.estilos`; **(4a-4)** `Recusada`, `ModeloResolvido.recusadas`, `DadosDaInstituicao`, `Modelo.dadosDaInstituicao`, `ModeloResolvido.dadosDaInstituicao`.
- **(4a-2) src/modelos/herdar.ts:** `PECA_DAS_CITACOES`, `valoresDaPeca`, `porCimaDe(base, modelo)` (somar um modelo por cima de outro já somado). Desde a 4a-3a, `resolver`, `porCimaDe` e `somar` levam os estilos de que o modelo precisa; desde a 4a-4b, os dados da instituição (`somarDadosDaInstituicao`).
- **(4a-2) src/modelos/conferir.ts:** `conferirModelos(arquivos, daPessoa)`, `ResultadoDaConferencia.daPessoa`; a ficha aceita "citações de" (`CAMPOS_DA_FICHA`, src/modelos/ler.ts). Desde a 4a-3a, confere o estilo importado do modelo somado.
- **(4a-2) src/modelos/arquivo-de-modelo.ts:** `EXTENSAO_DO_MODELO`, `VERSAO_DO_ARQUIVO_DE_MODELO` (3 desde a 4a-4b), `novoCodigoDeModelo`, `ehCodigoDaPessoa`, `referenciaA`, `escreverArquivoDeModelo`, `lerArquivoDeModelo` (desde a 4a-4b, com `deCima`), `dataDeHoje`, `modeloAPartirDe`, `novaRevisao`, `renomearModelo`, `comCitacoesDe`; **(4a-3a)** `comEstiloImportado`; **(4a-4b)** `escreverArquivoParaMandar`, `comDadosDaInstituicao`.
- **(4a-2) src/modelos/da-pessoa.ts:** `ModeloDaPessoa`, `conferirModelosDaPessoa(doApud, daPessoa)`, `modeloDaPessoaPeloCodigo`, `lerPastaDeModelos`, `modeloDoTrabalho`; **(4a-4b)** `modelosDeCima`, `arquivoParaMandar`, `dadosDaInstituicaoDoTrabalho`.
- **(4a-2) src/modelos/arquivo.ts:** exportados `identificacaoParaArquivo`, `identificacaoDoArquivo`, `valoresParaArquivo(valores, comDe)`, `valoresDoArquivo(v, atalhos, de?)`. Desde a 4a-3a, a cópia do modelo leva `estilos`; **(4a-4)** `situacaoParaArquivo`, `situacaoDoArquivo`, `imagemDoArquivo`, `dadosDaInstituicaoParaArquivo`, `dadosDaInstituicaoDoArquivo`; a cópia leva `recusadas` e `dadosDaInstituicao`.
- **(4a-2) src/modelos/ajustes.ts:** `camadaDosAjustes`, `CamadaDosAjustes`. **src/modelos/embutidos.ts:** `textosDosModelos`. **src/modelos/elementos.ts:** `elementoPeloId`; **(4a-4b)** `PECA_DA_LOGO`.
- **(4a-2) src/arquivos/armazenamento.ts:** `PastaDeModelos`, `pastaDeModelos`, `modelosDoNavegador`.
- **(4a-3a) src/modelos/norma.ts:** `NormaDoTrabalho.estiloImportado`; o `csl` de um dependente é o pai, com as mudanças por cima.
- **(4a-3a) src/citacoes/estilo-importado.ts:** `EstiloDoModelo`, `ESTILOS_DO_APUD`, `ehEstiloDoApud`, `NOME_DE_ESTILO`, `FichaDoEstilo`, `fichaDoEstilo`, `nomeDoEstiloImportado`, `AVISO_DO_ESTILO_DE_NOTAS`, `EstiloImportado`, `importarEstilo`, `EstiloParaMontar`, `estiloParaMontar`, `estilosNecessarios`, `lerEstilosDoArquivo`.
- **(4a-3a) src/citacoes/por-cima.ts:** `MudancasPorCima`, `mudancasDoModelo`, `aplicarMudancasDoModelo`, `aplicarMudancasPorCima`, `semMudancas`, `PREFIXO_DA_LISTA`.
- **(4a-3b) src/citacoes/lista.ts:** `ObraNaChamada`, `CitacoesDoEstilo`, `montarCitacoes(csl, itens, chamadas)`.
- **(4a-3b) src/citacoes/do-estilo.ts:** `PedidoAoEstilo`, `citacaoSobrescrita`, `pedidoAoEstilo`, `citacoesDoEstilo`.
- **(4a-3b) src/citacoes/lista-no-worker.ts:** `motorDaLista.citar`, `citacoesDoEstiloNoWorker`, `doProcessadorNoWorker`. **src/conversor/com-lista.ts:** `doProcessador`.
- **(4a-3b) src/citacoes/motor.ts:** `Pedaco` com `negrito`, `sobrescrito`, `subscrito`, `versalete`; `Motor.nomesNaNarrativa(referencia)`. **src/citacoes/todas.ts:** `documentoDaPrevia`.
- **(4a-3b) src/editor/citacoes.ts:** `CalcularCitacoes` (`distribuirCitacoes` pode devolver uma promessa). **src/editor/previa-da-citacao.tsx:** `PreviaDaCitacao`, `usePrevia`, `PedacosDaCitacao`, `pedacosNoDom`.
- **(4a-4a) src/modelos/mudou.ts:** `LadoDaMudanca`, `MudancaNoValor`, `MudancaNoEstilo`, `MudancaNaLogo` (4a-4b), `Mudanca`, `RevisaoNaCadeia`, `ModeloMudou`, `chaveDoValor`, `chaveDoEstilo`, `CHAVE_DA_LOGO`, `impressaoDigital`, `oQueMudou`, `aplicarMudancas`, `modeloAtualDaCopia`, `oQueMudouNoTrabalho`, `trabalhoComModeloNovo`.
- **(4a-4b) src/modelos/importar.ts:** `AcaoNaImportacao`, `ModeloRecebido`, `PlanoDeImportacao`, `ResultadoDoPlano`, `SUFIXO_DA_COPIA`, `planejarImportacao`, `importarModelo`.
- **(4a-4b) src/conversor/elementos.ts:** `imagensDoTrabalho(doc, modelo?)`; `caminhosDasImagens(doc, modelo?)` e `arquivosDasImagens(doc, modelo?)`. **src/telas/trabalho.ts:** `comDadosDoModelo`.

## Para o Word (etapa 6), guardado
- `espacoEmPontos` aceita qualquer tamanho: as linhas, com meia linha, viram pontos pela altura da linha; os pontos vão como estão. Serve para o Espaço e para os espaços do modelo (`tamanhoDoValor`).
- Na lista de referências, a linha é a simples (`alturaDaLinhaSimplesEmPontos`), como no PDF.
- **(4a-2)** Nada muda no que vai para o Word: o conversor do Word lê o mesmo modelo somado, com a peça. A entrelinha da lista é a dela, como no PDF.
- **(4a-3a)** O recuo das linhas seguintes da lista, em cm: `recuoDaListaEmCm(modelo, lista.recuoDoEstilo)` resolve o "como no estilo".
- **(4a-3b)** O conversor do Word recebe as citações prontas como o do PDF: `doProcessadorNoWorker` dá a lista e, num estilo importado, as citações, na ordem do texto (`citacoesDoTexto`). Os pedaços podem ter negrito, sobrescrito, subscrito e versalete.
- **(4a-4a)** Nada muda: o conversor lê o mesmo modelo somado.
- **(4a-4b)** A logo do modelo é mais uma imagem da capa: o conversor do Word pega as imagens de `imagensDoTrabalho(doc, modelo)` e as faixas de `faixasDaFolha`, como o PDF.

## Lições
- **`r.numero` lê qualquer número:** um espaço em pontos lido como número viraria linhas. Os espaços passaram a ser lidos só por `Leitor.espaco`, que diz a unidade.
- **Comparar linhas com pontos** (a peça escondida que passa o espaço para a de baixo) só dá certo em pontos, pela altura da linha do Texto.
- **Os documentos grandes do projeto** ficam também numa cópia em /home/claude/docs (fora do repositório): edita-se a cópia e grava-se com `project_write` pelo `local_path`, sem reescrever tudo. Numa conversa nova, a pasta não existe: o primeiro `Write` reescreve o documento inteiro.
- **(4a-2) A peça das citações troca o elemento inteiro:** pôr os valores da APA por cima dos da ABNT deixava as regras que só a ABNT tinha ("o que a norma diz").
- **(4a-2) A lista de referências escrevia a entrelinha do texto,** e não a dela: não aparecia porque nos modelos de hoje a lista era simples ou igual ao texto.
- **(4a-2) O vitest não mostra o console:** para olhar valores num teste de rascunho, grava-se num arquivo.
- **(4a-2) O programa inteiro (src-tauri) não monta aqui** (falta a biblioteca de janelas do Linux): o `cargo test` de src-tauri/arquivos roda, e o resto é conferido pela verificação "windows" do PR.
- **(4a-3) No citeproc-js, o `initialize="false"` da raiz não se desfaz** com um `initialize="true"` na lista ou no nome: as opções dos nomes da raiz descem para a citação e a lista antes de mudar.
- **(4a-3) As macros de um estilo servem à citação e à lista:** para mudar só a lista, copiam-se as macros dela.
- **(4a-3) O `rebuildProcessorState` tira as citações que não estão no pedido:** o mesmo processador serve a pedidos seguidos, sem montar de novo o estilo.
- **(4a-3) Os testes que leem os estilos grandes do Zotero** (o Chicago tem 168 KB) passam do tempo de 5 s no GitHub: esses arquivos de teste têm `vi.setConfig({ testTimeout: 60_000 })`.
- **(4a-3) O "windows" pode falhar num download do GitHub** ("hash mismatch of downloaded file"): roda-se o job de novo (`gh api -X POST repos/apud-editor/apud/actions/jobs/<id>/rerun`).
- **(4a-4) Ao salvar, o editor joga fora as imagens que nenhum bloco usa** (`imagensUsadas`, TelaDoTrabalho): por isso a logo do modelo fica no modelo (e na cópia do .apud), e não nas imagens do trabalho.
- **(4a-4) A versão do documento acompanha a do arquivo** (`VERSAO_DO_FORMATO` em src/documento/modelo.ts, com a lista das versões): as duas sobem juntas, e os testes que conferem a versão gravada mudam junto.
- **(4a-4) Um modelo com o nome de um modelo do Apud** sai da conferência sem o `modelo` (só a mensagem): para achar o resultado dele, a importação usa o nome do arquivo.
- **(4a-4) Dois PRs seguidos que sobem a versão:** o segundo pode ser aberto sobre o ramo do primeiro; depois do merge (squash) do primeiro, `git rebase --onto origin/main <ponta do ramo do primeiro>` e troca da base do PR para `main` (`gh api -X PATCH …/pulls/<n> -f base=main`), com as verificações de novo.
- **(4a-4) Na prévia do navegador,** o trabalho abre com dois cliques na linha do Painel (o nome que aparece é o do trabalho, não o da chave); o botão da Prévia tem `aria-label="Prévia"`; a Abertura recolhida abre pelo "· Editar" dela.

## Conferido (4a-1)
- npm test (1668), tsc, conferir-modelos, codigo (40 iguais e 2 novos), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir e vite build. No GitHub, "testes" e "windows" passaram.
- **Antes e depois, o PDF de 55 trabalhos** (os 40 casos e os 15 .apud de verdade), palavra por palavra e na posição: **idêntico nos 55**, e o código Typst também.
- **Os roteiros de medir** ficam em /home/claude/medir, fora do repositório (refeitos na 4a-3 e na 4a-4, numa conversa nova):
  - `gerar.mts <repositório> <saída>` monta o PDF de cada caso e de cada .apud e tira o texto com as posições (`pdftotext -bbox`). O compilador usa as fontes de public/fontes; as imagens dos casos são achadas pelo código (o começo do SHA-256, entre os arquivos de testes/), e as dos .apud vêm de `mapearImagens`;
  - `comparar.sh <antes> <depois>` compara as duas medições, sem as datas do PDF.
- **O Chrome de verdade,** nos dois temas, em 1400 e 1000 px, sem erros no console:
  - um trabalho com um Espaço de meia linha e outro de 6 pt;
  - a tecla 2 e o Ctrl+Z;
  - a Prévia;
  - o salvamento na versão 20.

## Conferido (4a-2)
- npm test (1700), tsc, conferir-modelos, codigo (42 iguais e 1 novo), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir, vite build e `cargo test` (src-tauri/arquivos, 9). No GitHub, "testes" e "windows" passaram.
- **O teste de paridade** ganhou o exemplo "ABNT com citações da APA" e um modelo da pessoa em `.apudmodelo` (três níveis, com as citações da ABNT): os dois passam em tudo, inclusive no PDF.
- **Antes e depois, o PDF dos 57 trabalhos** (os 42 casos e os 15 .apud de verdade): idêntico, e o código Typst também. O caso novo, conferido de olho: a forma da ABNT, as chamadas da APA ("(Souza, 2020a, 2020b)") e a lista dupla com o recuo de 1,27 cm, sob "REFERÊNCIAS".
- **O Chrome de verdade:** o trabalho com os Espaços abre e é salvo na versão 21, sem erros no console.

## Conferido (4a-3)
- **4a-3a:** npm test (1738), tsc, conferir-modelos, codigo (43 iguais e 2 novos), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir e vite build. No GitHub, "testes" (duas) e "windows" passaram.
- **4a-3b:** npm test (1750), tsc, conferir-modelos, codigo (43 iguais, os 2 da 4a-3a gravados de novo e 1 novo), prova e artigos (iguais), exemplo-pdf e vite build. No GitHub, "testes" (duas) e "windows" passaram.
- **Antes da 4a-3 e depois da 4a-3b, o PDF dos 58 trabalhos** (os 43 casos e os 15 .apud de verdade): **idêntico**. No código Typst dos casos, só a primeira linha (o comentário com a revisão do modelo).
- **Os casos novos, conferidos de olho no PDF:** a forma da APA com a lista da revista brasileira, sem recuo; a forma da ABNT com a APA do Zotero e as cinco mudanças, com o recuo de 1,27 cm; o numérico, com "(1)", "Lima, Costa e Reis (2)" e a lista numerada na ordem das citações.
- **As mudanças por cima nos 7 estilos reais:** cada uma muda a lista, todas juntas também, e as da lista não mexem na citação (comparada pelo citeproc-js).
- **O Chrome de verdade, sem erros no console:**
  - **4a-3a:** um trabalho com o modelo de uma revista com estilo importado abre; a Prévia mostra a lista no estilo da revista; o trabalho é salvo na versão 22, com os dois estilos dentro;
  - **4a-3b:** num trabalho com o estilo dos Arquivos Brasileiros de Cardiologia, o editor mostra "(1)", "Lima, Costa e Reis (2)"; o "@" mostra "(2)" na prévia e insere a citação, que aparece depois da resposta do worker; a janelinha mostra "Na norma: (1)"; a Prévia mostra as citações numéricas. Um trabalho em ABNT continua igual.

## Conferido (4a-4)
- **4a-4a:** npm test (1776), tsc, conferir-modelos, codigo (46 iguais), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir, vite build e `cargo test` (9). No GitHub, "testes" (duas) e "windows" passaram.
- **4a-4b:** npm test (1800), tsc, conferir-modelos, codigo (46 iguais e 1 novo), prova e artigos (iguais), exemplo-pdf, termos-do-csl --conferir, vite build e `cargo test` (9). No GitHub, "testes" (duas) e "windows" passaram, também depois do rebase sobre o `main`.
- **Antes da 4a-4 e depois de cada PR, o PDF dos 61 trabalhos** (os 46 casos e os 15 .apud de verdade): **idêntico**. O caso novo, conferido de olho: a logo do modelo no alto da capa, antes da instituição.
- **Os 15 .apud de verdade no "o modelo mudou":** ver "4a-4a: o que entrou".
- **O Chrome de verdade, sem erros no console:**
  - **4a-4a:** um trabalho da versão 22 abre, é editado e é salvo na versão 23;
  - **4a-4b:** um trabalho criado com um modelo com a logo abre; o editor mostra a logo na capa (a peça "Logo" com a imagem) e a instituição e a cidade preenchidas; a Prévia mostra a logo no alto da capa; o trabalho é salvo na versão 24, com a logo só na cópia do modelo (nenhuma imagem no documento).

## A conferir no Windows pelo Francisco
- **4a-1:** abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar, abrir de novo.
- **4a-2:** a Prévia e o PDF de um trabalho seu (iguais); depois de abrir o Apud, a pasta Documentos\Apud\Modelos existe (vazia).
- **4a-3:** abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 22), abrir de novo. Nas citações dos trabalhos em ABNT e APA, nada muda.
- **4a-4:** abrir um trabalho seu de antes, conferir a Prévia e o PDF exportado (iguais) e, depois de salvar (o trabalho passa para a versão 24), abrir de novo.

## O que vem depois
- **0d (Sonnet):** a marca nova (decisão 36), entre a 4a e a 4b. Prompt: claude/prompt-v2-etapa-0d.md.
- **4b (Sonnet):** as telas dos modelos (o item 9 da ordem), com o que a 4a deixou por dentro (claude/pendencias.md). Prompt: claude/prompt-v2-etapa-4b.md, escrito no fim da 4a-4; a 0d o confere e atualiza.
