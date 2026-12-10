# Revisão do motor do Apud: sessão B (R0b)

Feita em 10/12/2026, sobre o `main` no commit `5721c3d` (R0a). Só leitura: nenhuma linha de código mudou. Esta revisão foi feita sem ver a da sessão A.

Os termos técnicos vêm explicados na primeira vez em que aparecem. Cada achado diz se foi **confirmado** ou **lido**:
- **confirmado:** rodei e vi acontecer;
- **lido:** concluí só pela leitura do código, com a certeza, alta ou média.

Os roteiros que usei para confirmar ficaram fora do repositório, como o prompt pede.

---

## 1. Resumo

- **No geral, o motor está bom.**
  - Os 4.701 testes passam.
  - O PDF não se deixa "enganar" por texto estranho: a pessoa não consegue, sem querer, escrever um comando do Typst.
  - A ida e volta entre o editor e o arquivo não perde nada nos 46 arquivos de exemplo.
  - Os arquivos antigos abrem todos.
- **Os defeitos mais graves estão na biblioteca de obras e no formulário da obra, não no PDF.**
  - Perdem dados sem avisar: corrigir o título de um site trazido do Zotero apaga o nome do site (D1); dois trabalhos diferentes dos mesmos anais viram um só ao abrir um .docx com citações do Zotero (D3).
  - Perdem dados em situações menos comuns: o Apud aberto duas vezes (D4) e a biblioteca que não gravou antes de fechar (D5).
  - Escolher "manter a versão deste trabalho" desfaz, depois, a correção feita em outro trabalho (D2).
- **Os defeitos que o Francisco viu têm causa achada:**
  - o "[citação]" ao colar (D7), o trazer (D6) e o "Mais dados" (D2 e a tela) são defeitos;
  - o DOI preso é uma escolha registrada nas pendências, que o uso mostrou errada (M9);
  - "só ABNT e APA em Modelo" não é defeito: é a decisão 16 do plano, que pôs o Vancouver em "Como citar".
- **As melhorias que mais valem:**
  - o sumário que deixa a Prévia e o PDF até 2 vezes mais lentos em trabalhos longos (medido);
  - a lista de trabalhos, que lê e converte todos os arquivos a cada vez;
  - os comandos de arquivo, que travam a janela enquanto gravam.
- **O achado de fora mais importante:** o próprio Francisco procurou o Vancouver em "Modelo" e não achou: quem for escrever em Vancouver vai procurar no mesmo lugar (6.1).

---

## 2. O que foi revisado

**O que rodei (linha de base).** Rodei os passos do `conferir-tudo`, um a um, e também os comandos extras de conferência:

| Comando | Resultado | Tempo |
|---|---|---|
| `npm run build` | passou | 34 s |
| `npm run conferir-modelos` | passou | 1 s |
| `npm test` | 4.694 de 4.701 passaram e 2 foram pulados. Os 5 que falharam passaram ao rodar de novo sozinhos: era o tempo-limite de 5 s com a máquina ocupada (ver 6.5) | 431 s |
| `cargo test` (arquivos e leitor) | passou | 3 s e 15 s |
| `npm run prova`, `exemplo-pdf`, `artigos` | passou | 3 s, 0 s, 3 s |
| `npm run conferencia`, `trabalho-de-teste`, `word`, `markdown`, `codigo` | passou | 27 s, 0 s, 58 s, 4 s, 11 s |

**Como dividi o trabalho.** Quatro agentes leram as áreas em paralelo e devolveram candidatos. Cada candidato que entrou neste relatório foi relido por mim e, quando deu, rodado de novo por mim. No fim, um revisor independente tentou derrubar a lista (ver seção 11).

**O que foi revisado, por área:**

- **Arquivos (o .apud, a conversão das versões antigas, salvar e abrir, o Rust).**
  - Leitura: `src/arquivos`, `src/modelos/arquivo.ts`, `src-tauri/arquivos`, `src-tauri/src/lib.rs`, `src-tauri/leitor`.
  - Rodei:
    - abrir os 46 exemplos de `src/arquivos/exemplos/`, comparando blocos, obras e imagens antes e depois;
    - escrever, ler e escrever de novo, conferindo se o texto sai igual;
    - cerca de 22.000 arquivos estragados de propósito ("mutações");
    - duas cópias do módulo de gravação gravando o mesmo arquivo ao mesmo tempo;
    - renomear trocando só maiúsculas e minúsculas.
  - Medi o tempo de abrir e de gravar.
- **Biblioteca, trazer e formulário da obra.**
  - Leitura: `src/biblioteca`, `src/trazer` (fora `texto/`), `src/referencias`.
  - Rodei:
    - o formulário salvando cada um dos 24 tipos de obra sem mudar nada;
    - trazer CSL-JSON e BibTeX de obras que já estão na biblioteca;
    - o caminho de dois trabalhos ligados à mesma obra.
- **Citações e referências.**
  - Leitura: `src/citacoes`.
  - Rodei casos de ABNT e APA: obra sem autor, sem data, mesmo autor e ano, várias autorias, instituição.
  - Os sistemas numérico e de notas eu só li; os testes deles (`numerico.test.ts`, `notas.test.ts`) passam.
- **Forma, modelos e conversor para Typst.**
  - Leitura: `src/forma`, `src/modelos`, `src/conversor`, `src/documento`, `modelos/*.txt`.
  - Rodei:
    - texto hostil em todos os campos dos 91 casos do gabarito;
    - 654 textos dos modelos estragados de propósito;
    - a ida e volta pelo editor (`tiptap.ts`);
    - documentos vazios e enormes;
    - um trabalho de até 1.017 páginas, para medir.
- **Word, Markdown e PDF.**
  - Leitura: `src/word`, `src/markdown`, `src/pdf`, `src/exportar`.
  - Rodei: o XML do .docx conferido pelo `xmllint` (um conferidor de XML); o Markdown lido pelo `pandoc`; os casos-limite; a medida de tempo do Word.
- **Os defeitos do Francisco.** O colar foi testado num Chrome de verdade, com o app rodando, copiando e colando entre trabalhos.

**O que ficou sem olhar, e por quê:**
- **O que só existe no Windows:** a janela "Salvar como", as fontes do Windows, o OneDrive e o .docx aberto no Word. Foi só lido, e está dito em cada item.
- **`src/trazer/texto/`** (abrir docx, odt, html e md como trabalho novo): só os pontos que os achados tocaram.
- **`src/perfis`:** só o que os modelos usam. É resto da versão 1 (tipos e textos) e não tem teste próprio; não vi nada ali que mexa em dados.
- **As normas uma a uma:** conferi as regras principais (margens, letra, espaços, recuos, chamada, lista), não cada linha dos modelos.

---

## 3. O que funciona bem (não mexer)

- **O arquivo .apud.**
  - Os 46 exemplos de versões antigas abrem; só a versão 3 é recusada, de propósito.
  - Nada se perde na conversão: as mudanças que aparecem são as conversões previstas, como a citação longa que ganhou parágrafos e "travessão", que virou "meia-risca".
  - Escrever e ler de novo dá o mesmo texto, letra por letra.
  - Um arquivo de versão mais nova é recusado antes de qualquer coisa se perder.
  - Um arquivo truncado ou com texto inválido dá uma mensagem clara e não é tocado.
- **A gravação.**
  - É atômica: grava num arquivo temporário e depois troca. Se o computador desligar no meio, o arquivo antigo fica inteiro.
  - Insiste quando o antivírus ou o OneDrive seguram o arquivo, e não recria um arquivo que foi apagado ou renomeado por fora.
  - A fila de gravação não perde uma mudança feita durante a gravação.
  - Fechar a janela com uma gravação que falhou mostra aviso (no trabalho; na biblioteca, não: ver D5).
- **O Rust não deixa escrever fora da pasta.**
  - O nome de um arquivo não pode ter `..`, `/`, `\` nem começar com ponto.
  - A imagem colada só é lida da pasta temporária.
  - O pacote do Markdown confere cada caminho.
  - O leitor de páginas recusa endereços da rede local e tem limites de tempo e de tamanho (há testes em `src-tauri/leitor`).
- **O conversor para Typst não se deixa enganar.**
  - Pus um texto cheio de comandos do Typst (`#panic(...)`, `$x$`, `@b`, `<a>`, `=`, `//`) em todos os campos de texto dos 91 casos do gabarito. Todos compilaram; o único que falhou já falha sem mudança (o PDF de teste dele é de mentira).
  - Todo texto da pessoa sai entre aspas do Typst (`#"…"`).
  - O mesmo vale para os 654 textos dos modelos.
- **A ponte com o editor (`src/documento/tiptap.ts`).** Ida e volta sem nenhuma diferença nos 46 exemplos, no trabalho de teste e nos 29 documentos do gabarito.
- **Casos-limite que não travam:**
  - documento vazio;
  - tabela 1×1 vazia, sem linhas ou com 60 colunas;
  - lista com 12 níveis;
  - título só com espaços;
  - figura sem imagem;
  - referência cruzada para um alvo que não existe;
  - parágrafo de 200.000 letras.
  - No Word, todos esses casos dão XML válido.
- **As regras da ABNT e da APA que conferi estão certas:**
  - ABNT: margens 3/3/2/2 cm, letra 12 e 10, entrelinha 1,5, citação longa com recuo de 4 cm, filete da nota com 5 cm, lista de referências alinhada à esquerda com espaço simples;
  - obra sem autor pela primeira palavra e "[...]", "s.d.", "[S. l.: s. n.]";
  - mesmo sobrenome e ano com as iniciais;
  - a ordem das letras 2020a e 2020b;
  - na APA, o "&" e o "e";
  - a numeração das páginas no Word a partir da folha de rosto (NBR 14724);
  - a numeração dos títulos, igual no Typst, no Word e no Markdown (vem de um lugar só, `src/percurso/titulos.ts`).
- **O "Mais dados" no motor.** Esvaziar um campo de "Mais dados" e salvar tira o campo, no trabalho e na biblioteca (confirmado). O que volta o valor é outro defeito (D2).

---

## 4. Defeitos

Gravidade: 1 perde ou corrompe dados · 2 saída errada · 3 trava ou dá erro · 4 sem teste onde devia ter. Nenhum dos defeitos abaixo tem teste que o pegaria: a gravidade 4 vale para todos e não se repete em cada linha.

| Nº | Área | Arquivo:linha | O que acontece | Grav. | Como sei | O que fazer | Tamanho | Modelo |
|---|---|---|---|---|---|---|---|---|
| D1 | Formulário da obra | `src/referencias/formulario.ts:1044-1059` e `:1107-1111` (o grupo `publicacao`; ele está em `CHAVES_DO_FORMULARIO`, `:960`, e por isso não passa pelo `resto`) | Salvar uma obra no formulário **apaga a "publicação"** (o nome do site, do canal, da revista) nos tipos que não a mostram (site, filme e vídeo, livro, tese e outros 10). Isso contraria a regra escrita no próprio código (`:1076`, "o que o formulário não mostra fica como estava") e na pendência "O formulário guarda o que não mostra". Caso comum: um site trazido do Zotero (o "Website Title" do Zotero sai como "container-title"); corrigir uma letra do título faz "Portal G1" sumir da APA. | 1 | Confirmado (salvar os 24 tipos sem mudar nada; e o caso do Zotero) | Guardar a `publicacao` da obra como estava quando o formulário não a mostra, como já faz com os campos de texto (`naoMostrados`) | Pequena | Opus |
| D2 | Biblioteca | `src/biblioteca/biblioteca.ts:337-341` (com `decidirAsMudancas`, `:375-380`) | No trabalho B, a pessoa escolhe "manter a versão deste trabalho". A revisão da cópia de B passa a ser igual à da biblioteca. Na próxima vez que B abre, a cópia antiga é **empurrada de volta para a biblioteca**. Exemplo: o trabalho A tirou o ISBN, e ele volta. A biblioteca e os outros trabalhos ligados passam a receber a cópia antiga; o A é perguntado de novo, e A e B podem ficar trocando para sempre. A janela promete o contrário ("o que ela desmarca continua como está", `src/telas/JanelaAsObrasMudaram.tsx:3-5`). Explica parte do "os campos de Mais dados não se tiram" do Francisco. | 2 | Confirmado | "Manter a versão deste trabalho" tem de soltar a obra (desligar) ou marcar que ela é diferente de propósito, para não empurrar ao abrir | Média | Opus |
| D3 | Trazer | `src/trazer/biblioteca.ts:27-44` (`marcas`) e `:159-170` (`ligarAsObrasDoTrabalhoNovo`) | A regra de "mesma obra" junta obras diferentes. Dois trabalhos dos mesmos anais têm o mesmo ISBN, e o ISBN vale como prova no tipo evento. "Obras completas" v. 1 e v. 2 têm o mesmo título, autor e ano. No "Novo trabalho a partir de um arquivo" (`src/telas/Painel.tsx:224`; um .docx ou .odt com citações do Zotero ou do Mendeley, 16b e 16c), o segundo trabalho é **trocado pelo primeiro, sem aviso**: as citações dele imprimem a outra obra. Na gaveta, ele aparece como "já está" e vem desmarcado. | 1 | Confirmado | ISBN só para o livro inteiro (como já é no capítulo); título, autor e ano só quando o volume e o tipo também batem | Pequena | Opus |
| D4 | Arquivos (Rust) | `src-tauri/arquivos/src/lib.rs:611` (nome do temporário) e `src-tauri/src/lib.rs` (sem trava entre programas) | Nada impede abrir o Apud duas vezes (precisa abrir o programa de novo; não há abrir pelo arquivo). Cada janela guarda o trabalho e a **biblioteca inteira** na memória e grava tudo: **a última que grava apaga o que a outra fez**, sem aviso. O arquivo temporário tem sempre o mesmo nome. Muito mais raro: se as duas gravam o mesmo trabalho no mesmo instante, uma pode trocar o arquivo por um temporário pela metade; se o computador cair nessa hora, o .apud fica truncado. | 1 | Confirmado (no Linux, com duas cópias do módulo gravando 300 vezes: 207 leituras de arquivo pela metade). No Windows, lido (média) | Deixar o Apud abrir uma vez só (o plugin `single-instance` do Tauri) e dar um nome único a cada temporário | Pequena | Opus |
| D5 | Biblioteca | `src/biblioteca/guardada.ts:66-83` e `src/telas/sair.ts:33-34` | Se gravar a biblioteca falha (OneDrive segurando, disco cheio), o Apud só tenta de novo na próxima mudança. Ao fechar a janela, ele espera a gravação mas **não confere se deu certo**. A tela mostra o erro enquanto o Apud está aberto (gaveta e Biblioteca), mas fechar não avisa. Perdem-se as mudanças que só estavam na biblioteca (obras trazidas ou editadas pela aba Biblioteca); as obras de um trabalho salvo voltam à biblioteca quando ele abre de novo. O trabalho, ao contrário, avisa ao fechar. | 1 | Lido (alta) | Ao fechar, tentar gravar de novo e avisar se a biblioteca não foi gravada, como já se faz com o trabalho | Pequena | Sonnet |
| D6 | Trazer (pedido do Francisco) | `src/trazer/biblioteca.ts:88-105` e `:137-153` (`trazerParaALoja`) | **Trazer uma obra que já está na biblioteca não a liga ao trabalho.** Desmarcada (o padrão, "já está na biblioteca"), ela não entra no trabalho aberto: a pessoa tem de ir buscá-la na aba Biblioteca. Marcá-la é o "trazer assim mesmo", que cria outra (o que a 5f-2a quis, para obras parecidas mas diferentes). O caminho que o Francisco esperava, ligar a que já existe, não existe. Vale igual para JSON, RIS e BibTeX (o mesmo caminho). Não perde dados. | 2 | Confirmado | A obra que já está entra no trabalho ligada à da biblioteca (a função `paraOTrabalho` já existe); o "assim mesmo" continua para quem quer outra | Pequena | Sonnet |
| D7 | Editor e motor (pedido do Francisco) | `src/editor/extensoes.ts:570` e `:616-618` (`renderHTML`) | **Copiar um trecho põe "[citação]" no lugar de cada citação** no HTML que vai para a área de transferência. O texto simples sai certo, mas o Word, o Google Docs e o e-mail colam o HTML. Dentro do mesmo trabalho, colar funciona. Em outro trabalho, a citação vira "(referência apagada)", porque a obra não vai junto. | 2 | Confirmado (no Chrome: o HTML copiado traz `class="citacao">[citação]</span>`, e colar em outro trabalho deu "(referência apagada)") | O `renderHTML` escreve o texto montado da citação, como o `renderText` já faz (`citacoes.textoDe`). Levar a obra junto é a melhoria M6 | Pequena | Sonnet |
| D8 | Trazer | `src/trazer/csl-json.ts:302` | Num site trazido do Zotero, o nome do site ("container-title") vai para a "publicação", mas a ABNT do site lê o campo "Site ou instituição" (`editora`). A ABNT imprime "*[S. l.: s. n.]*" sem o nome do site, que era conhecido. | 2 | Confirmado ("SOUZA, Ana. **Como votar**. *[S. l.: s. n.]*, 4 mar. 2022.") | No site, o "container-title" vai para o campo que a ABNT lê | Pequena | Opus |
| D9 | Citações | `src/citacoes/preparar.ts:543-551` (`chaveDosAutores`) e `:567-581` (`marcarLetras`) | **Obras sem autor do mesmo ano ganham letras sem precisar.** Todas as obras sem autor caem num grupo só, e por isso aparecem "(Editorial, 2018a)" e "MANUAL de redação. [S. l.: s. n.], 2018b.". A letra só cabe quando a chamada fica igual. | 2 | Confirmado (ABNT e APA) | Agrupar as obras sem autor pela entrada (o título), e não pela lista de autores vazia | Pequena | Opus |
| D10 | Citações (APA) | `src/citacoes/motor.ts:596-606` (`nomesAntesDoEtAl`) | Duas obras de 2019 com 3 autores, ambas começando por Souza, dão "(Souza, Dias, **et al.**, 2019)": o "et al." está no lugar de um nome só. A APA 7 (8.18) proíbe: deve sair "(Souza, Dias, & Rocha, 2019)". É raro. | 2 | Confirmado | Quando sobra um nome só depois dos que diferenciam, escrever todos os nomes | Pequena | Opus |
| D11 | Busca da obra | `src/referencias/crossref.ts:94-106` | A tabela de tipos do Crossref ficou para trás. A pré-impressão vira artigo, a norma vira relatório, o conjunto de dados vira site e o verbete vira capítulo, com o aviso "um tipo que o Apud ainda não tem". Mas os tipos pré-impressão, norma técnica, software e dados e verbete já existem. Uma pré-impressão (comum no SciELO e no arXiv) sai como artigo de revista. | 2 | Lido (alta) | Apontar para os tipos novos e ensinar os campos deles no `switch` (`:291-347`) | Pequena | Opus |
| D12 | Referências | `src/citacoes/lista.ts:321` (o `wrap_url_and_doi` do citeproc) | **Um endereço digitado sem "https://"** ("www.ibge.gov.br/censo") é aceito pelo formulário e vira, no PDF, um link para "https://doi.org/www.ibge.gov.br/censo". O citeproc trata como DOI todo endereço sem "http". O texto impresso está certo; o clique leva a uma página de erro. | 2 | Confirmado | Completar com "https://" ao salvar o endereço (no formulário e no trazer) | Pequena | Sonnet |
| D13 | Word | `src/word/listas.ts:48`, `:58` e `:113` | **Um caractere de controle** (por exemplo, a quebra de linha do Word, U+000B) no título de uma figura ou tabela vai cru para a lista de ilustrações do .docx. O XML fica inválido, e o **Word diz que o arquivo está estragado** e oferece consertar. No resto do documento, a biblioteca `docx` tira esses caracteres. Raro: não se digita esse caractere; ele entra colando texto puro ou trazendo um arquivo. | 2 | Confirmado (`xmllint`: "PCDATA invalid Char value 11") | Tirar os caracteres de controle no `noXml`; melhor ainda, na entrada do texto (M5) | Pequena | Sonnet |
| D14 | Markdown | `src/markdown/markdown.ts:381` | Uma nota de rodapé no título de uma figura sai **duas vezes**: o texto alternativo da imagem lê o título de novo. Fica uma nota "órfã" ([^3]), "^3" dentro do texto alternativo e todas as notas seguintes com o número trocado. | 2 | Confirmado | Montar o texto alternativo sem as notas | Pequena | Sonnet |
| D15 | Markdown | `src/markdown/markdown.ts:436-442` | No jeito "Para o Pandoc", a lista de referências do Apud vai dentro do bloco `refs`. O comentário (`:435`) e o registro da 6d (`documentos/estado/6d.md:40`) dizem que o Pandoc a troca "sem repetir", mas o Pandoc **põe a dele depois**, e a lista sai duas vezes. | 2 | Confirmado (pandoc 3.1.3 com `--citeproc`: a lista da ABNT e, depois, a do Pandoc) | Deixar o bloco `refs` vazio no jeito do Pandoc | Pequena | Sonnet |
| D16 | Markdown | `src/markdown/inline.ts:42` (`linhaSegura`) e `src/markdown/markdown.ts:301,303` | Um parágrafo que começa com 4 espaços ou um tab **vira bloco de código**. Um item de lista com quebra de linha (Shift+Enter) seguida de "- " **vira sublista** (raro). Um título que termina em " #" perde o "#". | 2 | Confirmado (`pandoc -f gfm`) | Tirar o espaço do começo da linha e proteger o "- " depois da quebra, como já se faz no começo de linha | Pequena | Sonnet |
| D17 | Conversor | `src/conversor/typst.ts:1605-1612` e `:1634` | A coluna do número no **sumário** tem a largura do maior número de **todos** os títulos, mesmo os que o sumário não mostra (os níveis abaixo de "Sumário › níveis"). Só aparece quando a pessoa limita os níveis. Com "2 níveis" e títulos de nível 3 a 5 no texto, toda entrada do sumário se recua mais (de 106 para 133 pt). | 2 (só aparência) | Confirmado (posição medida no PDF) | Contar só os títulos que o sumário mostra | Pequena | Opus |
| D18 | Índice | `src/documento/indice.ts:83-87` (`textosDoIndice`) | Um termo marcado no **título de um apêndice ou anexo** não entra no índice. O editor aceita a marca ali, e o arquivo a guarda. A pendência sobre onde a marca não vale não cita o título do apêndice. | 2 | Confirmado | Ler o título do apêndice e do anexo no índice, ou recusar a marca ali (`NOS_SEM_MARCA`, `src/editor/termo-do-indice.ts:44`) | Pequena | Sonnet |
| D19 | Arquivos | `src-tauri/src/lib.rs` (todos os comandos `fn` sem `async`, como `salvar_trabalho` e `listar_trabalhos`) | Os comandos de arquivo do Rust **rodam no fio principal da janela** (a parte do programa que desenha a tela). Enquanto gravam, a janela fica parada. A gravação força o disco (`sync_all`) e, com o OneDrive ou o antivírus segurando o arquivo, insiste por até cerca de 3 s (`renomear_com_tentativas`). Nesse tempo, a janela não responde. | 3 | Lido (alta: a documentação do Tauri 2.7.6, no código do `tauri-macros`, diz que a opção `async` "roda o comando no runtime assíncrono em vez de bloquear o fio principal") | Pôr `async` (ou `#[tauri::command(async)]`) nos comandos de arquivo | Pequena | Sonnet |
| D20 | Arquivos | `src/modelos/arquivo.ts:327-329` (`copiaDaVersao8`) e `src/telas/Painel.tsx:112-117` | Um .apud das versões 5 a 8 com a cópia do modelo estragada (um valor que devia ser grupo e é texto) **lança erro** em vez de dizer "arquivo inválido". O Painel não protege arquivo por arquivo: **a lista inteira some**, com "Não consegui ler a pasta dos trabalhos". Precisa de um arquivo mexido à mão: o Apud sempre gravou um grupo ali. | 3 | Confirmado | Conferir o tipo antes de escrever; e, no Painel, um arquivo com erro não derruba os outros | Pequena | Opus |

**Os cinco defeitos do Francisco, um a um:**

1. **O DOI preso** não entrou na tabela, porque é uma escolha registrada, e não um erro. A pendência "O formulário guarda o que não mostra… o DOI (já aparece escrito no alto)… De propósito" (`documentos/pendencias.md`, Ver no uso) explica o que acontece.
   - A causa: o formulário devolve, sem mudar, tudo o que não mostra (`src/referencias/formulario.ts:960-977`, `CHAVES_DO_FORMULARIO`, e `:1081`, `resto`). O DOI é mostrado como texto (`src/telas/FormularioDeReferencia.tsx:338`).
   - O que pesa: um DOI errado (a busca pelo título achou outra obra) não sai da referência impressa e marca outras obras como "a mesma" (D3). O único jeito é apagar a obra. A escolha incomodou no uso; a proposta está na M9.
   - A mesma causa aparece também:
     - no `semForma` (o que o Zotero trouxe sem lugar no Apud);
     - nos campos de texto que o tipo não mostra (no artigo, a "edição", a "cidade" e a "editora"; no site, o "subtítulo" e as "páginas"). Esses não se imprimem nos estilos do Apud, mas vão para o BibTeX e o CSL-JSON.
   - Ao contrário, a `publicacao` e o `evento` não são guardados (D1). A regra "o formulário guarda o que não mostra" vale pela metade.
2. **"Mais dados" que não se tiram.**
   - No motor, esvaziar o campo tira o dado (confirmado).
   - Há duas causas:
     - na tela, não existe um jeito de fechar um campo aberto pelo "+": só esvaziá-lo (seção 10);
     - no motor, o D2 traz de volta o valor tirado quando outro trabalho tem a mesma obra.
3. **Trazer duplica** é o D6. Duplicar ao marcar é o "trazer assim mesmo", de propósito (5f-2a); o defeito é não haver o caminho de ligar a que já existe. Vale igual para JSON, RIS e BibTeX. A regra de "mesma obra" usada ali é a mesma do D3.
4. **"[citação]" ao colar** é o D7.
   - Dentro do mesmo trabalho, colar funciona (testado no Chrome).
   - O "[citação]" aparece ao colar fora do Apud.
   - Em outro trabalho do Apud, aparece "(referência apagada)".
   - A mesma frase fixa está na nota (`src/editor/notas.ts:134`), mas lá é só o que aparece por um instante antes da primeira montagem.
5. **Só ABNT e APA em "Modelo"** não é defeito do motor.
   - O Apud só tem esses dois modelos (`modelos/*.txt`).
   - O Vancouver e o IEEE são estilos prontos, escolhidos em "Como citar" (decisão 16 do plano, escolha do Francisco em 06/12/2026).
   - Os modelos de revista aparecem em "Seus modelos" quando a pessoa os cria.
   - A pergunta de produto está na seção 6.1.

---

## 5. Melhorias

| Nº | Área | Arquivo:linha | Como é hoje | O que propõe | O que ganha | Custo | Risco | Quando | Modelo |
|---|---|---|---|---|---|---|---|---|---|
| M1 | Conversor | `src/conversor/typst.ts:1634` (sumário) e `:1670` (listas de ilustrações e tabelas) | A largura da coluna dos números é medida **dentro** de cada entrada do sumário: cada entrada mede de novo todos os números. O tempo cresce com o quadrado do número de títulos. | Medir a largura uma vez, antes das entradas | Medido, só a compilação do Typst: num trabalho de 1.017 páginas, **6,5 s para 3,0 s**; num de 346 páginas, cerca de 1,5 s para 0,9 s. A Prévia recompila a cada pausa. Num TCC de 60 páginas o ganho é pequeno. | Pequeno | Baixo: o número de páginas não mudou; falta conferir que o PDF sai igual ponto a ponto (os testes de gabarito pegam) | Antes da reforma (junto com o D17, no mesmo trecho) | Opus |
| M2 | Arquivos e Painel | `src/telas/Painel.tsx:112-117` e `src-tauri/arquivos/src/lib.rs` (`listar`) | A lista de trabalhos lê o arquivo inteiro de **todos** os trabalhos, com as imagens, manda tudo do Rust para a tela e converte cada um, só para mostrar o nome, o modelo e a data. E faz isso a cada mudança (mover, renomear pasta, desfazer). | Guardar o que já foi lido pela data de modificação, ou o Rust devolver só o cabeçalho | Medido: abrir um trabalho comum leva de 11 a 25 ms, e um com 40 fotos (27 MB), 128 ms. Com 30 trabalhos, de 0,5 a 4 s de tela parada a cada atualização, fora a passagem dos dados. | Médio | Baixo | Antes da reforma (o Painel vai ser refeito) | Sonnet |
| M3 | Arquivos | `src/telas/TelaDoTrabalho.tsx:485-497` e `src/arquivos/formato.ts:585` | Cada gravação automática (800 ms depois da última tecla) monta o arquivo inteiro, com as imagens em base64 (as imagens viram texto), e o grava inteiro. | **Hoje:** guardar pronto o texto das imagens, que mudam pouco. **Depois:** imagens fora do JSON (um .apud que é um pacote zip) | Medido: num trabalho com 40 fotos, 116 ms para montar 27 MB a cada pausa, fora a passagem para o Rust e a gravação de 27 MB no disco (com o D19, com a janela parada). | Médio (hoje) e grande (o pacote zip muda o formato do arquivo) | Médio no pacote zip (formato) | O primeiro passo antes da reforma; o pacote zip depois | Opus |
| M4 | Arquivos | `src/arquivos/formato.ts:608` (ao abrir uma versão antiga) | Um trabalho de versão antiga é convertido na memória e, na primeira gravação, o arquivo antigo é substituído. Se uma conversão tiver erro, não há como voltar. | Uma cópia `.vNN.bak` ao lado, uma vez, antes da primeira gravação de um trabalho convertido | Torna recuperável toda uma classe de erros: qualquer erro futuro de conversão. Hoje a conversão está certa (seção 3); isto é seguro, não conserto. | Pequeno | Baixo | Antes da reforma | Opus |
| M5 | Entrada de texto | `src/editor/colar.ts:229`, `src/trazer/texto/txt.ts:16` e o formulário da obra | Cada saída se protege sozinha dos caracteres estranhos: o Word quase sempre, o Markdown não. Cada formulário aceita o endereço como veio. | Limpar o texto **na entrada** (colar, trazer, formulário): tirar os caracteres de controle e completar o endereço com "https://" | Torna impossível a classe do D13 (em toda saída nova, não só no Word) e do D12 | Pequeno | Baixo | Antes da reforma | Sonnet |
| M6 | Editor e biblioteca | `src/editor/extensoes.ts:600-618` (`parseHTML`/`renderHTML`) e `src/editor/citar.ts:61` | A citação copiada leva só o código da obra. Colar em outro trabalho dá "(referência apagada)". | Pôr os dados da obra (ou o código da biblioteca) no HTML copiado; ao colar, ligar a obra ao trabalho, pelo caminho do D6 | É o "colar levando a obra junto" que a reforma pede | Médio | Médio | Junto com a reforma (depois do D6 e do D7) | Opus |
| M7 | Biblioteca | `src/trazer/biblioteca.ts:46` (`mesmaObra`) e `src/biblioteca/biblioteca.ts:186` (`identica`) | Duas regras de "mesma obra": uma frouxa demais, que junta obras diferentes (D3), e uma que exige dados iguais. | Uma regra só, mais firme (DOI; ISBN só da obra inteira; título, autor e ano só com o mesmo tipo e volume), num lugar só | Menos lugares para errar. É a base de "cada obra existe uma vez só na biblioteca", que a reforma pede. | Médio | Médio (muda quem é "a mesma") | Antes da reforma | Opus |
| M8 | Biblioteca | `src/biblioteca/biblioteca.ts` (o modelo da cópia ligada, com as revisões) | Cada .apud guarda uma cópia de cada obra, ligada à biblioteca por um número de revisão. Ao abrir, as duas se comparam, e a pessoa decide. O D2 nasce daí. | Decidir, antes da reforma, o que manda: a biblioteca (a cópia do trabalho seria só para o arquivo abrir em outro computador) ou o trabalho | Tira a classe inteira de conflitos do D2 e prepara "cada obra existe uma vez só" | Grande | Alto (mexe no formato e na biblioteca) | Decidir antes da reforma; fazer junto | Opus |
| M9 | Formulário da obra (pedido do Francisco) | `src/referencias/formulario.ts:960-977` e `:1081`; `src/telas/FormularioDeReferencia.tsx:338` | O DOI e o `semForma` (o que o Zotero trouxe sem lugar no Apud) voltam sempre da obra antiga, de propósito (pendência "O formulário guarda o que não mostra"). O DOI aparece só como texto. | O DOI como campo do formulário (editar e apagar); o que continuar guardado sem aparecer, visível em algum lugar com um "apagar" | Tira a única saída que hoje é "apagar a obra" e acaba com o DOI errado marcando outras obras como repetidas (D3) | Pequeno | Baixo | Antes da reforma (com o D1) | Sonnet |

**Medido e bom o bastante (não mexer agora):**
- **Converter o documento em código Typst:** 80 a 120 ms num trabalho de 346 páginas e cerca de 200 ms em 1.017 páginas.
- **Montar a lista de referências:** 110 ms na ABNT e 908 ms na APA, no trabalho grande.
- **O Word:** 0,8 s para um trabalho curto e cerca de 10 s para um de uns 300 páginas (1.500 parágrafos). Quase todo o tempo vai para a conta das páginas da biblioteca `docx`, que dá os números certos do sumário sem o Word perguntar "atualizar campos". Como todo TCC da ABNT tem sumário, desligar essa conta não ajudaria. Ela roda num worker (um processo paralelo, que não trava a janela).
- **O Markdown:** 85 ms em 1.500 parágrafos.

---

## 6. O que você não pediu, mas deveria saber

**6.1. O Vancouver não aparece em "Modelo", e quem decidiu isso se perdeu nele.**
- **O que é:** o Vancouver e o IEEE são estilos prontos, escolhidos em "Como citar", e não modelos (decisão 16 do plano, em 06/12/2026). O marco (item 18) pede "o trabalho em Vancouver". O próprio Francisco procurou o Vancouver em "Modelo" e achou que faltava.
- **Por que importa:** quem vai escrever em Vancouver vai procurar onde o Francisco procurou.
- **Prova:** `src/telas/Configuracoes.tsx:352-379` mostra só os modelos `modelos/*.txt`; os estilos estão em `ESTILOS_PRONTOS` (`src/citacoes/estilo-importado.ts:60-63`).
- **O que sugiro:** uma pergunta para a reforma da UX: mostrar o Vancouver e o IEEE em "Modelo" (como "ABNT com Vancouver", por exemplo) ou levar a pessoa a "Como citar" dali. O motor já faz as duas coisas.

**6.2. Duas janelas do Apud gravam uma por cima da outra (é o D4).**
- **O que é:** além do arquivo pela metade, há um risco mais comum.
- **Por que importa:** quem abre o Apud duas vezes (um clique duplo a mais no atalho) e mexe na biblioteca nas duas **perde as obras de uma delas**, porque cada janela grava a biblioteca inteira. O mesmo acontece com o OneDrive sincronizando dois computadores.
- **Prova:** não há trava entre programas (`Cargo.toml` não tem o `single-instance`), e nada confere a data do arquivo antes de gravar.
- **O que sugiro:** a correção do D4.

**6.3. A Prévia mostra links como estão, e o app não tem nenhuma regra de conteúdo (CSP).**
- **O que é:** o `src-tauri/tauri.conf.json:26` tem `"csp": null`. A CSP é uma lista do que a janela pode carregar e rodar; ali não há nenhuma. O Typst põe os links do trabalho no desenho da Prévia, e um link `javascript:` (um link que, ao ser clicado, roda código) chega lá do jeito que está (confirmado no SVG do Typst, o formato de desenho que a Prévia mostra).
- **Por que importa:** na lista de referências comum, o citeproc já neutraliza (põe "https://doi.org/" na frente). Uma referência escrita à mão que veio de um .apud feito por outra pessoa leva o endereço como está.
- **Prova:** lida e em parte confirmada. Não confirmei que o clique roda o código dentro do Apud; por isso está também em Suspeitas (S1).
- **O que sugiro:** aceitar só links `http`, `https` e `mailto` ao montar o Typst, e uma CSP simples. Custo pequeno.

**6.4. Números copiados em texto envelhecem: o próprio prompt desta parte mostra.**
- **O que é:** o prompt diz "o formato está na versão 37"; o código está na **48** (`VERSAO_DO_FORMATO`, `src/documento/modelo.ts:184`).
- **Por que importa:** é o risco que o `CLAUDE.md` já aponta.
- **Prova:** o comentário de `src/word/numeracao.ts:10` cita um teste `numeracao.test.ts` que não existe; a conferência está em `src/word/word.test.ts`.
- **O que sugiro:** só ficar sabendo. Nos prompts novos, apontar para a constante em vez de copiar o número.

**6.5. Testes perto do limite de tempo.**
- **O que é:** cinco testes do Word e do trazer levam de 1 a 2,5 s sozinhos e falharam por passar de 5 s (o limite padrão) com a máquina ocupada.
- **Por que importa:** no GitHub, com uma máquina lenta, eles podem falhar sem defeito nenhum.
- **Prova:** na linha de base, `src/word/abertura.test.ts`, `src/word/notas.test.ts`, `src/word/word.test.ts` e `src/trazer/texto/ida-e-volta.test.ts` falharam; sozinhos, os 58 passaram.
- **O que sugiro:** dar mais tempo a esses arquivos de teste (`testTimeout`). Custo mínimo.

**6.6. Uma decisão que o uso mostrou errada.**
- **O que é:** a pendência "O formulário guarda o que não mostra… De propósito" (`documentos/pendencias.md`, Ver no uso) é a causa do DOI preso. E o próprio código não a cumpre na `publicacao` (D1).
- **Por que importa:** a regra precisa ser revista como um todo. O que for guardado sem aparecer precisa de um jeito de ser visto e apagado.
- **O que sugiro:** rever a regra na parte do D1 (a M9).

---

## 7. Suspeitas (não confirmadas)

- **S1. Clique num link `javascript:` na Prévia.**
  - Pode ser: rodar código dentro do Apud.
  - Faltou: ver o clique rodar no WebView2 (o navegador embutido do Windows), que só existe no Windows. O link chega ao desenho da Prévia (confirmado), e a página não tem CSP.
  - Só aconteceria com um .apud feito de propósito por outra pessoa.
- **S2. O processo paralelo do Typst morrer** (`src/conversor/motor.ts:66-76`).
  - Pode ser: se ele morrer depois de pronto (falta de memória, por exemplo), os pedidos que esperavam nunca terminam, e a abelha da Prévia ou da exportação fica girando para sempre.
  - Faltou: provocar essa morte. Os erros comuns do Typst são tratados.
- **S3. RIS com vídeo** (`src/trazer/bibtex-ris.ts:142-147`).
  - Pode ser: se o citation-js aceitar um registro e o Apud o recusar, a marca "vídeo" passa para a obra seguinte.
  - Faltou: um arquivo RIS que provoque isso.
- **S4. O Markdown e as citações da Abertura** (`src/exportar/do-markdown.ts:11`).
  - Pode ser: `markdownTemCitacoes` só olha o texto, não a Abertura. A escolha entre zip e pasta pode sumir com um .bib no pacote.
  - Faltou: rodar a janela Exportar.
- **S5. Uma tecla perdida ao voltar ao Painel** (`TelaDoTrabalho.tsx`, `voltar`).
  - Pode ser: uma tecla digitada durante a última gravação, antes de a tela fechar, se perde.
  - Faltou: reproduzir; a janela de tempo é mínima.
- **S6. A citação longa que termina em abreviatura** (`src/conversor/elementos.ts`, `pontoDaCitacaoLonga`).
  - Pode ser: "… etc. (Silva, 2019)" perde o ponto da abreviatura.
  - Faltou: um caso de teste.

---

## 8. As causas comuns

- **R1. O formulário da obra não sabe o que é dele.** D1, M9 (o DOI) e a metade do "Mais dados" na tela. O formulário junta "o que mostra" com "o que veio da obra antiga" por regras diferentes para cada pedaço (campos de texto, grupos, chaves fora do formulário).
- **R2. A regra de "mesma obra".** D3, D6, M7. Uma regra frouxa, em três lugares (trazer, abrir um .docx, buscar), e outra estrita na biblioteca.
- **R3. A cópia ligada com revisões.** D2, M8 e, adiante, D4 (a biblioteca gravada inteira por quem grava por último).
- **R4. Gravar e abrir arquivos.** D4, D5, D19, D20, M2, M3, M4. O Rust no fio principal, o temporário de nome fixo, nenhuma trava entre programas, a lista que lê tudo e a gravação que regrava tudo.
- **R5. A citação fora do editor.** D7 e M6. A citação copiada não leva nem o texto montado nem a obra.
- **R6. O texto e o endereço sem limpeza na entrada.** D12, D13, M5.
- **R7. As obras que entram de fora.** D8 e D11. O CSL-JSON do Zotero e o Crossref mapeiam para campos e tipos de antes da 5f.
- **R8. As letras e os nomes nas citações.** D9, D10.
- **R9. O Markdown.** D14, D15, D16.
- **R10. O sumário e o índice.** D17, D18, M1.

---

## 9. Proposta de partes (na ordem)

1. **O formulário da obra** (R1; correção; Opus): D1 e M9, com o teste de "salvar sem mudar nada devolve a mesma obra" para os 24 tipos.
2. **A regra de mesma obra e o trazer** (R2; correção e melhoria; Opus): D3, D6 e M7.
3. **Gravar sem perder** (R4, a parte de dados; correção; Opus): D4 (uma instância só e temporário com nome único), D5, D20 e a cópia `.bak` da M4.
4. **A cópia ligada da biblioteca** (R3; correção agora, melhoria depois; Opus):
   - agora, o D2;
   - depois, decidir a M8 com o Francisco antes da reforma, porque ela muda o que a reforma promete ("cada obra uma vez só").
5. **Copiar e colar a citação** (R5; correção; Sonnet): o D7 agora; a M6 junto com a reforma.
6. **A janela que não para** (R4, a parte de desempenho; melhoria; Sonnet): D19, M2 e o primeiro passo da M3.
7. **As obras que entram de fora** (R7; correção; Opus): D8 e D11.
8. **Citações: letras e nomes** (R8; correção; Opus): D9 e D10.
9. **Limpeza na entrada** (R6; correção e melhoria; Sonnet): D12, D13 e M5. Também os links só `http`, `https` e `mailto` e a CSP (6.3).
10. **O sumário e o índice** (R10; correção e melhoria; Opus): D17, D18 e M1, no mesmo trecho do conversor.
11. **O Markdown** (R9; correção; Sonnet): D14, D15 e D16.
12. **Pequenos de fora** (Sonnet): o tempo dos testes lentos (6.5) e o comentário velho do `numeracao.ts` (6.4).

---

## 10. Problemas de tela vistos de passagem (sem investigar)

- **"Mais dados":** um campo aberto pelo "+" não tem como ser fechado; só esvaziado (`src/telas/FormularioDeReferencia.tsx:236-256`).
- **O DOI** aparece só como texto, "DOI guardado com a obra", sem editar nem apagar (`FormularioDeReferencia.tsx:338`).
- **Trazer obras:** a obra que já está na biblioteca vem desmarcada, sem a escolha "usar a que já está" (`src/telas/TrazerObras.tsx:67,168`).
- **"Modelo" nas configurações:** o Vancouver e o IEEE não aparecem; ficam em "Como citar", em outro lugar (6.1).
- **O Painel:** um único arquivo estragado troca a lista inteira pela mensagem "Não consegui ler a pasta dos trabalhos" (a causa é do motor: D20).

---

## 11. Quantos itens cortei na releitura

Um revisor independente, sem o meu raciocínio, tentou derrubar os 22 defeitos da primeira versão: 12 ficaram de pé, 9 enfraqueceram e 1 caiu. Somando as minhas releituras, **cortei 11 itens** e mudei 6:

**Cortados:**
1. **"O DOI preso" como defeito:** é escolha registrada ("De propósito", `documentos/pendencias.md`, Ver no uso). Virou a melhoria M9.
2. **Renomear trocando só maiúsculas apaga outro trabalho:** acontece só no Linux; o Apud sai só para Windows, e o Mac também não diferencia maiúsculas.
3. **O formulário apaga o "evento":** o evento só existe no tipo evento, que o mostra. Saiu do D1.
4. **O sumário contando os títulos do apêndice:** não se confirmou (no apêndice, o número é o que a pessoa escreveu). Saiu do D17.
5. **Desligar a conta de páginas do Word quando não há sumário:** quase todo TCC tem sumário, então não ganharia nada.
6. **A conversão das versões antigas espalhada em uns 44 testes de versão, e não um passo por versão:** funciona, cada versão tem exemplo e teste; não achei ganho concreto.
7. **As duas constantes de versão iguais** (`VERSAO_DO_ARQUIVO` e `VERSAO_DO_FORMATO`): nenhum ganho concreto.
8. **A numeração dos títulos e o sumário refeitos no Word:** vêm do mesmo lugar (`src/percurso/titulos.ts`); a única regra repetida (`temConteudo`, em `src/percurso/titulos.ts:17` e `src/forma/texto.ts:68`) é igual e pequena.
9. **Um link `javascript:` na lista de referências:** o citeproc põe "https://doi.org/" na frente. Ficou só o caminho da referência escrita à mão (S1).
10. **Uma chave `__proto__` nos ajustes** (`src/arquivos/formato.ts:740`): só com um arquivo mexido à mão, sem efeito visto.
11. **"Ligar o trabalho novo troca os dados trazidos pelos da biblioteca"** como item à parte: é o mesmo caminho do D3.

**Mudados:**
- o D2 desceu de 1 para 2, porque o trabalho A é perguntado de novo;
- o D6 deixou de dizer "duplica" como defeito: duplicar ao marcar é o "trazer assim mesmo" da 5f-2a; o defeito é não haver como ligar;
- o D3 ganhou o caminho mais comum: o .docx com citações do Zotero (`src/telas/Painel.tsx:224`);
- o D4, o D5 e o D13 ganharam o quanto são raros;
- o D10 teve a causa corrigida: é o motor do Apud (`nomesAntesDoEtAl`), e não o citeproc-js.
