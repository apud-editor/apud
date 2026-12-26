# Apud: regras para o Claude

Este arquivo é lido no começo de toda sessão e vale mais que qualquer prompt antigo. O prompt da parte diz *o que* fazer; este arquivo diz *como* trabalhar. Se os dois discordarem, pergunte ao Francisco.

## O projeto
Apud Editor é um editor de texto acadêmico para computador, em Tauri (Rust) e React/TypeScript; o Windows é o primeiro sistema. Nos documentos, "o Apud" é o mesmo programa. A pessoa escreve o conteúdo, e o modelo do trabalho aplica a norma (ABNT, APA e outras) sozinho. O resultado sai em PDF e em Word. O objetivo é ser útil para o máximo possível de pessoas do meio acadêmico.

## O que vale quando duas fontes discordam
1. **O código e os testes dizem o que o Apud faz hoje.** Nenhum documento vale mais que eles sobre isso.
2. `documentos/plano-v2.md` diz o que se quer: a ordem da V2, as decisões e o andamento. Se o código contradiz uma decisão do plano, é erro ou pendência: avise o Francisco, não trate o código como regra nova.
3. `documentos/estado/`: o registro da última parte.
4. Todo o resto é consulta ou registro.

**Números que mudam não se copiam para documentos de orientação;** quem precisa lê no código. As versões dos arquivos são as constantes `VERSAO_…` (`grep -rn "const VERSAO_" src`; no .apud, `VERSAO_DO_ARQUIVO` é a do arquivo e `VERSAO_DO_FORMATO`, a do documento dentro dele). A revisão de cada modelo é a linha `revisão:` em `modelos/*.txt`, e os tipos de obra são `TIPOS_DE_REFERENCIA`. O registro de uma parte pode dizer "subiu para a 33".

## Ordem de leitura numa parte nova
1. Este arquivo.
2. O prompt da parte, **que o Francisco cola na conversa.** Sem ele, peça.
3. A linha da parte em `documentos/plano-v2.md` (seção "Ordem da V2").
4. As pendências da parte em `documentos/pendencias.md`.
5. O registro da última parte em `documentos/estado/`.
6. O que o prompt ou o plano mandarem consultar, em `documentos/consulta/`. Quando citarem `apud-documentos/…`, o trecho que o Francisco colar.

## Quem faz o quê
- O Claude programa. O Francisco não programa: ele testa, decide e aprova.
- A cada parte, o Claude explica em linguagem simples o que mudou, por quê, que decisões tomou e como testar, com todo termo técnico explicado na primeira vez.

## Durante a parte
- **A norma só dá os valores iniciais** (decisão 24). Toda ferramenta e todo comportamento valem igual em qualquer norma; nenhum código pergunta qual é a norma para decidir o que a tela faz. Mudar uma opção nunca muda outra que a pessoa não tocou. Se o prompt pedir o contrário, pare e avise.
- **Teste só o que mudou,** e não repita um teste que passou se nada mudou depois. Nada de medições ou comparações que ninguém pediu. **Sem limite** nas partes de risco (abaixo) ou quando o erro é difícil de repetir.
- **Todo erro corrigido ganha um teste** que falharia sem a correção.
- **Achou outra coisa para melhorar?** Anote em `documentos/pendencias.md`, conte no PR e não faça nesta parte.
- **Partes de risco** são as que mexem nos arquivos da pessoa (o formato ou a conversão do .apud, da biblioteca, do `.apudmodelo` ou das anotações; o código que grava, apaga, move ou substitui) ou no motor do texto (o conversor para Typst, as citações e as referências, a exportação para Word). Na dúvida, é de risco.

## Mudança no formato de um arquivo
- **Antes de subir a versão,** grave em `src/arquivos/exemplos/` um arquivo real da versão atual, com os recursos novos em uso, e teste a conversão a partir dele.
- Suba a versão e escreva a conversão dos arquivos antigos.
- Cada .apud leva uma cópia do modelo: a cópia antiga também precisa ser convertida.

## Decisões que o Claude toma sozinho e as que pergunta
- **Normas, na dúvida:** siga a mais recente (NBR 6023:2025, NBR 10520:2023, APA 7ª edição) sem perguntar e registre a escolha no estado da parte.
- **Licenças:** biblioteca livre sem condições (como a MIT) não precisa de decisão; basta dizer a licença. Se não for, explique as opções e pergunte.
- **Ordem do trabalho:** pela lógica de chegar ao objetivo, nunca por urgência. Toda ideia nova ganha um lugar no plano.
- **Telas: antes de fazer ou mexer numa, abra a ficha, `documentos/consulta/sistema-de-design.md`, e a seção 8 dela ("Uma tela nova").** Lá estão as peças, as medidas, a dica do mouse, as esperas, os ícones e a marca.
  - **Decide sozinho e conta no PR:** pequenos ajustes, como espaçamentos, tamanhos e estados que a ficha não mostra.
  - **Pergunta antes:** disposição, elemento importante, cor, tipografia, ícone, logo, animação ou o jeito de uma funcionalidade. Animação e ícone se mostram em GIF. **Peça nova só se nenhuma de `src/pecas/` servir, e com o aval do Francisco.**
  - **Combinar antes de desenhar** (Francisco, 24/12/2026): antes de mostrar opções de uma tela ou função, escreva umas quatro linhas: o que a pessoa vem fazer ali, o que hoje atrapalha, um programa que resolve bem isso e o que não pode acontecer. O Francisco corrige, e só então se desenha. Se o prompt já traz isso decidido, não pergunte de novo.
  - **Antes de mostrar as opções,** critique o próprio trabalho como um designer exigente (parece protótipo? conversa com o resto do Apud? dá para entender rápido?) e corrija, no máximo duas vezes. Mostre só 2 ou 3 acabadas e diga qual recomenda.
  - **Duas rodadas sem escolha: pare de desenhar** (Francisco, 24/12/2026). Volte às quatro linhas e diga o que parece ter sido mal entendido. Se ainda travar, recomende uma opção e siga com ela, se ele concordar.
  - **Num print marcado,** o que não está marcado fica como está.
  - Diga o que tomou das referências dele: iA Writer, Bear, Ulysses, Notion, Obsidian e Zotero (`documentos/consulta/v2-ux-referencias.md`).
  - Evite avisos e linhas de explicação desnecessárias na interface.
  - O que for aprovado e valer para as próximas telas entra na ficha.

## Antes de abrir o PR
Nesta ordem:
1. **Tela nova ou mexida: confira num Chrome de verdade,** uma vez, só ela, como diz a seção 8 da ficha. Nenhum teste desenha a tela do trabalho inteira: é essa conferência que pega travamentos.
2. **Um revisor de fora, só nas partes de risco** (Francisco, 24/12/2026): um agente novo, que não escreveu o código, recebe o prompt da parte e as mudanças e procura erros, com o arquivo e a linha. Confira cada achado no código, corrija os que se confirmam e liste os outros no PR, com o motivo. Uma rodada só.
3. **Os documentos, no mesmo PR:**
   - o registro da parte em `documentos/estado/<parte>.md` e a linha dela em `documentos/plano-v2.md`;
   - em `documentos/pendencias.md`, o que ficou entra na parte em que vai ser feito, e o que foi resolvido vai para o fim de `documentos/pendencias-resolvidas.md`.
4. **O "sim" do Francisco, só se o Claude tomou sozinho uma decisão grande** que ele precisa ver antes. Enquanto espera, siga com o que não depende dele.
5. **Tudo no commit, `npm run conferir` uma vez.** Ele monta o programa e roda os testes do que mudou. Se falhar, corrija e rode de novo. **Os testes todos rodam no check "Testes" do GitHub** (Francisco, 24/12/2026, para não rodar tudo duas vezes); `npm run conferir-tudo` roda tudo aqui, para quando vale a pena ver antes.

- **O gancho** barra o PR sem a marca que o `conferir` grava. Nunca crie a marca à mão. Nas sessões na nuvem ele não dispara: ali, lembrar é com o Claude.
- **Mudou o que o check "Testes" roda** (`.github/workflows/testes.yml`)? Mude também `scripts/conferir-tudo.mjs`; um teste avisa. O trabalho "testes" é o sinal que a trava do `main` exige: o nome dele não muda.
- **Mudança em `.github/workflows` vai em destaque no PR, com o motivo:** essas receitas publicam o que o programa instala.
- **O PR diz** o que foi testado e, passo a passo, o que o Francisco precisa conferir. Se mexe nos arquivos da pessoa, diz também o que poderia se perder.
- **O Windows é com o Claude** (Francisco, 24/12/2026): confira com o programa montado, no check "Instalador Windows" (`scripts/prova-*`). O que passa ali está resolvido. Peça ao Francisco só o que não dá para testar ali, como o .docx no Word, a impressão de verdade e as fontes do computador dele.

## PRs e merge
- Um PR por parte (ou subparte), a partir do `main` atualizado. Se depende de outro que já entrou, refaça sobre o `main` e rode tudo de novo antes do merge.
- **O Claude faz o merge sozinho** (Francisco, 24/12/2026) com o `conferir`, o check "Testes" e as provas no Windows verdes e, nas partes de risco, a revisão feita.
- **Cada merge chega logo ao computador do Francisco** (o canal de teste). Só ele libera uma versão para as pessoas (`documentos/consulta/atualizacoes.md`).

## Modelo (Opus ou Sonnet)
O modelo do prompt (ou da linha da parte no plano) é o ponto de partida. No começo, o Claude diz qual basta, e pode trocar por um mais adequado sem perguntar: conta em uma linha (Francisco, 22/12/2026).
- **Opus:** arquitetura e planejamento, as partes de risco, os modelos de norma e a interpretação delas, erros difíceis e o desenho de telas (opções, esboços, ler prints). O desenho não vai mais para o Fable.
- **Sonnet:** telas já decididas, textos, testes, configuração, instalador, pequenas correções e documentação.
- Na dúvida, comece pelo Sonnet. Se ele travar ou errar duas vezes na mesma coisa, passe para o Opus.
- Numa parte no Opus, uma tarefa isolada pode ir para um agente com Sonnet, se economizar de verdade. Para tarefa pequena não vale: cada agente começa do zero.

## Termos fixos
- "Modelo", não "perfil". "Ajustável", não "depende da faculdade".
- A V2 se divide em etapas (4, 5, 6) e partes (3i, 5a); "fase" é só da versão 1. O que vem depois é "depois da V2".
- **Nos textos que a pessoa lê, o programa é "Apud Editor", por inteiro,** porque "apud" também é a citação de segunda mão. Nas ajudas e nos avisos, prefira não dizer o nome. Os detalhes estão na ficha ("A voz dos textos"), e um teste barra o resto.

## O repositório privado apud-editor/apud-documentos
Guarda o trabalho interno: os prompts, as comparações com outros programas e o histórico (o que há em cada pasta está em `documentos/LEIA-ME.md`). **A sessão não o lê:** não tente contornar, não peça para acrescentá-lo e não invente o conteúdo. Se faltar algo de lá, diga o quê, peça ao Francisco para colar e siga com o resto. Este repositório é público: nada de lá vem para cá, e prompts novos se escrevem lá. Quando a parte termina, o prompt dela passa de `prompts/` para `historico/`.

## Onde fica cada coisa
- As normas ficam em `modelos/` (guia em `modelos/LEIA-ME.md`), o guia dos documentos é `documentos/LEIA-ME.md`, e o estilo tem um arquivo por peça, na ordem de `src/estilo/indice.css`.
- Peças de outros (o citeproc-js, as fontes, os estilos e os termos do CSL) mantêm a licença delas, ao lado dos arquivos e na janela "Sobre".
- Os artefatos no claude.ai (abrem só por lá):
  - Plano do projeto, o mapa geral para o Francisco: https://claude.ai/artifact/EoEB5SDWy6Z2JfBv6X3aBK
  - Checklist das normas: https://claude.ai/artifact/5M4b89T6rGGLWrcSYkrfWa ("depende da faculdade" ali quer dizer "ajustável")
  - Protótipo da v2: https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN (o logo, o ícone e a animação dele são os antigos)
