# Estado da V2: 3m-3 (ajustes depois do teste no Windows)

Complemento de claude/estado-v2-etapa-3-parte-8.md (a 3m). **Onde este documento e aquele divergirem, vale este.**

- **PR #66,** merge em 30/11/2026 (commit 585b755), feito no Sonnet. As verificações "testes" e "windows" passaram, e o merge veio depois do "sim" do Francisco.
- Só telas e teclado: o .apud continua na **versão 18**, o PDF e o Word não mudam. Gabarito do código: 40 casos iguais. **1594 testes.**

## O que o Francisco achou no Windows (30/11/2026) e o que entrou

1. **Ctrl+Shift+0 (Parágrafo) não funcionava.** O Ctrl+Shift+1 a 8 funcionavam.
   - **Causa (achada com um quadrinho de diagnóstico, já removido):** no Windows do Francisco, o "tecla apertada" (keydown) do Ctrl+Shift+0 era engolido pelo sistema; só chegava o "tecla solta" (keyup), com `code=Digit0` e Ctrl e Shift ainda marcados. O idioma do teclado não mudava.
   - **Conserto:** o plugin `TipoDoBlocoRapido` (src/editor/tipo-do-bloco.ts) agora também age no `keyup`, **só quando o keydown daquela tecla não chegou** (guarda as teclas vistas num conjunto, limpo no `blur`). Onde os dois chegam, o atalho age uma vez só. Vale para todos os Ctrl+Shift+número e para o P. **Confirmado pelo Francisco no instalador de teste do PR.**
   - **Ctrl+Shift+P também vale como Parágrafo** (`KeyP` em `tipoDoAtalho`; Alt+P é a Prévia e Ctrl+P imprimir, então não brigam). É o atalho que os menus mostram (`ATALHO_DO_TIPO.texto`); o 0 continua valendo.
2. **"Não achei como sair da lista."** O Francisco disse que não descobriu que o Enter num item vazio sai da lista. Entrou:
   - **A dica no item vazio** (`DICA_DA_ITEM_VAZIO`, `dicaDoItemVazio` em src/editor/fluidez.ts): "Enter sai da lista. Alt+Enter vai ao parágrafo seguinte". O Placeholder do TipTap só olha os blocos de cima, por isso é um enfeite próprio, como o da citação vazia.
   - **Enter no item vazio, no fim de uma lista de 2 ou mais itens,** vai ao começo do parágrafo (ou título) que já existe embaixo, em vez de criar um parágrafo vazio no meio (que não sai no PDF). Sem texto embaixo (fim do trabalho, figura, Espaço), cria o parágrafo, como antes. Lista de um item só: como antes. O mesmo no último parágrafo vazio de uma citação longa de vários parágrafos (`enterNaCitacao`).
   - **Alt+Enter** (`sairParaOProximo`): de qualquer bloco de cima (lista, citação, título, tabela…) vai ao começo do bloco de baixo, se ele for parágrafo, título, lista ou citação longa; senão cria um parágrafo novo ali. Alt segue a convenção do Apud (Alt+letra; sem Ctrl, por causa do AltGr do ABNT2).
3. Fica como estava: Enter no fim de uma citação ou título **com texto** cria um parágrafo novo (pode sobrar uma linha vazia antes do parágrafo que já existia; o Alt+Enter é o jeito de ir ao de baixo).

## Nomes novos
- src/editor/fluidez.ts: `DICA_DA_ITEM_VAZIO`, `dicaDoItemVazio`, `inicioDoTextoDeBaixo`, `sairParaOProximo`.
- src/editor/atalhos-do-tipo.ts: `tipoDoAtalho` aceita também `KeyP`; `ATALHO_DO_TIPO.texto` = "Ctrl+Shift+P".
- src/editor/extensoes.ts: `sairDaListaParaOTextoDeBaixo`, e o `Enter` e o `Alt-Enter` em `ListasFaceis`.
- Testes: 10 novos em src/editor/tipo-do-bloco.test.tsx (agora 32).

## Lição para o Windows
O WebView2/Windows pode engolir o keydown de combinações com Ctrl+Shift+número. Para um atalho novo desse tipo, testar no Windows de verdade e, se precisar, usar o keyup como reserva (como acima). O jeito de investigar foi um quadrinho temporário que mostra `code`, `key` e se o editor tratou o evento.

## Ainda a conferir no Windows pelo Francisco
- O Alt+Enter e o Enter que sai da lista com o teclado de verdade (só o Ctrl+Shift+0 foi confirmado).
