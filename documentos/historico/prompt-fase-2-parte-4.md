Vamos fazer a **parte 4 da fase 2 do Apud: gaveta de referências, citação com "@" e escolhas do autor**. Siga o documento `claude/instrucoes-de-trabalho.md` do projeto:
- explique cada etapa em linguagem simples;
- diga no início qual modelo a etapa pede;
- só faça o merge depois do meu "sim", com os testes verdes.

Esta parte é quase toda tela, então **basta o Sonnet**. Se travar no motor de citações ou numa regra de norma, ou errar duas vezes na mesma coisa, me avise para eu passar para o Opus.

## Antes de qualquer código
1. Leia `claude/estado-do-projeto.md` no projeto, principalmente a seção "Fase 2 (Citações)": decisões do Francisco e decisões técnicas das partes 1 a 3.
2. Leia `claude/instrucoes-de-trabalho.md`.
3. Veja o protótipo aprovado (https://claude.ai/artifact/42CoyDbR2cHgdTyisQdLwq), arquivo `project/Main.dc.html`. Ele tem:
   - a gaveta lateral "Referências";
   - a janela do "@";
   - a citação em destaque azul.

   Não siga o protótipo em dois pontos:
   - no fim da estrutura, ele mostra "Referências, montada pelo Apud". Isso mudou: a lista agora é um bloco que eu ponho no texto, e já existe;
   - o campo do DOI fica para a parte 5.
4. Clone `apud-editor/apud` com a ferramenta de repositório e leia o código que você vai tocar:
   - **`src/documento/referencias.ts`:** o modelo das referências (10 tipos e os campos de cada um, no comentário de `Referencia`) e das citações (`Citacao`, `ObraCitada`, `Localizador`, `novoIdDeReferencia`).
   - **`src/arquivos/formato.ts`:** o .apud versão 3, com `conferirReferencia` e `conferirCitacao`. Use as duas para validar o que a tela monta.
   - **`src/citacoes/motor.ts`:** `criarMotor(doc, perfil)`, `montar(c)` e `pedacosComoTexto`, que já devolvem o texto da citação na norma e os avisos (`Aviso`). As regras de norma ficam todas lá e nos perfis. **Não escreva regra de norma na tela.**
   - **`src/editor/extensoes.ts`:**
     - o nó `citacao`, que hoje mostra "[citação]";
     - a `AparenciaDaNorma`, um objeto que avisa quando a norma muda; use-o como modelo para a citação também se atualizar;
     - a barra "/", feita com o Suggestion do TipTap, que serve de base para o "@";
     - `ColarSemFormatacao`.
   - **`src/editor/Editor.tsx` e `src/telas/TelaDoTrabalho.tsx`:** a tela do trabalho guarda as referências num ref (`referencias`) e monta o documento ao gravar (`lerDocumento`). A norma e os ajustes por norma também ficam lá (`perfilAtual`, `ajustes`, `lerNorma`, `trocarNorma`).
   - **`src/perfis/ajustes.ts`:** `regrasAjustaveis` e `ajustarParaTrabalho`. Em `src/perfis/norma.ts` está `normaDoTrabalho`, que aplica os ajustes e o CSL.

## O que a parte 4 entrega
- **Gaveta "Referências":** um botão na barra de ferramentas, ao lado de "Prévia", abre uma gaveta lateral, como no protótipo. Ela tem:
  - **Lista das fontes cadastradas**, com Editar e Apagar em cada uma, e busca por autor ou título.
  - **"Adicionar à mão":** um formulário por tipo, com os 10 tipos e os campos que cada tipo usa, conforme o comentário de `Referencia`.
    - Autores: uma ou mais pessoas (sobrenome e prenomes) ou uma instituição. A ordem dos autores pode ser mudada.
    - Datas: ano, mês e dia; data incerta ("[2019?]"); data de acesso.
    - O formulário só pede o que o tipo usa.
    - O código da referência vem de `novoIdDeReferencia`.
  - **Como cada referência aparece:** o ideal é a forma exata da norma, montada pelo mesmo motor da prévia (Typst no worker, `src/conversor/motor.ts`). Se o Typst do navegador não der um jeito simples de devolver só o texto da lista, mostre um resumo legível (autor, ano, título, tipo) e me pergunte antes de seguir.
  - **Apagar uma fonte citada no texto:** pede confirmação ("citada 3 vezes; as citações ficam marcadas como referência apagada").
- **Citação com "@":** digitar "@" abre a janela do protótipo:
  - busca por autor ou título;
  - Indireta ou Direta;
  - Página.

  Pelas decisões do Francisco, ela também tem:
  - **Autor no texto** (citação narrativa, "Silva (2019)");
  - **Várias obras** ("+ outra obra", cada uma com a sua página);
  - **Grifo** e **tradução**;
  - **Apud:** escrever a obra original ("Freud, 1915") e escolher a obra lida;
  - **Fala sem referência:** escrever quem fala.

  Mais detalhes:
  - O que a janela monta vira um nó `citacao` com o modelo de `Citacao`.
  - O botão "Citar @" da barra abre a mesma janela.
  - Clicar numa citação do texto abre a janela para editar ou remover.
- **A citação aparece na norma no editor:** em vez de "[citação]", o destaque azul mostra o texto que o motor monta, como "(Silva, 2019, p. 15)" ou "Lima, Costa e Reis (2018)".
  - O texto se atualiza quando eu mudo o texto, as referências ou a norma.
  - Ele depende da ordem do texto (primeira citação, letras 2020a, desempates), então monte todas as citações do documento de uma vez, depois de uma pausa curta, e não uma por uma.
- **Avisos ("monta e avisa", decisão do Francisco):**
  - **Na citação:** o destaque fica com outra cor e explica o problema ao passar o mouse, para referência apagada, citação direta sem página e obra sem data na ABNT. Os avisos vêm de `montar(c).avisos`.
  - **No texto:** um aviso quando há citações e falta o bloco "Lista de referências", e quando o bloco aparece mais de uma vez.
  - **Nada impede o PDF.**
- **"Escolhas do autor":** uma seção pequena na gaveta, só com as regras de situação "escolha" que mexem em citações e referências. As chaves começam com "citação", "referências" ou "autores". Exemplos:
  - prenomes por extenso ou abreviados;
  - todos os autores ou et al.;
  - destaque do título;
  - grifo nosso ou próprio;
  - as três opções de revista da APA.

  Mais detalhes:
  - Mostre as opções da norma atual. O padrão é o do perfil.
  - A escolha é gravada em `ajustes[norma]` no .apud.
  - A prévia e as citações se atualizam.
  - Use nomes e explicações curtas em português para cada regra.
- **Pendência da parte 1:** colar um trecho copiado do próprio Apud deve manter as citações. Hoje `ColarSemFormatacao` cola só o texto simples. Colar de fora, do Word ou do Docs, continua sem formatação.

## Fora desta parte
- Busca pelo DOI (Crossref) e a conferência com os dois artigos de teste ficam para a parte 5.
- Citação longa em bloco, notas, figuras e tabelas ficam para a fase 3.

## Decisões já tomadas (não reabrir)
- O Apud monta as citações com as regras do perfil, e o CSL só monta a lista. A tela nunca escreve regra de norma: ela usa o motor e os perfis.
- Tudo o que aparece no PDF tem uma correspondência no editor. As quebras de página e a lista de referências são blocos que eu ponho.
- O modelo do documento (`src/documento`) é do Apud e independente do TipTap. O .apud não pode perder nem corromper nada. Se precisar mudar o formato, a versão sobe e os arquivos antigos são convertidos, com testes.
- O editor nunca guarda as referências: elas ficam na tela do trabalho e entram no documento na hora de gravar.

## Como quero que você trabalhe
- **Antes de programar**, me mostre o plano da tela e pergunte, em múltipla escolha e em linguagem simples, o que depender de mim. Candidatos:
  - onde fica "Escolhas do autor": na gaveta ou numa janela;
  - a ordem dos tipos no formulário;
  - o atalho para abrir a gaveta;
  - o que fazer com o "@" digitado no meio de um e-mail ("ana@exemplo.org" não deve abrir a janela).
- **Um PR para a parte toda**, ou dois se ficar grande:
  - (a) gaveta, cadastro e escolhas do autor;
  - (b) "@", citação na norma no editor, avisos e colagem.
- **Cada PR vem com:**
  - o que mudou;
  - por quê;
  - as decisões tomadas;
  - **como eu testo**, passo a passo, no instalador que o GitHub gera em cada PR (aba Actions → Artifacts → `instalador-apud-pr-N`).
  - Mande também, se ajudar, um .apud de teste. O documento de prova fica em Checks → Testes → Artifacts → documento-de-prova.
- **Testes automáticos obrigatórios.** O ambiente de testes não tem navegador (sem jsdom), então ponha a lógica em funções puras e teste essas funções:
  - do formulário para a `Referencia`, validada por `conferirReferencia`, para os 10 tipos;
  - da janela do "@" para a `Citacao`, validada por `conferirCitacao`, para cada forma;
  - o texto de todas as citações de um documento na ordem certa, nas duas normas;
  - os avisos;
  - o que o colar mantém;
  - o editor aceita o que a tela insere: use `getSchema` e `Node.fromJSON`, como em `src/editor/editor.test.ts`.
- **Verificação:** rode `npm test`, `npm run conferir-perfis`, `npm run prova` e `npx vite build` antes de abrir o PR.
- **Merge:** faça só depois de perguntar e de eu responder "sim". Ao fim, atualize `claude/estado-do-projeto.md` no projeto.
- **Limites do ambiente que já conhecemos:**
  - o `gh` GraphQL está bloqueado; use `gh api` REST para os PRs;
  - não dá para apagar branches remotas;
  - o `cargo check` do Tauri não roda localmente; o GitHub compila no Windows.
