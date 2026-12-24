# A conferência mais rápida

Modelo: **Opus**. Feita em 24/12/2026, sobre o `main` com a R15i. Só os testes, as receitas do GitHub e as regras: nenhuma linha do programa mudou.

O Francisco disse que o que mais incomoda é a demora. Ele viu as medidas e escolheu os três cortes. Nenhum teste saiu: só a repetição.

## Para onde ia o tempo (23 e 24/12/2026)
| O quê | Quanto |
| --- | --- |
| O `conferir-tudo` na conversa, antes do PR | 7 a 8 minutos por vez, e de novo se algo falhasse |
| Os mesmos testes no GitHub | 8 a 11 minutos, 9 em cada 10 deles num passo só |
| Montar o programa e as provas no Windows | 7 a 8 minutos por volta; na R15f foram cinco voltas |

## O que mudou
- **Antes do PR, `npm run conferir`:** monta o programa, confere os modelos e os tipos e roda só os testes ligados aos arquivos que mudaram. O `conferir-tudo` continua existindo, para quando vale a pena ver tudo antes. Os dois gravam a mesma marca, que o gancho do computador lê.
- **No GitHub, o check "Testes" em pedaços:** os testes do código em três partes ao mesmo tempo, e o resto ao lado. O sinal "testes", que a trava do `main` exige, só fica verde se todos passaram. Ele ganhou a montagem da interface e a conferência de que os testes não mudaram nenhum arquivo do repositório, que antes só o `conferir-tudo` fazia.
- **No Windows, as provas separadas da montagem:** montar uma vez, e as três provas ao mesmo tempo, cada uma no seu computador. Se só mudou uma prova ou um documento, o programa volta pronto, sem montar de novo. No `main`, nunca: o que se publica é sempre montado na hora (um teste confere).
- **Os envios a uma branch sem PR não rodam mais os testes:** com o PR aberto, eles rodavam duas vezes, iguais.
- **Um teste instável corrigido:** o da janela "Exportar obras" esperava um tempo fixo e falhou com o computador ocupado. Agora espera o que tem de acontecer.
- **A prova do pop-up acertada:** ela gravava 500 ms depois de soltar o cartão aberto, mas ele começa a encolher aos 400 ms quando o mouse já saiu, e está certo. Agora a gravação acaba aos 350 ms.

## A trava do `main`
Já estava ligada: nada entra sem o sinal "testes" verde, nem por um administrador. O gancho `.claude/hooks/antes-do-pr.mjs` não dispara nas conversas da nuvem (conferido de novo em 24/12/2026).

## O limite conhecido
O `npm run conferir` acha os testes pelos arquivos que se ligam no código. Um teste que lê um arquivo do disco (um CSS, um modelo, um documento) pode ficar de fora dele e só falhar no GitHub, antes do merge.
