# Estado da V2: R6m-1b ("Voltar ao modelo" em cada linha de Fora da norma)

Modelo: **Sonnet 5.5**. Pedido do Francisco (18/12/2026), depois de ver o polimento da R6m-1: Configurações › Fora da norma mostra cada ponto em que o trabalho difere da norma, e agora cada linha tem o botão **"Voltar ao modelo"**. Era a função nova que o polimento deixou de fora (pendência 42f).

## O que mudou
- **O botão** (`Botao` quieto, 24 px, "Voltar ao modelo", com o nome acessível "Voltar ao modelo: Tamanho, Texto") fica no fim de cada linha. Passar o mouse mostra o que a norma pede.
- **Linha do trabalho todo ("Em todo o trabalho"):** escreve o valor da norma naquele elemento e propriedade pelo mesmo caminho das linhas das outras páginas (`aoMudarTodos`). Como um valor igual ao do modelo apaga a escolha, ela some do trabalho (não fica uma escolha igual à norma).
- **Linha de um bloco ("Só em alguns blocos"):** tira só a exceção ("só este") daquela propriedade, sem mexer nas outras do mesmo bloco:
  - bloco do texto e nota de rodapé: pelo editor, num passo só do Ctrl+Z (`src/editor/voltar-ao-modelo-no-texto.ts`; a nota é achada pela ordem dela dentro do bloco);
  - bloco ou peça da Abertura: pela Abertura (`aberturaComExcecoes`);
  - título repetido: pelo próprio estado dele.
- **Depois de voltar,** a linha some, a lista é lida de novo, o número ao lado de "Fora da norma" baixa, e o foco vai para o "Voltar ao modelo" que ocupou o lugar (ou para a seção, se não sobrou nenhum).
- **O valor da norma:** `ValorForaDaNorma` ganhou `daNorma` (o valor fixo da norma; quando ela oferece opções, a primeira).
- **A grade da linha** passou a 130 px · 1fr · 112 px · botão para caber o botão: a fonte (a norma) e os textos longos terminam em "…", com o texto inteiro ao passar o mouse.

## O que a sessão decidiu sozinha
- O botão é de texto, como o "Voltar ao do modelo" das outras páginas (sem ícone novo).
- Voltar uma linha não pede confirmação: o Ctrl+Z desfaz (o texto e a nota entram no histórico único; a Abertura e as escolhas, como nas outras telas).

## Os testes
Novos: `voltar-ao-modelo-no-texto.test.ts` (tira só a exceção pedida, no bloco e na nota; um passo do Ctrl+Z; não mexe quando não há), quatro em `ForaDaNormaDoTrabalho.test.tsx` (o botão em cada linha, o pedido de cada tipo de linha, sem o botão quando ninguém trata) e um em `configuracoes.test.tsx` (o pedido chega a quem grava e a lista é lida de novo). Chrome: claro e escuro, a 1400 e a 1000 px, com e sem movimento reduzido, sem erro no console; num trabalho de teste com uma escolha e quatro blocos fora da norma, voltar uma linha de cada tipo tirou a linha, baixou o número e o texto voltou ao valor da norma. Fotos a 2× em `/mnt/project-files/R6m-1b-fotos/`. PDF, Word e Markdown: nenhum gabarito mudou.

## A conferir no Windows
1. Num trabalho de teste, ponha o tamanho do texto em 14 pt (Configurações › Página e texto) e, num parágrafo, uma entrelinha "simples" só nele. Abra Configurações › Fora da norma.
2. Clique em "Voltar ao modelo" na linha do tamanho do texto: a linha some e o texto volta a 12 pt.
3. Clique em "Voltar ao modelo" na linha do parágrafo: a linha some e só aquele parágrafo volta à entrelinha da norma.
4. Aperte Ctrl+Z depois de fechar a janela: a mudança do parágrafo volta.
