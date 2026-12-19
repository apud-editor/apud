# Estado da V2: R7c (a lista final da revisão)

Modelo: **Fable 5.2** (escolha do Francisco, 13/12/2026; o `CLAUDE.md` continua falando só de Opus e Sonnet, e esta parte não muda essa regra). É a terceira e última parte da etapa 7, a revisão final. Rodou ao mesmo tempo que a R7u (cinco correções que não esperaram a lista), em outra sessão; quem entrar por último refaz sobre o `main`.

## O que foi feito
- **O programa não mudou** (nada em `src-tauri/`, `modelos/`, `testes/` nem no `package.json`; em `src/`, só um arquivo de teste). O prompt pedia que nenhuma linha de código mudasse; **o Francisco escolheu, em 19/12/2026, corrigir aqui o teste instável da linha 78** (`src/telas/obras/tela-biblioteca.test.tsx`, "arrastar um arquivo de obras para a Biblioteca…"), porque o check "testes" do PR desta parte caiu nele duas vezes e o `main` também estava vermelho por ele desde a R7u. A causa: o teste esperava um tempo fixo de 80 ms pela obra lida do arquivo, e a máquina do GitHub, ocupada, passa disso. Agora ele espera a obra aparecer na janela (até 3 s). Com o computador ocupado de propósito, falhava 3 vezes em 3 antes da correção e passou 4 em 4 depois.
- **A lista final:** `documentos/revisao-final/R7c-lista-final.md`. Junta a R7a (38 problemas), a R7b (22) e a análise da interface feita no Projeto em 19/12/2026 (34) numa lista só: **79 linhas** (3 altas, 27 médias, 49 baixas), em 13 causas comuns, com 15 perguntas para o Francisco, a proposta de partes e "O que funciona bem".
- **A análise do Projeto:** `documentos/revisao-final/analise-do-projeto.md`, copiada como veio no prompt, para a lista poder apontar para ela.
- **As pendências:** o grupo "Etapa 7" virou "Etapa 7, as correções", que aponta para a lista. Fecharam as que a R7a e a R7b disseram que podiam fechar; as que continuam apontam para a linha da lista.
- **A conferência no app:** o `main` do PR #238 no Chrome (`npm run dev`), guiado pelo Playwright (um programa que clica, digita e mede sozinho), com o "Trabalho de teste do Apud", a 1400 × 900 e a 1000 × 760 px, nos dois temas. Os cliques foram com o mouse de verdade (apertar e soltar no ponto da tela), e não só pelo teclado. As ferramentas ficaram numa pasta temporária, fora do projeto.

## O que faltou das origens
- **O uso do Francisco no Windows:** o roteiro ainda não foi feito. A lista saiu sem ele; o que vier entra depois, no Projeto.
- **O fim do prompt chegou cortado na primeira vez,** no meio da linha 34 da análise do Projeto. O Francisco colou o prompt de novo no mesmo dia, e o fim entrou: a linha 34 inteira (`analise-do-projeto.md`; na lista, a linha 19) e a parte "O que já está bom e não deve mudar" (na lista, em "O que funciona bem"). Nada foi inventado no intervalo: a linha 34 tinha entrado pelo que a R7a (M4, G7) e a R7b (6.2) dizem do mesmo assunto.

## O que a conferência no app mostrou
- **Tudo o que só a análise viu se repetiu:** o salvamento que falha (provocado: 20 segundos falhando, só a letra de 12,5 px no pé), o ⚙ sem o alcance, o menu Inserir e a "/" (22 e 28 itens), os 15 controles da janelinha da citação, os 21 campos de "Nova obra", a janela Exportar sem aviso de dados faltando (8 obras com a etiqueta no trabalho de teste), o F1, o menu Arquivo, o Ctrl+S (o código nem tem o atalho), o Editor de modelo ("ainda não salvo" com "Nada por salvar", "Da ABNT" 13 vezes), as quatro fileiras da gaveta, o traço dentro da lista do "@", o erro do tamanho 80 no canto oposto, o "(sem autor)", os créditos soltos, a frase da Estrutura.
- **As medidas da análise conferem:** a Prévia cobre 45% do texto a 1280 px, 68% a 1093 px e 80% a 1000 px; da alça sobram 12 px (margem curta) e 4 px (a 1000 px, com as Referências).
- **Onde as origens contavam diferente:** a R7a dizia que o menu Inserir "rola por dentro e não passa da tela", e a análise, que é comprido demais: as duas coisas são verdade (818 px numa janela de 900). A Contagem de palavras só rola quando a janela tem menos de uns 860 px de altura: a 900 px não há o que alcançar.
- **Três coisas novas:**
  1. o clique perdido das listas do "@" e da "/" vale também para o ";" (a segunda obra) e o "#" (a referência cruzada), e nesses dois o que foi digitado fica escrito no texto (linha 1; a R7u corrigiu as quatro);
  2. a janelinha da citação abre por cima do cabeçalho mesmo com uma obra só, a 1400 × 900 px (linha 4; continua depois da R7u: é o resto da linha 4, na parte D);
  3. o ⚙ sem o alcance vale para todo bloco, e não só para a citação longa: ele muda só aquele bloco, calado, e o menu da barra abre em "Iguais" (linha 8).
- **A linha 34 da análise, conferida depois que o fim do prompt chegou:** a barra, a tira e o menu aberto estão fora dos pontos de referência, e "Escolhas do autor" se repete (confere). No Localizar, só o cartão do Ctrl+H está fora: a barrinha do Ctrl+F já é uma área de busca com nome. No Editor de modelo não há salto de nível nos títulos; o que há é a página aberta (por exemplo, "Parágrafo") sem título próprio, com os títulos dela ("Aparência", "Opções", de nível 4) vindo logo depois de "Idiomas", o último grupo do índice (nível 3), como se fossem dele.
- **A R7u entrou no `main` antes desta parte** (PR #239), e este ramo foi refeito sobre ele. As linhas 1, 2, 4, 5 e 17 da lista passaram a "feito na R7u". Refeito no app, com o mouse, no código já junto: o clique insere nas quatro listas ("@", ";", "/" e "#") e o cursor fica no texto; "@si" marca Silva; a janelinha da citação mostra os botões do pé a 1400 × 900 e a 1000 × 760 px e não passa da barra de estado; "Nova obra" da Biblioteca fecha com o Esc, avisa "Obra não salva" e volta com o que foi escrito em "Continuar". O cursor no trabalho novo (linha 17) não foi refeito aqui: tem os testes da R7u. **Sobraram dois restos:** a janelinha da citação ainda abre por cima do cabeçalho (linha 4, parte D, junto com a pendência 43c), e a coluna Referências do trabalho joga fora a obra pela metade quando fecha, sem aviso (pendência 43a, refeito: confere; é o resto da linha 5, de peso alto pela régua, na parte F).
- **Um achado não se repetiu e saiu da lista:** o botão sem nome no índice "Regras do modelo" do Editor de modelo, visto de passagem pela R7b. A árvore de acessibilidade mostra todos os botões do índice com nome.

## Decisões desta parte
- **A régua do peso** é a do prompt (alto: impede ou perde; médio: atrapalha uma tarefa comum, ou impede o leitor de tela ou o teclado; baixo: acabamento). A análise usa quatro pesos; a "crítica" virou alto, e cada "alta" e "média" foi posta na régua de três. A seção "Onde os pesos mudaram" da lista diz, linha por linha, o que as origens davam e por que ficou assim.
- **O trabalho que não salva (linha 49) ficou médio, e não alto:** nada se perde enquanto o Apud está aberto, e ele não deixa sair sem salvar (conferido). É o mais grave dos médios.
- **O que reabre uma decisão não entrou como correção:** virou pergunta. Além das treze perguntas que o prompt pede, entraram duas, porque mudam a disposição de uma tela: o menu Ajuda com o Arquivo (pergunta 13) e as fileiras da gaveta Referências (pergunta 12).
- **Os repetidos do prompt conferem,** com dois ajustes: a alça coberta (G6, A2 e P9) ficou numa linha só, com os dois lugares (o texto e a Abertura); e do grupo "E5, C2, P6, P12 e P13" saíram três linhas, porque são três coisas da mesma janelinha: o Esc e o "OK" (linha 6), os 15 controles (linha 7) e o vermelho cheio (linha 40).
- **As partes propostas têm nomes provisórios** (A a O): quem dá o nome e a ordem é o planejamento no Projeto.
- **As pendências 1 e 5 do grupo R2d** (a barra de contexto sobre a linha da Abertura; o cursor no Editor de modelo) ficaram como estavam: nenhuma das duas revisões falou delas.

## As pendências
- **Fechadas** (foram para o fim de `pendencias-resolvidas.md`): 2 e 3 do grupo R2d; 20; 25; 36 (a e b); 37f; 41c; 42d.
- **Continuam, apontando para a lista:** 4 do R2d (linha 13); 6 do R2d (linha 19); 14 (linha 48); 32 (linha 59 e U2); 34a (linhas 4 e 7); 37b (U3) e 37g (linha 63); 39a (linha 68); 40c (U4); 42c (U5), 42g (U7) e 42h (U6); 1, ver com pessoas (U1).

## A conferir no Windows
Nada novo para conferir: a parte não mudou o app. O que as três partes da etapa 7 não puderam ver daqui virou um item só em "A conferir no Windows pelo Francisco" (`documentos/pendencias.md`), sem repetir o que já estava lá. A lista está no fim de `R7c-lista-final.md`.

## Próxima
O Francisco lê a lista e responde às 15 perguntas no Projeto. As correções são planejadas lá, como partes próprias. A R7u (as cinco correções que não esperaram) entrou no `main` antes desta parte, no PR #239.
