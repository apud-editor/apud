Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **parte 3c-2 da etapa 3: as peças da capa e da folha de rosto na tela**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

**Esta conversa deve estar no Opus** (a parte mexe no editor da Abertura, no modelo do documento e na imagem da logo guardada no trabalho). Se estiver no Sonnet, me avise para trocar. **Não comece as partes seguintes** (3d motor do painel, 3e telas do painel, 3f tabelas, 3g partes do trabalho, 3h página, 3i citar mais leve) **nem a etapa 4** (salvar como modelo, galeria, aviso "o modelo mudou"), a etapa 5 (referências montadas pelo Apud) ou a etapa 6 (Word).

## Onde estamos
A 3a (Abertura em blocos, PR #39), a 3b (⚙ da citação longa, fonte e tamanho, PR #40) e a **3c-1 (capa e folha de rosto em faixas, por dentro, PR #41, merge feito em 28/11/2026)** estão prontas. A 3c-1 deixou pronto o que não aparece na tela; **esta parte, 3c-2, é a tela**.

**O que a 3c-1 já fez (confirme lendo o código, não confie só nesta lista):**
- Cada peça da capa e da folha de rosto é `dado` (liga a um dado do trabalho: instituição, curso, autores, título, subtítulo, natureza, orientador, disciplina, cidade, ano), `texto` (escrito só naquela folha) ou `logo` (imagem). Tipos em `src/documento/modelo.ts`: `PecaDaFolha`, `FaixasDaFolha = { topo, meio, pe }`, `FAIXAS`, `CAMPOS_DAS_PECAS`, `FOLHAS_EM_FAIXAS`; `FolhaMontada.faixas?` (só existe quando a pessoa arrumou; senão vale o padrão do modelo).
- O **modelo** dá as faixas padrão (propriedades "peças do topo / do meio / do pé" e "posição do meio" em Abertura › Capa e Folha de rosto; `faixasDaFolha()` em `src/modelos/elementos.ts`). Os elementos `abertura.pecas` e `abertura.pecas.*` (`PECAS_DA_FOLHA`, `ELEMENTOS_DAS_PECAS`) dão a **forma** de cada peça: posição (`POSICOES_DA_PECA`: à esquerda, centralizada, à direita, do meio para a direita), afastar, espaço antes, destaque, tamanho e, na logo, a largura. A exceção por peça já está em `PROPRIEDADES_COM_EXCECAO` (`abertura.pecas` e `abertura.pecas.logo`; `src/modelos/excecoes.ts`).
- O **.apud está na versão 9** (`VERSAO_DO_ARQUIVO = VERSAO_DO_FORMATO = 9`, em `src/arquivos/formato.ts`): a capa e a folha de rosto levam `faixas`, e `conferirFaixas` e `conferirConteudoDaPeca` já conferem. Arquivos das versões 5 a 8 abrem e são gravados na 9 na primeira mudança (`copiaDaVersao8` e `ajustesDaVersao8`, em `src/modelos/arquivo.ts`). **Se esta parte acrescentar algo novo ao arquivo, o formato sobe para a 10, abre a 9 e converte, e eu preciso saber antes.**
- **PDF:** a capa e a folha de rosto saem num `grid` de três faixas (`folhaEmFaixasParaTypst`, em `src/conversor/typst.ts`; lógica das peças em `src/conversor/pecas.ts`); a logo entra em `imagensUsadas(blocos, abertura)`. As peças `texto` e `logo` já saem no PDF se existirem no arquivo.
- **Na tela, só aparecem as peças `dado`.** `src/telas/AberturaEmBlocos.tsx` e `src/telas/abertura.ts` (faixas pela mesma conta do PDF; `FolhaNaTela` recebe `faixas`) desenham as faixas, mas **as peças `texto` e `logo` ainda não aparecem**, e **não há como mover, formatar, apagar nem criar peças pela tela**. A **página de título da APA** continua numa faixa só.

## O que a 3c-2 entrega (escolhas que eu já fiz em 28/11/2026, todas as recomendadas; não reabrir)
- **Mover peças:** arrastar pela alça ⋮⋮ para outra faixa (Topo, Meio, Pé) ou outra posição dentro da faixa, com a mesma ideia do arrastar do texto (src/editor/arrastar.ts e mover.ts: linha cobalto onde vai cair, Esc cancela, setas ↑ ↓ com a alça em foco). No ⚙ da peça: **"Mover para o Topo / Meio / Pé"** e **"para cima / para baixo"** (a saída sem mouse).
- **⚙ de cada peça:** posição (esquerda, centro, direita, do meio para a direita), afastar, destaque (negrito, itálico, sublinhado, maiúsculas), tamanho, espaço antes e alinhamento, em **"Todos os iguais"** (vai para o modelo do trabalho, pelo caminho das escolhas do trabalho, com aviso se a norma fixa) ou **"Só este"** (exceção da peça), mais **"escrever diferente só aqui"** (para uma peça `dado`: o texto só naquela folha, sem mudar o dado do trabalho), **"voltar ao do modelo"** e **apagar a peça** (da faixa; o dado do trabalho continua nas Configurações).
- **"+ Peça"** em cada faixa (lista das peças `dado` que faltam) e **"+ Texto"** em cada faixa (texto a mais só naquela folha, móvel, formatável e apagável).
- **Logo:** **"+ Logo"** (na capa e na folha de rosto): escolher uma imagem do computador, **guardada no trabalho** (em `Documento.imagens`, como as figuras; ver como a figura é guardada e conferida), com **tamanho** e **posição (esquerda, centro, direita)** no ⚙ da logo. Uma imagem só por trabalho, usada nas duas folhas.
- Arrumar as peças **grava `faixas` no bloco** (versão 9). Voltar ao padrão do modelo ("Voltar ao do modelo" na folha) tira o campo `faixas`.
- A tela mostra as peças `texto` e `logo` (hoje só mostra as `dado`).
- **Página de título da APA:** decida comigo se entra nas faixas agora ou fica para a 3h (APA profissional). Pergunte.

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (decisões 3, 5, 8, 12, 16 e 20, a ordem de construção e **toda a seção "Em aberto"**), `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3": o que a 3a, a 3b e a **3c-1** entregaram, inclusive o "Erro achado pelo Francisco depois do primeiro teste": trabalhos antigos que não abriam), `claude/plano-v2-etapa-3.md`, `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. O protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) mostra a capa em faixas de peças no Editor de modelo; é desenho de referência, nada dele vira código por cópia.
2. Clone `apud-editor/apud` (a `main` já tem o PR #41) e leia o que vai tocar, **antes** de propor a divisão: `src/telas/AberturaEmBlocos.tsx` e `abertura.ts`; `src/editor/Ajustes.tsx` e `janelinha.ts` (o ⚙, a janelinha "todos / só este", o aviso de norma), `arrastar.ts`, `mover.ts` e `destaque.ts`; `src/documento/modelo.ts` (peças, faixas, imagens); `src/modelos` (elementos, excecoes, ajustes); `src/arquivos/formato.ts`; `src/conversor/pecas.ts` e `typst.ts`; e como a **figura** guarda e confere a imagem (`Documento.imagens`, tamanho máximo, tipos aceitos), porque a logo vai pelo mesmo caminho.
3. O trabalho de teste (`npm run trabalho-de-teste`), o gabarito do código (`testes/prova/codigo`) e o roteiro dos PRs #40 e #41.

## Perguntas que talvez você precise me fazer (em múltipla escolha, em linguagem simples)
- A página de título da APA entra nas faixas agora, ou na 3h?
- A logo: que formatos de imagem aceitar (PNG, JPG, SVG?) e tamanho máximo; o que acontece se a pessoa trocar a imagem (a anterior some do trabalho?).
- Se for preciso subir o .apud para a versão 10 (por exemplo, para guardar a logo de um jeito novo), explique o que acontece com um trabalho da versão 9 e confirme comigo antes.

Só pergunte o que não estiver nesta lista de decisões. Para o resto, escolha a opção recomendada e me diga qual foi.

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código.
- Onde se corrige é no meio do texto (decisão 2); exceção só num elemento inteiro (decisão 5). **O editor não imita o PDF** (decisão 12).
- **Blocos (decisão 16):** limpo por padrão; etiqueta, contorno, alça ⋮⋮ e ⚙ só ao passar o mouse ou selecionar; "Ver elementos" mostra só as etiquetas; cada bloco anda sozinho.
- "Todos" num valor fixo pela norma vale, com aviso, só neste trabalho (até a etapa 4). O "só este" é uma exceção (`excecoes`).
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código. Todo valor tem origem e situação.
- Cores só por variáveis do tema (um teste barra cor solta no CSS); ícones novos no estilo Tabler, traço 1,75, em `src/editor/icones.tsx`.
- Peças `dado` mostram os dados do trabalho (um dado só): mudar o autor na capa muda na folha de rosto e nas Configurações › Dados (decisão 20).

**Antes de programar**, me apresente: (1) como as peças `texto` e `logo` aparecem e se editam na tela; (2) como o arrastar e o ⚙ da peça se encaixam no que já existe (alça, janelinha, Ctrl+Z); (3) o que muda no .apud, no conversor e no gabarito do código (se o gabarito mudar, com a explicação de cada mudança); (4) a divisão em partes, se fizer sentido mais de um PR, com o modelo de cada uma (Opus ou Sonnet). Depois de eu aprovar, comece.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Me peça só o que depender do Windows.

## Verificação antes de cada PR
- `npm test` (inclui `tsc -p tsconfig.node.json`), `npx tsc`, `npm run conferir-modelos`, `npm run codigo`, `npm run prova`, `npm run artigos` e `npx vite build`. O código Typst do gabarito só pode mudar onde a mudança for de propósito, explicada no PR (regrave com `npm run codigo -- --gravar`).
- Rode `npm run trabalho-de-teste`, confira que o trabalho de teste abre (um teste avisa se o formato mudou) e **mande o arquivo novo para mim**.
- **Abra .apud antigos de verdade** (não só arquivos recém-gerados) sempre que as chaves do modelo ou o formato mudarem: na 3c-1, os trabalhos antigos deixaram de abrir porque cada .apud leva uma cópia do modelo com as chaves velhas. Há um arquivo real da versão 8 em `src/arquivos/exemplos/trabalho-de-teste-versao-8.apud`; crie também um da versão 9 gravado por esta main antes de mudar o formato, para o teste de abrir não depender de arquivo gerado depois.
- Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`, **nos dois temas**. Se o PDF da capa ou da folha de rosto mudar, compare pixel por pixel com a `main` (git worktree) nos trabalhos antigos.
- O `cargo test` roda só dentro de `src-tauri/arquivos`; o GitHub compila o Tauri no Windows.

**Ao fim da parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 3") e marque o que foi feito em `claude/v2-decisoes.md` (e o plano, se precisar). **Ao terminar a 3c-2, escreva o prompt da 3d** para eu abrir em outra conversa (ou me diga se a 3d e a 3e podem ir juntas). **Ao fim da etapa 3**, escreva o prompt da etapa 4.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs (merge: `gh api -X PUT repos/apud-editor/apud/pulls/N/merge -f merge_method=squash`). Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão. Não dá para apagar branches remotas. Faça o push com `git -c push.negotiate=true push`.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup` ou com `EditorState` do ProseMirror.
- Os documentos do projeto só se escrevem com a ferramenta do projeto, depois de ler o documento inteiro.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores; o corpo do PR termina com "🤖 Generated with [Claude Code](https://claude.com/claude-code)" e o link da sessão.
