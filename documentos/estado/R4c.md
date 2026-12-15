# Estado da V2: R4c (o fecho da etapa 4 no repositório)

Modelo: **Sonnet**, como a parte pede (só documentos). É a última parte da etapa 4 da reforma (a direção visual). As sete partes de desenho (R4a; R4b-1 a R4b-6) foram feitas no Projeto do Apud em 14 e 15/12/2026, todas aprovadas pelo Francisco; esta parte passa o que elas decidiram para os documentos do repositório.

**Nenhuma linha de código mudou.** Nada em `src/`, `src-tauri/`, `modelos/` ou `testes/`, nenhuma dependência nova, nenhum número de versão subiu. O PDF, o Word, o Markdown e o formato dos arquivos ficam como estavam. A fonte desta parte foi o texto dos sete registros da etapa 4 (do repositório privado, colado no prompt, com os dois SVGs do vazio); a sessão não leu os quadros do Design (abrem só no claude.ai).

## O que entrou
- **`documentos/consulta/reforma-decisoes-visual.md` (novo), o documento das decisões do visual.** Em treze seções:
  1. os endereços dos três quadros, com as páginas que valem de cada parte e os limites do que foi desenhado;
  2. a direção, em poucas linhas (o texto como base, as gavetas, o cabeçalho e a barra numa peça só, o fundo #F9FAFD, o cobalto, a IBM Plex Sans, a abelha só no logo e no vazio);
  3. a letra (IBM Plex Sans, OFL);
  4. os ícones (a Iconoir, MIT, a tabela de função → ícone, os quatro da Lucide e os quatro desenhados);
  5. a tabela de cores dos dois temas, completa, com o contraste calculado;
  6. as medidas, ajustadas pelas partes seguintes;
  7. as decisões por assunto (a moldura; escrever; obras; configurar; começar e organizar; as ações perigosas em vermelho; o tema escuro; a janela de 1000 px; as animações; o que a R4b-6 acrescentou);
  8. o vazio ("a abelha saiu de casa"), com os arquivos;
  9. "Os sinais", a tabela da R4b-6;
  10. M-75, M-76 e M-28;
  11. o que foi recusado no caminho, por assunto;
  12. o que veio das referências do Francisco (só onde os registros dizem: iA Writer e Google Docs);
  13. o que fica para a etapa 5, para a etapa 6 e em aberto.
- **`documentos/consulta/reforma-visual/vazio-claro.svg` e `vazio-escuro.svg` (novos):** os dois desenhos do vazio, copiados do prompt sem alteração. São material da marca para o código da etapa 6, por isso ficam fora de `reforma-decisoes-visual.md`, que aponta para eles.
- **`CLAUDE.md` e `documentos/consulta/v2-prototipo-guia.md`:** a frase "o protótipo continua guia do visual até a etapa 4 escolher a direção" dá lugar a "os três quadros da etapa 4 e `reforma-decisoes-visual.md` são o guia do visual; o protótipo fica só como registro". Nenhuma outra regra de trabalho mudou.
- **`documentos/consulta/v2-marca-revisao.md` e `documentos/consulta/v2-identidade-visual.md`:** uma nota datada em cada um (sem apagar o texto antigo), com as quatro mudanças da marca dentro do aplicativo: a IBM Plex Sans no lugar da Open Sans e da Source Serif 4; o vermelho, só nas ações perigosas; o vazio novo, no lugar do da 0d-2; o ponto, só para o "Salvo".
- **`documentos/consulta/reforma-decisoes-ux.md`:** treze notas datadas, no lugar da decisão antiga (sem apagar), nos pontos que a etapa 4 mudou na estrutura (a lista completa está no prompt desta parte); e a seção 9 ("o que ficou para a etapa 4") marcada como feita, com o que cada ponto virou, apontando para o documento do visual.
- **`documentos/consulta/reforma-ux-ui.md`:** a etapa 4 feita, com o que mudou em relação ao plano dela (as "três direções" recusadas duas vezes; o favo de progresso e o voo da abelha recusados; os ícones numa parte própria; a R4b dividida em seis, com a R4b-6 pedida pelo Francisco depois da R4b-5); a próxima etapa é a 5.
- **`documentos/consulta/v2-ux-referencias.md`:** uma nota com o que a etapa 4 tomou das referências — só o iA Writer (os três tons do modo foco) e o Google Docs (o Localizar e substituir), porque é só isso que os sete registros citam.
- **`documentos/plano-v2.md`, item 17:** o bloco "4, a direção visual (R4)", com a linha de cada uma das sete partes (como a linha da etapa 3 no plano) e o que mudou no plano da etapa 4 durante o desenho; o parêntese do título "Ordem da V2" ganhou a data da etapa 4.
- **`documentos/pendencias.md`:** o grupo "Etapa 4, a direção visual" saiu inteiro; o grupo "Etapa 6" ganhou sete itens novos (14 a 20), com as tarefas de código que os registros deixaram; um grupo novo, "Etapa 5, o sistema de design"; e "Em aberto, sem etapa", com os detalhes de abelha.
- **`documentos/pendencias-resolvidas.md`:** o grupo "Etapa 4, a direção visual" entrou no fim, com a decisão final de cada um dos seis itens e o registro de onde veio (M-75 e M-76 pela R4b-5).

## Decisões que tomei (o Francisco confere)
- **Organizar o documento por assunto, e não por parte** (R4a, R4b-1 a R4b-6), como o prompt pediu. Onde duas partes decidiram a mesma coisa de jeitos diferentes, pus só a decisão final, com uma nota do que ela trocou (por exemplo, o vermelho: #C62828 na R4b-4, suavizado para #C83C3C na R4b-5).
- **As treze notas em `reforma-decisoes-ux.md`:** escolhi o ponto exato de cada decisão antiga para anexar a nota, porque o prompt deu a lista por assunto, não por linha. Numa delas (a seção 7, "o que funcionava bem e ficou") juntei duas mudanças na mesma nota ("Mais usadas" → "Geral" e 1000 px → uns 990 px), porque as duas apareciam na mesma frase do documento.
- **A seção 9 de `reforma-decisoes-ux.md`:** marquei cada ponto como feito, com um risco no texto antigo (em vez de apagar) e uma frase do que ficou, para o Francisco ver as duas coisas lado a lado.
- **Não toquei em `src/tema/tema.css`:** o prompt diz que esta parte não mexe nele; as cores e as medidas ficam só no documento do visual, para a etapa 5 as levar para lá.
- **O grupo "Etapa 6" nas pendências:** numerei os itens novos a partir do 14 (o grupo já tinha 13), em vez de abrir uma lista própria, porque são as mesmas perguntas "a conferir no código" dos outros itens do grupo.

## O que foi testado
- Só documentos. Rodei `npm run conferir-tudo` (o mesmo que o check "Testes" do GitHub, mais o build): o resultado está no PR. Conferi à mão que as seis cores das pastas dão contraste de letra acima de 4,5:1 nas doze combinações (a conta já vinha pronta no registro da R4b-6, refiz a conta de cabeça em três delas) e que os dois SVGs do vazio abrem num navegador sem erro.

## Para o PR
- **A tabela de cores dos dois temas, a tabela dos ícones e a tabela "Os sinais"** em `reforma-decisoes-visual.md`: são a base da etapa 5 (o sistema de design) e da etapa 6 (o código); vale a pena o Francisco conferir se bateram com o que ele aprovou nos quadros.
- **A troca do guia do visual no `CLAUDE.md`:** de "o protótipo até a etapa 4" para "os três quadros e o documento novo".
- O que o Francisco precisa saber de um olhar: nada para testar no Windows nem no editor; só ler os documentos. Para a próxima parte: o prompt da etapa 5 (o sistema de design) é escrito no Projeto.
