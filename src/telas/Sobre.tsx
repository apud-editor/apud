// O crédito do citeproc-js na tela de início e a janela "Sobre o Apud" (parte 5a).
//
// O citeproc-js (o processador de CSL do Zotero, que monta a lista de
// referências) entra no Apud pela licença CPAL-1.0, escolhida pelo Francisco em
// 30/11/2026 (decisão 9). A CPAL pede, toda vez que o programa abre, o crédito
// do autor original em lugar visível, nunca menos visível que outros créditos:
// a linha fica no pé da tela "Seus trabalhos", a primeira que o Apud mostra. A
// janela "Sobre" diz onde está o código do citeproc-js e traz a licença.
//
// Os endereços abrem o navegador (17b): no programa, pelo plugin "opener" do
// Tauri; na prévia do navegador, numa aba nova.

import { useEffect, useRef } from "react";
import { prenderTab } from "../editor/foco";
import { abrirNoNavegadorDoSistema } from "../janela/abrir-endereco";
import { Logo } from "../marca/Marca";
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
  { nome: "docx, fflate e nanoid", papel: "montam o documento do Word", licenca: "MIT", endereco: "https://github.com/dolanmiu/docx" },
  { nome: "Fontes Liberation, Carlito e Gelasio", papel: "as fontes de reserva do PDF", licenca: "OFL-1.1", endereco: "https://scripts.sil.org/OFL" },
  { nome: "IBM Plex Sans", papel: "a letra da tela de escrita", licenca: "OFL-1.1", endereco: "https://github.com/IBM/plex" },
  { nome: "Open Sans", papel: "a letra das telas que ainda não foram refeitas", licenca: "OFL-1.1", endereco: "https://fonts.google.com/specimen/Open+Sans" },
  { nome: "Ícones Iconoir", papel: "os ícones da tela", licenca: "MIT", endereco: "https://iconoir.com" },
  { nome: "Ícones Lucide", papel: "os ícones da barra da tabela", licenca: "ISC", endereco: "https://lucide.dev" },
  { nome: "Ícones Tabler", papel: "os ícones das telas que ainda não foram refeitas", licenca: "MIT", endereco: "https://tabler.io/icons" },
  { nome: "Plugin opener do Tauri", papel: "abre os endereços desta janela no navegador", licenca: "Apache-2.0 ou MIT", endereco: "https://github.com/tauri-apps/plugins-workspace" },
  { nome: "Plugin single-instance do Tauri", papel: "deixa o Apud aberto numa janela só: abrir de novo traz a que já está aberta", licenca: "Apache-2.0 ou MIT", endereco: "https://github.com/tauri-apps/plugins-workspace" },
  { nome: "trash", papel: "manda para a Lixeira do Windows o trabalho apagado, de onde ele volta", licenca: "MIT", endereco: "https://github.com/ArturKovacs/trash" },
  { nome: "React, TipTap e ProseMirror", papel: "a tela e o editor de texto", licenca: "MIT", endereco: "https://tiptap.dev" },
];

/** Um endereço da internet que abre o navegador: no programa, o do sistema; na prévia, uma aba nova. */
export function Endereco({ url }: { url: string }) {
  return (
    <a
      className="sobre-endereco"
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
      {url}
    </a>
  );
}

/** A linha do crédito no pé da tela de início, com a entrada para a janela "Sobre". */
export function CreditoDoCiteproc({ aoAbrirSobre }: { aoAbrirSobre: () => void }) {
  return (
    <p className="dica-grande rodape-painel credito-citeproc">
      Referências: {CREDITO_DO_CITEPROC} ·{" "}
      <button type="button" className="botao-texto" onClick={aoAbrirSobre}>
        Sobre o Apud
      </button>
    </p>
  );
}

/** A janela "Sobre o Apud": as peças de outros, com a licença, e o texto da CPAL do citeproc-js. */
export function JanelaSobre({ aoFechar }: { aoFechar: () => void }) {
  const janela = useRef<HTMLDivElement>(null);
  useEffect(() => {
    janela.current?.querySelector<HTMLElement>("button.primario")?.focus();
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        aoFechar();
      }
      if (ev.key === "Tab" && !ev.altKey && !ev.ctrlKey && !ev.metaKey && janela.current && prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
  }, [aoFechar]);

  return (
    <div className="janela-fundo" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <div ref={janela} className="janela-citacao janela-sobre" role="dialog" aria-modal="true" aria-labelledby="titulo-do-sobre">
        <div className="sobre-marca">
          <Logo altura={34} titulo="apud" />
        </div>
        <h2 id="titulo-do-sobre">Sobre o Apud</h2>
        <p className="dica-form">Editor de texto acadêmico: você escreve o conteúdo, e o modelo aplica a norma. Estas são as peças de outros que vêm nele:</p>
        <ul className="sobre-pecas">
          {PECAS_DE_OUTROS.map((p) => (
            <li key={p.nome}>
              <b>{p.nome}</b> <span className="sobre-papel">· {p.papel}</span>
              <span className="sobre-licenca">
                {p.licenca} · <Endereco url={p.endereco} />
              </span>
            </li>
          ))}
        </ul>
        <p className="dica-form">
          {CREDITO_DO_CITEPROC}. O código do citeproc-js está disponível, com a licença dele, em <Endereco url={CODIGO_DO_CITEPROC} />.
        </p>
        <details className="sobre-licenca-inteira">
          <summary>Ler a licença do citeproc-js (CPAL-1.0)</summary>
          <pre>{avisoDoCiteproc.trim()}</pre>
          <pre>{cpal.trim()}</pre>
        </details>
        <details className="sobre-licenca-inteira">
          <summary>Ler a licença do pdf.js (Apache-2.0)</summary>
          <pre>{licencaDoPdfjs.trim()}</pre>
        </details>
        <details className="sobre-licenca-inteira">
          <summary>Ler as licenças dos ícones Iconoir (MIT) e Lucide (ISC)</summary>
          <pre>{licencasDosIcones.trim()}</pre>
        </details>
        <div className="troca-botoes">
          <button type="button" className="btn primario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
