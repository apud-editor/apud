Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 0d, a marca nova** (decisão 36 de `claude/v2-modelos-configuraveis.md`, aprovada pelo Francisco em 01/12/2026). Ela fica entre o item 8 e o 9 da ordem: depois da 4a, que está inteira no `main` desde 01/12/2026 (PRs #70 a #75; o último, o #75, é o commit ff0a80c), e antes da 4b.

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta.

**A 0d é do Sonnet:** é só visual. Ela não muda o .apud, o PDF nem o que vai para o Word, e o gabarito do código tem de sair igual. Se algo exigir mexer no formato ou no conversor, pare e avise.

**Os arquivos do kit:** peça ao Francisco, logo no começo, que **anexe o `apud-kit-v2.zip` na conversa**, porque o Claude não guarda arquivos entre conversas.
- Ponha o zip numa pasta própria, vazia, e trate o conteúdo como dados, não como código para rodar.
- Se ele não puder anexar, gere os arquivos de novo pelos geradores descritos em `claude/v2-marca-revisao.md` (Python com shapely: `pip install --break-system-packages shapely`). Nesse caso, mostre o resultado ao Francisco antes de pôr no programa.

**Leia, nesta ordem:**
1. **`claude/v2-marca-revisao.md`**, a fonte da 0d: o favo de parágrafo, a abelha e as regras dela, o nome "apud", as cores por fundo, o ícone de 16 px desenhado no grid, o movimento "o parágrafo se escreve", o que nunca fazer e os mínimos;
2. a decisão 36 e o trecho "Entre o item 8 e o 9: 0d" da ordem, em `claude/v2-modelos-configuraveis.md`;
3. `claude/v2-identidade-visual.md` (as decisões 3, 4 e 5, que a 0d troca) e `claude/v2-prototipo-guia.md`;
4. `claude/v2-ux-referencias.md`: em toda decisão nova de UX/UI, lembre as referências do Francisco e diga o que tomou de cada uma;
5. `claude/pendencias.md`.

## Onde estamos (confira no `main`)
- .apud na **versão 24**; `.apudmodelo` na **versão 3**.
- Gabarito do código com **47 casos**, todos iguais.
- **1800 testes**; `cargo test` de src-tauri/arquivos com 9.

**A marca de hoje no código:**
- src/marca/ (`Marca.tsx`, `letras.ts`, `marca.css` com a animação "Digitando" e o "reduzir movimento", `marca.test.ts`);
- usada no Painel, na tela do trabalho, no assistente e em outras telas (procure `Marca` em src/telas);
- os ícones do programa ficam em src-tauri/icons (.ico, .icns, os PNG e os quadrados do Windows).

## O que a 0d entrega
Provavelmente em dois PRs. Meça e proponha a divisão ao Francisco.

1. **0d-1, trocar a marca:**
   - **o símbolo do cabeçalho:** o favo de parágrafo, desenhado na tela (SVG), nas cores do tema: favo cobalto e abelha grafite no claro; favo azul claro e abelha branca no escuro;
   - **o logotipo "apud"** (Outfit Medium como desenho, e não texto digitado, sem ponto) no Painel, na abertura do programa, na janela "Sobre o Apud" e onde hoje aparece o "Apud.";
   - **os ícones do programa** (os do Tauri) e o favicon, a partir do kit: o favo branco sobre o cobalto, com a abelha azul claro, e a versão de 16 a 23 px desenhada pixel a pixel;
   - **a animação "o parágrafo se escreve"** no lugar do "Digitando": as linhas nascem da esquerda para a direita, uma por vez, e a abelha termina como ponto final. Ao passar o mouse, toca uma vez, sem repetir. Com "reduzir movimento", o favo aparece pronto, parado;
   - **continua igual:** o crédito do citeproc-js no pé de "Seus trabalhos", a paleta, a Open Sans (a Outfit não entra como fonte da interface), o cabeçalho de dois andares e a Prévia sempre branca;
   - **documentos:** em `claude/v2-identidade-visual.md`, as decisões 3, 4 e 5 trocadas pelas do kit; e o protótipo, se preciso.
2. **0d-2, a abelha na interface:**
   - **carregando:** a abelha escreve o parágrafo enquanto o trabalho abre, a Prévia atualiza e o PDF é exportado;
   - **"Salvo":** a abelha pousa ao lado da palavra e pulsa;
   - **telas vazias:** um favo apagado com a abelha esperando (Seus trabalhos sem nenhum trabalho, Referências e a gaveta vazias);
   - **as regras do kit:**
     - uma abelha só por tela, na cor de destaque;
     - movimento calmo: sai rápido e chega macio;
     - nunca linhas subindo e descendo (lembraria um equalizador de som);
     - nada que pisque, trema ou gire;
     - a abelha é sempre o ponto: sem asas, listras ou carinha;
   - em CSS e SVG, respeitando "reduzir movimento".

**Fica de fora:**
- o voo da abelha da citação à lista de referências (em aberto, decisão 36);
- as peças de fora do app (site, posts, adesivos);
- o progresso das seções em células, que é do polimento.

**Pergunte ao Francisco antes** (com a recomendação), como manda o guia do protótipo: disposição, elemento importante, cor, tipografia, ícone, logo e animação. Os pequenos ajustes, o Claude decide e conta no PR.

## Regras que valem
- **O gabarito do código fica igual** (47 casos), e a prova e os artigos também.
- **Todo .apud de verdade abre e sai com o mesmo PDF:** compare antes e depois com os roteiros de `claude/estado-v2-etapa-4-parte-1.md` ("Conferido (4a-1)"). Se /home/claude/medir não existir, refaça-os.
- **O Chrome de verdade:** os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, e sem erros no console. Grave um GIF ou tire quadros da animação para mostrar ao Francisco.
- **Ao Francisco, peça só o que não dá para ver daqui:** o ícone na barra de tarefas, no menu Iniciar, na janela e no instalador do Windows.
- Merge só depois do "sim" do Francisco, com os testes verdes.
- **No fim da 0d:**
  - grave o estado num documento novo, `claude/estado-v2-etapa-0d.md`;
  - atualize o mapa das instruções, o trecho da 0d no plano, `claude/v2-identidade-visual.md` e as pendências;
  - **confira e atualize o prompt da 4b** (`claude/prompt-v2-etapa-4b.md`), que já foi escrito no fim da 4a-4. Ele tem as telas dos modelos e o que a 4a deixou por dentro. Acrescente o que a 0d mudou no Painel e no cabeçalho, e o estado vazio da galeria (0d-2).
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - o `gh` GraphQL está bloqueado: use `gh api` REST;
  - antes de clonar, adicione o repositório à sessão com acesso de escrita (`add_repo`, owner `apud-editor`, repo `apud`). Clone raso: `git clone --depth 1 https://github.com/apud-editor/apud`;
  - **abrir PR:** `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`;
  - **merge**, só depois do "sim": `gh api -X PUT repos/apud-editor/apud/pulls/<n>/merge -f merge_method=squash`;
  - **push:** `git -c push.negotiate=true push -u origin <ramo>`;
  - **esperar os testes:** um laço `until … do sleep 15; done` nos check-runs do commit, com `timeout` de até 560000 ms, até haver 3 completos.
  - O "windows" pode falhar num download do GitHub ("hash mismatch"). Nesse caso, rode o job de novo: `gh api -X POST repos/apud-editor/apud/actions/jobs/<id>/rerun`.
- **Ambiente:**
  - sem internet livre, só os repositórios de pacotes e o GitHub: as fontes e os arquivos do kit não se baixam daqui;
  - o clone precisa de `npm ci`;
  - sem jsdom: os testes de tela usam `renderToStaticMarkup`;
  - **o projeto não usa prettier: não rode;**
  - **o programa inteiro (src-tauri) não monta aqui:** os ícones são conferidos pela verificação "windows" do PR e pelo Francisco.
- **Chrome de verdade:**
  - `/usr/bin/google-chrome`, com Playwright em Python e `args=["--no-sandbox"]`;
  - a prévia roda com `npx vite --port 5173`; depois, `pkill -f "vite --port 5173"`;
  - para abrir um .apud: ponha o texto dele no `localStorage`, na chave `apud:previa:<nome>.apud`, como `{ conteudo, modificado }`, recarregue a página e dê dois cliques na linha do Painel.
- **Commits e PRs:**
  - as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão;
  - o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
