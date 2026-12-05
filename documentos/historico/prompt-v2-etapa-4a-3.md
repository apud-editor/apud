Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 4a-3: o estilo CSL importado**, a terceira das quatro partes da 4a (o item 8 da ordem de `claude/v2-modelos-configuraveis.md`). A 4a-1 (PR #70, commit e80fb96) e a 4a-2 (PR #71, commit 0fa5d07) estão no `main` desde 01/12/2026.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede: explique cada passo em linguagem simples, como para um leigo, e diga no início qual modelo basta. **A 4a-3 é do Opus:** mexe no motor de citações, no worker do citeproc-js, no editor e no formato do .apud.

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-4-parte-1.md`: as escolhas do Francisco para a 4a inteira, o que a 4a-1 e a 4a-2 fizeram, os nomes novos, as lições e os roteiros de medir;
2. `claude/prompt-v2-etapa-4a.md`: o pedido da 4a inteira (o item 4 é a 4a-3), as regras e os limites do ambiente;
3. as decisões 9, 10, 16 e 17 de `claude/v2-modelos-configuraveis.md` e `claude/prova-v2-motor-referencias.md` (as opções por cima de um estilo importado, os estilos dependentes, a citação no texto);
4. `claude/pendencias.md` ("Deixado pela 5a-1 e pela 5a-2", item 3, e "Deixado pela 4a-2").

## Onde estamos (confira no `main`)
- .apud na **versão 21**; gabarito do código com **43 casos**, todos iguais; **1700 testes**; `cargo test` de src-tauri/arquivos com 9.
- Modelos: Em branco revisão 11, ABNT 20, APA 17, exemplo 12, e o exemplo "ABNT com citações da APA" revisão 1.
- **Os modelos da pessoa** já existem por dentro (arquivos `.apudmodelo` em Documentos\Apud\Modelos, src/modelos/arquivo-de-modelo.ts e da-pessoa.ts), com a peça trocável das citações ("citações de").

## O que a 4a-3 entrega (escolhas do Francisco, 01/12/2026)
1. **O modelo com um estilo CSL importado:** o modelo da pessoa guarda o estilo e, se ele for dependente, o estilo "pai" (no `.apudmodelo`). **O trabalho também leva uma cópia do estilo** (e do pai), para abrir igual mesmo sem o modelo: o .apud muda de versão (autorizado pelo Francisco; conte no PR).
2. **As cinco mudanças por cima já provadas**, aplicadas no arquivo do estilo por programa, ao carregar: et al., prenomes, "e" ou "&", sobrenome em maiúsculas e as palavras ("Disponível em", "Acesso em", "In", os meses). **Só valem as mudanças que o modelo pede** (num estilo importado, sem pedido, sai como no Zotero). O nome curto da revista e as maiúsculas nos títulos ficam para a 5c.
3. **A citação no texto vem do citeproc-js** num estilo importado (decisão 17; `Motor.origem` = "estilo", src/citacoes/motor.ts). O Apud acrescenta o que é dele: apud, "grifo nosso", "tradução nossa", fala de participante e o localizador digitado. **O editor espera o worker** para mostrar a citação. O PDF também usa a citação do processador.
4. **O recuo da lista segue o estilo:** se o .csl pede o recuo das linhas seguintes (hanging-indent), 1,27 cm; se não pede, nenhum. A pessoa pode trocar (por exemplo, um valor "como no estilo" no recuo das linhas seguintes). `ListaPronta.recuoDoEstilo` já existe.
5. **Um estilo de notas** (class="note") é **recusado com aviso**: chega na parte Sistemas. A 4a-3 aceita autor e data, numérico e autor e página.
6. **Conferir com estilos reais do Zotero.** O repositório público `citation-style-language/styles` abre daqui só para leitura: clone raso e esparso (`GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --filter=blob:none --sparse https://github.com/citation-style-language/styles`, depois `git sparse-checkout set --no-cone '/apa.csl' '/dependent/…'`). Use alguns independentes (APA, Vancouver, IEEE, MLA, Chicago autor-data, um de universidade brasileira) e um dependente de revista brasileira. Os dados vão na forma do Zotero (`FORMA_DOS_DADOS` dá "csl").

**Meça antes e pergunte ao Francisco** se a 4a-3 cabe num PR ou em dois (por exemplo: primeiro guardar o estilo, o pai, as mudanças e o recuo; depois a citação do processador no editor e no PDF). **Não comece a 4b.**

## Regras que valem (as do prompt da 4a)
- Os 43 casos do gabarito ficam iguais; casos novos podem entrar, gravados com o motivo.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-4-parte-1.md` ("Conferido (4a-1)"; refaça-os se /home/claude/medir não existir).
- Paridade: o teste continua passando, e um modelo novo entra nele sozinho.
- O PR diz o que muda no que vai para o Word (decisão 33).
- Merge só depois do "sim" do Francisco, com os testes verdes. No fim, atualize `claude/estado-v2-etapa-4-parte-1.md`, o mapa das instruções, o item 8 do plano e as pendências.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`.
