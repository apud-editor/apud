# Plano da etapa 3 da v2 (todos os elementos), 24/11/2026

Prompt: claude/prompt-v2-etapa-3.md. Ponto de partida: main em dde3bed (PR #38), 850 testes verdes. Plano aprovado pelo Francisco em 24/11/2026. **3a feita (PR #39, merge em 24/11/2026).** Ordem revista pelo Francisco depois da 3a (ver "Partes"). **3h feita em 29/11/2026 (PRs #53 e #54). 3i feita em 30/11/2026 (PR #56; claude/estado-v2-etapa-3-parte-4.md).** **Depois da 3i, vale a ordem de claude/v2-modelos-configuraveis.md:** as duas provas pequenas (feitas em 30/11/2026) e as partes 3j, 3k, 3l e 3m, e só depois a 5a e a etapa 4.

## Decisões do Francisco (24/11/2026)
- **Divisão em partes de um PR cada, começando pela Abertura em blocos.**
- **Peças da capa e da folha de rosto ligadas aos dados do trabalho:** um dado só (mudar o autor na capa muda na folha de rosto e nas Configurações › Dados). Para o caso raro, cada peça terá "escrever diferente só aqui" (parte da capa em faixas).
- **"Tirar da abertura" guarda o texto:** o bloco sai, o que foi escrito fica guardado no arquivo e volta com "Adicionar à abertura".
- **.apud versão 7 sem cópia de segurança:** um trabalho da versão 6 abre, é convertido na hora (nada se perde) e é gravado na 7 na primeira mudança. Um Apud antigo recusa a 7.
- A proposta "Abertura do trabalho em elementos" de v2-decisoes.md ficou confirmada: dados ligados às peças, ordem fixa da norma (sem alça), "Adicionar à abertura" e "Tirar da abertura" no lugar das caixas de marcar.
- **Ao ver a 3a (24/11/2026):** a Abertura se recolhe numa seta, como antes; os resumos (e os agradecimentos e o sumário) têm a linha "Página nova" que se apaga com Delete (feito no PR #39); quer mover peças da capa entre Topo, Meio e Pé; quer o ⚙ da citação longa (revistas pedem outra formatação); quer trocar a fonte do trabalho entre Arial, Times New Roman, Calibri e Georgia **e também o tamanho**, no ⚙ e nas Configurações.

## 1. Árvore e modelo do documento
- **Árvore:** "página nova" em Abertura (feito na 3a, Em branco revisão 2). Os guardados de hoje ganham propriedades de verdade quando a parte deles chegar (apêndice, anexo, glossário, listas de ilustrações e de tabelas: **feito na 3g**; ficha catalográfica: **feita na 3h**); entram as peças da capa e da folha de rosto como elementos (capa em faixas: feito na 3c), o Cabeçalho da Página com o título curto (**feito na 3h**) e a página nova da Lista de referências (**feito na 3g**).
- **Documento (feito na 3a):** `abertura.blocos` (capa, folha de rosto, página de título, dedicatória, epígrafe, agradecimentos, um resumo por idioma, sumário), cada um com `excecoes` possíveis (por enquanto, a página nova de agradecimentos, resumos e sumário); `abertura.guardados`; `semIdentificacao`. **A Abertura fica acima do editor do texto, separada dele por dentro** (o "@", o reconhecimento e o Backspace não chegam nela; o Ctrl+Z dela é separado do do texto).
- Depois: logo do trabalho e textos "só aqui" das peças (3c), células juntadas e régua da tabela (3f), blocos Apêndice/Anexo/Glossário, listas, identificador estável de figura e tabela e o trecho de referência cruzada (**3g**), título curto, nota do autor, ficha e página de título em faixas (**3h**).

## 2. .apud, conversor e gabarito
- **.apud 7 na 3a.** Cada parte seguinte que acrescentar algo ao arquivo sobe uma versão (cada uma abre a anterior). **Hoje está na versão 13 (3h-1; a 3i não mudou o formato).**
- **Gabarito do código:** na 3a, igual nos 11 casos. Depois, só muda de propósito, explicado no PR. **Hoje tem 21 casos.**

## 3. Desenho
**Abertura em blocos (feita):** divisor "Abertura" com seta para recolher e "+ Adicionar à abertura"; blocos na ordem da norma com etiqueta, contorno e ⚙ (sem alça); peças em faixas; textos direto no fluxo; linha "Página nova" entre os blocos; divisor "Texto".

**Painel completo (feito na 3e):** à direita, no lugar da Prévia e das Referências, aberto pelo "Mais opções…"; "Todos os iguais | Só este"; abas Aparência, Montagem e Opções; cada linha com o controle do tipo, de onde vem, cadeado quando a norma fixa e "voltar ao do modelo"; no fim, recolhido, "O que a norma diz". Acompanha o bloco do cursor. "Só este" só onde o PDF aplica por bloco.

## 4. Partes (um PR cada), na ordem revista
1. **[feito] 3a, Abertura em blocos (Opus): PR #39, merge em 24/11/2026.** .apud 7 e conversão da 6; blocos da abertura com peças editáveis; Adicionar e Tirar; seta para recolher; página nova entre os blocos; sai o formulário e a aba Elementos das Configurações.
2. **[feito] 3b, ⚙ da citação longa e fonte do trabalho (Opus): PR #40.** Janelinha "todos / só este" da citação longa; fonte (Arial, Times New Roman, Calibri, Georgia) e tamanho do trabalho no ⚙ e nas Configurações › Trabalho (na APA, em par); fontes de reserva para Calibri e Georgia.
3. **[feito] 3c, capa e folha de rosto em faixas com logo (Opus e Sonnet): PRs #41, #42 e #43.**
4. **[feito] 3d, motor do painel por dentro (Opus): PRs #44 e #45.**
5. **[feito] 3e, telas do painel (Sonnet): PRs #46, #47 e #48.**
6. **[feito] 3f, tabelas (Opus e Sonnet): PRs #49 e #50.**
7. **[feito] 3g, partes do trabalho (Opus e Sonnet): PRs #51 (por dentro, Opus) e #52 (as telas, Sonnet), merge em 29/11/2026.** Apêndices, anexos, glossário, listas de figuras e de tabelas, página nova da Lista de referências, referência cruzada.
8. **[feito] 3h, página (Opus e Sonnet): PRs #53 (por dentro, Opus) e #54 (as telas, Sonnet), merge em 29/11/2026.** Ficha catalográfica (ABNT), cabeçalho com título curto e nota do autor (APA profissional) e a página de título da APA em faixas, por dentro e na tela. **O frente e verso saiu da 3h por decisão do Francisco (29/11/2026) e foi para a 3k.** .apud versão 13; gabarito do código com 21 casos; 1223 testes.
9. **[feito] 3i, citar mais leve (Sonnet): PR #56, merge em 30/11/2026.** Janelinha da citação, "+ Outra obra" e ";", localizador digitado junto, `@silva 15`, janela completa por seções e Inserir › Lista de referências. Prompt em claude/prompt-v2-etapa-3i.md; estado em claude/estado-v2-etapa-3-parte-4.md.

**Depois da 3i:** a etapa 3 continua com as partes 3j (Abertura completa), 3k (página e numeração), 3l (tabelas, parte curta) e 3m (escrever com fluidez), na ordem de claude/v2-modelos-configuraveis.md.

## Regras de norma para as partes 3g e 3h
- Já no modelo, com fonte: "APÊNDICE A – TÍTULO", "ANEXO A – TÍTULO", glossário opcional, listas "na ordem do texto, com a página", ficha catalográfica (posição, não contada, página reservada), margens invertidas e número à esquerda no verso, seção primária em página ímpar, "Apêndice" da APA.
- **Conferido e decidido na 3g (29/11/2026):**
  - Apêndice e anexo: divisor dentro do texto, letra automática, título no alto da página (como as outras seções sem número); sem folha divisória.
  - Glossário: pares termo e definição, em ordem alfabética no PDF, termo em negrito.
  - Listas: uma de ilustrações (figuras, quadros e gráficos juntos) e uma de tabelas, no desenho do sumário ("Figura 1 – Título ........ 12"); a APA não tem essas listas.
  - Referências em página nova: ABNT "menos em artigo" (ajustável); APA sempre.
  - Apêndices, anexos e glossário entram no sumário, uma linha cada; títulos dentro de um apêndice não têm número automático e ficam fora do sumário.
  - Na APA, o anexo sai na forma do apêndice, e um apêndice só sai sem letra.
- **Conferido e decidido na 3h (29/11/2026):**
  - **Ficha catalográfica (ABNT):** bloco da Abertura que entra pelo "+ Adicionar à abertura" em todo tipo de trabalho, com a dica "costuma ser pedida em teses e dissertações" (não entra sozinha); logo depois da folha de rosto; página que **não conta** na numeração (ajustável); a ficha da biblioteca (imagem ou PDF) sai no pé da página, com 12,5 cm de largura, ou ocupa a página toda quando já vem em A4; sem a ficha, a página fica em branco, reservada.
  - **Título curto (APA profissional):** linha "Cabeçalho: TÍTULO CURTO" na página de título e em Configurações › Dados; vazio, o Apud usa o título se ele tiver até 50 letras e espaços, senão avisa.
  - **Nota do autor (APA profissional, escolha A):** quatro partes opcionais em texto livre, na ordem da APA (ORCID, mudança de vínculo, declarações, contato); sai no Pé da página de título, com o rótulo "Nota do autor" em negrito e centralizado; não sai na versão sem identificação.
  - **Página de título da APA em faixas:** como a capa e a folha de rosto, com "+ Peça", "+ Texto" e "+ Logo" (o layout é um guia, não um limitador).
  - **Fica para depois:** frente e verso (foi para a 3k) e várias afiliações com números sobrescritos (3k).
