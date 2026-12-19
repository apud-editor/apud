# Estado da V2: R8b (salvar e apagar sem surpresa)

Modelo: **Opus 5.5**. Etapa 8, as correções da revisão final. Roda ao mesmo tempo que a R8a (o teclado e o leitor de tela), em outra sessão: as duas mexem na `Gaveta.tsx` e na `TelaDoTrabalho.tsx`; a R8a cuida do foco e dos nomes, a R8b do rascunho da obra e do salvar. A que entrar por último refaz sobre o `main` e roda tudo de novo. Leva as linhas 49, 50, 64 e o resto da 5 da lista final (`documentos/revisao-final/R7c-lista-final.md`), com as pendências 43a e 43b. O PDF, o Word, o Markdown e o formato do `.apud` não mudaram. **O formato da biblioteca mudou** (a versão subiu para a 6; ver o item 4).

## O que mudou
1. **A obra pela metade na coluna Referências não se perde** (o resto da linha 5; pendências 43a e 43b). A mesma regra da janela da Biblioteca (R7u): fechar a coluna com uma obra começada guarda o rascunho e mostra o aviso "Obra não salva", com "Continuar", que reabre a coluna já no formulário, como estava.
   - **Vale para:** o ✕ e o Alt+R; abrir outro painel no lugar da coluna (a Prévia); sair do trabalho (pelo símbolo do Apud ou por "Abrir a Biblioteca"): o rascunho espera a volta, e a volta ao trabalho mostra o aviso. O modo foco e as Configurações não fecham a coluna (ela fica montada, escondida ou por baixo), e o formulário continua lá com o que foi escrito (conferido no Chrome). No modo foco, "Continuar" sai dele para mostrar a coluna.
   - **"Cancelar" descarta; salvar apaga o rascunho; sem nada escrito, a coluna fecha sem aviso.** "Nova obra" também volta com o rascunho; "Editar" tem um rascunho por obra.
   - **O rascunho é do trabalho:** a chave diz de onde ele é (o arquivo e a data em que o trabalho nasceu; a Biblioteca tem a dela). Um rascunho de um trabalho não aparece na Biblioteca nem em outro trabalho. Trocar o nome do arquivo leva o rascunho junto.
   - **43b:** o rascunho de uma obra achada pela busca (DOI, ISBN, título) volta com a faixa "de onde vieram os dados", na coluna e na janela da Biblioteca.
   - Ele continua na memória (`src/telas/obras/rascunho-da-obra.ts`), nunca em arquivo: fechar o Apud o esquece, como na R7u.
   - Onde: `src/telas/obra-pela-metade.ts` (o aviso e o "Continuar", `useObraPelaMetade`), `Gaveta.tsx` (a prop `rascunhos`: guarda a cada mudança e reabre o formulário), `TelaDoTrabalho.tsx` (abre e fecha a coluna), `JanelaDaObra.tsx` (a chave da Biblioteca e a faixa).
2. **O trabalho que não salva avisa** (linha 49). A primeira falha continua discreta ("Não salvo: tentando de novo", no pé), porque muitas passam sozinhas. Na 3ª tentativa seguida que falha, aparece um aviso de erro que não some sozinho: "O trabalho não está sendo salvo.", com o motivo em palavras simples quando se sabe (o arquivo "Somente leitura", o arquivo ou a pasta que sumiu, a permissão do Windows, o arquivo aberto em outro programa, o disco cheio), e os botões "Tentar agora" e "Salvar uma cópia em…".
   - **"Salvar uma cópia em…"** abre a janela "Salvar como" do Windows (título "Salvar uma cópia do trabalho", só arquivos `.apud`) e grava ali o trabalho inteiro, como ele está na tela (o comando novo `salvar_copia_do_trabalho`, que grava pelo `gravar_copia_do_trabalho` da crate `arquivos`). Na prévia do navegador, a cópia vai para Downloads.
   - **O aviso sai sozinho quando o trabalho volta a salvar.** Um aviso só, mesmo com cem falhas. Fechado pelo ✕ (ou depois de uma cópia salva), só volta se o trabalho salvar e depois parar de novo. "Tentar agora" que falha mostra o aviso de novo na hora.
   - **O texto que não abriria de novo** (`naoAbriria`, R0c-1) continua com a faixa dele, sem este aviso junto e sem oferecer a cópia. Sair sem salvar continua barrado, e nada é gravado por cima sem conferir (a cópia de antes da conversão, R0c-4, continua).
   - A gravação no Windows agora diz quando o arquivo está marcado como "Somente leitura" (antes o erro vinha em inglês).
   - Onde: `src/arquivos/aviso-de-nao-salvar.ts` (quando mostrar e tirar, e o motivo), `salvamento.ts` (conta as falhas seguidas), `armazenamento.ts` (`salvarCopiaEm`), `src-tauri/`.
3. **O Ctrl+S salva na hora** (linha 50): o ponto do "Salvo" pisca de novo, sem aviso. Se falhar, o aviso do item 2 aparece já na primeira falha (mesmo que tenha sido fechado antes). O Ctrl+S nunca abre a janela de salvar do navegador embutido, em nenhuma tela (`src/telas/ctrl-s.ts`, ligado no `App`). **No Editor de modelo,** o Ctrl+S abre a janela de salvar o modelo quando há mudanças (salvar um modelo pede o nome e o resumo das mudanças, então não dá para salvar "na hora"); sem mudanças, não faz nada.
4. **A obra apagada da Biblioteca não volta** (linha 64). Apagar lembra também as origens da obra (de que trabalho e com que dados ela veio), como já lembrava o código. Ao abrir um trabalho antigo que usa a obra, ele fica com a cópia dele, marcada "só neste trabalho", e a Biblioteca não a traz de volta. "Pôr na biblioteca" (`src/biblioteca/trava.ts`) esquece as origens lembradas, como já esquecia o código. Juntar não mudou. O comentário velho de `apagarDaBiblioteca` foi corrigido.
   - **O formato da biblioteca subiu para a 6** (o campo `origensApagadas`). Antes de subir, foi gravado um exemplo real da versão 5 (`src/arquivos/exemplos/biblioteca-versao-5.apudbiblioteca`, com uma obra apagada e uma juntada), e um teste abre esse arquivo: ele abre sem perder nada e é regravado na versão nova. Uma biblioteca de antes não tem o campo e abre como estava.

## O que a sessão decidiu sozinha
- **Sem "Limpar" na coluna:** a janela da Biblioteca tem "Limpar"; na coluna, "Cancelar" já descarta e "Nova obra" depois abre vazia. Um botão novo na coluna seria um elemento novo na tela, e não foi pedido.
- **O aviso aparece na 3ª falha seguida,** como o prompt pede: com a nova tentativa a cada 5 segundos, cerca de 10 a 15 segundos depois da primeira.
- **"Tentar agora" não dispensa o aviso:** se a tentativa falhar, ele volta na hora. O ✕ e a cópia salva dispensam até o trabalho salvar de novo.
- **No Editor de modelo,** o Ctrl+S abre a janela de salvar (item 3), e não salva sem ela.
- **A ligação com a R8a:** a R8a faz o Esc fechar o formulário da coluna (e não a coluna) e devolver o foco a "Editar". Esse fechar é o "Cancelar" do formulário, que descarta o rascunho. Quando as duas estiverem no `main`, conferir que o Esc com algo escrito segue a regra da Biblioteca (guarda e avisa); quem entrar por último liga o Esc ao rascunho (o `aoMudar` da prop `rascunhos` da `Gaveta`).
- **Um rascunho por lugar para "Nova obra":** um "@" que pede o formulário novo com outra obra troca o rascunho anterior de "Nova obra" desse trabalho.

## Os testes
Cada erro corrigido tem um teste que falha sem a correção (vistos falhar):
- a obra pela metade: `src/telas/obra-pela-metade.test.tsx` (nove: o ✕, a Prévia no lugar, sem nada escrito, Cancelar e salvar, "Nova obra", "Editar" por obra, a faixa da busca, sair e voltar, outro trabalho e a Biblioteca, trocar o nome); 8 dos 9 falham com a `Gaveta` de antes (o de "sem nada escrito" passa nas duas);
- a faixa na Biblioteca e o rascunho de um trabalho fora dela: dois em `src/telas/obras/rascunho-da-obra.test.tsx`;
- o aviso de não salvar: `src/arquivos/aviso-de-nao-salvar.test.ts` (sete), dois em `arquivos.test.ts` (a conta das falhas e o texto completo da cópia), um em `janela-que-nao-para.test.ts` (a cópia vai para o Rust) e dois testes em Rust (`cargo test` na crate `arquivos`: o "Somente leitura" e a cópia em outro lugar);
- o Ctrl+S: `src/telas/ctrl-s.test.tsx` (o navegador, o trabalho e o ponto que pulsa), `atalhos.test.ts` e o Editor de modelo em `editor-de-modelo-na-tela.test.tsx`;
- a obra apagada: `biblioteca.test.ts`, `guardada.test.ts` (o campo novo e o exemplo da versão 5) e `trava.test.ts`.

**Chrome** (o trabalho de teste, `npm run dev`): claro e escuro, a 1400 e a 1000 px, com e sem movimento reduzido, nenhum erro no console.
- A coluna: "Nova obra", um título, Alt+R → "Obra não salva" → "Continuar" volta com o título; o mesmo com a Prévia no lugar; o modo foco (Alt+M duas vezes) e as Configurações (⚙ e Esc) não perdem o formulário; Cancelar e fechar não avisa; sair para a tela Trabalhos e voltar mostra o aviso, e "Continuar" volta com o título.
- O salvar: o disco recusando (o `localStorage` cheio): a primeira falha só no pé; o aviso cerca de 11 segundos depois, com "O disco está cheio."; mais falhas não repetem o aviso; "Salvar uma cópia em…" baixa `Trabalho de teste do Apud.apud` e diz onde; o Ctrl+S com falha traz o aviso de volta; o disco de volta tira o aviso e mostra "Salvo".
- O Ctrl+S sem falha: "Salvo", sem aviso e sem a janela de salvar do navegador.
- As telas vizinhas: o aviso é a peça `avisar` de sempre, e a barra de estado e a janela da Biblioteca não mudaram de desenho (só de comportamento).

Fotos a 2× em `/mnt/project-files/R8b-fotos/` (o trabalho de teste, nunca um trabalho de verdade).

## A conferir no Windows
Antes, faça uma cópia da pasta Documentos › Apud.
1. Coluna Referências › "Nova obra", escrever um título, apertar Alt+R: aparece "Obra não salva". Clicar em "Continuar": a coluna volta no formulário, com o título.
2. Com um trabalho de teste aberto, marcar o arquivo dele como "Somente leitura" no Explorador de Arquivos (botão direito › Propriedades), escrever no texto e esperar uns 15 segundos: aparece "O trabalho não está sendo salvo. O arquivo está marcado como “Somente leitura”.", com "Tentar agora" e "Salvar uma cópia em…". "Salvar uma cópia em…" abre a janela "Salvar como" do Windows. Desmarcar o "Somente leitura": o aviso some sozinho em até 5 segundos.
3. Apertar Ctrl+S: o ponto do "Salvo" pisca, nenhuma janela abre e nenhum aviso aparece.

## O que ficou
- O resto da linha 4 (a janelinha que cresce para baixo, pendência 43c) é da R8e.
- Ligar o Esc do formulário da coluna (da R8a) ao rascunho, se a R8a entrar depois (ver "O que a sessão decidiu sozinha").
