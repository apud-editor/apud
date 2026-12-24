# As anotações: o formato, onde ficam e o que acontece quando o dono muda

Guia da etapa 15, feito na R15b e completado na R15c (a tela), na R15d (a coluna no editor de trabalhos), na R15e (o pop-up) e na R15f (entrar e sair). Este documento acompanha o código: quem mudar o comportamento muda aqui também. As versões dos dois arquivos estão em `VERSAO_DAS_ANOTACOES` e `VERSAO_DAS_ETIQUETAS`, em `src/anotacoes/arquivo.ts`, e a do que leva tudo a outro computador, em `VERSAO_DO_ARQUIVO_DE_TUDO`, em `arquivo-de-tudo.ts`.

**O cuidado que manda em tudo:** a Biblioteca estragada se refaz pelos trabalhos; as anotações não. Nada é apagado sem cópia, e um problema numa página nunca atinge as outras nem a Biblioteca.

## Onde ficam
| O quê | Onde |
| --- | --- |
| Uma página (da obra, do trabalho ou de ninguém ainda) | `Arquivos do Apud\Anotações\<código>.apudanotacoes`, um arquivo por página |
| As etiquetas de todas as obras | `Arquivos do Apud\Anotações\Etiquetas.apudetiquetas` |
| As cópias dos dois | `Arquivos do Apud\Cópias de segurança\Anotações\<nome> (AAAA-MM-DD)…` |

São textos em JSON, legíveis no Bloco de Notas. O nome da página é só o código dela, que não se repete: o nome da obra e o do trabalho mudam, e o arquivo não precisa mudar junto. A pasta só nasce na primeira gravação.

**As anotações e as etiquetas nunca saem com o trabalho:** nem no .apud, nem no PDF, no Word, no Markdown, na exportação de obras ou em "Salvar uma cópia em…". Um teste (`src/anotacoes/anotacoes.test.ts`) barra quem escreve esses arquivos de usar `src/anotacoes`.

## A página
As formas estão em `src/anotacoes/modelo.ts`.

- **`dono`:** `obra` (o código na Biblioteca e o nome: autores, ano e título), `trabalho` (o `criadoEm`, o arquivo e o nome) ou `ninguem` (só um título).
- **`criadaEm`, `mudadaEm`** e os **`blocos`**, na ordem.

A ligação com o dono **fica guardada mesmo quando ele some**. "Sem obra" e "sem trabalho" não se gravam: calculam-se na hora (`destinoDoCodigo` na Biblioteca; `trabalhoDaPagina` em `contas.ts`). Assim, se o dono volta, a página já está ligada.

### Os blocos
Cada um tem o seu `codigo`.

| Tipo | O que tem |
| --- | --- |
| `texto`, `titulo`, `subtitulo`, `item`, `item-numerado` | O texto |
| `tarefa` | O texto e se está feita |
| `divisoria` | Nada |
| `citacao` | O trecho; pode ter o `localizador` (o das citações), o `comentario`, a `obra` de onde veio (na página de um trabalho) e a obra original (`original` e `referenciaOriginal`, os dados da citação `apud`) |
| `aparece` | Só na página de um trabalho: o código da anotação que mora na página da obra, a obra e uma cópia do que ela diz |

O texto é uma lista de pedaços, cada um com `marcas` (negrito, itálico, sublinhado, riscado) e `marcaTexto` (mel, verde ou rosa).

### Uma anotação só, que aparece em dois lugares
A anotação de uma obra mora na página da obra. A página do trabalho guarda um bloco `aparece`. **A página da obra manda; a cópia serve para quando ela falta.** Tudo passa por `mudarBlocos(pagina, blocos)`: a tela entrega os blocos como ficaram, e a loja acerta as outras páginas na mesma gravação.

| O que a pessoa faz | O que acontece |
| --- | --- |
| Muda o trecho, a página ou o comentário em qualquer dos lugares | Muda em todos |
| Escreve, na página do trabalho, uma citação que diz de que obra é | Ela entra no fim da página da obra (criada, se não existir), e aqui passa a aparecer |
| Tira da página do trabalho | A da obra não muda |
| Apaga na página da obra | Nos trabalhos ela fica, e passa a ser só de cada um (`soltaDe` guarda de onde veio). Se o bloco voltar à obra dizendo o mesmo, liga-se de novo. Se um trabalho ainda ligado disser outra coisa, ele fica com o texto dele, só dele (`comAsQueVoltaram`): nenhum dos dois some |
| Muda no trabalho enquanto a página da obra falta | Passa a ser só daquele trabalho |

Para pôr uma anotação da obra num trabalho, a tela usa `blocoQueAparece` (`mudancas.ts`).

## O que uma tela entrega à loja
A coluna do editor de trabalhos (R15d) e o pop-up (R15e) escrevem nas mesmas páginas. A loja confia no **código** de cada bloco, e um engano só aparece depois, e noutra página. Quem escreve usa o editor de `src/anotacoes/editor/`, que já cumpre estas regras, ou as cumpre por conta própria:

| O caso | O que tem de acontecer | Quem faz |
| --- | --- | --- |
| Enter no meio, duplicar, colar | Todo bloco novo ganha um código novo, e nunca há dois iguais. Com dois iguais, a página para de ser gravada | `comandos.ts`; `codigos.ts` cobre o que escapar |
| Enter no começo de um bloco | O código fica com o texto, e a linha vazia ganha outro. Senão, a anotação se esvazia nos trabalhos | `partirALinha` |
| Uma citação nova de uma obra, na página de um trabalho | Quem entregou recebe de volta o que a loja fez (ela virou `aparece`), sem perder o cursor e fora do Ctrl+Z. Senão, a próxima tecla cria outra igual na obra | `ligarALoja` (`ligacao.ts`) |
| Escolher a obra e desistir | Só vai para a obra o que tem texto. Se o texto é apagado e o bloco sai, a vazia sai da obra também, e a página que nasceu só para ela | `comBlocos` (`mudancas.ts`) |
| Um bloco `aparece` posto na página de uma obra | Vira uma anotação própria daquela obra | `blocosParaColar`, e `comBlocos` se escapar |
| Um acento que chega em duas partes ("´" e depois "é") | Nada vai nem volta no meio dele: mexer no texto repetiria a letra | `ligarALoja` |

- **Entregar na hora,** a cada mudança. Se gravar pesar, quem espera é a loja: ela junta as teclas de 0,4 s (no máximo 2 s), e fechar o programa não espera por isso.
- **O que muda em mais de uma página é um `mudar` só,** e não duas chamadas.
- **O Ctrl+Z é de cada página** e começa vazio ao trocar de página. O que veio de fora não entra nele. É o `HistoricoDaPagina` (`historico.ts`), e não o do TipTap: um acerto que o editor faz logo depois de um Ctrl+Z (`appendTransaction`) tem de contar para os passos que faltam desfazer, e um passo que não dá mais para desfazer é pulado.
- **O editor nasce de `opcoesDoEditor` (`criar.ts`),** que desliga a limpeza automática do TipTap. Com ela, uma página só de linhas vazias, toda selecionada, congela o programa.
- **A página nasce com a primeira letra** (`criarPagina` com os blocos), e não quando se abre.
- **Copiar e recortar** levam os blocos com o código num atributo do HTML. Recortada, a anotação é a mesma ao colar; copiada, é outra. Fora daqui, sai texto comum.
- O teste `src/anotacoes/editor/ao-acaso.test.ts` digita, cola, move, apaga e desfaz ao acaso, com uma página aberta ou com duas ligadas (o sorteio é de `ao-acaso.ts`). Antes de um PR que mexa na ligação, vale rodar uma vez 500 sorteios em cada arranjo: os erros raros só apareceram assim. Uma tela nova que escreva entra nele.

## Uma anotação no trabalho aberto (R15d)
"Usar no texto" e o "@" **só leem** a anotação. O que entra no trabalho é uma cópia, com uma citação comum: mudar uma não muda a outra, e nada no .apud diz de onde o trecho veio.

- **As obras são as do trabalho na tela** (`TrabalhoAberto`), e não as do arquivo: a que acabou de ser citada ainda não foi gravada.
- **"No texto"** se descobre olhando o texto: a mesma obra e as mesmas palavras (`soAsPalavras`), sem gravar nada.
- **Um trecho de outra obra** leva a original em `original`, como se escreve na citação ("CNDH, 2019"), e `referenciaOriginal` se ela é da Biblioteca. No trabalho, a citação só se liga à original se ele já a tem.
- **As fichas são desenho:** juntar tarefas ou itens seguidos numa ficha é só do CSS.
- **O que se escreve no "+ Anotar"** ainda não é anotação: fica num rascunho da tela, e só entra na página com "Salvar", pelo editor (`porNoFim`), para o Ctrl+Z da página o alcançar.

## O pop-up "Anotar lendo" (R15e)
É outra janela, com a sua própria memória, e por isso **não tem as anotações nem grava nada**: pergunta à principal e espera a resposta (`src/anotacoes/lendo/conversa.ts`). A lista do que ela pode pedir ao programa é uma só, em `src-tauri/arquivos/src/janelas.rs`: um comando novo fica barrado para ela, até alguém o pôr na lista.

| O caso | O que tem de acontecer | Quem faz |
| --- | --- | --- |
| Salvar duas vezes, ou de novo depois de uma falha | O código da anotação nasce com o rascunho, no pop-up. Se ela já está nas páginas, a principal só confere e grava; se mudou, troca no lugar | `criarQuemAtende` (`quem-atende.ts`) |
| O clique em "Salvar" | O cartão recolhe na hora, sem esperar. "Salvo" só com a resposta; se ela não veio até a bolinha pousar, "Salvando…"; se falhou, ele reabre com o que estava escrito e o motivo. Se a pessoa já abriu outra anotação, a que falhou volta aos rascunhos, "não salva", e a nova não é trocada | `salvar`, `foiSalva` e `naoFoi` (`usar-o-pop-up.ts`) |
| "Salvo" | Só depois de `gravando()`, que manda gravar na hora, e de `erroAoGravar()`: a principal pode estar minimizada, e a pausa de 0,4 s da loja não se cumpre a tempo | O mesmo |
| "Desfazer" | Tira do trabalho e da obra num `mudar` só. Uma página que nasceu com ela, e ficou sem nada, sai também, e o pop-up volta a uma página nova. O texto fica nos rascunhos desde o clique, antes da resposta: nada se perde se ela demora, se o pop-up fecha ou se a pessoa já foi a outra | `semAAnotacao`; `desfazer`, `foiDesfeita` e `voltar` (`usar-o-pop-up.ts`) |
| A resposta não veio | O texto fica, com o motivo. Se ela chega depois, vale. Ao abrir de novo, a principal diz o que já tinha guardado | `usar-o-pop-up.ts` |
| A página está aberta na aba ou na coluna | Aparece pela loja, como qualquer mudança. O contorno vem de `ouvirAsQueChegam` | `EditorDeBlocos` |

- **O que não foi salvo** fica no computador (`rascunhos.ts`), a cada tecla, um por obra ou trabalho; mais de um só quando um deles não pôde ser gravado e a pessoa já escrevia o seguinte. Também ficam ali a escolha do "Também em" de cada obra e o lugar na tela.
- **A entrada dela é leve** (`src/anotar-lendo.tsx`): o teste `entrada.test.ts` barra o que abre a Biblioteca, grava, vigia o fechar, atualiza ou ouve o duplo clique.
- **Fecha com a principal, sempre** (`ao_acontecer`, em `src-tauri/src/anotar_lendo.rs`).

### O tamanho e o movimento (R15h e R15i)
**A janela nunca muda de tamanho.** Ela é transparente e tem o dobro do maior cartão (360 × 640) em cada direção: assim o cartão cresce para qualquer lado a partir do canto que fica parado, e trocar de canto não mexe na janela. Mudar a janela junto com o conteúdo não tem conserto: o Windows muda o tamanho, o lugar e o desenho cada um na sua hora.

- **O desenho parado é sempre o da folha de estilo.** O movimento só corre por cima dele: antes da troca olha-se onde tudo está (`olhar`), o React põe o desenho novo, e cada peça vem do lugar antigo até o novo (`mover`, em `movimentos.ts`). Uma mudança no meio de outra sai de onde as coisas estão. Peça nova no cartão entra no movimento por ali.
- **O cartão** (`Caixa.tsx`) leva largura, altura e canto juntos, a partir do canto parado, no tempo de cada mudança (`tempoDoCartao`), sempre com a curva `cubic-bezier(.2, .8, .2, 1)`:

| A mudança | Tempo |
| --- | --- |
| Abrir, desfazer, reabrir porque falhou | 0,28 s |
| Fechar | 0,23 s |
| Colar ou começar a escrever; abrir a lista de obras | 0,3 s |
| "Citação" e "Texto"; fechar a lista; descartar; um erro que aparece | 0,24 s |
| Escolher outra obra; salvar | 0,26 s |

- **O que é igual dos dois lados desliza,** e nunca se apaga: a colmeia, o nome da obra, o que se escreve. **O que sai** vira uma cópia sem vida e some em 0,08 s, no lugar em que estava. **O que entra** sobe 6 px em 0,2 s, um bloco 0,02 s depois do outro.
- **O que abre e fecha com a anotação no lugar** (a linha da página, o comentário, o erro) é uma dobra (`.al-dobra`). Com o canto parado embaixo, o conteúdo se prende embaixo enquanto dobra: o pé não sai do lugar.
- **A abelha** (`src/marca/MarcaDoPopUp.tsx`) é uma só, a mesma o tempo todo. Só sai de casa com o cartão aberto e vazio, por um caminho dado, e ao salvar. O nome da obra desliza no tempo dela, para os dois não se encostarem.
- **Ao salvar,** contando do clique: ela sai até 0,25 s, pousa em 1,2 s, o mel corre de 1,1 a 1,6 s e as palavras vêm em 1,25 s. O mel e as palavras só vêm com a anotação no disco.
- **O recorte** (`SetWindowRgn`, em `src-tauri/src/recorte.rs`) diz ao Windows que a janela só existe onde está o cartão: o resto não recebe clique nem o mouse. Com o mouse em cima do cartão, o recorte é a janela inteira, para que crescer num clique não espere o programa; ao sair, volta a ser só o cartão. Quem percebe a saída é um fio à parte, que só trabalha enquanto o mouse está em cima. No Linux não há recorte.
- **Mudar a janela de lugar e mudar o recorte são dois pedidos,** e o Windows demora um quadro ou mais para mostrar cada um. Quem faz os dois usa `Recorte::andar`, que espera a tela (`DwmFlush`) e os manda juntos; e quem depende de um recorte já estar valendo na tela chama `esperar_a_tela` antes.
- **O lugar** (`onde_fica`, em `src-tauri/arquivos/src/janelas.rs`): o programa diz onde a janela ficou e em que ponto dela está o canto parado, e a interface põe o cartão ali. O Windows toma a escala do monitor em que está a maior parte da janela: perto de um monitor de outra escala, ela entra inteira no do cartão.
- **Os pedidos têm número** (`vez`): a interface não espera a resposta de um para mandar o seguinte, e o programa ignora o que chega atrasado.
- **O cartão nunca passa de 640 px de altura:** o que é comprido rola por dentro, e um conteúdo novo do pop-up tem de caber nisso.
- **Para medir:** `node scripts/medir-o-pop-up.mjs` (com o `npm run dev` ligado) grava cada quadro no Chrome. No Windows, `scripts/prova-do-pop-up.mjs` roda em cada pull request, com o mouse e a tela de verdade. Quem mudar um nome de botão do pop-up muda também nas duas.

## Entrar e sair (R15f)
As anotações só saem do programa quando a pessoa manda, pela aba. O caminho é daqui para fora: `src/anotacoes/` usa as peças de `src/word/`, `src/markdown/` e `src/trazer/`, e nunca o contrário.

### "Exportar tudo…" e somar
O arquivo `.apudnotas` (`arquivo-de-tudo.ts`) leva as páginas, as etiquetas e as obras que elas usam, cada uma na forma do seu arquivo de sempre e com a versão dela. Quem lê usa os leitores de sempre, com as conversões deles; o que não abre inteiro não é aceito.

As contas estão em `somar.ts`, sem disco; `importar.ts` as aplica, tudo ou nada.

No Windows, `scripts/prova-das-anotacoes.mjs` roda em cada pull request: importa e exporta pelas janelas do Windows e lê o disco. Quem mudar um nome de botão ou de aviso daqui muda também nela.

| O caso | O que tem de acontecer |
| --- | --- |
| A página não existe aqui | Entra como era |
| A página existe | Entram no fim, depois de uma divisória, os blocos que ela não tem e os que lá dizem outra coisa. Nada daqui muda |
| O mesmo arquivo de novo | Nada entra, nem a divisória. O bloco se reconhece pelo código **ou pelo que diz** (`chaveDoBloco`): o que lá era diferente entrou com um código novo |
| A obra tem outro código aqui | Acha-se pelo código e, senão, por `mesma-obra.ts`; o código daqui vai para o dono, as citações, os `aparece`, a obra original e as etiquetas. A que falta entra na Biblioteca |
| A pasta foi copiada de um computador para o outro | O mesmo código não quer dizer o mesmo conteúdo: os blocos se comparam um a um |
| Um `aparece` | Continua apontando para a anotação da obra, no código daqui |
| A página ou a obra daqui não abriu | A página fica de fora, e o aviso diz. Se a Biblioteca ou as etiquetas não abriram, nada entra |
| "Desfazer" | Compara o antes e o depois com o que há **na hora**: sai o que entrou e continua igual, e volta o que mudou. O que se escreveu depois, até em cima do que chegou, fica |

- **A cópia:** `somar(f, { comCopia: true })` faz a loja guardar cada arquivo como está antes de mudar, mesmo que hoje já haja uma cópia; a Biblioteca tem `guardarCopia`.
- **O teste ao acaso** é de `dois-computadores.ts`. Quem mexer em `somar.ts` roda 500 sorteios antes do PR.

### Markdown
O leitor é o do programa (`src/trazer/texto/`), no modo `anotacoes`: só nele valem as tarefas, o riscado, o marca-texto e o `.zip` dentro de outro. Um trabalho importado não muda. `markdown/ler.ts` faz os blocos, e `markdown/escrever.ts` os escreve de um jeito que volta igual.

| O quê | Como sai |
| --- | --- |
| O trecho e a página | Bloco com `>`, terminado em `(p. 31)` ou `(em: art. 5º)` |
| De outra obra; a original | `(Silva, 2019, *Ética*, p. 31)`; `(Conama, 2005 *apud* Silva, 2019, p. 31)`. É o título em itálico que liga à obra na volta |
| O comentário e a referência da obra | Um parágrafo que começa por "Comentário:" ou "Referência:". Se foi a pessoa que escreveu isso, os dois-pontos levam uma barra |
| Marca-texto de mel, riscado | `==assim==`, `~~assim~~` |
| Sublinhado, verde e rosa | `<u>` e `<mark style="…">`. Também o que os sinais não conseguem marcar: cada texto escrito é lido de volta na hora |

**Só se liga ao que é certo:** a obra sugerida (`obraSugerida`, em `trazer.ts`) e a obra de um trecho precisam ser uma só e bater mesmo. Na dúvida, "Sem obra", e o que estava escrito fica no trecho.

### Criar fichamento
`comAsAnotacoes` (`fichamento.ts`) recebe o trabalho novo e põe as anotações nas seções, pelo mesmo caminho do "Usar no texto". É uma cópia: o trabalho não fica ligado a elas.

## As etiquetas
São da obra, e não da página. O arquivo guarda a lista (código e nome) e os códigos das de cada obra. "Método" e "método" são a mesma; "Metodo", sem acento, é outra. Um nome tem até 40 letras. Renomear para o nome de outra junta as duas. As contas estão em `etiquetas.ts`.

## A gravação
- **A loja** (`guardada.ts`, `anotacoesDaPessoa`) tem tudo na memória: a mudança vale na hora e é gravada em seguida, uma gravação por vez. O que se escreve espera 0,4 s sem teclas (no máximo 2 s); trocar de página e fechar não esperam. As telas ouvem com `ouvir`.
- **O que muda junto é gravado junto,** num lote que muda inteiro ou não muda (`src-tauri/arquivos/src/anotacoes.rs`). Antes de tocar no primeiro arquivo, o lote inteiro vai para um diário, um arquivo escondido na mesma pasta. Se o computador desligar no meio, a abertura seguinte termina o que o diário diz. Se um arquivo não aceitar a gravação, os outros do lote voltam a ser como eram.
- **Páginas que não têm a ver uma com a outra** vão em lotes separados: um arquivo preso segura só o dele, e é tentado de novo na mudança seguinte e ao fechar.
- **Só a janela principal grava.** O programa recusa o pedido de qualquer outra. O pop-up manda as dele para ela (ver "O pop-up").
- **Fechar e atualizar** esperam as anotações, como esperam a Biblioteca.

### As cópias de segurança
- Na primeira mudança de cada dia, o arquivo como estava vai para as cópias. Ficam as dez últimas de cada um.
- Ganham sempre uma cópia, a qualquer hora: a página que sai da pasta (foi para o fim de outra ou para a Lixeira) e o arquivo que mudou por fora do programa desde a última leitura.
- Antes de converter um formato antigo, uma cópia com a versão no nome, que não conta entre as dez e não é tirada.
- Se a cópia não der certo, a gravação não acontece.

### O arquivo com problema
O estragado, o de um programa mais novo e o que não deu para ler ficam fora da memória, e por isso nunca são gravados por cima. A tela sabe quais são e por quê: `problemas()`, para as páginas, e `etiquetas()`, para as etiquetas. Um arquivo cujo nome não é o código de dentro (uma cópia feita à mão, um conflito do OneDrive) também conta como estragado.

## Quando o dono muda
| O que acontece | A página |
| --- | --- |
| Duas obras são juntadas | As anotações da que sai vão para o fim da página da que fica, depois de uma divisória, com os mesmos códigos, e as etiquetas se somam. A página de antes fica nas cópias. Se a Biblioteca voltar atrás enquanto o programa está aberto, as duas coisas voltam |
| A obra é apagada da Biblioteca | Continua, com o nome guardado. As etiquetas dela saem, e voltam se a obra voltar enquanto o programa está aberto |
| A página da obra é apagada | Vai para a Lixeira do Windows quando o aviso sai. As anotações dela que apareciam em trabalhos continuam lá, com a cópia. "Desfazer" liga de novo |
| A Biblioteca é refeita | Página e etiquetas continuam ligadas pelo código. Se ele não existir mais, ficam guardadas, à espera |
| O trabalho é renomeado ou movido no programa, ou a pasta dele muda de nome | Acompanha, também no "Desfazer" |
| O trabalho toma o nome de outro ("Substituir", R14d) | Cada página segue o seu trabalho, também no "Desfazer" e quando um passo falha |
| O trabalho é renomeado ou movido no Windows | Acha pelo `criadoEm`. Com mais de um da mesma data, vale o arquivo. Na dúvida, fica sem trabalho |
| O trabalho é duplicado | Fica só com o original |
| O trabalho vai para a Lixeira | Continua. Se ele volta, liga de novo |
| A pasta dos trabalhos é trocada nas Preferências | Vai junto, com as cópias |

**O arquivo sozinho nunca liga uma página:** numa troca de nomes, o arquivo antigo de um trabalho passa a ser o de outro. O `criadoEm` confere sempre.

### Nas telas (R15g)
- O menu é um só, `tela/MenuDeEtiquetas.tsx` (Biblioteca, página e "Selecionar"); a linha com as fichas e o "+ Etiqueta", `tela/EtiquetasDaObra.tsx`.
- O "Desfazer" volta só o que a ação mudou (`restaurarEtiqueta`, `desfazerEtiquetar`), e não o arquivo como estava.
- Se o arquivo não abriu, o menu diz o motivo e nada é gravado por cima.
- A Biblioteca lê as anotações só para contar, mostrar as duas últimas e abrir a página. Etiquetar não cria a página da obra.

## Para as próximas partes
| Precisa de | Usa |
| --- | --- |
| Abrir, criar e mudar uma página | `anotacoesDaPessoa`: `carregar`, `criarPagina`, `mudarBlocos`, `apagarPagina` |
| Pôr um texto na tela que se escreve | `opcoesDoEditor` (`editor/criar.ts`) com `ligarALoja` (`editor/ligacao.ts`); com a margem e as listas, `EditorDeBlocos` (`tela/`) |
| Pôr uma anotação num trabalho ou tirá-la dele | `comAnotacaoNoTrabalho`, `semAnotacaoNoTrabalho`, dentro de um `mudar` |
| Ligar a uma obra uma página que não tem | `ligarAUmaObra` |
| As anotações que o "@" oferece, na ordem | `anotacoesParaTrazer` (`tela/lista.ts`) |
| O nome curto de uma obra ("CNDH, 2024") | `nomesDasObras` (`tela/lista.ts`) |
| A página de uma obra ou de um trabalho | `paginaDaObra` (`mudancas.ts`), `paginaDoTrabalho` (`contas.ts`) |
| Em que trabalhos uma anotação aparece | `trabalhosEmQueAparece` |
| As obras de um trabalho que têm página; os trabalhos de uma obra | `paginasDasObrasDoTrabalho`, `trabalhosDaObra` |
| Anotar uma obra que está "só neste trabalho" | `porNaBibliotecaComPagina` (`por-na-biblioteca.ts`), que devolve como voltar atrás |
| Os trechos de uma obra, prontos para o trabalho aberto | `trechosDaObra`, `obrasAoAlcance` e `trechoParaUsar` (`usar.ts`) |
| Pôr um trecho no texto do trabalho | `usarTrecho`, nos comandos do editor (`src/editor/comandos.ts`); como ele se escreve, em `src/citacoes/trecho.ts` |
| Dizer de quem é um trecho | `DeQuemEOTrecho` (`tela/`) |
| As etiquetas | `mudarEtiquetas` com as contas de `etiquetas.ts` |
| Abrir o pop-up numa obra, num trabalho ou sem obra | `abrirAnotarLendo` (`lendo/principal.ts`) |
| Pôr nas anotações algo que vem de fora | `importarPaginas` ou `importarTudo` (`importar.ts`), que devolvem o "Desfazer" |
| Uma página num arquivo | `bytesDaPagina` e `nomesParaExportar` (`exportar.ts`) |
| Um trabalho novo com as anotações de uma obra | `comAsAnotacoes` (`fichamento.ts`) |
