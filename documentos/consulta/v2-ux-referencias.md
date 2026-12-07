# Apud v2: referências de UX/UI e onde cada ideia entrou no plano (Francisco, 30/11/2026)

Decisão 32 da V2 (ver claude/v2-modelos-configuraveis.md). **Guia para toda decisão nova de UX/UI**: antes de desenhar ou mexer numa tela, o Claude lembra destas referências e diz, ao propor, o que tomou de cada uma. Elas complementam o protótipo (claude/v2-prototipo-guia.md) e a identidade visual (claude/v2-identidade-visual.md); não os substituem. A regra de quem decide continua a de claude/instrucoes-de-trabalho.md: pequenos ajustes o Claude decide e conta no PR; mudança de disposição, cor, tipografia, ícone, animação ou do jeito de uma funcionalidade ele explica e pergunta antes.

## As referências e o que tomar de cada uma
| Referência | O que tomar | Adaptação ao Apud (realidade acadêmica) |
| --- | --- | --- |
| **iA Writer e Bear** | Tipografia editorial confortável para sessões longas; escala tipográfica clara; coluna de texto bem proporcionada (cerca de 62 a 68 caracteres por linha); paleta neutra e acolhedora; modo foco; acabamento refinado, sem ruído. | O texto é longo e tem citações, notas e títulos de cinco níveis: a hierarquia precisa ser legível sem enfeite. O editor não imita o PDF (identidade visual, decisão 7); a norma só aparece na Prévia. |
| **Ulysses** | Painéis recolhíveis e arquitetura limpa; separação entre escrever (rascunho e estrutura) e exportar (formato final); marcadores visuais discretos, que não poluem o texto. | Já é o desenho do Apud: Estrutura recolhível, Prévia à parte, selos discretos (bolinha da exceção, linha "Página nova"). Seguir assim: o que a norma faz sozinha não vira controle na frente do texto. |
| **Notion e Obsidian** | Revelação progressiva: menus e ações complexas só aparecem sob demanda; fluxos pelo teclado ("/" para blocos, "@" para citações, Ctrl+K para qualquer ação); tela limpa por padrão; cartão ao passar o mouse. | Já vale no "/" e no "@" (3i), nas seções fechadas da janela de citar e na janelinha sob a citação. A mudança do tipo do bloco no jeito do Notion está na 3m (decisão 25). |
| **Zotero** | Agilidade para buscar, organizar e ligar referências sem tirar o autor do raciocínio; colar um identificador (DOI, ISBN, endereço) e a obra aparece. | `@silva 15` insere a citação com a página sem parar de escrever (decisão 24); o cadastro pelo DOI já existe; ISBN e endereço entram na 5f. As referências vêm de estilos CSL do próprio Zotero (decisão 9). |

## Princípios que saem delas (para decidir uma tela)
1. **Tela limpa por padrão; o resto sob demanda** (seção fechada, janelinha, atalho, comando).
2. **Teclado primeiro, mouse também:** toda ação frequente tem caminho pelo teclado, com a tecla escrita ao lado.
3. **Nunca interromper a escrita:** a ação acontece onde o cursor está; confirmar é um Enter, e o Esc sai sem estragar nada.
4. **Marcador discreto:** o que o Apud sabe e a pessoa não precisa ler (norma, exceção, aviso) aparece como selo pequeno, não como bloco.
5. **Tipografia e espaço antes de enfeite:** hierarquia por tamanho, peso e espaço; cor só com função (acento, aviso).
6. **Achar rápido:** busca em tudo que a pessoa procura (obras, blocos, configurações), no mesmo lugar.

## Onde cada ideia entrou no plano
A ordem é decidida pelos seis princípios de claude/v2-modelos-configuraveis.md. As ideias abaixo vieram da avaliação da tela da 3i (30/11/2026).

| Ideia | Referência | Etapa | Por quê ali |
| --- | --- | --- | --- |
| `@silva` insere na hora e a página vem junto (`@silva 15`, `@silva art 5`, `@silva 3:20`) | Zotero, Notion | **3i (feito)** | É o "@" da própria 3i (decisão 24). |
| Janelinha sob a citação, janela de citar em seções que abrem com um clique, ";" para outra obra, "Lista de referências" no menu Inserir | Notion, Obsidian, Ulysses | **3i (feito)** | Pedidos de 29 e 30/11, parte da 3i. |
| **Abertura recolhida por padrão:** uma linha ("Abertura: capa, folha de rosto… · Editar") que abre ao clicar, em vez de duas telas de cartões antes do texto | Ulysses, Notion | **3j-2** (telas, Sonnet) | A 3j mexe na Abertura (folha de aprovação, listas, Resumo único); código vizinho junto (princípio 4). |
| **Cartão da referência ao passar o mouse na citação** (autor, título, ano, "2020a"; avisa se a citação direta está sem página); **obras mais citadas no trabalho primeiro** na lista do "@" | Zotero, Obsidian | **5e** (Sonnet) | Depende do "2020a" e da ordem da gaveta, que são da 5e. |
| **Colar um DOI, ISBN ou endereço na lista do "@"** e a obra é cadastrada e citada | Zotero | **5f** (Opus por dentro, Sonnet nas telas) | A 5f é onde o Apud passa a ler esses identificadores; o "@" é só mais uma porta para a mesma função. |
| **Citação mais quieta no texto:** só a cor do acento no texto; o fundo aparece ao passar o mouse ou ao selecionar | iA Writer, Bear | **Redesenho (depois da V2)** (decisão 39) | Só CSS, não depende de nada; fica para o redesenho, com o visual novo. Decisão visual: o Claude pergunta antes. |
| **Modo foco** (esconde Estrutura e a coluna da direita, esmaece os outros parágrafos) e **barra de status discreta** (palavras, "Salvo") | iA Writer, Ulysses | **Polimento** (decisão 39: entra antes do redesenho) | Só acrescenta; precisa de todos os painéis prontos para saber o que esconder. |
| **Coluna de texto mais estreita (62 a 68 caracteres) e um tema opcional "papel"** (branco quente) além do azul-acinzentado | iA Writer, Bear | **Redesenho (depois da V2)** (decisão 39) | Muda cor e tipografia aprovadas em 23/11/2026: só com o aval do Francisco, depois de ver lado a lado. |
| **Paleta de comandos (Ctrl+K):** uma busca para inserir bloco, ir a um título, trocar a norma, abrir Referências ou achar uma configuração | Notion, Obsidian | **Depois da V2** (decisão 39: ideia nova) | É a resposta ao ponto já notado pelo Francisco (a escrita para para entrar num menu e arrumar uma configuração, decisão 26), e só acrescenta; precisa de todas as ações prontas. |

Cada ideia que ficou no Polimento (o modo foco com a barra de status) ainda passa pela revisão de usabilidade que abre a parte, e o Francisco escolhe o que entra. As do redesenho e as de depois da V2 (decisão 39, 07/12/2026) entram quando chegar a vez delas, com a mesma regra: decisão visual, o Claude pergunta antes.
