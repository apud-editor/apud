# Apud Editor

O Apud Editor é um editor de texto acadêmico em que você escreve o conteúdo e a ferramenta aplica a norma (ABNT ou APA) sozinha.

**Estado atual:** versão 2 em construção. Cada trabalho é um arquivo .apud que leva uma cópia do modelo (Em branco, ABNT, APA ou um modelo da pessoa, de uma faculdade ou de uma revista), e as obras citadas ficam também na biblioteca da pessoa. O andamento de cada parte está em `documentos/plano-v2.md`.

Os números que mudam a cada parte não ficam neste arquivo. Para saber o atual, veja no código:

| O quê | Onde |
| --- | --- |
| Versão do arquivo .apud | `VERSAO_DO_ARQUIVO` em `src/arquivos/formato.ts` (e `VERSAO_DO_FORMATO` em `src/documento/modelo.ts`) |
| Versão da biblioteca | `VERSAO_DA_BIBLIOTECA` em `src/biblioteca/arquivo.ts` |
| Versão do arquivo de modelo (`.apudmodelo`) | `VERSAO_DO_ARQUIVO_DE_MODELO` em `src/modelos/arquivo-de-modelo.ts` |
| Revisão de cada modelo | a linha `revisão:` em `modelos/*.txt` |
| Tipos de obra | `TIPOS_DE_REFERENCIA` em `src/documento/referencias.ts` |

As regras de trabalho para quem programa (inclusive o Claude) estão em `CLAUDE.md`, e o guia dos documentos, em `documentos/LEIA-ME.md`.

## Como o projeto é organizado

| Pasta ou arquivo | O que é |
| --- | --- |
| `src/` | A interface (o que aparece na janela), feita com React e TypeScript |
| `src-tauri/` | O programa de computador em volta da interface, feito com Tauri (Rust) |
| `src-tauri/tauri.conf.json` | Nome, versão, tamanho da janela e opções do instalador |
| `src-tauri/icons/` | Ícones do programa |
| `.github/workflows/` | Receitas do GitHub: rodar os testes, montar e publicar o instalador de Windows e liberar uma versão. Guia em `documentos/consulta/atualizacoes.md` |
| `modelos/` | Modelos de norma (Em branco, ABNT e APA), o exemplo de uma faculdade e os estilos de citação. Guia em `modelos/LEIA-ME.md` |
| `testes/` | Documento de prova (`testes/prova`), com os gabaritos, e os artigos de teste (`testes/artigos`) |
| `src/documento/` | O modelo do documento: como o Apud guarda um trabalho (blocos com significado, sem formatação) |
| `src/conversor/` | O conversor: junta o texto com o modelo da norma e escreve o código Typst; e o motor Typst, que monta a prévia e o PDF |
| `public/fontes/` | Fontes Liberation, de reserva, com as mesmas medidas da Times New Roman e da Arial (licença na mesma pasta) |
| `src/arquivos/` | O formato do arquivo .apud (texto JSON legível), o salvamento automático e a ponte com o disco |
| `src/telas/` | As telas: o painel com a lista de trabalhos e a tela do trabalho |
| `src-tauri/arquivos/` | Gravação segura dos arquivos no disco (Rust), com testes próprios: `cargo test` nesta pasta |
| `src/atualizacao/` e `src-tauri/atualizacao/` | A atualização do programa: procurar, avisar, gravar tudo e instalar; as regras do que é recusado (Rust, com testes próprios) |
| `src/editor/` | O editor de texto (TipTap): blocos aceitos, barra "/", colagem sem formatação e a tela |
| `src/modelos/` | Os modelos: a árvore de elementos, a leitura e a conferência dos arquivos de modelo (mensagens em português), as heranças e a cópia do modelo no .apud |
| `src/perfis/` | O que as citações ainda leem na forma da versão 1 (esquema das regras e ajuste do estilo CSL), até a etapa 5 |
| `src/citacoes/` | O motor de citações (prepara as referências e monta as chamadas) e a lógica de citar mais leve: a janela por seções, a janelinha sob a citação, o ";" para outra obra e o localizador digitado depois da citação |
| `src/biblioteca/`, `src/referencias/` e `src/trazer/` | A biblioteca de obras da pessoa, o cadastro das obras (formulário, DOI, ISBN) e trazer e levar referências (CSL-JSON, BibTeX, RIS) |
| `CLAUDE.md` | As regras de trabalho do projeto |
| `documentos/` | O plano da V2, as pendências, o registro de cada parte e os guias de consulta. Guia em `documentos/LEIA-ME.md` |
| `scripts/` | Comandos de conferência: `npm run conferir-modelos`, `npm run codigo`, `npm run prova` e `npm run artigos` |

## Como baixar

Baixe o [instalador para Windows](https://github.com/apud-editor/apud/releases/latest/download/Apud-Editor-instalador.exe) e execute. (O endereço passa a funcionar com a primeira versão liberada.) Depois de instalado, o programa avisa quando há uma versão nova e se atualiza com um clique.

As versões de teste ficam na aba **Releases**, com o nome "Apud Editor (teste N)". Para recebê-las no programa, ligue Preferências › Atualizações › "Receber versões de teste".

O Windows vai mostrar "O Windows protegeu o computador", porque o programa ainda não tem o certificado pago que o Windows reconhece.
Clique em **Mais informações** e depois em **Executar assim mesmo**.

## Para quem for programar

```
npm install        # instala as dependências
npm run dev        # abre a interface no navegador (modo de prévia)
npm run tauri dev  # abre o programa de computador (precisa de Rust instalado)
npm run build      # confere e compila a interface
npm test           # testes (modelos, gabarito do código, documento de prova, editor, arquivos)
cargo test --manifest-path src-tauri/arquivos/Cargo.toml  # testes da gravação dos arquivos
cargo test --manifest-path src-tauri/atualizacao/Cargo.toml  # testes das regras da atualização
npm run conferir-modelos  # confere os modelos da pasta modelos/
npm run codigo     # código Typst da prova e dos artigos, comparado com o gabarito
npm run prova      # documento de prova no Typst, comparado com os gabaritos
npm run artigos    # artigos de teste reais: .apud, PDF e comparação com o original
npm run exemplo-pdf  # PDF de um texto de exemplo em ABNT (testes/prova/saida/)
npm run catalogo -- <pasta>  # gera de novo o catálogo de estilos do Zotero (public/catalogo/), a cada versão do Apud;
                             # <pasta> é um clone de github.com/citation-style-language/styles
```

## Licença

O código do Apud é livre, pela licença MIT (arquivo `LICENSE`). As peças de outros que vão no programa mantêm a licença delas: o citeproc-js (CPAL 1.0), o Typst e o typst.ts (Apache 2.0), as fontes (SIL Open Font License, com a licença na pasta `public/fontes/`) e os estilos e os termos do CSL (CC BY-SA 3.0). A lista completa, com o texto de cada licença, está na janela "Sobre o Apud Editor".
