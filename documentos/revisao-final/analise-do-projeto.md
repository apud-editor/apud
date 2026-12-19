# A análise da interface feita no Projeto (19/12/2026)

**O que é este arquivo.** A terceira origem da lista final da etapa 7 (`R7c-lista-final.md`), ao lado da R7a e da R7b. A análise foi feita no Projeto do Claude, a pedido do Francisco, e chegou colada no fim do prompt da R7c. O texto abaixo está **copiado como veio**, sem correção. Na lista final, os problemas dela são "P1" a "P34" (o número da coluna "Nº").

**Está inteira.** Na primeira vez, o prompt chegou cortado no meio da linha 34; o Francisco colou o prompt de novo no mesmo dia (19/12/2026), e o fim (a linha 34 e "O que já está bom e não deve mudar") entrou aqui.

---

## A análise da interface (feita no Projeto, 19/12/2026)
Feita no Projeto a pedido do Francisco, no app de verdade (`main` no PR #236, pelo navegador), com o trabalho de teste: 35 telas a 1400 px (claro) e a 1000 px (escuro), o axe-core (leitor automático da WCAG), tempos medidos e casos de borda provocados. Não foi feita no Windows nem com leitor de tela.

Severidade: **crítica** (impede a tarefa ou perde o que foi escrito), **alta** (leva a erro ou esconde algo importante), **média** (atrapalha uma tarefa comum), **baixa** (acabamento). "Reabre decisão" marca a proposta que muda algo já aprovado: só vale com o sim do Francisco.

### Crítica

| Nº | Elemento afetado | Princípio | Correção | Proposta de redesenho |
|---|---|---|---|---|
| 1 | Listas do "@" e da "/": clicar numa linha fecha a lista e não insere nada (testado em "@silva", "Nova obra" e "/tab"; com Enter funciona, e o menu Inserir também) | Affordance; Jakob; Nielsen 1 | Em `src/pecas/Menu.tsx`, `escolher` fecha antes de escolher; o `fechar()` de `src/editor/arroba.ts` apaga o comando, e o `confirmar` seguinte não faz nada. Escolher antes de fechar, com teste de clique. Conferir as outras listas da mesma peça (";" e "#") | O desenho não muda: clicar passa a valer o mesmo que Enter |
| 2 | Janela "Nova obra" da Biblioteca: o Esc fecha e joga fora o que foi escrito; ao reabrir, vem vazia | Nielsen 3 e 5; estados de borda | Guardar o que foi escrito quando a janela fecha sem salvar. Conferir se "Editar" faz o mesmo | Sem pergunta: fecha e mostra o aviso "Obra não salva · Continuar"; "Nova obra" volta preenchida, com "Limpar" |

### Alta

| Nº | Elemento afetado | Princípio | Correção | Proposta de redesenho |
|---|---|---|---|---|
| 3 | Ordem da lista do "@": "@si" e "@sil" marcam Brasil (2001) antes de Silva; "@cos" marca Dias e Lopes antes de Costa. O Enter cita a obra errada | Nielsen 5; Tesler; Postel | Ordenar pelo lugar do acerto: começo do sobrenome, começo de palavra do título, meio de palavra. "Mais citadas em cima" vale dentro de cada grupo e na lista sem busca | O pedaço digitado aparece em negrito na linha, para mostrar por que a obra está ali |
| 4 | Localizar: "Silva" dá "1 de 1", com "(Silva, 2019, p. 15)" no mesmo parágrafo. A busca não lê as citações | Jakob; Nielsen 1 | Incluir na busca o texto das citações e das referências cruzadas; conferir as notas de rodapé | A citação achada ganha o mesmo amarelo. No Substituir, ela é pulada, com "2 em citações" ao lado da conta |
| 5 | Prévia em janela menor que 1360 px: cobre 45% do texto a 1280 px, 68% a 1093 px (notebook de 1366 px com a tela do Windows em 125%) e 80% a 1000 px; a Estrutura fica aberta ao lado | Nielsen 1 e 6; Hierarquia Visual | Tirar a Estrutura também nessas larguras e levar o texto para o espaço livre | De 1200 a 1359 px, texto (500 px ou mais) e Prévia lado a lado. Abaixo de 1200 px, a Prévia ocupa o lugar do texto, com a troca "Texto / Prévia" no alto. **Reabre decisão (R6e)** |
| 6 | Esc ao editar: na nota guarda, na citação descarta, em "Nova obra" perde | Nielsen 4 e 5 | Uma regra só: o Esc fecha e guarda; o Ctrl+Z desfaz | Citação e nota sem "OK", "Cancelar" e "Salvar": o que se muda vale na hora. **Reabre decisão (R6i e R6b)** |
| 7 | "Não salvo: tentando de novo": letra pequena no canto de baixo, sem ação | Nielsen 1 e 9; estados de borda | Depois de algumas tentativas, mostrar um aviso que não some sozinho | "Não consegui salvar o trabalho · Tentar agora · Salvar uma cópia em…" |
| 8 | Referências a 1000 px: "Importar" e "Exportar" viram ícones sem nome para o leitor de tela | WCAG 4.1.2 | Dar nome e dica aos dois botões | Os dois entram num "⋯" da gaveta, com o nome escrito |
| 9 | Alça de arrastar o bloco: o ⚙ a cobre. Sobram 12 × 28 px a 1400 px e 4 × 28 px a 1000 px (a ficha pede 24 × 30) | WCAG 2.5.8; Fitts | Reservar à esquerda do texto a largura dos dois botões | Com margem curta, alça em cima e ⚙ embaixo, os dois com 24 px |
| 10 | ⚙ da citação longa: não diz se muda só este bloco ou todos os iguais (na nota e na barra, diz) | Nielsen 1 e 4 | Mostrar o alcance em todo ⚙ | A mesma linha "Só este / Iguais" da barra no alto da janelinha, com "Muda 2 citações longas" |

### Média

| Nº | Elemento afetado | Princípio | Correção | Proposta de redesenho |
|---|---|---|---|---|
| 11 | Menu Inserir (22 itens, 14 num grupo só) e lista da "/" (28 itens, 829 px de altura numa janela de 900) | Hick; Miller; Gestalt (proximidade) | Dividir "No texto" e limitar a altura | Altura de até 420 px. Seis primeiros: Citação, Figura, Tabela, Quadro, Nota, Citação longa. Depois, grupos "Citar", "Mostrar", "Organizar", "Página" e "Partes do trabalho". Vale para os dois |
| 12 | "Remover citação" e "Remover nota": vermelho cheio ao lado do botão principal, numa ação que o Ctrl+Z desfaz | Hierarquia Visual; Fitts; Nielsen 5 | Deixar o vermelho cheio só nas confirmações, como diz a ficha | Letra vermelha sem fundo, sozinha à esquerda do pé |
| 13 | Janelinha da citação: 15 controles; "tirar da lista de referências" e "Texto antes e depois" parecem texto comum | Affordance; Miller; Gestalt (semelhança) | Dar cara de botão às ações e padronizar a maiúscula | À vista: obra, página, forma no texto e resultado. O resto num "⋯". **Reabre decisão (R6i)** |
| 14 | "Nova obra": 21 campos numa janela de 852 px; a coluna "Como fica na lista" fica vazia até haver título | Hick; Miller; Tesler | Mostrar primeiro os campos que a norma pede para o tipo de obra | Primeiro só a busca (DOI, ISBN, endereço, título) e "Preencher à mão"; achou, mostra a referência pronta com "Salvar" e "Conferir campos". **Reabre decisão (R6j)** |
| 15 | Exportar: nada avisa que há obras com dados faltando | Nielsen 5; Pico-Fim | Contar as obras citadas com dados faltando antes de salvar | Uma linha discreta na janela: "5 obras com dados faltando · Ver", com o número real. Não impede exportar. **Reabre decisão (poucos avisos)** |
| 16 | Depois de exportar: aviso pequeno no canto, que some em 8 segundos | Pico-Fim; Nielsen 1 | Manter o aviso até a pessoa agir ou voltar a escrever | "PDF salvo: nome.pdf", com "Abrir" como botão principal e "Mostrar na pasta" ao lado |
| 17 | Sem ajuda nem lista de atalhos: não há menu Ajuda, e o F1 não faz nada | Nielsen 6 e 10; Jakob | Criar um lugar único | Menu "Ajuda": "Atalhos do teclado" (F1), com busca, e "Sobre o Apud" |
| 18 | Menu Arquivo: não tem "Novo trabalho" nem "Duplicar" | Jakob; Nielsen 7 | Trazer as ações que hoje só existem na lista de trabalhos | Novo trabalho… (Ctrl+N), Duplicar, Mostrar na pasta; um traço; o que já existe |
| 19 | Ctrl+S: não mostra nada | Jakob; Nielsen 1 | Salvar na hora e mostrar | O ponto pulsa e o texto vira "Salvo às 11:03" |
| 20 | "Exportar…" em azul cheio o tempo todo na tela de escrever | Hierarquia Visual | Tirar o destaque permanente | Botão de contorno, no mesmo lugar. **Reabre decisão (desenho da moldura)** |
| 21 | Editor de modelo: "ainda não salvo" no alto e "Nada por salvar" embaixo ao mesmo tempo; "Da ABNT" em toda linha | Nielsen 1 e 8; Gestalt (figura e fundo) | Um estado só; marcar apenas o que difere | No alto, "Cópia da ABNT · sem mudanças". Sem "Da ABNT" nas linhas; a linha mudada ganha o valor em azul e "Voltar" |
| 22 | Gaveta Referências: quatro fileiras de controles antes da primeira obra | Hick; Hierarquia Visual | Juntar o que é de uso raro | Busca e "Nova obra" numa fileira; a ordem, Selecionar, Importar e Exportar num "⋯" |
| 23 | Contagem de palavras e tabela larga a 1000 px: a área que rola não é alcançada pelo teclado | WCAG 2.1.1 | Deixar a área receber o foco | Sem mudança de desenho, só o contorno de foco |
| 24 | Lista do "@": o traço antes de "Nova obra" quebra a leitura da lista pelo leitor de tela | WCAG 1.3.1 | Tirar o separador de dentro da lista ou escondê-lo do leitor | Sem mudança de desenho |
| 25 | Tamanho fora do limite (80): o erro aparece no canto oposto da tela | Gestalt (proximidade); Nielsen 9 | Mostrar o erro junto do campo, como a ficha já pede no "Outro" | "De 6 a 72 pt" na linha de apoio do próprio menu |

### Baixa

| Nº | Elemento afetado | Princípio | Correção | Proposta de redesenho |
|---|---|---|---|---|
| 26 | Biblioteca: obra sem autor aparece como "(sem autor)"; na gaveta, aparece pelo título | Nielsen 4 | Um jeito só | O título em negrito, como na gaveta e na própria norma |
| 27 | Textos cortados: a dica das duas buscas de obra, o resumo da Abertura e as etiquetas "só este: num…" | Nielsen 1; Estética | Textos que cabem | "Buscar obra"; "Abertura · 7 partes", com o número real; só "só este", com o detalhe ao passar o mouse |
| 28 | Botão do Modo foco: o ícone é o de "tela cheia" | Jakob; Signifiers | Trocar o ícone | Um ícone de linhas com a do meio em destaque. **Reabre decisão (ícones)** |
| 29 | "Não consegui falar com o Crossref" | Nielsen 2 e 9 | Falar a língua de quem usa | "Não consegui buscar a obra. Confira a internet ou preencha à mão." |
| 30 | "Fechar" em azul cheio em Contagem e Preferências | Hierarquia Visual | Azul cheio só para a ação que conclui algo | Botão de contorno |
| 31 | Ponto azul nos assuntos das Configurações: igual ao ponto de "Salvo" | Gestalt (semelhança); Nielsen 4 | Outro sinal para "tem mudança" | O número de mudanças em cinza, como em "Fora da norma 5" |
| 32 | Linha de créditos: solta, longe do pé, em Trabalhos, Modelos e Biblioteca | Gestalt (proximidade); Estética | Prender ao pé da janela | Na última linha, em cinza. Não tirar: a licença do motor pode exigir o crédito à vista; conferir antes de mexer |
| 33 | Estrutura: a frase "obras citadas, na forma da norma" embaixo de REFERÊNCIAS | Nielsen 8 | Tirar a frase (a regra é não ter explicação na tela) | Só "REFERÊNCIAS" |
| 34 | Barra, tira da direita, menus e Localizar fora das regiões da página; "Escolhas do autor" repetido; títulos fora de ordem no Editor de modelo | WCAG 1.3.1 (boa prática) | Dar região e nome a cada área | Sem mudança de desenho |

### O que já está bom e não deve mudar
- **Tempo de resposta (Doherty):** a tecla responde em 39 ms (pior caso: 51); o trabalho de 33 páginas abre em 0,65 s; a primeira Prévia leva 2,2 s e avisa que está montando.
- **Contraste (WCAG AA):** nenhuma falha apontada nas telas medidas, nos dois temas. O modo foco é mais claro de propósito.
- **Estados de borda:** lista vazia, busca sem resultado, título em branco e DOI sem internet têm mensagem no lugar certo.
- **Voltar atrás:** apagar um trabalho manda para a Lixeira, com "Desfazer".
- **Dark patterns:** nenhum encontrado. "Cancelar" está sempre à vista, nada vem marcado contra a pessoa e não achei no código envio de dados de uso.
