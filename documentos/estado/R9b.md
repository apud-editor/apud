# Estado da V2: R9b (citar e obras, W13 a W24)

Modelo: **Opus 5.5** (a parte dizia Sonnet; a coordenação da etapa 9 rodou no Opus, e a W21 mexe no que se exporta e se importa de volta). Etapa 9, as correções do roteiro no Windows: é a segunda das quatro partes (R9a, R9b, R9d e R9c). Feita em 20/12/2026, sem o Francisco: as escolhas estão em "Decidido sem o Francisco", abaixo.

Alguns termos: **partícula** é o "de", "da", "dos" do nome ("SILVA, Maria Lucia Lopes da"); **BibTeX, RIS e CSL-JSON** são os três formatos de arquivo de obras que o Zotero, o Mendeley e outros programas leem; **âncora** é aquilo junto do qual uma peça que flutua se põe (um botão, ou o cursor); **container query** é uma regra de CSS que olha a largura de uma caixa (aqui, a aba Biblioteca), e não a da janela.

## O que mudou

**W13, o ";" só procurava nas obras do trabalho.** Agora procura também na Biblioteca, como o "@", com a mesma marca (a estante) nas obras que vêm de lá; escolher uma a liga ao trabalho e a acrescenta à citação: "(Ferraz, 2024" + ";med" + Enter = "(Ferraz, 2024; Medeiros, 2019)". A regra exigente continua (só o começo do sobrenome do primeiro autor; sem busca, a lista não abre), porque o ";" também é pontuação. Conferido no Chrome. Teste: `src/editor/arroba.test.ts` (W13).

**W14, a lista do "@" ia para a borda esquerda.** Reproduzido no Chrome a 1389 px: com uma obra de título comprido, "@m" punha a lista em x = 8, com 939 px de largura. A causa: a lista pedia a largura do âncora, e o cursor não tem largura; a largura pedida (452) se perdia, a lista crescia até o título mais comprido e, sem caber à direita do cursor, ia para a borda. A cada letra os títulos mudavam, e a lista mudava de lugar; no modo foco, o mesmo. Agora a lista que abre no cursor tem a largura pedida (`src/pecas/useFlutuar.ts`), e o título comprido termina em "…". Vale também para a "/" (272 px, que já cabia) e para o "#" (a referência cruzada), que passou de 340 para 440 px: com 340, o pé das teclas quebrava a linha. Teste: `src/pecas/Menu.test.tsx` (falhava antes).

**W15, "(sem autor)" nas listas.** A lista do "@" (e a do ";") e a aba Biblioteca da coluna Referências mostram a obra sem autor pelo título, com "sem autor" embaixo, como a aba "Neste trabalho" e a tela Biblioteca. Teste: `src/telas/obras-r9b.test.tsx`.

**W16, a ordem do "@silva".** Primeiro as obras cujo primeiro autor começa pelo digitado; depois as de outro autor ("Cunda e Silva"); depois o título; depois o resto. Dentro de cada grupo, as mais citadas primeiro (como antes). A causa do que o Francisco viu: o segundo autor contava como o primeiro, e "Cunda e Silva" era mais citada. Teste: `src/citacoes/ordem-do-arroba.test.ts` (falhava antes).

**W17, a busca da aba Biblioteca.** Buscar ali uma obra que já está no trabalho mostra a obra no fim da lista, com a etiqueta "já neste trabalho" e sem o "Usar". Sem busca, a aba continua só com as que faltam no trabalho. Teste: `src/telas/obras-r9b.test.tsx`.

**W18, o dado que falta leva ao campo.** No formulário da obra, o "[número]" amarelo da referência pronta é um botão: o clique põe o foco no campo daquele dado. A área de clique tem 24 px de altura (medida no Chrome). Teste: `src/telas/obras/campo-que-falta.test.tsx`.

**W19, a conta do Exportar.** As obras "ainda não citadas" (sem citação, sem bloco "Referência da obra" e sem marca) não saem na lista de referências nem em lugar nenhum do que se exporta (conferido no motor, `src/citacoes/motor.ts`). A linha "N obras com dados faltando · Ver" e o filtro do "Ver" contam agora só as que saem: as citadas, as dos blocos e as marcadas "nas referências" ou "consultada" (`obrasQueSaem`, em `src/referencias/faltam.ts`). No trabalho de teste a conta não muda (as oito com dados faltando são citadas). Testes: `src/referencias/faltam.test.ts` e `src/telas/obras-da-gaveta.test.tsx`.

**W20, o botão cortado.** Os botões do cartão de baixo ("Cancelar", "Usar neste trabalho", "Citar") não encolhem mais; quem cede é a contagem ("2 obras escolhidas"), que quebra a linha. Reproduzido no Chrome a 1000 px ("sar neste trabalh").

**W21, os nomes com partícula no BibTeX e no RIS.** O BibTeX e o RIS perdiam a partícula do fim dos prenomes ("Silva, Maria Lucia Lopes da" saía "Silva, Maria Lucia Lopes"): a biblioteca que escreve os dois formatos (citation-js) ignora o campo do CSL em que o Apud a põe. E o BibTeX lia de volta o sobrenome com partícula na frente como partícula: "de Castro, Ana" voltava "Castro, Ana de"; "Van der Berg, Jan", "Berg, Jan Van der". Agora a partícula vai no fim dos prenomes, como o Apud a guarda e como o Zotero a escreve, e no BibTeX o sobrenome de mais de uma palavra vai entre chaves (`{de Castro}`, `{Souza Santos}`), o jeito do BibTeX de dizer "isto é um sobrenome só". O CSL-JSON já ia e voltava certo (com e sem a cópia do Apud). Conferido com 14 nomes (partícula depois dos prenomes, antes do sobrenome, nome composto, hífen, apóstrofo, os dois juntos), no autor, nos organizadores e nos tradutores, nos três formatos: nenhum nome muda. **O formato da biblioteca não muda.** O `.bib` do pacote do Markdown para o Pandoc usa o mesmo caminho: no gabarito, "Freitas, Lucas Moreira" passou a "Freitas, Lucas Moreira de" (o nome certo; a única linha que mudou). Teste: `src/trazer/nomes-ida-e-volta.test.ts` (o BibTeX e o RIS falhavam antes).

**W22, o que o marcado faz em "Importar obras".** Na obra marcada que já está na biblioteca, a etiqueta diz o que vai acontecer: "já está na biblioteca: usa a mesma" (entra no trabalho ligada à da biblioteca) ou, depois de "Importar como obra nova", "já está na biblioteca: entra como nova". Desmarcada, continua "já está na biblioteca". Testes: `src/telas/trazer-ligar.test.tsx` e `src/telas/trazer-pdfs.test.tsx`.

**W23, o cartão aberto fora da vista.** Ao abrir uma obra no fim da lista, a coluna rola só o que falta para ela caber (de novo quando a referência chega, porque ela aumenta o cartão); se o cartão for mais alto que a coluna, o alto dele fica à vista. Rola só a área da lista (a moldura não rola). Conferido no Chrome: a última obra aberta termina em y = 833, dentro da área (que vai até 838). Teste: `src/telas/obras-r9b.test.tsx`.

**W24, o campo de busca estreito.** Na aba Biblioteca com até 420 px (a coluna a 1000 px e, no Windows, a 1389 px), "Selecionar" fica só com o ícone, como na aba "Neste trabalho" a 1000 px, e a dica do campo cabe inteira. Reproduzido no Chrome a 1000 px ("Buscar por autor ou …").

**PDF, Word e o formato do `.apud`, da biblioteca e do `.apudmodelo` não mudam.** O Markdown muda só no `.bib` do pacote para o Pandoc (o nome com partícula, W21).

## Decidido sem o Francisco
- **W14, a largura da lista que abre no cursor.** Opções: (a) valer a largura que cada lista pede (452 no "@", 272 na "/", 340 no "#"); (b) deixar crescer com o conteúdo e só prender a posição; (c) uma largura máxima. Escolhi (a): é o que a ficha e a R6i pediam, e uma lista de largura fixa não muda de lugar ao filtrar. O ponto fraco: o título comprido termina em "…" (o resto está na obra marcada, no pé); o "#" passou a 440 para o pé das teclas caber numa linha.
- **W17, como dizer que a obra já está no trabalho.** Opções: (a) a obra na lista, com a etiqueta "já neste trabalho"; (b) uma linha "1 obra com essa busca já está neste trabalho"; (c) levar à aba "Neste trabalho". Escolhi (a), só quando há busca: a pessoa vê a obra que procurou e sabe na hora por que não tem "Usar". O ponto fraco: mistura na lista uma obra que não se usa; por isso ela vem no fim, sem botão e sem a escolha.
- **W18, o trecho amarelo como botão.** O clique leva ao campo e põe o foco nele; a dica do mouse diz "Ir ao campo". Ao passar o mouse, o trecho ganha um sublinhado.
- **W19, o que conta como "sai no que se exporta".** A citada (no texto, nas notas, nas figuras), a de um bloco "Referência da obra" e a marcada "nas referências" ou "consultada" (a consultada sai numa lista à parte, quando o modelo pede). A "ainda não citada" não sai em lugar nenhum e não conta.
- **W20, o que cede no cartão de baixo.** A contagem quebra a linha; os botões ficam inteiros. Encurtar o botão ("Usar") esconderia o que ele faz.
- **W21, onde vai a partícula no BibTeX.** Opções: (a) no fim dos prenomes, "Silva, Maria Lucia Lopes da"; (b) antes do sobrenome, "da Silva, Maria Lucia Lopes" (o "von" do BibTeX). Escolhi (a): é como o Apud guarda o nome, como o Zotero o escreve e como a ABNT o mostra; com (b), o Zotero leria o sobrenome como "da Silva" e poria a obra na letra D. As duas voltam iguais ao Apud. O sobrenome de mais de uma palavra vai entre chaves, que todos os leitores de BibTeX entendem.
- **W22, onde dizer o que o marcado faz.** Na etiqueta da obra marcada, e não numa frase: "usa a mesma" ou "entra como nova", trocando junto com o botão "Importar como obra nova" / "Usar a que já está".
- **W24, o que sai da linha da busca.** Opções: (a) o "Selecionar" só com o ícone na aba estreita; (b) o campo numa linha só dele; (c) uma dica mais curta. Escolhi (a): é o que a aba "Neste trabalho" já faz a 1000 px, e não gasta uma linha da coluna. O nome continua para o leitor de tela.
- **Normas:** nenhuma escolha de norma nesta parte.

## O que não entrou
- **Juntar obras repetidas na Biblioteca** (a lista do "@" mostra a mesma obra várias vezes): fica para depois dos colegas, como o prompt manda.
- O nome pelo qual a pessoa é conhecida (`nomeConhecido`) não tem lugar no BibTeX nem no RIS: só o CSL-JSON (pela cópia do Apud) o leva e traz. Não é um nome que se perde da referência: o nome inteiro vai e volta.

## Testado daqui
- `npm run conferir-tudo` (o build, os modelos, os testes, os gabaritos de PDF, Word e Markdown, o documento de prova, o PDF de exemplo e os artigos).
- No Chrome (Playwright), com o trabalho de teste e um segundo trabalho para as obras irem para a Biblioteca: a lista do "@" filtrada e no modo foco, o "@silva", o "@gui" (sem autor), o ";med", a aba Biblioteca, o "Selecionar" com duas obras, a busca por uma obra do trabalho, a última obra aberta, o formulário "Editar obra" e a janela Exportar, a 1400 e a 1000 px, nos dois temas; o ";med" + Enter, o clique no "[número]" e a rolagem da coluna, cada um conferido no Chrome; sem erros no console.
- **A conferência das vizinhas:** a lista da "/", a da "/" filtrada, a do "#" e a aba "Neste trabalho" com "Selecionar", antes e depois, a 1400 e a 1000 px, claro e escuro (o escuro com movimento reduzido). A "/" e a aba "Neste trabalho" ficaram iguais; o "#" ficou com a largura pedida, e o pé das teclas quebrava a linha com 340 px: passou a 440.
- A área de clique do "[dado que falta]": 24 px de altura, medida no Chrome.

## Fotos
Em `/mnt/project-files/R9b-fotos/`: `antes/` (o `main` do PR #249) e `depois/`, com o nome da linha W em cada foto (`w14-arroba-filtrado`, `w14-foco-arroba`, `w16-arroba-silva`, `w15-arroba-sem-autor`, `w13-ponto-e-virgula`, `w15-aba-biblioteca`, `w20-selecionar`, `w17-busca-no-trabalho`, `w23-obra-do-fim`, `w18-editar-obra`, `w19-exportar`), a 1400 e a 1000 px, claro e escuro; e `vizinhas/` (`antes-` e `depois-`: a "/", a "/" filtrada, o "#" e a aba "Neste trabalho").

## A conferir no Windows
Antes, faça uma cópia da pasta Documentos › Apud.
1. Num texto, cite uma obra com o "@" e, logo depois do ")", digite ";" e o começo do sobrenome de uma obra que está só na Biblioteca: a lista abre, com a marca da estante; Enter acrescenta a obra à mesma citação, e ela aparece em "Neste trabalho".
2. Digite "@" e algumas letras, devagar, e depois faça o mesmo no modo foco (Alt+M): a lista fica junto do cursor, sem pular para a borda da janela.
3. "@silva": primeiro as obras em que Silva é o primeiro autor.
4. Coluna Referências › Biblioteca: a obra sem autor aparece pelo título; buscar uma obra que já está no trabalho a mostra com "já neste trabalho"; a dica do campo de busca aparece inteira; "Selecionar", duas obras: "Usar neste trabalho" inteiro.
5. Abrir a última obra da lista "Neste trabalho": a coluna rola até os botões dela aparecerem.
6. "Editar obra" de uma obra com dado faltando: clicar no trecho amarelo da referência leva ao campo.
7. Coluna Referências › ⋯ › "Exportar…" em BibTeX, com uma obra de autor "SILVA, Maria Lucia Lopes da"; abrir o `.bib` no Bloco de Notas: `author = {Silva, Maria Lucia Lopes da}`. Importar o arquivo de volta (numa pasta de teste, ou num trabalho novo): o nome volta igual. Se puder, importar o `.bib` também no Zotero e ver o nome lá.
8. Importar obras com uma que já está na biblioteca: a etiqueta diz "já está na biblioteca: usa a mesma".
