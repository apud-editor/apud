Vamos continuar o **desenvolvimento da versão 2 do Apud**, agora pela **etapa 1: o mecanismo novo por dentro** (árvore de elementos, modelos, conversor e formato do arquivo). Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa deve estar no **Opus**: é arquitetura e código central. Se ela estiver no Sonnet, me avise para trocar. A etapa 0 (identidade visual, PRs #24, #25 e #26) já está concluída e com merge feito. **A etapa 2 (primeira fatia visível, os títulos) é outra conversa; não comece por ela.**

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-decisoes.md` (as 17 decisões e a ordem de construção; é a base desta etapa), `claude/estado-do-projeto.md` (o que a v1 já faz e como, com as decisões técnicas de cada parte), `claude/instrucoes-de-trabalho.md`, `claude/plano-fase-3.md` e, só para o contexto visual, `claude/v2-identidade-visual.md` e `claude/v2-prototipo-guia.md`. O protótipo aprovado (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) mostra o editor de modelo e a herança; é desenho de referência, nada dele vira código por cópia.
2. Clone `apud-editor/apud` com a ferramenta de repositório e leia o que vai tocar, **antes** de propor a divisão:
   - `perfis/abnt.txt` e `perfis/apa.txt` (as regras já conferidas contra as normas; os valores delas são o que o modelo novo herda) e `src/perfis` (leitura do perfil, `norma.ts`, ajustes por norma e escolhas do autor);
   - `src/conversor` (`typst.ts` e vizinhos), que hoje lê as regras de página das duas normas pelos nomes das regras e tem ramos para ABNT e APA;
   - `src/documento` (modelo do documento, versão do formato, ida e volta com o TipTap) e `src/arquivos` (`formato.ts`, leitura e gravação do `.apud`, versões 1 a 4) mais o módulo Rust de gravação segura em `src-tauri/arquivos`;
   - `src/citacoes` (motor, que lê regras do perfil) e `src/referencias`;
   - `scripts` (prova e artigos) e a pasta `perfis/prova` e `perfis/artigos` (os gabaritos).

## O que a etapa 1 entrega
**Critério de pronto: os dois artigos de teste (Psicologia Política em APA e UNIVALI em ABNT) e o documento de prova saem com o mesmo PDF e a mesma lista de referências da v1** (comparação com os gabaritos, com as opções novas dos títulos, ainda inexistentes, desligadas). O Apud passa a trabalhar com o mecanismo novo por dentro, e o que a pessoa vê e faz continua igual.

Em termos do que foi decidido (`v2-decisoes.md`, decisões 1, 3, 4, 10, 13, 15 e 16):
- **Árvore de elementos com herança:** cada elemento segue o de cima até ser mudado (Texto › Títulos › Nível 1…). O modelo guarda só as diferenças em relação ao de base. Cada elemento tem até três grupos de coisas: aparência, montagem (partes e ordem, quando há) e opções (comportamentos prontos). Definir o conjunto de elementos e o que cada um carrega, partindo do que a v1 já formata (parágrafo, títulos 1 a 5, listas, citação longa, figura, tabela, nota, legendas, fonte e nota da ilustração, quebra de página, lista de referências, capa, folha de rosto, página de título, resumos, dedicatória, epígrafe, agradecimentos, sumário, número de página).
- **Modelos Em branco, ABNT e APA** montados dos perfis atuais. **Em branco** é a raiz (Times 12, simples, à esquerda, sem recuo; títulos em negrito sem número; capa e resumos desligados); ABNT e APA são "Em branco + diferenças". As regras já conferidas contra as normas não podem ser perdidas nem reinterpretadas na conversão (as revisões dos perfis e os comentários de decisão contam como parte do que é herdado).
- **Conversor que lê a árvore**, sem ramos "se é ABNT, se é APA": o que muda entre as normas vem dos valores do modelo.
- **Formato novo do arquivo, que recomeça do zero** (decisão do Francisco: os arquivos da v1 eram só testes e **não precisam abrir na v2**). O `.apud` leva uma cópia do modelo do trabalho (decisão 4), versão do formato, e continua texto JSON legível, com as mesmas garantias de gravação segura (temporário e troca no fim, nunca por cima de outro arquivo, recusa de arquivo estragado ou de versão mais nova sem alterá-lo).
- **O resto do que funciona continua:** editor de blocos, cadastro de referências, DOI, janela do "@", motor de citações, prévia, fontes, instalador e a gravação em Rust. Os testes da v1 protegem a refatoração e só mudam onde a mudança é do próprio mecanismo (e então com explicação).
- **Citações e lista de referências:** o motor de citações e o CSL ficam como estão nesta etapa (decisão 7 e a etapa 5 cuidam de montá-las pelo próprio Apud). Só garantir que continuam lendo as regras que precisam, agora da árvore.

**Fica para depois, não faça agora:** qualquer tela nova (janelinha ⚙, quadro de valores, etiquetas, arrastar: etapa 2), numeração automática, maiúsculas e página nova automáticas dos títulos (etapa 2; aqui só reservar o lugar delas na árvore, desligadas), painel completo, galeria de modelos, salvar como modelo, aviso "o modelo mudou" (etapas 3 e 4), referências montadas pelo Apud (etapa 5), exportar em Word (etapa 6).

## Decisões já tomadas (não reabrir)
- O modelo do Apud é quem manda; o Typst é só o motor da prévia e do PDF. A pessoa nunca vê código, e todo código que o Apud escreve nasce de uma peça visível do modelo.
- Onde o texto e a norma divergem, vale a norma. Nenhuma norma fica fixa no código.
- Entrelinha como no Word (a linha simples mede 1,15 vez a fonte), sem hifenização, pontuação que não pendura na margem: continuam.
- Quebras de página, números de título e a lista de referências continuam manuais na v1; a v2 vai oferecê-las como opções do modelo (etapa 2), por isso o mecanismo precisa deixar o lugar pronto.
- Novo bloco ou marca entra primeiro no modelo do Apud (`src/documento`), com testes de ida e volta.

## Como quero que você trabalhe
**Antes de programar**, me apresente: (1) o desenho da árvore de elementos (quais elementos, o que cada um carrega, como funciona a herança e como "só este" vai caber depois); (2) como cada regra dos perfis atuais vai para o modelo novo, sem perda (uma tabela de correspondência, nem que seja resumida); (3) o formato novo do arquivo; (4) a divisão em partes, um PR cada, com o modelo de cada uma (Opus ou Sonnet). Se houver mais de um caminho razoável em arquitetura, me explique em duas ou três frases e me faça a pergunta em múltipla escolha, em linguagem simples. Depois de eu aprovar, comece pela primeira parte.

**Cada PR vem com:** o que mudou; por quê; as decisões tomadas; **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts); e **o que você já testou sozinha**. Como esta etapa quase não muda o que se vê, o teste principal é: abrir o app, escrever, citar, exportar o PDF e comparar com o que saía antes. Me peça só o que depender do Windows.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-perfis`, `npm run prova`, `npm run artigos` e `npx vite build`. O PDF de prova (ABNT e APA) e os dois artigos têm de ficar iguais ao gabarito. Confira também o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`. O `cargo test --manifest-path src-tauri/arquivos/Cargo.toml` roda localmente; o `cargo check` do Tauri não, o GitHub compila no Windows.

**Ao fim de cada parte:** atualize `claude/estado-do-projeto.md` (seção "Versão 2 › Etapa 1") e marque o que foi feito em `claude/v2-decisoes.md`. **Ao fim da etapa 1**, escreva o prompt da etapa 2 (Opus ou Sonnet, o que a divisão indicar) para eu abrir em outra conversa.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs. Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão.
- Não dá para apagar branches remotas.
- O ambiente não tem internet livre, só os repositórios de pacotes (crates.io inclusive) e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup`.
- Mensagens de commit terminam com a linha `Co-Authored-By` do modelo usado e o link da sessão, como nos PRs anteriores.
