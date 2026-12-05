# Estado da V2: etapa 5, parte 4 (a 5e: cadastro e gaveta)

Registro da 5e, o item 12 da ordem de claude/v2-modelos-configuraveis.md. O prompt é claude/prompt-v2-etapa-5e.md; onde ele for mais velho, vale este documento. A 5d está em claude/estado-v2-etapa-5-parte-3.md.

- **5e-1 (a biblioteca de referências da pessoa, por dentro, Opus): feita.** PR #98, merge em 02/12/2026 (commit 62d820d, squash), depois do "sim" do Francisco, com as três verificações verdes ("testes" duas vezes e "windows"). A primeira "windows" falhou por um erro de tipo numa linha do Rust (o programa não compila no ambiente do Claude), corrigido no segundo commit do PR.
- **O resto da 5e (as telas, Sonnet): a seguir**, numa conversa nova, pelo prompt claude/prompt-v2-etapa-5e.md (atualizado no fim da 5e-1).

## Escolhas do Francisco (02/12/2026, no começo da 5e; todas as recomendadas)
- **Onde mora a biblioteca: um arquivo só**, `Documentos\Apud\Biblioteca.apudbiblioteca`, gravado sem risco de ficar pela metade, como os .apud (e não uma pasta com uma obra por arquivo). Se ele estragar, as cópias dentro dos trabalhos refazem as obras.
- **Quando a mesma obra muda: muda a biblioteca, e os outros trabalhos perguntam.** Corrigir a obra num trabalho corrige na biblioteca; os outros trabalhos que a usam perguntam ao abrir, como em "o modelo mudou" (atualizar | manter a deste trabalho), e lembram a resposta. Um trabalho já entregue não muda sozinho.
- **Os trabalhos que já existem: todas as obras entram na primeira abertura** do Apud com a biblioteca. Ele lê os trabalhos sem alterá-los; as obras idênticas viram uma só, e as parecidas (aspas diferentes) ficam duas, porque juntar repetidas ficou fora (Z6).
- **De onde a obra veio: "usada em"**, a lista dos trabalhos que usam a obra hoje, lida dos próprios trabalhos (e não "cadastrada em").

## O que a medição mostrou (antes das perguntas)
- **O código da obra no trabalho não serve para ligar as duas pontas:** nos dois artigos de teste "Aqui na rua, não" (ABNT e APA), 23 obras têm o mesmo código, e 21 delas estão um pouco diferentes (quase sempre as aspas, “assim” ou "assim"). A biblioteca tem um código próprio.
- **O tamanho:** uma obra ocupa uns 430 bytes; mil obras, uns 420 KB.
- **Tudo o que cadastra, muda ou apaga uma obra num trabalho passa por dois pontos** (`salvarReferencia` e `apagarReferencia`, na TelaDoTrabalho).
- **Achado no teste:** os dois artigos de teste têm a mesma data de criação (um foi copiado do outro), como acontece quando a pessoa copia um .apud no Windows para começar outra versão. A data de criação, sozinha, não diz qual é o trabalho: a origem de cada obra guarda também a impressão digital dos dados (ver abaixo).

## Números de hoje (no `main`, depois da 5e-1)
- .apud na **versão 29**; `.apudmodelo` na **versão 7** (não mudou).
- O arquivo da biblioteca na **versão 1**.
- Gabarito do código: **53 casos**, todos iguais (`npm run codigo`).
- **2123 testes** (141 arquivos); `cargo test` do módulo dos arquivos com **17**.
- Modelos: não mudaram (Em branco 16, ABNT 26, APA 22, exemplo 18, ABNT com citações da APA 7).

## 5e-1: o que entrou (PR #98)
**A ligação no .apud** (versão 29)
- `Referencia.biblioteca?: LigacaoComABiblioteca` (src/documento/referencias.ts): `{ codigo, revisao }`, o código da obra na biblioteca e a última revisão dela que o trabalho já viu (aceitou, recusou ou escreveu). O `id` da obra continua sendo do trabalho (as citações apontam para ele).
- `VERSAO_DO_ARQUIVO` e `VERSAO_DO_FORMATO` em 29. Um arquivo até a 28 abre como está, sem ligações; a cópia do modelo não muda. Um Apud que só conhece a 28 recusa o arquivo novo com "feito numa versão mais nova", em vez de jogar fora as ligações. `conferirReferencia` confere a forma da ligação (uma estragada estraga a obra).
- **A ligação nunca chega ao motor das referências** (o CSL-JSON e o motor leem os campos um a um): o PDF e o Word não mudam.

**As regras da biblioteca** (src/biblioteca/biblioteca.ts; só conta, não lê nem grava)
- `Biblioteca { obras: ObraDaBiblioteca[]; trabalhosLidos?: true }`; `ObraDaBiblioteca { codigo, revisao, cadastradaEm, modificadaEm, obra, origens? }`. A `obra` tem a forma das referências do .apud, com o `id` igual ao código e sem ligação. O código é "b" e 12 letras ou números (`novoCodigoDaBiblioteca`).
- `OrigemDaObra { trabalho, obra, dados, revisao }`: de que trabalho (a data de criação, `Trabalho.criadoEm`, que não muda ao renomear nem ao mover) e de que obra dele a obra veio, com a impressão digital dos dados de lá (`impressaoDosDados`, o cyrb53 do `dadosDaObra`) e a revisão que aquele trabalho viu. A obra só se liga pela origem se ainda tem os mesmos dados: um .apud copiado não junta as obras dele às do original.
- `dadosDaObra`, `mesmosDados`, `camposDiferentes`: os dados sem o `id` e sem a ligação, com as chaves em ordem.
- `gravarNaBiblioteca(b, obra, { trabalho, doTrabalho, agora })`: a obra cadastrada ou mudada num trabalho vai para a biblioteca. Ligada: com dados novos, a obra da biblioteca muda e sobe a revisão; com os mesmos, nada muda; se ela não está na biblioteca (outro computador), volta com o mesmo código. Sem ligação: liga-se à obra idêntica que o trabalho ainda não usa, ou entra como obra nova.
- `ligarAoAbrir(b, { criadoEm, referencias }, agora)`: as obras do trabalho se ligam (só na memória; vão para o arquivo na próxima gravação, e abrir de novo antes liga do mesmo jeito). A ligada continua, acompanha a revisão quando os dados são os mesmos, e é perguntada quando a biblioteca é mais nova e os dados são outros; a cópia mudada sem a biblioteca (ou noutro computador) passa para ela. A sem ligação se liga pela origem, depois pela obra idêntica, ou entra como nova. Devolve também `mudaram: ObraQueMudou[]` (`{ obra, naBiblioteca, campos }`).
- `oQueMudouNaBiblioteca(b, referencias)` e `decidirAsMudancas(b, referencias, atualizar)`: a pergunta e a resposta. Atualizar traz os dados da biblioteca (com o `id` do trabalho); manter deixa os dados. Nas duas, a ligação sobe para a revisão de agora, e o trabalho não pergunta de novo até a obra mudar outra vez (como as recusadas de "o modelo mudou").
- `trazerOsTrabalhos(b, trabalhos, agora)`: a primeira abertura (marca `trabalhosLidos`). Os trabalhos não mudam; as idênticas viram uma só.
- Para a gaveta e o "@": `codigoNaBiblioteca`, `obrasForaDoTrabalho`, `buscarNaBiblioteca(b, trabalho, consulta)` (a busca e a ordem da gaveta) e `trazerParaOTrabalho(obra, doTrabalho, novoId)` (a cópia com a ligação; o código da biblioteca serve de código do trabalho quando está livre; se o trabalho já tem a obra, devolve a dele).
- `usadaEm(b, trabalhos)`: os nomes dos trabalhos que usam cada obra hoje, lidos deles (pela ligação, pela origem ou pelos dados idênticos).

**O arquivo da biblioteca** (src/biblioteca/arquivo.ts)
- `ARQUIVO_DA_BIBLIOTECA` ("Biblioteca.apudbiblioteca"), `VERSAO_DA_BIBLIOTECA` (1), `escreverBiblioteca` e `lerBiblioteca`: JSON legível, `{ formato: "apud-biblioteca", versao, trabalhosLidos?, obras }`. Cada obra é conferida como uma referência do .apud. Um arquivo estragado, de um Apud mais novo, com uma obra estragada ou com dois códigos iguais é recusado com o motivo.

**A biblioteca na memória** (src/biblioteca/guardada.ts)
- `criarLojaDaBiblioteca(guarda)` e `bibliotecaDaPessoa`: `carregar` (uma vez; sem o arquivo, a biblioteca vazia), `atual`, `mudar` (vale na hora, na memória, e o arquivo é gravado em seguida, inteiro, uma gravação por vez, sempre o mais recente), `gravando`, `erroAoGravar` e `ouvir` (para as telas).
- **Um arquivo estragado ou de um Apud mais novo deixa a biblioteca "indisponível"**: o Apud não grava por cima dele, e os trabalhos funcionam como antes. Uma gravação que falha fica na memória e é tentada de novo na próxima mudança.
- Os passos de cada momento: `trazerOsTrabalhosUmaVez`, `ligarOTrabalhoAoAbrir` e `gravarDoTrabalho`.

**Onde ficou ligada**
- `GuardaDaBiblioteca` e `guardaDaBiblioteca` (src/arquivos/armazenamento.ts): no programa, os comandos `ler_biblioteca` (nulo quando o arquivo ainda não existe) e `salvar_biblioteca`; na prévia no navegador, a chave `apud:biblioteca-da-previa`.
- Rust: `ARQUIVO_DA_BIBLIOTECA`, `ler_biblioteca` e `salvar_biblioteca` no módulo dos arquivos (src-tauri/arquivos, com a gravação segura de sempre e um teste novo) e os dois comandos em src-tauri/src/lib.rs, com a mesma trava dos trabalhos. O arquivo não aparece como trabalho no Painel (a lista só lê os `.apud`).
- O Painel: depois de ler os trabalhos, a primeira abertura (`trazerOsTrabalhosUmaVez`); ao abrir um trabalho, depois do "o modelo mudou", `ligarOTrabalhoAoAbrir`.
- A TelaDoTrabalho: `salvarReferencia` leva a ligação da obra de antes (o formulário não a conhece) e passa a obra por `gravarDoTrabalho`. O documento de exemplo do Editor de modelo (`edicao`) não mexe na biblioteca.
- Ao fechar o programa (src/telas/sair.ts), a biblioteca termina de gravar antes.

## Para o Word (5e-1)
- Nada novo: a ligação não chega ao motor das referências, e a lista e as citações saem iguais.

## Conferido (5e-1)
- `npm test`: 2123 testes (141 arquivos; 27 novos em src/biblioteca: biblioteca.test.ts, guardada.test.ts e mesmo-pdf.test.ts); os dois `tsc`; `cargo test` do módulo dos arquivos com 17.
- `npm run codigo`: **os 53 casos iguais**; `prova` (ABNT e APA) e `artigos` iguais (os .apud de teste restaurados); `conferir-modelos`; `termos-do-csl --conferir`; `vite build`.
- **Os .apud de verdade** (os 15 que abrem, das versões 8 a 24): entram na biblioteca, abrem ligados sem pergunta e, salvos na versão 29, dão o mesmo código Typst (src/biblioteca/mesmo-pdf.test.ts, um teste que fica). O da versão 3 continua recusado.
- **O Chrome de verdade** (a prévia no navegador, com os dois artigos de teste; claro a 1400 px e escuro a 1000 px com "reduzir movimento"): 93 obras na primeira abertura (43 + 52, menos as 2 idênticas), nenhuma a mais ao recarregar, os trabalhos não mudaram, as 52 obras do trabalho aberto ligadas, a edição de uma obra pela gaveta chegando à biblioteca (revisão 2) e o trabalho salvo na versão 29; **sem erros no console**. Roteiro em /home/claude/medir/5e/biblioteca.py (fora do repositório).
- O programa em Rust (src-tauri) não compila no ambiente do Claude (faltam as bibliotecas do Windows e do Linux); a verificação "windows" do PR compila. **Na 5e-1, ela pegou um erro de tipo** (um `match` com o resultado da pasta), corrigido; a linha nova foi conferida antes num programa pequeno com `rustc`.

## A conferir no Windows pelo Francisco (5e-1)
- Abrir o Apud: o arquivo `Biblioteca.apudbiblioteca` aparece em Documentos\Apud (e não aparece como trabalho no Painel).
- Abrir um trabalho seu de antes: a Prévia e o PDF iguais; depois de salvar (versão 29), abrir de novo.
- Editar uma obra na gaveta de um trabalho e fechar o Apud logo em seguida: ao abrir de novo, tudo no lugar.

## Deixado pela 5e-1 (para as telas da 5e, no Sonnet)
- **A faixa e a janela "as obras mudaram na biblioteca"**, no jeito de "o modelo mudou" (a faixa discreta no alto do editor e a janela com uma linha por obra: Atualizar | Manter a deste trabalho, com os campos que mudaram). As contas estão prontas: na TelaDoTrabalho, `oQueMudouNaBiblioteca(bibliotecaDaPessoa.atual(), referencias.current)` ao abrir, e `decidirAsMudancas` com a resposta (depois, `depoisDeMudarOsDados`). Os nomes dos campos (`ObraQueMudou.campos`: "titulo", "paginas", "publicacao"…) precisam virar os rótulos do formulário.
- **A gaveta e o "@" buscando também na biblioteca** (`buscarNaBiblioteca`), com as obras do trabalho primeiro e as da biblioteca depois, marcadas; a obra da biblioteca entra no trabalho quando é citada ou marcada (`trazerParaOTrabalho`, e depois `salvarReferencia` ou só acrescentar à lista). Também a lista das obras para escolher a original do apud (até 8) na janela de citar.
- **"Usada em"** na gaveta (`usadaEm`, com os trabalhos que o Painel já lê; dentro do trabalho, é preciso pedir a lista dos trabalhos ao `armazenamento`).
- **A biblioteca indisponível** (arquivo estragado ou de um Apud mais novo): hoje ela só não é usada. Falta dizer à pessoa, num lugar discreto (a gaveta), e oferecer "Refazer a biblioteca a partir dos trabalhos" (guardar o arquivo estragado com outro nome e chamar `trazerOsTrabalhos` de novo). E o `erroAoGravar` (o disco cheio).
- **Apagar uma obra da biblioteca** não tem tela nem conta: apagar no trabalho só tira do trabalho. Se fizer falta, os trabalhos continuam com as cópias.
- **Ficaram de fora** (escolhas da decisão 37): juntar obras repetidas (Z6) e completar enquanto digita (Z8). As obras parecidas dos trabalhos de antes ficam duas na biblioteca.
- **Para a 5f:** a importação entrega na biblioteca (`gravarNaBiblioteca` ou `trazerParaOTrabalho`); a chave legível (ideia 34) é um campo da obra, que a biblioteca guarda como os outros.
