# Estado da V2: apagar um modelo que serve de base (e as duas notas de 03/12)

**Estado: feito. PR #104, merge em 03/12/2026 (commit 9c2956b, squash), depois do "sim" do Francisco e das três verificações verdes ("testes" duas vezes e "windows").** Prompt: claude/prompt-v2-apagar-modelo-base.md (Opus).

## Escolhas do Francisco (03/12/2026, no começo da conversa)
- **Juntar as três num PR só:** apagar o modelo de base, o modelo feito a partir do Em branco que não abria no Editor de modelo e o "criar e já editar" (as notas de 03/12 em claude/v2-notas-do-francisco-02-12.md).
- **"Criar e editar":** o botão principal da janela "Novo modelo" vira "Criar e editar" (abre o Editor de modelo), com "Só criar" ao lado.
- (De 02/12) **Apagar e deixar o de baixo independente**, sem recusa e sem ordem obrigatória.

## O que entrou (PR #104)
**Por dentro: `src/modelos/soltar.ts`**
- `vemDe(m, codigo)`: o modelo herda do outro ou tira dele as citações.
- `soltarDoModelo(baixo, antes, apagado, achar)`: o de baixo solto do apagado.
  - "herda de": se era o apagado, vira o "herda de" dele (com a revisão que o apagado guardava);
  - "citações de": se era o apagado, vira o "citações de" do apagado (ou, sem ele, o "herda de"); se o de baixo herdava do apagado sem "citações de", fica com o do apagado; se a peça viria do mesmo modelo de onde ele herda, não é escrita;
  - **a conta é feita pelo resultado:** o de baixo escreve os valores e os atalhos que, no modelo somado de antes, são diferentes do que a base nova dá (assim os atalhos desfeitos e a peça das citações saem certos sem repetir a regra de cada um); os estilos importados e os dados da instituição que a base nova não dá iguais; os comentários das seções do apagado onde o de baixo não tem;
  - tudo o que vinha do apagado passa a dizer que é do de baixo (`de`).
- `planoDeApagar(doApud, daPessoa, arquivo)`: o plano (o arquivo que sai e os textos novos dos de baixo) **e a conferência:** a pasta sem o apagado e com os de baixo soltos é lida de novo, e cada modelo que fica tem de dar o mesmo modelo somado de antes (`diferencaNoResultado`: valores e atalhos sem olhar o `de`, estilos usados, dados da instituição). Se um não der, nada é feito.
- Um de baixo que já está com problema impede o apagar, com o motivo (caso raro: a conta não tem o "antes" para comparar).
- **A revisão do de baixo não sobe:** nada muda no PDF, os modelos de mais abaixo não ganham o aviso de revisão, e os trabalhos recebem sozinhos a cadeia nova (o "o modelo mudou" já põe sem pergunta o que não muda o PDF).
- O `.apudmodelo` continua na versão 7, e o .apud na 29. O "Mandar" não muda.

**A loja (`src/telas/modelos-disponiveis.ts`)**
- `apagar` lê a pasta de novo, faz o plano, grava os de baixo e só depois apaga. Se uma gravação falha, o de cima não é apagado (um de baixo já gravado funciona igual com ou sem ele). Saiu `mensagemDeQuemDepende`.

**As telas**
- `JanelaDeApagar` (JanelasDosModelos.tsx) recebe `vemDele` e diz `fraseDeQuemVemDele`: "O modelo “X” vem dele e passa a valer sozinho, com tudo o que tirava de “Y”." (no plural: "Os modelos “A” e “B” vêm dele e passam a valer sozinhos…"). Sem texto vermelho de recusa.
- **Editor de modelo:** `modeloDaReferencia` (agora exportada) acha também o Em branco (`modeloEmbutidoSeHouver`). A causa do defeito: o editor procurava o modelo de cima só em `modelosDoApud()`, que deixa o Em branco de fora (ele não serve sozinho a um trabalho). O painel diz "do Em branco" (antes, "da Em branco").
- **Novo modelo:** `JanelaDoNome` ganhou `outroBotao`; `JanelaDoNovoModelo` ganhou `comEditar` e `aoCriar(…, editar)`. Na galeria, "Criar e editar" abre o Editor de modelo com o modelo novo; "Só criar" deixa o aviso de sempre. Sem o Editor de modelo (`aoEditar`), fica "Criar o modelo".

## Números (PR #104)
- **2241 testes** (157 arquivos; 13 novos: soltar, a loja, a janela de apagar, o editor achando o Em branco e o "Criar e editar").
- Testes do soltar: o modelo somado, o código Typst do documento de prova e **o PDF byte a byte** do de baixo iguais antes e depois, em: atalhos desfeitos (a margem da APA), a peça das citações no apagado (ABNT com as citações da APA), o de baixo que só tirava as citações do apagado, cadeias (apagar o do meio e o de cima), o modelo do Em branco com o estilo IEEE, vários de baixo; e a recusa com um de baixo quebrado. Um teste de mutação (tirar os atalhos da conta) fez a conferência recusar, como devia.
- Os dois `tsc`; `npm run codigo`: **53 casos iguais**; `prova` e `artigos` iguais aos gabaritos (os .apud de teste restaurados); `conferir-modelos`; `termos-do-csl --conferir`; `vite build`.
- **Chrome de verdade** (Playwright; claro a 1400 px, escuro a 1000 px; sem erros no console): criar a partir do Em branco (estilo Nature) com "Criar e editar", mudar a posição do Título 1 e salvar (revisão 2); "Só criar"; apagar "Revista Psicologia Política" com "[APA] Revista Psicologia Política" vindo dela (a janela diz quem passa a valer sozinho; o cartão passa a dizer "vem de APA 7"); um trabalho feito com o de baixo abre igual depois, sem pergunta. Roteiros em /home/claude/medir (fora do repositório).

## A conferir no Windows pelo Francisco
- Apagar "Revista Psicologia Política": a janela diz que "[APA] Revista Psicologia Política" passa a valer sozinho; depois, o cartão dele diz "vem de APA 7", e o PDF de um trabalho feito com ele sai igual.
- Abrir no Editor de modelo um modelo seu feito a partir do Em branco: os valores aparecem ("do Em branco") e mudam.
- "Novo modelo…" › "Criar e editar": o editor abre com o modelo novo; "Só criar" fica na galeria.

## Deixado
- Um modelo de baixo que já tem um problema impede apagar o de cima (com o motivo). Se acontecer no uso, dá para soltar pela soma das camadas, sem a conferência pelo resultado.
- "Abrir a personalização do modelo pelo menu Modelo" e "Editor de modelo por níveis de complexidade" (notas de 02/12) continuam onde estavam no plano.
- **Serviço de documentos: feito em 05/12/2026** (claude/prompt-v2-servico-de-documentos-5f.md): este PR está marcado como feito no plano (claude/v2-modelos-configuraveis.md), em claude/pendencias.md (a seção "Deixado pelo PR #104", com o "A conferir no Windows") e em claude/v2-notas-do-francisco-02-12.md (o "Apagar um modelo que serve de base" e as duas notas de 03/12 estão feitos). As instruções de trabalho também.
