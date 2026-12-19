# Estado da V2: R7b (a revisão final de começar e organizar, das obras e do código comum)

Modelo: **Opus 5.5**, como o prompt pede. Etapa 7, a revisão final; rodou junto com a R7a (a escrita), em outra sessão. As duas só escrevem documentos, em arquivos diferentes; quem entrar por último refaz sobre o `main`. **A próxima:** a R7c (Fable), quando a R7a e a R7b estiverem no `main`.

## O que foi feito
- **Nenhuma linha de código mudou** (nada em `src/`, `src-tauri/`, `modelos/`, `testes/` nem no `package.json`).
- A revisão dos seis caminhos (Trabalhos; Começar; Importar e Exportar; Preferências e Modelos; as obras; o código comum) no Chromium, pelo Playwright e pelo axe-core numa pasta temporária, nos dois temas, a 1400 e a 1000 px, com e sem movimento reduzido e pelo teclado, só com trabalhos de teste.
- **O relatório:** `documentos/revisao-final/R7b-organizar-obras-codigo.md`, com os problemas por caminho e o peso de cada um, a conta das tarefas T1, T6, T7 e T8, o que funciona bem, o que não foi visto daqui, as pendências da etapa 7 nestes caminhos e as duas perguntas da R6m-2 em foto.
- **As fotos citadas:** `documentos/revisao-final/fotos/R7b/` (18).

## O resultado
0 altos, 7 médios e 15 baixos. Nenhum caminho desta metade perde nem corrompe um arquivo. Os cinco mais graves:
1. Ao criar um trabalho com seções (ou importar um `.docx`), o cursor fica no começo do primeiro título, e o que se digita entra no título.
2. Um Artigo, uma Resenha ou um Fichamento na ABNT nascem sem título e sem autor no PDF.
3. Uma obra apagada da Biblioteca volta para ela quando se abre um trabalho antigo que a usa.
4. A janela põe o foco num botão fora da ordem do Tab (nas Preferências, em "Sistema"), e o Tab seguinte pula para o fim.
5. Na coluna Referências, a 1000 px, "Importar…" e "Exportar…" ficam sem nome para o leitor de tela (a troca do `title` pelo `data-dica` na R6n-2 levou o nome).

**A suspeita da Gelasio:** no Windows não acontece (o motor do PDF só carrega as letras que o Apud entrega e 16 arquivos do Windows pelo nome); acontece só nos testes, que também leem as letras do computador.

## Decisões desta parte
- Os pesos seguem o prompt (alto: impede ou perde dados; médio: atrapalha uma tarefa comum; baixo: acabamento).
- **As pendências não mudam nesta parte:** o relatório diz, de cada uma do grupo "Etapa 7" nestes caminhos, se pode fechar ou se incomoda; quem as move é a R7c, com a lista final (o `CLAUDE.md` pede as pendências em todo PR, e o prompt da etapa 7 entrega só a lista).
- A foto do ✕ da janela no escuro foi montada na prévia com as classes e o CSS do `ControlesDaJanela` (o controle só aparece no programa).

## A conferir no Windows
Nada novo para conferir: a parte não mudou o app. O que não foi visto daqui está no fim do relatório, para o roteiro do Francisco.

## Depois da entrega
- **19/12/2026, o círculo do "Selecionar":** o Francisco pediu as alternativas e escolheu a **B, o quadrado azul cheio com o ✓** (a caixa de marcar comum). Fotos das quatro opções em `documentos/revisao-final/fotos/R7b/decisao-circulo-quatro-opcoes-*.png`; a decisão está no relatório ("As duas perguntas da R6m-2") e em `reforma-decisoes-visual.md`. Nenhum código mudou: a troca da peça `Selecionar` fica para a parte das correções.
- **19/12/2026, o ✕ que fecha o Apud:** o Francisco respondeu que fica como está (rosa no escuro, vermelho no claro). As duas perguntas da R6m-2 estão respondidas.
