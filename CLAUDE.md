# Apud: regras para o Claude

Este arquivo é lido no começo de toda sessão. É a porta de entrada do trabalho no Apud e vale mais que qualquer prompt antigo. O prompt da parte diz *o que* fazer; este arquivo diz *como* trabalhar. Se os dois discordarem, pergunte ao Francisco.

## O projeto
Apud Editor é um editor de texto acadêmico (o programa se chamava só "Apud" até a R12a, 21/12/2026; aqui nos documentos, "o Apud" continua servindo). A pessoa escreve o conteúdo, e o modelo do trabalho aplica a norma (ABNT, APA e outras) sozinho. O resultado sai em PDF e em Word. É um programa de computador feito com Tauri (Rust) e React/TypeScript, e o Windows é o primeiro sistema. O objetivo é ser útil para o máximo possível de pessoas do meio acadêmico.

## O que vale quando duas fontes discordam
1. **O código e os testes dizem o que o Apud faz hoje.** Sobre isso, nenhum documento vale mais que o código.
2. `documentos/plano-v2.md` diz o que se quer: a ordem da V2, as decisões e o andamento. Se o código contradiz uma decisão do plano, é um erro ou uma pendência: avise o Francisco, não trate o código como regra nova.
3. `documentos/estado/`: o registro da última parte.
4. Qualquer outro documento (`documentos/consulta/`, o repositório privado apud-documentos, o Projeto do Claude): consulta ou registro.

**Números que mudam não se copiam para documentos de orientação.** Quem precisa deles lê no código:
- o arquivo .apud: `VERSAO_DO_ARQUIVO` em `src/arquivos/formato.ts`, e o documento dentro dele: `VERSAO_DO_FORMATO` em `src/documento/modelo.ts`;
- a biblioteca: `VERSAO_DA_BIBLIOTECA` em `src/biblioteca/arquivo.ts`;
- o `.apudmodelo`: `VERSAO_DO_ARQUIVO_DE_MODELO` em `src/modelos/arquivo-de-modelo.ts`;
- as anotações e as etiquetas: `VERSAO_DAS_ANOTACOES` e `VERSAO_DAS_ETIQUETAS` em `src/anotacoes/arquivo.ts`, e o arquivo de "Exportar tudo…" delas: `VERSAO_DO_ARQUIVO_DE_TUDO` em `src/anotacoes/arquivo-de-tudo.ts`;
- a revisão de cada modelo: a linha `revisão:` em `modelos/*.txt`;
- os tipos de obra: `TIPOS_DE_REFERENCIA` em `src/documento/referencias.ts`.

O registro da parte pode dizer "subiu para a 33", mas nenhum documento de orientação guarda o número atual.

## Ordem de leitura numa parte nova
1. Este arquivo.
2. O prompt da parte: **o que o Francisco cola na conversa.** O original fica guardado em `apud-documentos/prompts/` (o repositório privado; ver abaixo), que a sessão não lê. Se não houver prompt colado, não procure no repositório privado: peça o prompt ao Francisco.
3. A linha da parte em `documentos/plano-v2.md` (seção "Ordem da V2").
4. As pendências abertas da parte em `documentos/pendencias.md`.
5. O registro da última parte em `documentos/estado/`.
6. O que o prompt ou o plano mandarem consultar: os guias em `documentos/consulta/` ou, quando citarem `apud-documentos/…`, o trecho que o Francisco colar (o repositório privado não abre na sessão; ver abaixo).

## Quem faz o quê
- O Claude programa. O Francisco não programa: ele testa, decide e aprova.
- A cada parte, o Claude explica em linguagem simples o que mudou, por que mudou, que decisões tomou e como testar. Todo termo técnico vem explicado na primeira vez em que aparece.

## Antes de abrir o PR (obrigatório)
Faça o commit de tudo e rode `npm run conferir`. Ele monta o programa, confere os modelos e os tipos e roda os testes do que mudou; para no primeiro passo que falhar e, quando todos passam, grava a marca do commit testado (`.conferir-tudo-ok`, fora do git). **Os testes todos rodam no check "Testes" do GitHub,** e nada entra no `main` sem ele (decisão do Francisco, 24/12/2026, para não rodar tudo duas vezes). `npm run conferir-tudo` roda tudo aqui, para quando vale a pena ver antes. A lista dos passos dos dois mora em `scripts/conferir-tudo.mjs`, e só lá.
- **Quanto testar** (decisão do Francisco, 22/12/2026):
  - durante o trabalho, rode só os testes do que mudou;
  - no fim, com tudo pronto e no commit (os documentos também), rode o `conferir` uma vez. Se falhar, corrija e rode de novo;
  - não repita um teste que passou se nada mudou depois dele, e não faça medições ou comparações que ninguém pediu;
  - a conferência das telas no Chrome também é uma vez, no fim, e só nas telas novas ou mexidas;
  - **sem limite** quando a mudança pode perder ou estragar arquivos da pessoa (os casos em que o merge espera o "sim") ou quando o erro é difícil de repetir: confira o quanto for preciso.
- **Achou outra coisa para melhorar no caminho?** Anote em `documentos/pendencias.md`, conte no PR e não faça nesta parte.
- **O gancho:** o `.claude/settings.json` liga um gancho (`.claude/hooks/antes-do-pr.mjs`) que barra a abertura do PR (`gh pr create` ou `gh api repos/…/pulls`, o jeito das sessões na nuvem) se a marca não existir, se for de outro commit ou se houver mudanças sem commit. Ele não roda teste: só lê a marca. Nunca crie a marca à mão.
- Se mudar o que o check "Testes" roda (`.github/workflows/testes.yml`), ponha o mesmo passo no `scripts/conferir-tudo.mjs`: um teste avisa se faltar. O trabalho "testes" dessa receita é o sinal que a trava do `main` exige: o nome dele não muda.
- **Todo erro corrigido ganha um teste** que falharia sem a correção.
- Teste o que der daqui: testes automáticos, PDFs e o editor num Chrome de verdade. Peça ao Francisco só o que não dá para testar daqui: o instalador no Windows, as fontes do Windows, a janela "Salvar como", a impressão de verdade e o .docx no Word.
- **Toda tela nova ou mexida é conferida num Chrome de verdade:** nos dois temas, a 1400 e a 1000 px de largura, com e sem movimento reduzido, e sem erros no console. Nenhum teste automático desenha a tela do trabalho inteira, então é essa conferência que pega travamentos.
- O PR diz o que já foi testado e traz, passo a passo, o que o Francisco precisa conferir.

## Mudança no formato de um arquivo
Quando mudar o formato do .apud, da biblioteca ou do `.apudmodelo`:
- **antes de subir a versão,** gravar em `src/arquivos/exemplos/` um arquivo real da versão atual (com os recursos novos em uso) e testar a conversão a partir dele;
- subir a versão e escrever a conversão dos arquivos antigos;
- lembrar que cada .apud leva uma cópia do modelo: a cópia antiga também precisa ser convertida.

## Documentação no mesmo PR
Todo PR leva, junto com o código:
- o registro da parte em `documentos/estado/<parte>.md`;
- a linha da parte em `documentos/plano-v2.md`;
- as pendências em `documentos/pendencias.md`: o que foi resolvido sai de lá e vai para o fim de `documentos/pendencias-resolvidas.md`; o que ficou entra na parte em que vai ser feito.

## PRs e merge
- Um PR por parte (ou subparte), a partir do `main` atualizado.
- Se um PR depende de outro e o de baixo já entrou, refazer o de cima sobre o `main` e rodar tudo de novo antes do merge.
- **O Claude faz o merge sozinho** quando o `npm run conferir` passou e o check "Testes" do GitHub está verde (decisão do Francisco, 22/12/2026).
- **Espera o "sim" do Francisco** só quando a mudança pode perder ou estragar arquivos da pessoa:
  - muda o formato ou a conversão do .apud, da biblioteca ou do `.apudmodelo`;
  - muda o código que grava, apaga, move ou substitui arquivos da pessoa.

  Nesse caso, deixe o PR pronto e diga, em linguagem simples, o que poderia se perder, o que foi testado e o que falta conferir. Enquanto espera, siga com o que não depende dele. Na dúvida se a mudança entra aqui, ela entra.
- **Cada merge chega logo ao computador do Francisco** (o canal de teste), e só ele libera uma versão para as pessoas, pelo botão "Liberar versão" (`documentos/consulta/atualizacoes.md`).
- **Mudança em `.github/workflows` vai em destaque no PR, com o motivo:** essas receitas publicam o que o programa instala.

## Decisões que o Claude toma sozinho e as que pergunta
- **Normas, na dúvida:** seguir a mais recente (NBR 6023:2025, NBR 10520:2023, APA 7ª edição) sem perguntar e registrar a escolha no estado da parte.
- **Licenças:** uma biblioteca livre sem condições (como a MIT) não precisa de decisão; basta dizer a licença. Se não for, explicar as opções e perguntar.
- **Ordem do trabalho:** é decidida pela lógica de chegar ao objetivo, nunca por urgência. Toda ideia nova ganha um lugar no plano.
- **Visual (as telas da reforma estão refeitas desde a etapa 6):** o guia da estrutura são os quadros do Design e `documentos/consulta/reforma-decisoes-ux.md`; o guia do visual são `documentos/consulta/reforma-decisoes-visual.md` e a ficha `documentos/consulta/sistema-de-design.md` (os nomes das cores, a escala de letra, cantos, alturas de botão, espaços e sombras, o movimento e as regras das peças comuns). Os valores moram no `src/tema/tema.css`, e o teste `src/tema/sistema-de-design.test.ts` confere o tema contra as seções 2 e 3 da ficha. O protótipo antigo (`documentos/consulta/v2-prototipo-guia.md`) é só registro. **Antes de fazer ou mexer numa tela, abra a ficha, a seção 8 dela ("Uma tela nova") e a galeria do `npm run dev` (`/#/galeria-das-pecas`).**
  - **As peças:** tela nova ou mexida usa as peças de `src/pecas/` (botão, campo, escolha, interruptor, etiqueta, ícone, menu, janelinha, janela, aviso, dica, "?"…). **Peça nova só entra se o sistema de design não tiver uma que sirva, e com o aval do Francisco.**
  - **Só as variáveis do sistema de design** (cores, `--letra-*`, `--canto-*`, `--esp-*`, `--altura-*`, sombras, `--camada-*`): nenhuma cor nem medida solta.
  - **A dica do mouse é `data-dica="a frase"`, nunca `title`** (o `title` mostra a dica do Windows). Quem não é React (o que o editor põe no texto) leva o atributo no `renderHTML`; o ouvinte `DicasDoApp` mostra o cartão. Dica que só repete o texto da tela não entra. O teste `src/pecas/sem-dica-do-navegador.test.ts` barra o `title`.
  - **A área de clique de todo botão tem no mínimo 24 × 24 px (M-76),** mesmo que o desenho seja menor: o que falta vira uma área transparente em volta (`src/estilo/area-de-clique.css`). Para conferir, `node scripts/medir-areas-de-clique.mjs` (com o `npm run dev` ligado) mede tudo no Chrome.
  - O Claude decide sozinho e conta no PR: pequenos ajustes, como espaçamentos, tamanhos e estados que a ficha não mostra.
  - O Claude pergunta antes: disposição, elemento importante, cor, tipografia, ícone, logo, animação ou o jeito de uma funcionalidade. Para animação ou ícone, mostra GIFs das opções.
  - **Antes de mostrar opções de desenho,** o Claude critica o próprio trabalho como um designer exigente (parece protótipo? conversa com o resto do Apud? dá para entender rápido?) e corrige, no máximo duas vezes. Mostra só 2 ou 3 opções acabadas, e diz qual recomenda (decisão do Francisco, 22/12/2026).
  - **Quando o Francisco manda um print marcado,** o que não está marcado fica como está.
  - O que for aprovado e valer para as próximas telas entra na ficha do sistema de design e nos documentos.
  - A marca vale pelo kit v5, "a colmeia que pinga" no desenho do Francisco (a regra em `documentos/consulta/v2-marca-revisao.md`, seção "A regra da marca, kit v5"), não pelo protótipo. Os ícones do programa e do .apud saem dos roteiros `scripts/icone-do-programa.ts` e `scripts/icone-do-trabalho.ts`.
  - Em decisões de UX/UI, o Claude diz o que tomou das referências do Francisco: iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero (`documentos/consulta/v2-ux-referencias.md`).
  - **Medidas com nome (0e):** toda tela nova ou mexida usa as variáveis de medida do `src/tema/tema.css` (`--letra-*` para o tamanho da letra, `--canto-*` para os cantos e `--esp-*` para os espaços de 1 a 28 px). Se faltar uma medida, use a mais próxima ou crie uma variável nova no `tema.css` e diga no PR. Nenhum número solto de letra, canto ou espaço no CSS nem num `style={{…}}` (o teste de `src/tema/tema.test.ts` barra). Os valores acima de 28 px, as larguras e alturas de peças, as alturas de linha e os pesos continuam escritos onde estão.
  - Evitar avisos e linhas de explicação desnecessárias na interface.
  - A moldura nunca rola: só as áreas de conteúdo rolam, e só na vertical (R0a).
  - Toda espera nova usa um dos três carregandos (`Escrevendo` só onde se montam páginas; `MelPingando` nas outras com espaço; `AbelhaDaEspera` no resto) e entra numa das três listas do teste de esperas (`src/marca/abelha.test.ts`).

## Modelo (Opus ou Sonnet)
O Francisco escolhe o modelo; o Claude não troca sozinho. No início de cada parte, o Claude diz qual basta (a linha da parte no plano já indica). Se a conversa estiver no Opus e o Sonnet bastar, avisa para trocar.
- **Opus:** arquitetura e planejamento, o conversor para Typst, os motores de citação e de referências, os modelos de norma, o exportador para Word, a interpretação das normas, erros difíceis e tudo o que pode perder ou corromper arquivos (formato do .apud, conversão de arquivos antigos) e o desenho de telas (criar opções, esboços, ler prints e imagens).
- **Sonnet:** telas já decididas, textos da interface, testes, configuração, instalador, pequenas correções e documentação.
- **O desenho não vai mais para o Fable** (decisão do Francisco, 22/12/2026): vai para o Opus. As menções ao Fable no plano são de partes já feitas.
- Na dúvida, começar pelo Sonnet. Se ele travar ou errar duas vezes na mesma coisa, passar para o Opus.
- Tarefas isoladas e bem definidas, durante uma parte no Opus, podem ir para um agente com Sonnet, desde que isso economize de verdade. Para tarefas pequenas não vale, porque cada agente começa do zero.

## Termos fixos
- Diga "modelo", não "perfil".
- A V2 se divide em etapas (4, 5, 6) e partes (3i, 5a). "Fase" é só da versão 1.
- O que vem depois da V2 se chama "depois da V2".
- Diga "ajustável", não "depende da faculdade".
- **Nos textos que a pessoa lê, o programa é "Apud Editor", por inteiro** ("apud" também é a citação de segunda mão). Nas frases de ajuda e nos avisos, prefira não dizer o nome: tire o sujeito ou diga "o programa". "Apud Editor" só onde o nome importa (títulos, o "Sobre", a versão, o tipo do arquivo). Ficam "Do Apud" e "Modelos do Apud" (os modelos que vêm prontos), o nome das pastas e o apud da citação. O teste `src/nome-do-programa.test.ts` barra o resto.

## O repositório privado apud-editor/apud-documentos
Este repositório é público (código aberto). O que é só do trabalho interno fica num repositório **privado**, apud-editor/apud-documentos:
- `prompts/`: o prompt da parte em andamento e os das próximas. Os prompts novos são escritos aqui, nunca neste repositório público. **A sessão não lê esta pasta: o Francisco cola o prompt da parte na conversa no começo de toda parte;**
- `consulta/`: as comparações com outros programas (`v2-concorrentes.md` e os "-por-dentro"), as ideias da decisão 37 (`v2-ideias-do-fastformat.md`, `v2-fastformat-o-que-se-altera.md`) e as notas do Francisco no uso (`v2-notas-do-francisco-02-12.md`). **Só importa quando o prompt ou o plano citarem** (`apud-documentos/consulta/…`), por exemplo numa parte que recebe uma ideia da decisão 37; nesse caso o Francisco cola só o trecho necessário;
- `historico/`: os prompts e os registros das partes de antes da 5f, a porta de entrada antiga do Projeto e a lista de pendências como estava antes de 05/12/2026. **Só registro: não orienta o trabalho.** Serve só para entender por que algo foi feito de um jeito; se for preciso, o Francisco cola o trecho.

**A sessão não lê este repositório** (ele não está ligado à sessão, e uma tentativa de ler dá erro de acesso). Não tente contornar, não peça para acrescentá-lo e não invente o conteúdo: se faltar algo de lá, diga o que falta, peça ao Francisco para colar e siga com o resto. Nada de lá é copiado para este repositório. Quando a parte termina, o prompt dela passa de `prompts/` para `historico/`.

## Onde fica cada coisa
- O código: `src/` (interface), `src-tauri/` (programa) e `modelos/` (normas; guia em `modelos/LEIA-ME.md`). O estilo (CSS) fica em `src/estilo/`, um arquivo por peça, na ordem de `src/estilo/indice.css` (R5c).
- Os testes: `testes/` (o documento de prova, os artigos e os estilos do Zotero) e os `*.test.ts` ao lado do código. Os comandos de conferência ficam em `scripts/`, e o check do GitHub, em `.github/workflows/testes.yml`.
- Os documentos: `documentos/` (guia em `documentos/LEIA-ME.md`): o plano, as pendências abertas e as resolvidas, os registros (`estado/`) e os guias (`consulta/`).
- A licença do código: `LICENSE`. Peças de outros (o citeproc-js, as fontes, os estilos e os termos do CSL) mantêm a licença delas, ao lado dos arquivos e na janela "Sobre o Apud".
- Os artefatos no claude.ai (abrem só por lá):
  - Plano do projeto, o mapa geral para o Francisco: https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK
  - Checklist das normas: https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa ("depende da faculdade" ali quer dizer "ajustável")
  - Protótipo da v2: https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN (o logo, o ícone e a animação dele são os antigos)
