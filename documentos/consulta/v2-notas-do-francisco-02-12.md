# Notas do Francisco no uso (02/12/2026, testando no Windows até o PR #99)

Anotadas como ele mandou, organizadas por tipo, com o que o Claude conferiu no código e o modelo que cada uma pede.

**Situação em 05/12/2026 (serviço de documentos da 5f):** feitas a rodada de correções (PR #100), a biblioteca na tela inicial (5e-5, PR #103), **o apagar um modelo que serve de base e as duas notas de 03/12 (PR #104)**. Ficam abertas as telas e os pedidos que aparecem sem o "feito" abaixo.

## Respostas do Francisco (02/12/2026)
- **"Ignorar sugestões do editor de texto" = o corretor ortográfico** (o sublinhado vermelho).
- **A janelinha da citação segue a citação** ao rolar, e fecha quando a citação sai da vista (a recomendada).
- **Ordem: uma rodada de defeitos primeiro**, antes da 5e-3. A lista foi confirmada por ele (com os acréscimos abaixo) em 02/12/2026, 20h11.
- **Os avisos ficam para depois da etapa de polimento:** aí o Claude avalia o que é importante, o que pode ser comunicado de outro jeito e o que não precisa ser comunicado.
- **Acréscimo:** conferir as janelinhas que ficam cortadas pelo cabeçalho da página ou por qualquer outro elemento.
- **O quadro com célula mesclada:** o Claude faz o próprio teste (um quadro com bastante texto e células mescladas), sem esperar o arquivo dele.
- **O lugar das notas que ficaram para depois (02/12/2026, 22h12): aprovado como o Claude propôs** e registrado na ordem de claude/v2-modelos-configuraveis.md (a escolha de 02/12 à noite, os itens 12 a 15 e a parte nova 5g). Ver "Ficaram para depois", abaixo.

## Rodada de correções: feita (PR #100, merge em 02/12/2026, commit d614be7, squash)
O merge foi feito depois do "sim" do Francisco e com as três verificações verdes ("testes" duas vezes e "windows"). Tudo conferido: 2160 testes (148 arquivos), os dois `tsc`, `vite build`, `npm run codigo` com os 53 casos iguais, e o Chrome real nos dois temas, a 1400 e 1000 px, com e sem "reduzir movimento", sem erros no console.
1. **Abre maximizado** (`"maximized": true` no tauri.conf.json; o ícone de maximizar já lê o estado ao abrir).
2. **A logo do Apud leva ao início:** no trabalho, `voltar(false, true)` esquece a pasta (`lembrarPasta(null)`); no Painel, a logo virou botão (aba Trabalhos, lista geral). O "Voltar para a lista de trabalhos" do menu continua voltando à pasta.
3. **Personalizar…**
   - Medido no Chrome: o recuo e o tamanho já completavam a unidade. O que recusava o número sozinho era o **espaço antes e depois** (na janelinha e nas peças da capa).
   - Agora "2" vira "2 linhas", a mesma regra do "Outro…" do Espaço e do painel completo: no Apud, o espaço é contado em linhas (`CampoDoPersonalizar.unidade: "linha"`). A escolha de linhas, e não pontos como no Word, ficou para o Francisco confirmar.
   - O **espaçamento entre linhas** ganhou "Personalizar…", para os múltiplos de 1 a 3 (1,15, 1,25), na janelinha do parágrafo e da citação longa e no painel completo (`EspacamentoComPersonalizar`).
4. **Ctrl+Z / Ctrl+Y na Abertura inteira** (`src/telas/historico-da-abertura.ts`, no lugar do `HistoricoDaArrumacao`, que só guardava as faixas):
   - cada mudança guarda a Abertura e os dados de antes, e a digitação seguida no mesmo campo é um passo só (pausa de 1 s);
   - dentro de um campo aberto, vale o desfazer do próprio campo;
   - depois de desfazer, os blocos se redesenham, porque os textos longos só leem o que está escrito quando aparecem.
5. **Janelinhas**
   - **A citação e a referência da lista:** `src/editor/seguir.ts` (`useSeguirAAncora`). A janelinha anda com a âncora quando qualquer coisa rola. Com a âncora fora da vista, faz o que o clique fora faz: grava o que está certo e fecha.
   - **O alto livre:** `topoLivre()`, o alto da folha que rola, substitui o 132 fixo, e o `ondeFica` não sobe acima dele.
   - **A do ⚙ do bloco:** abre embaixo; se não cabe, em cima; senão, a folha rola o mínimo. A altura máxima é a da folha, e o que passar rola por dentro.
   - **A da peça da capa:** altura máxima pelo CSS.
6. **Esperas:**
   - **PDF:** `FINAL_CURTO` (`Escrevendo curto`). O botão volta uns 0,5 s depois do arquivo (antes, 1,3 s).
   - **Todas as esperas:** `MINIMO_A_VISTA` = 600 ms em `espera.ts`. Uma vez à vista, a espera fica pelo menos 0,6 s.
7. **Corretor ortográfico** em Arquivo › Preferências › Texto (`src/tema/corretor.ts`). O atributo `spellcheck` fica no `<html>`, e o texto, as notas e a Abertura herdam. Fica guardado neste computador (`apud:corretor`).
8. **Quadro com célula mesclada na primeira coluna** (largura do texto: o quadro da ABNT e a tabela da APA). A primeira coluna é medida pelas células dela que não se juntam para o lado. Sem essa junção, o código é o de sempre.

## A conferir no Windows pelo Francisco (correções)
- O Apud abre maximizado. A logo, dentro de uma pasta ou de um trabalho, leva à lista geral.
- No ⚙ de um parágrafo, Personalizar no espaço antes ou depois com "2" (vira 2 linhas) e no espaçamento entre linhas com "1,15".
- Mudar um dado da capa (título, curso), apertar Enter e depois Ctrl+Z (volta) e Ctrl+Y (refaz).
- Abrir a janelinha de uma citação e rolar o texto: ela anda junto; rolando até a citação sumir, ela fecha (e guarda a página escrita).
- Abrir o ⚙ de um parágrafo perto do fim da tela: aparece inteira.
- Exportar o PDF: o botão volta logo depois de o arquivo ficar pronto.
- Arquivo › Preferências › Corretor ortográfico: desligar tira o sublinhado vermelho, e a escolha continua ao reabrir o Apud.
- O quadro com célula mesclada na primeira coluna: as colunas saem com largura certa.

## Ficaram para depois (não entraram na rodada)
### Defeitos e normas
- **O nome completo na citação** (o reconhecedor não acha "Juliana Pavan (2025)"; o "@" não chega ao nome completo digitando; com o nome conhecido cadastrado, faltam as duas formas). *Opus. Lugar: a 5g, citar pelo nome (entre a 5f e os Sistemas).*
- **Citar a lei pelo nome:** "Lei nº 13.840, de 5 de junho de 2019". *Opus. Lugar: a 5g (depois da 5f, porque usa os tipos jurídicos novos dela).*
- **Referência à mão que não é de nenhuma obra cadastrada.** *Opus. Lugar: a 5f, provavelmente como a "referência genérica" dos tipos novos (a 5f confere o caminho com o Francisco). Desde 05/12/2026, a "referência genérica" está entre os 14 tipos escolhidos para a 5f.*
- **Conferência que fica: trocar ABNT ↔ APA** com todas as formas de citação, e o código igual. *Opus. Lugar: o começo da 5g; depois, os Sistemas e a etapa 6 acrescentam casos.*

### Telas e jeito de usar
- ~~**A biblioteca na tela inicial**, com edição. Encaixa na 5e-4.~~ **Feita na 5e-5** (PR #103): a aba Biblioteca no Painel.
- **O cadeado** passa a ideia de bloqueio.
- **Muitos avisos** — depois da etapa de polimento.
- **Editor de modelo, Sumário:** os níveis numa lista de escolha.
- **Editor de modelo por níveis de complexidade.**
- **Abrir a personalização do modelo pelo menu Modelo** do trabalho.
- **Lista de referências:** configurações mais fáceis de achar, com a ordenação ali.
- ~~**Apagar um modelo que serve de base para outro:** o de baixo fica independente (claude/prompt-v2-apagar-modelo-base.md, Opus). *Lugar: logo depois da 5e-4.*~~ **Feito no PR #104** (03/12/2026, commit 9c2956b): o de baixo passa a valer sozinho, com tudo o que herdava (claude/estado-v2-apagar-modelo-base.md).

### Notas da rodada
- O item "opcao" do menu é desenhado como `menuitemradio`. Para o corretor, que liga e desliga sozinho, o certo seria `menuitemcheckbox`. É um detalhe de leitor de tela, para o polimento.

## Notas novas do Francisco (03/12/2026, 11h09 e 11h16): feitas no PR #104
Anotadas como ele mandou. **As duas foram feitas no PR #104 (03/12/2026, commit 9c2956b; claude/estado-v2-apagar-modelo-base.md)**, junto do apagar um modelo que serve de base.
- ~~**Um modelo novo feito a partir do Em branco tem que trazer todos os valores padrão, prontos para mudar, como no Word.**~~ **Feito.**
  - Esclarecido pelo Francisco (11h16): o Em branco do próprio Apud ficar travado ele acha que é de propósito, e tudo bem. O problema é o modelo **dele** criado com base no Em branco: ao abrir no editor de modelo, ele espera ver todos os valores (fonte, tamanho, entrelinha, margens, títulos…) já preenchidos com os do Em branco, e poder mudar qualquer um. Hoje não consegue editar.
  - **A causa, achada no PR #104:** o editor procurava o modelo de cima só em `modelosDoApud()`, que deixa o Em branco de fora (ele não serve sozinho a um trabalho). Agora `modeloDaReferencia` acha também o Em branco, o painel diz "do Em branco", e mudar um valor grava a diferença no modelo dele.
  - *Opus (mexe no centro dos modelos).*
- ~~**Jeito de usar: criar o modelo e já ir para o editor de modelo.**~~ **Feito:** a janela "Novo modelo" tem "Criar e editar" (abre o Editor de modelo com o modelo novo) e "Só criar". *Sonnet.* Combina com "Abrir a personalização do modelo pelo menu Modelo" e "Editor de modelo por níveis de complexidade", acima, que continuam abertos.
- *Lugar:* junto do "Apagar um modelo que serve de base", porque as três mexiam no mesmo lugar (a galeria e o editor de modelo). O Francisco juntou as três num PR só, no começo da conversa de 03/12/2026.

## Próximo passo
- **A 5e está feita** (PRs #98, #99, #101, #102 e #103), e **o apagar um modelo que serve de base com as duas notas de 03/12, também** (PR #104). Também está feito o PR #105 (o colar dentro de tabela, 03/12/2026, commit 38ec8ef; claude/pendencias.md).
- **Agora: a 5f** (Opus por dentro, Sonnet nas telas), numa conversa nova, pelo prompt **claude/prompt-v2-etapa-5f.md**, depois deste serviço de documentos. A divisão da 5f em cinco partes está no item 13 de claude/v2-modelos-configuraveis.md.
- Depois da 5f, **a 5g, citar pelo nome**, e os Sistemas.
