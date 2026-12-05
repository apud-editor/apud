# Estado da V2: etapa 4, parte 2 (a 4b: as telas dos modelos)

Registro da 4b, começada em 01/12/2026 (Sonnet; as perguntas iniciais foram feitas no Opus). O prompt é claude/prompt-v2-etapa-4b.md; onde ele for mais velho, vale este documento. A 4a (os modelos por dentro) está em claude/estado-v2-etapa-4-parte-1.md; a 0d (a marca nova), em claude/estado-v2-etapa-0d.md.

## Conferido no começo (main, commit 9ec217d)
- .apud na versão 24; `.apudmodelo` na versão 3; 1841 testes (112 arquivos), todos passando.
- **Não há seletor "ABNT | APA" no cabeçalho:** só a etiqueta `cab-norma` com o nome do modelo. A troca fica no menu Modelo (`montarMenus`, src/telas/menus.ts) e em Configurações › Trabalho (`seletor-norma`). O seletor de modelo da 4b é a etiqueta virando um botão com a lista.
- **O Painel só tem "Seus trabalhos"** (src/telas/Painel.tsx): a galeria e as pastas são telas novas.
- **O protótipo virou um artefato do tipo Design:** o desenho está em `project/Main.dc.html` (slug cc216662-fa12-427f-bb8d-1817508f93cb; ler com `list_files` e `read_file`). As telas que importam à 4b: "GALERIA DE MODELOS", "EDITOR DE MODELO" e o diálogo "O modelo mudou".

## O catálogo de estilos do Zotero (medido em 01/12/2026, repositório citation-style-language/styles)
- **10.870 estilos:** 2.866 independentes e 8.004 dependentes (só a ficha e o "use o estilo X"), que apontam para **301 estilos diferentes** (a APA é a base de 785).
- **Pelo tipo:** autor e data 4.583, numérico 5.549, notas 720 (aparecem com o aviso de que chegam na parte Sistemas), autor 15, rótulo 3. **41 em pt-BR.**
- **Tamanho:** 70 MB de texto; num pacote só compactado, **1,9 MB** (brotli; 1,4 MB os independentes, 0,46 MB os dependentes); cada arquivo compactado sozinho somaria 12,9 MB. O índice para a busca (código, nome, nome curto, base, tipo, ISSN, idioma): 1,7 MB, 345 KB compactado.
- **Licença:** CC BY-SA 3.0, a mesma dos estilos do Apud; o crédito entra em "Sobre o Apud".
- O roteiro do índice ficou em /home/claude/medir-catalogo/indice.py (fora do repositório).

## Escolhas do Francisco (01/12/2026, antes de começar)
Todas as recomendadas.
- **A 4b em 6 partes, cada uma com um PR:**
  - **4b-1:** a galeria (Do Apud + Seus modelos), "Salvar como modelo", duplicar, renomear e apagar; o seletor de modelo no cabeçalho; o assistente aceita um modelo da pessoa, com os dados da instituição já preenchidos;
  - **4b-2:** as pastas para os trabalhos (o mesmo Painel);
  - **4b-3:** mandar e importar o `.apudmodelo` e o aviso "o modelo mudou";
  - **4b-4:** o estilo de uma revista: importar um .csl e o catálogo do Zotero;
  - **4b-5:** "Personalizar…" em toda opção (os seis campos primeiro) e o Espaço com meia linha e pontos;
  - **4b-6:** o Editor de modelo (pode virar 6a e 6b), com os dados da instituição e a logo; no fim, o prompt da 5c.
- **A galeria:** as abas "Trabalhos | Modelos" no alto do Painel e os cartões, do protótipo; as subabas do protótipo viram duas seções numa página ("Do Apud" e "Seus modelos"), com "Importar…" e "Novo modelo…" no alto e o arrastar do arquivo para a página (como no Zotero); o menu ⋯ de cada cartão (Usar, Editar, Duplicar, Renomear, Mandar…, Apagar). Sem nenhum modelo da pessoa: o favo apagado (`FavoApagado`).
- **O aviso "o modelo mudou":** uma faixa discreta no alto do editor, e a janela abre ao clicar; no Painel, o selo "Modelo novo" (do protótipo). A janela traz a nota da revisão no topo e uma linha por mudança, com a caixa de marcar (marcada = aceitar), o antes → o depois, de qual modelo, e a escolha do trabalho quando houver; os botões "Agora não", "Recusar todas" e "Aplicar as marcadas".
- **O catálogo vai inteiro dentro do Apud** (cerca de 1,9 MB a mais no instalador, a conferir no PR): a busca carrega só o índice; o estilo escolhido sai do pacote na hora de importar; atualizado a cada versão do Apud. Continua o "Importar um arquivo .csl…".
- **A logo numa capa arrumada à mão vira do trabalho:** ao arrumar a folha, a imagem da logo do modelo é copiada para as imagens do trabalho, e a peça passa a apontar para a cópia (decisão 7: o que é arrumado à mão fica como a pessoa deixou). Uma capa não arrumada continua seguindo a logo do modelo. O .apud não muda.
- **As pastas são pastas de verdade** (como no Obsidian): subpastas de Documentos\\Apud, um nível só, em cartões acima da lista (do protótipo); mover arrastando ou pelo ⋯ da linha ("Mover para…"); pasta vazia com o favo apagado. O .apud não muda.
- **O modelo de uma revista:** "Novo modelo…" abre uma janela curta com o nome, a base (Em branco, ABNT, APA ou um modelo da pessoa) e "Estilo das referências: o da base | o da revista", com a busca no catálogo ali; o aviso "este estilo vem da revista; confira o resultado". No Editor de modelo, a mesma busca troca o estilo depois.
- **O Editor de modelo, a direção:** o índice à esquerda (os 7 módulos, a busca e "só o que mudou"), o painel das regras à direita (com os selos "Alterado") e, no meio, o documento de exemplo no próprio editor do Apud (cada bloco já é um elemento e se clica), com a Prévia ao lado. Não mexe no conversor. O desenho fino vem com imagens na 4b-6.

## Decisões do Claude contadas ao Francisco (01/12/2026)
- **Apagar um modelo:** os trabalhos feitos com ele continuam abrindo iguais (cada um leva a cópia). Se outro modelo da pessoa vem dele (herda ou tira as citações dele), o Apud recusa e explica.
- **Mandar e importar** usam a janela "Salvar como" e a janela "Abrir" do Windows, como o "Exportar PDF" (o plugin de diálogos do Tauri, já no programa).

## 4b-1: a galeria, "Salvar como modelo" e o seletor de modelo: feita (PR #82, merge em 01/12/2026, commit d27a2cd)
Feita no Opus (a conversa estava nele). As três verificações ("testes" duas vezes e "windows") passaram, também depois da correção, e o merge veio depois do "sim" do Francisco.

**O que entrou:**
- **O Painel com as abas "Trabalhos | Modelos"** (`.topo-abas`, Painel.tsx) e **a galeria** (src/telas/Galeria.tsx):
  - as seções "Do Apud" e "Seus modelos", em cartões, com a página pequena (`.gl-miniatura`, com a logo do modelo quando ele tem), as linhas de cada cartão (`linhasDoCartao`) e o problema de um arquivo estragado;
  - "Usar este modelo" e o menu ⋯ (Usar, Novo modelo a partir deste…, Duplicar…, Renomear…, Apagar…; os do Apud só as duas primeiras);
  - "Novo modelo…", com o nome e a base;
  - o estado vazio com o `FavoApagado`.
- **Apagar:** `Pasta::apagar` (src-tauri/arquivos, com teste; `cargo test` com 10) e o comando `apagar_modelo` (src-tauri/src/lib.rs); `PastaDeModelos.apagar` no programa e na prévia. Recusado quando outro modelo da pessoa herda dele ou tira dele as citações (`quemDependeDe`, `mensagemDeQuemDepende`).
- **Os nomes** (`problemaDoNome`): o vazio, o de um modelo do Apud e o de outro modelo da pessoa são recusados, sem ligar para maiúsculas, porque as escolhas dos trabalhos são guardadas pelo nome. A cópia ganha "(cópia)" (`nomeDaCopia`), com outro código e a revisão 1 (`duplicarModelo`).
- **O seletor de modelo:** a etiqueta `cab-norma` do cabeçalho virou um botão (`MenuSuspenso`, classe `cab-seletor`) com os modelos do Apud, "Seus modelos" e "Salvar como modelo…" (`itensDosModelos`, menus.ts, que o menu Modelo também usa). Configurações › Trabalho mostra os modelos da pessoa embaixo dos do Apud. O modelo do trabalho que não está mais na pasta aparece como "(só neste trabalho)". Antes de trocar, a tela confere se o modelo monta (`normaDoTrabalho`).
- **"Salvar como modelo…"** (src/telas/salvar-como-modelo.ts: `modeloParaSalvar`, `oQueOsDadosLevam`, `trabalhoNoModeloNovo`): o nome, "Levar os dados da instituição" e "Usar o modelo novo neste trabalho" (os dois marcados de início). Usar o modelo novo tira as escolhas do modelo de antes (estão no modelo novo); **o código Typst sai igual** (teste em src/telas/modelos-do-trabalho.test.ts). Não abre a pergunta da troca de norma.
- **O assistente:** "Tipo e modelo", com os do Apud e os da pessoa (`modeloInicial`, vindo do "Usar este modelo"); ao seguir, preenche a instituição, o curso e a cidade do modelo e troca o que outro modelo tinha preenchido; o passo Dados diz "Veio do modelo X: …".
- **Ao abrir um trabalho** (src/telas/modelo-ao-abrir.ts, `modeloAoAbrir`, chamado no Painel): com `perguntar` vazio, `trabalhoComModeloNovo(t, atual, [])` entra sozinho e o trabalho é salvo (`atualizadoAoAbrir`, TelaDoTrabalho). Com perguntas, o trabalho abre como está e o resultado (`aPerguntar`) fica para a 4b-3.
- **A loja dos modelos** (src/telas/modelos-disponiveis.ts: `LojaDeModelos`, `lojaDeModelos()`, `useModelos()`): os do Apud (`modelosDoApud`, embutidos.ts) e os da pasta, conferidos juntos; criar, duplicar, renomear e apagar passam por ela, e todos os que ouvem recebem a lista nova. `ModelosDisponiveis.arquivos` guarda os textos da pasta para a importação da 4b-3.
- **Peças de tela reutilizáveis:** `MenuSuspenso` (um menu que abre de um botão, com o desenho e o teclado dos menus do cabeçalho), `Janela` (foco dentro, Tab preso, Esc e clicar fora fecham) e `JanelaDoNome` e `JanelaDeApagar` (JanelasDosModelos.tsx).
- **Tema:** `--papel-linha` e `--papel-titulo` (as linhas da página pequena dos cartões, iguais nos dois temas, como o papel).

**Decisões pequenas do Claude (contadas no PR):**
- **O Em branco não aparece para usar:** ele não escolhe o estilo das referências ("o modelo Em branco não escolhe o estilo de citação"), e um trabalho não monta sem um; no Chrome, a tela ficava em branco. **Para a 4b-4:** ele volta como base de um modelo novo, junto com a escolha do estilo.
- A coluna "Norma" do Painel virou "Modelo"; os títulos dos cartões usam o nome do modelo ("ABNT", "APA"), e a edição fica na linha de baixo.
- Renomear não sobe a revisão: o "o modelo mudou" percebe o nome novo e leva as escolhas.

**Conferido:** npm test (1865, 116 arquivos), tsc, vite build, `npm run codigo` (47 iguais), conferir-modelos e `cargo test` (10). Nenhum arquivo do conversor, dos motores, da herança nem do documento mudou: o PDF é o mesmo. Chrome de verdade (claro a 1400 px com movimento, escuro a 1000 px com "reduzir movimento"), sem erros nem avisos no console: o roteiro está em /home/claude/medir/4b1 (roteiro.py e roteiro2.py, fora do repositório).

**Correção no mesmo PR (commit 67fbded), achada pelo Francisco no Windows:** num trabalho em APA com o título curto do cabeçalho em "não" (fora das opções da APA, aceito com aviso), o "Salvar como modelo" gravava um modelo que a leitura recusava ("o valor “não” de “título curto” em “Página › Cabeçalho” não está entre as opções da escolha"). Agora `modeloDoTrabalho` põe o valor escolhido como mais uma opção da escolha (`comAEscolhaNasOpcoes`, da-pessoa.ts), com o mesmo PDF; a loja confere o texto antes de gravar (`conferirAntes`: nada é gravado se a leitura o recusaria) e, se um modelo gravado não puder ser usado, diz o motivo. Teste em todos os valores de escolha da ABNT e da APA, com cada opção que não é da norma. 1868 testes. **Lição:** no "Salvar como modelo", testar com escolhas do trabalho fora das opções da norma (o que o trabalho aceita com aviso, o arquivo do modelo pode recusar).

**A conferir no Windows pelo Francisco:** fazer, duplicar, renomear e apagar um modelo, conferindo os arquivos em Documentos\\Apud\\Modelos; "Salvar como modelo…" num trabalho seu, com a Prévia e o PDF iguais; renomear o modelo e reabrir o trabalho.

## 4b-2: as pastas para os trabalhos: feita (PR #83, merge em 01/12/2026, commit 8abe7e0)
Feita no Sonnet. As três verificações passaram, e o merge veio depois do "sim" do Francisco.

**O que entrou:**
- **Pastas de verdade em Documentos\\Apud, de um nível só** (src-tauri/arquivos, `Pasta`):
  - o arquivo de um trabalho dentro de uma pasta se chama **"Pasta/Trabalho.apud"** (é esse nome que a tela e o salvamento usam; `partesDoArquivo` e `arquivoNaPasta`, em src/arquivos/armazenamento.ts, separam e juntam);
  - `listar` traz também os trabalhos das pastas; `pastas()` lista as pastas (as vazias também; as escondidas e a `Modelos` ficam de fora); `criar_em`, `mover`, `criar_pasta`, `renomear_pasta`, `apagar_pasta`;
  - **a pasta `Modelos` é dos modelos:** não dá para criar nem renomear uma pasta de trabalhos para esse nome;
  - `apagar_pasta` só apaga pasta **vazia** (a tela tira os trabalhos de lá antes: "Desfazer a pasta"); nada passa por cima de outro arquivo (nome repetido ganha "(2)", na pasta de destino também);
  - só a pasta dos trabalhos tem pastas: a dos modelos recusa (`com_pastas`);
  - `cargo test`: 15 testes (eram 10). O `cargo check` do `src-tauri` não roda aqui (falta a biblioteca gráfica do Linux); o `lib.rs` dele foi conferido só pela sintaxe (`rustfmt`), e o Windows compila no PR.
- **Comandos Tauri:** `listar_pastas`, `criar_pasta`, `renomear_pasta`, `apagar_pasta`, `mover_trabalho`; `criar_trabalho` aceita a pasta.
- **`"dragDropEnabled": false`** na janela (tauri.conf.json): no Windows, o Tauri segura o arrastar de dentro da página (existe para arquivos de fora, que o Apud não usa). **Não deu para testar no Windows daqui:** o menu ⋯ › "Mover para…" funciona de qualquer jeito.
- **Armazenamento** (programa e prévia do navegador) com `pastas`, `criarPasta`, `renomearPasta`, `apagarPasta`, `mover` e `criar(nome, conteudo, pasta?)`.
- **O Painel** (src/telas/Painel.tsx; a conta em src/telas/pastas.ts):
  - os cartões das pastas acima da lista (`.pa-pastas`), com o número de trabalhos, e o cartão tracejado "Nova pasta"; na lista geral ficam só os trabalhos que não estão em pasta;
  - entrar na pasta (o título vira o nome da pasta, com o ⋯ dela, e "← Todos os trabalhos"); "Novo trabalho" dentro da pasta cria nela; **a pasta aberta é lembrada** enquanto o Apud está aberto (`lembrarPasta`, `pastaLembrada`), para quem abre um trabalho e volta;
  - o ⋯ de cada trabalho: "Mover para…" (`JanelaDeMover`: a lista geral, as outras pastas e "Nova pasta…", que cria e já move); o ⋯ da pasta: "Renomear" e "Desfazer a pasta…" (`JanelaDeDesfazerPasta`: os trabalhos voltam para a lista geral, nenhum é apagado);
  - **arrastar** a linha do trabalho até o cartão da pasta, ou até "Todos os trabalhos" para tirar de dentro;
  - os textos de pasta vazia e de "todos os trabalhos estão nas pastas" (o favo apagado, `FavoApagado`);
  - o nome da pasta usa a `JanelaDoNome` dos modelos (ganhou `rotuloDoCampo`); `problemaDoNomeDaPasta` explica o que impede (vazio, caracteres do Windows, ponto no começo ou no fim, "Modelos", nome repetido, sem ligar para maiúsculas).
- **Ícones novos** no traço do conjunto (Tabler): `pasta`, `pastaMais`, `chevronEsquerda` (src/editor/icones.tsx).
- **O .apud continua na versão 24** e o PDF é o mesmo. Nada do conversor, dos motores, da herança nem do documento mudou. **Para o Word (decisão 33): nada muda.**

**Referências de UX (decisão de tela):** do **Obsidian**, as pastas de verdade, de um nível, e o arquivo no lugar certo no disco; do **Zotero**, o arrastar da linha até a coleção; do **Notion**, os cartões acima da lista e a lista geral que só mostra o que está solto; do protótipo, os cartões "Faculdade, Revistas, Rascunhos" e o cartão tracejado "Nova pasta".

**Decisões pequenas do Claude (contadas no PR):**
- **A lista geral mostra só o que não está em pasta** (como no Finder): o botão diz "Todos os trabalhos", como no protótipo, e os cartões com o número de trabalhos mostram onde está o resto.
- **Apagar pasta virou "Desfazer a pasta"**: os trabalhos voltam para a lista geral, e só a pasta sai. Não dá para perder trabalho apagando uma pasta.
- **A pasta aberta é lembrada** ao abrir um trabalho e voltar.

**Conferido:** npm test (1879, 118 arquivos), tsc, `npm run codigo` (47 iguais), conferir-modelos e `cargo test` (15). Chrome de verdade (claro a 1400 px com movimento; escuro a 1000 px com "reduzir movimento"), sem erros nem avisos no console: criar, nome repetido e "Modelos" recusados, mover pelo menu e arrastando, entrar e sair, novo trabalho dentro da pasta, voltar à mesma pasta, renomear, desfazer, pasta vazia, teclado no ⋯. O roteiro está em /home/claude/medir/4b2 (roteiro.py e vazia.py, fora do repositório).

**A conferir no Windows pelo Francisco (instalador do PR):** criar uma pasta e ver se ela aparece em Documentos\\Apud; mover um trabalho pelo ⋯ e conferir o arquivo na pasta; **arrastar um trabalho até a pasta** (depende do `dragDropEnabled`); abrir um trabalho de dentro de uma pasta, escrever e voltar (salva no lugar certo e o Painel volta à pasta); desfazer uma pasta com trabalhos (os arquivos voltam para Documentos\\Apud).

## 4b-3: mandar e importar modelos e "o modelo mudou": feita (PR #84, 01/12/2026)
Feita no Sonnet. **Merge feito** (PR #84, no main). **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3; o PDF é o mesmo.

**O que entrou:**
- **Mandar** (menu ⋯ de um modelo seu, "Mandar…"): a janela "Salvar como" do Windows (comando `mandar_modelo`, src-tauri/src/lib.rs, como o `exportar_pdf`: o texto chega em bytes, o nome sugerido no cabeçalho `nome`, `gravar_atomico`, a extensão `.apudmodelo` é posta se faltar). O arquivo é o de `arquivoParaMandar` (4a-4): o modelo, os modelos da pessoa de onde ele vem, a logo e o estilo. O aviso diz onde o arquivo ficou e o que foi junto (src/telas/mandar-e-importar.ts, `mandarModelo`, `avisoDeMandado`). Na prévia do navegador, o arquivo vai para os downloads.
- **Importar** ("Importar…" no alto da galeria, ou **arrastar o arquivo para a página**): a janela "Abrir" do Windows (comando `escolher_modelo`; `ler_modelo_de_fora` em src-tauri/arquivos confere a extensão sem ligar para maiúsculas, o tamanho (40 MB) e se é texto, com teste; `cargo test`: 16). `PastaDeModelos` ganhou `mandar` e `escolherArquivo` (armazenamento.ts). A conferência é a de `planejarImportacao` (4a-4); nada é gravado antes de a pessoa decidir.
- **A janela de importar** (`JanelaDeImportar`): o que vai entrar, os avisos da conferência e, quando a pessoa já tem o modelo numa revisão mais velha, "Atualizar o meu" ou "Guardar o recebido como cópia" (a pergunta sai do plano "se atualizar", para não sumir ao escolher a cópia). Quando ela já tem tudo igual, só "Fechar". `LojaDeModelos.importar` grava e recarrega a lista. Arquivo que não termina em .apudmodelo ou está estragado volta numa faixa vermelha, com o motivo.
- **Arrastar:** a galeria é uma caixa só (`.galeria`) que acende "Solte o arquivo do modelo aqui". **Como o arrastar de arquivos do sistema está desligado na janela (4b-2), `main.tsx` ganhou dois ouvintes globais:** um arquivo solto fora da galeria não é aberto pelo programa (sem eles a janela navegaria para o arquivo e o Apud sumiria).
- **"O modelo mudou":** `trabalhosComModeloNovo` (modelo-ao-abrir.ts) dá o selo **"Modelo novo"** na linha do Painel; ao abrir, o `aPerguntar` de `modeloAoAbrir` vai por App.tsx até a `TelaDoTrabalho`, que mostra a **faixa** (`.faixa-do-modelo`, "N mudanças para você decidir", com "Ver o que mudou") e a **janela** (`JanelaOModeloMudou`: a nota da revisão, uma linha por mudança com a caixa marcada de início; as de um mesmo atalho viram uma linha, `linhasDoModeloMudou`, src/telas/o-modelo-mudou.ts). Botões: **Agora não** (a faixa continua e nada é gravado), **Recusar todas** e **Aplicar as marcadas** (`aplicarModeloMudou`: `trabalhoComModeloNovo`, confere se a norma monta, grava; o que ficou sem marca é lembrado no arquivo e não é perguntado de novo). O aviso depois conta quantas foram aplicadas e se alguma escolha do trabalho saiu.

**Referências de UX (decisão de tela):** do **Zotero**, arrastar o arquivo para importar; do **Notion** e do **Obsidian**, o aviso em faixa que não trava o trabalho (a janela só abre ao clicar); cores, tipografia e janelas são as que já existem.

**Decisões pequenas do Claude (contadas no PR):** a faixa fica até a pessoa decidir ("Agora não" não registra recusa); um arquivo solto fora da página Modelos é ignorado; a pergunta "atualizar ou copiar" continua na janela depois de escolher "cópia" (defeito achado no Chrome e corrigido).

**Conferido:** npm test (1898, 120 arquivos), tsc, vite build, `npm run codigo` (47 iguais), conferir-modelos e `cargo test` (16); o `cargo check` do `src-tauri` não roda aqui. Chrome de verdade (claro a 1400 px; escuro a 1000 px com "reduzir movimento"), sem erros nem avisos no console: Mandar (download), Importar (já tem, mais novo com atualizar/cópia, errado, estragado), arrastar, a faixa, a janela, "Agora não", aplicar e recusar, o selo; os roteiros estão em /home/claude/medir/4b3 (galeria.py e mudou.py, fora do repositório).

**Um tropeço do Claude, contado:** ao limpar depois dos testes, um comando do git desfez as alterações ainda não gravadas dos arquivos que já existiam; foram refeitas e conferidas de novo (testes, build, Chrome) antes do commit. **Lição:** gravar o commit antes de mexer no git para "limpar".

**A conferir no Windows pelo Francisco (instalador do PR):** "Mandar…" (a janela "Salvar como" abre e o arquivo é criado onde ele escolher); "Importar…" (a janela "Abrir"); arrastar um `.apudmodelo` do Explorador para a página Modelos; num trabalho real, o selo "Modelo novo", a faixa e a janela, aplicando e recusando.

## 4b-4: o estilo de uma revista no "Novo modelo…": feita (PR #85, 01/12/2026)
Feita no Sonnet. **Merge feito em 01/12/2026** (PR #85, commit 59e3ed0; antes do merge, o main foi unido à branch por causa do PR #87 — duas esperas, a grande e a pequena —, e a espera do catálogo passou a usar a `AbelhaDaEspera`, "Abrindo o catálogo de estilos", na lista das pequenas do teste). **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3.

**O que entrou:**
- **O catálogo dos estilos do Zotero dentro do Apud** (10.870 estilos; repositório citation-style-language/styles, commit aa3089d8, 01/12/2026): `public/catalogo/indice.json` (2,0 MB; a busca lê só ele) e `public/catalogo/estilos.bin` (2,3 MB; os textos em 77 blocos brotli, 64 estilos completos ou 256 dependentes por bloco). Gerado por `npm run catalogo -- <pasta do clone>` (scripts/catalogo-lib.ts, a conta pura; scripts/catalogo-do-zotero.ts, o comando, que também confere que todo dependente tem o pai e grava `src/citacoes/catalogo-fonte.json` para o Sobre). **Atualizar a cada versão do Apud** (escolha do Francisco).
- **Como o programa lê:** `src/citacoes/catalogo.ts` (`CatalogoDoZotero`: busca sem acento com todas as palavras, no nome, nome curto, código e ISSN; "só em português"; `texto`, `paraImportar` — num dependente traz o pai do catálogo —, `paiPeloEndereco`; guarda só 4 blocos na memória) e `catalogo-no-programa.ts` (a fonte do navegador: `fetch` dos dois arquivos e o decodificador **brotli-dec-wasm**, carregado só ao escolher um estilo).
- **A janela "Novo modelo…"** (agora `src/telas/JanelaDoNovoModelo.tsx`, com a conta em `estilo-da-revista.ts`): **Vem de** ganhou o **Em branco**; **Estilo das referências: o da base | o da revista** (partindo do Em branco só vale o da revista); busca com a lista de resultados (o estilo de notas aparece desabilitado com "chega na parte Sistemas"); **Importar um arquivo .csl…** (`<input type=file>`; um dependente de arquivo procura o pai no catálogo pelo endereço; falta do pai, arquivo que não é estilo e arquivo maior que 2 MB voltam com o motivo); o estilo escolhido aparece numa faixa com "Tirar" e o aviso **"Este estilo vem da revista; confira o resultado."** Criar usa `modeloAPartirDe` + `comEstiloImportado` + `loja.criar`. Sem estilo da revista escolhido, a janela diz o que falta.
- **Sobre o Apud:** o crédito do catálogo (CC BY-SA 3.0, com repositório, versão e commit) e do brotli-dec-wasm (MIT ou Apache-2.0).
- `vite.config.ts`: `optimizeDeps.exclude: ["brotli-dec-wasm"]` (no servidor de prévia o decodificador não achava o .wasm).

**Referências de UX:** do **Zotero**, a busca do estilo por nome e ISSN com a lista abaixo do campo; do **Notion**, mostrar o que foi escolhido e dizer o que falta, em vez de travar o botão. Cores, tipografia e janelas são as que já existem.

**Decisões do Claude (contadas no PR):** dois arquivos em vez de um; blocos brotli; a dependência nova brotli-dec-wasm (livre); o instalador cresce ~3 MB (estimativa; o Francisco confere).

**Conferido:** npm test (1927, 122 arquivos), tsc, vite build, `npm run codigo` (47 iguais), conferir-modelos, `cargo test` (16). Chrome (prévia e versão de produção; claro a 1400 px e escuro a 1000 px com "reduzir movimento"; janela baixa de 640 px), sem erros no console: busca, escolher estilo do catálogo, importar .csl completo, dependente de arquivo, arquivo que não serve, estilos de notas desabilitados, criar a partir do Em branco e do APA, o Sobre. Roteiros em /tmp (fora do repositório).

**A conferir no Windows pelo Francisco (instalador do PR):** o tamanho do instalador (~3 MB a mais); "Importar um arquivo .csl…" abre o seletor do Windows e aceita o arquivo; a busca responde na hora e escolher um estilo funciona (o decodificador .wasm rodando no programa instalado); criar um modelo com o estilo de uma revista, usar num trabalho e exportar o PDF.

## 4b-5: "Personalizar…" (qualquer valor, como no Word): feita (PR #88, 01/12/2026)
Feita no Sonnet. **Merge feito em 01/12/2026** (PR #88, commit 3f36487), depois do "sim" do Francisco, com as três verificações verdes. **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3; os 47 casos do gabarito seguem iguais. **Nenhuma espera nova** (nada assíncrono): nenhum carregando novo e nenhum item novo nas listas do teste de esperas.

**O que entrou (decisão 18: a lista traz os valores comuns, e o Personalizar aceita o resto):**
- **Janelinha do ⚙** (`janelinha.ts`): `PersonalizarDaLinha` (campos, exemplos, `ativo`, `resumo`) e `comPersonalizar`; as linhas de medida (recuo da primeira linha, recuo à esquerda, recuo dos parágrafos seguintes, recuo da lista) e de tamanho da letra (parágrafo, citação longa, tabela, nota) e **Espaço antes e depois** (dois campos) ganharam o "Personalizar…". `escritaDoPersonalizar` completa o número com a unidade do campo (3,5 → 3,5 cm; 13 → 13 pt) e escreve cada campo pela mesma `mudarSoEste`/`mudarTodos` dos botões (o modelo recusa com a mensagem de sempre e o aviso da norma vem junto). O botão mostra o valor da pessoa ("Personalizar… · 3,5 cm") quando nenhum botão da linha acende. A tela é `Personalizar` (Ajustes.tsx); o erro da janelinha agora rola até ficar à vista (`ErroDaJanelinha`, também na janela da nota).
- **Meia linha e pontos acendem o que é deles** (pendência da 4a-1): o espaço antes e depois ganhou o botão "Meia linha"; um botão só acende se o espaço é exatamente aquele (`ehEsteTamanho`).
- **Peças (⚙ da capa e da folha de rosto, `pecas.ts`):** espaço antes com "½ linha" + Personalizar; largura da logo (cm) e tamanho da letra (pt) com Personalizar.
- **Fonte e tamanho do trabalho** (⚙ e Configurações › Trabalho): o tamanho da letra tem Personalizar; na APA escreve o par "fonte e tamanho" com a fonte de agora (`escrever` no campo).
- **Espaço entre blocos** (`fluidez.ts`): botão **½** ao lado de 1 a 5 (`BOTOES_DO_ESPACO`) e **Outro…**, um campo (Enter aplica, Esc fecha, erro à vista) lido por `lerTamanhoDoEspaco` (a mesma leitura do modelo, `espacoEmBranco`; número sozinho vale linhas; de meia linha a 5 linhas ou de 1 a 72 pt). Sem tecla para ½; as teclas 1 a 5 continuam.
- **Painel completo** (`painel-controles.ts`, `PainelCompleto.tsx`): as linhas de medida e de espaço viram uma lista com os valores comuns (`VALORES_COMUNS`, `familiaDaLista`, `valoresComuns`; "como no texto" e "como no estilo" só onde o tipo aceita) e "Personalizar…" no fim, que abre o campo (`ListaComPersonalizar`). O campo fica aberto se o modelo recusar. `completarValor` agora entende o espaço (1,5 → 1,5 linha) e o recuo. **Defeito achado no Chrome e corrigido:** o controle do espaço muda com o valor (6 pt é uma medida; 1 linha, uma quantidade), e a lista sumia ao escrever pontos; a família agora vale para os dois. **Defeito antigo corrigido:** Esc num campo do painel escrevia o rascunho (o blur vinha antes do estado); agora desfaz de verdade.

**Referências de UX:** do **Word**, a lista dos valores comuns com o campo livre (a decisão 18); do **Notion** e do **Obsidian**, o controle discreto que só abre o campo quando pedido. Cores, tipografia e janelas são as que já existem; o botão "Personalizar…" é um texto pequeno sob a linha.

**Decisões do Claude (contadas no PR):** número sozinho vale a unidade da linha (no "Outro…" do Espaço, linhas); "½ linha" nas peças (cabe nos cinco botões) e "Meia linha" na janelinha; sem tecla para ½; o botão de "Recuo da primeira linha" "Sim" só acende quando o recuo é o do Texto (um recuo de outra medida acende o Personalizar).

**Conferido:** npm test (1954, 123 arquivos; **o CI roda também `tsc -p tsconfig.node.json`, que confere os testes: rodar `npm test` inteiro, e não só o vitest**), tsc, vite build, `npm run codigo` (47 iguais), conferir-modelos, `cargo test` (16). Chrome de verdade (claro a 1400 px com movimento; escuro a 1400 px e claro a 1000 px com "reduzir movimento"; escuro a 1000 px com movimento), sem erros nem avisos no console: janelinha do parágrafo e da citação longa (inválido, número sozinho, dois campos, Esc), peças da capa (com o aviso da norma ao passar do 12 pt), Espaço (½, Outro… com erro, 6 pt, tecla 3, Esc), painel completo (lista, Personalizar, valor recusado, Esc, "2 linhas" pela lista) e Configurações › Trabalho. Roteiros em /tmp (verifica5*.py, fora do repositório).

**A conferir no Windows pelo Francisco (instalador do PR):** o ⚙ de uma citação longa: Personalizar no recuo (3,5) e no espaço ("6 pt" e "1,5 linha") e ver o efeito na Prévia; inserir um Espaço (Ctrl+Shift+Enter) e usar ½ e "Outro…"; trocar um espaço pela lista e por "Personalizar…" no painel (Opções do bloco); exportar o PDF e conferir os valores.

## 4b-6: o Editor de modelo, escolhas do Francisco (01/12/2026, com as maquetes)
Feita no Opus. O Claude mostrou três maquetes (A: três colunas; B: quatro colunas; a busca "et al.") e perguntou. **Todas as recomendadas:**
- **Disposição A:** índice | documento de exemplo | regras; a Prévia troca de lugar com as regras pelo ícone da direita, como no trabalho.
- **Salvar com o botão "Salvar modelo"** (cada salvamento é uma revisão nova, com uma nota opcional; "Descartar" desfaz o que não foi salvo).
- **Os modelos do Apud abrem no editor**, e o botão vira "Salvar como modelo novo…" (cria um modelo da pessoa a partir dele).
- **A 4b-6 em duas partes:** 4b-6a (a tela, o índice, a busca, "só o que mudou", as regras de página, abertura, títulos, ilustrações, notas e lista de referências, e salvar) e 4b-6b (citações e referências: o estilo da revista e as mudanças por cima; os dados da instituição, a logo e a capa do modelo; o prompt da 5c).

## 4b-6a: o Editor de modelo: feita (PR #89, 01/12/2026)
Feita no Opus. **Merge feito em 01/12/2026** (PR #89, commit 5d41184), depois do "sim" do Francisco, com as três verificações verdes. **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3; o modelo salvo é um `.apudmodelo` comum.

**O que entrou:**
- **Galeria › ⋯ › "Editar o modelo"** (nos do Apud e nos da pessoa); `App.tsx` ganhou a tela `{ tipo: "modelo" }`, e ao sair volta à aba Modelos (`Painel.abaInicial`).
- **Por dentro (Opus), `src/modelos/editar.ts`:** `mudarUmValor`/`mudarNoModelo` escrevem direto nas diferenças do modelo (preservam origem, comentário e situação do que já existia; o valor novo leva a situação do de cima; um valor igual ao que valeria sem ele deixa de ser escrito, olhando o modelo inteiro; o atalho "fonte e tamanho" vira propriedades soltas quando só uma muda; montagem e opções fixas mudam com aviso; regras de citação recusadas até a 4b-6b), `mudancasNaoSalvas`, `elementosComValorProprio`, `origemNoModelo`.
- `painelDoElemento(base, modelo, elemento, excecoes?, camada)` e `foraDaNormaNasEscolhas(base, modelo, camada)`: a camada que escreve (o trabalho, ou o modelo); `LinhaDoPainel.onde` (de qual elemento o valor vem).
- **A tela é a do trabalho com `edicao`** (`EdicaoNaTela`, TelaDoTrabalho.tsx): cabeçalho e coluna da esquerda do editor (`Editor.esquerda`), nada gravado no disco (`semGravar`), "todos os iguais" escreve no modelo, menus escondidos, as regras abertas de início, só Prévia e "Regras do modelo" na coluna de ícones (`ColunaDeIcones.paineis`). O contexto `src/editor/edicao-do-modelo.ts` (`useEdicaoDoModelo`, `avisoParaOModelo`) esconde o "Só este" na janelinha, no painel completo, na janela da nota e no ⚙ das peças (`JanelinhaDoBloco.semMover`; as peças não mudam de lugar nem são apagadas no exemplo); o painel mostra "Alterado" / "Alterado em Texto" e "Voltar ao da APA 7".
- **`src/telas/EditorDeModelo.tsx`** (o cabeçalho, salvar, descartar, sair, o índice) e **`src/telas/editor-de-modelo.ts`** (`MODULOS`, `nomeNoIndice`, `alvoDoElemento`, `elementosAlterados`, `buscarRegras`, `documentoDeExemplo`, com a figura em SVG e três obras da prova). `LojaDeModelos.salvarRevisao` confere e grava no mesmo arquivo. O alvo do painel aceita `linha` (a busca abre na aba e destaca a linha, `.pc-achada`).
- Ícone novo `lupa` (Tabler). Espera nova "Abrindo o modelo" com a `AbelhaDaEspera`, na lista das pequenas do teste de esperas.

**Referências de UX:** Obsidian e Notion (a busca no alto do índice, com o caminho do achado), Zotero (o índice por grupos com a contagem), Ulysses e iA Writer (o documento no meio, sem menus), Word "Modificar estilo" (clicar no bloco e ver as regras).

**Decisões do Claude (no PR):** elementos que o modelo não pede também aparecem no índice (paridade); o ponto do índice acende só onde o modelo escreve (o Parágrafo que segue o Texto mostra "Alterado em Texto", sem ponto e sem "Voltar"); a busca cobre aparência, montagem e opções (as regras de citação entram na 4b-6b).

**Conferido:** tsc (os dois), npm test (1968, 125 arquivos), vite build, `npm run codigo` (47 iguais), conferir-modelos, `cargo test` (16). Chrome (claro 1400 com movimento, escuro 1400 e claro 1000 com "reduzir movimento", escuro 1000 com movimento), sem erros no console: abrir, índice, busca, só o que mudou, mudar pela lista e pelo ⚙, voltar, descartar, sair sem salvar, salvar como novo, salvar revisão, reabrir, a peça da página de título, a Prévia, e de ponta a ponta o trabalho com o modelo mostrando "o modelo mudou". Roteiros em /tmp/em*.py (fora do repositório). **Lição:** na primeira Prévia da sessão, o Vite recarrega a página (otimização de dependências): repetir o roteiro.

**A conferir no Windows pelo Francisco:** editar a APA e "Salvar como modelo novo…"; mudar e "Salvar modelo" (o arquivo em Documentos\Apud\Modelos); um trabalho com o modelo mostra "o modelo mudou" depois.

## 4b-6b: citações e referências no Editor de modelo: feita (PR #90, 01/12/2026)
Feita no Opus. **O resto da 4b-6 foi dividido em duas** (o Claude avisou ao Francisco antes de começar): a 4b-6b (citações e referências) e a 4b-6c (dados da instituição, logo, capa do modelo e o prompt da 5c). **Merge feito em 01/12/2026** (PR #90, commit 407836e), depois do "sim" do Francisco, com as três verificações verdes. **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3.

**O que entrou:**
- **D · Citações** em quatro partes no índice (`d-autores` Autores na chamada, `d-ano` Ano e página, `d-expressoes` Apud, grifo e tradução, `d-avisos` Avisos); **G · Referências** com `g-estilo` (Estilo das referências: o estilo de agora, "Trocar o estilo…" e as mudanças por cima `estilo, …`), `referencias` (Lista de referências) e `g-lista` (Autores e títulos na lista: as `referências, …` com efeito e os meses). As listas estão em src/telas/editor-de-modelo.ts (`REGRAS_DOS_AUTORES`, `REGRAS_DO_ANO_E_DA_PAGINA`, `REGRAS_DAS_EXPRESSOES`, `REGRAS_DOS_AVISOS`, `REGRAS_DA_LISTA`, `REGRAS_POR_CIMA_DO_ESTILO`); um teste garante que toda regra com efeito (menos o estilo CSL) está em uma parte só. `ItemDoIndice` ganhou `id` e `linhas`; `itemDoIndice`, `itemDaRegra`.
- **"Trocar o estilo…"** (`JanelaDoEstilo`, EditorDeModelo.tsx): o do modelo de cima ou o de uma revista, com a `EscolhaDoEstilo` da 4b-4 (catálogo e .csl). Por dentro: `comEstiloImportado` (4a-3) e `comEstiloDeCima` (novo, modelos/editar.ts: tira o estilo, os estilos guardados e o recuo "como no estilo" da importação).
- **Num estilo de revista**, as partes que só o motor do Apud lê (`PARTES_SO_DO_MOTOR_DO_APUD`: d-autores, d-ano, g-lista) mostram uma nota no lugar das regras (resolve o item "num estilo importado, as regras da chamada do motor do Apud não mexem: a tela deve escondê-las ou dizer isso" de "Deixado pela 4a-3").
- `mudarUmValor` aceita as regras de citação (menos o estilo CSL). Painel: `PROPRIEDADES_DO_PAINEL.citacoes`, `rotuloDaRegra`, o grupo "citações" na aba das opções; o alvo aceita `linhas` (só essas, na ordem, sem abas) e `antes`; `EdicaoNaTela.alvoDoItem`.
- A busca acha "et al." (nas citações e nas mudanças por cima). "A ABNT oferece: …" sem ponto duplo.

**Conferido:** tsc (os dois), npm test (1971, 125 arquivos), vite build, `npm run codigo` (47 iguais), conferir-modelos. Chrome (dois temas, 1400 e 1000 px, com e sem "reduzir movimento"), sem erros: o ano da chamada (o exemplo muda na hora), trocar para um estilo do catálogo, salvar como modelo novo (o cartão mostra o estilo), reabrir e voltar ao estilo da APA. Roteiros em /tmp/em6.py e em7.py (fora do repositório).

**A conferir no Windows pelo Francisco:** D · Ano e página › "Ano: não mostrar"; G › "Trocar o estilo…" com uma revista (a Prévia e a nota nas partes da chamada); salvar como modelo novo e reabrir.

## 4b-6c: a instituição, a logo e a capa no Editor de modelo: feita (PR #91, 01/12/2026)
Feita no Opus. **Última parte da 4b: com ela, a 4b está feita.** **Merge feito em 01/12/2026** (PR #91, commit 54d695f), depois do "sim" do Francisco, com as três verificações verdes. O Francisco não quis uma frase na tela explicando a logo herdada (para não mostrá-la, basta apagar a peça "logo" da capa do modelo). **Para o Word (decisão 33): nada muda.** O .apud continua na versão 24 e o `.apudmodelo` na 3; guardar a logo nas imagens do trabalho usa o campo `imagens`, que já existia.

**O que entrou:**
- **"Instituição e logo"** no índice (B · Abertura e paginação, id `b-instituicao`, com as regras da peça da logo embaixo): o nome da instituição, o curso e a cidade (um campo vazio segue o modelo de cima, com "da X" ao lado; Enter ou sair do campo escreve, Esc desfaz) e a logo (escolher, trocar e tirar). Se a capa não pede a peça "logo", aparece "Pôr a logo no Topo da capa". Ler a imagem usa a abelha pequena (`AbelhaDaEspera`, "Lendo a imagem"), na lista das pequenas de src/marca/abelha.test.ts. Por dentro: `comDadosDaInstituicao` (4a-4b); `mudancasNaoSalvas` conta os dados e a logo (elemento `dadosDaInstituicao`), e a linha do aviso diz "Instituição › nome: …".
- **Arrumar a capa, a folha de rosto e a de aprovação do exemplo muda o modelo** (FolhaEmFaixas.tsx): mover uma peça (arrastar, setas, ⚙ › Mover para cima/baixo, Mover para a faixa), apagar e pôr peças e a logo escrevem as listas "peças do topo/meio/pé" do elemento da folha (`escritaDasFaixasNoModelo`, src/telas/pecas.ts; uma faixa vazia vira "nenhuma"; a peça logo vira "logo"). O "+ Texto" e o "Escrever diferente só aqui" não aparecem (um texto só da folha é do trabalho). A página de título da APA continua só com a forma (as peças dela não vêm de listas do modelo). `EdicaoDoModelo.aoTrocarLogo` leva a escolha da logo da folha para o modelo.
- **O exemplo mostra os dados do modelo:** ao mudar o modelo, o nome, o curso e a cidade que ele traz entram nos dados do documento de exemplo (`trocarCopiaDoModelo`).
- **A logo copiada para o trabalho** (escolha do Francisco no começo da 4b; resolve a pendência "a capa arrumada com a logo do modelo" da 4a-4): ao salvar, se uma folha arrumada à mão mostra a logo do modelo e ela ainda não está nas imagens do trabalho, a imagem entra (`comALogoDoModelo`, src/documento/modelo.ts). Se o modelo trocar ou tirar a logo depois, a folha continua como a pessoa deixou.

**Conferido:** tsc (os dois), npm test (1976, 125 arquivos), vite build, `npm run codigo` (47 iguais), conferir-modelos, cargo test (16). Chrome (dois temas, 1400 e 1000 px, com e sem "reduzir movimento"), sem erros: no modelo ABNT, preencher a instituição e a cidade, escolher a logo, "Pôr a logo no Topo da capa" (a capa do exemplo mostra a logo e o nome), mudar o autor para o Pé pelo ⚙ (5 mudanças não salvas) e ver a Prévia. Roteiro em /tmp/em8.py (fora do repositório).

**A conferir no Windows pelo Francisco:** no Editor de modelo, "Instituição e logo" › "Escolher a imagem…" (a janela de arquivos do Windows e uma foto grande); "Pôr a logo no Topo da capa"; arrastar uma peça da capa do exemplo para outra faixa; salvar como modelo novo, criar um trabalho com ele (a capa com a logo e os dados preenchidos), arrumar a capa do trabalho à mão, trocar a logo do modelo e conferir que o trabalho continua com a logo antiga até aceitar "o modelo mudou".

**Decisões do Claude (no PR):** "Tirar a logo" só aparece quando a logo é do próprio modelo (uma logo herdada do modelo de cima não tem como ser tirada; não há "sem logo" no formato, e nenhum caso pediu); ao tirar a logo, a peça "logo" que estava no começo de uma faixa continua na lista (o PDF não mostra nada), para a capa voltar igual se a logo voltar.

## A 4b está feita (01/12/2026)
- **Os 8 PRs da 4b:** #82 (4b-1), #83 (4b-2), #84 (4b-3), #85 (4b-4), #88 (4b-5), #89 (4b-6a), #90 (4b-6b), #91 (4b-6c), mais os da marca no meio (#86 e #87, 0d-5 e 0d-6).
- **Documentos atualizados no fim:** o item 9 de claude/v2-modelos-configuraveis.md (4b feita), claude/pendencias.md (o "Deixado pela 4b" com tudo o que o Francisco confere no Windows), o mapa de claude/instrucoes-de-trabalho.md e este registro. **O prompt da 5c (item 10 da ordem) está em claude/prompt-v2-etapa-5c.md.**
