# Typst app por dentro: o editor do site, os modelos ABNT da comunidade e o que o Typst novo oferece ao Apud (02/12/2026)

Complementa claude/v2-concorrentes.md, claude/v2-fastformat-o-que-se-altera.md, claude/v2-mettzer-por-dentro.md, claude/v2-zotero-por-dentro.md e claude/v2-overleaf-abntex2-por-dentro.md. **O Francisco escolheu 3 das 4 ideias em 02/12/2026** (seção 6): viraram as ideias 38 a 40 de claude/v2-ideias-do-fastformat.md (decisão 37 de claude/v2-modelos-configuraveis.md).

**Por que olhar:** o Typst é o motor que o Apud usa escondido (pelo typst.ts, no navegador). O Typst app (typst.app) é o editor oficial, feito pela mesma empresa, e é o que mais se parece com o Overleaf, só que com o Typst. Interessa por dois lados: **o que o editor do site faz** (colaboração, modelos, revisão) e **o que o próprio Typst ganhou nas versões novas**, que pode facilitar ideias que já estão no plano.

**Como foi visto (02/12/2026):** pelas páginas públicas (preços, documentação, anúncios das versões 0.14 e 0.15, a galeria de pacotes "Typst Universe"), pela busca na web e pelo código do Apud (`package.json`, src/conversor/motor.ts, src/telas/acompanhar.ts). Sem conta no Typst app: não fez falta.

## Em cinco linhas
1. **O Apud está uma versão atrás do Typst.** Ele usa o typst.ts 0.7, que corresponde, pelo que se sabe, ao Typst 0.14 (outubro de 2025). O Typst 0.15 saiu em junho de 2026 (e o 0.15.1 em julho). Atualizar é trabalho técnico, com o gabarito para conferir que nada muda.
2. **O Typst já faz por dentro várias ideias do plano:** numeração de linhas, colunas, PDF como imagem (a capa em PDF, ideia 2), notas que recomeçam, e, desde a 0.14, **PDF acessível** (com marcas para leitores de tela) e **texto alternativo nas figuras**; desde a 0.12, **PDF/A**, o formato de arquivo de longo prazo que **alguns repositórios de universidades exigem** para teses e dissertações.
3. **O Typst app é um editor de código**, como o Overleaf, com a prévia ao lado. Faz colaboração em tempo real e links "só revisar" de graça, mas **os comentários e a ligação com o Zotero e o Mendeley são pagos** (Typst Pro, US$ 7,99 por mês, sem desconto de estudante). Não guarda versões anteriores nem funciona sem internet.
4. **Clicar na prévia leva ao trecho no código** (o Typst app faz isso desde o lançamento). O Apud faz o caminho contrário (a Prévia acompanha o cursor), mas não este.
5. **A ABNT no Typst Universe é igual à do Overleaf:** uns dez modelos, quase todos de uma universidade só e "não oficiais" (UFPR, UTFPR, UFSC, UEPG, UDESC, USP), feitos pela comunidade. Reforça o diferencial da herança dos modelos do Apud.

## 1. O Typst por dentro: em que versão o Apud está e o que mudou
- **O Apud:** typst.ts 0.7 (`@myriaddreamin/typst.ts`, o compilador e o renderizador, no `package.json`). As notas de outros projetos que usam o typst.ts indicam que a série 0.6.1 é o Typst 0.13 e que o Typst 0.14 pede o typst.ts mais novo, a 0.7: **o Apud está, muito provavelmente, no Typst 0.14.** A 3n-0 confere.
- **Typst 0.14 (outubro de 2025), o que interessa ao Apud:**
  - **PDF acessível por padrão:** o PDF sai com marcas (as "tags") que leitores de tela usam; o padrão PDF/UA-1 (acessibilidade) é opcional;
  - **texto alternativo** para figuras (`figure.alt`) e equações;
  - **todos os PDF/A** (1 a 4);
  - **PDF como imagem** (o PDF entra direto no PDF final): é o caminho da capa e da folha de rosto em PDF (ideia 2), e talvez simplifique a ficha catalográfica em PDF que o Apud já tem;
  - correções nas notas de rodapé, na hifenização e nas traduções de termos.
- **Typst 0.15 (junho de 2026):**
  - **várias listas de referências num documento** (por capítulo, por assunto): o Apud monta a lista com o citeproc-js, fora do Typst, então isso não muda a ideia 24 (lista por capítulo), mas confirma que o Typst põe cada lista onde for;
  - **PDF/A e PDF/UA juntos** (arquivo de longo prazo e acessível ao mesmo tempo; na 0.14, um só);
  - **fontes variáveis**, exportação em HTML com fórmulas em MathML (útil para as equações de depois da V2), diagnósticos melhores quando a página não se acerta;
  - **um guia de migração**: há mudanças que podem mexer em documentos antigos, por isso o gabarito do Apud é o que diz se a atualização é segura.
- **Recursos que já existiam e o plano usa:** numeração de linhas (ideia 4), colunas (ideia 36), notas que recomeçam (ideia 23), a nota de rodapé de verdade. **O índice remissivo (ideia 35) não é do Typst:** há pacotes da comunidade, ou o Apud monta sozinho, como monta o sumário.

## 2. O PDF/A e os repositórios das universidades
- **O que é:** uma forma de PDF feita para guardar por muitos anos (fontes embutidas, sem nada que dependa de fora, data e dados do documento preenchidos).
- **Quem pede:** alguns repositórios institucionais exigem a tese ou a dissertação em PDF/A. A UFPA pede a entrega "no formato PDF/A"; a UFU e a UFMG têm tutoriais só para converter o arquivo do Word ou do LibreOffice para PDF/A. Hoje a pessoa sai do Apud com o PDF comum e precisa converter em outro programa.
- **No Apud:** o PDF sai de `motor.pdf()` (src/conversor/motor.ts) sem escolher padrão. O Typst gera PDF/A sozinho; o que falta é a escolha na hora de exportar (e conferir se o typst.ts deixa passar a escolha, e que o trabalho tem a data que o PDF/A pede).

## 3. O Typst app (typst.app)
- **O editor:** o código Typst de um lado e a prévia do outro, atualizada enquanto se digita; autocompletar, ajuda para corrigir erros, **clicar na prévia para ir ao trecho do código**.
- **Grátis:** criar e editar projetos; compartilhar por link (só ler, ler e escrever, ou **só revisar**); os pacotes e modelos da comunidade; **converter arquivos de LaTeX, Word, Markdown e OpenDocument** para Typst; exportar em PDF, PNG, SVG e HTML; 200 MB e 100 arquivos por projeto.
- **Typst Pro (US$ 7,99 por mês; sem desconto de estudante):** **os comentários de revisão**, modelos e pacotes privados, Git com GitHub e GitLab, **a ligação com o Zotero e o Mendeley**, convidar por e-mail, modo de apresentação, 2 GB. Basta o dono do projeto ter o Pro para os colaboradores usarem.
- **O que não tem (segundo sites de comparação):** histórico de versões e uso sem internet.
- **Outros jeitos:** licença para a empresa instalar no próprio servidor; um editor colaborativo livre feito pela comunidade (Collabst, AGPL).

## 4. A ABNT no Typst Universe
Uns dez pacotes e modelos: **abntyp** (pacote ABNT geral), **abntly** (NBR 14724, 6023, 6024, 6027, 6028 e 10520), **quati-abnt** (artigo e trabalho acadêmico), **min-article** (artigo), e modelos de uma universidade só, quase todos "não oficiais": UFPR, UTFPR, UFSC, UEPG, UDESC e o PPgSI da USP (este, um porte do abnTeX2). É a mesma situação do Overleaf (claude/v2-overleaf-abntex2-por-dentro.md): cada universidade, uma cópia; o que o Apud resolve com a herança dos modelos e o `.apudmodelo`.

## 5. O que isso confirma no Apud
- **O Typst foi a escolha certa de motor:** o que o plano pede (colunas, linhas numeradas, PDF como imagem, notas, acessibilidade, PDF/A) o Typst já faz; o Apud só precisa ligar as regras do modelo a esses recursos.
- **A herança dos modelos** contra as cópias por universidade.
- **O Apud no computador**, sem internet e com o histórico guardado de graça (lição 10 de claude/v2-concorrentes.md), contra o editor do site, que não tem uma coisa nem outra.
- **A importação de outros formatos** (item 16): o Typst app converte LaTeX, Word, Markdown e OpenDocument, o que mostra que a pessoa espera trazer o texto pronto. O Apud deixou o .tex para depois (decisão 34); continua sendo uma escolha razoável, mas é bom saber que o concorrente direto do motor faz.

## 6. As ideias e o que o Francisco escolheu (02/12/2026)

| Proposta | Escolha | No plano |
|---|---|---|
| **T1.** Exportar em PDF/A, para o repositório da universidade (com o PDF/UA junto, no Typst 0.15) | **adotada** | ideia 38, etapa 6 (a janela de exportar); em aberto: só na exportação ou também como valor de um modelo |
| **T2.** Texto alternativo nas figuras (acessibilidade) | fora | — |
| **T3.** Clicar na Prévia leva ao trecho no editor | **adotada** | ideia 39, Polimento |
| **T4.** Atualizar o Typst do Apud (0.14 para 0.15) antes da 3n | **adotada** | ideia 40, 3n-0 |

O detalhe de cada ideia adotada (o que falta, o que muda, e o modelo, Sonnet ou Opus) está na Parte 6 de claude/v2-ideias-do-fastformat.md.

**Para depois da V2 (só anotado):** o link "só revisar" do Typst app e os comentários são o modelo para a revisão do orientador, quando a nuvem vier.
