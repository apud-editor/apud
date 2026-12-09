# Apud V2: a revisão de usabilidade (17a, 09/12/2026)

**Para que serve:** é a lista do que atrapalha quem escreve no Apud, para o Francisco ler e escolher o que entra no Polimento (item 17 do plano). A 17d e a 17e são escritas a partir da escolha dele. Este documento **não muda o código**: só propõe.

**A regra do Polimento (decisão 39):** só reorganizar e ajustar o que existe. Nada de tela nova nem de recurso novo, com as exceções do item 17 (a janela de configurações em Básicas e Avançadas, a contagem de palavras por parte, o modo foco com a barra de status). O que é visual novo vai para o redesenho; o que é ideia nova vai para "Depois da V2". Os dois estão na seção 6, em poucas linhas.

## Como ler

Cada item da lista (seção 2) diz:
- **Onde:** a tela.
- **O que atrapalha** e **por quê**, com a referência de UX que faz melhor (o iA Writer, o Bear, o Ulysses, o Notion, o Obsidian e o Zotero; o guia está em `documentos/consulta/v2-ux-referencias.md`).
- **A proposta:** só reorganizar ou ajustar.
- **O tamanho:** *pequeno* (algumas horas, poucos arquivos) ou *médio* (um PR de tamanho normal).
- **A recomendação do Claude:** entra ou não entra.

Algumas palavras que aparecem muito:
- **Janela:** o quadro que se abre no meio da tela e escurece o resto (as Configurações, o Exportar, a nota de rodapé). Enquanto ela está aberta, não dá para escrever.
- **Painel** ou **coluna da direita:** a faixa que abre à direita do texto, sem tapar o texto (a Prévia, as Referências e as "Opções do bloco", que é o painel completo do modelo).
- **Janelinha do ⚙:** o quadro pequeno que abre na engrenagem ao lado de cada bloco (ou com Alt+F).
- **Bloco:** cada pedaço do texto que o Apud conhece: um parágrafo, um título, uma tabela, uma figura, uma citação longa.
- **Linha do painel:** cada escolha que o painel mostra ("Alinhamento", "Margem superior"). As linhas vêm de uma lista única do código (`src/modelos/painel.ts`), e o ⚙, o painel e o Editor de modelo leem a mesma lista.
- **Barra de contexto:** a barra que aparece embaixo da barra de ferramentas quando o cursor entra numa tabela ou numa figura.
- **Revelação progressiva:** mostrar primeiro só o que quase todo mundo usa e deixar o resto a um clique (o jeito do Notion e do Obsidian).

## Como foi feita

Usei a prévia do navegador (o mesmo programa, sem o Windows), num Chrome de verdade controlado pelo Playwright (um programa que clica e digita sozinho e tira fotos da tela). Fiz o caminho de quem escreve um TCC do começo ao fim:
1. criei um trabalho pelo assistente (TCC, ABNT, esqueleto "TCC (monografia)");
2. escrevi, citei pelo "@" com a página (`@dunk 42`), cadastrei duas obras e pus uma nota de rodapé e uma tabela;
3. mexi num parágrafo e num título pelo ⚙ e pelo painel, usei o "só este" e troquei o tipo do bloco;
4. abri as Configurações (as três abas), a Página e numeração, a Abertura, a Prévia e o Exportar;
5. no Painel, abri Modelos e Biblioteca, fiz um modelo meu a partir da ABNT e mexi nele no Editor de modelo.

Olhei a 1400 e a 1000 px de largura e nos dois temas. Nenhum erro apareceu no console. **O que não deu para ver daqui:** a figura (pede um arquivo do computador), o .docx no Word e as fontes e as janelas do Windows.

**O que já funciona bem e não deve mudar:** o "@" com a página na mesma digitação; o Ctrl+Shift+número para trocar o tipo do bloco; o salvar sozinho, com o "Salvo às 21:03" discreto no alto; a Prévia que atualiza sozinha; a janela de Exportar, curta e clara; o Editor de modelo com o índice à esquerda, a busca de regra e o "Só o que mudou"; o "(padrão da norma)" nas Escolhas do autor.

---

## 1. Resumo em poucas linhas

- **O que mais atrapalha a escrita:** três coisas tiram a pessoa do texto sem ela querer: o cadastro de uma obra a partir do "@" (item 1), o Esc que apaga a nota (item 2) e a barra da tabela, que empurra o texto para baixo (item 3).
- **O que mais confunde:** a mesma escolha tem nomes diferentes em cada lugar (item 5), e toda linha do painel repete de onde vem, até "Do modelo Em branco", um modelo que a pessoa não escolheu (item 6).
- **A configuração sem lugar claro:** hoje há **uma dúzia de portas** para mexer na forma do trabalho (seção 3). A proposta é ficar com duas: **perto do texto**, o ⚙ e o painel, para o bloco onde está o cursor; **longe do texto**, a janela de configurações em Básicas e Avançadas, para o trabalho inteiro (seção 5).
- **As pendências do Polimento:** das quatro que a revisão julga (seção 4), três viram ajustes pequenos, a do painel da página se resolve com a janela nova, e dois dos cinco pontos do jeito de escrever ficam como estão.
- **As partes de código:** quatro, cada uma do tamanho de um PR (fim da seção 2).

---

## 2. A lista do que atrapalha a escrita

### No editor, enquanto se escreve

**1. "Cadastrar uma referência…" no "@" tira a pessoa do lugar**
- **Onde:** a lista do "@", quando a obra ainda não está cadastrada.
- **O que atrapalha:** o clique abre a gaveta de Referências no alto, e não o formulário. O "@" some do texto. A pessoa precisa achar "Adicionar à mão" (ou a busca pelo DOI), preencher, salvar, voltar ao texto e digitar o "@" de novo para citar. Foto: [revisao/01-cadastrar-pelo-arroba.png](revisao/01-cadastrar-pelo-arroba.png).
- **Por quê:** o princípio 3 do guia de UX ("nunca interromper a escrita") e o que o guia toma do Zotero: ligar a obra sem tirar o autor do raciocínio.
- **A proposta:** o "Cadastrar uma referência…" abre a gaveta já no formulário de obra nova, com a busca pelo DOI no alto e o que a pessoa digitou depois do "@" no campo do sobrenome. Ao salvar, a citação entra onde o "@" estava, e o cursor volta ao texto. Cancelar volta ao texto, sem citação. A gaveta e o formulário são os de hoje; muda só o caminho.
- **Tamanho:** médio. **Recomendação:** entra.

**2. O Esc na janela da nota apaga o que foi escrito**
- **Onde:** Inserir › Nota de rodapé.
- **O que atrapalha:** escrevi a nota e apertei Esc: a nota sumiu, sem pergunta. O Esc vale como "Cancelar".
- **Por quê:** o princípio 3 diz "o Esc sai sem estragar nada". Perder um texto escrito é estragar. No Word e no Google Docs, a nota se escreve no lugar, e não há o que cancelar.
- **A proposta:** com texto escrito, o Esc guarda a nota e fecha (como o "Inserir nota"); o Ctrl+Z, de volta no texto, tira a nota. O botão "Cancelar" continua para quem quer descartar. Sem texto, o Esc fecha como hoje. **Muda o jeito de uma funcionalidade:** por isso o Francisco decide.
- **Tamanho:** pequeno. **Recomendação:** entra.

**3. A barra da tabela empurra o texto para baixo (é a pendência 6)**
- **Onde:** com o cursor numa tabela ou num quadro.
- **O que atrapalha:** a barra de contexto tem 17 controles. A 1400 px ela ocupa duas linhas; a 1000 px, três. Ao entrar na tabela, o texto inteiro desce uns 90 a 140 px; ao sair, sobe. Quem escreve e passa pela tabela vê a página pular. Fotos: [revisao/03-barra-da-tabela-1400.png](revisao/03-barra-da-tabela-1400.png) e [revisao/04-barra-da-tabela-1000-escuro.png](revisao/04-barra-da-tabela-1000-escuro.png).
- **Por quê:** o princípio 1 (tela limpa, o resto sob demanda). No Notion, as ações da tabela ficam num menu pequeno, que abre sob demanda, e o texto não se mexe.
- **A proposta:** uma linha só, com o que se usa ao montar a tabela: "Chamar de", + e − linha, + e − coluna, Largura, Juntar e Separar, os três alinhamentos e "Do modelo". Um botão "⋯" no fim, com "Fio embaixo", "Primeira linha é o cabeçalho", "Fonte da obra…", "Elaborado pelo próprio autor" e "Apagar tabela". A 1000 px, os botões de linha e coluna ficam só com o ícone (com o nome ao passar o mouse). A barra da figura segue a mesma regra, se passar de uma linha.
- **Tamanho:** médio. **Recomendação:** entra.

**4. A janelinha do ⚙ passa da altura da tela e cobre o bloco**
- **Onde:** o ⚙ de um parágrafo ou de um título (Alt+F).
- **O que atrapalha:** a janelinha do parágrafo tem perto de 30 controles e, a 900 px de altura, o "Mais opções…" fica fora da tela: é preciso rolar a janelinha. Ela abre em cima do próprio bloco, e a pessoa deixa de ver o texto que está ajustando. Foto: [revisao/02-engrenagem-do-paragrafo.png](revisao/02-engrenagem-do-paragrafo.png).
- **Por quê:** o princípio 3 e o Notion (o menu do bloco abre ao lado dele, curto, e tem uma linha para o resto).
- **A proposta:**
  - tirar as duas linhas de explicação do alto ("Do modelo ABNT (Texto)" e "Vale no PDF. Veja o efeito na Prévia.": ver os itens 6 e 7);
  - "Transformar em…", "Mover para cima" e "Mover para baixo" numa linha só, de botões pequenos;
  - "Mais opções…" sempre à vista (no pé fixo da janelinha);
  - abrir a janelinha ao lado do bloco, sem cobrir a linha onde está o cursor (embaixo, ou em cima quando não cabe embaixo).
- **Tamanho:** pequeno a médio. **Recomendação:** entra.

**5. O mesmo nome para a mesma coisa**
- **Onde:** o ⚙, o painel, as Configurações, a gaveta e o "@".
- **O que atrapalha:** a mesma escolha muda de nome de um lugar para o outro:

  | No ⚙ | No painel | Nas Configurações |
  |---|---|---|
  | Espaçamento entre linhas | Entrelinha | — |
  | Esquerda, Centro, Direita | À esquerda, Centralizado, À direita | — |
  | Espaço antes e depois (um controle) | Espaço antes, Espaço depois (dois) | — |
  | Fonte do trabalho, Tamanho da letra | Fonte, Tamanho | Fonte, Tamanho |

  E as obras: o "@" diz "Você ainda não cadastrou nenhuma **obra**"; a gaveta diz "0 **fontes**", "Nova **fonte**", "Salvar **fonte**"; o menu e o painel se chamam "**Referências**"; a Biblioteca diz "As **obras** de todos os seus trabalhos".
- **Por quê:** quem procura "Entrelinha" no painel não reconhece o "Espaçamento entre linhas" que mudou no ⚙. É a regra de consistência que todas as referências seguem (o Zotero chama tudo de "item", sempre).
- **A proposta:** um nome por coisa, o do painel (que é o nome da linha no modelo): "Entrelinha", "À esquerda", "Centralizado". No ⚙, "Espaço antes e depois" pode continuar um controle só, mas com o nome "Espaço antes e depois" também no painel, quando os dois valem o mesmo. Para as obras: **"obra"** em toda a interface ("Nova obra", "Salvar obra", "2 obras"); "referência" fica para a forma na lista ("Como fica na lista", "Lista de referências"); "fonte" fica para a fonte da ilustração ("Fonte: elaborado pelo autor"), que é outra coisa.
- **Tamanho:** pequeno (textos). **Recomendação:** entra.

**6. "De onde vem" em toda linha, e o "Em branco"**
- **Onde:** o painel "Opções do bloco", a página e a janelinha do ⚙.
- **O que atrapalha:** cada linha do painel diz de onde vem o valor: "Do modelo ABNT (Texto)", "Do modelo ABNT (Texto) · vale para o texto todo". Em oito linhas seguidas, a mesma frase. Em várias, aparece "**Do modelo Em branco** (Página)": a pessoa escolheu a ABNT e não sabe o que é o "Em branco" (é o modelo de base, de onde a ABNT herda o que a norma não diz). Foto: [revisao/05-painel-do-paragrafo.png](revisao/05-painel-do-paragrafo.png).
- **Por quê:** o princípio 4 (o que o Apud sabe e a pessoa não precisa ler aparece como selo pequeno). O Editor de modelo já faz assim: só a linha mudada ganha o selo "Alterado".
- **A proposta:** a origem só aparece quando o valor **não** é o do modelo do trabalho: "Deste trabalho" ou "Só neste parágrafo", como selo, no lugar do "Alterado". A linha que segue o modelo fica sem texto. "Em branco" nunca aparece num trabalho: o valor que vem dele é "do modelo" como os outros. O cadeado continua (a norma fixa o valor).
- **Tamanho:** pequeno. **Recomendação:** entra.

**7. As explicações que se repetem**
- **Onde:** em toda parte.
- **O que atrapalha:** frases que a pessoa lê uma vez e depois só atrapalham:
  - "Vale no PDF. Veja o efeito na Prévia." no alto do ⚙, do painel e do Editor de modelo, toda vez;
  - "Este elemento muda para todos os iguais; ele não tem “só este”." no painel da página;
  - na gaveta, três parágrafos de ajuda (a busca, as Escolhas do autor, "A lista muda de forma sozinha…"), sempre abertos;
  - nas Escolhas do autor, uma explicação de duas a quatro linhas em cada escolha (foto [revisao/08-configuracoes-escolhas.png](revisao/08-configuracoes-escolhas.png));
  - "Trocar de modelo não apaga nada…" e "Vale para todo o texto. As citações longas…" nas Configurações;
  - na janela da nota, "O número é do Apud: ele conta as notas na ordem do texto…".
- **Por quê:** a regra do `CLAUDE.md` ("evitar avisos e linhas de explicação desnecessárias") e o princípio 1.
- **A proposta:** tirar as que se repetem (o "Vale no PDF" e o "não tem só este"); as longas viram uma linha, e o resto vai para o texto que aparece ao passar o mouse num "?" pequeno. As que avisam de uma perda ("Trocar de modelo não apaga nada") ficam, numa linha. **Fica como está, de propósito:** a linha do citeproc-js no pé do Painel ("Referências: (c) Frank Bennett…"). Ela parece ruído, mas é a atribuição que a licença CPAL do citeproc-js pede (decisão 9); mexer nela é uma conversa de licença, não de usabilidade.
- **Tamanho:** pequeno (textos). **Recomendação:** entra.

**8. As abas vazias do painel**
- **Onde:** o painel "Opções do bloco" (as abas Aparência, Montagem e Opções).
- **O que atrapalha:** as três abas aparecem sempre, mesmo vazias ("Nada nesta aba para…"). A maioria dos elementos tem pelo menos uma: o Texto, o Parágrafo, a Citação longa, os títulos e a página não têm nada em "Montagem"; a Dedicatória só tem "Aparência"; os Apêndices, os Anexos, o Glossário e as listas da Abertura não têm nada em "Aparência". Na página, as 14 linhas dela (as margens, o papel, as colunas) estão todas em "Opções", e "Aparência" só tem o tamanho do número e três linhas do cabeçalho: quem procura a margem não pensa em "Opções". Foto: [revisao/06-painel-da-pagina.png](revisao/06-painel-da-pagina.png).
- **Por quê:** o princípio 1. Uma aba vazia é um clique perdido; uma aba com uma linha só (a hifenização, no parágrafo) esconde a linha.
- **A proposta:** a aba vazia não aparece; com até 10 linhas no elemento, nada de abas: uma lista só, na ordem de hoje (Aparência, depois Montagem, depois Opções), com o nome do grupo como um título pequeno. A página sai do painel e vai para a janela de configurações (seção 5 e pendência 5).
- **Tamanho:** pequeno. **Recomendação:** entra.

### Na navegação e nos menus

**9. Os menus: Inserir comprido, e a Prévia no menu Referências**
- **Onde:** a barra de menus do trabalho.
- **O que atrapalha:**
  - Inserir tem 20 itens numa lista só, com três separadores (foto [revisao/10-menu-inserir.png](revisao/10-menu-inserir.png));
  - "Abrir a prévia do PDF" mora no menu **Referências**, e "Opções do bloco…" no menu **Modelo**: quem procura "mostrar a Prévia" não pensa em Referências;
  - as configurações estão em três menus: "Configurações do trabalho…" no Arquivo, "Página e numeração…" e "O que está fora da norma…" no Modelo, "Escolhas do autor…" nas Referências.
- **Por quê:** o Word e o Google Docs agrupam o que se mostra num menu "Exibir"; o Ulysses separa escrever de ver a forma final.
- **A proposta:**
  - Inserir com títulos pequenos de grupo, na ordem de quem escreve: **No texto** (Figura, Tabela, Quadro, Cronograma, Nota de rodapé, Epígrafe), **Citações** (Citação, Referência cruzada, Referência da obra, Lista de referências), **Índice e idioma** (Marcar no índice, Idioma do trecho, Índice remissivo), **Página** (Quebra de página, Página em branco, Espaço), **Depois do texto** (Apêndice, Anexo, Glossário), e Esqueleto no fim;
  - um menu **Exibir** (o nome do Word), com Estrutura, Prévia, Referências, Opções do bloco e Ver elementos, cada um com a tecla ao lado (e, quando vier, o modo foco). A coluna de ícones da direita continua igual;
  - Arquivo › "Configurações do trabalho…" com uma tecla, Ctrl+, (vírgula), a do Obsidian e do VS Code; os itens "Página e numeração…", "O que está fora da norma…" e "Escolhas do autor…" continuam onde estão, mas abrem a janela de configurações na seção deles (seção 5).
- **Tamanho:** médio. **Recomendação:** entra.

**10. A Estrutura não mostra a Abertura**
- **Onde:** a coluna da Estrutura, à esquerda.
- **O que atrapalha:** a Estrutura lista os títulos e as Referências, mas não a Abertura (a capa, a folha de rosto, o resumo, o sumário). Para ir ao resumo, é preciso rolar até o alto e abrir a Abertura.
- **Por quê:** o Ulysses mostra todas as partes do texto na coluna da esquerda, e a Estrutura do Apud é o lugar de andar pelo trabalho.
- **A proposta:** uma linha "Abertura" no alto da Estrutura, que leva à Abertura e a abre; quando ela está aberta, as folhas dela aparecem embaixo, recuadas (Capa, Folha de rosto, Resumo, Sumário). Só reorganiza: as folhas já existem.
- **Tamanho:** pequeno. **Recomendação:** entra.

**11. A Abertura: o nome das folhas só ao passar o mouse, e o "PDF pronto" em destaque**
- **Onde:** a Abertura aberta, no alto do texto.
- **O que atrapalha:** cada folha começa por um botão grande "Usar um PDF pronto no lugar…", repetido em todas, para uma coisa que quase ninguém faz. O nome da folha ("Capa", "Folha de rosto") só aparece na margem ao passar o mouse; o sumário é só a frase "Montado pelo Apud com os títulos do texto…". Foto: [revisao/09-abertura.png](revisao/09-abertura.png).
- **Por quê:** o princípio 1 (o raro sob demanda) e o princípio 5 (hierarquia por tipografia: o nome da folha é o que orienta).
- **A proposta:** o nome da folha sempre à vista, no alto do quadro dela, no mesmo estilo discreto da linha "Página nova"; "Usar um PDF pronto no lugar…" vai para o ⚙ da folha.
- **Tamanho:** pequeno. **Recomendação:** entra.

### No começo e nas Referências

**12. O assistente promete "nas Configurações" o que mora na Abertura**
- **Onde:** o assistente do Novo trabalho, passos 1 e 3.
- **O que atrapalha:** o passo 1 diz "Você muda tudo depois, nas Configurações"; o passo 3, "O Apud deixa ligado: capa, folha de rosto, sumário. Você liga e desliga nas Configurações". Mas as Configurações não têm a capa: ela se liga e desliga na Abertura ("Adicionar à abertura…").
- **A proposta:** "Você liga e desliga na Abertura, no alto do texto." Com a janela nova, a seção "Abertura" das Básicas leva até ela (seção 5), e a frase do passo 1 passa a ser verdadeira.
- **Tamanho:** pequeno (texto). **Recomendação:** entra.

**13. O primeiro passo do assistente é comprido**
- **Onde:** o assistente, passo 1 ("Que trabalho é este?").
- **O que atrapalha:** quatro perguntas numa tela só (o tipo, o modelo, o esqueleto e o idioma), com 18 cartões; os oito esqueletos, em cartões grandes, ocupam mais de uma tela. O esqueleto "Artigo" fica ao lado do tipo "Artigo", e não está claro que são coisas diferentes.
- **Por quê:** o princípio 1 e o Notion (os modelos de página são uma lista compacta).
- **A proposta:** os esqueletos numa lista compacta (o nome e o número de seções numa linha; a orientação ao passar o mouse), com o que combina com o tipo escolhido no alto ("combina com TCC"). Nenhum esqueleto vem marcado sozinho: "Em branco" continua o padrão.
- **Tamanho:** pequeno. **Recomendação:** entra.

**14. Cinco ações em cada obra da gaveta**
- **Onde:** a gaveta de Referências e a Biblioteca.
- **O que atrapalha:** cada obra mostra, sempre, "Editar", "+ Capítulo", "Apagar", "adicionar nas referências" e "marcar como consultada". Com 40 obras, são 200 links azuis. Foto: [revisao/11-gaveta-com-obras.png](revisao/11-gaveta-com-obras.png).
- **Por quê:** o Zotero não põe ações na lista das obras (elas ficam no menu de cada uma), e o Notion as mostra só ao passar o mouse ou num "⋯".
- **A proposta:** à vista, só "Editar"; o resto num "⋯" da obra, que também aparece com o foco do teclado. "Apagar" fica por último, separado.
- **Tamanho:** pequeno. **Recomendação:** entra.

### No Editor de modelo

**15. O texto de exemplo pula do nível 1 ao nível 4**
- **Onde:** o texto de exemplo do Editor de modelo (`src/telas/editor-de-modelo.ts`).
- **O que atrapalha:** em "3 Resultados", o título seguinte é de nível 4, e o número sai "3.0.0.1 A primeira escuta". Para quem confere a forma dos títulos, parece um erro do Apud.
- **A proposta:** pôr um título de nível 2 e um de nível 3 antes ("3.1", "3.1.1"), para o exemplo mostrar os cinco níveis em sequência.
- **Tamanho:** pequeno. **Recomendação:** entra.

**16. O nome do modelo e da norma muda de lugar para lugar**
- **Onde:** o Editor de modelo, a galeria e os avisos.
- **O que atrapalha:** o mesmo modelo é "ABNT" no cabeçalho, nas Configurações e na galeria, e "ABNT 2025" no Editor de modelo ("Vem de ABNT 2025", "da ABNT 2025", "Voltar ao da ABNT 2025"). O aviso de fora da norma cita a origem inteira da linha: "A ABNT pede “1 linha” (NBR 14724:2024 (UFV 2026))", e o "(UFV 2026)" é uma anotação de conferência do modelo, que a pessoa não entende.
- **A proposta:** junto da ideia 37, que já está no Polimento (as normas com o ano e a data de conferência no cartão): o modelo se chama "ABNT" em toda parte, e o ano das normas aparece no cartão e no "O que a norma diz". O aviso cita só a norma ("NBR 14724:2024"); a origem inteira continua no "O que a norma diz".
- **Tamanho:** pequeno. **Recomendação:** entra, junto da ideia 37.

### As partes de código (cada uma do tamanho de um PR)

| Parte | O que leva | Tamanho | Modelo |
|---|---|---|---|
| **A. Palavras e avisos** | itens 5, 6, 7, 12, 15 e 16; as pendências 4, 7c e 7d (seção 4) | médio (muitos arquivos, mudanças pequenas) | Sonnet |
| **B. O caminho da escrita** | itens 1, 2, 4 e 14; a pendência 7a | médio | Sonnet |
| **C. Barras, menus e navegação** | itens 3 (a pendência 6), 9, 10, 11 e 13 | médio | Sonnet |
| **D. A janela de configurações em Básicas e Avançadas** | o desenho da seção 5, o item 8 e a pendência 5; em dois PRs (a janela com as Básicas e os menus; depois as Avançadas, a busca e a saída da página do painel) | médio + médio | Sonnet (o desenho, feito aqui no Opus) |

**A ordem que recomendo:** a D primeiro, porque o plano começa o Polimento pela janela e porque as partes A e C mexem nos mesmos textos e menus que ela; depois A, B e C, que não se tocam muito e podem andar duas a duas. Se a 17d e a 17e forem só duas partes, a A e a B cabem juntas numa, e a C na outra.

---

## 3. Os três pontos que o Francisco já notou

### 3.1 A configuração sem lugar claro

**O diagnóstico:** hoje há uma dúzia de portas para mexer na forma do trabalho, e elas estão organizadas pelo jeito como foram feitas, e não pelo que a pessoa quer:
1. o ⚙ de cada bloco (Alt+F): o bloco do cursor;
2. o painel "Opções do bloco" (Alt+O, ou "Mais opções…" no ⚙): o mesmo bloco, com tudo;
3. Modelo › "Página e numeração…": a página, no mesmo painel;
4. Arquivo › "Configurações do trabalho…": uma janela com três abas, que abre na aba **Dados**;
5. Modelo › "O que está fora da norma…": a mesma janela, na aba **Trabalho**;
6. Referências › "Escolhas do autor…" e o botão da gaveta: a mesma janela, na aba **Escolhas do autor**;
7. o selo "ABNT ▾" do cabeçalho: trocar de modelo (também está nas Configurações);
8. a faixa "No PDF: …" da barra, com o ⚙ dela;
9. a Abertura, com o ⚙ de cada folha e de cada peça, e Modelo › "Adicionar à abertura…";
10. as barras de contexto da tabela e da figura ("Do modelo", "Fio embaixo");
11. Arquivo › Preferências (o tema e o corretor), que são do programa, e não do trabalho;
12. o Editor de modelo, fora do trabalho.

As portas 4, 5 e 6 abrem a mesma janela, cada uma numa aba; a 3 leva a página a um painel feito para blocos; a fonte e o tamanho do trabalho estão ao mesmo tempo no ⚙ de qualquer parágrafo e na aba Trabalho. A pessoa não tem como adivinhar onde está a margem.

**A proposta:** dois lugares, e só dois:
- **perto do texto, o bloco do cursor:** o ⚙ (o rápido) e o painel "Opções do bloco" (o completo), como hoje, com "Todos os iguais" e "Só este";
- **longe do texto, o trabalho inteiro:** a janela de configurações em Básicas e Avançadas (seção 5), que recebe as portas 3 a 6 e a 8. As portas continuam nos menus, mas todas abrem a mesma janela, cada uma na seção certa, e a janela ganha uma tecla (Ctrl+,).

O Editor de modelo continua o lugar do modelo; as Preferências continuam no Arquivo, porque são do programa. A Abertura continua no alto do texto (é onde a pessoa vê a capa), e a janela leva até ela.

### 3.2 As abas grandes

**O diagnóstico:**
- **Configurações › Trabalho** junta seis coisas numa rolagem comprida: o tipo, o modelo, a fonte e o tamanho, a avaliação cega, o fora da norma e o idioma (foto [revisao/07-configuracoes-trabalho.png](revisao/07-configuracoes-trabalho.png));
- **Configurações › Escolhas do autor** tem onze escolhas, cada uma com uma explicação de várias linhas (foto [revisao/08-configuracoes-escolhas.png](revisao/08-configuracoes-escolhas.png)); a mais importante delas, "Como citar" (autor e data, numérico, notas, Vancouver, IEEE), é a primeira de uma aba com um nome que não diz isso;
- **o painel** divide por Aparência, Montagem e Opções, que são categorias do código, e não do que a pessoa procura; muitas abas ficam vazias (item 8).

**A proposta:** na janela nova, as Básicas numa página curta, de uma rolagem; as Avançadas com o índice à esquerda, em seções pequenas (o mesmo índice A a G do Editor de modelo), e não em abas compridas; uma busca no alto, para quem sabe o nome ("margem"). No painel, o item 8.

### 3.3 Ter de parar a escrita para arrumar uma configuração

**O diagnóstico:** o que mais para a escrita não é a configuração em si, e sim o caminho até ela e o que ela faz com a tela:
- a janela de Configurações tapa o texto; para mudar a fonte, a pessoa sai do texto, acha o menu (Arquivo), acha a aba (Trabalho) e volta;
- a janelinha do ⚙ cobre o bloco e não cabe na tela (item 4);
- a barra da tabela empurra o texto (item 3);
- o cadastro pelo "@" perde o lugar (item 1), e o Esc da nota perde o texto (item 2).

**A proposta:**
- o ⚙ resolve o que se muda no bloco, sem tapar o texto (item 4);
- a janela abre pela tecla (Ctrl+,), com o cursor na busca e na última seção usada; o Esc fecha e devolve o cursor ao lugar dele no texto; as mudanças valem na hora, sem "Salvar" (como hoje);
- os itens 1, 2 e 3;
- e, quando vier, o modo foco com a barra de status (já no Polimento): a barra é o lugar natural para um "2 pontos fora da norma" discreto, que abre a seção certa da janela.

---

## 4. As pendências do Polimento que a revisão julga (itens 4 a 7 de `documentos/pendencias.md`)

**Pendência 4. No Editor de modelo, o aviso de norma no alto do painel e o da linha repetem a mesma frase.**
Confirmado: ao pôr "2 linhas" no espaço antes do Título 1, a frase "A ABNT pede “1 linha” (…). Com “2 linhas”, o modelo sai da norma neste ponto." aparece duas vezes, no alto (em amarelo) e embaixo da linha (foto [revisao/12-editor-de-modelo-aviso-repetido.png](revisao/12-editor-de-modelo-aviso-repetido.png)).
- **O que fazer:** fica só o da linha, que está junto do controle e do "Voltar ao da ABNT". O do alto some no Editor de modelo (no trabalho, o alto continua para os avisos que não são de uma linha). Pequeno; parte A.

**Pendência 5. O painel da página tem cinco seções numa coluna só.**
Confirmado: Página, Número da página, Antes do texto, No texto e Cabeçalho, mais "O que a norma diz", divididos pelas abas, com as 14 linhas da página na aba "Opções" (foto [revisao/06-painel-da-pagina.png](revisao/06-painel-da-pagina.png)).
- **O que fazer:** a página não ganha uma janela própria, como a "Configuração da página" do Word (seria tela nova): ela **sai do painel e vai para a janela de configurações**. As linhas que quase todos procuram (as margens, o papel, a impressão e a posição do número) ficam nas Básicas; o resto, nas Avançadas, em "A · Página e tipografia", com o "Antes do texto" e o "No texto" juntos dentro do "Número da página". O painel fica só para os blocos, que é o que ele sabe fazer ("Todos os iguais" e "Só este"). Parte D.

**Pendência 6. A barra da tabela tem muitos controles.**
Confirmado, e pior que a pendência dizia: a 1000 px são três linhas, não duas.
- **O que fazer:** o item 3 (uma linha só e um "⋯"). Parte C.

**Pendência 7. Do jeito de escrever:**
- **a) O aviso das exceções flutua no pé da tela, por cima do texto, e some em 10 s.** Fazer: o aviso aparece junto do bloco que mudou de tipo (embaixo dele, como a janelinha da citação), e não no pé da tela, com "Desfazer (Ctrl+Z)" ao lado. Continua sumindo sozinho, mas só quando a pessoa volta a escrever, e não por tempo: quem estava lendo não perde o aviso. Pequeno; parte B.
- **b) Ctrl+Shift+Enter no meio de um parágrafo o divide em dois, com o Espaço entre os pedaços.** **Deixar como está.** É o que a pessoa pediu ao apertar: um espaço ali. O Enter no meio também divide; o Espaço é visível e se apaga com Delete. Mudar exigiria adivinhar se ela queria o espaço antes ou depois do parágrafo.
- **c) Numa célula de tabela, o menu de estilo fica desabilitado mostrando "Parágrafo".** Fazer: o menu continua desabilitado, mas mostra "Célula da tabela" (ou "Quadro"), que é a verdade; hoje ele faz pensar que o estilo do parágrafo vale ali. Pequeno; parte A.
- **d) A faixa "No PDF: …" fica cortada a 1000 px quando o nome do estilo é longo.** Confirmado (foto [revisao/13-no-pdf-cortado-1000.png](revisao/13-no-pdf-cortado-1000.png): "No PDF: Times New Roman · 12 · es…"). Fazer: abaixo de cerca de 1180 px, a faixa tira o "No PDF:" e mostra só os dois primeiros valores; o texto inteiro aparece ao passar o mouse (já existe para outros botões). Pequeno; parte A.
- **e) O Enter no fim de uma citação ou de um título cria um parágrafo novo, que pode deixar uma linha vazia antes do parágrafo de baixo (o Alt+Enter vai direto a ele).** **Deixar como está.** É o jeito do Word e do Google Docs; a linha vazia não sai no PDF (o próprio editor escreve "Linha vazia não sai no PDF" nela), e o Backspace a tira. Mudar o Enter quebraria o costume de todo mundo.

---

## 5. O desenho da janela de configurações em Básicas e Avançadas (decisão 37, ideia 9)

### 5.1 O que ela é

**É a janela de Configurações do trabalho que já existe (`src/telas/Configuracoes.tsx`), acabada, e não uma tela a mais.** O mesmo título, o mesmo lugar no menu Arquivo, o mesmo jeito de fechar (Esc ou "Fechar") e as mudanças valendo na hora, sem "Salvar". Muda o que está dentro:

| Hoje (três abas) | Na janela nova (três abas) |
|---|---|
| **Trabalho:** tipo, modelo, fonte e tamanho, avaliação cega, fora da norma, idioma | **Básicas:** o trabalho (tipo, modelo, idioma, avaliação cega), as escolhas que quase todo mundo muda e o fora da norma |
| **Dados:** título, autores, curso… | **Dados:** igual |
| **Escolhas do autor:** as escolhas que a norma deixa (onze, na ABNT) | as cinco mais usadas vão para as **Básicas**; as outras, para as **Avançadas**, em "D · Citações" |
| — | **Avançadas:** todas as outras linhas do painel, com o índice do Editor de modelo à esquerda |

No alto, à direita das abas, uma busca: "Procurar configuração (ex.: margem)". Ela procura nas Básicas e nas Avançadas ao mesmo tempo e mostra cada resultado com o caminho ("Títulos › Nível 2 › Espaço antes"), como a busca de regra do Editor de modelo. Nas Avançadas, a chave "Só o que mudou" (a mesma do Editor de modelo) mostra só as linhas com valor "Deste trabalho": a resposta para "o que eu mexi?".

**Do que ela toma:** a busca e o "Só o que mudou" são do próprio Editor de modelo (o Apud já tem o jeito); a página curta das Básicas e as Avançadas atrás de um clique são a revelação progressiva do Notion e do Obsidian; a busca nas configurações é a do Obsidian e do VS Code; a tecla Ctrl+, também.

### 5.2 Como ela lê e grava

- **Ela lê as mesmas linhas do painel**, pela mesma função (`painelDoElemento`, em `src/modelos/painel.ts`), e desenha cada linha com o mesmo componente do painel completo (o controle, o cadeado, o "Personalizar…", o aviso de fora da norma, o "Voltar ao do modelo"). Nenhum controle novo: a janela é uma moldura nova em volta das linhas de sempre.
- **Ela grava do mesmo jeito que o "Todos os iguais"** do painel: nas escolhas do trabalho, no elemento que a linha diz (`todosEm`: o espaço antes dos títulos é de Títulos; a fonte é do Texto).
- **Ela nunca escreve "só este".** O "só este" é de um bloco, e a janela não sabe qual bloco a pessoa quer. Ele continua no ⚙ e no painel, como hoje.
- **Ela convive com o ⚙:** mudar a fonte pela janela ou pelo ⚙ de um parágrafo dá no mesmo, porque os dois escrevem no mesmo lugar. O ⚙ continua o caminho rápido; a janela, o caminho de quem quer ver tudo de uma vez.
- **As Escolhas do autor** continuam gravando como hoje (`ajustes[norma]`, no .apud). Elas não são linhas do painel: são as regras de citação que a norma deixa escolher. A janela só as põe no lugar certo (as Básicas e a seção "D · Citações").
- **As regras de citação do painel** (as linhas de `citacoes`, que só o Editor de modelo mostra) **não entram na janela:** num trabalho, a norma as fixa, e o que se escolhe é pelas Escolhas do autor. Elas continuam no Editor de modelo.
- **Nenhuma versão de arquivo muda.** O .apud, a biblioteca e o `.apudmodelo` ficam iguais: a janela grava o que o painel e as Escolhas do autor já gravam.

### 5.3 Como ela se liga ao resto

- **Arquivo › Configurações do trabalho… (Ctrl+,):** abre na última aba usada (a primeira vez, nas Básicas), com o cursor na busca.
- **Modelo › Página e numeração…:** abre nas Avançadas, em "A · Página e tipografia › Página e margens". **A página sai do painel** (pendência 5), porque ela não tem "só este" e não é um bloco.
- **Modelo › O que está fora da norma…:** abre nas Básicas, na seção "Fora da norma".
- **Referências › Escolhas do autor…** e o botão da gaveta: abrem nas Básicas, na seção "Citações e referências".
- **O ⚙ da faixa "No PDF: …"** continua abrindo a janelinha do bloco.
- **"Mais opções…" do ⚙** continua abrindo o painel do bloco (o "só este" mora lá).
- **A Abertura:** a seção "Abertura" das Básicas diz o que está ligado ("capa, folha de rosto, resumo, sumário") e tem "Editar na Abertura", que fecha a janela e abre a Abertura no texto; as linhas das folhas e das peças ficam nas Avançadas, em "B · Abertura e paginação".
- **O selo "ABNT ▾"** do cabeçalho continua trocando o modelo; a janela também troca (nas Básicas).
- **O Editor de modelo** não muda: a janela é do trabalho; o Editor de modelo, do modelo. As duas mostram o mesmo índice (A a G), e quem conhece um acha o caminho no outro.

### 5.4 As Básicas: as seções e o porquê

**O critério:** fica nas Básicas (1) o que as faculdades e os professores mais pedem diferente da norma pura (a fonte, o sistema de citação, o et al., os prenomes, as notas e as ilustrações contadas por capítulo, os títulos e o capítulo em página nova, o sumário até o nível 3) e (2) o que a pessoa vem conferir, mesmo quando a norma fixa (as margens, a entrelinha, o papel, onde sai o número da página). Fixo ou não, a linha aparece com o cadeado, como no painel. **Tudo o resto vai para as Avançadas.** São perto de 40 linhas nas Básicas, contra perto de 600 nas Avançadas.

Uma linha que o modelo do trabalho não usa não aparece (a página de título só existe nos modelos que a têm, como a APA).

| Seção | O que tem | Por quê |
|---|---|---|
| **1. O trabalho** | Tipo de trabalho, Modelo, Idioma do trabalho, Versão sem identificação | O que já estava na aba Trabalho, sem a fonte (que vai para o Texto) e sem o fora da norma (que vai para o fim). |
| **2. Texto e página** | Texto: Fonte, Tamanho, Entrelinha, Alinhamento, Recuo da primeira linha. Página: Margem superior, inferior, esquerda e direita, Papel, Impressão. Número da página: Posição | A fonte e o tamanho são o que mais se muda; as margens e o resto, o que mais se confere. |
| **3. Títulos** | Para cada nível (1 a 5), numa tabela de cinco linhas: Destaque, Posição, Tamanho, Página nova | É o que o professor pede ("título em negrito e maiúsculas", "capítulo em página nova"). A tabela mostra os cinco níveis de uma vez, que é como a norma os pensa. |
| **4. Citações e referências** | Como citar (das Escolhas do autor). Escolhas do autor: Sobrenome entre parênteses, Obras com quatro ou mais autores, Destaque do título na lista, Prenomes na lista. Lista de referências: Título, Listas (uma no fim ou uma por capítulo). Citação longa: Tamanho, Recuo à esquerda. Nota de rodapé: Lugar das notas, Numeração das notas. Ilustrações: Numeração | O sistema de citação é a escolha mais importante e hoje está escondida numa aba com outro nome. As outras são as que os manuais das faculdades mais pedem. |
| **5. Abertura** | O que está ligado, com "Editar na Abertura". Sumário: Níveis. Página de título: Modo quando o trabalho é artigo (só nos modelos com página de título; na APA, estudante ou profissional) | Quantos níveis o sumário mostra e o modo da APA são escolhas de quase todo trabalho; o resto da Abertura se arruma vendo a folha, no texto. |
| **6. Fora da norma** | A lista de hoje (`ForaDaNormaDoTrabalho`), com "Ir ao bloco"; sem nada fora, uma linha só | É o fecho natural: depois de mudar, ver o que saiu da norma. |

**Para as Escolhas do autor da APA** (e de qualquer modelo), vale o mesmo critério: o "Como citar" e as escolhas sobre os autores e a lista ficam nas Básicas; as de expressão (grifo, tradução, *apud*, sigla) vão para as Avançadas.

### 5.5 As Avançadas: o índice

O índice é o do Editor de modelo (`MODULOS`, em `src/telas/editor-de-modelo.ts`), com duas diferenças: "D · Citações" mostra as Escolhas do autor (e não as regras de citação), e "H · Idiomas" (as palavras do modelo em cada idioma) fica só no Editor de modelo, porque não são linhas do painel.

- **A · Página e tipografia:** Página e margens, Fundo da página, Cabeçalho, Número da página, Texto, Parágrafo, Listas, Citação longa
- **B · Abertura e paginação:** Instituição e logo, Capa, Folha de rosto, Página de título, Ficha catalográfica, Errata, Folha de aprovação, Dedicatória, Agradecimentos, Epígrafe, Resumo, as quatro listas, Sumário, Glossário, Apêndice, Anexo, Índice remissivo
- **C · Títulos:** Título 1 a 5, Título repetido no começo
- **D · Citações:** as Escolhas do autor (todas, as básicas também, para estarem juntas)
- **E · Ilustrações:** Figura, Tabela, Quadro (com a identificação e a fonte de cada uma)
- **F · Notas:** Nota de rodapé
- **G · Referências:** Lista de referências

Cada item do índice mostra o painel do elemento como ele é hoje, mas sem as abas (item 8): uma lista só, com o nome do grupo como título pequeno.

### 5.6 Todas as linhas do painel, cada uma Básica (B) ou Avançada (A)

Conferido no código em 09/12/2026 (`PROPRIEDADES_DO_PAINEL`, em `src/modelos/painel.ts`). Os nomes são os que o painel mostra. Quando uma linha é lida num elemento de cima, isso vem entre parênteses ("em Títulos"): mudar ali muda para todos os níveis.

**A · Página e tipografia**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Texto | Fonte, Tamanho, Entrelinha, Alinhamento, Recuo da primeira linha | Hifenização |
| Parágrafo | — (a fonte, o tamanho e a hifenização são as do Texto) | Alinhamento, Entrelinha, Recuo da primeira linha, Espaço antes, Espaço depois (só dos parágrafos comuns; o Texto vale para todos os blocos) |
| Página | Margem superior, Margem inferior, Margem esquerda, Margem direita, Papel, Impressão | Margens, inverter no verso; Numeração das linhas; Numeração das linhas, contagem; Numeração das linhas, lado; Colunas; Espaço entre as colunas; Imagem de fundo; Imagem de fundo, tamanho |
| Número da página | Posição | Distância vertical, Distância lateral, Contar desde, Mostrar desde, Tamanho, Página no verso, posição do número |
| Número antes do texto | — | Algarismos |
| Número no texto | — | Algarismos, Contagem |
| Cabeçalho | — | Título curto, Título da seção, Posição, Destaque, Tamanho, Sobrenome do autor |
| Listas | — | Marcador em sequência, Marcador sem sequência, Marcador da sub-lista, Recuo à esquerda, Recuo a mais da sub-lista, Entrelinha, Alinhamento |
| Citação longa | Tamanho, Recuo à esquerda | Entrelinha, Recuo dos parágrafos seguintes, Espaço antes, Espaço depois, Alinhamento, Ponto final |

**B · Abertura e paginação**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Capa | — | Peças do topo, Peças do meio, Peças do pé, Posição do meio, Formato da data (em Abertura) |
| Folha de rosto | — | as cinco da capa, Rótulo do orientador, Rótulo do professor |
| Folha de aprovação | — | as cinco da capa |
| Página de título | Modo quando o trabalho é artigo | Campos no modo estudante, Campos no modo profissional, Posição do meio, Entrelinha, Formato da data (em Abertura), Ocupa uma página própria |
| Ficha catalográfica | — | Contada, Posição na página, Largura |
| Errata | — | Título, Colunas, Fios |
| Dedicatória | — | Posição |
| Epígrafe | — | Autoria, Posição |
| Agradecimentos | — | Título, Página nova |
| Resumo | — | Título em português, em inglês, em espanhol, em francês, em italiano e em alemão; Entrelinha; Recuo da primeira linha; Página nova; Texto em página nova (em Abertura) |
| Palavras-chave | — | Rótulo em português, em inglês, em espanhol, em francês, em italiano e em alemão; Destaque do rótulo; Separador; Final; Espaço antes; Recuo da primeira linha |
| Sumário | Níveis | Título, Ligação até a página, Página nova, Entradas, Recuo de cada nível, Destaque, nível 1 a nível 5 |
| Lista de ilustrações, Lista de tabelas | — | Título, Ligação até a página (em Listas), Página nova |
| Lista de siglas, Lista de símbolos | — | Título, Ordem, Destaque do termo, Página nova |
| Glossário | — | Título, Destaque do termo, Separador do termo, Página nova |
| Apêndice, Anexo | — | Rótulo, Separador, Maiúsculas, Título na linha de baixo, Letra quando há um só, Página nova, Folha que separa, Folha que separa, texto, Folha que separa, número |
| Índice remissivo | — | Título dos assuntos, Título dos nomes, Título do índice geral, Subtítulo dos assuntos, Subtítulo dos nomes, Recuo do subcabeçalho, Destaque das remissivas, Páginas seguidas, Página nova |
| **Cada peça** da capa, da folha de rosto, da folha de aprovação e da página de título (Instituição, Curso, Autor, Título, Subtítulo, Título em outro idioma, Natureza, Orientador, Disciplina, Cidade, Ano, Data de entrega, Texto a mais, Identificação e disponibilidade) | — | Posição, Afastar, Espaço antes, Destaque, Tamanho, Entrelinha |
| Peça Título | — | as seis de cada peça, Subtítulo |
| Peça Área de concentração | — | as seis de cada peça, Rótulo |
| Peça Data de aprovação | — | as seis de cada peça, Rótulo, Sem data, Cidade antes da data, Formato da data (em Abertura) |
| Peça Datas de submissão e aprovação | — | as seis de cada peça, Rótulo da submissão, Rótulo da aprovação, Formato da data (em Abertura) |
| Peça Afiliação | — | as seis de cada peça, Forma, Números |
| Peça Banca | — | Posição, Afastar, Espaço antes, Rótulo, Destaque do rótulo, Largura da linha, Espaço para a assinatura, Separador da função, Função do orientador, Função, Instituição, Tamanho |
| Peça Nota do autor | — | Posição, Afastar, Espaço antes, Rótulo, Destaque do rótulo, Tamanho |
| Peça Logo | — | Posição, Afastar, Espaço antes, Largura |

As peças ficam todas nas Avançadas porque se arrumam melhor vendo a folha, no ⚙ de cada peça, na Abertura.

**C · Títulos**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Título 1 | Destaque, Posição, Tamanho, Página nova | Texto depois, Numerar sozinho, Maiúsculas sozinho, Espaço antes (em Títulos), Espaço depois (em Títulos), Final na mesma linha (em Títulos), Forma do número (em Títulos), Ponto depois do número (em Títulos), Seção primária, em frente e verso |
| Título 2 a 5 | Destaque, Posição, Tamanho, Página nova | as mesmas do Título 1, menos "Seção primária, em frente e verso" |
| Título repetido no começo | — | Repetir no começo do texto |

**D · Citações** (as Escolhas do autor da ABNT; outro modelo tem as dele, com o mesmo critério)

| Escolha | B ou A |
|---|---|
| Como citar | B |
| Sobrenome entre parênteses | B |
| Obras com quatro ou mais autores | B |
| Destaque do título na lista | B |
| Prenomes na lista de referências | B |
| Autores diferentes com o mesmo sobrenome | A |
| Sigla da instituição autora | A |
| Aviso de grifo seu na citação | A |
| Aviso de tradução sua na citação | A |
| Obra original da citação de citação | A |
| Obras consultadas | A |

**E · Ilustrações**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Figura | Numeração (em Ilustrações; vale para a figura, a tabela e o quadro) | Posição, Espaço antes, Espaço depois, Lugar da identificação, Alinhamento da identificação, Alinhamento da fonte, Largura do título e da fonte (em Ilustrações), Espécies (em Ilustrações) |
| Tabela | (a Numeração, já na Figura) | Rótulo, Posição, Espaço antes, Espaço depois, Fios, Alinhamento das células, Largura, Entrelinha, Tamanho, Em mais de uma página, Indicações, Posição das indicações, Lugar da identificação, Alinhamento da identificação, Alinhamento da fonte, Largura do título e da fonte (em Ilustrações) |
| Quadro | (a Numeração, já na Figura) | as da Tabela, sem o Rótulo e com Espécies (em Ilustrações) |
| Identificação (de todas) | — | Separador, Destaque do número, Título na linha de baixo, Destaque do título, Entrelinha |
| Fonte e nota (de todas) | — | Rótulo da fonte, Fonte quando é sua, Rótulo da nota, Destaque do rótulo da nota, Fonte dentro da nota, Tamanho, Entrelinha |

**F · Notas**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Nota de rodapé | Lugar das notas, Numeração das notas | Tamanho, Entrelinha, Filete, Linhas seguintes, Título das notas de fim |

**G · Referências**

| Elemento | B: Básicas | A: Avançadas |
|---|---|---|
| Lista de referências | Título, Listas | Ordem, Título das obras consultadas, Fonte, Tamanho, Entrelinha, Espaço entre as referências, Recuo das linhas seguintes, Alinhamento, Página nova |

**Fora da janela, de propósito:** as regras de citação do painel (as linhas de "Citações e referências", que só o Editor de modelo mostra) e as palavras do modelo em cada idioma (H · Idiomas). As duas são do modelo, e não do trabalho.

### 5.7 O tamanho e a ordem

Dois PRs, no Sonnet (o desenho está feito aqui):
1. **a janela com as Básicas e os menus:** as abas novas, as seis seções das Básicas lendo as linhas do painel, Ctrl+, e os menus abrindo a seção certa;
2. **as Avançadas:** o índice, a busca, o "Só o que mudou", as abas do painel (item 8) e a página saindo do painel (pendência 5).

**A conferir na parte:** se o componente da linha do painel completo (`src/editor/PainelCompleto.tsx`) se separa bem da coluna da direita, para a janela desenhá-lo sem copiar código. Se não se separar, a parte começa por essa separação, sem mudar a tela.

---

## 6. O que fica de fora

**Visual novo, para o redesenho (depois da V2):**
- **o texto muda de lugar quando a coluna da direita abre:** a coluna do texto, centrada, pula uns 250 px para a esquerda e fica mais estreita ao abrir a Prévia ou o painel, e o texto se rearruma (foto [revisao/14-previa-o-texto-muda-de-lugar.png](revisao/14-previa-o-texto-muda-de-lugar.png)). Corrigir mexe na disposição aprovada no protótipo (a coluna centralizada); o Ulysses abre os painéis sem mexer no texto, e o redesenho, que já vai tratar da coluna de 62 a 68 caracteres, é o lugar;
- **o contorno azul em volta do bloco onde se escreve:** todo parágrafo com o cursor ganha uma caixa de contorno contínuo. É o desenho aprovado ("contínuo cobalto ao selecionar"), mas, para quem só escreve, é uma moldura em volta de cada linha; o iA Writer e o Bear não desenham nada em volta do texto. Junto da citação mais quieta.

**Ideias novas, para "Depois da V2":**
- **"Citar" a partir do cartão da obra** na gaveta (hoje só se cita pelo "@" e pela janela de citar): o caminho de volta do "ir até a citação", que já está lá;
- **o trabalho abrir no lugar onde a pessoa parou de escrever** (hoje, com a Abertura aberta, ele abre na capa): só lembrar a posição do cursor, mas é um dado novo guardado no trabalho;
- **a janela de configurações mostrar quantos blocos têm "só este" em cada linha:** uma informação que hoje não existe.
