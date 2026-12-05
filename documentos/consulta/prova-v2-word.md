# Prova da V2: o Word (30/11/2026, Opus)

**Pergunta:** os casos difíceis do Apud saem bem num .docx feito por um gerador de Word, e quanto custa fazê-los?

**Resposta curta:** **sim.** Os cinco casos do plano têm um recurso próprio no Word. A biblioteca escolhida (`docx`, do npm) escreve quase todos. O que ela não escreve são duas linhas do formato do Word, que o Apud acrescenta sozinho. **Nenhum caso derruba a etapa 6.** Uma coisa o Word não tem: o "(continua)" da tabela longa. Ela sai simplificada, com aviso. Alguns detalhes só o Word de verdade confirma; eles estão na lista para o Francisco, no fim.

Esta prova não mudou nada no Apud: os scripts são descartáveis e ficaram fora do repositório (`/home/claude/provas/word` e `/home/claude/provas/pdf` no ambiente do Claude).

## Como foi feita
1. **Dois .docx de teste,** montados por um script com a biblioteca `docx`:
   - **prova-word-abnt.docx:** folha de rosto, resumo, sumário, texto, tabela longa e referências da ABNT, em frente e verso;
   - **prova-word-apa.docx:** títulos 1 a 5 da APA (o 4 e o 5 na mesma linha, de dois jeitos) e as referências da APA.

   As referências entraram **prontas, como texto com negrito e itálico**, tiradas do gabarito do Apud. É assim que o motor de referências fora do Typst vai entregá-las (decisão 9). O texto é o do trabalho de teste.
2. **O PDF do Apud** do mesmo trabalho de teste, em ABNT e em APA, com o conversor de hoje, para comparar lado a lado.
3. **O LibreOffice** (24.2) abriu os .docx e os converteu em PDF, para olhar as páginas e medir.
4. **O paginador da própria biblioteca** (`docx/layout`), que monta as páginas com as medidas que o Word usa. Ele mostrou o que o LibreOffice não mostra: a entrelinha e onde cada página do Word termina.

**O que isso prova e o que não prova:**
- O LibreOffice **não é o Word**. Ele prova que o arquivo está bem formado e que os recursos estão no lugar: seções, numeração, cabeçalhos, notas, recuos, estilos e campos.
- Ele **não prova** a aparência exata no Word. Três diferenças dele apareceram na prova:
  - a entrelinha: o LibreOffice faz 1,5 como 18 pt; o Word faz 20,7 pt;
  - o filete personalizado da nota: o LibreOffice desenha o dele, de 4 cm, no lugar do nosso;
  - um fio que ele desenha no pé da tabela que continua: o arquivo não pede esse fio.
- Também faltam ao ambiente as fontes do Windows (o Times New Roman é trocado pelo Liberation Serif, que tem as mesmas larguras).
- Por isso, o que só o Word mostra foi para a lista do Francisco.

## Caso a caso
| Caso | Resultado | Explicação | Como o gerador faz (recurso do Word) |
| --- | --- | --- | --- |
| **1. Título na mesma linha do parágrafo** (APA, níveis 4 e 5) | **Sai, com ressalva** | Há dois jeitos. **Jeito A**, o separador de estilo: o título continua sendo um título do Word, entra no sumário e no painel de navegação. No LibreOffice, ele ficou na mesma linha e entrou no sumário, mas o texto depois dele pegou o negrito; isso parece coisa do LibreOffice e o Word precisa confirmar. **Jeito B**, um parágrafo só com o título em negrito no começo: sai sempre igual, mas o título deixa de ser título no Word. | Jeito A: o título é um parágrafo com o estilo "Título 4", e a marca de fim de parágrafo fica escondida (`vanish` e `specVanish`), que é o "Separador de estilo" do Word. Jeito B: negrito no começo do parágrafo. |
| **2. Recuo das referências** (deslocado, com espaço entre elas) | **Sai bem** | Igual ao PDF do Apud nas duas normas: a primeira linha na margem, as seguintes recuadas 1,27 cm (APA), o espaço depois de cada referência (ABNT) e as marcas de negrito e itálico. | O "Recuo especial: Deslocamento" do parágrafo (`hanging`) e o "Espaçamento depois". |
| **3. Nota de rodapé com filete** (ABNT) | **Sai, com ressalva** | A nota é uma nota de rodapé de verdade do Word: numerada, no pé da página, e a pessoa pode editá-la no Word. O filete padrão do Word tem 5,08 cm (2 polegadas), quase os 5 cm da ABNT. Para ter 5 cm exatos, o arquivo usa um separador personalizado: uma linha desenhada com a largura certa. O LibreOffice ignora esse separador; o Word precisa confirmar. | A nota de rodapé do Word (`footnote`). O separador personalizado é um parágrafo com borda em cima, recuado até sobrar 5 cm. A biblioteca não tem esse ajuste, e o Apud o escreve no arquivo. |
| **4. Romanos antes do texto, arábicos recomeçando em 1, folha que conta e não mostra** | **Sai bem** | Visto no LibreOffice: a folha de rosto conta como i sem número à vista; o resumo é iii; o sumário, v e vi; o texto recomeça em 1. As páginas em branco do verso contam. | Cada parte é uma **seção** do Word, com o formato do número (i, ii ou 1, 2) e o "Iniciar em". A folha que não mostra o número tem o cabeçalho vazio. |
| **5. Frente e verso** | **Sai bem** (o Word confirma as margens) | O número fica à direita no anverso e à esquerda no verso. As margens trocam de lado: 3 cm por dentro, 2 cm por fora. Cada seção primária começa em página ímpar, e o Word põe a página em branco antes dela. | Os cabeçalhos diferentes para páginas pares e ímpares; as **Margens espelhadas** (`mirrorMargins`), que a biblioteca não tem e o Apud escreve no arquivo; e a quebra de seção **"Página ímpar"** antes de cada seção primária. |
| Número da página a 1,27 cm do topo (APA) | **Sai bem** | Medido do topo da página até o número: 1,29 cm no .docx (aberto no LibreOffice) e 1,25 cm no PDF do Apud. Na ABNT, 2,02 cm e 1,99 cm. | A distância do cabeçalho até a borda da página. |
| Entrelinha "como no Word" | **Sai bem** | O paginador que imita o Word dá 20,70 pt na entrelinha 1,5 e 27,60 pt na dupla, os mesmos números do Apud. O Apud já calcula como o Word. | A entrelinha "1,5 linha" e "Duplo" do próprio Word (`line` 360 e 480). |
| Sumário com pontilhado e página | **Sai bem, de três jeitos** | **Jeito 1 (recomendado): o campo Sumário do Word, com os números já calculados.** O Word não pergunta nada ao abrir. Se a pessoa mudar o texto no Word, basta "Atualizar sumário". A forma das linhas vem dos estilos "Sumário 1 a 3", que o Apud escreve com a forma do modelo. Ressalva: se o cálculo da biblioteca errar uma página, o número fica errado até a pessoa atualizar; a lista do Francisco confere isso. **Jeito 2:** o texto do Apud, com o número da página como campo; o Word calcula o número, mas um título novo não entra. **Jeito 3:** texto fixo, com os números da paginação do PDF do Apud. Não serve: o Word não quebra as páginas nos mesmos lugares que o Typst, e um número fixo errado não se corrige nem ao atualizar. | Jeito 1: o campo `TOC`, com as entradas escritas pelo gerador e os números do paginador (`estimatePageNumbers`). Os títulos usam a numeração automática do Word (1, 2.1, 2.1.1), e não o número escrito como texto. Jeito 2: o campo `PAGEREF` ligado a um marcador no título. |
| Tabela com fios só em cima e embaixo | **Sai bem** | Os fios ficam em cima e embaixo do cabeçalho e no fim da tabela; a linha do cabeçalho se repete na página seguinte. O LibreOffice desenhou um fio no pé da página onde a tabela continua. O arquivo não pede esse fio, e o Word precisa confirmar. | As bordas de cada célula, as bordas da tabela desligadas e "Repetir como linha de cabeçalho" (`tblHeader`). |
| "(continua)" e "(conclusão)" na tabela longa | **Não sai** | O Word não tem esse recurso: ele repete o cabeçalho, mas não escreve nada no alto nem no pé de cada pedaço. Escrever o "(continua)" como texto fixo daria errado, porque o Word pode quebrar a tabela em outro lugar. | — |

**Biblioteca escolhida: `docx` (npm), versão 9.16.**
- **Licença MIT:** o Apud pode distribuí-la no instalador, e na nuvem depois, sem condição além de guardar o aviso de licença.
- **Manutenção ativa:** a última versão saiu em 28/11/2026.
- **Roda no worker do navegador**, como o motor de PDF: não precisa do lado Rust do Tauri.
- **Cobre** seções, numeração por seção, cabeçalhos pares e ímpares, notas de rodapé, estilos, numeração de títulos, campos (sumário e referência à página), tabelas, imagens e a estimativa de páginas.
- **Não cobre** as margens espelhadas e o filete com largura própria. São duas linhas no XML, que o Apud acrescenta depois de gerar.
- **Tamanho:** cerca de 230 KB comprimidos, mais 490 KB do paginador. Isso é pouco perto do motor de PDF.
- **Velocidade:** 0,6 s para montar os dois arquivos, com o cálculo das páginas.
- **Alternativas olhadas:**
  - python-docx: não faz notas de rodapé e exigiria Python no instalador;
  - docx-rs: Rust, menos completa nas seções e nos campos;
  - preencher um .docx modelo (docxtemplater): os recursos que importam são pagos, e o Apud precisa montar o documento inteiro, não só preencher.

## O que isso muda no plano da etapa 6
1. **O Word é um segundo conversor, lado a lado com o do Typst, e não uma tradução do código Typst.** Os dois leem o mesmo documento e o mesmo modelo. A etapa 6 começa separando o que hoje só o conversor Typst sabe ler do modelo (o `Leitor` de `src/conversor/typst.ts`) numa **forma resolvida** que os dois usam: margens, entrelinha, recuos, forma dos títulos, numeração. Assim, uma regra nova vale para o PDF e para o Word de uma vez.
2. **Os títulos vão como estilos do Word** (Título 1 a 5), com a forma do modelo e a **numeração automática do Word**. Assim, o sumário, o painel de navegação e a edição depois, no Word, funcionam como a pessoa espera. Os títulos 4 e 5 da APA vão pelo separador de estilo (jeito A), se o Word confirmar; se não, pelo jeito B.
3. **O sumário e as listas de ilustrações e de tabelas vão como campo do Word, com os números já calculados** (jeito 1). Ninguém precisa atualizar ao abrir, e atualizar continua possível. Se o cálculo errar no Word real, o plano B é gravar o campo "para atualizar", e o Word pergunta ao abrir.
4. **Cada parte da numeração (antes do texto, texto) e cada seção primária do frente e verso viram uma seção do Word.**
5. **A lista de referências vai como texto com marcas, pronta,** vinda do motor de referências da 5a. A prova confirma que esse texto passa para o Word sem trabalho extra. A 5a, portanto, é necessária para o Word, como o plano já dizia.
6. **As citações já estão prontas:** o motor do Apud devolve pedaços com marcas, que viram trechos do Word direto.
7. **Aviso na exportação** do que sai diferente no Word: hoje, só o "(continua)" da tabela longa.

**Tamanho da etapa 6: média.** Nada exige inventar recurso: cada caso tem um recurso do Word e a biblioteca escreve quase todos. O trabalho está na quantidade de elementos: Abertura com faixas e logo, ficha catalográfica, resumos, listas, glossário, apêndices, tabelas com junções e fios, figuras, citações longas, notas, exceções "só este" e frente e verso. Uma divisão provável:
- 6a: a forma resolvida e o texto (títulos, parágrafos, citações, notas, listas, referências);
- 6b: a Abertura, as partes, as tabelas e as figuras;
- 6c: a conferência com os três trabalhos do marco.

**O que a 3j, a 3k, a 3l e a 3m devem guardar para o Word conseguir fazer depois:**
- **3j (Abertura):** a folha de aprovação, as listas de siglas e de símbolos e o Resumo como **dados** (termo e significado; campos da banca), e não como código Typst pronto. O título repetido da APA (decisão 19) é um elemento, e o Word o escreve como parágrafo.
- **3k (página e numeração):** a numeração como **lista de partes**, cada uma com formato (romanos, arábicos ou nenhum), começo, "aparece ou não", lado e distância. O frente e verso como valores: margem interna e externa, lado do número no verso, seção primária em página ímpar. Esses valores viram direto as seções do Word.
  - **A forma do número dos títulos** (1, 1., I, A) deve ficar entre as que o Word tem: decimal, romano e letra, com espaço ou ponto depois.
  - **O sumário "até que nível"** vira o nível do campo do Word.
  - **A hifenização** é uma opção do documento inteiro no Word, e deve ficar assim no modelo.
  - **O papel Carta** é só o tamanho da página.
- **3l (tabelas):** a largura das colunas guardada como medida ou proporção, que o Word escreve em cada coluna. O Quadro feito como tabela é uma tabela com todas as bordas.
- **3m (fluidez):** o elemento "Espaço" e os espaços antes e depois em pontos ou linhas (decisão 18): o Word mede em pontos. Os parágrafos dentro da citação longa viram parágrafos do Word com o mesmo estilo.
- **Em todas:** nenhuma regra nova deve depender de algo que só o Typst faz (medir um texto na hora, dividir o espaço que sobra). Cada regra que ganha efeito diz como sai no Word (decisão 8), e esta prova mostra que os recursos existem.

**Quando um caso não sai, o que o Apud faz:** sai simplificado, com aviso.
- Na tabela longa, o Word repete o cabeçalho, e a janela de exportar avisa: "No Word, a tabela longa repete o cabeçalho, mas não escreve '(continua)'".
- Se o Word real recusar o separador de estilo, os títulos 4 e 5 saem pelo jeito B, sem aviso, porque a página fica igual.
- Se recusar o filete de 5 cm, fica o filete padrão do Word (5,08 cm), também sem aviso.

## Para o Francisco conferir no Word (Windows)
Os dois arquivos foram mandados na conversa: **prova-word-abnt.docx** e **prova-word-apa.docx**. Os números esperados vêm do paginador que imita o Word.

**No prova-word-abnt.docx:**
1. **Ao abrir:** o Word não pergunta nada sobre atualizar campos. No Sumário (jeito 1), as páginas são 1, 3, 3, 3 e 5, e o nível 1 aparece em negrito.
2. **Numeração:** em Arquivo › Imprimir (a prévia), o arquivo tem 12 páginas. A folha de rosto fica sem número, e há uma página em branco depois da folha de rosto e outra depois do resumo. O Resumo é iii, o Sumário v, a Introdução 1, o Referencial 3 e as Referências 5.
3. **Frente e verso:** nas páginas pares (vi, 4, 6), o número fica no alto à esquerda, e a margem maior (3 cm) fica do lado direito. Em Layout › Margens, aparece "Espelhadas".
4. **A página 2:** é um verso com só 3 linhas, a primeira começando por "Nos primeiros contatos". Isso confere se a entrelinha e a quebra da página são as que o Apud espera.
5. **A nota da página 1:** há um filete curto acima dela, com cerca de 5 cm (a régua do Word ajuda a medir).
6. **A tabela:** quando ela passa para a página 4, não há fio no pé da página 3, e o cabeçalho (Semana, Atendimentos, Encaminhamentos) se repete no alto da página 4.

**No prova-word-apa.docx:**

7. **Títulos 4 e 5, jeito A:** "A supervisão clínica." sai em negrito e o texto continua na mesma linha, **sem negrito**. Em Exibir › Painel de Navegação, os dois títulos aparecem na lista.
8. **Página e cabeçalho:** o arquivo tem 4 páginas, com o número no alto à direita, e "Referências" começa na página 3.

Se algo sair diferente, uma foto da tela basta.

## O que o Word mostrou
**prova-word-abnt.docx (prints do Francisco, 30/11/2026): os itens 1 a 6 saíram certos.**
1. **Sumário (jeito 1):** as páginas saíram 1, 3, 3, 3 e 5, com o nível 1 em negrito. Os números calculados pela biblioteca batem com o Word, e o Word não perguntou nada ao abrir.
2. **Numeração:** folha de rosto sem número; Resumo iii; Sumário v e vi; texto recomeçando em 1; Referências na 5. As páginas em branco (ii e iv) não aparecem no modo de edição do Word, mas contam (o salto de iii para v mostra isso); elas aparecem só na impressão.
3. **Frente e verso:** nas páginas pares (vi, 2, 4, 6), o número fica no alto à esquerda, e a margem maior passa para a direita.
4. **A página 2:** tem exatamente as 3 linhas previstas pelo paginador da biblioteca. **A entrelinha do Word é a do Apud (20,7 pt), e a previsão das páginas funciona.** O LibreOffice errava aqui.
5. **Filete da nota:** cerca de 5 cm (um terço da largura do texto de 16 cm). **O separador personalizado funciona no Word** (o LibreOffice o ignorava). Fica o jeito de 5 cm exatos.
6. **Tabela:** sem fio no pé da página onde ela continua, e com o cabeçalho repetido no alto da seguinte. O fio era só do LibreOffice.

**O que isso muda:** nada na decisão 33. Os pontos que dependiam do Word (filete, fio da tabela, números do sumário, entrelinha) se confirmaram.

**prova-word-apa.docx (prints do Francisco, 30/11/2026): itens 7 e 8 certos.**
7. **Títulos 4 e 5, jeito A (separador de estilo):**
   - "A supervisão clínica." sai em negrito e o texto continua na mesma linha, **sem negrito**; o nível 5 sai em negrito e itálico, também na mesma linha. O negrito que vazava para o texto era só do LibreOffice.
   - **Os dois continuam sendo títulos:** aparecem no sumário do Word, com recuo por nível (o painel de navegação lê a mesma marcação).
   - **Fica decidido o jeito A** para a etapa 6.
   - **Um detalhe para a 6a:** no sumário, os títulos 4 e 5 levam o ponto do fim ("A supervisão clínica."). O conversor do Word deve tirar esse ponto da entrada do sumário.
8. **Páginas:** são 4, com o número no alto à direita, e "Referências" começa na página 3. A previsão da biblioteca acertou até a primeira linha das páginas 2 ("O lugar do estagiário.") e 4 ("Nogueira, M."). O recuo deslocado e a entrelinha dupla das referências saíram como no Apud.

**Conclusão da prova do Word:** os 8 itens se confirmaram no Word de verdade, e a decisão 33 de claude/v2-modelos-configuraveis.md fica como está. **O Word não perguntou nada ao abrir os dois arquivos** (Francisco, 30/11/2026). O sumário com os números já calculados (jeito 1) funciona sem pedir nada a quem abre. A prova está fechada.
