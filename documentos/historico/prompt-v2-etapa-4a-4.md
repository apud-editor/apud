Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 4a-4: o "o modelo mudou" por dentro, o arquivo de modelo para compartilhar e importar com conferência**, a última das quatro partes da 4a (o item 8 da ordem de `claude/v2-modelos-configuraveis.md`). As três primeiras estão no `main` desde 01/12/2026:
- 4a-1: PR #70, commit e80fb96;
- 4a-2: PR #71, commit 0fa5d07;
- 4a-3a: PR #72, commit aec00b2;
- 4a-3b: PR #73, commit 112f6f2.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede: explique cada passo em linguagem simples, como para um leigo, e diga no início qual modelo basta. **A 4a-4 é do Opus:** mexe na herança dos modelos, no formato do `.apudmodelo` e, se guardar o que a pessoa recusou, no formato do `.apud`.

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-4-parte-1.md`: as escolhas do Francisco para a 4a inteira, o que a 4a-1, a 4a-2 e a 4a-3 fizeram, os nomes novos, as lições e os roteiros de medir;
2. `claude/prompt-v2-etapa-4a.md`: o pedido da 4a inteira (os itens 2 e 5 são da 4a-4), as regras e os limites do ambiente;
3. as decisões 4 e 6 de `claude/v2-modelos-configuraveis.md`;
4. `claude/pendencias.md` ("Deixado pela 4a-2", item 3, e "Deixado pela 4a-3").

## Onde estamos (confira no `main`)
- .apud na **versão 22**; `.apudmodelo` na **versão 2**.
- Gabarito do código com **46 casos**, todos iguais.
- **1750 testes**; `cargo test` de src-tauri/arquivos com 9.
- Modelos: Em branco revisão 12, ABNT 21, APA 18, exemplo 13, ABNT com citações da APA 2.
- **Os modelos da pessoa** já existem por dentro (`.apudmodelo` em Documentos\Apud\Modelos, src/modelos/arquivo-de-modelo.ts e da-pessoa.ts), com a peça trocável das citações e, desde a 4a-3, o estilo CSL importado (e o pai) dentro do arquivo e da cópia do modelo no `.apud`.

## O que a 4a-4 entrega (decisões 4 e 6; escolhas do Francisco de 01/12/2026 em `claude/estado-v2-etapa-4-parte-1.md`)
1. **O "o modelo mudou" por dentro.** O trabalho guarda a cópia do modelo (decisão 4). Quando o modelo de onde ela veio tem uma revisão nova (um que vem no Apud, ou um da pessoa), o Apud:
   - sabe dizer o que mudou, valor a valor, com o antes e o depois: os valores, os atalhos e o estilo importado;
   - aplica só o que a pessoa aceitar;
   - **lembra o que ela recusou** e não pergunta de novo, a não ser que o modelo mude aquele valor outra vez (decisão do Claude, contada ao Francisco).

   A tela é da 4b. Pense também na peça das citações e nos modelos em vários níveis: a revisão nova pode ser de um modelo de cima.
2. **O arquivo de modelo para mandar a outra pessoa** (decisão 6). O `.apudmodelo` leva:
   - as diferenças e a revisão da base (já leva);
   - o estilo importado, com o pai (já leva, desde a 4a-3);
   - **as imagens** (o logo da instituição);
   - **os modelos de cima que não vêm no Apud** (um modelo da pessoa feito a partir de outro da pessoa), para quem recebe conseguir usar.
3. **Importar com conferência.** O Apud confere o arquivo recebido e recusa, explicando, um arquivo estragado ou de um Apud mais novo. Decidir o que fazer quando a pessoa já tem um modelo com o mesmo código (em outra revisão) e quando falta um modelo de cima. Depois, guarda o modelo na pasta.

**Meça antes e pergunte ao Francisco** (com a recomendação):
- se a 4a-4 cabe num PR ou em dois;
- onde fica guardado o que a pessoa recusou (no `.apud`, o que sobe a versão, ou em outro lugar);
- o que fazer com um modelo recebido cujo código já existe na pasta;
- como as imagens vão no arquivo (o logo está hoje no trabalho, e não no modelo: confira no código).

**Não comece a 0d nem a 4b.** Depois da 4a vem a **0d, a marca nova** (decisão 36 de `claude/v2-modelos-configuraveis.md`, aprovada em 01/12/2026), e só então a 4b. No fim da 4a-4, **escreva o prompt da 0d** (`claude/prompt-v2-etapa-0d.md`, Sonnet): trocar o símbolo, o logotipo, os ícones do programa, o favicon e a animação pelo kit v2 (0d-1) e pôr a abelha no carregamento, no "Salvo" e nas telas vazias (0d-2), tudo a partir de `claude/v2-marca-revisao.md`. O prompt da 0d pede ao Francisco que anexe o `apud-kit-v2.zip` na conversa (ou que o Claude gere os arquivos de novo) e, no fim da 0d, pede o prompt da 4b (`claude/prompt-v2-etapa-4b.md`, Sonnet): as telas dos modelos, o item 9 da ordem, com o que as partes da 4a deixaram para ela (`claude/pendencias.md`).

## Regras que valem (as do prompt da 4a)
- Os 46 casos do gabarito ficam iguais; casos novos podem entrar, gravados com o motivo.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-4-parte-1.md` ("Conferido (4a-1)"; refaça-os se /home/claude/medir não existir).
- Paridade: o teste continua passando, e um modelo novo entra nele sozinho.
- O PR diz o que muda no que vai para o Word (decisão 33).
- Merge só depois do "sim" do Francisco, com os testes verdes. No fim, atualize `claude/estado-v2-etapa-4-parte-1.md`, o mapa das instruções, o item 8 do plano e as pendências.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`.
- **Estilos reais do Zotero** para os testes estão em `testes/estilos` (com os ajudantes `estiloDoZotero` e `modeloComEstiloDoZotero`, em scripts/prova-lib.ts). Outro estilo do repositório público `citation-style-language/styles` abre daqui só para leitura (clone raso e esparso; o jeito está em `claude/prompt-v2-etapa-4a-3.md`).
