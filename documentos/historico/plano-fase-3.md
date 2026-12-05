# Plano da fase 3 (Trabalho completo), aprovado em 21/11/2026

Critério de pronto: um trabalho real escrito do início ao fim no Apud, que sai certo em PDF.

## Partes (um PR cada)
1. **Modelo e .apud versão 4** (Opus): blocos citação longa, figura e tabela; nota de rodapé dentro do texto; dados do trabalho; elementos antes do texto ("abertura"); imagens dentro do arquivo; conversão das versões 1 a 3; ida e volta com o editor. Sem tela nova. **PR #16, merge feito em 22/11/2026.**
2. **Blocos novos no PDF, ABNT e APA** (Opus): citação longa (ABNT 4 cm, fonte 10, simples; APA 1,27 cm, duplo; ponto final onde cada norma manda), nota de rodapé (filete de 5 cm, numeração contínua), figura e tabela numeradas sozinhas (título acima, fonte abaixo; tabela no desenho do IBGE na ABNT; "Tabela 1" em negrito e título em itálico na APA). Perfis na revisão 7; documento de prova com os blocos novos. **PR #17, merge feito em 22/11/2026.**
3. **Blocos novos no editor** (Sonnet): barra "/", figura, tabela em grade (colar do Excel preenche), nota de rodapé, citação longa; aviso de citação curta acima do limite (3 linhas ABNT, 40 palavras APA), sem trocar sozinho. **PR #18, merge feito em 22/11/2026** (inclui a correção do 100% de largura da figura, achada pelo Francisco no teste).
4. **Elementos antes do texto e sumário no PDF** (Opus): capa, folha de rosto (natureza), página de título da APA, resumos em vários idiomas, dedicatória, epígrafe, agradecimentos, sumário (NBR 6027), versão sem identificação, título repetido no começo do texto (APA), contagem das páginas. **PR #19, merge feito em 22/11/2026.**
5. **Assistente, Configurações e área "Abertura do trabalho" no editor** (Sonnet). As Escolhas do autor vão para as Configurações; a gaveta ganha um atalho. **PR #20, merge feito em 22/11/2026.**
6. **Conferência com trabalhos reais** (Opus): **PULADA por decisão do Francisco em 22/11/2026.** Não houve conferência com o artigo da UNIVALI completo, o artigo da revista em APA nem com um trabalho com capa, sumário, figura e tabela. A fase 3 fecha sem essa prova (ver "Ficou em aberto").

## Ficou em aberto ao pular a parte 6
- O critério de pronto ("um trabalho real escrito do início ao fim no Apud, que sai certo em PDF") só foi verificado com o documento de prova e com um trabalho de teste feito pela tela no ambiente do Claude, não com um trabalho real do Francisco.
- Etiquetas "continua/continuação/conclusão" do IBGE em tabela que passa de página (o cabeçalho se repete, sem as etiquetas).
- Checklist de regras (artifact): faltam a linha "Lei" e a regra "mesmo autor pelo título".
- Os pedidos ao Francisco (resumo do artigo da UNIVALI, resumos nos 3 idiomas do artigo da revista, um trabalho com capa, sumário, figura e tabela) deixam de ser necessários agora; podem servir se ele quiser conferir depois.

## Decisões do Francisco (21 e 22/11/2026)
- **Imagens dentro do .apud** (um arquivo só). Fotos muito grandes são reduzidas ao tamanho de impressão.
- **Tabela em grade no editor**; colar de uma planilha preenche a grade. Juntar células fica para depois.
- **Dedicatória, epígrafe e agradecimentos** entram nesta fase.
- **Campos novos opcionais:** Disciplina e Data de entrega. Na APA, "Orientador" aparece como "Professor".
- **Natureza do trabalho (folha de rosto):** o Apud monta a frase pelo tipo, disciplina, curso e instituição; se a pessoa editar, vale o texto dela.
- Divisão em 6 partes aprovada; a parte 6 foi pulada em 22/11/2026.
- **Testes (22/11/2026):** o Claude testa tudo o que consegue e pede ao Francisco só o que não dá para testar daqui (instalador no Windows, fontes do Windows, "Salvar como", impressão).

## Decisões de arquitetura (Claude, aprovadas com a divisão)
- **Elementos antes do texto** ficam numa área "Abertura do trabalho" no topo do editor, separados dos blocos do texto, na ordem da norma. Capa, folha de rosto, página de título e sumário são cartões (clicar leva às Configurações); resumos, dedicatória, epígrafe e agradecimentos são escritos ali. Cada elemento ocupa a própria folha; o texto começa na folha seguinte. Arquivos antigos abrem com tudo desligado, e o PDF sai igual.
- **Pela regra "vale a norma":** capa sem instituição começa pelo autor, sem aviso (NBR 14724: instituição opcional); nota de rodapé permitida na APA, sem aviso (a APA 7 aceita notas de conteúdo).

## Decisões técnicas da parte 1
- .apud versão 4: documento com "dados", "abertura", "blocos", "referencias" e "imagens" (base64, código único por imagem). Versões 1 a 3 abrem com dados vazios e abertura desligada; só são regravadas quando o trabalho muda.
- Nota de rodapé e textos da abertura: só texto com negrito, itálico e sobrescrito (sem citação "@"). Pode ser ampliado depois sem mudar os arquivos.
- "Elaborado pelo próprio autor" é uma caixa (fontePropria) na figura e na tabela; a fonte escrita fica guardada.
- Figura com imagem que sumiu do arquivo é aceita; o Apud avisa na figura.
- Tabela sempre retangular, com as primeiras linhas como cabeçalho.
- textosDosBlocos (src/documento/modelo.ts) percorre todo o texto na ordem de leitura; quem precisa olhar o texto inteiro usa essa função.
- Um arquivo real na versão 3 fica em src/arquivos/exemplos/artigo-versao-3.apud, para os testes de leitura.

## Decisões técnicas da parte 2
- Perfis na revisão 7 (ABNT e APA); o perfil de exemplo herda da revisão 7.
- Citação longa: o Apud move o ponto final para onde a norma manda (ABNT depois da chamada; APA antes), mesmo que a pessoa tenha escrito de outro jeito.
- Fonte da figura na APA vai dentro da "Nota."; "Elaborado pelo próprio autor" só aparece na ABNT.
- Regras que a norma não fixa entram como padrão da faculdade (espaço em volta da citação longa e da figura, figura no meio da página, corpo da tabela em espaço simples na ABNT).
- Imagens chegam ao motor do Typst como arquivos em /imagens/<n>-<código>.<ext>.
- Limitação: "continua/continuação/conclusão" do IBGE em tabela que passa de página ainda não saem (o cabeçalho se repete).

## Decisões técnicas da parte 3
- Barra "/" e botões do topo: Citação longa (troca o tipo do bloco), Figura, Tabela e Nota de rodapé (inserem; precisam de pergunta ou do estado do editor, por isso a barra só apaga o "/" e chama a tela).
- Imagem: o código é o SHA-256 do conteúdo (16 dígitos), igual ao do script de prova. PNG, JPEG e WebP maiores que o tamanho de impressão (1890 x 2600 px, 300 dpi) são reduzidos; GIF e SVG ficam como estão.
- As imagens ficam na tela do trabalho (fora do editor), como as referências. Só as usadas por alguma figura vão para o arquivo; a imagem de uma figura apagada fica na memória até fechar o trabalho, para o "desfazer" funcionar.
- Largura da figura: sem escolha = tamanho da imagem (até a largura do texto); 100% = largura toda do texto (valor guardado de verdade); 10 a 100 aceitos.
- Número da nota: contado pelo navegador (CSS) na ordem do texto; nada de número guardado.
- Colar da planilha: dentro da tabela preenche a grade (cria linhas e colunas que faltarem); num parágrafo vazio, cria a tabela, se o texto copiado veio de planilha (traz uma tabela em HTML). O tratamento da colagem tem prioridade 1000 para passar antes do colar da tabela do ProseMirror.
- Aviso de citação curta (src/citacoes/limite.ts): só para citação direta com o trecho entre aspas ao lado da citação. ABNT: estimativa de 85 caracteres por linha (diz "cerca de"). APA: conta palavras (40 ou mais). Citação dentro do bloco Citação longa não avisa.

## Decisões técnicas da parte 4
- Perfis na revisão 8 (ABNT e APA); o perfil de exemplo herda da revisão 8. Regras novas da faculdade (a norma não fixa): destaque do título na capa e na folha de rosto (negrito), rótulos "Orientador(a):" e "Professor(a):" (trabalho de disciplina), recuo do resumo e das palavras-chave, rótulo das palavras-chave em negrito, 1 linha em branco antes delas, pontilhado no sumário. APA: forma das palavras-chave (itálico, recuo, vírgulas, sem ponto) e 1 linha em branco depois do título na página de título.
- Ordem e escolha dos elementos, natureza, rótulos por idioma e data por extenso: src/conversor/abertura.ts (funções puras). A forma na página: typst.ts (aberturaParaTypst).
- Um elemento só sai se o perfil tem a regra dele. A APA não tem capa, folha de rosto, dedicatória, epígrafe, agradecimentos nem sumário: ficam guardados, não saem (vale a norma). A ABNT não tem página de título.
- Contagem (ABNT): a capa não conta (counter(page).update(1) depois dela); o número aparece da marca <apud-texto> em diante. APA: conta e mostra desde a página de título. Sem abertura, o código sai igual ao de antes.
- Rótulos do Apud (RESUMO, ABSTRACT, RESUMEN...) em maiúsculas na ABNT (títulos sem número com o destaque do nível 1); as letras do texto da pessoa continuam como ela escreveu. Rótulos de português e inglês vêm do perfil; espanhol, francês, italiano e alemão, de abertura.ts.
- Sumário: outline do Typst; número + espaço até a largura do número mais longo (sem caixa, para ficar na mesma linha de base), linhas seguintes do título sob a primeira letra, destaque do nível.
- Na capa, o curso sai embaixo da instituição. Na APA, o subtítulo faz parte do título (negrito nos dois); na ABNT, só o título em negrito.
- Versão sem identificação: autores e orientador/professor não saem.
- APA: o título se repete no começo do texto, menos quando o primeiro título do texto já é ele.
- Documento de prova: a abertura fica em perfis/prova/abertura.json.
- Limitações: cabeçalho com título curto e nota do autor (APA profissional) esperam esses dados.

## Decisões técnicas da parte 5
- **Assistente (Novo trabalho), 3 passos:** tipo e norma; dados (título e um autor obrigatórios; ano já vem preenchido; curso, instituição e cidade opcionais); resumo e palavras-chave (dá para pular). Nada é criado antes do último passo. O nome do arquivo é o título.
- **Elementos que ligam sozinhos** (src/telas/trabalho.ts, aberturaPadrao): ABNT com capa e folha de rosto em disciplina, estágio e TCC; sumário também em estágio e TCC; artigo sem nenhum. APA com página de título em todos os tipos. Só liga o que a norma tem. É ponto de partida: a pessoa muda nas Configurações.
- **Configurações do trabalho** (janela com 4 abas): Trabalho (tipo, norma, idioma), Dados (todos os campos, inclusive disciplina, data de entrega e natureza), Elementos (liga e desliga os elementos e a versão sem identificação), Escolhas do autor. O botão fica no topo, ao lado da norma.
- **Escolhas do autor** saíram da gaveta de Referências para a aba das Configurações; a gaveta tem só o botão "Escolhas do autor…" que abre a aba.
- **Abertura do trabalho** (topo do editor, recolhível): cartões de capa, folha de rosto, página de título e sumário (só os que a norma tem, mais os que estão ligados sem a norma ter, com o aviso "não sai no PDF"); dedicatória, epígrafe (com autoria) e agradecimentos; resumos, um por idioma (português, inglês, espanhol, francês, italiano, alemão), com título no idioma e palavras-chave separadas por ponto e vírgula. O resumo é um parágrafo só.
- Elemento que a norma não tem pode ser ligado e fica guardado, com aviso (vale a norma).
- Os textos da abertura usam um editorzinho com negrito, itálico e sobrescrito (src/editor/CampoDeParagrafos.tsx); a conversão ida e volta está em src/editor/campo.ts.
- Ao gravar, os dados passam por limparDados (sem espaços sobrando, sem autor em branco, sem campo vazio); na tela ficam como a pessoa digitou.
- Quais elementos cada norma tem vem do perfil: existeNaNorma passou de typst.ts para abertura.ts.
- Idioma do trabalho: só português do Brasil por enquanto (só o resumo tem outros idiomas).

## Fica de fora
Listas de figuras e tabelas, apêndices, anexos (versão 2); frente e verso; referência cruzada automática ("ver Figura 3"); bloco de abertura da faculdade; juntar células da tabela.
