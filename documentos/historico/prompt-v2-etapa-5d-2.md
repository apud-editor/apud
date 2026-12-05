Vamos continuar o **desenvolvimento da V2 do Apud** com a **parte 5d-2: as telas de editar à mão citações e referências** (o item 11 da ordem de `claude/v2-modelos-configuraveis.md`). **A parte de dentro está feita:** a 5d-1a (as citações, PR #94) e a 5d-1b (a lista, PR #95). Este prompt foi escrito no fim da 5d-1b (02/12/2026).

**Comece por `claude/instrucoes-de-trabalho.md`** (o mapa dos documentos e o que vale quando dois discordam) e siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo;
- diga no início qual modelo basta. **A 5d-2 é de telas: basta o Sonnet.** Se aparecer algo por dentro que mexa no formato do .apud, no motor ou no conversor, pare e avise (é do Opus).

**Depois leia, nesta ordem:**
1. **`claude/estado-v2-etapa-5-parte-3.md`**: o registro da 5d até aqui. Leia principalmente:
   - as escolhas do Francisco;
   - o que a 5d-1a e a 5d-1b entregaram, com os nomes;
   - as duas seções **"Para a 5d-2"**: é a lista do que esta parte faz.
2. `claude/prompt-v2-etapa-5d.md`: o prompt da 5d inteira, com as regras que valem e os limites do ambiente. Onde ele for mais velho que o estado, vale o estado.
3. `claude/v2-ideias-do-fastformat.md`: as ideias 24, 31 e 32.
4. `claude/estado-v2-etapa-5-parte-2.md`: as telas da 5c-2 (a janelinha, a linha "Como entra no texto", o "+" do formulário), que a 5d-2 continua.
5. `claude/estado-v2-etapa-3-parte-4.md` (a 3i: a janelinha da citação, o "@" e o lugar reservado do "Escrever à mão").
6. `claude/pendencias.md` e `claude/v2-ux-referencias.md`, e o protótipo (o guia visual; o desenho está no artefato do tipo Design, `project/Main.dc.html`).

## Onde estamos (confira no `main`)
- .apud na **versão 27**; `.apudmodelo` na **versão 6**.
- Gabarito do código com **52 casos**, todos iguais (`npm run codigo`).
- **2054 testes** (132 arquivos); `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` com 16.
- Modelos: Em branco revisão 15, ABNT 25, APA 21, exemplo 17, ABNT com citações da APA 6.

## O que a 5d-2 entrega (as telas do que a 5d-1 fez por dentro)
1. **O texto livre antes e depois da citação** (ideia 31): duas caixas em cada obra na janelinha (`.jc-obra`, embaixo da linha da página; a linha "Como entra no texto" fica embaixo delas) e na janela de citar (na seção de cada obra). Os campos já vão e voltam: `ObraNoFormulario.antes/depois`.
2. **A obra original do apud cadastrada** (ideia 24): escolher a obra original na lista de obras, na janela de citar (o texto `original` fica preenchido com a chamada, para o caso de a obra ser apagada). A escolha "Obra original da citação de citação" já está nas Escolhas do autor.
3. **"Escrever à mão" a citação** (decisão 6):
   - em `SECOES` (src/citacoes/secoes.ts), depois de "Fala sem referência", e no ⋯ da janelinha (`descreverJanelinha`);
   - "voltar ao automático";
   - o aviso "a-mao-mudou" e o "Automático: …" (`CitacaoMontada.automatica`).
4. **A lista de referências como texto no editor** (pedido do uso):
   - o bloco da lista mostra as referências montadas, com as consultadas embaixo, pela mesma conta do PDF (`doProcessadorNoWorker` → `ListasProntas` → `comAsMudancas`);
   - com a lista por capítulo, cada bloco mostra a sua;
   - toda espera nova usa um dos dois carregandos.
5. **Escrever à mão uma referência e mover uma referência na lista** (decisões 6 e 15), no próprio bloco:
   - gravam `ListaDeReferencias.aMao` e `movidas`;
   - "voltar ao automático" e "voltar ao lugar do estilo";
   - o aviso "a-mao-mudou" da lista e a marca da movida.
6. **As marcas da obra** ("nas referências" e "consultada", `Documento.obrasSemCitacao`) na gaveta e no formulário:
   - com o botão **"adicionar nas referências"** (pedido do Francisco: a obra citada à mão ou dentro de uma imagem);
   - a gaveta conta a obra marcada.
7. **O painel da Lista de referências:**
   - as linhas `listas` (no fim do trabalho | ao fim de cada capítulo) e `título das obras consultadas` (src/modelos/painel.ts);
   - com a lista por capítulo, "Inserir as listas que faltam".
8. **Os avisos do texto no editor:** passar `{ porCapitulo, semCitacao }` a `avisosDoTexto` (src/editor/citacoes.ts). Hoje o editor diz "a lista aparece 2 vezes" mesmo no modo por capítulo.

**Meça antes e pergunte ao Francisco** (com a recomendação, as imagens e o que tomou de cada referência de UX):
- onde ficam as duas caixas do texto livre;
- como a lista aparece no editor, e como se escreve à mão e se move uma referência ali;
- onde ficam as marcas "nas referências" e "consultada" na gaveta;
- **no "@":** se há um jeito de escrever o texto livre (por exemplo, `@silva 15, cf.`) ou só pela janelinha.

## Regras que valem
- As mesmas do prompt da 5d (claude/prompt-v2-etapa-5d.md, "Regras que valem").
- **Todo .apud de verdade abre e sai com o mesmo PDF.** Os roteiros de medir ficaram em /home/claude/medir, fora do repositório; numa conversa nova, refaça-os (ver "Conferido" em claude/estado-v2-etapa-5-parte-3.md).
- **O Chrome de verdade** em cada tela nova: os dois temas, 1400 e 1000 px, com "reduzir movimento" ligado e desligado, sem erros no console. O único aviso conhecido é o do motor Typst.
- **Em toda decisão nova de UX/UI**, lembre as referências do Francisco: iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero.
- Merge só depois do "sim" do Francisco, com os testes verdes.

## No fim da 5d (esta parte fecha a 5d)
- **O registro:** acrescente a seção da 5d-2 em `claude/estado-v2-etapa-5-parte-3.md`.
- **O mapa das instruções** (`claude/instrucoes-de-trabalho.md`):
  - a 5d feita;
  - o estado novo da 5d;
  - os trechos velhos ("lista montada pela norma"; o `lista` do conversor, que virou `listas`);
  - o próximo passo: a 5e.
- **O item 11 do plano e as escolhas do Francisco da 5d**, em `claude/v2-modelos-configuraveis.md`.
- **As pendências:** um "Deixado pela 5d", com o que o Francisco confere no Windows da 5d-1a, da 5d-1b e da 5d-2.
- **As ideias 24, 31 e 32 marcadas como feitas**, com os PRs, em `claude/v2-ideias-do-fastformat.md`.
- **O prompt da 5e** (o item 12: cadastro e gaveta), com:
  - a biblioteca da pessoa por dentro, no começo (Opus);
  - as ideias 5, 6, 7, 27 e 33.
- **Documentos grandes do projeto:** guarde uma cópia local, edite-a e grave com `project_write` pelo `local_path`. A ferramenta só deixa gravar um documento lido na conversa: leia com `project_read` antes.

## Limites do ambiente
Os mesmos do prompt da 5d (claude/prompt-v2-etapa-5d.md, "Limites do ambiente que já conhecemos"):
- o GitHub pelo `gh api` REST, com o `add_repo` antes de clonar;
- `npm ci` no clone;
- os dois `tsc` antes do push;
- sem prettier;
- o Chrome com Playwright;
- as mensagens de commit e os corpos de PR com as linhas de sempre.
