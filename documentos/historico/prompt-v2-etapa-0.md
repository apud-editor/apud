Vamos começar o **desenvolvimento da versão 2 do Apud**, pela **etapa 0: identidade visual**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples, como para um leigo (o que mudou, por quê, decisões, como testar);
- diga no início de cada etapa se basta o Sonnet ou se precisa do Opus;
- só faça o merge depois de perguntar e de eu responder "sim", com os testes verdes.

Esta conversa deve estar no **Sonnet**: a etapa 0 é só telas, cores, fontes e ícones. Se ela estiver no Opus, me avise para trocar. A **etapa 1** (o mecanismo novo por dentro: árvore de elementos, modelos, conversor, formato do arquivo) é do **Opus** e será outra conversa; não comece por ela.

## Antes de qualquer código
1. Leia, nesta ordem, no projeto: `claude/v2-prototipo-guia.md`, `claude/v2-identidade-visual.md`, `claude/v2-decisoes.md`, `claude/instrucoes-de-trabalho.md` e `claude/estado-do-projeto.md`. Esses documentos ainda dizem que eu não pedi o início da implementação: já pedi, é esta conversa. Corrija essa frase quando for atualizá-los.
2. Abra o **protótipo aprovado** (https://claude.ai/artifact/SD11mofpK5CCdAcRmr7DYN) num navegador e olhe as telas nos dois temas (Claro e Escuro, no seletor do cabeçalho do editor). Ele é o **guia visual**: siga a proposta dele, com liberdade para pequenas alterações. O `v2-prototipo-guia.md` diz o que você decide sozinho e o que precisa me perguntar.
3. **Kit de marca:** a pasta `C:\Users\chico\Desktop\apud\Apud_Kit_de_Marca (1)\apud-kit-marca\apud-kit-marca` (icones-svg, icones-png, favicons, guia-visual.png) está no meu computador. Se você não alcançar, me peça para conectar a pasta ou para anexar os arquivos. Vamos usar a variante **Assinatura colorida** (A grafite; linha, cursor e ponto em cobalto) para os ícones do programa, e o símbolo sem fundo no cabeçalho.
4. Clone `apud-editor/apud` com a ferramenta de repositório. Leia o que vai tocar: `src/telas` (Painel, TelaDoTrabalho, Gaveta, Configurações, assistente), os estilos atuais e o `index.html`, `src/editor` (só a parte visual), `public/fontes`, `src-tauri` (`tauri.conf.json` e a pasta de ícones) e o fluxo do GitHub que monta o instalador.

## O que a etapa 0 entrega
**Critério de pronto: o Apud de hoje, com todas as telas e funções da versão 1, vestido no visual novo do protótipo, nos dois temas, sem mudar nada do que ele faz.** O PDF sai idêntico, os testes continuam verdes e os arquivos .apud abrem como antes. Nada do mecanismo novo entra aqui.

**Partes (um PR cada, todas com o Sonnet):**
- **0a, base visual:** Open Sans embutida no programa (licença OFL, como as fontes Liberation; nada vem da internet), no lugar do Inter. Cores como variáveis CSS, uma versão por tema (os valores estão na tabela de `v2-identidade-visual.md`). Tema **Claro / Escuro / Sistema**: Sistema acompanha o Windows e muda junto com ele com o programa aberto; a escolha fica só no computador (como o e-mail do Crossref), proposta de padrão: Sistema. Antes de existir a barra de menus, um seletor simples no topo do Painel. Todas as telas de hoje (Painel, editor, Configurações, gaveta de Referências, janela do "@", assistente, janelas e avisos) passam para as cores novas; os avisos âmbar e vermelho da versão 1 ganham versão clara e escura. **A Prévia fica sempre branca.**
- **0b, ícone e cabeçalho:** ícones do programa (Windows) gerados do ícone novo do kit; conferir 16 e 24 px antes de fechar, e propor uma versão simplificada só para esses tamanhos se o cursor e o ponto borrarem. Cabeçalho de **dois andares no estilo do Docs**: símbolo à esquerda (34 px, centralizado nos dois andares, é o botão que volta ao Painel), título editável em 20 px semibold, estado "Salvo", e os menus Arquivo, Editar, Inserir, Modelo e Referências **só com o que existe hoje**. A escolha do tema passa para Arquivo › Preferências. **Logotipo completo oficial** no Painel, com a animação "Digitando" (símbolo e logo como SVG na tela, não imagem; sem animação para quem desliga o movimento no Windows).
- **0c, barra de ferramentas e disposição do editor:** estilo do bloco, negrito, itálico, lista, Citar (@), tabela, figura e nota na barra nova; coluna estreita de ícones à direita (Prévia e Referências); **texto direto sobre o fundo, sem o quadrado da folha**, com a coluna centralizada e a margem esquerda reservada. O editor **não imita o PDF**: Open Sans, alinhado à esquerda, sem recuo; só a hierarquia dos títulos e as marcas do documento aparecem ali.

**Fica para a etapa 2, não faça agora:** o quadro de valores "No PDF: …", o ⚙ com "todos / só este", a etiqueta do tipo na margem, o botão "Ver elementos", a alça de arrastar e o contorno por elemento. Dependem da árvore de elementos.

## Decisões já tomadas (não reabrir)
- Paleta e tema escuro como em `v2-identidade-visual.md`. Texto grafite, nunca preto puro. Prévia sempre branca.
- Ícone: A com linha, cursor e ponto; grafite e cobalto no claro, branco e azul claro no escuro. Logo oficial só no Painel, Modelos, Configurações e abertura; nunca texto digitado no lugar dela.
- Cabeçalho como no Docs, com o ícone à esquerda ocupando os dois andares.
- O protótipo é um **guia**: pequenas alterações, sim; mudar disposição, cores, ícone, logo, animação ou o jeito de uma funcionalidade, só perguntando antes.
- Onde o texto e a norma divergem, vale a norma. Nada de norma fica fixo no código.

## Cuidados que já conhecemos
- **Nomes de classes CSS:** não reutilize o mesmo nome em telas diferentes (no protótipo, uma classe "ver" desenhou uma borda indevida).
- **Contraste:** meça o texto, a citação e os avisos sobre o fundo da tela nos dois temas (mínimo 4,5:1) e me diga os números.
- **Janelas estreitas:** confira abaixo de 1200 px; nada pode sair da área visível.
- **Acessibilidade:** foco visível com o teclado, nomes (aria-label) nos botões só com ícone, sem emoji.

## Como quero que você trabalhe
**Antes de programar**, me mostre a divisão final em partes (0a, 0b, 0c), com o modelo de cada uma. Se nada depender de mim, já comece pela 0a.

**Faça as perguntas** que dependem de mim em múltipla escolha e em linguagem simples. Candidatos:
- tema padrão: Sistema (proposta) ou Claro;
- onde fica o seletor de tema enquanto não houver o menu Arquivo › Preferências;
- se algo do protótipo não couber na tela de hoje, como adaptar.

**Cada PR vem com:**
- o que mudou;
- por quê;
- as decisões tomadas;
- **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (Checks → windows → Artifacts);
- **o que você já testou sozinha**: nos dois temas, com capturas de tela ao lado do protótipo. Me peça só o que depende do Windows: as fontes, o ícone na barra de tarefas e na janela, e o tema do Windows mudando com o programa aberto.

**Verificação antes de cada PR:** `npm test`, `npm run conferir-perfis`, `npm run prova`, `npm run artigos` e `npx vite build`. O PDF de prova e os dois artigos têm de continuar iguais ao gabarito. Confira o editor num Chrome de verdade (`/usr/bin/google-chrome`, com Playwright em Python, só no ambiente, sem entrar no repositório), rodando `npx vite --port 5199`.

**Ao fim de cada parte:** atualize `claude/estado-do-projeto.md` (uma seção "Versão 2" com a etapa 0) e marque o que foi feito em `claude/v2-decisoes.md`. **Ao fim da etapa 0**, escreva o prompt da etapa 1 para eu abrir em outra conversa, no Opus.

## Limites do ambiente que já conhecemos
- O `gh` GraphQL está bloqueado: use `gh api` REST para os PRs. Também não dá para tirar um PR de rascunho, então abra o PR já pronto para revisão.
- Não dá para apagar branches remotas.
- O `cargo check` do Tauri não roda localmente; o GitHub compila no Windows.
- O ambiente não tem internet livre, só os repositórios de pacotes e o GitHub.
- Não há jsdom: ponha a lógica em funções puras e teste a tela com `renderToStaticMarkup`.
