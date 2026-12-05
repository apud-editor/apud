Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5c-2, as telas das palavras e das opções dos módulos D (citações) e G (referências)**, a segunda e última parte da 5c (o item 10 da ordem de `claude/v2-modelos-configuraveis.md`). **A 5c-1 (por dentro) está no `main` desde 02/12/2026** (PR #92, commit d452265). Este prompt foi escrito no fim da 5c-1 e ganhou, em 02/12/2026, o item 6 (decisão 37, as ideias vindas do FastFormat). As outras ideias da decisão 37 (do Mettzer, do Zotero, do abnTeX2 e do Typst app, 40 ao todo) **não mudam o que a 5c-2 faz**: vão para a 5d, a 5e, a 5f, a 3n, a 6 e o Polimento. Só o prompt da 5d, escrito no fim desta parte, leva as da 5d.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta.

**A 5c-2 é do Sonnet:** só telas, que ligam o que a 5c-1 deixou pronto. Se aparecer algo por dentro (o formato do .apud, o motor, os estilos CSL, a leitura da norma), pare e avise: é do Opus. **A única exceção combinada é a linha do modelo ABNT do item 6** (uma regra que já existe passa a ser escolha, sem mudar o valor).

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-5-parte-2.md`: o que a 5c-1 fez, as escolhas do Francisco, os nomes e, no fim, **"O que fica para a 5c-2"** (a lista desta parte);
2. o item 10 da ordem e a decisão 37 em `claude/v2-modelos-configuraveis.md`;
3. `claude/v2-ideias-do-fastformat.md`: a ideia 3 (a que entra aqui) e as ideias 24, 31 e 32, que vão para a 5d (para o prompt da 5d, no fim). As da 5e e da 5f (5 a 8, 27, 29, 30, 33 e 34) não são desta parte: **o sinal dos campos vazios no formulário (ideia 33) é da 5e**; não o faça aqui, mesmo mexendo no formulário;
4. `claude/estado-v2-etapa-4-parte-2.md`: as telas da 4b (o Editor de modelo, o painel, "Personalizar…", as janelas) e `claude/estado-v2-etapa-3-parte-4.md` (a 3i: a janelinha da citação, o "@");
5. `claude/pendencias.md`: o "Deixado pela 5c-1";
6. `claude/v2-ux-referencias.md` e o protótipo (o guia visual; o desenho está no artefato do tipo Design, `project/Main.dc.html`).

## Onde estamos (confira no `main`)
- .apud na **versão 25**; `.apudmodelo` na **versão 4**.
- Gabarito do código com **48 casos**, todos iguais (`npm run codigo`).
- **1990 testes** (126 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 16.
- Modelos: Em branco revisão 13, ABNT 22, APA 19, exemplo 14, ABNT com citações da APA 3.

## O que a 5c-2 entrega
1. **A forma do autor na citação** (escolha do Francisco, 02/12/2026):
   - na janelinha da citação (src/editor/JanelinhaDaCitacao.tsx) e na janela de citar (src/editor/JanelaDeCitacao.tsx), uma linha com as formas **escritas com o nome da própria obra**: "Pavan (2025)", "Leonel Pavan (2025)" (nome completo) e "(2025)" (só o ano: a pessoa escreve o nome na frase), como o "Suprimir autor" do Zotero. Hoje a janela tem a caixa "Autor no texto"; a linha nova fica junto dela;
   - grava `Citacao.autor` (só na narrativa; sem o campo, só o sobrenome). O motor já monta, também num estilo importado;
   - **no "@"**: `-@pavan` (o traço antes do "@", como no Pandoc e no Obsidian) insere a citação só com o ano. O Enter (entre parênteses) e o Shift+Enter (autor no texto) continuam;
   - **deixe lugar, na janelinha, para o texto livre antes e depois da citação** ("cf.", "ver também"; ideia 31), que a 5d acrescenta: a disposição da linha nova não deve impedir mais duas caixas depois;
   - mostre antes, com imagens, onde a linha entra (disposição nova: pergunte antes).
2. **O formulário da referência** (src/referencias/formulario.ts e a tela dele):
   - **o nome pelo qual a pessoa é conhecida**, em cada autor pessoa (`Pessoa.nomeConhecido`), discreto (aberto por um "+", por exemplo);
   - **a instituição em partes**: a jurisdição (`Instituicao.jurisdicao`) e a sigla (`Instituicao.sigla`); a dica da decisão 23 que o formulário mostrava sai;
   - **o nome curto da revista** (`Publicacao.tituloAbreviado`), no artigo;
   - **o repositório**, na tese (`Referencia.repositorio`);
   - **a lei publicada dentro de outra obra**: o Diário Oficial na `publicacao` (o título, a seção no subtítulo, a cidade, o volume como escrito, "ano 139", e o número) e as `paginas`;
   - **o formulário vai crescer na 5e e na 5f** (o tradutor e a obra original, o ISBN, o ISSN, o idioma, a coleção, o volume, o número de páginas, o resumo, a chave legível: ideias 29, 30 e 34): o jeito de abrir os campos raros por um "+" que a 5c-2 escolher deve servir também para eles.
3. **As Escolhas do autor e o Editor de modelo:**
   - as regras novas na tela: `citação, mesmo sobrenome e iniciais` e `citação, sigla da instituição` (D · Autores na chamada), `referências, jurisdição do órgão` (G · Autores e títulos) e `estilo, nome da revista` (G · Estilo das referências). Por dentro, elas já estão nas listas de src/telas/editor-de-modelo.ts; confira os rótulos (`rotuloDaRegra`, src/modelos/painel.ts) e a busca;
   - **as regras `referências, …` que só o estilo da ABNT do Apud tem** (o destaque do título, as palavras sem local e sem editora, o et al. da lista): com outro estilo, uma nota ("neste estilo não muda nada"), como a 4b-6b fez para o estilo importado;
   - **a ordem "pela data"**: o aviso quando alguma obra do mesmo autor e ano não tem o dia e o mês (aí o desempate continua pelo título);
   - **a sigla**: a escolha só muda algo quando alguma instituição tem sigla no cadastro; a tela pode dizer isso.
4. **A forma da própria lista** (pedido do uso): a fonte, o tamanho e o alinhamento da Lista de referências no painel e no Editor de modelo (`PROPRIEDADES_DO_PAINEL` do elemento `referencias`), com a lista e o "Personalizar…" da 4b-5 (`valoresComuns`, `ListaComPersonalizar`). O PDF já usa esses valores.
5. **Conferir o que a lista única já cobre na tela** (pontuação, caixa do sobrenome, rótulo da página, separadores e et al.): no ⚙ da citação, no painel e no Editor de modelo (D · Autores na chamada e D · Ano e página). Acrescente o que faltar, sem regra nova.
6. **Autores em maiúsculas na citação, como a ABNT pedia até 2022** (decisão 37, ideia 3 de `claude/v2-ideias-do-fastformat.md`; escolha do Francisco, 02/12/2026):
   - **a regra já existe:** `citação, autor na chamada` ("maiúsculas e minúsculas" ou "maiúsculas"), e o motor já a usa (`caixaAlta`, src/citacoes/motor.ts). Hoje só se troca no Editor de modelo (D · Autores na chamada);
   - **no modelo ABNT** (`modelos/abnt.txt`), a linha passa a ser **escolha**: "maiúsculas e minúsculas" (o padrão, NBR 10520:2023) ou "maiúsculas" (a forma até 2022). Confira a fonte na norma e escreva a nota da revisão (ABNT 23). **O valor não muda: o PDF de nenhum trabalho muda**, e o gabarito fica igual;
   - a regra ganha o texto de tela (`RegraDeCitacao.naTela`, src/modelos/citacoes.ts), com o nome e a explicação (por exemplo, "Sobrenome na citação: Silva ou SILVA, como a ABNT pedia até 2022"), e aparece nas **Escolhas do autor**;
   - confira o que "o modelo mudou" mostra num trabalho ABNT antigo com a revisão nova (uma regra que vira escolha, com o mesmo valor, não deveria perguntar nada) e o teste de paridade;
   - pergunte ao Francisco o texto da escolha antes de gravar.

**Meça antes e pergunte ao Francisco** (com a recomendação e as imagens):
- onde a linha da forma do autor entra na janelinha e na janela (e se a caixa "Autor no texto" vira parte dela);
- como os campos novos entram no formulário sem pesar (o que fica à vista e o que abre por um "+");
- o texto da escolha do item 6.

## Regras que valem
- Os 48 casos do gabarito ficam iguais; a 5c-2 não deve mudar o PDF. Se mudar, pare e explique.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-5-parte-2.md` ("Conferido (5c-1)"). Se /home/claude/medir não existir, refaça-os.
- Nenhuma regra nova (é tela). Se faltar uma, é do Opus. A linha do item 6 não é regra nova: é a situação de uma regra que já existe.
- O PR diz o que muda no que vai para o Word (decisão 33): provavelmente nada.
- **Toda espera nova usa um dos dois carregandos** (o grande, `Escrevendo`, ou o pequeno, `AbelhaDaEspera`, os dois com `useEspera`) e entra numa das duas listas do teste de esperas (`src/marca/abelha.test.ts`).
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console. O único aviso conhecido é "using deprecated parameters for the initialization function" (do motor Typst).
- Em toda decisão nova de UX/UI, lembre as referências do Francisco (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero; `claude/v2-ux-referencias.md`) e diga o que tomou de cada uma. Disposição, cor, tipografia, ícone, logo ou animação: explique e pergunte antes (na animação e no ícone, com GIFs).
- Ao Francisco, peça só o que não dá para testar daqui.
- Merge só depois do "sim" do Francisco, com os testes verdes.
- **No fim:**
  - acrescente a 5c-2 em `claude/estado-v2-etapa-5-parte-2.md`;
  - atualize o mapa das instruções, o item 10 do plano (a 5c feita) e as pendências;
  - marque a ideia 3 como feita em `claude/v2-ideias-do-fastformat.md`;
  - **escreva o prompt da 5d** (o item 11 da ordem: editar à mão citações e referências), com o que a 5c deixou **e as três ideias da decisão 37 que vão para a 5d** (detalhe em `claude/v2-ideias-do-fastformat.md`; uma parte por dentro no Opus, que muda o .apud):
    - **ideia 24:** a lista de referências por capítulo e a escolha de pôr na lista a obra não consultada do *apud* (pede a obra original cadastrada);
    - **ideia 31:** o texto livre antes e depois da citação ("cf.", "ver também", "e.g."), dois campos em cada obra da citação, escritos pelo motor do Apud e pelo processador;
    - **ideia 32:** as obras consultadas (lidas e não citadas): a marca "consultada" na obra e a regra do modelo "junto das referências | numa lista separada", com o título da lista separada.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. A ferramenta só deixa gravar um documento lido na conversa: leia com `project_read` antes. Se ela recusar dizendo que o texto não foi visto, repita a mesma chamada.

## Os nomes que a 5c-1 deixou
Estão em `claude/estado-v2-etapa-5-parte-2.md` ("Os nomes que a 5c-2 usa"). Os principais:
- `Citacao.autor` (`FormaDoAutorNoTexto`, `FORMAS_DO_AUTOR_NO_TEXTO`), `Pessoa.nomeConhecido`, `Instituicao.jurisdicao`, `Instituicao.sigla`, `Publicacao.tituloAbreviado`, `Referencia.repositorio` (src/documento/referencias.ts);
- `formaDaCitacao(c)` e `Motor.nomesNaNarrativa(referencia, forma?)` (src/citacoes/motor.ts); a prévia da citação (`PreviaDaCitacao`, `usePrevia`) já monta a forma que a citação guarda;
- `RegraDeCitacao.naTela` (src/modelos/citacoes.ts) e `escolhasDoAutor` na ordem da lista única (src/referencias/escolhas.ts);
- `USOS_DA_SIGLA` (src/citacoes/instituicao.ts).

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
  - **o Editor de modelo:** Painel › `get_by_text("Modelos", exact=True)` › o botão "Mais opções de APA" › o item "Editar o modelo". A Abertura do exemplo começa recolhida: clique em `.ab-recolhida` para abri-la;
  - o tema fica na chave `apud:tema` (`claro`, `escuro` ou `sistema`); os modelos da pessoa ficam na chave `apud:modelo:`;
  - depois de clicar num botão (o "Prévia", por exemplo), clique no editor (`.ProseMirror`) antes de digitar: a barra de espaço aperta o botão de novo;
  - um roteiro pronto da 5c-1 (abre um trabalho da versão 18, salva, abre "o modelo mudou" e as Escolhas do autor) ficou em /home/claude/medir/5c1/roteiro.py, fora do repositório (numa conversa nova, refaça).
- **Commits e PRs:**
  - as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão;
  - o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
