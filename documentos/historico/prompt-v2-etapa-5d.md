Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5d: editar à mão citações e referências** (o item 11 da ordem de `claude/v2-modelos-configuraveis.md`). **A 5c está feita:** a 5c-1 (por dentro, PR #92) e a 5c-2 (as telas, PR #93). Este prompt foi escrito no fim da 5c-2 (02/12/2026) e já traz as três ideias da decisão 37 que entram aqui (24, 31 e 32).

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta.

**A 5d tem uma parte por dentro (Opus) e outra de telas (Sonnet).** Recomendo dividir, como na 5c:
- **5d-1, por dentro (Opus):**
  - o formato do .apud (versão 26);
  - o motor e o processador: o texto livre antes e depois, a obra original do *apud* cadastrada, as obras consultadas e a lista por capítulo;
  - a referência movida "só esta" por cima do processador;
  - a lista como texto no editor.
- **5d-2, as telas (Sonnet).**

Pergunte ao Francisco antes de começar se ele quer assim (e se a 5d-1 cabe num PR só).

**Depois leia, nesta ordem:**
1. o item 11 da ordem e as decisões 6, 15, 17 e 37 em `claude/v2-modelos-configuraveis.md`;
2. `claude/v2-ideias-do-fastformat.md`: as **ideias 24, 31 e 32** (o que o Apud já tem, o que falta) e as perguntas da 5d no fim;
3. `claude/estado-v2-etapa-5-parte-2.md`: o que a 5c fez (a 5c-1 e a 5c-2), os nomes e as escolhas do Francisco;
4. `claude/estado-v2-etapa-5-parte-1.md` (a 5a: o citeproc-js no worker, a `ListaPronta`, a lista única de regras);
5. `claude/estado-v2-etapa-3-parte-4.md` (a 3i: a janelinha da citação, o "@" e o lugar reservado do "Escrever à mão");
6. `claude/pendencias.md`: o "Deixado pela 5c-2" e o "Deixado pela 4a-3" (o que o CSL não sabe dizer num estilo importado);
7. `claude/v2-ux-referencias.md` e o protótipo (o guia visual; o desenho está no artefato do tipo Design, `project/Main.dc.html`).

## Onde estamos (confira no `main`)
- .apud na **versão 25**; `.apudmodelo` na **versão 4**.
- Gabarito do código com **48 casos**, todos iguais (`npm run codigo`).
- **2014 testes** (130 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 16.
- Modelos: Em branco revisão 13, ABNT 23, APA 19, exemplo 15, ABNT com citações da APA 4.

## O que a 5d entrega
1. **A lista de referências como texto no editor** (pedido do uso):
   - o bloco da lista mostra as referências montadas (desde a 5a, a lista existe como texto: `ListaPronta`, src/citacoes/lista.ts), no lugar da linha "lista montada pela norma";
   - a edição à mão e a mudança de posição se fazem ali.
2. **Editar à mão uma citação e uma referência** (decisão 6):
   - o texto escrito pela pessoa vale por cima do que o motor ou o processador montam, como "só esta";
   - o aviso de quando a obra muda depois (o texto à mão não acompanha);
   - um jeito de voltar ao automático.

   É também a saída para o caso raro de um estilo importado (decisão 17: na APA do Zotero, "Dias & Lopes (2025)" na narrativa). O lugar do "Escrever à mão" na janela de citar já está reservado: é mais um item de `SECOES` (src/citacoes/secoes.ts), depois de "Fala sem referência".
3. **Mover uma referência na lista como "só esta"** (decisão 15): por cima do processador, pelo código de cada referência que ele devolve.
4. **Decisão 37, ideia 31 (do Zotero): o texto livre antes e depois da citação** ("cf.", "ver também", "e.g.", "grifos no original"):
   - **por dentro:** dois campos em cada obra da citação (`ObraCitada`). O motor do Apud os escreve dentro dos parênteses, antes do autor e depois da página; num estilo importado, vão ao processador como `prefix` e `suffix` (o caminho já existe em src/citacoes/do-estilo.ts, para o que é do Apud). Muda o formato do .apud e o PDF e o Word só onde for usado;
   - **na janelinha:** duas caixas em cada obra, embaixo da página (a 5c-2 deixou o lugar; a linha "Como entra no texto" fica embaixo delas). Na janela de citar, na seção de cada obra;
   - **no "@":** decidir com o Francisco se há um jeito de escrever ("@silva 15, cf."?) ou só pela janelinha.
5. **Decisão 37, ideia 24 (do FastFormat): a lista por capítulo e a obra do *apud* na lista:**
   - **a lista de referências por capítulo:** uma lista ao fim de cada capítulo, com as obras citadas nele, montada pelo processador capítulo a capítulo; uma regra do modelo, com o valor de hoje ("no fim do trabalho"). Muda o PDF e o Word de quem usar;
   - **a obra não consultada do *apud* na lista:** a escolha "a obra original entra na lista: não | sim". Hoje a obra original é só um texto (`original: string`); para "sim", ela precisa poder ser uma obra cadastrada (muda o formato do .apud). Conferir o que a NBR 10520:2023 e a APA dizem;
   - **pergunte ao Francisco:** a lista por capítulo vale para o trabalho inteiro ou capítulo a capítulo?
6. **Decisão 37, ideia 32 (do Zotero): as obras consultadas** (lidas e não citadas):
   - a marca "consultada" na obra (na gaveta e no formulário), para ela sair na lista sem citação; o processador recebe as obras não citadas (as "uncited items" do citeproc-js);
   - a regra do modelo: **junto das referências** (na ordem do estilo) **ou numa lista separada**, logo depois, com o título do modelo ("Obras consultadas"), que a pessoa pode trocar;
   - **pergunte ao Francisco:** qual fica como valor da ABNT e da APA, e qual título a lista separada leva. O valor de hoje não muda nenhum PDF (nenhum trabalho tem obra consultada).
7. **Em aberto, do Francisco (decisão 36): o voo da abelha da citação à lista de referências.** Só pode entrar na 5d ou depois dela, porque precisa da lista como texto no editor. Pergunte se ele quer ver em GIF (opções) agora ou deixar para o Polimento.

**Meça antes e pergunte ao Francisco** (com a recomendação e as imagens):
- como a lista aparece no editor e como se edita uma referência à mão;
- onde ficam as duas caixas do texto livre;
- as perguntas das ideias 24 e 32 (acima).

## Regras que valem
- **Toda regra nova entra em todos os modelos** (paridade, decisão 24) com o valor de hoje (decisão 8): o gabarito fica igual nos trabalhos que não usam o que é novo. Se mudar o PDF, pare e explique.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-5-parte-2.md` ("Conferido"). Se /home/claude/medir não existir, refaça-os.
- **O .apud sobe de versão (26)** com a conversão de um arquivo antigo, testada nos 15 .apud de verdade, e um Apud antigo recusa o arquivo novo com o aviso de sempre.
- **O PR diz o que muda no que vai para o Word** (decisão 33): a lista por capítulo, o texto livre, as obras consultadas e o texto escrito à mão.
- **Toda espera nova usa um dos dois carregandos** (o grande, `Escrevendo`, ou o pequeno, `AbelhaDaEspera`, os dois com `useEspera`) e entra numa das duas listas do teste de esperas (`src/marca/abelha.test.ts`).
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console. O único aviso conhecido é "using deprecated parameters for the initialization function" (do motor Typst).
- **Em toda decisão nova de UX/UI**, lembre as referências do Francisco (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero; `claude/v2-ux-referencias.md`) e diga o que tomou de cada uma. Disposição, cor, tipografia, ícone, logo ou animação: explique e pergunte antes (na animação e no ícone, com GIFs).
- Ao Francisco, peça só o que não dá para testar daqui.
- Merge só depois do "sim" do Francisco, com os testes verdes.
- **No fim:**
  - escreva o registro da 5d (um documento de estado novo, `claude/estado-v2-etapa-5-parte-3.md`);
  - atualize o mapa das instruções, o item 11 do plano e as pendências;
  - marque as ideias 24, 31 e 32 como feitas em `claude/v2-ideias-do-fastformat.md`;
  - escreva o prompt da 5e (o item 12: cadastro e gaveta, com a biblioteca da pessoa por dentro no começo, e as ideias 5, 6, 7, 27 e 33).
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. A ferramenta só deixa gravar um documento lido na conversa: leia com `project_read` antes. Se ela recusar dizendo que o texto não foi visto, repita a mesma chamada.

## Os nomes que a 5c deixou (a lista completa está em `claude/estado-v2-etapa-5-parte-2.md`)
- **A forma do autor (5c-1 e 5c-2):**
  - `Citacao.autor`, `FormaDoAutorNoTexto` (src/documento/referencias.ts);
  - `formaDaCitacao`, `Motor.nomesNaNarrativa` (src/citacoes/motor.ts);
  - `FormaNoTexto`, `FORMAS_NO_TEXTO`, `formaNoTexto`, `comFormaNoTexto`, `exemploDaForma` (src/citacoes/leve.ts);
  - `FormasDoAutor`, `NOME_DA_FORMA` (src/editor/FormasDoAutor.tsx);
  - `FormularioDeCitacao.autor` (src/citacoes/janela.ts);
  - `tracoDoSoOAno` e o `soOAno` do estado do "@" (src/editor/arroba.ts);
  - `citacaoRapida(referencia, localizador, autorNoTexto, autor)` (src/citacoes/rapida.ts).
- **A janelinha da citação** (src/editor/JanelinhaDaCitacao.tsx): cada obra é um `.jc-obra`, com a linha do nome e da página (`.jc-linha`); as caixas do texto livre entram dentro dele, depois da linha.
- **O formulário:**
  - `CampoDeTexto.raro`, `dica` e `grupo`, `PERGUNTA_DO_GRUPO` (src/referencias/formulario.ts);
  - na tela, `pedacosDosCampos` e o "+" da linha do autor (`comPartes`, src/telas/FormularioDeReferencia.tsx).

  A marca "consultada" (ideia 32) pode usar o mesmo jeito.
- **As notas das regras:**
  - `notaDoEstilo`, `notaDosDados`, `avisoDosDados`, `obrasSemDiaEMes` (src/modelos/notas-das-regras.ts);
  - `LinhaDoPainel.nota` (src/modelos/painel.ts) e `EscolhaDoAutor.nota` (src/referencias/escolhas.ts).
- **A lista:**
  - `ListaPronta`, `textoDaReferencia` (src/citacoes/lista.ts);
  - `listaDeReferencias` (src/conversor/typst.ts, com a fonte, o tamanho e o alinhamento da própria lista);
  - `doProcessadorNoWorker` (a lista e, num estilo importado, as citações).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - o `gh` GraphQL está bloqueado: use `gh api` REST;
  - antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). Clone raso: `git clone --depth 1 https://github.com/apud-editor/apud`;
  - **abrir PR:** `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`;
  - **merge**, só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`. Se a chamada for interrompida, confira antes de repetir: `gh api repos/apud-editor/apud/pulls/<n> --jq '.state, .merged'`;
  - **push:** `git -c push.negotiate=true push -u origin <ramo>`;
  - **esperar os testes:** um laço nos check-runs do commit (`gh api repos/apud-editor/apud/commits/<sha>/check-runs`), com `timeout` de até 560000 ms, até haver 3 completos.
- **Ambiente:**
  - sem internet livre;
  - o clone precisa de `npm ci`;
  - **a CI confere também os tipos dos testes:** rode `npx tsc --noEmit && npx tsc -p tsconfig.node.json` antes do push;
  - sem jsdom: os testes de tela usam `renderToStaticMarkup` (testes com JSX em arquivos .tsx);
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`): para medir, use um teste do vitest copiado para src/ (e apagado depois);
  - `npm run artigos` grava de novo os .apud dos dois artigos de teste: restaure-os depois (`git checkout -- testes/artigos/*/*.apud`, com o resto já no commit);
  - **nunca rode uma limpeza do git que apague trabalho** (`git checkout .`, `git reset --hard`, `git clean`) com mudanças não salvas: faça o commit antes.
- **Chrome de verdade:**
  - `/usr/bin/google-chrome`, com Playwright em Python e `args=["--no-sandbox"]`;
  - a prévia roda com `npx vite --port 5173`; depois, `pkill -f "vite --port 5173"`. Na primeira vez que a Prévia abre numa sessão, o Vite recarrega a página: rode o roteiro de novo;
  - para abrir um .apud: ponha o texto dele no `localStorage`, na chave `apud:previa:<nome>.apud`, como `{ conteudo, modificado }`, recarregue a página e dê dois cliques no nome do trabalho no Painel (`get_by_text(<nome do trabalho>, exact=True).dblclick()`);
  - **os menus do trabalho** são `role="menuitem"` (Arquivo › "Configurações do trabalho…" abre as Configurações, com a aba "Escolhas do autor");
  - **a gaveta de referências:** o botão "Referências" da coluna de ícones (`[aria-label="Painéis"] button[aria-label="Referências"]`; o menu "Referências" do cabeçalho tem o mesmo nome) › "Adicionar à mão";
  - **o painel do bloco:** o botão que começa com "Opções" na mesma coluna;
  - **o Editor de modelo:** Painel › `get_by_text("Modelos", exact=True)` › o botão "Mais opções de APA" › o item "Editar o modelo". A Abertura do exemplo começa recolhida: clique em `.ab-recolhida` para abri-la;
  - o tema fica na chave `apud:tema` (`claro`, `escuro` ou `sistema`); os modelos da pessoa ficam na chave `apud:modelo:`;
  - depois de clicar num botão (o "Prévia", por exemplo), clique no editor (`.ProseMirror`) antes de digitar: a barra de espaço aperta o botão de novo;
  - os roteiros da 5c-2 (base.py, forma.py, form2.py, editor3.py) ficaram em /home/claude/medir/5c2, fora do repositório (numa conversa nova, refaça).
- **Commits e PRs:**
  - as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão;
  - o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
