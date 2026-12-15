# Estado da V2: R3f (o fecho da etapa 3 no repositório)

Modelo: **Sonnet**, como a parte pede (só documentos). É a última parte da etapa 3 da reforma de UX e UI (a reforma da UX, `documentos/consulta/reforma-ux-ui.md`). As cinco partes de esboço (R3a a R3e) foram feitas no Projeto do Apud em 14/12/2026 e aprovadas pelo Francisco no mesmo dia; esta parte passa o que elas decidiram para os documentos do repositório.

**Nenhuma linha de código mudou.** Nada em `src/`, `src-tauri/`, `modelos/` ou `testes/`, nenhuma dependência nova. O PDF, o Word, o Markdown e o formato dos arquivos ficam como estavam. A fonte desta parte foi o texto dos cinco arquivos de decisões da etapa 3 (do repositório privado, colado no prompt); a sessão não leu os quadros do Design (abrem só no claude.ai).

## O que entrou
- **`documentos/consulta/reforma-decisoes-ux.md` (novo), o documento das decisões da UX.** Em dez seções:
  1. os endereços dos cinco quadros, com o que cada um mostra;
  2. o que mudou de uma parte para outra (a decisão velha e a que a trocou);
  3. as decisões por assunto (a moldura e as peças; escrever e a Abertura; citar e as obras; configurar; começar e organizar), cada uma marcada como do Francisco ou do Claude, com o porquê;
  4. o que veio de cada referência (iA Writer, Bear, Ulysses, Notion, Obsidian, Zotero, e as que entraram na etapa 3: o Word e o Google Docs e a janela de configurações do Claude);
  5. os 77 itens do mapa, um por um, cada um com destino (resolvido no desenho, e em qual quadro; já no código; etapa 4; etapa 6; depois da V2) e onde vira código;
  6. a conta das tarefas T1 a T8, no esboço e hoje, numa tabela só;
  7. o que funcionava bem e ficou;
  8. as quatro partes de código que mexem no motor, no formato ou em onde os arquivos moram (R3g-1 a R3g-4), com a conferência contra o código;
  9. o que ficou para a etapa 4, para a etapa 6 e para depois da V2;
  10. as perguntas "a conferir" e "a decidir" no código, cada uma com a parte que a responde.
- **`documentos/plano-v2.md`, item 17:** o bloco "3, a reforma da UX (R3)" (a etapa 3 feita em 14/12/2026, com a linha de cada parte de esboço e a da R3f); as escolhas do Francisco de 13/12/2026 **atualizadas** em "As escolhas de 13/12/2026, depois da etapa 3" (as escolhas 2, 5, 6, 10 e 11, 12, 13, 16, 18, 20, 22 e 24, mais a decisão de 23/11 sobre a barra e os atalhos novos), com **uma nota no fim de cada linha antiga** e sem apagar nenhuma; as ideias novas do Francisco; as partes de código R3g-1 a R3g-4, com a ordem, o que muda, a versão do formato, a conversão, o modelo e com qual parte correm juntas; quando rodam (antes da etapa 4).
- **`documentos/consulta/reforma-ux-ui.md`:** a etapa 3 feita; os esboços na letra e nas cores de hoje, e não "sem cor"; os cinco quadros no lugar do protótipo antigo como guia da estrutura; as partes de código do motor entre a etapa 3 e a etapa 4; o Word, o Google Docs e a janela de configurações do Claude ao lado das referências.
- **`documentos/consulta/v2-ux-referencias.md`:** duas linhas novas na tabela (o Word e o Google Docs; a janela de configurações do Claude).
- **`CLAUDE.md` e `documentos/consulta/v2-prototipo-guia.md`:** uma nota cada, dizendo que os cinco quadros são o guia da estrutura e o protótipo continua guia do visual até a etapa 4. **As regras de trabalho não mudaram.**
- **`documentos/pendencias.md`:** três grupos novos (R3g, com as perguntas de cada parte de código; Etapa 4; Etapa 6) e as seis pendências da R2d agora com o que a etapa 3 decidiu sobre elas, ainda abertas até o código; uma linha em "Depois da V2" para o que a etapa 3 deixou com lugar marcado (Ctrl+K, nota no pé da página, "ir até a citação", clicar na Prévia).
- **`documentos/LEIA-ME.md`:** o documento novo na linha da reforma.

Nada saiu de `pendencias.md` para `pendencias-resolvidas.md`: esta parte não resolveu nenhuma pendência (o que a etapa 3 resolveu no desenho continua aberto até o código).

## Decisões que tomei (o Francisco confere)
- **O nome das partes de código:** **R3g-1 a R3g-4** (a R3f fecha a etapa 3, e as de código vêm depois dela, antes da etapa 4; o prefixo segue o das partes da reforma: R0c, R2d, R3…). Se o Francisco preferir outro nome, é só trocar nos documentos.
- **Itens do mapa que não aparecem nos cinco textos:** M-9 e M-12 (já no código, R2d-1 e R2d-2), M-19 (a nota abre embaixo da linha, sem janela, mas o número não aparece), M-32 (o texto-guia está no código; a errata numa coluna estreita eu li como resolvida pelo desenho da R3a, mas nenhum dos textos o diz), M-75 e M-76 (o destino é o do mapa: etapa 4). Estão marcados em negrito na seção 5 do documento das decisões. **Nenhum item ficou sem destino.**
- **Coluna "Vira código em" da tabela do mapa:** é minha leitura (as quatro partes de código ou a etapa 6). Só a R3b, a R3c e a R3e dizem quais itens mexem no formato.
- **A tabela das tarefas:** onde duas partes contaram a mesma tarefa, valeu a mais nova (T5: a da R3d, e não a estimativa da R3a; T7: a da R3e).
- **As duas leituras do "Esqueleto…":** a R3b renomeia o item para "Seções de um tipo de trabalho…" dentro da lista de inserir; a R3e, mais nova, diz que "Inserir › Esqueleto…" sai, sem citar o nome novo. Não escolhi: deixei as duas leituras escritas e a pergunta ao Francisco, no documento das decisões (seção 3.5), no plano e nas pendências (R3g-4).

## O que achei conferindo a ordem das partes de código contra o código
A ordem proposta pela R3e **fica**. Três achados, para o Francisco decidir:
1. **A R3g-3 (subpasta) ao lado da R3g-1, e não da R3g-2.** A R3e deixava a R3g-3 correr com qualquer uma das duas. Mas a R3g-2 converte a biblioteca ao abrir (sobe `VERSAO_DA_BIBLIOTECA`), e a R3g-3 muda o lugar onde a biblioteca é lida e gravada (`ARQUIVO_DA_BIBLIOTECA` e `usar_biblioteca`, em `src-tauri/src/lib.rs`): as duas mexem na primeira abertura do mesmo arquivo. Com a R3g-1, que não toca a biblioteca, não há esse encontro. Escrevi as rodadas assim (1: R3g-1 e R3g-3; 2: R3g-2; 3: R3g-4) e disse no plano que é proposta.
2. **O que o tipo muda no motor hoje** (resposta parcial a uma pergunta da R3e, para a R3g-4): o tipo entra na regra "menos em artigo" da página nova antes do Título 1 (`comecaEmPaginaNova`, em `src/modelos/titulos.ts` e `src/forma/depois.ts`), que muda o PDF e o Word; nos elementos que ligam sozinhos num trabalho novo (`aberturaPadrao`, em `src/telas/trabalho.ts`); e na pergunta da troca de norma. Os cinco tipos novos cairiam hoje em "não é artigo".
3. **O valor escrito à mão (pergunta da R3d)** pode mexer no motor. A leitura de hoje indica que o ⚙ e o painel já têm "Personalizar…" nas linhas de medida e de espaço (decisão 18), mas não conferi a entrelinha e o tamanho propriedade por propriedade. Ficou nas pendências da etapa 6, **com a conferência antes da primeira parte de tela**; se o motor só aceitar os valores da lista, vira uma parte própria antes da etapa 4.

## O que foi testado
- Só documentos. Rodei `npm run conferir-tudo` (o mesmo que o check "Testes" do GitHub, mais o build): o resultado está no PR. Conferi à mão que os 77 itens do mapa (M-1 a M-77) aparecem uma vez cada na tabela, e que as doze escolhas de 13/12 que a etapa 3 ajustou têm a nota no fim da linha.

## O que o Francisco confere no PR
1. **A lista das partes de código e a ordem** (documento das decisões, seção 8, e plano, item 17, R3): R3g-1, R3g-2, R3g-3, R3g-4; o que cada uma muda, se sobe a versão, a conversão, o modelo e com qual corre. **A proposta de a R3g-3 correr ao lado da R3g-1** (e não da R3g-2).
2. **A lista dos itens do mapa com o destino de cada um** (seção 5 do documento das decisões). Os seis que não aparecem nos cinco textos estão marcados (M-9, M-12, M-19, M-32, M-75 e M-76).
3. **A dúvida do "Esqueleto…"** (seção 3.5): o item "Seções de um tipo de trabalho…" fica na lista de inserir, ou sai de vez?
4. **Os nomes R3g-1 a R3g-4.**

## Para o PR
- O formato do .apud, da biblioteca e do `.apudmodelo` não mudou: nenhum arquivo antigo precisa de conversão.
- **O que o Francisco precisa saber de um olhar:** nada para testar no Windows nem no editor; só ler os documentos.
- Para a próxima parte: o prompt de cada R3g é escrito no Projeto, um por vez, depois desta parte. A R3g-1 e a R3g-3 correm juntas (Opus).
