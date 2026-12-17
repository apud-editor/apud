# Estado da V2: R6h (as Preferências e a tela Modelos)

Modelo: o prompt pede **Opus** (trocar a pasta dos trabalhos move os arquivos da pessoa), e a sessão rodou no Opus 5.5. Trilha B da etapa 6, depois da R6g. **A trilha B acabou.** Quando as trilhas A e B estiverem no `main`, começam juntas a R6i e a R6k.

## O que mudou
As Preferências, a tela Modelos e o ⋯ de um trabalho foram refeitos com as peças de `src/pecas/` e o estilo novo em `src/estilo/preferencias.css` e `src/estilo/modelos.css` (dois arquivos de `TELAS_REFEITAS`, antes dos da R6d, que precisam ficar no fim do índice). O código está em `src/telas/preferencias/` e `src/telas/modelos/`.

1. **A janela Preferências** (600 px; M-44) abre pelo ícone do canto da barra do alto (no lugar da janelinha provisória da R6f) e, dentro de um trabalho, por Arquivo › "Preferências…" (Ctrl+Shift+,). Os assuntos têm ícone e título, e as linhas ficam sem caixa, como a janela de configurações: **Aparência** (o tema: Claro, Escuro, Sistema), **Escrever** (o corretor ortográfico e "Prévia atualiza sozinha", em interruptores), **Arquivos** (a pasta dos trabalhos, com "Mostrar na pasta" e "Trocar…", só no programa instalado) e **Obras** (o e-mail para o Crossref, com um "?" no lugar da frase; grava ao sair do campo ou com Enter). No pé, "Sobre o Apud" à esquerda e "Fechar".
2. **O menu Arquivo do editor** perdeu o tema e o corretor (agora moram nas Preferências) e ganhou "Preferências…", embaixo de "Configurações do trabalho…".
3. **"Prévia atualiza sozinha"** continua também no alto da Prévia; os dois lugares andam juntos (mudar um muda o outro na hora).
4. **Trocar a pasta dos trabalhos** (pendência 11; escolha do Francisco de 16/12: sempre leva tudo). "Trocar…" abre a janela do Windows para escolher a pasta. Antes de mexer em qualquer coisa, a janela "Trocar a pasta dos trabalhos" mostra De e Para e o que vai ("3 trabalhos, 1 pasta e os Arquivos do Apud (a biblioteca e os modelos)"), diz o que acontece ("Cada arquivo é copiado e conferido; só então sai da pasta antiga. Se algo der errado no meio, nada sai da pasta antiga, e ela continua valendo.") e lista o que fica (os arquivos soltos que não são trabalhos, como um PDF exportado: não são do Apud, como na mudança da R3g-3). Se a pasta escolhida já tem itens com os mesmos nomes, a troca não começa: a janela diz quais e oferece "Escolher outra pasta…". Durante a troca, o carregando grande, com o arquivo da vez ("Levando “Relato.apud” (3 de 10)"); a janela não tem ✕ (não dá para parar no meio). No fim, o aviso "A pasta dos trabalhos agora é D:\…", e a tela Trabalhos lê a pasta nova. Se falhar: "Não troquei a pasta." com o motivo, e a pasta antiga continua valendo, com tudo dentro.
   - **Por dentro** (`src-tauri/arquivos/src/troca.rs`): tudo é copiado para uma pasta de espera dentro da pasta nova; cada arquivo é gravado inteiro e lido de volta, byte a byte. Só com tudo conferido os itens passam para o lugar, a escolha da pasta nova é guardada (no arquivo "Pasta dos trabalhos.txt" da pasta de configuração do programa, fora da pasta dos trabalhos) e, por fim, cada arquivo antigo sai depois de o Apud ver que a nova tem um igual. Um que não sai (preso pelo OneDrive, ou que mudou no meio) fica também na antiga, e o aviso diz. A troca roda na fila dos pedidos de arquivo, então um trabalho aberto não grava no meio dela; dentro de um trabalho, o Apud salva o texto antes de começar.
   - **A pasta nova serve** se estiver vazia ou for uma pasta de trabalhos do Apud sem nomes repetidos (a de sempre, Documentos\Apud, também, para dar para voltar). Não serve uma pasta com outros arquivos, a mesma de agora, nem uma dentro da outra.
5. **O ⋯ de um trabalho** (pendência 27) ficou: Mostrar na pasta · Exportar… · Renomear… · Duplicar · Mover para… · Apagar (em vermelho). "Mostrar na pasta" abre o Explorador com o arquivo marcado (só no programa instalado). **"Exportar…" exporta sem abrir o trabalho no editor:** o Apud lê o trabalho por dentro (o carregando pequeno, "Abrindo o trabalho", se demorar) e abre a mesma janela Exportar da R6g; o arquivo sai igual ao exportado de dentro do trabalho (os dois usam o mesmo caminho, `src/exportar/exportar-trabalho.ts`), e a lembrança da última exportação (`apud:exportar-lembrancas`) vale. Ao fechar, o foco volta ao ⋯.
6. **A tela Modelos** (M-65, M-66) virou a mesma lista da tela Trabalhos e da Biblioteca: "Seus modelos" primeiro e "Do Apud" embaixo, com as colunas Nome, Vem de, Estilo de citação e Usado em (como ligação, que abre a lista dos trabalhos que usam o modelo) e o ⋯. Sem as frases de explicação de antes. **"Novo modelo"** abre o Editor de modelo direto, a partir da ABNT, sem a janela do nome e sem o "Em branco". O clique num modelo seu abre o Editor; num do Apud, um modelo novo que vem dele. Um arquivo que não abre fica na lista com a etiqueta "Não abre", e o clique diz o porquê.
   - O ⋯ de um modelo seu: Novo trabalho com este modelo, Editar… (Enter), Duplicar, Renomear… (F2), Exportar…, Apagar… (Delete, em vermelho). O de um modelo do Apud: Novo trabalho com este modelo, Novo modelo a partir deste….
   - **Apagar um modelo** usa a confirmação de perda: "Apagar o modelo “X”?", quantos trabalhos o usam (e que eles continuam iguais, com a cópia), os modelos que vêm dele, "Não dá para desfazer." e o botão vermelho "Apagar o modelo"; o foco começa em "Cancelar".
   - **Duplicar** não pergunta o nome (como na tela Trabalhos): a cópia ganha "(cópia)", e o aviso traz "Desfazer".
   - **Teclado:** cada lista é uma parada do Tab; as setas, Home e End andam; Enter abre; a tecla de menu (ou Shift+F10) abre o ⋯; F2 renomeia; Delete apaga.
   - **Importar…** (ou arrastar o arquivo para a tela) abre a janela de importar modelo, refeita com as peças (pendência 28): o arquivo, o que entra, e, quando a pessoa já tem o modelo numa revisão mais velha, a escolha entre "Atualizar o meu" e "Guardar o recebido como cópia". Quando nada muda, só "Fechar".
7. **"Modelo mudou"** (M-67): na lista dos trabalhos, a etiqueta cinza da R6f é a que vale; o selo azul "Modelo novo" de antes saiu do estilo. Na tela do trabalho, é da R6k.

## Decisões do Francisco nesta parte
1. **Pendência 26 (17/12/2026):** fica como está. Toda exportação abre o "Salvar como" do Windows, começando na pasta da última exportação. Não se faz o "Salvar" sem a janela. Registrado na seção 3.5 de `reforma-decisoes-ux.md`.
2. **O ⋯ do trabalho (pendência 27):** a ordem acima. "Abrir" saiu do ⋯ (o clique no cartão abre).
3. **"Travar as obras" no ⋯ (17/12/2026, no cartão de decisão):** entra junto com "Destravar as obras…", na R6j. Hoje não existe nenhuma ação de travar na tela; um "Travar" sozinho, sem o "Destravar", prenderia a pessoa.
4. **A janela de importar modelo** é desta parte; as listas da conferência (`ConferenciaDoTexto.tsx`) ficam para a R6m.

## O que a sessão decidiu (para o Francisco aprovar)
- **Os ícones dos assuntos das Preferências** (o CLAUDE.md manda perguntar): Aparência com a lua (`half-moon`), Escrever com o lápis (`edit-pencil`), Arquivos com a pasta (`folder`), Obras com o livro das Referências (`book`), e "Sobre o Apud" com o `info-circle`. As opções estão na foto `icones-das-preferencias.png`. A lua entrou no `src/pecas/tracos.ts`.
- **O assunto "Escrever"** (o corretor e a Prévia) não estava no desenho (Aparência, Arquivos, Obras e "Sobre o Apud"): o prompt pede "as outras preferências do programa", e as duas eram do menu e da Prévia. Fica entre Aparência e Arquivos.
- **"Sobre o Apud" no pé da janela,** à esquerda, como botão quieto (o desenho o punha como um assunto).
- **"Novo modelo a partir deste…" só nos modelos do Apud:** num modelo seu, o mesmo se faz com Duplicar e Editar…, como no ⋯ desenhado.
- **`Janela` ganhou `semFechar`** (sem o ✕, e o Esc não faz nada), só para a espera da troca, que não dá para interromper. É uma opção da peça, não uma peça nova (anotado em `sistema-de-design.md`).

## O que a sessão decidiu sozinha (pequenos ajustes)
- As colunas da lista dos modelos: 260, 200 e 120 px (Vem de, Estilo de citação, Usado em); abaixo de 1180 px de largura, 190, 170 e 104. O texto que não cabe acaba em "…", com o texto inteiro ao passar o mouse.
- O nome do interruptor fica alinhado aos nomes das outras linhas (o interruptor tem uma folga própria por dentro).
- O caminho da pasta dos trabalhos aparece em `texto-2`, à direita, com os botões embaixo.

## Erros corrigidos, cada um com o teste
- **Os títulos das colunas da lista dos modelos saíam trocados** ("Usado em" ia para a primeira coluna). Achado nas fotos, antes de mostrar: na cabeça, a coluna "Usado em" tinha a linha presa e a coluna solta (`tela-modelos.test.tsx`, "na cabeça da lista…").
- **Os testes da troca deixavam pastas em `/tmp`**: agora cada pasta de teste sai do disco quando o teste acaba, mesmo se ele falhar.

## Os testes
- `src/telas/preferencias/preferencias.test.tsx` (18): o que a janela mostra no navegador e no programa, o tema, o corretor e a Prévia gravados e avisados, o e-mail que já existia aparece e é gravado, "Sobre o Apud", Trocar… (escolher, cancelar, a janela de antes, os nomes repetidos, a troca com o andamento, a falha, o foco que volta).
- `src/telas/modelos/tela-modelos.test.tsx` (15): as duas listas, as colunas, sem "Em branco", o vazio, "Novo modelo", o clique, os dois ⋯ na ordem (o Apagar em vermelho), o teclado e o foco que volta, Delete com a confirmação (foco em Cancelar), apagar, Duplicar com "Desfazer", F2, o arquivo que não abre, a cabeça da lista.
- `src/telas/modelos/janela-de-importar-modelo.test.tsx` (4; os três de antes, de `mandar-e-importar.test.tsx`, mais o erro ao gravar), `src/modelos/lista-dos-modelos.test.ts` (3).
- `src/telas/trabalhos/TelaTrabalhos.test.tsx`: a ordem do ⋯ (com e sem o programa), o teclado, "Mostrar na pasta" com o caminho certo, "Exportar…" sem abrir (com a lembrança gravada e o foco de volta ao ⋯), "Exportar…" desligado num trabalho que não abre.
- `src/telas/menus.test.ts`, `menu-exibir.test.tsx`, `atalhos.test.ts` (Ctrl+Shift+,), `src/pecas/Janela.test.tsx` (`semFechar`), `src/arquivos/janelas-do-windows-sobre-o-apud.test.ts` (a oitava janela do Windows: escolher a pasta).
- Rust (`src-tauri/arquivos`, 14 novos): o caminho feliz, a falha no meio da cópia, a cópia diferente do original, a escolha que não grava, o nome repetido, a pasta nova que serve e a que não serve, uma dentro da outra, o trabalho aberto, o arquivo que mudou depois da cópia, a tentativa interrompida, o atalho na pasta, a escolha guardada e voltar para a pasta de antes. Os comandos do programa (`escolher_pasta_nova`, `conferir_pasta_nova`, `trocar_pasta_dos_trabalhos`) passaram no `cargo check`.
- Saíram: `galeria.test.tsx` (a galeria saiu; o que valia passou para `tela-modelos.test.tsx`), os testes de `JanelaDoNovoModelo` (`novo-modelo-com-estilo.test.tsx`; a escolha do estilo continua testada) e de `JanelaDeApagar`. Atualizados: `abelha.test.ts` (as esperas novas e as que mudaram de arquivo), `contraste.test.ts` (o "Usado em" em `destaque` sobre `hover-linha`), `estilo-das-pecas.test.ts`.

## Conferido no Chrome
Nos dois temas, a 1400 e a 1000 px, sem erros no console, e com movimento reduzido (a 1400 no claro e a 1000 no escuro): as Preferências (no navegador e como no programa instalado), a troca (a janela de antes, os nomes repetidos, o carregando, o fim e a falha, com uma troca de mentira ligada só para as fotos), o ⋯ do trabalho, Exportar… sem abrir, a tela Modelos (em cima e embaixo), os dois ⋯ de modelo, apagar, "Usado em", arrastar um modelo e a janela de importar, "Novo modelo" no Editor de modelo, e o menu Arquivo do editor com "Preferências…". As fotos estão na conversa do projeto (pasta R6h-fotos), não no PR. **Comparação com o `main`, pixel a pixel:** a tela Trabalhos (prévias e lista), a Biblioteca, o editor e a janela Exportar de dentro do trabalho, nos dois temas: **nenhuma diferença** além das horas ("hoje, 17:19" × "17:20").

## O estilo que saiu
- `trabalhos.css`: as seis regras `.tt-preferencias*` (a janelinha provisória da R6f).
- `modelos-importar-exportar.css`: `.selo-novo`, `.galeria`, `.gl-solta`, `.janela-de-importar` e `.im-*`.
- `painel-trabalhos-e-modelos.css`: os cartões da galeria (`.gl-secao` a `.gl-bases`). Ficaram as regras que outras telas ainda usam (`.janela-do-nome`, `.modelos-da-pessoa`, `.ms-*`, e as `.gl-estilo*` e `.gl-achado*` da escolha do estilo, em `modelos-importar-exportar.css`, que o Editor de modelo usa).
- Saíram os arquivos `Galeria.tsx`, `JanelaDeImportar.tsx` e `JanelaDoNovoModelo.tsx` (a escolha do estilo, que o Editor de modelo usa, passou para `EscolhaDoEstilo.tsx`).

## As variáveis de antes da reforma (para a R6n)
Ficou sem uso por causa desta parte: `--papel-linha` (a página pequena dos cartões da galeria). As sem uso, que já eram assim: `--canto-16`, `--erro-citacao`, `--erro-citacao-texto`, `--erro-realce`, `--letra-15-5`, `--letra-19`, `--letra-22`.

## O que ficou (em `pendencias.md`)
- O campo do e-mail para o Crossref no formulário da obra ("Buscar pelo DOI") continua até a R6j; os dois gravam no mesmo lugar.
- "Travar as obras" no ⋯ do trabalho: R6j, com o "Destravar".
- A `Janela` sem o ✕ na galeria das peças: R6n.

## A conferir no Windows
**Antes de começar, faça uma cópia da pasta Documentos\Apud num lugar à parte** (copiar e colar a pasta inteira, por exemplo na Área de Trabalho). Use trabalhos de teste.
1. **Trocar a pasta:** crie uma pasta nova e vazia (por exemplo, D:\Teste Apud ou Documentos\Apud novo). Abra o Apud, clique no ícone das Preferências (no canto de cima, à direita) e, em "Pasta dos trabalhos", aperte "Trocar…". Escolha a pasta nova. A janela deve mostrar De e Para e quantos trabalhos e pastas vão. Aperte "Trocar a pasta": aparece o carregando, com o nome de cada arquivo, e depois o aviso "A pasta dos trabalhos agora é …".
2. **Conferir a pasta nova:** no Explorador, a pasta nova tem os trabalhos, as pastas e a subpasta "Arquivos do Apud"; a pasta antiga ficou sem eles (só os PDFs e outros arquivos que não são trabalhos ficam lá).
3. **Abrir um trabalho de lá:** na tela Trabalhos, abra um trabalho, escreva uma frase e volte. Feche e abra o Apud: ele continua na pasta nova, com a frase.
4. **A biblioteca e os modelos:** na aba Biblioteca, as obras estão lá; na aba Modelos, os seus modelos estão lá.
5. **Voltar para a pasta de antes:** Preferências › "Trocar…" › escolha Documentos\Apud. Tudo volta. Abra um trabalho para conferir.
6. **Mostrar na pasta e Exportar… no ⋯ do trabalho:** "Mostrar na pasta" abre o Explorador com o arquivo marcado; "Exportar…" abre a janela Exportar sem abrir o trabalho, e o PDF sai igual ao exportado de dentro do trabalho.
7. **Preferências dentro de um trabalho:** Arquivo › "Preferências…" (ou Ctrl+Shift+,) abre a mesma janela; trocar o tema muda na hora.
8. **Se algo der errado** na troca: anote a frase do aviso. A pasta antiga deve continuar valendo, com tudo dentro; se faltar alguma coisa, a cópia do começo está lá.
