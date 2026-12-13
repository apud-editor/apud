# Estado da V2: R2a (o diagnóstico: começar, escrever, citar e montar a Abertura)

Modelo: **Opus**. É a primeira parte da etapa 2 da reforma de UX e UI (o diagnóstico), na rodada 1, junto com a R2b. A R2c, na rodada 2, junta as duas.

**Nenhuma linha de código mudou.** Nada em `src/`, `src-tauri/`, `modelos/` ou `testes/`, e nenhuma dependência nova. O PDF, o Word, o Markdown e o formato dos arquivos ficam como estavam. A parte só olhou, mediu e leu o código.

**Algumas palavras usadas aqui:**
- **Prévia do navegador:** o Apud rodando no Chrome (`npm run dev`), com os trabalhos guardados na memória do navegador em vez da pasta Documentos. É o mesmo app, sem as janelas do Windows.
- **Playwright:** um programa que controla um Chrome de verdade (clica, digita, tira fotos), usado aqui para percorrer as telas.
- **axe-core:** um programa livre que confere uma página contra as regras de acessibilidade (WCAG 2.2) e lista o que falha.
- **Foco:** o lugar da tela que recebe o que se digita.

## O que entrou
- `documentos/diagnostico/R2a-comecar-escrever-citar-abertura.md` (novo): o relatório, com os quatro caminhos, os 31 problemas (R2a-1 a R2a-31), as seis causas que se repetem (C1 a C6), as tarefas T1 a T4 medidas, os 13 achados de acessibilidade (R2a-A1 a R2a-A13), a tabela das 46 peças desses caminhos e 13 perguntas para a etapa 3. Sem soluções desenhadas.
- `documentos/diagnostico/fotos/R2a/` (nova): as 66 fotos que o relatório cita, e só elas.
- `documentos/plano-v2.md`: no item 17, a etapa 2 (R2), com as três partes e a R2a feita; no item 18, o marco feito (o resumo da conferência no Word).
- `documentos/pendencias.md` e `documentos/pendencias-resolvidas.md`: o item 54 ("O Word e o PDF dos trabalhos, da R0d-5") passou para as resolvidas, com a data de 13/12/2026. Os problemas do diagnóstico **não** entraram nas pendências.
- `documentos/LEIA-ME.md`: a pasta `diagnostico/` na tabela.

## Como foi feito
- A prévia do navegador num Chromium controlado pelo Playwright, a 1400 × 900 e a 1000 × 800, nos temas Claro e Escuro. O Playwright e o axe-core ficaram numa pasta temporária, fora do projeto.
- Só trabalhos de teste: os três de `testes/artigos/`, um trabalho criado na sessão ("A escuta nas ruas", autora inventada) e um criado a partir de `testes/docx/zotero.docx`. Nenhum trabalho do Francisco aparece nas fotos.
- A rede da sessão não alcança o Crossref: a resposta do DOI foi simulada com o exemplo do repositório (`src/referencias/crossref-exemplos/artigo.json`).
- A leitura do código das peças (onde cada janela, janelinha, menu e barra abre, fecha, rola e põe o foco) foi feita por um agente só de leitura e conferida por mim nos pontos que o relatório usa (o menu "Adicionar à abertura" sem altura máxima, o foco de "trabalho novo" que nunca roda, as duas regras do texto-guia, o nome das referências da lista, o clique fora da janelinha da citação que grava).

## O que mais pesa (o que proponho como "alto")
- **Depois de criar ou abrir um trabalho, o cursor não está no texto** (R2a-3): digitar não escreve nada.
- **O "@" não procura na biblioteca** (R2a-19): num trabalho novo, diz "Você ainda não cadastrou nenhuma obra" com 55 obras na biblioteca, e leva a cadastrar de novo.
- **Autores com o mesmo sobrenome** (R2a-17, N3) e **várias obras** (R2a-18, N2): o caminho curto existe (";"), mas a tela não o mostra, e as linhas do "@" não distinguem J. Pavan de L. Pavan.
- **A citação colada noutro trabalho vira texto sem aviso** (R2a-13, A-M11).
- **A Abertura é um mundo à parte** (R2a-25), **"Tirar da abertura" não tem volta pelo Ctrl+Z** (R2a-26) e **o menu "Adicionar à abertura" passa da tela e não rola** (R2a-27).
- **A barra de contexto da página em branco fica na tela e tapa o "Adicionar à abertura"** (R2a-10).
- **Tipo e esqueleto** (R2a-1, N11, P17).
- Na acessibilidade, **o leitor de tela não sabe qual obra está marcada no "@"** (R2a-A11) e **o foco se perde** (R2a-A7).

## Escolhas que fiz sozinho
- **A nota 12 e o botão:** o Apud não tem "A partir de outro trabalho" (procurado no código). Tratei a nota como sendo sobre "A partir de um arquivo…", o botão que existe (R2a-5).
- **O que é "aviso" (N13):** contei como aviso só o que aparece sem ser pedido (a faixa do colar, os avisos de rodapé); as linhas de explicação fixas entram como "explicações" (C5), porque a causa e o lugar são outros.
- **O peso** de cada problema é uma proposta: a R2c e o Francisco decidem.
- **As fotos** foram gravadas em PNG de 256 cores (de 8,4 MB para 3,5 MB), como as da 17a; o texto continua legível.
- **A errata a 1000 px** (o "Ver no uso" de `pendencias.md`): o diagnóstico confirma que é um defeito (R2a-28), mas a linha do "Ver no uso" ficou onde está: os problemas do diagnóstico não mexem nas pendências, e a R2c decide.

## Conferido daqui
- Os quatro caminhos, nos dois temas e nas duas larguras, com as fotos citadas.
- O axe-core em 10 telas, nos dois temas; o contraste dos estados calculado a partir de `src/tema/tema.css`; o Tab contado nos quatro caminhos; a árvore de acessibilidade do Chrome.
- `npm run conferir-tudo` antes do PR (nada de código mudou; ele confere também os documentos).

## Não visto daqui
- As janelas do Windows (o seletor de arquivo do "A partir de um arquivo…" é o do Chrome na prévia), as fontes do Windows e o instalador.
- Um leitor de tela de verdade (NVDA): a acessibilidade foi vista pelo axe-core e pela árvore do Chrome.
- O movimento reduzido.
- A figura (Inserir › "Figura…" pede um arquivo de imagem; não foi inserida), o anexo (só o apêndice foi inserido; o anexo usa a mesma peça) e a página em branco **na Abertura** (só a do texto).
- O .docx enorme (A-S7): não foi medido de novo; vale a medida da R0c-9, porque o caminho de leitura não mudou.

## O que o Francisco confere
Nada no Windows nesta parte. Ler o relatório (`documentos/diagnostico/R2a-comecar-escrever-citar-abertura.md`), de preferência pelas seções 2 a 5 e pela tabela da seção 11 (as notas dele, uma por uma), e dizer:
1. se algum problema que ele sente nesses quatro caminhos ficou de fora;
2. se algum peso proposto está errado;
3. se as perguntas da seção 10 são as que ele quer decidir na etapa 3.

## O que ficou
- **A R2b** (rodando junto): configurar, trazer e levar obras, exportar e organizar. O que vi disso está no fim do relatório, em "Visto de passagem".
- **A R2c:** junta a R2a e a R2b no mapa dos problemas com a prioridade e propõe se as conferências 8 e 9 entram no documento da reforma.
