Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5e: cadastro e gaveta** (o item 12 da ordem de `claude/v2-modelos-configuraveis.md`). **A 5d está feita** (5d-1a, PR #94; 5d-1b, PR #95; 5d-2, PR #96; 5d-3, a ordem das referências, PR #97). Este prompt foi escrito no fim da 5d-2 e atualizado depois da 5d-3 e depois da 5e-1 (02/12/2026).

**A 5e-1 está feita: a biblioteca de referências da pessoa, por dentro** (PR #98, no Opus). **O que falta da 5e são telas, e basta o Sonnet.** O registro da 5e-1, com as escolhas do Francisco, os nomes e o que ela deixou para as telas, está em **`claude/estado-v2-etapa-5-parte-4.md`**: leia antes de tudo, depois deste prompt.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta. **A parte por dentro (a 5e-1, no Opus) está feita; o resto é de telas e basta o Sonnet.** Se aparecer algo por dentro (o formato do .apud, o motor), pare e avise que precisa do Opus.

**Depois leia, nesta ordem:**
0. **`claude/estado-v2-etapa-5-parte-4.md`:** a 5e-1 (a biblioteca por dentro) e o "Deixado pela 5e-1", que abre a lista das telas abaixo.
1. `claude/v2-modelos-configuraveis.md`: o item 12 da ordem e as decisões 15, 21, 22, 32 e 37.
2. **`claude/v2-ideias-do-fastformat.md`:** as ideias 5, 6, 7, 27 e 33 (e a 8, só a lista para a escolha da 5f), com as perguntas para o começo da parte.
3. **`claude/estado-v2-etapa-5-parte-3.md`:** o registro da 5d, principalmente "Deixado pela 5d-2", "Deixado pela 5d-3" e as seções "Para a 5e". Os nomes que a 5e continua: `Documento.referencias`, `Documento.obrasSemCitacao` (a marca é do trabalho, e não da obra, para a biblioteca), a gaveta (src/telas/Gaveta.tsx), `MarcasDaObra` e `FormularioDeReferencia`; para o "2020a" na gaveta, `letrasDasObras` (src/citacoes/preparar.ts, da 5d-3).
4. `claude/estado-v2-etapa-5-parte-2.md`: o "+" do formulário da 5c-2 (`pedacosDosCampos`, `CampoDeTexto.raro/dica/grupo`, os botões `mais-campo` e `mover-mais`), que é o mecanismo dos campos raros.
5. `claude/v2-zotero-por-dentro.md` e `claude/v2-mettzer-por-dentro.md`: a biblioteca e o formulário deles.
6. `claude/pendencias.md` (principalmente "Deixado pela 5d" e "Deixado pela 5c-2"), `claude/v2-ux-referencias.md` e o protótipo (o guia visual).

## Onde estamos (confira no `main`, depois da 5e-1)
- .apud na **versão 29** (a ligação da obra com a biblioteca); `.apudmodelo` na **versão 7**; o arquivo da biblioteca (`Documentos\Apud\Biblioteca.apudbiblioteca`) na **versão 1**.
- Gabarito do código com **53 casos**, todos iguais (`npm run codigo`).
- **2123 testes** (141 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 17.
- Modelos: Em branco revisão 16, ABNT 26, APA 22, exemplo 18, ABNT com citações da APA 7.
- **Da 5d-3:** a ordem da lista é a regra Lista de referências › `ordem`, e só a referência escrita à mão se move (decisão 15). A biblioteca não muda isso.

## O que a 5e entrega

### Por dentro (Opus, o primeiro PR): **feito na 5e-1 (PR #98)**
O texto abaixo fica como registro; as escolhas do Francisco (um arquivo só; mudar num trabalho muda a biblioteca, e os outros perguntam; os trabalhos que já existem entram na primeira abertura; "usada em") e o que entrou estão em `claude/estado-v2-etapa-5-parte-4.md`.

**A biblioteca de referências da pessoa, fora do trabalho** (decisão 37, ideia 5).
- Uma biblioteca no computador, com as obras de todos os trabalhos. Cada trabalho continua levando a **cópia** das obras que usa (abre igual em outro computador), ligada à biblioteca pelo código da obra, com um aviso parecido com "o modelo mudou" quando a obra muda na biblioteca (a pergunta de detalhe: atualizar sozinho ou perguntar; ver as perguntas da ideia 5).
- A gaveta e o "@" buscam também na biblioteca; a obra da biblioteca entra no trabalho quando é citada ou marcada.
- **Meça antes e pergunte ao Francisco:** onde mora a biblioteca (uma pasta ou um arquivo só, em Documentos\Apud, como os modelos), o que acontece com as obras dos trabalhos que já existem, e como a pessoa vê de que trabalho cada obra veio.
- Muda o formato do .apud (a ligação da obra com a biblioteca), não o PDF nem o Word. **Todo .apud de verdade abre e sai com o mesmo PDF.**
- Lembrar: as marcas "nas referências" e "consultada" (`obrasSemCitacao`) são do trabalho, e não da obra; a lista das obras para escolher a original do apud (até 8) e a da gaveta são as que a biblioteca vai ampliar.

### As telas (Sonnet)
0. **As telas da biblioteca** (o "Deixado pela 5e-1" de `claude/estado-v2-etapa-5-parte-4.md`; as contas estão prontas e testadas em src/biblioteca):
   - **a faixa e a janela "as obras mudaram na biblioteca"**, no jeito de "o modelo mudou" (4b-3: `JanelaOModeloMudou`, a faixa no alto do editor), com uma linha por obra (Atualizar | Manter a deste trabalho) e os campos que mudaram (`oQueMudouNaBiblioteca`, `decidirAsMudancas`);
   - **a gaveta e o "@" buscando também na biblioteca** (`buscarNaBiblioteca`), as obras do trabalho primeiro e as da biblioteca depois, marcadas; a obra entra no trabalho quando é citada ou marcada (`trazerParaOTrabalho`); a lista da obra original do apud na janela de citar também;
   - **"usada em"** na gaveta (`usadaEm`);
   - **a biblioteca indisponível** (arquivo estragado ou de um Apud mais novo) e a gravação que falhou, ditas num lugar discreto, com "Refazer a biblioteca a partir dos trabalhos".
1. **A referência pronta no pé do formulário** (ideia 6): a obra no estilo do trabalho, mudando enquanto a pessoa preenche (o worker já monta).
2. **A dica de quem usa cada campo** (ideia 7): "este modelo não mostra este dado", descoberto montando a referência com e sem o campo.
3. **O sinal visual dos campos vazios** (ideia 33; escolha do Francisco: um sinal, e não uma frase): no formulário de conferência, os campos vazios que o modelo usa ficam marcados. Mostrar duas ou três opções (cor e forma) antes de escolher.
4. **A fonte da ilustração ligada a uma referência** (ideia 27): na janelinha da figura e da tabela, "Fonte: escolher a obra", com a página e um complemento opcional ("Adaptado de"), pela mesma busca da gaveta e do "@".
5. **Pedidos do uso:**
   - a data de acesso vazia vira a data do cadastro, e não "hoje" (decisão 21);
   - "Novo capítulo deste livro" (decisão 22);
   - na gaveta, ordenar por ordem de cadastro, ordem alfabética e ano, com uma busca;
   - mostrar "2020a" e "2020b" nas obras do mesmo autor e ano;
   - revisão cega (esconder as autocitações), "sentence case" no formulário e nome abreviado da revista.
6. **UX (decisão 32):** o cartão da referência ao passar o mouse na citação (autor, título, ano e o "2020a"; avisa quando a citação direta está sem página; referências: Zotero e Obsidian) e as obras mais citadas no trabalho primeiro na lista do "@".
7. **A lista dos tipos de obra para a escolha da 5f** (ideia 8): os 10 do Apud contra a NBR 6023:2025, os 30 do FastFormat, os 18 do Mettzer e os 37 do Zotero, com uma sugestão do Claude. Só a lista: a escolha e os formulários são da 5f.

**Meça antes e pergunte ao Francisco** (com a recomendação, as imagens e o que tomou de cada referência de UX): onde a biblioteca aparece na gaveta e no "@" (junto, depois de uma linha, ou numa aba), o jeito da janela "as obras mudaram", o jeito do sinal dos campos vazios, onde fica a referência pronta no formulário, onde fica o cartão ao passar o mouse na citação, e se o "Novo capítulo deste livro" fica na gaveta ou no formulário.

## Regras que valem
- As mesmas do prompt da 5d (`claude/prompt-v2-etapa-5d.md`, "Regras que valem") e da 5d-2 (`claude/prompt-v2-etapa-5d-2.md`): explicar em linguagem simples; as perguntas antes de construir; todo trecho de interface com a marca de espera certa (um dos dois carregandos, `useEspera`, registrado em `src/marca/abelha.test.ts`).
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console. O único aviso conhecido é o do motor Typst ("using deprecated parameters").
- **Em toda decisão nova de UX/UI**, lembre as referências do Francisco: iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero. **Evite avisos e linhas de explicação onde não são necessários** (pedido do Francisco na 5d-3: "tem muitos avisos já no app").
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. A ferramenta só deixa gravar um documento lido na conversa: leia com `project_read` antes.
- Merge só depois do "sim" do Francisco, com os testes verdes.

## No fim da 5e
- **O registro:** `claude/estado-v2-etapa-5-parte-4.md` (começado na 5e-1), com as escolhas do Francisco das telas, o que cada PR entregou (com os nomes), o que foi conferido e o que ele confere no Windows.
- **O mapa das instruções** (`claude/instrucoes-de-trabalho.md`): a 5e feita (com a 5e-1, PR #98, e o .apud na versão 29), o estado novo, os trechos velhos que mudaram ("as obras moram dentro de cada trabalho": desde a 5e-1, também na biblioteca da pessoa) e o próximo passo (a 5f).
- **O item 12 do plano e as escolhas do Francisco da 5e**, em `claude/v2-modelos-configuraveis.md`.
- **As pendências:** um "Deixado pela 5e", com o que o Francisco confere no Windows (o da 5e-1 está no estado da 5e).
- **As ideias 5 (a parte da 5e), 6, 7, 27 e 33 (o sinal)** marcadas como feitas, com os PRs, em `claude/v2-ideias-do-fastformat.md`.
- **O prompt da 5f** (o item 13: trazer e levar referências).

## Limites do ambiente
Os mesmos do prompt da 5d (`claude/prompt-v2-etapa-5d.md`, "Limites do ambiente que já conhecemos"):
- o GitHub pelo `gh api` REST, com o `add_repo` antes de clonar; o merge pelo `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`;
- um PR feito em cima de outro ainda aberto: antes do merge do de baixo, aponte o de cima para o `main` (`gh api -X PATCH …/pulls/<n> -f base=main`), e depois do merge refaça o ramo de cima sobre o `main` (`git rebase --onto origin/main <commit de baixo> <ramo>`);
- `npm ci` no clone; os dois `tsc` (`npx tsc --noEmit && npx tsc -p tsconfig.node.json`) antes do push;
- sem prettier; sem jsdom;
- `npm run artigos` regrava os .apud de teste: restaurar com `git checkout -- testes/artigos/*/*.apud`;
- o Chrome com Playwright;
- o programa em Rust (src-tauri) não compila aqui (faltam as bibliotecas do sistema): só o módulo dos arquivos tem `cargo test`. Uma linha nova em src-tauri/src/lib.rs se confere antes num programa pequeno com `rustc` (na 5e-1, a verificação "windows" pegou um erro de tipo);
- as mensagens de commit e os corpos de PR com as linhas de sempre.