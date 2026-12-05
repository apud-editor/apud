# Documentos do Apud

As regras de trabalho estão no `CLAUDE.md`, na raiz do repositório. Esta pasta guarda o resto, separado pelo que cada documento faz.

## O que orienta o trabalho
| Documento | O que é | Quem atualiza |
| --- | --- | --- |
| `plano-v2.md` | A ordem da V2, as decisões e o andamento de cada parte | Cada PR, na linha da parte |
| `pendencias.md` | Só o que está aberto, agrupado pela parte em que vai ser feito | Cada PR: tira o que resolveu, põe o que deixou |
| `estado/` | O registro de cada parte desde a 5f-1a, um arquivo por PR: as escolhas do Francisco, o que entrou, o que foi testado, o que ele confere no Windows e o que ficou | Cada PR, o seu |
| `prompts/` | O prompt da parte em andamento e os das próximas (hoje, o da 5f) | Quem escreve o pedido da próxima parte. Quando a parte termina, o prompt vai para `historico/` |

## Consulta
`consulta/` reúne os estudos e as referências que as partes leem quando o prompt ou o plano mandam. **Não mandam no trabalho:** quando discordam do código ou do plano, valem o código e o plano. São eles:
- **o visual:** o guia do protótipo (`v2-prototipo-guia.md`), a identidade visual (`v2-identidade-visual.md`), a marca nova, kit v2 (`v2-marca-revisao.md`, que vale sobre os outros dois na marca), e as referências de UX (`v2-ux-referencias.md`);
- **as decisões e as normas:** as decisões 1 a 23 (`v2-decisoes.md`), a paridade entre as normas (`v2-paridade-entre-as-normas.md`) e o manual da Univali, decisão 38 (`v2-manual-univali.md`);
- **as ideias e as comparações:** as ideias adotadas, decisão 37 (`v2-ideias-do-fastformat.md`), os tipos de obra (`v2-tipos-de-obra-5f.md`), as notas do Francisco no uso (`v2-notas-do-francisco-02-12.md`), a comparação com outros programas (`v2-concorrentes.md`) e os estudos por dentro do FastFormat, do Mettzer, do Zotero, do Overleaf com o abnTeX2 e dos editores de Typst;
- **as provas:** a do Word (`prova-v2-word.md`) e a do motor de referências (`prova-v2-motor-referencias.md`).

Estes documentos foram copiados do Projeto do Claude sem mudar o texto. Podem trazer números e estados velhos; o número atual está no código (ver o `CLAUDE.md`).

## Histórico
`historico/` é só registro e não orienta o trabalho (ver `historico/LEIA-ME.md`): os prompts e os registros das partes já feitas, a porta de entrada antiga do Projeto (`instrucoes-de-trabalho.md`), a lista de pendências como estava antes da arrumação e as pendências resolvidas.

## Os nomes antigos
Os documentos antigos citam outros como `claude/<nome>.md`, que era o nome deles no Projeto do Claude. Desde a arrumação de 05/12/2026, o mesmo `<nome>.md` está numa destas pastas: `consulta/`, `prompts/` ou `historico/`. No Projeto ficam só a porta de entrada curta, que manda ler o `CLAUDE.md`, e os links dos artefatos.

## No fim de cada PR
O registro da parte em `estado/`, a linha da parte no plano e as pendências. Tudo no mesmo PR do código.
