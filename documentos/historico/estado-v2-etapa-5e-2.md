# Estado da V2: 5e-2 (a biblioteca nas telas)

Continuação de claude/estado-v2-etapa-5-parte-4.md (que registra a 5e-1 e as escolhas do Francisco). Esta nota registra só a 5e-2; quando a 5e acabar, os dois se juntam.

## Escolhas do Francisco (02/12/2026, no começo das telas)
- Três PRs: 5e-2 (telas da biblioteca), 5e-3 (formulário), 5e-4 (gaveta e o resto).
- A biblioteca aparece **numa aba separada** da gaveta; o "@" continua **só com as obras do trabalho**.
- "As obras mudaram" é uma janela **igual à de "o modelo mudou"**.
- Sinal de campo vazio no formulário: **A, faixa fina âmbar na lateral** (5e-3).
- Referência pronta: **fixa no pé do formulário** (5e-3). Cartão ao passar o mouse: **pequeno**. "Novo capítulo deste livro": **na gaveta, no próprio livro** (5e-4).

## 5e-2: o que entrou (PR #99, aguardando o "sim" do Francisco)
- **Gaveta com duas abas** quando o trabalho tem biblioteca: "Neste trabalho" e "Biblioteca" (setas do teclado trocam de aba). O documento de exemplo do Editor de modelo continua com a gaveta de antes (sem abas).
- **Aba Biblioteca** (src/telas/BibliotecaNaGaveta.tsx): busca por autor ou título (`buscarNaBiblioteca`), as obras que o trabalho ainda não tem, "usada em …" (`usadaEm` com os trabalhos da pasta, lidos uma vez ao abrir a aba; o trabalho aberto entra com o que está na tela), botão "Usar neste trabalho" (`trazerParaOTrabalho`; a obra entra ligada à da biblioteca e o PDF se refaz). Textos para biblioteca vazia, "todas já estão neste trabalho" e "nenhuma obra com essa busca".
- **Biblioteca indisponível** (arquivo estragado ou de Apud mais novo): a aba diz o motivo, que os trabalhos seguem como sempre, e oferece "Refazer a biblioteca a partir dos trabalhos". Pergunta antes (sem o vermelho de apagar: nada se perde), guarda o arquivo de antes com outro nome ("Biblioteca (estragada).apudbiblioteca", "(estragada 2)"…) e refaz com as obras dos trabalhos.
- **Gravação que falha** (disco cheio): uma linha no alto da gaveta, "O disco está cheio. O Apud tenta de novo na próxima mudança."
- **Faixa e janela "as obras mudaram na biblioteca"** (JanelaAsObrasMudaram.tsx, obras-mudaram.ts): faixa "1 obra deste trabalho mudou na biblioteca." com "Ver o que mudou"; janela com uma linha por obra (campo: antes → depois, até 5 campos e "e mais N"), tudo marcado de início; botões "Agora não", "Manter as deste trabalho", "Atualizar as marcadas"; aviso depois ("A obra foi atualizada…", "2 de 3 obras foram atualizadas…"). Usa `decidirAsMudancas`; a ligação vai para o arquivo na próxima gravação.
- **Editar ou apagar uma obra no trabalho enquanto a mudança da biblioteca espera**: a edição vale (a obra sai da lista de perguntas).
- **Por dentro, para o Rust:** comando novo `guardar_biblioteca_estragada` (src-tauri/arquivos: `guardar_biblioteca_estragada`, copia os bytes sem sobrescrever, "(estragada N)" até 999, teste novo; cargo test do módulo com **18**). A linha nova do comando foi conferida num programa pequeno com `rustc`; a verificação "windows" do PR compila de verdade.
- **Na loja da biblioteca** (guardada.ts): `estado()` (nulo, pronta ou indisponível com o motivo), `refazer(trabalhos)` (devolve onde a cópia ficou; se a cópia falha, nada muda) e aviso aos ouvintes quando uma gravação falha ou volta a dar certo. `carregar()` devolve o estado de agora.
- **Leitura dos trabalhos** (src/biblioteca/dos-trabalhos.ts): `lerOsTrabalhosDaPasta` e `comOTrabalhoAberto`.
- Esperas novas ("Lendo os trabalhos", "Refazendo a biblioteca") com a abelha das palavrinhas, registradas em src/marca/abelha.test.ts.

## Números (no PR #99)
- **2146 testes** (145 arquivos); gabarito do código: **53 casos** iguais; `vite build` e os dois `tsc` ok; cargo test do módulo dos arquivos **18**.
- Chrome real (Playwright): faixa, janela, gaveta com as duas abas, busca, "Usar neste trabalho", decisão pela janela, biblioteca indisponível e "Refazer"; claro e escuro, 1400 e 1000 px, "reduzir movimento" ligado e desligado; **sem erros no console**.
- Ajustes que a conferência no Chrome pediu: a pergunta de refazer saiu do vermelho de apagar; o motivo do erro vem sem repetir "a biblioteca não abriu".

## Deixado (para a 5e-3/5e-4 ou fora)
- O "@" **não** busca na biblioteca (escolha do Francisco).
- Apagar uma obra da biblioteca continua sem tela (os trabalhos guardam as cópias).
- Juntar obras repetidas (Z6) e completar enquanto digita (Z8) ficaram de fora.
- Se uma obra é editada no trabalho enquanto a mudança da biblioteca espera, a edição do trabalho sobrescreve a da biblioteca (decisão: quem mexeu por último decide).

## A conferir no Windows pelo Francisco (5e-2)
- Abrir um trabalho que usa uma obra corrigida em outro trabalho: aparece a faixa; "Ver o que mudou" mostra o antes e o depois; "Atualizar as marcadas" muda a obra e o PDF.
- Gaveta › aba Biblioteca: buscar uma obra de outro trabalho e usar; ela entra na lista "Neste trabalho".
- (Se quiser) estragar o arquivo Biblioteca.apudbiblioteca num editor de texto e abrir o Apud: a aba Biblioteca avisa, os trabalhos abrem normais, e "Refazer a biblioteca" guarda o arquivo de antes ao lado e cria um novo.
- Continuam valendo as conferências pendentes da 5e-1 (arquivo em Documentos\Apud sem aparecer como trabalho; trabalho antigo com a mesma Prévia/PDF).
