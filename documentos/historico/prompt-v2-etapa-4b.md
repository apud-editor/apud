Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 4b, as telas dos modelos** (o item 9 da ordem de `claude/v2-modelos-configuraveis.md`). A 4a inteira (os modelos por dentro) está no `main` desde 01/12/2026, em 6 PRs:
- 4a-1: PR #70 (commit e80fb96);
- 4a-2: PR #71 (commit 0fa5d07);
- 4a-3a: PR #72 (commit aec00b2);
- 4a-3b: PR #73 (commit 112f6f2);
- 4a-4a: PR #74 (commit 037b313);
- 4a-4b: PR #75 (commit ff0a80c).

**A 0d, a marca nova (decisão 36), também está no `main`** (01/12/2026): a 0d-1 (PR #76, commit 5f9cae2), a 0d-2 (PR #77, commit ddf66d9) e os ajustes dela: a abelha acompanha a escrita (PR #78), o carregando só aparece se a espera demorar (PR #79), a Prévia não trava ao carregar (PR #80) e "a abelha monta a página e ela vira colmeia" (0d-4, PR #81, commit 9ec217d). Este prompt foi escrito no fim da 4a-4 e **atualizado no fim da 0d** (e de novo depois do PR #81): o que a 0d mudou no Painel, no cabeçalho e nos estados vazios está em "O que a 0d deixou nas telas", abaixo. Leia também o estado dela (`claude/estado-v2-etapa-0d.md`).

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta.

**A 4b é do Sonnet:** telas, textos da interface e ligações com o que a 4a deixou pronto. Se aparecer algo por dentro que mexa no formato do .apud ou do .apudmodelo, ou no código central (o conversor, os motores, a herança), pare e avise: essa parte é do Opus.

**Antes de qualquer tela:**
- abra o protótipo (o guia visual, link nas instruções) e `claude/v2-prototipo-guia.md`. **O logo, o ícone e as animações do protótipo são os antigos:** valem os da 0d (`claude/v2-identidade-visual.md`, decisões 3, 4, 5 e 5b);
- leia `claude/v2-ux-referencias.md`: em toda decisão nova de UX/UI, lembre as referências do Francisco (iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero) e diga, ao propor, o que tomou de cada uma;
- pequenos ajustes, o Claude decide e conta no PR. Disposição, elemento importante, cor, tipografia, ícone, logo ou animação, ou o jeito de uma funcionalidade: explique e pergunte antes. **Na animação e no ícone, o Francisco escolhe melhor vendo:** mostre GIFs das opções, como na 0d.

**Depois leia, nesta ordem:**
1. `claude/estado-v2-etapa-4-parte-1.md`: o que a 4a fez, os nomes novos (seção "Os nomes que as próximas partes usam"), as lições e os roteiros de medir;
2. `claude/estado-v2-etapa-0d.md`: a marca nova e os nomes dela (`Logo`, `Simbolo`, `Escrevendo`, `FavoApagado`, o ponto do Salvo);
3. o item 9 da ordem e as decisões 2, 4, 5, 6, 10 e 18 de `claude/v2-modelos-configuraveis.md`;
4. `claude/pendencias.md`: "Deixado pela 4a-1", "pela 4a-2", "pela 4a-3", "pela 4a-4" e "pela 0d" (o que é "Para a 4b").

## Onde estamos (confira no `main`)
- .apud na **versão 24**; `.apudmodelo` na **versão 3**.
- Gabarito do código com **47 casos**, todos iguais.
- **1841 testes**; `cargo test` de src-tauri/arquivos com 9.
- Modelos: Em branco revisão 12, ABNT 21, APA 18, exemplo 13, ABNT com citações da APA 2.

## O que a 0d deixou nas telas (a 4b nasce em cima disso)
- **A marca:** `Logo` (o favo + "apud") e `Simbolo` (o favo), em src/marca/Marca.tsx, desenhados de src/marca/desenho.ts. O Painel e o assistente usam o `Logo` (32 px); o cabeçalho do editor, o `Simbolo` (34 px); "Sobre o Apud", o `Logo` (34 px). **Telas novas usam esses componentes** (nunca texto no lugar do logotipo, nunca imagem). O nome "apud" é desenho, sem ponto.
- **O gatilho da animação** "o favo vira página" é a classe `mk-gatilho` no elemento de fora (o `.topo-logo`, o botão do cabeçalho). Uma tela nova que ponha o logotipo ou o símbolo num botão ou atalho pode usar a mesma classe. **No Mac, essa animação ainda não anima** (o CSS `d` não anima no WebKit).
- **A abelha na interface (regras do kit):** é sempre o ponto, na cor de destaque, nunca em cor de aviso; nada pisca, treme ou gira; as linhas nunca mudam de altura; com "reduzir movimento", tudo parado e pronto. A logo e o símbolo não contam; no resto da tela, no máximo uma abelha em movimento por vez. O movimento fica em src/marca/abelha.css, dentro de `prefers-reduced-motion: no-preference`.
- **Peças prontas para a 4b usar:**
  - `Escrevendo` (`<Escrevendo altura={n} pronto={…} aoTerminar={…} />`): o carregando, para esperas de verdade (a importação de um estilo ou de um catálogo, abrir um arquivo grande). **Desde a 0d-4:** enquanto espera, a abelha escreve a página e fica no fim dela; quando `pronto` fica verdadeiro, a página vira colmeia e o desenho chama `aoTerminar`. **Use com `useEspera(ativa)`** (src/marca/espera.ts), que devolve `{ visivel, pronto, terminou }`: só aparece se a espera passar de 0,3 s e só some depois da colmeia. Mostre o resultado só depois do aviso, como a Prévia faz na primeira montagem (`entregue`) e o botão do PDF (fica "Montando o PDF…" até a colmeia). Dentro de um botão cheio, usa a cor do texto. Sempre ao lado de um texto que diz o que acontece (a peça é só enfeite);
  - `FavoApagado` (`<FavoApagado altura={n} />`): o estado vazio. **A galeria de modelos sem nenhum modelo da pessoa** e **a pasta sem trabalhos** seguem o desenho já usado em "Seus trabalhos" sem trabalhos (favo apagado e abelha parados, texto embaixo, centralizado: classes `.vazio-com-favo` e `.vazio`) e na gaveta de fontes sem fontes (`.vazio-da-gaveta`);
  - o ponto do "Salvo" (`Situacao`, em TelaDoTrabalho.tsx, exportada): se o seletor de modelo ou o aviso "o modelo mudou" mexerem no estado de salvamento, mantenha o ponto.
- **No cabeçalho:** o andar de cima tem o `Simbolo`, o título, o nome do modelo numa etiqueta, o "Salvo às HH:MM" (com o ponto ao lado) e o botão "Exportar PDF" (que vira "Montando o PDF…" com o carregando, e só volta depois da colmeia). O seletor "ABNT | APA" que vira seletor de modelo mora ali: cuide da largura (a 1000 px já é apertado).
- **No Painel:** a lista "Seus trabalhos" (Nome, Norma, Última edição) com o `Logo` no topo e o texto vazio com o favo apagado. A galeria dos modelos e as pastas entram aqui.
- **Não há tela de "Abrindo o trabalho":** abrir um .apud é imediato. Uma espera de verdade (um catálogo grande, por exemplo) usa o `Escrevendo` com `useEspera` e um texto.
- **A Prévia (PR #80):** o SVG chega sem o `<style>` do Typst (`tirarEstilos`, motor.ts; as regras ficaram no App.css em `.previa-paginas`) e cada página só ganha o conteúdo quando chega perto de ser vista (src/telas/paginas-do-svg.ts). Uma tela nova que mostre páginas do Typst (o documento de exemplo do Editor de modelo, por exemplo) deve fazer igual, senão a janela trava num trabalho grande. A janela da Prévia agora é uma coluna flexível (`.previa`), com o carregando no meio dela.

## O que a 4b entrega (o item 9 da ordem e o que a 4a deixou)
Por dentro, quase tudo está pronto. Os nomes estão em `claude/estado-v2-etapa-4-parte-1.md`.

1. **"Salvar como modelo"**:
   - `modeloDoTrabalho`, com os dados da instituição do trabalho (`dadosDaInstituicaoDoTrabalho` e `comDadosDaInstituicao`);
   - grava na pasta com `pastaDeModelos().criar`.
2. **A galeria dos modelos:** duplicar, renomear, mandar (exportar), importar e apagar.
   - **Mandar:** `arquivoParaMandar(modelo, daPessoa)` dá o texto. Falta o jeito de gravar fora da pasta: veja como o "Exportar PDF" faz (`armazenamento.exportarPdf`).
   - **Importar:**
     - `planejarImportacao(texto, doApud, pasta, { atualizar })` confere e devolve o plano, com os avisos;
     - quando `plano.atualiza` for verdadeiro, a tela pergunta se atualiza o modelo da pessoa ou guarda como cópia (`atualizar: false`);
     - `importarModelo(plano, pasta)` grava.
   - **Apagar:** ainda não há comando para apagar um `.apudmodelo` (src-tauri/arquivos, `Pasta`). É uma peça pequena no Rust, com a confirmação na tela.
   - **Renomear:** `renomearModelo` e `pasta.renomear`.
   - **Sem nenhum modelo da pessoa:** o estado vazio da galeria segue o da 0d (favo apagado, texto embaixo; ver acima).
3. **O seletor de modelo:** o "ABNT | APA" do cabeçalho vira um seletor de modelo. A criação do trabalho também passa a aceitar um modelo da pessoa:
   - o modelo pronto vem de `conferirModelosDaPessoa(textosDosModelos(), arquivos)`;
   - os arquivos vêm de `lerPastaDeModelos(pastaDeModelos)`;
   - o assistente mostra o nome da instituição, o curso e a cidade do modelo já preenchidos (`comDadosDoModelo`).
4. **O aviso "o modelo mudou"** (decisão 4). Ao abrir um trabalho:
   - `modeloAtualDaCopia(copia, embutido, daPessoa)` acha o modelo de agora, e `oQueMudouNoTrabalho(trabalho, atual)` diz o que mudou;
   - com `perguntar` vazio, aplica-se sozinho, sem perguntar: `trabalhoComModeloNovo(trabalho, atual, [])`;
   - com mudanças, a tela mostra uma linha por mudança, com o antes e o depois, quem mudou e a nota da revisão (`cadeia[].nota`), e a pessoa aceita ou recusa cada uma. Detalhes de cada linha:
     - junte as linhas do mesmo `atalho`;
     - mostre a escolha do trabalho (`escolhaDoTrabalho`);
     - o estilo (`MudancaNoEstilo`) e a logo (`MudancaNaLogo`) têm linhas próprias.
   - Depois, `trabalhoComModeloNovo(trabalho, atual, aceitas)` aplica só o que ela aceitou, e o trabalho é salvo. Conte à pessoa as `escolhasQueSairam`.
5. **Importar o estilo de uma revista (.csl):**
   - `importarEstilo` e `comEstiloImportado`, com o aviso curto ("este estilo vem da revista; confira o resultado");
   - **o catálogo de estilos do Zotero dentro do Apud** (6,7 MB compactados), para procurar a revista pelo nome, com o pai de cada dependente;
   - medir antes e perguntar ao Francisco como o catálogo entra no programa.
6. **O Editor de modelo** (decisão 2): o documento de exemplo clicável, a busca de regra, "só o que mudou" e os selos de "Alterado". Ele traz:
   - as mudanças por cima do estilo (`estilo, …`) e o "como no estilo" do recuo da lista;
   - **os dados da instituição:** a logo (escolher a imagem), o nome, o curso, a cidade e a peça "logo" nas faixas da capa (`PECA_DA_LOGO`);
   - num estilo importado, as regras da chamada do motor do Apud que não mexem ficam escondidas, ou a tela diz isso.
7. **Toda opção com lista e "Personalizar…"** (decisão 18), no ⚙, no painel e no Editor de modelo, começando pelos seis campos que o Francisco citou:
   - nos espaços, com a meia linha e os pontos da 4a-1;
   - no Espaço entre blocos, um jeito de escolher meia linha e pontos;
   - a janelinha do bloco e o ⚙ das peças acendem também esses tamanhos.
8. **Pastas para os trabalhos** (Decisão 14 de claude/v2-decisoes.md).

**Meça antes e pergunte ao Francisco** (com a recomendação):
- como dividir a 4b em partes (4b-1, 4b-2…), cada uma com um PR (a lista é grande);
- a disposição da galeria, do aviso "o modelo mudou" e do Editor de modelo, mostrando o que vem do protótipo e das referências;
- o catálogo de estilos (o tamanho no instalador, a busca);
- o que fazer quando a pessoa "arruma" uma capa que usa a logo do modelo. Hoje, a peça arrumada guarda o código da imagem do modelo. Se o modelo trocar a logo depois, a peça aponta para a imagem antiga, e o PDF mostra "Logo não encontrada". Uma saída é a imagem entrar no trabalho ao arrumar a folha.

## Regras que valem
- Os 47 casos do gabarito ficam iguais. Casos novos podem entrar, gravados com o motivo.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-4-parte-1.md` ("Conferido (4a-1)"). Se /home/claude/medir não existir, refaça-os.
- Paridade: o teste continua passando, e um modelo novo entra nele sozinho.
- O PR diz o que muda no que vai para o Word (decisão 33).
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, **com "reduzir movimento" ligado e desligado**, sem erros no console. As lições da prévia do navegador estão no estado da 4a. O único aviso conhecido no console é "using deprecated parameters for the initialization function" (do motor Typst).
- Ao Francisco, peça só o que não dá para testar daqui (o instalador, a janela "Salvar como", arquivos de verdade no Windows).
- Merge só depois do "sim" do Francisco, com os testes verdes.
- **No fim de cada parte:**
  - grave o estado num documento novo, `claude/estado-v2-etapa-4-parte-2.md`;
  - atualize o mapa das instruções, o item 9 do plano e as pendências;
  - na última parte, escreva o prompt da 5c, o item 10 da ordem.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. **A ferramenta só deixa gravar um documento que você leu na conversa**: leia com `project_read` antes (documentos muito grandes, como o plano, voltam inteiros no resultado: copie o texto para o arquivo local, mude só o que precisa e grave).

## Limites do ambiente que já conhecemos
- **GitHub:**
  - o `gh` GraphQL está bloqueado: use `gh api` REST;
  - antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). Clone raso: `git clone --depth 1 https://github.com/apud-editor/apud`;
  - **abrir PR:** `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`;
  - **merge**, só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`. Se a chamada for interrompida, confira antes de repetir: `gh api repos/apud-editor/apud/pulls/<n> --jq '.state, .merged'`;
  - **push:** `git -c push.negotiate=true push -u origin <ramo>`;
  - **esperar os testes:** um laço `until … do sleep 15; done` nos check-runs do commit, com `timeout` de até 560000 ms, até haver 3 completos.
- **Ambiente:**
  - sem internet livre;
  - o clone precisa de `npm ci`;
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`;
  - **o projeto não usa prettier: não rode;**
  - um script que importe src/modelos/embutidos.ts fora do Vite quebra (`import.meta.glob`);
  - `npm run artigos` grava de novo os .apud dos dois artigos de teste: restaure-os antes de medir.
- **Chrome de verdade:**
  - `/usr/bin/google-chrome`, com Playwright em Python e `args=["--no-sandbox"]`;
  - a prévia roda com `npx vite --port 5173`; depois, `pkill -f "vite --port 5173"`. Na primeira vez que a Prévia abre, o Vite pode recarregar a página (otimização de dependências): espere e tente de novo;
  - para criar um trabalho: "Novo trabalho", preencha "Título do trabalho" e o campo "Nome completo", e passe os "Continuar" até o botão "Criar o trabalho";
  - para abrir um .apud: ponha o texto dele no `localStorage`, na chave `apud:previa:<nome>.apud`, como `{ conteudo, modificado }`, recarregue a página e dê dois cliques na linha do Painel;
  - o tema fica na chave `apud:tema` (`claro`, `escuro` ou `sistema`); os modelos da pessoa ficam na chave `apud:modelo:`;
  - para ver uma animação quadro a quadro: pause `document.getAnimations()` e ande `currentTime`;
  - depois de clicar num botão (o "Prévia", por exemplo), clique no editor (`.ProseMirror`) antes de digitar: a barra de espaço aperta o botão de novo;
  - para simular uma espera longa (montagem, importação), atrase `Worker.prototype.postMessage` num `add_init_script`; o limitador de CPU não pega os workers;
  - para medir travadas: `PerformanceObserver` de `longtask` e as paradas entre quadros de `requestAnimationFrame` (roteiro na parte da Prévia de `claude/estado-v2-etapa-0d.md`).
- **Commits e PRs:**
  - as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão;
  - o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
