Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3j-2, as telas da Abertura completa**. É a segunda metade da 3j. A 3j-1 (por dentro, no Opus) foi feita em 30/11/2026: PR #57, commit 8f09372.

**Comece por `claude/instrucoes-de-trabalho.md`**, que tem o mapa dos documentos e diz o que vale quando dois deles discordam. Siga o que ele pede:
- explique cada passo em linguagem simples, como para um leigo (o que mudou, por quê, que decisões foi preciso tomar, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus. **A 3j-2 é do Sonnet:** é só tela. O formato do .apud (versão 14), os modelos, o PDF e as contas já estão prontos. **Se aparecer algo que mexa no formato do .apud, no conversor, nos modelos ou numa conta de `src/conversor`, pare e me avise** (aí é Opus).

**Não comece as partes seguintes** (3k, 3l, 3m, 5a…). Um PR para a 3j-2, com o merge só depois do "sim" do Francisco e com os testes verdes.

## Onde estamos
- **Confira no `main`** que o PR #57 está lá (commit 8f09372).
- **Hoje:**
  - .apud na **versão 14**;
  - gabarito do código Typst com **27 casos**;
  - **1331 testes**;
  - modelos: Em branco revisão 6, ABNT 15, APA 12, exemplo 7.
- **Leia `claude/estado-v2-etapa-3-parte-5.md`:** o que a 3j-1 deixou pronto, com os nomes das funções. O corpo do PR #57 tem tudo.
- **Leia `claude/v2-modelos-configuraveis.md`:** o item 3 da ordem (a 3j) e as decisões 19 (o título repetido visível) e 32 (as referências de UX).
- **Leia `claude/v2-paridade-entre-as-normas.md`:** tudo entra pelo "+ Adicionar à abertura" em qualquer norma, com a nota discreta quando a norma não pede.
- **Leia `claude/v2-ux-referencias.md` e `claude/v2-prototipo-guia.md`**, e abra o protótipo (link nas instruções). O protótipo é um guia, não um molde. Em cada decisão de UX, diga o que tomou de cada referência (iA Writer, Bear, Ulysses, Notion, Obsidian, Zotero).
- **Escolhas do Francisco para a 3j (30/11/2026):**
  - a folha de aprovação **não entra sozinha**: só pelo "+ Adicionar", com a dica (já feita);
  - cada membro da banca tem **nome, titulação, instituição e uma função livre**;
  - a data e a banca se escrevem **em Configurações › Dados e na própria folha** (o mesmo dado);
  - o **orientador vem do campo Orientador**.

## O que a 3j-1 deixou pronto (confirme lendo o código)
- **Dados:**
  - `DadosDoTrabalho.dataDeAprovacao` (`Data`) e `DadosDoTrabalho.banca` (`MembroDaBanca[]`).
  - O membro com `orientador: true` **não tem `nome`**: o nome é o de `dados.orientador`. O arquivo recusa um orientador com nome.
  - `limparDados` (`src/telas/trabalho.ts`) já guarda os dois; um membro vazio sai, e o orientador fica.
- **Blocos:**
  - `errata` (`referencia`, `linhas` com `folha`, `linha`, `ondeSeLe`, `leiaSe`);
  - `folhaDeAprovacao` (em faixas, como a folha de rosto);
  - `listaDeSiglas` e `listaDeSimbolos` (`itens` com `termo` e `significado`);
  - `blocoVazioDaAbertura` dá o vazio de cada um.
- **Peças novas:** `dataDeAprovacao` e `banca`.
  - `membrosDaBanca(dados, modelo, folha)` dá o texto de cada membro, como sai no PDF.
  - `mudarPeca(…, "dataDeAprovacao", …)` já aceita a data do campo.
  - `mudarPeca(…, "banca", …)` recusa, com a mensagem: a banca tem um campo para cada membro.
- **Resumo:** `IDIOMA_OUTRO = "outro"`, com `rotulo` e `rotuloDasPalavrasChave`.
  - `adicionarAAbertura(abertura, "resumo", "outro", { rotulo, rotuloDasPalavrasChave })`.
  - `opcoesDeAdicionar` já traz de volta o resumo guardado em outro idioma, com `rotulos`. Mas ainda **lista um item por idioma**: é isso que a 3j-2 troca.
  - `nomeDoBlocoDaAbertura` mostra "Resumo (Резюме)".
- **Título repetido:** `tituloRepetido(modelo, doc)` (`src/conversor/abertura.ts`) devolve `{ texto, sai, motivo? }`, ou `null` quando não há linha.
  - O "só este" é `Documento.tituloRepetido = { excecoes: { "repetir no começo do texto": "não" } }`, com `ELEMENTO_DO_TITULO_REPETIDO` e `REPETIR_NO_COMECO`.
  - `TelaDoTrabalho` já guarda esse campo num ref (`tituloRepetido`) e o grava; **falta só quem o muda**.
  - O "fora da norma" já mostra "Título repetido no começo do texto" (`{ parte: "tituloRepetido", bloco: 0 }`).
- **Painel completo:** `src/modelos/painel.ts` já tem as linhas de `abertura.errata`, `abertura.folhaDeAprovacao`, `abertura.listas.siglas` e `.simbolos`, `…pecas.banca`, `…pecas.dataDeAprovacao` e `titulos.repetido`.
- **O que ficou de propósito para a 3j-2:**
  - **`FolhaComPecas`** e **`faixasDaFolha`** (`src/telas/abertura.ts`) ainda não incluem a folha de aprovação.
  - **`AberturaEmBlocos.tsx`** só desenha `FolhaEmFaixas` para capa, folha de rosto e página de título.
  - **`ehFolhaEmFaixas`** (`src/telas/pecas.ts`) já aceita a folha de aprovação, porque usa `FOLHAS_EM_FAIXAS`.
  - **`resumoDoBlocoNovo`** (`src/telas/abertura.ts`) é a frase provisória de cada bloco novo; ela sai quando o bloco ganhar a tela de verdade.

## O que a 3j-2 entrega (telas)
**1. Os blocos novos na Abertura**
- **Folha de aprovação:** arrumável como a folha de rosto (alça ⋮⋮, ⚙ de cada peça, "+ Peça", "+ Texto", "+ Logo", "Voltar às peças do modelo", Ctrl+Z).
  - **A peça Data de aprovação:** um campo de data.
  - **A peça Banca:** uma linha por membro, com nome, titulação, instituição e função, e "+ Membro".
  - **O membro orientador:** mostra o nome do campo Orientador (editar ali muda o Orientador) e não tem botão de apagar o nome.
  - Na versão sem identificação, a banca fica escondida, como o autor.
- **Errata:**
  - a referência do trabalho (um campo de texto com negrito e itálico);
  - uma tabela pequena com Folha, Linha, Onde se lê e Leia-se, com "+ Correção" e apagar linha;
  - Enter na última célula pode criar a próxima linha (decida e conte).
- **Listas de siglas e de símbolos:**
  - pares de termo e significado, como o glossário (veja como o glossário foi feito na 3g-2), com "+ Sigla" e "+ Símbolo";
  - na de siglas, uma dica de que o PDF ordena em ordem alfabética.
- **O ⚙ de cada bloco:** "Começar em página nova" nas duas listas e "Tirar da abertura" (o texto fica guardado). Use as linhas do painel que já existem.

**2. Um elemento "Resumo" só no "+ Adicionar à abertura"**
- Um item "Resumo" que abre a escolha do idioma: os seis de `IDIOMAS_DO_RESUMO` (os que já estão no trabalho aparecem marcados) e **"Outro idioma…"**.
- **"Outro idioma…"** pede o título do resumo e o rótulo das palavras-chave, os dois escritos pela pessoa.
- Os guardados continuam voltando com o texto.
- Ajuste o teste de `opcoesDeAdicionar` e a paridade, se mudar a forma da lista.
- No bloco de um resumo em outro idioma, os dois rótulos são editáveis.

**3. A linha fina do título repetido (decisão 19)**
- No alto do texto, quando `tituloRepetido` não for `null`: uma linha fina e discreta com o título, como a linha "Página nova".
- **Delete** grava o "só este: não repetir", e **Ctrl+Z** desfaz.
- Com o "só este" (`sai: false`, motivo "só este"), a linha fica apagada, com o jeito de voltar (por exemplo, "Repetir aqui").
- Com o motivo "o texto já começa pelo título", mostre isso em cinza.
- Pense em como isso convive com o editor (TipTap): a linha não é um bloco do texto.

**4. Os campos da banca e da data em Configurações › Dados**
- A data da aprovação, num campo de data como o da data de entrega.
- A banca, numa lista de membros (os mesmos campos da peça), com o orientador no topo, ligado ao campo Orientador.
- Uma dica curta: a data e as assinaturas vêm depois da aprovação; sem a data, sai o espaço para preencher à mão.

**5. A Abertura recolhida por padrão (decisão 32)**
- Uma linha só, "Abertura: capa, folha de rosto… · Editar", que abre ao clicar.
- Referências: Ulysses e Notion (revelação progressiva; claude/v2-ux-referencias.md).
- Decida e conte: se a escolha de aberta ou recolhida fica guardada por trabalho ou só na sessão, e o que acontece ao clicar num item da Estrutura ou num bloco "fora da norma" da Abertura (deve abrir sozinha).

## Regras que valem
- **Nenhum dado se perde:** teste salvar e reabrir com cada bloco novo, a banca e o título repetido.
- **Paridade:** tudo funciona em qualquer norma, com a nota discreta quando a norma não pede.
- **Gabarito do código:** os 27 casos ficam **iguais** (a 3j-2 não muda o PDF).
- **Visual:** pequenos ajustes, decida e conte; mudança de disposição, de elemento importante, de cor, tipografia ou do jeito de uma funcionalidade, **pergunte antes** (claude/v2-prototipo-guia.md).

## Perguntar antes ao Francisco
- Se a banca na peça da folha mostra os membros um abaixo do outro (como no PDF) ou de outro jeito.
- Qualquer mudança no jeito da Abertura recolhida além da linha da decisão 32.

## Ao fim da 3j-2
1. **PR** com a explicação em linguagem simples, o que o Claude já testou (npm test, tsc, conferir-modelos, codigo, prova, artigos, vite build, Chrome real nos dois temas) e o que só o Windows mostra.
2. **Merge** só depois do "sim" do Francisco, com os testes verdes.
3. **Grave o estado** em `claude/estado-v2-etapa-3-parte-5.md` (acrescente a 3j-2) e atualize o mapa em `claude/instrucoes-de-trabalho.md`.
4. **Escreva o prompt da 3k-1** (`claude/prompt-v2-etapa-3k.md`, Opus): página e numeração, item 4 da ordem de claude/v2-modelos-configuraveis.md, com o que a prova do Word pede guardar.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
  - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
  - Merge só depois do "sim".
  - Push com `git -c push.negotiate=true push`. Se for recusado com "not in this session's authorized repository set", adicione o repositório à sessão com acesso de escrita e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes (npm, pip, crates) e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom.
- **Chrome de verdade:** está em `/usr/bin/google-chrome` (Playwright em Python). A prévia roda com `npx vite --port 5173`.
  - Para abrir um `.apud`, ponha o arquivo no `localStorage` com a chave `apud:previa:<nome>.apud` e o valor `{ conteudo, modificado }`.
  - Com um trabalho só na lista, a linha mostra só o nome (sem o arquivo).
  - Um 404 no console ao abrir um trabalho **já existe no `main`** (claude/pendencias.md).
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
