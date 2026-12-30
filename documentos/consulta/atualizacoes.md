# Como o programa se atualiza

Desde a R12c (22/12/2026). Este guia é para o Francisco (liberar uma versão, e o que fazer quando algo dá errado) e para quem mexer nas receitas do GitHub ou no código da atualização.

## Em poucas palavras
- Cada mudança que entra no `main` vira uma versão de teste, montada, assinada e publicada pelo GitHub, sem ninguém fazer nada.
- O programa instalado procura uma versão nova alguns segundos depois de abrir e, com ele aberto, uma vez por dia. Se achar, mostra "Há uma versão nova do Apud Editor", com o botão "Atualizar". Nada é baixado nem instalado sem o clique.
- Ao clicar: ele baixa, confere a assinatura, grava tudo, fecha, instala e abre de novo. Se algo não puder ser gravado, ele não instala e diz por quê.
- **Assinatura** é uma marca que só quem tem a chave secreta consegue pôr no instalador. O programa leva dentro dele a chave pública, que só serve para conferir. Um instalador sem a marca certa é recusado.

## Os dois canais
| Canal | Quem recebe | Quando chega |
| --- | --- | --- |
| **Teste** | Só o computador que tem o arquivo `receber-testes` (o do Francisco) | A cada mudança que entra no `main`, depois de os testes dela passarem no GitHub |
| **Normal** | Todas as outras pessoas | Só quando o Francisco libera uma versão pelo botão "Liberar versão" |

**Nenhuma tela liga o canal de teste** (decisão do Francisco, 21/12/2026): ninguém entra nele sem querer. O que liga é um arquivo vazio chamado `receber-testes`, na pasta de configuração do programa (no Windows, `%APPDATA%\app.apud.editor`). O programa olha se ele existe a cada procura, nunca o cria e não fala dele. Sem o arquivo, ou se ele não puder ser lido, vale o canal normal.

### Ligar o canal de teste num computador (uma vez só)
1. Feche o programa.
2. Abra o **Terminal** do Windows (menu Iniciar, escreva "terminal").
3. Cole esta linha e aperte Enter:

   ```
   New-Item "$env:APPDATA\app.apud.editor\receber-testes" -Force
   ```
4. Abra o programa. Em "Sobre o Apud Editor", ao lado da versão, aparece "Recebe versões de teste".

O arquivo continua lá depois de cada atualização. Para desligar, apague-o. Isso não traz uma versão antiga de volta: o programa fica como está até as pessoas receberem uma mais nova.

## O número da versão
`0.1.N`, em que N é o número da montagem no GitHub (o mesmo do "teste-N"). É o mesmo número no instalador, no Windows e na janela "Sobre". Ele é posto na hora de montar (`scripts/atualizacoes.ts versao`), sem mudar os arquivos do repositório. O programa nunca aceita um número menor ou igual ao dele.

## Liberar uma versão para todos
1. Teste a versão no seu computador. O número dela está em "Sobre o Apud Editor" (por exemplo, 0.1.612).
2. Abra https://github.com/apud-editor/apud/actions/workflows/liberar-versao.yml
3. Clique em **Run workflow**.
4. No campo, escreva só o número do teste (612). Vazio libera o último.
5. Clique no botão verde **Run workflow** e espere o ✓, cerca de um minuto.
6. Confira em https://github.com/apud-editor/apud/releases: a versão se chama "Apud Editor 0.1.612" e tem a etiqueta **Latest**.

O que as pessoas recebem é o mesmo instalador que você testou: o botão não monta nada. Ele confere os quatro arquivos e a assinatura antes. Se aparecer um ✗, abra a execução: a frase do erro está no alto, e nada foi liberado (a única exceção é um erro depois de "Liberei a 0.1.N", que quer dizer que a versão saiu, mas a última conferência não passou).

## Se uma versão com defeito foi liberada
Não dá para voltar: o programa nunca instala um número menor. O caminho é **corrigir e liberar a seguinte**:
1. Peça a correção ao Claude, como em qualquer mudança.
2. Quando ela entrar no `main`, atualize o seu programa e confira.
3. Libere o número novo, pelos passos de cima. Quem tem a versão com defeito recebe o aviso.

Não apague a versão com defeito antes de liberar a seguinte: sem ela, quem for baixar pela primeira vez não acha o instalador.

## Se a chave secreta se perder
Os programas já instalados não recebem mais nada, porque só aceitam a assinatura daquela chave. Eles continuam funcionando. O jeito é:
1. Criar outra chave (os passos estão na seção de baixo).
2. Pedir a todos que baixem e instalem à mão, uma vez, a versão com a chave nova.

Por isso a chave e a senha dela precisam de uma cópia guardada fora do GitHub: o GitHub não mostra de volta o que foi guardado lá.

## Se a chave secreta vazar
Quem tiver a chave e a senha pode assinar um instalador como se fosse nosso.
1. **Tire as duas do GitHub:** Settings › Environments › `atualizacoes`, e apague `TAURI_SIGNING_PRIVATE_KEY` e `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. A partir daí nada novo é publicado.
2. **Crie outra chave** no seu computador, com uma senha nova (`npm run tauri signer generate -- -w apud.key`), e guarde uma cópia. Nunca a cole numa conversa, nem para o Claude.
3. **Ponha as duas novas** no mesmo ambiente `atualizacoes`, com os mesmos nomes.
4. **Mande ao Claude só a chave pública** (o arquivo que termina em `.pub`). Ela vai no `src-tauri/tauri.conf.json`, em `plugins.updater.pubkey`.
5. **Peça a todos que baixem de novo** pelo site: os programas instalados só conhecem a chave antiga e não aceitam a nova.

## Por dentro
### No GitHub
- `.github/workflows/instalador-windows.yml` tem cinco trabalhos: **montar** (sem a chave), **esperar-os-testes** (só no `main`: espera o sinal "testes" do mesmo ponto; se ele não passar, nada se publica), **provas** (só no PR: cada prova abre, no seu computador com Windows e todas ao mesmo tempo, o que foi montado), **publicar** (só no `main`: assina e publica o "teste-N") e **canal** (faz o canal de teste apontar para a versão mais nova e confere, pela internet, o que o programa vai baixar).
- No PR, o programa montado fica guardado: se só mudou uma prova ou um documento, ele volta pronto, sem montar de novo. No `main` isso nunca acontece: o que se publica é sempre montado na hora. Um teste confere.
- Cada "teste-N" leva quatro arquivos: o instalador, a assinatura dele (`.sig`), o `latest.json` (diz a versão, o endereço e a assinatura) e o `Apud-Editor-instalador.exe`, o mesmo instalador com um nome que não muda, para o site.
- Os endereços que o programa consulta:
  - normal: `https://github.com/apud-editor/apud/releases/latest/download/latest.json` (antes da primeira versão liberada ele não existe, e o programa entende como "sem novidade");
  - teste: `https://github.com/apud-editor/apud/releases/download/canal-de-teste/latest.json`. O lançamento `canal-de-teste` só guarda esse arquivo: não apague e não baixe por ele.
- `.github/workflows/liberar-versao.yml` é o botão. As contas das duas receitas moram em `scripts/atualizacoes.ts`, com os testes ao lado.

### As regras de segurança das receitas
O teste `scripts/atualizacoes.test.ts` lê as receitas e barra quem as quebrar:
- a chave só aparece no passo que assina, dentro do trabalho "publicar", que usa o ambiente `atualizacoes`. Quem monta roda centenas de peças de outros e nunca a vê;
- nesse trabalho só entram ações do próprio GitHub e o `@tauri-apps/cli` do `package-lock.json`, sem rodar os scripts de instalação dele;
- toda receita começa só com permissão de ler; escrever, só nos trabalhos que publicam;
- só o `main` publica, e nenhuma receita usa `pull_request_target` (que daria os segredos a um PR de qualquer pessoa);
- a ação que não é do GitHub fica presa ao código exato dela (os 40 caracteres do commit), com a versão ao lado, num comentário;
- o que a pessoa escreve no campo do botão nunca é colado num comando.

### No programa
- `src-tauri/atualizacao/` (Rust): os dois endereços, o que é mais novo e o que é recusado, com testes que usam chaves de mentira. Quem confere o arquivo `receber-testes` é ele, a cada procura: a tela não manda canal nem endereço.
- `src-tauri/src/atualizacao.rs`: procurar, baixar, conferir e instalar, com o `tauri-plugin-updater`.
- `src/atualizacao/`: quando procurar, quando avisar e a ordem do que acontece no "Atualizar". `antes-de-fechar.ts` grava tudo pelo mesmo caminho do fechar.
- **Para ver as telas no navegador** (`npm run dev`): no console, `localStorage.setItem("apud:atualizacao-de-mentira", "nova")` e recarregar. Os outros casos: `em-dia`, `sem-internet` e `nao-confere`. Com ` recebe-testes` depois do caso (`"nova recebe-testes"`), o "Sobre" aparece como para quem recebe versões de teste.
