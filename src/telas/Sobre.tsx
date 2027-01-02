// O crédito do citeproc-js e a janela "Sobre o Apud" (parte 5a).
//
// O citeproc-js (o processador de CSL do Zotero, que monta a lista de
// referências) entra no Apud pela licença CPAL-1.0, escolhida pelo Francisco em
// 30/11/2026 (decisão 9). A CPAL pede, toda vez que o programa abre, o crédito
// do autor original em lugar visível, nunca menos visível que outros créditos:
// ele fica na tela de abertura (TelaDeAbertura.tsx; 25/12/2026). A janela "Sobre"
// diz onde está o código do citeproc-js e traz a licença; abre pelas Preferências
// e pelo menu Ajuda.
//
// Os endereços abrem o navegador (17b): no programa, pelo plugin "opener" do
// Tauri; na prévia do navegador, numa aba nova.

import { Botao } from "../pecas/Botao";
import { Janela } from "../pecas/Janela";
import { avisar } from "../pecas/Aviso";
import { abrirNoNavegadorDoSistema } from "../janela/abrir-endereco";
import { Logo } from "../marca/Marca";
import { atualizadorDoPrograma } from "../atualizacao";
import type { Atualizador } from "../atualizacao/atualizador";
import { RecebeTestes, SituacaoDaAtualizacao } from "./SituacaoDaAtualizacao";
import fonteDoCatalogo from "../citacoes/catalogo-fonte.json";
import cpal from "../licencas/citeproc-js-CPAL-1.0.txt?raw";
import avisoDoCiteproc from "../licencas/citeproc-js-LICENSE.txt?raw";
import licencaDoPdfjs from "../licencas/pdfjs-LICENSE-Apache-2.0.txt?raw";
import licencasDosIcones from "../pecas/LICENCAS-DOS-ICONES.txt?raw";

/** O crédito que a CPAL pede (Exhibit B do citeproc-js), sem tradução: é o texto do autor. */
export const CREDITO_DO_CITEPROC = "(c) Frank Bennett · citeproc-js implements the Citation Style Language · citationstyles.org";

/** Onde está o código do citeproc-js que o Apud usa (sem modificação). */
export const CODIGO_DO_CITEPROC = "https://github.com/Juris-M/citeproc-js";

/** O que o Apud usa de outros, com a licença de cada um. */
export const PECAS_DE_OUTROS: Array<{ nome: string; papel: string; licenca: string; endereco: string }> = [
  { nome: "citeproc-js", papel: "monta a lista de referências", licenca: "CPAL-1.0 (código sem modificação)", endereco: CODIGO_DO_CITEPROC },
  { nome: "Estilos e termos do CSL", papel: "a forma das referências e as palavras em cada idioma", licenca: "CC BY-SA 3.0", endereco: "https://citationstyles.org" },
  {
    nome: "Catálogo de estilos do Zotero",
    papel: `${fonteDoCatalogo.estilos.toLocaleString("pt-BR")} estilos de revistas e normas, sem alteração (versão de ${fonteDoCatalogo.data.split("-").reverse().join("/")}, commit ${fonteDoCatalogo.commit.slice(0, 8)}); cada estilo traz os autores dele`,
    licenca: "CC BY-SA 3.0, da comunidade do Citation Style Language",
    endereco: fonteDoCatalogo.repositorio,
  },
  { nome: "brotli-dec-wasm", papel: "abre o catálogo de estilos", licenca: "MIT ou Apache-2.0", endereco: "https://github.com/ustclug-dev/brotli-dec-wasm" },
  { nome: "citation-js", papel: "lê e escreve os arquivos BibTeX e RIS ao trazer e levar obras", licenca: "MIT", endereco: "https://citation.js.org" },
  { nome: "moo", papel: "ajuda a citation-js a ler o BibTeX", licenca: "BSD-3-Clause", endereco: "https://github.com/no-context/moo" },
  { nome: "micromark, mdast e js-yaml", papel: "leem os arquivos em Markdown (o texto, as tabelas, as notas e o bloco do alto) ao abrir um como trabalho novo", licenca: "MIT", endereco: "https://github.com/syntax-tree/mdast-util-from-markdown" },
  { nome: "pdf.js", papel: "lê o texto dos PDFs que você traz, para achar o DOI e buscar a obra", licenca: "Apache-2.0", endereco: "https://mozilla.github.io/pdf.js/" },
  { nome: "ureq e rustls", papel: "o programa lê as páginas e os serviços da internet (com os certificados do Windows)", licenca: "MIT ou Apache-2.0 (ureq); Apache-2.0, ISC ou MIT (rustls); Apache-2.0 e ISC (ring)", endereco: "https://github.com/algesten/ureq" },
  { nome: "encoding_rs", papel: "lê os acentos das páginas que usam outras codificações", licenca: "Apache-2.0 ou MIT, e BSD-3-Clause", endereco: "https://github.com/hsivonen/encoding_rs" },
  { nome: "Typst", papel: "monta as páginas do PDF", licenca: "Apache-2.0", endereco: "https://typst.app" },
  { nome: "MathLive", papel: "o campo em que se escreve cada fórmula, e o desenho dela na tela (com as letras do KaTeX)", licenca: "MIT", endereco: "https://github.com/arnog/mathlive" },
  { nome: "highlight.js", papel: "reconhece as palavras de cada linguagem, para o destaque dos códigos de programação", licenca: "BSD-3-Clause", endereco: "https://highlightjs.org" },
  { nome: "lowlight", papel: "leva o destaque da highlight.js para a tela, o PDF e o Word", licenca: "MIT", endereco: "https://github.com/wooorm/lowlight" },
  { nome: "docx, fflate e nanoid", papel: "montam o documento do Word", licenca: "MIT", endereco: "https://github.com/dolanmiu/docx" },
  { nome: "Fontes Liberation, Carlito e Gelasio", papel: "as fontes de reserva do PDF, e a dos códigos de programação (a Liberation Mono)", licenca: "OFL-1.1", endereco: "https://scripts.sil.org/OFL" },
  { nome: "Latin Modern Roman e Latin Modern Sans", papel: "as letras do LaTeX, para o texto e os títulos do trabalho (os arquivos sem mudança)", licenca: "GUST Font License", endereco: "https://www.gust.org.pl/projects/e-foundry/latin-modern" },
  { nome: "STIX Two Math", papel: "a letra das equações, com a Times e as outras letras (o arquivo sem mudança)", licenca: "OFL-1.1", endereco: "https://github.com/stipub/stixfonts" },
  { nome: "Latin Modern Math e Latin Modern Mono", papel: "a letra das equações com a Latin Modern, e a dos códigos no trabalho que a usa (os arquivos sem mudança)", licenca: "GUST Font License", endereco: "https://www.gust.org.pl/projects/e-foundry/lm-math" },
  { nome: "IBM Plex Sans", papel: "a letra da interface", licenca: "OFL-1.1", endereco: "https://github.com/IBM/plex" },
  { nome: "Literata", papel: "a letra \"Livro\" do texto na tela", licenca: "OFL-1.1", endereco: "https://github.com/googlefonts/literata" },
  { nome: "Atkinson Hyperlegible Next", papel: "a letra \"Nítida\" do texto na tela", licenca: "OFL-1.1", endereco: "https://github.com/googlefonts/atkinson-hyperlegible-next" },
  { nome: "IBM Plex Mono", papel: "a letra \"Máquina\" do texto na tela e o código das equações", licenca: "OFL-1.1", endereco: "https://github.com/IBM/plex" },
  { nome: "Ícones Iconoir", papel: "os ícones da tela", licenca: "MIT", endereco: "https://iconoir.com" },
  { nome: "Ícones Lucide", papel: "os ícones da barra da tabela", licenca: "ISC", endereco: "https://lucide.dev" },
  { nome: "Ícones Tabler", papel: "o desenho dos ícones dos tipos de obra", licenca: "MIT", endereco: "https://tabler.io/icons" },
  { nome: "Plugin opener do Tauri", papel: "abre os endereços desta janela no navegador", licenca: "Apache-2.0 ou MIT", endereco: "https://github.com/tauri-apps/plugins-workspace" },
  { nome: "Plugin single-instance do Tauri", papel: "deixa o programa aberto numa janela só: abrir de novo traz a que já está aberta", licenca: "Apache-2.0 ou MIT", endereco: "https://github.com/tauri-apps/plugins-workspace" },
  { nome: "Plugin updater do Tauri", papel: "procura, baixa e instala a versão nova do programa", licenca: "Apache-2.0 ou MIT", endereco: "https://github.com/tauri-apps/plugins-workspace" },
  { nome: "minisign-verify", papel: "confere se a versão nova é mesmo do programa", licenca: "MIT", endereco: "https://github.com/jedisct1/rust-minisign-verify" },
  { nome: "trash", papel: "manda para a Lixeira do Windows o trabalho apagado, de onde ele volta", licenca: "MIT", endereco: "https://github.com/ArturKovacs/trash" },
  { nome: "React, TipTap e ProseMirror", papel: "a tela e o editor de texto", licenca: "MIT", endereco: "https://tiptap.dev" },
];

/**
 * A linha da versão na janela "Sobre o Apud" (R9d, W27), para saber qual instalador está no computador. `instalador` vem
 * do GitHub ao montar: "teste-123" no instalador da aba Releases, "pr-251-120" no do teste de um PR (o número do PR e o
 * da montagem), e vazio fora do GitHub (o npm run dev e o tauri dev). Desde a R12c, a versão já é o número da montagem
 * (0.1.123), e o instalador de teste ou liberado, que é o mesmo arquivo, diz só ela.
 */
export function textoDaVersao(versao: string, instalador: string): string {
  const doPr = /^pr-(\d+)-(\d+)$/.exec(instalador);
  if (doPr) return `Versão ${versao} · instalador de teste do PR ${doPr[1]} (montagem ${doPr[2]})`;
  if (instalador) return `Versão ${versao}`;
  return `Versão ${versao} · sem número de instalador (montado fora do GitHub)`;
}

export const VERSAO_NA_JANELA = textoDaVersao(__VERSAO_DO_APUD__, __INSTALADOR_DO_APUD__);

/** O endereço como a tela mostra (polimento da R6m-2): sem o "https://" nem a barra do fim; o link continua inteiro. */
export const enderecoCurto = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Um endereço da internet que abre o navegador: no programa, o do sistema; na prévia, uma aba nova. */
export function Endereco({ url, curto = false }: { url: string; curto?: boolean }) {
  return (
    <a
      className="sb-endereco"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(ev) => {
        // No programa o clique não pode navegar a janela do Apud: o plugin abre o navegador do sistema.
        if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
          ev.preventDefault();
          void abrirNoNavegadorDoSistema(url);
        }
      }}
    >
      {curto ? enderecoCurto(url) : url}
    </a>
  );
}

/** A janela "Sobre o Apud": as peças de outros, com a licença, e o texto da CPAL do citeproc-js. */
export function JanelaSobre({ aoFechar, atualizador = atualizadorDoPrograma }: { aoFechar: () => void; atualizador?: Atualizador | null }) {
  return (
    <Janela
      titulo="Sobre o Apud Editor"
      aoFechar={aoFechar}
      largura={640}
      acoes={
        // Uma janela só de leitura: o Fechar fica com contorno, sem a cor de ação (polimento da R6m-2).
        <Botao altura={36} data-foco-inicial onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="sb">
        <div className="sb-marca">
          <Logo altura={34} comEditor />
        </div>
        <p className="sb-apoio">Editor de texto acadêmico: você escreve o conteúdo, e o modelo aplica a norma.</p>
        {/* A versão e o instalador (W27): texto que se seleciona, e o "Copiar" para mandar a quem pergunta. */}
        <p className="sb-versao">
          <span className="sb-versao__texto">{VERSAO_NA_JANELA}</span>
          {atualizador ? <RecebeTestes atualizador={atualizador} /> : null}
          <Botao
            variante="quieto"
            altura={24}
            onClick={() =>
              void navigator.clipboard.writeText(VERSAO_NA_JANELA).then(
                () => avisar({ texto: "Copiei a versão." }),
                () => avisar({ texto: "Não consegui copiar: selecione o texto e use Ctrl+C.", erro: true }),
              )
            }
          >
            Copiar
          </Botao>
          {atualizador ? <SituacaoDaAtualizacao atualizador={atualizador} /> : null}
        </p>
        {/* Uma peça por linha (polimento da R6m-2): o nome e o que faz; a licença em texto simples, à direita (R19c); o endereço embaixo. */}
        <h3 className="sb-secao">Peças de outros que vêm no programa</h3>
        <ul className="sb-pecas">
          {PECAS_DE_OUTROS.map((p) => (
            <li key={p.nome} className="sb-peca">
              <span className="sb-peca__nome">
                <b>{p.nome}</b> <span className="sb-papel">· {p.papel}</span>
              </span>
              <span className="sb-peca__licenca">{p.licenca}</span>
              <span className="sb-licenca">
                <Endereco url={p.endereco} curto />
              </span>
            </li>
          ))}
        </ul>
        <p className="sb-apoio">
          {CREDITO_DO_CITEPROC}. O código do citeproc-js está disponível, com a licença dele, em <Endereco url={CODIGO_DO_CITEPROC} />.
        </p>
        <details className="sb-licenca-inteira">
          <summary>Ler a licença do citeproc-js (CPAL-1.0)</summary>
          <pre>{avisoDoCiteproc.trim()}</pre>
          <pre>{cpal.trim()}</pre>
        </details>
        <details className="sb-licenca-inteira">
          <summary>Ler a licença do pdf.js (Apache-2.0)</summary>
          <pre>{licencaDoPdfjs.trim()}</pre>
        </details>
        <details className="sb-licenca-inteira">
          <summary>Ler as licenças dos ícones Iconoir (MIT) e Lucide (ISC)</summary>
          <pre>{licencasDosIcones.trim()}</pre>
        </details>
      </div>
    </Janela>
  );
}
