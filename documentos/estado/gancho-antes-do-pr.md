# Estado: o gancho que barra o PR sem os testes (entre a 5f-3 e a 5f-4)

Modelo: **Sonnet** (configuração e script; nenhum código do programa mudou).

## O pedido do Francisco (05/12/2026)
A regra "rodar os passos antes do PR" dependia de o Claude lembrar. Agora ela é automática: um comando único que roda tudo e um gancho que só deixa abrir o PR depois dele.

## O que entrou
- **`npm run conferir-tudo`** (`scripts/conferir-tudo.mjs`, em Node, sem bash, para funcionar também no Windows): roda os 7 passos do `CLAUDE.md` na ordem (build, modelos, testes, Rust, prova, PDF de exemplo, artigos) e **para no primeiro que falhar**. Se todos passam, grava `.conferir-tudo-ok` (no `.gitignore`) com o commit testado. Antes de rodar apaga a marca velha; se houver mudanças sem commit, nem começa (a marca diria uma coisa que não é verdade); se os testes deixarem arquivos soltos no repositório, não grava a marca.
- **O gancho** (`.claude/settings.json` + `.claude/hooks/antes-do-pr.mjs`): antes de qualquer comando de terminal do Claude (Bash ou PowerShell, que é o terminal do Claude no Windows), olha se o comando abre um PR (`gh pr create` ou `gh api repos/…/pulls` com POST). Se abrir, **bloqueia** quando a marca não existe, é de outro commit, está ilegível ou há mudanças sem commit, com a mensagem "PR bloqueado: rode npm run conferir-tudo antes de abrir o PR" e o motivo. Qualquer comando que não seja abrir PR passa direto; o gancho **não roda teste nenhum** (os testes só rodam quando o Claude roda o `conferir-tudo`).
- **Falha fechada:** se o gancho der erro ao julgar um `gh pr create`, ele bloqueia em vez de deixar passar; e o `settings.json` usa `"onFailure": "block"` (se o próprio script quebrar, a chamada é barrada). Esse campo pede o Claude Code 2.1.295 ou mais novo (documentação oficial dos ganchos).
- **`CLAUDE.md`:** a lista dos 7 comandos saiu; entrou "rode `npm run conferir-tudo`" e a explicação do gancho. A lista mora só no script.
- **Teste novo** (`scripts/conferir-tudo.test.ts`, 22 casos): roda o gancho de verdade num repositório git de mentira (sem marca, marca de outro commit, mudança sem commit, arquivo novo solto, marca ilegível, liberado, git ilegível, as formas de escrever o comando, Bash e PowerShell); confere o `settings.json`; e confere que a lista do `conferir-tudo` cobre tudo o que o check "Testes" do GitHub roda (se alguém mudar um e esquecer o outro, o teste falha).

## Escolhas que o Claude tomou
- **Qual comando o gancho pega:** o Claude abre PR pelo terminal, com o `gh`. Nas sessões na nuvem o `gh pr create` é **recusado** (o GitHub GraphQL é bloqueado; a própria mensagem de erro manda usar a API), então o comando que o Claude usa de fato ali é `gh api repos/<dono>/<repo>/pulls` com POST. No Claude Code do computador é o `gh pr create`. O gancho pega os dois. Listar PRs, ver um PR, comentar, marcar como pronto etc. passam (o teste cobre). Não há ferramenta de GitHub à parte neste ambiente.
- **Não usei o filtro `if` do gancho:** ele é "melhor esforço" (a documentação diz isso) e podia deixar escapar formas como `gh --repo x pr create`. O script faz o filtro, e é ele que decide.
- **Falar de "gh pr create" não bloqueia:** só conta quando é o começo de um comando (depois de `&&`, `;`, `|`, linha nova, `$(`, `bash -c`). Mensagem de commit ou `echo` com essas palavras passa.

- **Os dois .apud de `testes/artigos/`** (escolha do Francisco, 05/12/2026): não se apagam e não há exceção. O `npm run artigos` regrava esses arquivos, mas com eles já na versão do formato de hoje (a 33 neste PR; antes estavam na 24) a rodada não muda nada. Quando a versão do formato subir, eles são regravados, o `conferir-tudo` **para sem gravar a marca** e pede para commitar os regravados (o gancho barra o PR enquanto houver mudança sem commit). O primeiro PR a subir a versão do formato é o que commita os `.apud` novos.

## O que NÃO cobre (limites conhecidos)
- Abrir o PR por outro caminho: o site do GitHub, um `curl` direto à API, ou uma ferramenta de GitHub ligada ao Claude no futuro. Se isso passar a ser usado, o gancho precisa de mais uma regra.
- O gancho não impede de criar a marca à mão (o `CLAUDE.md` proíbe). Ele impede o esquecimento, não a má-fé.
- O check "Testes" do GitHub continua como estava e continua sendo a conferência final no PR.

## O que foi testado
- Os 22 testes novos (os do `conferir-tudo` rodam o script de verdade numa cópia, com passos de mentira, inclusive o caso de os testes regravarem um `.apud`); os testes quebrados de propósito (gancho sem a checagem de mudanças, gancho desligado) falham como deveriam.
- **Os ganchos não disparam no ambiente de nuvem do Claude** (sessão `remote`): foi testado um gancho inofensivo, na pasta do repositório e na pasta onde a sessão começou, e nenhum rodou. Por isso o gancho foi exercitado enviando a ele, à mão, o mesmo JSON que o Claude Code envia (como a documentação manda testar), e o `conferir-tudo` foi rodado de verdade. O gancho vale no Claude Code do computador do Francisco.
- `npm run conferir-tudo` inteiro, até gravar a marca.

## O que o Francisco confere no Windows (Claude Code no computador)
- Abrir o Claude Code na pasta do Apud, aceitar a confiança na pasta, e digitar `/hooks`: deve aparecer um gancho em `PreToolUse` com `Bash|PowerShell`.
- Pedir ao Claude para abrir um PR de teste sem rodar o `conferir-tudo`: ele deve ser barrado com a frase acima.
- Rodar `npm run conferir-tudo` no Windows (passos longos: o Rust e o build) e ver se grava `.conferir-tudo-ok` na pasta do Apud.
