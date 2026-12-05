# Estado da V2: 5e-5 e o fechamento da 5e (a biblioteca na tela inicial e a fonte da ilustração)

Fecha a 5e (item 12 de claude/v2-modelos-configuraveis.md). Os registros da 5e ficam em cinco notas, que **não foram copiadas para um documento só** (cada uma está completa e juntá-las só repetiria texto):
- **5e-1** (a biblioteca por dentro, PR #98): claude/estado-v2-etapa-5-parte-4.md, que também tem as escolhas do Francisco do começo da 5e.
- **5e-2** (a biblioteca nas telas, PR #99): claude/estado-v2-etapa-5e-2.md.
- **5e-3** (o formulário de fonte e o cartão da citação, PR #101): claude/estado-v2-etapa-5e-3.md.
- **5e-4** (a gaveta e o formulário, PR #102): claude/estado-v2-etapa-5e-4.md.
- **5e-5** (este, PR #103): abaixo.

**Estado: feita. PR #103, merge em 02/12/2026 (commit ef98d79, squash), depois do "sim" do Francisco e das três verificações verdes ("testes" duas vezes e "windows").** A 5e está feita.

**O plano, as pendências e as ideias foram atualizados em 05/12/2026** (serviço de documentos de claude/prompt-v2-servico-de-documentos-5f.md): a 5e feita (PRs #98, #99, #101, #102 e #103) no item 12 do plano (claude/v2-modelos-configuraveis.md), as duas pendências da 5e-4 no item 13, a "Deixado pela 5e" abaixo copiada para claude/pendencias.md e as ideias 5, 6, 7, 27 e 33 (o sinal) e a lista da 8 marcadas como feitas em claude/v2-ideias-do-fastformat.md.

## Escolhas do Francisco (02/12/2026)
- **Onde fica a biblioteca na tela inicial:** uma **terceira aba, "Biblioteca"**, ao lado de Trabalhos e Modelos.
- **O que se faz nela:** editar a obra, **apagar só a obra que nenhum trabalho usa** e cadastrar obra nova.
- **A fonte da ilustração:** botão **"Fonte da obra…"** na barra da figura e da tabela.

## 5e-5: o que entrou (PR #103)
**A aba Biblioteca** (src/telas/BibliotecaDaPessoa.tsx; Painel.tsx)
- Lista as obras da biblioteca com busca por autor ou título (a mesma `buscarReferencias` da gaveta), a ordem da gaveta (Autor, Ano, Cadastro; a escolha é a mesma, `apud:ordem-da-gaveta`) e o "usada em …" (`usadaEm` com os trabalhos da pasta, lidos ao abrir a aba).
- **Editar** abre o `FormularioDeReferencia` (o da gaveta, sem o estilo do trabalho) e grava com `mudarNaBiblioteca`; os trabalhos que usam a obra perguntam "as obras mudaram" na próxima abertura (a pergunta da 5e-2).
- **Cadastrar obra nova** ("Adicionar à mão" e busca pelo DOI, em `BuscaPorDoi.tsx`) grava com `cadastrarNaBiblioteca`.
- **Apagar** só aparece liberado para a obra que nenhum trabalho usa. Enquanto os trabalhos são lidos, ou se a leitura falhou, o botão fica desligado com o motivo (`motivoDeNaoApagar`), porque uma obra em uso que fosse apagada **voltaria sozinha** na próxima abertura do trabalho. Pede confirmação ("Apagar a obra").
- `biblioteca.ts`: `cadastrarNaBiblioteca`, `mudarNaBiblioteca` e `apagarDaBiblioteca` (devolve a mesma biblioteca se o código não existe).
- **Refeito por dentro, sem mudar o que a pessoa vê:** a busca por DOI (`BuscaPorDoi.tsx`), a biblioteca indisponível com "Refazer" (`BibliotecaIndisponivel.tsx`) e o hook `useBibliotecaDaPessoa` saíram da Gaveta e agora servem às duas telas.

**"Fonte da obra…"** (src/editor/FonteDaObra.tsx, fonte-da-ilustracao.ts; ideia 27)
- Na barra da figura e da tabela, antes de "fonte própria". A janelinha busca a obra (as mais citadas primeiro, até 6), tem "Página (opcional)" e a caixa "Adaptado de".
- `acrescentarFonte` põe, **no fim da linha da fonte**, o separador ("; " se já havia fonte), o "Adaptado de " e a citação (forma narrativa), e desmarca "fonte própria". Desfazer e refazer funcionam como numa edição qualquer.
- A obra entra na lista de referências como qualquer obra citada (a fonte da figura aceita citações desde a 3l: `Identificacao.fonte`).

**Não muda:** o .apud (versão 29), o `.apudmodelo` (7), o PDF e o Word de quem já tinha trabalho. Um teste novo do conversor confere a fonte da figura ligada a uma obra, com "Adaptado de".

## Números (PR #103)
- **2229 testes** (155 arquivos; 30 novos: tela-inicial, biblioteca-da-pessoa, fonte-da-ilustracao, fonte-da-obra e o do conversor).
- Os dois `tsc`; `npm run codigo`: **53 casos iguais**; `prova` e `artigos` iguais aos gabaritos (os .apud de teste restaurados); `conferir-modelos`; `termos-do-csl --conferir`; `vite build`.
- **Chrome de verdade** (Playwright; claro a 1400 px, escuro a 1000 px; sem erros no console): 93 obras da biblioteca (dos dois artigos de teste), busca, "usada em", cadastrar, editar (e o outro trabalho perguntando "as obras mudaram"), apagar obra sem uso; "Fonte da obra…" na figura e na tabela, com desfazer e refazer e acrescentando a uma fonte já escrita. Roteiros em /home/claude/medir/5e5 (fora do repositório).
- Ajuste que o Chrome pediu: o botão "Trocar" quebrava letra por letra na janelinha da fonte (CSS `white-space: nowrap`).

## A conferir no Windows pelo Francisco (5e-5)
- **Painel › Biblioteca:** as obras dos seus trabalhos aparecem; a busca acha por autor; "usada em" mostra os trabalhos.
- **Editar** uma obra e abrir um trabalho que a usa: a faixa "as obras mudaram" aparece.
- **Cadastrar** uma obra nova (à mão e pelo DOI) e vê-la na gaveta de um trabalho (aba Biblioteca) e usá-la.
- **Apagar:** uma obra em uso tem o botão desligado e diz em que trabalho; uma obra nova, que nenhum trabalho usa, apaga depois da confirmação.
- **Fonte da obra…:** numa figura e numa tabela do texto, escolher a obra, a página e "Adaptado de": a fonte aparece no editor e na Prévia; desfazer (Ctrl+Z) tira a citação. Numa figura que já tem fonte escrita, a citação entra no fim.

## Deixado pela 5e (copiado para claude/pendencias.md em 05/12/2026)
- **As duas pendências da 5e-4, postas na 5f:** (1) "fora da lista", uma terceira marca da obra no trabalho (revisão cega); (2) o autor do livro no capítulo, sem "(org.)" (`container-author`; o abnt.csl precisa aprender). Os dois desenhos estão em claude/estado-v2-etapa-5e-4.md e no prompt da 5f.
- **As pontas da 5e-3:** a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação pelo teclado.
- **Da 5e-1 (Z6 e Z8):** juntar obras repetidas e completar enquanto digita ficaram de fora (as obras parecidas dos trabalhos de antes ficam duas na biblioteca).
- **A biblioteca ainda não tem:** lixeira nem desfazer do "Apagar" (a confirmação é a segurança); apagar uma obra que algum trabalho usa (fica desligado de propósito).
- **A lista dos tipos de obra** (ideia 8) está em claude/v2-tipos-de-obra-5f.md. **O Francisco escolheu o grupo A inteiro, os 14, em 05/12/2026.**
