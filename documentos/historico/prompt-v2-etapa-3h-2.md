Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3h-2 da etapa 3: as telas da página**. Ela cobre a página de título da APA arrumável na tela, a linha do cabeçalho com o título curto, o bloco da ficha catalográfica com o botão para pôr a ficha da biblioteca, e os campos do título curto e da nota do autor. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa pode estar no Sonnet:** a 3h-2 é só tela. O arquivo (.apud versão 13), os modelos, o PDF e as contas já foram feitos na 3h-1, no Opus. Se aparecer algo que mexa no formato do .apud, no conversor, nos modelos ou numa conta de `src/conversor`, **pare e me avise** (aí é Opus). **Não comece a 3i** (citar mais leve) **nem as etapas 4, 5 e 6.** O **frente e verso ficou para depois** (decisão do Francisco, 29/11/2026): não entra.

## Onde estamos
- **3h-1 (PR #53, Opus).** **Confira no `main` se o #53 já teve merge.** Se não teve, a 3h-2 sai empilhada nele (ver a regra de PRs empilhados abaixo). Depois da 3h-1:
  - o .apud está na **versão 13**;
  - o gabarito do código Typst tem **21 casos**;
  - há **1171 testes**;
  - os modelos estão nas revisões Em branco 5, ABNT 14, APA 11 e exemplo 6.
  - A descrição do PR #53 tem tudo o que a 3h-1 fez.
- **Escolhas do Francisco para a 3h (29/11/2026):**
  - **Nota do autor:** quatro partes opcionais, cada uma em texto livre, sempre na ordem da APA (ORCID, mudança de vínculo, declarações, contato). O Apud põe o rótulo "Nota do autor" em negrito e centralizado, no Pé da página de título, e pula as partes vazias. Várias afiliações (com números sobrescritos) ficam para depois.
  - **Ficha catalográfica:**
    - uma página reservada, onde a pessoa pode pôr a ficha que a biblioteca manda (imagem ou PDF), no pé da página;
    - fica no **"+ Adicionar à abertura" da ABNT em todo tipo de trabalho**, com a dica **"costuma ser pedida em teses e dissertações"**, e não entra sozinha;
    - não é contada (ajustável).
  - **Título curto:** uma **linha fina "Cabeçalho: TÍTULO CURTO" no alto do bloco da página de título**, que se edita ali mesmo, e também em **Configurações › Dados**. Vazio: o Apud usa o título, se ele tiver até 50 letras e espaços; se for mais longo, aparece um aviso.
  - **A página de título tem "+ Logo"**, além de "+ Peça" e "+ Texto". Palavras do Francisco: "o layout é um guia e não um limitador".

## O que a 3h-1 deixou pronto (confirme lendo o código)
- **Modelo do documento (`src/documento/modelo.ts`):**
  - `DadosDoTrabalho.tituloCurto` e `DadosDoTrabalho.notaDoAutor` (`NotaDoAutor`: `orcid`, `vinculo`, `declaracoes`, `contato`; `PARTES_DA_NOTA_DO_AUTOR` dá a ordem);
  - o bloco `FichaCatalografica` (`{ tipo: "fichaCatalografica", imagem? }`, logo depois da folha de rosto em `ORDEM_DA_ABERTURA`);
  - `FOLHAS_EM_FAIXAS` com `paginaDeTitulo`, que guarda `faixas` como a capa;
  - as peças novas `afiliacao`, `dataDeEntrega` e `notaDoAutor` em `CAMPOS_DAS_PECAS`;
  - `"pdf"` em `FORMATOS_DE_IMAGEM`, **só para a ficha**: a figura não aceita PDF, porque o editor mostra a figura com `<img>`;
  - `imagensUsadas` conta a imagem da ficha.
- **Contas puras (`src/conversor/pecas.ts` e `src/conversor/abertura.ts`):**
  - `elementoDaPeca(p, folha)`: a página de título usa `abertura.paginaDeTitulo.pecas.*`, e não `abertura.pecas.*`;
  - `faixasDoModelo(modelo, folha, dados)`: a página de título precisa dos dados, porque o tipo do trabalho decide o modo estudante ou profissional;
  - `faixasDaFolha(modelo, folha, arrumadas, dados)`, `valorDaPeca(…, folha)` e `textoDaPeca(…, folha)`;
  - `linhasDoDado(campo, dados, modelo, folha)`: na página de título, os autores saem numa linha e o professor sem rótulo;
  - `camposDaFolha(folha)`: o "+ Peça" da capa continua com as dez peças de antes; a afiliação, a data de entrega e a nota do autor só aparecem na página de título;
  - `modoProfissional`, `afiliacaoDoTrabalho`, `tituloCurtoDoTrabalho` (devolve `{ texto, doTitulo, aviso? }`), `LIMITE_DO_TITULO_CURTO` (50) e `cabecalhoComTituloCurto`.
- **Árvore e painel:**
  - elementos novos `pagina.cabecalho` (título curto: não, só no modo profissional ou sempre; posição) e `abertura.fichaCatalografica` (existe, contada, posição na página, largura);
  - `abertura.paginaDeTitulo.pecas` e os filhos dela;
  - `abertura.pecas.notaDoAutor` (rótulo, destaque do rótulo);
  - `src/modelos/painel.ts` já tem as linhas de todos eles, e `src/modelos/excecoes.ts` aceita nas peças da página de título o mesmo "só esta" das peças da capa.
- **O que a 3h-1 deixou de propósito para a 3h-2:**
  - **`ehFolhaEmFaixas` em `src/telas/pecas.ts`** ainda deixa a página de título de fora (`ARRUMAVEIS_NA_TELA`). Ao ligá-la, passe a `folha` (e os `dados`, onde a função pede) em `src/telas/pecas.ts`, `src/telas/FolhaEmFaixas.tsx`, `src/telas/alvo-da-abertura.ts` e `faixasDaFolha` de `src/telas/abertura.ts`. Esta última ainda desenha a página de título numa faixa só, com o código antigo; tem que passar a usar `faixasDasPecas(modelo, "paginaDeTitulo", arrumadas, dados)`. Confira também `copiaDasFaixas`, `comFaixas` (compara com `faixasDoModelo`), `HistoricoDaArrumacao` e a logo compartilhada (`folhasComLogo`, `logoDoTrabalho`).
  - **O bloco da ficha** em `src/telas/AberturaEmBlocos.tsx` só mostra uma frase.
  - **`valorDaPeca` e `mudarPeca` de `src/telas/abertura.ts`:** a afiliação mostra "Curso, Instituição", e a nota do autor, as partes com " · ". As duas recusam a edição direta com uma mensagem. Na tela, a afiliação pode virar as duas linhas (curso e instituição, como hoje), e a nota do autor os quatro campos.
  - **`limparDados` (`src/telas/trabalho.ts`)** já guarda o título curto e a nota do autor (era um erro: apagava campos novos ao salvar).

## O que a 3h-2 entrega
1. **A página de título da APA arrumável na tela**, como a capa da 3c-2: alça ⋮⋮, ⚙ de cada peça ("Todos os iguais | Só esta", mover para a faixa, "Escrever diferente só aqui", apagar), "+ Peça" (com `camposDaFolha("paginaDeTitulo")`), "+ Texto", "+ Logo", "Voltar às peças do modelo" e Ctrl+Z da arrumação.
   - A nota do autor no Pé tem os quatro campos, com uma dica curta de cada (por exemplo, "ORCID de cada autor", "Mudança de vínculo desde a pesquisa", "Conflitos de interesse, financiamento e agradecimentos", "Com quem falar sobre o artigo, com o e-mail"), e mostra "não sai na versão sem identificação" quando for o caso.
   - Na versão sem identificação, a nota fica escondida, como o autor.
2. **A linha "Cabeçalho: TÍTULO CURTO"** no alto do bloco da página de título (fina, discreta), editável ali mesmo (`dados.tituloCurto`).
   - Aparece quando `cabecalhoComTituloCurto` diz que sai.
   - Vazio, mostra em cinza o título que vai ser usado ("do título"), ou o aviso de `tituloCurtoDoTrabalho`.
   - Também tem um contador (x/50).
   - Um ⚙ na linha abre o painel completo em **Página › Cabeçalho**. A pessoa pode pôr "não", com o aviso de fora da norma. **Os artigos APA antigos ganharam o cabeçalho na 3h-1**; é por aqui que se tira.
3. **O bloco da ficha catalográfica:**
   - "Pôr a ficha da biblioteca…" abre a janela de arquivo. Aceita as imagens da figura e **PDF**; só a ficha aceita PDF.
   - "Trocar a ficha…" e "Tirar a ficha";
   - miniatura da imagem, ou o nome do arquivo e um ícone, no PDF;
   - ⚙ com contada, posição na página e largura (as linhas já estão no painel).
   - **No PDF, leia o tamanho da primeira página** (o MediaBox, em pontos) e guarde em `largura` e `altura` da imagem. Assim, o conversor reconhece a ficha que já vem numa página A4 inteira (`ehPaginaInteira` em `typst.ts`, que olha a proporção). É lógica pura: teste com um PDF pequeno.
   - A dica **"costuma ser pedida em teses e dissertações"** entra na lista do "+ Adicionar à abertura".
4. **Configurações › Dados:** o campo **Título curto** (com o contador e o aviso) e os quatro campos da **Nota do autor**. Mostre os dois quando o modelo tem página de título (a APA). Se achar melhor sempre, decida e conte no PR.
5. **Painel e janelinhas:**
   - os blocos e peças novos abrem o painel completo com as linhas de `painel.ts` (`pagina.cabecalho`, `abertura.fichaCatalografica`, `abertura.paginaDeTitulo`, `abertura.paginaDeTitulo.pecas.*`);
   - o alvo do painel de uma peça da página de título usa `elementoDaPeca(peca, "paginaDeTitulo")` (`src/telas/alvo-da-abertura.ts`);
   - o selo e a lista "fora da norma" já leem a página de título (`src/modelos/fora-da-norma.ts` passa a folha).
6. **Lógica em funções puras**, testadas com `EditorState` do ProseMirror e com `renderToStaticMarkup`.

**Não muda:** o arquivo (versão 13), o conversor, os modelos e o gabarito (os 21 casos ficam iguais).

**Notado na 3h-1 (resolva se for simples):** em 1000 px, com a Prévia aberta, a coluna da Abertura fica estreita demais na página de título.

## Decisões já tomadas (não reabrir)
- **O editor não imita o PDF** (decisão 12): o cabeçalho e a ficha aparecem como estrutura (linha, bloco), não como página.
- Cores só por variáveis do tema (um teste confere); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`. A exceção é sutil na tela (bolinha âmbar).
- **Protótipo** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN): guia, não molde. Pequenos ajustes você decide e conta no PR. Mudança de disposição, de cor, de ícone ou do jeito de uma funcionalidade: pergunte antes. A linha do cabeçalho na página de título já foi aprovada.
- **Regra de PRs empilhados:** depois do merge (squash) do PR de baixo, refaça o commit do de cima em cima do `main` (`git rebase --onto origin/main <branch-antiga> <branch-nova>`), reconfira e só então faça o merge.

## Verificação antes do PR
- Rode `npm test`, `npx tsc`, `npm run conferir-modelos`, `npm run codigo` (21 iguais), `npm run prova`, `npm run artigos` e `npx vite build`.
- **Editor num Chrome de verdade:** `/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório. Rode `npx vite --port 5199`. Teste **nos dois temas** e em 1400 e 1000 px:
  - arrumar a página de título (mover entre faixas, "+ Texto", "+ Logo", "só esta", Ctrl+Z);
  - escrever o título curto na linha e nas Configurações;
  - preencher a nota do autor;
  - pôr e trocar a ficha (imagem e PDF);
  - gravar, reabrir e conferir na Prévia.
  - Na prévia do navegador, o trabalho fica no localStorage na chave `apud:previa:<arquivo>`, **dentro de um envelope** `{"conteudo": "<o texto do .apud>", "modificado": <número>}`. Ponha também `apud:tema`.
  - O trabalho do Painel abre clicando em `button.linha`.
  - O trabalho de teste (`npm run trabalho-de-teste`) já tem a ficha, o título curto e a nota do autor. Para ver o modo profissional, troque o tipo para artigo e a norma para APA.
- No PR, peça ao Francisco só o que depende do Windows (a janela de arquivo do Windows com uma ficha em PDF de verdade, por exemplo).

## Ao fim da 3h (depois do merge da 3h-2)
- Atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": a 3h, com a 3h-1 e a 3h-2; use a descrição do PR #53 para a 3h-1).
- Marque a 3h como feita em `claude/v2-decisoes.md`:
  - ordem de construção;
  - decisão 4 (.apud versão 13 desde a 3h-1, com `copiaDaVersao12`);
  - decisão 8 (página de título em faixas);
  - as escolhas do Francisco acima;
  - "Em aberto": o frente e verso para depois, as várias afiliações e os limites que sobrarem.
- Marque também em `claude/plano-v2-etapa-3.md`.
- **Escreva o prompt da 3i** em `claude/prompt-v2-etapa-3i.md` (citar mais leve, Sonnet; ver "Em aberto" em `claude/v2-decisoes.md`), para o Francisco abrir em outra conversa.

## Limites do ambiente que já conhecemos
- **GitHub:**
  - O `gh` GraphQL está bloqueado: use `gh api` REST.
    - Abrir PR: `gh api repos/apud-editor/apud/pulls -f title=… -f head=… -f base=main -F body=@arquivo --jq '.number, .html_url'`.
    - Merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`.
    - CI: `gh api repos/apud-editor/apud/commits/<branch>/check-runs`.
  - Abra o PR já pronto para revisão. Não dá para apagar branches remotas.
  - Faça o push com `git -c push.negotiate=true push`. Se ele for recusado com "not in this session's authorized repository set", adicione o repositório à sessão (com acesso de escrita) e tente de novo.
- **Ambiente:** sem internet livre, só os repositórios de pacotes e o GitHub. O clone é raso e precisa de `npm ci`. Sem jsdom: lógica em funções puras, tela com `renderToStaticMarkup` ou `EditorState`.
- **Documentos do projeto:** só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- **Commits e PRs:** as mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão. O corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
