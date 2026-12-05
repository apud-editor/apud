Vamos continuar o **desenvolvimento da V2 do Apud** com a **5e-4: a gaveta e o resto da parte 5e** (o item 12 da ordem de `claude/v2-modelos-configuraveis.md`). Este prompt foi escrito no fim da 5e-3 (02/12/2026).

**Feitas até aqui:** 5e-1, a biblioteca da pessoa por dentro (PR #98, Opus); 5e-2, a biblioteca nas telas (PR #99); correções de 02/12 (PR #100); **5e-3, o formulário de fonte e o cartão da citação (PR #101, commit 8339768)**. **Basta o Sonnet.** Se aparecer algo por dentro (o formato do .apud, o motor, regra de norma), pare e avise que precisa do Opus.

**Comece por `claude/instrucoes-de-trabalho.md`** e siga o que ele pede: explicar cada passo em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar); dizer no início qual modelo basta; medir antes e perguntar ao Francisco antes de construir.

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-5e-3.md` (o que a 5e-3 entregou, os nomes e o que ficou) e `claude/estado-v2-etapa-5e-2.md` (a biblioteca nas telas e as escolhas do Francisco).
2. `claude/estado-v2-etapa-5-parte-4.md` (a 5e-1: as contas da biblioteca em src/biblioteca) e `claude/prompt-v2-etapa-5e.md` (o plano geral da 5e; onde ele for mais velho, valem os estados).
3. `claude/v2-notas-do-francisco-02-12.md` (as notas dele no uso, o que já foi feito, o que ficou e o lugar aprovado de cada uma).
4. `claude/v2-modelos-configuraveis.md` (o item 12, o que vem logo depois dele e as decisões 21, 22, 32 e 37) e `claude/v2-ideias-do-fastformat.md` (as ideias 8, 27 e as da lista abaixo).
5. `claude/v2-ux-referencias.md` e `claude/pendencias.md` ("Deixado pela 5d" e "Deixado pela 5c-2").

## Onde estamos (confira no `main`)
- .apud na **versão 29**; `.apudmodelo` na **versão 7**; a biblioteca (`Documentos\Apud\Biblioteca.apudbiblioteca`) na **versão 1**.
- Gabarito do código com **53 casos**, todos iguais (`npm run codigo`).
- **2183 testes** (150 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 18.
- Nomes que a 5e-4 continua: a gaveta (`src/telas/Gaveta.tsx`, com as abas "Neste trabalho" e "Biblioteca" e `BibliotecaNaGaveta.tsx`), `FormularioDeReferencia` (o `estilo` e o pé fixo da 5e-3), `MarcasDaObra`, `bibliotecaDaPessoa` (src/biblioteca/guardada.ts), `letrasDasObras` (src/citacoes/preparar.ts) para o "2020a", `buscarReferencias` e `ordenarParaGaveta` (src/referencias/lista.ts), o cartão (`src/editor/cartao-da-citacao.ts`) e a janelinha da figura e da tabela (src/editor/janelinha.ts, JanelinhaDaReferencia.tsx).

## O que a 5e-4 entrega (do plano da 5e; as escolhas já tomadas estão no estado da 5e-2)
Proponha uma ordem ao Francisco e, se for muita coisa, **divida em dois PRs** (a 5e-4 e a 5e-5), cada um com o "sim" dele.

1. **"Novo capítulo deste livro"** (decisão 22): **na gaveta, no próprio livro** (escolha do Francisco): um botão na obra que abre o formulário de capítulo já com o livro (organizadores, editora, cidade, ano) preenchido.
2. **A biblioteca na tela inicial, com edição** (pedido do Francisco de 02/12): ver e alterar as obras da biblioteca fora de um trabalho. Meça e pergunte: onde fica (uma aba ao lado de Trabalhos e Modelos?), o que se edita ali, e o que acontece com os trabalhos que usam a obra (eles perguntam ao abrir, como já faz "as obras mudaram"). Apagar uma obra da biblioteca ainda não tem tela nem conta (os trabalhos guardam as cópias).
3. **Na gaveta:** ordenar por ordem de cadastro, alfabética e ano, com a busca que já existe; mostrar "2020a" e "2020b" nas obras do mesmo autor e ano (`letrasDasObras`).
4. **A data de acesso vazia vira a data do cadastro**, e não "hoje" (decisão 21).
5. **A fonte da ilustração ligada a uma referência** (ideia 27): na janelinha da figura e da tabela, "Fonte: escolher a obra", com a página e um complemento opcional ("Adaptado de"), pela mesma busca da gaveta. A fonte já aceita citações; é só tela.
6. **Revisão cega** (esconder as autocitações), **"sentence case"** no formulário e **nome abreviado da revista** (o campo raro já existe; falta o efeito no que couber a tela).
7. **As obras mais citadas no trabalho primeiro** na lista do "@" (decisão 32). O "@" continua só com as obras do trabalho.
8. **A lista dos tipos de obra para a escolha da 5f** (ideia 8): os 10 do Apud contra a NBR 6023:2025, os 30 do FastFormat, os 18 do Mettzer e os 37 do Zotero, com uma sugestão do Claude. Só a lista, em um documento do projeto: a escolha e os formulários são da 5f. **Inclua a "referência genérica"**: desde 02/12/2026, ela é o caminho proposto para a referência à mão que não é de nenhuma obra cadastrada (nota do Francisco; a 5f confere).

**Pequenas pontas da 5e-3** (se sobrar fôlego, sem prometer): refazer a conta dos campos usados quando a norma troca com o formulário aberto; o cartão da citação também pelo teclado.

## Regras que valem
- As do prompt da 5e (`claude/prompt-v2-etapa-5e.md`, "Regras que valem") e as de sempre: todo trecho de interface que espera usa `useEspera`/`AbelhaDaEspera`, registrado em `src/marca/abelha.test.ts`; **o Chrome de verdade em cada tela nova** (os dois temas, 1400 e 1000 px, "reduzir movimento" ligado e desligado, sem erros no console; o único aviso conhecido é o do motor Typst, "using deprecated parameters"); **evite avisos e linhas de explicação** (pedido do Francisco: "muitos avisos"; a redução dos avisos fica para depois do polimento).
- Referências de UX: iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero. Janelinhas e cartões não podem ficar cortados pelo cabeçalho (`topoLivre()` em src/editor/seguir.ts).
- Merge só depois do "sim" do Francisco e das três verificações verdes ("testes" duas vezes e "windows").
- Documentos grandes do projeto: `project_read` e depois `project_write` com o conteúdo inteiro.

## No fim da 5e (depois da última parte)
- **O registro:** juntar `claude/estado-v2-etapa-5e-2.md`, `claude/estado-v2-etapa-5e-3.md` e o da 5e-4 em `claude/estado-v2-etapa-5-parte-4.md`.
- **O mapa das instruções** (`claude/instrucoes-de-trabalho.md`): a 5e feita (PRs #98, #99, #101 e os da 5e-4), o estado novo, "as obras moram dentro de cada trabalho" (desde a 5e-1, também na biblioteca da pessoa) e o próximo passo: **apagar um modelo que serve de base** (Opus, pelo `claude/prompt-v2-apagar-modelo-base.md`, que já está pronto), e depois a 5f (ordem aprovada pelo Francisco em 02/12/2026).
- **O item 12 do plano e as escolhas do Francisco da 5e**, em `claude/v2-modelos-configuraveis.md`.
- **As pendências:** um "Deixado pela 5e" com o que o Francisco confere no Windows.
- **As ideias 5 (a parte da 5e), 6, 7, 8 (a lista), 27 e 33** marcadas como feitas, com os PRs, em `claude/v2-ideias-do-fastformat.md`.
- **O prompt da 5f** (o item 13: trazer e levar referências, com a referência à mão sem obra pela "referência genérica"), para depois do apagar modelo de base.

## Limites do ambiente
- O GitHub pelo `gh api` REST, com o `add_repo` antes de clonar; o merge pelo `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`.
- `npm ci` no clone; os dois `tsc` (`npx tsc --noEmit && npx tsc -p tsconfig.node.json`) antes do push; sem prettier; sem jsdom.
- `npm run artigos` regrava os .apud de teste: restaurar com `git checkout -- testes/artigos/*/*.apud`.
- O Chrome com Playwright (`/usr/bin/google-chrome`); a prévia no navegador guarda os trabalhos no localStorage (`apud:previa:<nome>`) e a biblioteca em `apud:biblioteca-da-previa`.
- O programa em Rust (src-tauri) não compila no ambiente (só o módulo dos arquivos tem `cargo test`); uma linha nova em src-tauri/src/lib.rs se confere antes num programa pequeno com `rustc`.
- Mensagens de commit terminam com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e a linha `Claude-Session: <endereço da sessão>`; os corpos de PR, com `🤖 Generated with [Claude Code](https://claude.com/claude-code)` e o endereço da sessão.
