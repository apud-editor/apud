# Apud v2: o manual da Univali contra o criador de modelos (03/12/2026)

**Estado: aprovado pelo Francisco em 03/12/2026 ("aprovado"), todos os itens da seção 1 no lugar proposto e a seção 3 fora. É a decisão 38 da V2. Registrada no plano em 05/12/2026 (serviço de documentos de claude/prompt-v2-servico-de-documentos-5f.md):** um parágrafo depois da decisão 37 em claude/v2-modelos-configuraveis.md, apontando para este documento, e cada item na parte dele (5f, 3n-1, 3n-2 e 3n-4, como na tabela abaixo). Este documento continua sendo o de consulta do detalhe de cada item. O item 1 está também em claude/prompt-v2-etapa-5f.md.

| Item | Parte | Modelo |
|---|---|---|
| 1. O bloco "Referência da obra" | 5f | Opus por dentro, Sonnet na tela |
| 2. A folha de aprovação da faculdade | 3n-1 (**feito na 3n-1b**) | Opus |
| 3. O subtítulo na linha de baixo | 3n-1 (**feito na 3n-1b**) | Opus (pequeno) |
| 4. As maiúsculas do título do apêndice e do anexo | 3n-2 (**feito na 3n-2b**) | Opus (regra de norma) |
| 5. Os nomes das ilustrações vindos do modelo, com as listas por espécie | 3n-2 (**feito na 3n-2a**) | Opus |
| 6. A banca em outras disposições | 3n-1, junto do item 2 (**feito na 3n-1b**) | Opus |
| 7. O hífen na subalínea | 3n-4 (o hífen **feito na 3n-4a**; "sob o texto da alínea" **feito na 3n-2c**) | Sonnet (o valor novo, pequeno, por dentro também) |
| 8. A epígrafe no começo de um capítulo | 3n-4 (o bloco novo por dentro no Opus, **feito na 3n-1b**; a tela na 3n-4b) | Opus por dentro, Sonnet na tela |
| 9. O artigo em ABNT: as datas e o título em outro idioma | 3n-1 (**feito na 3n-1b**, com o texto logo depois do resumo) | Opus |

**Origem:** o Francisco mandou o livro digital da Univali, *Trabalhos acadêmico-científicos: normas para elaboração* (atualização de setembro de 2025, sobre a NBR 14724:2024, a NBR 6023:2025 e a NBR 10520:2023), e pediu o cruzamento com o Editor de modelo. A conferência foi feita no código (modelos/abnt.txt, modelos/em-branco.txt, src/modelos/elementos.ts, src/conversor/typst.ts e src/conversor/pecas.ts, main de 03/12/2026, depois do PR #104). O manual trata sobretudo de fichamento, resenha, paper, artigo, relatório e memorial; a Parte 2 traz a estrutura e a apresentação gráfica, que seguem a NBR 14724.

**Critério da escolha:** o objetivo final (servir ao máximo de pessoas, na norma ou na variação da faculdade). Pesa o que aparece em outros manuais, e não só no da Univali, e o custo. O lugar de cada item segue os seis princípios da ordem. **Regras de sempre:** cada regra nova entra em todos os modelos (paridade) com o valor de hoje (decisão 8), o gabarito fica igual nos trabalhos que não a usam, e tudo o que muda o PDF diz como vai sair no Word.

## 1. Os itens

### Os cinco principais

**1. A referência da obra no começo do texto (resenha e fichamento).**
- **O que falta:** o manual (Parte 1, 1.3 e 2.4; Parte 2, 3.1) põe a referência da obra antes do texto, na resenha e na ficha. Hoje só dá digitando um parágrafo, sem a norma.
- **O que entra:** um bloco "Referência da obra", que entra em qualquer lugar do texto e mostra a referência de uma obra cadastrada, montada pelo estilo (o mesmo processador da lista). A obra entra ou não na lista do fim por uma escolha do bloco (na resenha, a obra resenhada costuma ficar só no começo; o manual pede a lista só quando há outras obras).
- **Por que na 5f:** são dos trabalhos mais pedidos na graduação. A 5f já trata a "referência à mão que não é de nenhuma obra" (prompt da 5f, item 2) e mexe no mesmo código (princípio 4). Bloco novo: muda o .apud, o PDF, o Word e a conta da lista.
- **Escolha do Francisco (05/12/2026):** por padrão a obra fica só no começo (fora da lista do fim); uma marca no bloco a põe também na lista.

**2. A folha de aprovação da faculdade.**
- **O que falta:** a Univali (Apêndice C) escreve uma frase própria na folha de aprovação ("Esta Monografia foi julgada adequada para obtenção do título de… e aprovada pelo Curso…"), diferente da natureza da folha de rosto; põe "Área de Concentração: …" numa linha própria e "[Local], [dia] de [mês] de [ano]." Hoje o modelo não guarda nada disso; dá só à mão em cada trabalho ("escrito diferente só aqui" e "Texto a mais").
- **O que entra:**
  - um dado do trabalho, "texto da folha de aprovação", separado da natureza (sem ele, sai a natureza, como hoje);
  - a peça "área de concentração", que a NBR 14724 lista nas duas folhas;
  - a opção "cidade antes da data" na peça Data de aprovação ("Balneário Camboriú, 10 de outubro de 2020.").
- **Por que:** o marco da V2 é um TCC em ABNT, e cada universidade tem a sua folha de aprovação. Na 3n-1, que mexe na Abertura antes do Word (princípios 2 e 4).

**3. O subtítulo na linha de baixo.**
- **O que falta:** a Univali (Apêndices A a C) e muitos manuais brasileiros desenham "TÍTULO:" numa linha e o subtítulo na seguinte. O Apud junta os dois na mesma linha (src/conversor/typst.ts, `tituloESub`).
- **O que entra:** uma regra da peça Título: "subtítulo: na mesma linha | na linha de baixo" (os dois-pontos sempre no fim do título). Pequeno.

**4. A maiúscula no título do apêndice e do anexo.** **Feito na 3n-2b** (08/12/2026; documentos/estado/3n-2b.md): a regra "maiúsculas: no título todo | só no rótulo" entrou no Apêndice e no Anexo, com "no título todo" em todos os modelos.
- **O que falta:** a Univali escreve "APÊNDICE A – Roteiro de entrevista". No Apud, o destaque do nível 1 com "maiúsculas sozinho" vale para a linha inteira, e sai "APÊNDICE A – ROTEIRO DE ENTREVISTA" (`parteParaTypst` usa o título sem número, que segue o nível 1). Hoje só dá desligando "maiúsculas sozinho" no modelo inteiro.
- **O que entra:** uma regra do Apêndice e do Anexo: "maiúsculas: só no rótulo | no título todo".
- **Conferido pelo Francisco na NBR 14724:2024 (08/12/2026):** o exemplo é "APÊNDICE A — AVALIAÇÃO NUMÉRICA DE CÉLULAS INFLAMATÓRIAS…" (4.2.3.3), com o título todo em maiúsculas e o travessão longo. A memória do Claude estava errada: a ABNT fica em "no título todo", e o "só no rótulo" serve à Univali e às faculdades que pedem assim. Por causa do travessão, o separador do apêndice e do anexo na ABNT passou a escrever — (a decisão A do Francisco, na 3n-2b).

**5. Os nomes das ilustrações vindos do modelo e as listas por espécie.** **Feito na 3n-2a** (08/12/2026; documentos/estado/3n-2a.md): a espécie virou texto, a ABNT lista as doze espécies da NBR 14724:2024, 5.8, e a Abertura aceita uma lista para cada espécie.
- **O que falta:** o manual (Parte 2, 5.6) lista desenho, esquema, fluxograma, fotografia, gráfico, mapa, organograma, planta, quadro, retrato, figura e imagem. O bloco só conhece figura, gráfico e quadro (`ESPECIES_DE_ILUSTRACAO`); trocar o nome da primeira espécie no modelo troca o de todas as figuras.
- **O que entra:** o bloco oferece as espécies que o modelo lista (cada uma com a sua contagem, como hoje), e as listas separadas por espécie (a ideia 19, que já era da 3n-2). Muda o .apud (a espécie do bloco passa a ser texto do modelo).

### Os quatro menores

**6. A banca em outras disposições.** A Univali põe o nome e a instituição numa linha e a função embaixo ("Prof. Dr. Pedro Alves UNIVALI–EACH" / "Orientador"); o Apud faz "Nome – Função" e a instituição embaixo. Regras "função: na linha do nome | na linha de baixo" e "instituição: na linha de baixo | na linha do nome". Junto do item 2.

**7. O hífen na subalínea.** O manual (Parte 2, 5.4) pede hífen; a regra só aceita "igual ao da lista", travessão e meia-risca. Acrescentar "hífen" e um valor "sob o texto da alínea" no recuo a mais da sub-lista (hoje, uma medida fixa). A NBR 6024 pede travessão: o valor da ABNT não muda. **Feito:** o "hífen" na 3n-4a e o "sob o texto da alínea" na 3n-2c (a sub-lista vai dentro da alínea de cima, e o marcador fica sob a primeira letra do texto dela; a ABNT continua com a medida).

**8. A epígrafe no começo de um capítulo.** O manual (4.1.1) permite; é comum em Psicologia e nas Humanas. Um bloco "Epígrafe" no texto, com a forma da epígrafe da Abertura. Bloco novo, antes do Word. Hoje dá à mão: um parágrafo com recuo e a autoria à direita, pelo ⚙.

**9. O artigo em ABNT (NBR 6022, Apêndice E).** As datas de submissão e aprovação (o manual põe como obrigatórias), o título em outro idioma logo abaixo do título (hoje fica junto do resumo em outro idioma) e o bloco "Identificação e disponibilidade".

## 2. Já estava no plano, sem mudança
- As equações numeradas e as fórmulas (depois da V2).
- O índice remissivo da NBR 6034 (3n-2; **feito na 3n-2b**).
- O sistema de notas, com as referências em nota de rodapé (Sistemas). Até lá, dá à mão: a referência escrita na nota e a obra marcada com "adicionar nas referências".

## 3. Fica de fora (aprovado)
- **A tabela partida lado a lado com traço vertical duplo** (5.7): rara, e o manual diz só "pode".
- **A lombada:** é da gráfica.
- **Os vários volumes** (sumário completo em cada volume, numeração contínua entre eles): raros na graduação. Se fizer falta, o caminho barato é a numeração "começa em N", e não um sistema de volumes.

## 4. A conferir
- **O título do apêndice na NBR 14724:2024** (item 4). **Conferido em 08/12/2026:** o título todo em maiúsculas, com o travessão longo (ver o item 4).
- **A ficha catalográfica em frente e verso:** o modelo ABNT tem a ficha "não contada" (`#counter(page).update(n => n - 1)`), e em frente e verso ela ocupa o verso da folha de rosto. **Conferido na 3n-1a (07/12/2026): estava errado** (número par em toda página da frente dali em diante) e foi corrigido: em frente e verso, a ficha conta; o "contada: não" vale só na impressão só de frente (documentos/estado/3n-1a.md).
- **Os caminhos à mão** que o Claude indicou ao Francisco foram tirados do código, sem testar no programa: o "Texto a mais" logo abaixo do título sair colado a ele, com quebra de linha; o Backspace desfazer o "- " dentro de uma alínea (a regra de digitação de fábrica do TipTap vale dentro das listas).

## 5. O modelo da Univali, para referência
Um modelo novo a partir da ABNT 2025, com estas mudanças (o resto já bate com o manual):
- **A · Parágrafo:** recuo da primeira linha 1,27 cm (Parte 2, 5.5).
- **A · Listas:** recuo a mais da sub-lista cerca de 0,5 cm, conferido na Prévia (5.4).
- **A · Página e margens:** impressão frente e verso (recomendação de 5.1; opcional). O Apud já põe os pré-textuais só no anverso e a ficha no verso da folha de rosto.
- **B · Instituição e logo:** Universidade do Vale do Itajaí e a cidade do campus.
- **B · Capa:** peças do topo "instituição, autor" (sem curso); posição do meio "no meio".
- **Peças:** Autor com "afastar: não" e espaço antes de 1 linha (com "afastar: sim", o título desce para dois terços da página: visto no exemplo pelo Francisco); Título, Instituição e Autor com destaque "maiúsculas" (sem negrito).
- **B · Folha de rosto:** rótulo do orientador "Orientador:".
- **Folha de aprovação:** Banca sem rótulo e com a função do orientador "Orientador"; Data de aprovação sem rótulo (ou com a cidade do campus).
- **Desde a 3n-1b (07/12/2026), o resto da folha de aprovação e do artigo:** no trabalho, o "Texto da folha de aprovação" (Configurações › Dados) com a frase da faculdade e a área de concentração; nas peças, Título com "subtítulo: na linha de baixo", Data de aprovação com "cidade antes da data: sim", Banca com "instituição: na linha do nome" e "função: na linha de baixo", e a peça Área de concentração na folha de aprovação. No artigo, as peças Título em outro idioma, Datas de submissão e aprovação e Identificação e disponibilidade na página de título.
- **B · Resumo › Palavras-chave:** separador "ponto" (a NBR 6028 pede ponto e vírgula; vale o manual).
- **C · Títulos:** Título 2 negrito, Título 3 itálico (Apêndice D) e Título 5 sublinhado (sugestão do Claude, para os cinco níveis ficarem diferentes).
- **Et al.:** "todos" já serve. Para et al. só na citação: "Obras com quatro ou mais autores: primeiro com et al." mais "estilo, et al. na lista: todos os autores" (não testado).
