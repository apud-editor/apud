# O `CLAUDE.md` enxuto

Modelo: **Opus**. Feita em 24/12/2026, sobre o `main` com o PR 288. Só documentos e um comentário de teste: nenhuma linha do programa mudou.

O Francisco pediu o arquivo perto da metade, sem perder nenhuma regra. Ele foi de 2.744 para umas 1.850 palavras, já com as três regras novas; menos do que isso custaria uma regra.

## Para onde foi cada coisa
| O que era | Onde está |
| --- | --- |
| As peças, as variáveis e as medidas com nome, a `data-dica`, a área de clique, as esperas, a moldura que não rola, os ícones, a marca e a conferência no Chrome | A ficha, `documentos/consulta/sistema-de-design.md`, seção 8 |
| As exceções do nome "Apud Editor" | A ficha, "A voz dos textos" |
| O que há em cada pasta do repositório privado | `documentos/LEIA-ME.md`, onde já estava |
| O arquivo de cada número de versão | Um comando que acha todas as constantes `VERSAO_…` |
| Como o gancho funciona por dentro | Uma frase; o resto está em `documentos/estado/gancho-antes-do-pr.md` |

## As três regras novas (Francisco, 24/12/2026)
Combinar em quatro linhas antes de desenhar; parar de desenhar depois de duas rodadas sem escolha; um revisor de fora, uma rodada só, nas partes de risco.

## O que mudou de sentido, por decisões que o arquivo ainda não tinha
- **O merge** (24/12/2026): o Claude o faz sozinho, também quando a mudança mexe nos arquivos da pessoa, se os testes, as provas no Windows e a revisão passaram. O "sim" fica só para uma decisão grande que o Claude tomou sozinho, e é pedido antes de abrir o PR.
- **O Windows** (24/12/2026): a conferência é do Claude, no Windows do GitHub.
- **O modelo** (22/12/2026): o Claude pode trocar por um mais adequado sem perguntar, e conta. O arquivo ainda dizia que ele não trocava sozinho.
