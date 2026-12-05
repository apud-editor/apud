# Prova da V2: o motor de referências (30/11/2026, Opus)

**Pergunta:** qual processador de CSL monta a lista de referências do Apud **fora do Typst**, com a mesma forma de hoje, e com quais ressalvas?

**Esta prova não mudou nada no Apud.** Os scripts são descartáveis e ficaram fora do repositório (`/home/claude/provas/ref` no ambiente do Claude). Os estilos e os termos vieram dos repositórios do CSL no GitHub (`citation-style-language/styles` e `locales`, de 30/11/2026).

## A recomendação, em linguagem simples
**O citeproc-js**, o processador do Zotero, é o melhor motor para o Apud. **Escolhido pelo Francisco em 30/11/2026, pela licença CPAL** (ver "A licença").
- Com os estilos do Apud, ele monta as listas dos três trabalhos de teste **iguais às de hoje** (143 de 145 referências; nas outras 2, só as aspas retas viram aspas tipográficas). Para isso bastam três ajustes pequenos nos nossos estilos e um no acabamento.
- Com os estilos reais do Zotero, que são a razão do caminho 2, ele é muito mais correto que o hayagriva:
  - **3% das referências com algum defeito visível,** quase sempre culpa do próprio estilo, contra 20% no hayagriva;
  - a ordem com acentos e números certa;
  - as letras (2020a, 2020b) na ordem que a ABNT 6023:2025 pede.
- Ele roda dentro do worker do navegador, como o motor de PDF.
- É o mesmo motor que o Zotero e o Mendeley usam, então os estilos que a pessoa importar saem como saem no Zotero.

**O preço:** a licença pede que o Apud mostre, toda vez que abre, uma linha de crédito ao citeproc-js. Ele também é mais lento (até meio segundo para preparar o estilo da APA, uma vez por sessão).

**O plano B, se a licença não servir:** o **hayagriva** (licença MIT, sem condição). Com os nossos estilos, ele monta exatamente o que o Apud monta hoje, porque é o mesmo motor que o Typst usa por dentro. Mas com estilos importados ele erra muito mais, e a promessa dos "10 mil estilos" fica fraca.

## As 10 perguntas
| # | Pergunta | citeproc-js (2.4.63 do npm; motor 1.4.61) | hayagriva (0.9.1, o do Typst do Apud; e 0.10.1, a mais nova) |
| --- | --- | --- | --- |
| 1 | **Sai igual ao que o Apud monta hoje?** (145 referências: TCC em ABNT e em APA, artigo da UNIVALI, artigo da revista) | **127 de 145** com os estilos e os dados de hoje. As 18 diferenças estão explicadas uma a uma (lista abaixo). Com 3 ajustes nos estilos e 1 no acabamento: **143 iguais e 2 com aspas tipográficas.** | **0.9.1: 145 de 145**, porque é o mesmo motor que o Typst usa hoje. **0.10.1: 136 de 145**: atualizar o hayagriva (ou o Typst) muda a lista do Apud. |
| 2 | **A licença serve?** | **Serve, pela CPAL** (escolha do Francisco, 30/11/2026). Licença dupla, CPAL-1.0 ou AGPL-3.0, à escolha de quem usa. Ver a seção "A licença". | **Serve.** MIT ou Apache-2.0, como o Typst; só pede guardar o aviso de licença. |
| 3 | **Tamanho e velocidade** | **Tamanho:** 967 KB, ou 194 KB compactados, mais os termos (27 KB o pt-BR; 1,9 MB os 63 idiomas). **Velocidade:** ler o estilo leva 9 ms na ABNT e 449 ms na APA, uma vez por sessão. Montar a lista: 51 ms com 30 obras e 168 ms com 200 (ABNT); 86 ms e 508 ms (APA). **Roda no worker do navegador** (JavaScript puro). | **Tamanho:** cerca de 2,0 MB compilado, sem os estilos embutidos (3,1 MB com eles). **Velocidade:** 2 ms com 30 obras e 14 ms com 200 (ABNT); 14 ms e 105 ms (APA). **Só do lado Rust** do Tauri, ou num WebAssembly próprio que esta prova não conseguiu montar no ambiente; o Typst já tem um hayagriva dentro, mas não o expõe para montar a lista como texto. |
| 4 | **Quantas opções do módulo G funcionam por cima de um estilo importado** (sem a pessoa editar o estilo)? | **Todas as testadas funcionam** (tabela "Opções por cima" abaixo): et al., prenomes, "e" ou "&", sobrenome em maiúsculas, nome abreviado da revista e as palavras. Testado em 4 estilos reais: ABNT do repositório, ABNT da UFRGS, APA do repositório e APA da Faculdade de Psicologia da Universidade do Porto. A sexta opção da decisão 10, **as maiúsculas nos títulos, não foi testada** (ver abaixo). | **Todas, menos uma:** o nome abreviado da revista não funciona, porque o hayagriva não lê o nome curto (`container-title-short`) do CSL-JSON. |
| 5 | **Os termos em pt-BR estão completos?** | **Sim:** meses, "Disponível em", "acesso em", "em", "org.", "ed.", "trad.", "s.d.", "s.l.", "s.e.", "ibidem", "p.", "v.", "n.", "cap.", "par.". | **Sim, os mesmos termos**, numa versão um pouco mais velha ("disponível em" com minúscula). |
| 6 | **Notas e numérico** | **Notas:** a forma completa na primeira vez, a curta depois e o "Ibid." quando a mesma obra se repete em seguida, certos nos 3 estilos de notas testados. **Numérico** (Vancouver): ordem de aparição certa. **Renumera aos poucos:** uma citação nova no começo devolve só as citações que mudaram de número, o que é bom para o editor ao vivo. | **Notas:** a mesma lógica certa, mas a pontuação quebra no estilo de notas da ABNT ("SILVA, João Pedro, ; **…**; ,"). **Numérico:** certo; para renumerar, monta tudo de novo (rápido). |
| 7 | **MLA, Chicago (notas e autor-data) e Vancouver saem bem?** | **Sim,** em português ("organizado por", "Disponível em", "Em"), com a citação no texto de cada norma. O Chicago notas tira da bibliografia as postagens de rede social, como o manual recomenda. **Confirma a decisão 16.** | **Quase:** o MLA e o Chicago têm 2 defeitos em 78 referências, e o Vancouver 10 (0.9.1) ou 2 (0.10.1). O Chicago não tira as postagens da bibliografia. |
| 8 | **O que aceita como dados, e como casa com o formato do Apud?** | **CSL-JSON**, o formato do próprio Zotero (exportar e importar sem tradução). O conversor do Apud para CSL-JSON foi escrito na prova; o que se perde nas duas direções está na seção "Dados" abaixo. | O formato dele (YAML) e também **CSL-JSON**, mas não lê a data escrita como texto ("[201-?]"), nem o nome curto da revista. |
| 9 | **A citação no texto num estilo importado** | **Faz,** e no caso comum da APA fica igual ao motor do Apud em **21 de 25** chamadas, tanto com o estilo do Apud quanto com o do repositório. As diferenças são justamente o que o CSL não sabe dizer (abaixo). **Recomendação para a 5a:** a primeira solução da decisão 17. | Faz, com a mesma lógica; não foi o foco. |
| 10 | **A ordem e as letras (2020a, 2020b); "só esta"** | **Certas**, desde que o estilo tenha o título como chave depois do autor (a regra da ABNT 6023:2025). Os acentos ("Ávila") e os números ("Lei nº 9.979" antes de "12.384") saem certos sem nenhuma conta do Apud. **"Só esta" (decisão 15):** o processador devolve o código de cada referência da lista; o Apud move a referência por cima, depois de montar. | **Erra sem as contas do Apud:** põe "Ávila" no fim da lista, "12.384" antes de "9.979" e as letras na ordem das citações, e não na da lista. É por isso que o Apud tem hoje a chave de ordem escondida no campo `note`. "Só esta": também por cima. |

## Defeitos visíveis com estilos reais
Os dois processadores montaram 11 estilos reais do repositório, com as obras do TCC (27) e do artigo da revista (51) convertidas direto do formato do Apud. Um script contou as referências com defeito que qualquer pessoa veria:
- rótulo sem nada depois ("Disponível em: Acesso em:");
- pontuação dobrada;
- negrito mal fechado;
- "<" ou ">" sem par;
- palavras coladas;
- "15º de maio".

| Estilo | citeproc-js | hayagriva 0.9.1 |
| --- | --- | --- |
| ABNT (repositório) | 0 de 78 | 29 de 78 |
| ABNT UFRGS | 21 de 78 | 55 de 78 |
| APA (repositório) | 0 de 78 | 0 de 78 |
| APA, Psicologia da U. do Porto | 0 de 78 | 2 de 78 |
| ABNT notas | 0 de 78 | 40 de 78 |
| ABNT numérico | 3 de 78 | 29 de 78 |
| Vancouver (NLM) | 1 de 78 | 10 de 78 |
| IEEE | 1 de 78 | 1 de 78 |
| MLA | 0 de 78 | 2 de 78 |
| Chicago autor-data | 0 de 78 | 2 de 78 |
| Chicago notas | 0 de 60 | 0 de 78 |
| **Total** | **26 de 840 (3%)** | **170 de 858 (20%)** |

- **Os defeitos do citeproc-js** quase todos vêm do estilo. Por exemplo, o ponto depois de um título que termina em "!" ("…juntos!**." na UFRGS), que o acabamento do Apud já tira; ou "BrasíliaPresidência" no estilo numérico da ABNT.
- **Os do hayagriva** são dele:
  - grupos vazios que aparecem ("tradução:. ed.", "Disponível em: Acesso em:");
  - o "<" que some antes do endereço;
  - o "º" no dia;
  - a pontuação das notas.
- **O hayagriva 0.10.1** cai para 137 de 858 (16%).
- **O Chicago notas** tem menos itens no citeproc-js porque o estilo tira da bibliografia as postagens de rede social.

**Uma conclusão de bônus:** os estilos da ABNT do repositório são bem mais fracos que o do Apud. O padrão, por exemplo, não põe o ponto final, tira o endereço dos artigos e escreve "15 maio. 2025". **A ABNT continua com o estilo do Apud.** Os estilos importados servem para as revistas e para as universidades que têm o seu. O da UFRGS, no citeproc-js, sai muito perto do nosso.

## Pergunta 1: as diferenças, uma por uma (citeproc-js com os estilos do Apud)
| Diferença | Quantas | De quem é | O que fazer na 5a |
| --- | --- | --- | --- |
| O "º" de "nº" vira um "o" sobrescrito | 7 | Do processador (ele troca os indicadores ordinais por sobrescrito) | Acabamento do Apud: voltar para "º" e "ª" |
| Aspas retas do título viram aspas tipográficas (“ ”) | 2 | Do processador (usa as aspas do idioma) | Aceitar (é a forma tipográfica certa) ou voltar no acabamento: **escolha pequena, fica para a 5a** |
| Ordem: a chave escondida no campo `note`, feita para a comparação letra a letra do hayagriva, sai diferente | 8 | **Do estilo do Apud** (o atalho) | Tirar a chave `note` e pôr o título como chave depois do autor na ABNT. O processador ordena acentos e números sozinho |
| Editor no lugar do autor sai com iniciais quando a revista pede os prenomes por extenso | 1 | Do processador (não passa a opção `initialize` para o editor que substitui o autor) | No estilo: escrever o nome completo também no editor que substitui |
| Partícula "de" antes do sobrenome ("de FREITAS") | (era minha) | Da minha tradução dos dados, corrigida na própria prova | O conversor da 5a põe a partícula no campo certo (`dropping-particle`) |

## Pergunta 4: opções por cima de um estilo importado
O Apud muda o arquivo do estilo por programa, na hora de usar; a pessoa não edita nada. Cada célula diz se a opção funcionou no citeproc-js e no hayagriva. "Já era" quer dizer que o estilo já fazia aquilo; "não se aplica", que o estilo não usa aquela parte.

| Opção (decisão 10) | ABNT repositório | ABNT UFRGS | APA repositório | APA U. do Porto |
| --- | --- | --- | --- | --- |
| et al. a partir de 3 | já era / sim | já era / sim | sim / sim | sim / sim |
| sem et al. | sim / sim | sim / sim | já era / sim | já era / sim |
| prenomes só com iniciais | sim / sim | sim / sim | já era / sim | sim / sim |
| prenomes por extenso | já era / sim | já era / sim | sim / sim | já era / sim |
| "e" entre os dois últimos | sim / sim | sim / sim | sim / sim | sim / sim |
| "&" entre os dois últimos | sim / sim | sim / sim | já era / sim | já era / sim |
| sobrenome em maiúsculas | já era / sim | já era / sim | sim / sim | sim / sim |
| nome abreviado da revista | sim / não | sim / não | sim / não | sim / não |
| palavras "Disponível em", "Acesso em" | sim / sim | sim / sim | não se aplica | sim / sim |
| palavra "In" | sim / sim | sim / sim | já era / sim | já era / sim |
| mês abreviado | sim / sim | sim / sim | não se aplica (a APA usa o mês por extenso; trocar o termo longo funciona) | não se aplica |

**Como cada uma é feita:**
- **et al., prenomes e "e" ou "&":** atributos dos nomes, mudados na raiz do estilo, na citação, na lista e em cada nome. Para a APA sair "et al.", o Apud também desliga a forma "primeiro … último" dela (`et-al-use-last`).
- **Sobrenome em maiúsculas:** uma peça `name-part` em cada nome.
- **Revista abreviada:** o estilo passa a pedir a forma curta do nome da revista, e o dado vem do campo da referência (decisão 30).
- **Palavras:** um bloco de termos do pt-BR dentro do estilo, que vale mais que o arquivo de termos. Só funciona quando o estilo usa o termo. Se o estilo escreve a palavra direto ("Disponível em:" como texto fixo), a mudança não pega; nos quatro estilos testados, todos usam o termo.
- **Maiúsculas nos títulos (não testada):** no CSL, o estilo só muda a caixa dos títulos em inglês, e cada estilo faz isso do seu jeito. O caminho seguro continua o da decisão 13: corrigir a caixa do título uma vez, no cadastro. A 5c testa se tirar o "title case" de um estilo importado, por cima, funciona.

**Só nos estilos do Apud (as marcas, decisão 10):** mudar a ordem das peças (o ano no fim), a forma de cada tipo de obra e o destaque do subtítulo. Não há como fazer isso por cima de um estilo qualquer, porque cada estilo é um programa diferente.

## Pergunta 8: os dados (CSL-JSON e o formato do Apud)
O conversor da prova leva os 10 tipos do Apud para os tipos do CSL:

| Tipo no Apud | Tipo no CSL |
| --- | --- |
| livro | book |
| capítulo | chapter |
| artigo | article-journal |
| site | webpage |
| lei | legislation |
| tese | thesis |
| relatório | report |
| evento | paper-conference |
| notícia | article-newspaper |
| rede social | post |

**Do Apud para o CSL-JSON (exportar), o que se perde ou fica improvisado:**
- **o perfil (@) da rede social:** não há campo;
- **a ementa da lei:** vai em `abstract`, que os estilos não mostram;
- **o número da edição do evento** ("20.º seminário"): não há campo;
- **a data incerta da ABNT** ("[201-?]"): vai como texto, sem um ano para ordenar (o hayagriva nem a lê);
- **a cidade da revista:** vai em `publisher-place`, que quase nenhum estilo de revista mostra;
- **o tipo do trabalho e o grau da tese:** viram um texto só ("Tese (Doutorado em …)");
- **a instituição com subordinação** ("Brasil. Ministério da Saúde"): vai como um nome só; as partes da decisão 23 não têm campo;
- **as notas (elementos complementares):** vão em `note`, que muitos estilos não mostram.

**Do CSL-JSON para o Apud (importar do Zotero), o que não tem lugar no Apud:**
- **tipos:** filme, entrevista, conjunto de dados, programa, mapa, patente, verbete, resenha, entre outros;
- **papéis:** tradutor, diretor, ilustrador, entrevistador;
- **campos:**
  - ISBN, ISSN, resumo, idioma, palavras-chave, PMID;
  - data original, nome curto do título e da revista;
  - série de livros (`collection-title`, em livro) e número de volumes.

  A 5f decide quais desses entram no formato do Apud (o .apud muda de versão) e quais se guardam à parte, sem forma, para não se perderem ao exportar de volta.

**Uma conta que fica mais simples:** com o citeproc-js, parte do que `src/citacoes/preparar.ts` faz para o hayagriva deixa de ser preciso. Exemplos: a chave de ordem sem acentos, os números com zeros à esquerda e as letras 2020a e 2020b. O resto (subtítulo sem destaque, evento, tese, lei) continua, porque é a forma da ABNT nos nossos estilos.

## Pergunta 9: a citação no texto (decisão 17)
No caso comum da APA, o processador e o motor do Apud dão o mesmo texto em 21 de 25 chamadas. As 4 diferenças:
- **"Dias e Lopes (2025)":** o motor do Apud põe "e" na citação narrativa e "&" entre parênteses. O CSL não sabe a diferença e põe "&" nas duas.
- **"(Lei nº 10.216, 2001)":** o motor usa o título curto da lei; o processador escreve o título inteiro.
- **"(Souza, 2020a, 2020b)":** o motor junta os anos do mesmo autor; o estilo do processador escreve "2020a; 2020b".
- **"local. 7":** o rótulo de localizador próprio do Apud não existe no CSL e virou "Seção 7".

Na revista de Psicologia Política, a distância é maior (43 de 72 com a APA do repositório). A revista pede regras próprias, como todos os autores na primeira citação ("Monzelli, Navarro, & Cagnin"), que o modelo do Apud já cumpre e a APA pura não.

**Recomendação para a 5a (decisão 17): a primeira solução.**
- **Num estilo importado, a citação no texto vem do processador**, porque é ele que sabe a forma daquela revista: numérica, notas, autor-página do MLA, autor e data do Chicago. O Apud só acrescenta o que é dele: apud, "grifo nosso", "tradução nossa", fala de participante e o localizador digitado (decisão 24).
- **Nos modelos do Apud, continua o motor do Apud,** que já faz melhor o que o CSL não sabe.
- **A segunda solução** (o Apud ler do estilo os valores das próprias regras) não funciona: um estilo CSL é um pequeno programa, e não uma lista de valores que se possa ler.

## A licença (decisão do Francisco)
**Decidido em 30/11/2026: o citeproc-js entra pela CPAL-1.0**, com o crédito na tela de início (decisão 9 de claude/v2-modelos-configuraveis.md). A licença do próprio Apud continua livre para o Francisco escolher depois.

O Claude não é advogado; isto é o que os textos das licenças dizem.
- **citeproc-js:** licença dupla, e quem usa escolhe uma das duas.
  - **CPAL-1.0:** o Apud pode ter a licença que quiser, inclusive fechada. Em troca, tem de cumprir três condições:
    1. **Crédito na tela toda vez que o programa abre**, em lugar de destaque (por exemplo, a tela de início). O crédito que o autor pede é: "(c) Frank Bennett", a frase "citeproc-js implements the Citation Style Language" e o endereço citationstyles.org.
    2. **O código do citeproc-js** (não o do Apud) fica disponível com a licença dele. Sem modificação, basta apontar para o repositório público.
    3. **Na nuvem, vale o mesmo:** usar pela internet conta como distribuir.
  - **AGPL-3.0:** sem crédito na tela, mas o **Apud inteiro** teria de ser código aberto com essa licença, inclusive a versão na nuvem.
- **hayagriva:** MIT ou Apache-2.0. Basta guardar o aviso de licença, como já se faz com o Typst.
- **Os estilos e os termos do CSL** (de qualquer processador): CC BY-SA 3.0. Os estilos do Apud já são derivados deles e já levam essa licença. Um estilo que a pessoa importa continua com a licença dele.
- **Observação:** o repositório do Apud ainda não declara licença. A escolha entre CPAL e AGPL depende do que o Francisco quer para o Apud (aberto ou fechado, nuvem paga ou não).
- **Manutenção:** o pacote do npm é de abril de 2023. O Zotero traz o citeproc-js do repositório dele no GitHub, e há uma versão em TypeScript mantida em 2026 (citeproc-ts, da Fidus Writer), com a mesma licença.

## O que isso muda no plano
- **5a (motor fora do Typst):**
  - **Processador:** o citeproc-js, ou o hayagriva no plano B.
  - **Dados:** o conversor do Apud para CSL-JSON substitui `src/citacoes/hayagriva.ts`.
  - **Estilos do Apud:** três ajustes (sem a chave `note`, o título como chave na ABNT e o nome completo do editor que substitui o autor).
  - **Acabamento:** "º" e "?." no fim.
  - **O Typst recebe a lista pronta,** como blocos de texto.
  - **A 5a pode ser feita em dois passos seguros.** Primeiro, trocar o motor com os mesmos dados preparados (a prova mostra 143 iguais). Depois, simplificar `preparar.ts`.
  - **Uma escolha pequena fica para a 5a:** aceitar as aspas tipográficas nos títulos (2 referências do gabarito mudam) ou voltar às retas.
  - **O motor roda no worker,** e o estilo fica pronto durante a sessão (a APA leva meio segundo para ficar pronta).
- **4a e 4b (estilo importado):**
  - **O modelo guarda o estilo e a lista de mudanças por cima,** e o Apud aplica as mudanças ao carregar.
  - **Os estilos dependentes do Zotero** (8.004 dos cerca de 10,9 mil) só apontam para um estilo "pai". O Apud precisa do pai junto, guardado no arquivo de modelo ou no catálogo.
  - **O catálogo dentro do Apud cabe:** todos os estilos ocupam 6,7 MB compactados, e 41 são em pt-BR. A decisão sobre o catálogo, que a 4b ia tomar depois desta prova, pode ser "sim, embutido".
- **5c (opções):**
  - **A decisão 10 se confirma em cinco das seis opções** (et al., prenomes, "e" ou "&", nome abreviado da revista e palavras), e o sobrenome em maiúsculas também funciona. O nome abreviado precisa do campo na referência (decisão 30). As maiúsculas nos títulos ficam para a 5c testar, com a decisão 13 como caminho seguro.
  - **As formas da ABNT** ("*In*", "[*s. n.*]", "[*S. l.*]") continuam nos nossos estilos, porque o locale pt-BR traz "em", "s.e." e "s.l.".
- **5f (trazer e levar referências):**
  - **O CSL-JSON é o formato do processador e do Zotero,** então importar e exportar CSL-JSON não precisa de tradução.
  - **BibTeX e RIS** precisam de um conversor; a biblioteca citation-js, de licença MIT, é a candidata natural, a conferir na 5f.
  - **As perdas listadas acima** são o ponto de partida da 5f.
- **Sistemas numérico e de notas: encolhe bastante.** A numeração, a renumeração, a forma completa e a curta e o "Ibid." vêm do processador. Sobram para o Apud as telas e o que é dele (apud, grifo, expressões latinas que o estilo não tiver).
- **5d ("só esta" e edição à mão):** por cima do processador, pelo código de cada referência.
- **MLA, Chicago, Vancouver e IEEE (decisão 16):** confirmado. Entram como modelo mais estilo, sem código novo para a lista.
- **A ordem das partes não muda.** A 5a continua depois da 3m e antes da 4a.

## Riscos que sobram
- **A licença,** que está com o Francisco.
- **A velocidade da APA** no citeproc-js: meio segundo para ficar pronta, e até meio segundo para 200 obras. Para a Prévia ao vivo, a 5a monta de novo só o que mudou; o processador sabe fazer isso.
- **A qualidade de cada estilo importado** varia, como a ABNT do repositório mostrou. Num estilo importado, o caso raro se resolve escrevendo à mão (5d). Vale um aviso ao importar ("este estilo vem da revista; confira o resultado").
- **O citeproc-js do npm é antigo.** A 5a escolhe entre o pacote, o código do GitHub ou o citeproc-ts.

**Plano B (decisão 14): não há bloqueio sério.** Existe processador com licença livre (o hayagriva), e a ABNT sai certa nos dois. A única pendência é a escolha da licença.
