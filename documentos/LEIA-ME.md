# Documentos do Apud

As regras de trabalho estão no `CLAUDE.md`, na raiz do repositório. Esta pasta guarda os documentos públicos do projeto.

## O que orienta o trabalho
| Documento | O que é | Quem atualiza |
| --- | --- | --- |
| `plano-v2.md` | A ordem da V2, as decisões e o andamento de cada parte | Cada PR, na linha da parte |
| `pendencias.md` | Só o que está aberto, agrupado pela parte em que vai ser feito | Cada PR: tira o que resolveu, põe o que deixou |
| `pendencias-resolvidas.md` | As pendências resolvidas (registro) | Cada PR que resolve uma pendência a acrescenta no fim |
| `estado/` | O registro de cada parte desde a 5f-1a, um arquivo por PR: as escolhas do Francisco, o que entrou, o que foi testado, o que ele confere no Windows e o que ficou | Cada PR, o seu |
| `revisao/` | A revisão do motor da R0b (10/12/2026), em dois relatórios de sessões independentes, só lendo e rodando: `revisao-do-motor-A.md` e `revisao-do-motor-B.md`. Os códigos (A-D1, B-M5, A-S1…) são os que as pendências do grupo "R0c" citam | Ninguém: é registro. O que foi corrigido sai das pendências da R0c |
| `revisao-final/` | A revisão final da etapa 7 (19/12/2026): um relatório por metade do app (`R7a-escrita.md`, a escrita; `R7b-organizar-obras-codigo.md`, o resto), com os problemas por peso, o que funciona bem e o que não foi visto daqui; as fotos que eles citam ficam em `fotos/<parte>/` | A R7c, que junta as revisões numa lista só |
| `diagnostico/` | O diagnóstico da UX, a etapa 2 da reforma (R2, desde 13/12/2026), só olhando e medindo: um relatório por parte (`R2a-comecar-escrever-citar-abertura.md`, `R2b-configurar-obras-exportar-organizar.md`), com as fotos em `diagnostico/fotos/<parte>/`, e, da R2c, **o mapa** (`mapa.md`: os dois relatórios, as notas do Francisco e a passada no Windows num retrato só, com as causas comuns, o peso proposto, a linha de base das tarefas e as perguntas para a etapa 3) e **o inventário das peças** (`pecas.md`: toda janela, janelinha, menu, barra, coluna, cartão e aviso numa tabela, a base do sistema de design). A etapa 3 parte do mapa; os códigos dele (M-1 a M-77) levam aos dos relatórios (R2a-1, R2b-A3…), aos da passada no Windows (W-1…) e às notas (N1…). Os problemas não entram nas pendências | Ninguém: é registro. A etapa 3 parte dele |

## Guias de consulta (`consulta/`)
Leia quando o prompt ou o plano mandarem. **Não mandam no trabalho:** quando discordam do código ou do plano, valem o código e o plano. Foram copiados do Projeto do Claude sem mudar o texto, então podem trazer números e estados velhos (o número atual está no código; ver o `CLAUDE.md`) e citar outros documentos como `claude/<nome>.md`, o nome que tinham lá.
- **A reforma de UX e UI:** o documento aprovado pelo Francisco em 10/12/2026 (`reforma-ux-ui.md`): por que reformar, as nove regras da costura, as etapas (da R0a à aplicação tela por tela) e as percepções de 10/12/2026. É o documento da decisão 39, na atualização de 10/12/2026. O desenho das etapas ficou no original, no claude.ai. **As decisões da etapa 3** (a estrutura nova, desenhada em cinco quadros no Design e aprovada em 14/12/2026) estão em `reforma-decisoes-ux.md`: os endereços dos quadros, as decisões por assunto (de quem é cada uma e por quê), o que veio de cada referência, o destino de cada item do mapa (M-1 a M-77), a conta das tarefas, as partes de código que mexem no motor ou no formato (R3g-1 a R3g-4) e as perguntas que ficaram para o código. Os quadros tomam o lugar do protótipo como guia da estrutura.
- **A ficha do visual:** `sistema-de-design.md` (etapa 5, feita em 15/12/2026): os nomes das cores dos dois temas, a escala (letra, cantos, alturas de botão, espaços, sombras), o movimento, as regras de cada peça comum e as seis peças que a R5a desenhou. O `src/tema/tema.css` segue as seções 2 e 3 dela, e um teste (`src/tema/sistema-de-design.test.ts`) confere os dois.
- **O visual:** **as decisões da etapa 4 da reforma** (a direção visual, escolhida em sete partes de desenho e aprovada em 14 e 15/12/2026) estão em `reforma-decisoes-visual.md`: os endereços dos três quadros, a direção, a letra, os ícones, a tabela de cores dos dois temas, as medidas, as decisões por assunto, "Os sinais", M-75/M-76/M-28 e o que fica para as etapas 5 e 6. Os dois desenhos do vazio estão em `reforma-visual/`. Este documento e os três quadros tomam o lugar do protótipo como guia do visual. O guia do protótipo (`v2-prototipo-guia.md`), a identidade visual (`v2-identidade-visual.md`) e a marca, kit v2 (`v2-marca-revisao.md`) ficam como registro do visual anterior à reforma (cada um com uma nota do que a etapa 4 mudou); as referências de UX (`v2-ux-referencias.md`) e a revisão de usabilidade da 17a (`v2-revisao-de-usabilidade.md`, com as fotos em `consulta/revisao/`) continuam valendo.
- **As decisões e as normas:** as decisões 1 a 23 (`v2-decisoes.md`), a paridade entre as normas (`v2-paridade-entre-as-normas.md`), o manual da Univali, decisão 38 (`v2-manual-univali.md`), e os tipos de obra (`v2-tipos-de-obra-5f.md`).
- **As provas:** a do Word (`prova-v2-word.md`) e a do motor de referências (`prova-v2-motor-referencias.md`).

## O repositório privado apud-editor/apud-documentos
O que é do trabalho interno fica fora deste repositório público, em apud-editor/apud-documentos (privado). Os documentos daqui o citam como `apud-documentos/…`.
- `prompts/`: o prompt da parte em andamento e os das próximas; os prompts novos são escritos lá. A sessão não lê esse repositório: o Francisco cola o prompt da parte na conversa.
- `consulta/`: as comparações com outros programas (`v2-concorrentes.md` e os estudos "-por-dentro" do Mettzer, do Zotero, do Overleaf com o abnTeX2 e dos editores de Typst), as ideias adotadas na decisão 37 (`v2-ideias-do-fastformat.md`, `v2-fastformat-o-que-se-altera.md`) e as notas do Francisco no uso (`v2-notas-do-francisco-02-12.md`). Só importam quando o prompt ou o plano citarem; então o Francisco cola o trecho.
- `historico/`: os prompts e os registros das partes de antes da 5f, a porta de entrada antiga do Projeto e a lista de pendências como estava antes de 05/12/2026. Só registro: não orienta o trabalho.

## Os nomes antigos
Um documento antigo que cita `claude/<nome>.md` fala de um documento do Projeto do Claude. Desde a arrumação de 05/12/2026, o mesmo `<nome>.md` está em `consulta/`, aqui, ou no apud-documentos. No Projeto ficam só a porta de entrada curta, que manda ler o `CLAUDE.md`, e os links dos artefatos.

## No fim de cada PR
O registro da parte em `estado/`, a linha da parte no plano e as pendências. Tudo no mesmo PR do código.
