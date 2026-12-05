Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5c, as palavras e as opções dos módulos D (citações) e G (referências)** (o item 10 da ordem de `claude/v2-modelos-configuraveis.md`). **A 4b inteira (as telas dos modelos) está no `main` desde 01/12/2026**, em 8 PRs:
- 4b-1: PR #82 (a galeria, "Salvar como modelo" e o seletor de modelo);
- 4b-2: PR #83 (as pastas para os trabalhos);
- 4b-3: PR #84 (mandar e importar o `.apudmodelo` e "o modelo mudou");
- 4b-4: PR #85 (o estilo de uma revista no "Novo modelo…", com o catálogo do Zotero);
- 4b-5: PR #88 ("Personalizar…" nas medidas e nos espaços);
- 4b-6a: PR #89 (o Editor de modelo: índice, busca, exemplo, salvar);
- 4b-6b: PR #90 (citações e referências no Editor de modelo, o estilo da revista);
- 4b-6c: PR #91 (a instituição, a logo e a capa do modelo).

No meio, entraram dois ajustes da marca (0d-5, PR #86, e 0d-6, PR #87: as duas esperas, a grande e a pequena). Este prompt foi escrito no fim da 4b-6c.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início de cada parte qual modelo basta.

**A 5c é do Opus e do Sonnet.** Por dentro (o formato do .apud, o motor de citações, os estilos CSL, a leitura da norma) é do Opus; as telas que só ligam o que ficou pronto podem ser do Sonnet. **Há interpretação de norma** (a NBR 10520:2023 e a 6023:2025, a APA 7): isso é do Opus, sempre com a fonte.

**Depois leia, nesta ordem:**
1. o item 10 da ordem e as decisões 10, 11, 13, 17 e 23 de `claude/v2-modelos-configuraveis.md`;
2. `claude/estado-v2-etapa-5-parte-1.md`: a 5a (o citeproc-js, o CSL-JSON e a lista única de regras de citação, `src/modelos/citacoes.ts`), com as marcas que ela deixou para a 5c;
3. `claude/estado-v2-etapa-4-parte-1.md` (a 4a-3: o estilo importado e as mudanças por cima `estilo, …`) e `claude/estado-v2-etapa-4-parte-2.md` (a 4b, em especial a 4b-6b: como as regras de citação aparecem no Editor de modelo);
4. `claude/prova-v2-motor-referencias.md`: o que a prova já mediu (as opções por cima de um estilo importado, o que falta testar);
5. `claude/pendencias.md`: todo item "Para a 5c" (em "Deixado pelas provas", "pela 5a-1 e pela 5a-2", "pela 5a-3", "pela 4a-3" e "pela 4b", item 10).

## Onde estamos (confira no `main`)
- .apud na **versão 24**; `.apudmodelo` na **versão 3**.
- Gabarito do código com **47 casos**, todos iguais (`npm run codigo`).
- **1976 testes** (125 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 16.
- Modelos: Em branco revisão 12, ABNT 21, APA 18, exemplo 13, ABNT com citações da APA 2.

## O que a 5c entrega (o item 10 da ordem e as pendências)
**Nas citações do texto (módulo D):**
1. **As "Escolhas do autor" viram parte das regras** (decisão 11; hoje em `src/referencias/escolhas.ts`). A tela segue a ordem das regras (hoje a seção começa pelas expressões só por causa da ordem no Em branco).
2. **Pontuação, caixa do sobrenome, rótulo da página, separadores e et al.**: conferir o que a lista única já cobre e o que falta na tela (no ⚙ da citação, no painel e no Editor de modelo, D · Autores na chamada e D · Ano e página).
3. **"Sempre com a inicial do prenome"** para autores com o mesmo sobrenome (pedido do uso). Hoje a ABNT só acrescenta a inicial quando o sobrenome e o ano são iguais, e a APA sempre que há dois autores diferentes com o mesmo sobrenome. Fica junto do item 4, porque os dois mexem em `nomesDaChamada` (src/citacoes/motor.ts).
4. **Citar o nome inteiro do autor** (pedido do uso, 30/11):
   - **"nome completo"**: o Apud escreve o nome do cadastro por extenso ("Leonel Pavan (2025)"), e acompanha o cadastro;
   - **"só o ano"**: a pessoa escreve o nome no texto, e a citação põe só "(2025)", como o "Suprimir autor" do Zotero. Num estilo importado, vira o `suppress-author` (a 4a-3b já usa na narrativa);
   - **o nome pelo qual o autor é conhecido**, no cadastro ("Francisco Castro" para "Francisco Diniz Só de Castro"); o "nome completo" usa essa forma quando existe, e a lista de referências continua com o nome inteiro;
   - **o motor já monta** (`FormaDoAutor`, `motor.montar(c, forma)`); falta guardar a forma na citação e o campo novo no cadastro: **o .apud sobe para a versão 25** (Opus), com um trabalho antigo abrindo igual;
   - as telas: a janelinha da citação, a janela de citar, um jeito pelo "@" e o campo no formulário da referência. O CSL-JSON não tem o campo do nome conhecido: a 5f decide como ele vai e volta do Zotero.
5. **As iniciais antes do sobrenome na narrativa** ("L. Pavan (2025)"): as regras já existem por dentro (`citação, lugar das iniciais` e `citação narrativa, lugar das iniciais`; a ABNT está "depois do sobrenome" nos dois). **Conferir antes na NBR 10520:2023, com a fonte**, se a ABNT pode ter "J. Pavan (2025)" na narrativa; depois, decidir com o Francisco o valor da ABNT.
6. **O aviso "obra sem data"** diz "A ABNT não aceita obra sem data" escrito no código (`avisosDaObra`, src/citacoes/motor.ts): deve dizer o nome do modelo (como `quemPede`).

**Nas referências (módulo G):**
7. **As mudanças da decisão 10:**
   - **testar as maiúsculas nos títulos** por cima de um estilo importado (a única opção que a prova não testou); o caminho seguro é a decisão 13 (o "sentence case" corrigido uma vez, no formulário, que é da 5e);
   - **ligar o nome curto da revista**: o estilo passa a pedir a forma curta, e o dado vem do campo da referência (decisão 30);
   - **as palavras por cima** trocam o termo do idioma: quando o estilo escreve a palavra direto, a troca não pega inteira (a UFRGS escreve "Acesso em" com o termo "acesso" e a palavra "em"). Medir nos estilos de testes/estilos e decidir se vale uma troca a mais;
   - **decidir se as regras `referências, …` (as marcas do abnt.csl) e as `estilo, …` viram uma só na tela.** Hoje elas aparecem em G · Autores e títulos na lista e G · Estilo das referências, e, com o apa.csl, várias `referências, …` têm valor e não mudam nada (só o abnt.csl tem as marcas). Para valerem em qualquer estilo (paridade), ou o apa.csl ganha as marcas, ou a tela junta as duas, ou avisa.
8. **A forma da própria lista** (pedido do uso): fonte, tamanho, espaçamento entre linhas e alinhamento, além do recuo, do espaço entre as referências e da página nova, que já existem. Muda o que vai para o PDF e para o Word: diga no PR (decisão 33).
9. **O mesmo autor e o mesmo ano em ordem cronológica** (pedido do uso): a regra já é um valor e decide as letras (2020a, 2020b) por dentro desde a 5a-3, mas a ordem da lista vem do abnt.csl, que ordena pelo título. Com "pela data" num modelo da ABNT, as letras e a lista não batem: falta uma marca no `<sort>` do abnt.csl (ou outro caminho) para a regra decidir as duas juntas. Só sai cronológica quando o cadastro tem o dia e o mês; sem eles, o desempate continua pelo título, e a tela pode avisar.
10. **As formas da ABNT** ("*In*", "[*s. n.*]", "[*S. l.*]") ficam nos nossos estilos (o locale pt-BR traz "em", "s.e." e "s.l."): conferir que continuam certas depois do que mudar.

**Também:**
11. **O autor instituição em partes** (decisão 23): jurisdição (Brasil), órgão (Ministério da Saúde), subordinação e sigla (IBGE). O modelo decide o que sai e onde (a ABNT põe a jurisdição antes do órgão; a APA não põe; a sigla pode ir na chamada). Muda o formato do .apud (Opus). O CSL-JSON não tem campo para as partes: ao exportar, vão como um nome só.
12. **Os casos em aberto da fase 2:** a lei publicada dentro de outra obra; na APA, o repositório da tese, o órgão da nota técnica e a sigla apresentada na primeira citação. Junto: **a lei sem editora nem cidade vai para o estilo como "bill"**; ver se a lei deve ir sempre como "legislation" (a APA escreve os dois de jeitos diferentes).

**Meça antes e pergunte ao Francisco** (com a recomendação):
- como dividir a 5c em partes (uma sugestão: 5c-1 por dentro no Opus, com o .apud na versão 25 e a leitura da norma; 5c-2 as citações na tela; 5c-3 as referências na tela), cada uma com um PR;
- o valor da ABNT para as iniciais na narrativa, depois de ler a NBR 10520:2023;
- se as regras `referências, …` e `estilo, …` viram uma só na tela, e como;
- o jeito de escolher "nome completo" e "só o ano" no "@" e na janelinha (mostre o que vem do protótipo e das referências: o Zotero tem o "Suprimir autor" na janela de citar).

## Regras que valem
- Os 47 casos do gabarito ficam iguais. Casos novos podem entrar, gravados com o motivo. Uma mudança de valor num modelo do Apud que mude o PDF é combinada com o Francisco antes, e o caso é gravado de novo com o motivo.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-4-parte-1.md` ("Conferido (4a-1)"). Se /home/claude/medir não existir, refaça-os. Com o .apud na versão 25, um trabalho antigo abre igual, e um Apud antigo recusa o novo com o aviso "feito numa versão mais nova".
- **Toda regra nova entra primeiro como valor neutro no Em branco** (decisão 8; nas regras de citação, sem `desligada`), e cada modelo dá o seu valor. O teste de paridade continua passando, e a regra entra na lista de `src/telas/editor-de-modelo.ts` (o teste da 4b-6b garante que toda regra de citação com efeito está numa parte só do índice).
- O PR diz o que muda no que vai para o Word (decisão 33).
- **Toda espera nova usa um dos dois carregandos** (o grande, `Escrevendo`, ou o pequeno, `AbelhaDaEspera`, os dois com `useEspera`) e entra numa das duas listas do teste de esperas (`src/marca/abelha.test.ts`): a das grandes ou a das pequenas.
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console. O único aviso conhecido é "using deprecated parameters for the initialization function" (do motor Typst).
- Em toda decisão nova de UX/UI, lembre as referências do Francisco (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero; `claude/v2-ux-referencias.md`) e diga o que tomou de cada uma. Disposição, cor, tipografia, ícone, logo ou animação: explique e pergunte antes (na animação e no ícone, com GIFs).
- O Claude não decide sozinho licenças que não sejam livres.
- Ao Francisco, peça só o que não dá para testar daqui (o instalador, as janelas do Windows, arquivos de verdade).
- Merge só depois do "sim" do Francisco, com os testes verdes.
- **No fim de cada parte:**
  - grave o estado num documento novo, `claude/estado-v2-etapa-5-parte-2.md`;
  - atualize o mapa das instruções, o item 10 do plano e as pendências;
  - na última parte, escreva o prompt da 5d, o item 11 da ordem.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. A ferramenta só deixa gravar um documento lido na conversa: leia com `project_read` antes. Se ela recusar dizendo que o texto não foi visto, repita a mesma chamada (na segunda vez, funciona).

## Os nomes que a 4b deixou (para a 5c usar)
- **O Editor de modelo** (src/telas/EditorDeModelo.tsx e src/telas/editor-de-modelo.ts): o índice tem as partes de D (`d-autores`, `d-ano`, `d-expressoes`, `d-avisos`) e de G (`g-estilo`, `referencias`, `g-lista`), com as listas `REGRAS_DOS_AUTORES`, `REGRAS_DO_ANO_E_DA_PAGINA`, `REGRAS_DAS_EXPRESSOES`, `REGRAS_DOS_AVISOS`, `REGRAS_DA_LISTA` e `REGRAS_POR_CIMA_DO_ESTILO`. Num estilo importado, as partes que só o motor do Apud lê (`PARTES_SO_DO_MOTOR_DO_APUD`) mostram uma nota.
- **Mudar uma regra no modelo:** `mudarUmValor` e `mudarNoModelo` (src/modelos/editar.ts) aceitam as regras de citação (menos o `estilo csl`); `comEstiloImportado` e `comEstiloDeCima` trocam o estilo.
- **O painel:** `PROPRIEDADES_DO_PAINEL.citacoes` e `rotuloDaRegra` (src/modelos/painel.ts); o alvo do painel aceita `linhas` (só essas, na ordem) e `antes` (um bloco acima delas).
- **"Personalizar…"** (4b-5): `valoresComuns`, `ListaComPersonalizar` (src/editor/painel-controles.ts e PainelCompleto.tsx); use os mesmos controles nas medidas novas da forma da lista.
- **As esperas:** `Escrevendo` e `AbelhaDaEspera`, com `useEspera` (src/marca/espera.ts).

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
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`);
  - `npm run artigos` grava de novo os .apud dos dois artigos de teste: restaure-os antes de medir;
  - **nunca rode uma limpeza do git que apague trabalho** (`git checkout .`, `git reset --hard`, `git clean`) com mudanças não salvas: faça o commit antes.
- **Chrome de verdade:**
  - `/usr/bin/google-chrome`, com Playwright em Python e `args=["--no-sandbox"]`;
  - a prévia roda com `npx vite --port 5173`; depois, `pkill -f "vite --port 5173"`. Na primeira vez que a Prévia abre numa sessão, o Vite recarrega a página: rode o roteiro de novo;
  - para criar um trabalho: "Novo trabalho", preencha "Título do trabalho" e o campo "Nome completo", e passe os "Continuar" até o botão "Criar o trabalho";
  - para abrir um .apud: ponha o texto dele no `localStorage`, na chave `apud:previa:<nome>.apud`, como `{ conteudo, modificado }`, recarregue a página e dê dois cliques na linha do Painel;
  - **o Editor de modelo:** Painel › `get_by_text("Modelos", exact=True)` › o botão "Mais opções de APA" › o item "Editar o modelo". A Abertura do exemplo começa recolhida: clique em `.ab-recolhida` para abri-la;
  - o tema fica na chave `apud:tema` (`claro`, `escuro` ou `sistema`); os modelos da pessoa ficam na chave `apud:modelo:`;
  - depois de clicar num botão (o "Prévia", por exemplo), clique no editor (`.ProseMirror`) antes de digitar: a barra de espaço aperta o botão de novo;
  - para simular uma espera longa, atrase `Worker.prototype.postMessage` num `add_init_script`.
- **Commits e PRs:**
  - as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão;
  - o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
