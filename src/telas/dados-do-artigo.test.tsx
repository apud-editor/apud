// 3n-4b: Configurações › Dados. Os dados do artigo (NBR 6022) numa seção só deles, que só aparece no artigo (ou se já
// há algo escrito); a área de concentração mora na folha de aprovação, com o texto dela.

// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { dadosVazios, type DadosDoTrabalho } from "../documento/modelo";
import CamposDosDados from "./CamposDosDados";
import { lerNomesDeAutor } from "./comecar/lembrancas";

const desenhar = (d: DadosDoTrabalho, completo = true) => renderToStaticMarkup(<CamposDosDados dados={d} aoMudar={() => {}} nomeDaNorma="ABNT" completo={completo} />);
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** A linha que abre com este nome (R6m-1, polimento): do botão dela até a próxima linha que abre ou o fim da seção. */
const secao = (html: string, titulo: string) => {
  const inicio = html.indexOf(`<span class="ap-linha-que-abre__titulo">${titulo}</span>`);
  if (inicio < 0) return undefined;
  const fim = html.indexOf('<div class="ap-linha-que-abre">', inicio);
  return html.slice(inicio, fim < 0 ? undefined : fim);
};

let raiz: ReturnType<typeof createRoot> | undefined;
afterEach(() => {
  act(() => raiz?.unmount());
  raiz = undefined;
  document.body.innerHTML = "";
});
/** Monta a tela de verdade, clica no “?” e devolve a frase que ele abriu. */
function fraseDoAjuda(d: DadosDoTrabalho, nomeDoAjuda: string): string {
  const alvo = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(alvo);
  act(() => raiz!.render(<CamposDosDados dados={d} aoMudar={() => {}} nomeDaNorma="ABNT" completo />));
  const botao = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${nomeDoAjuda}"]`)!;
  act(() => botao.click());
  return document.body.querySelector('[role="tooltip"], .ap-cartao-flutuante')?.textContent ?? "";
}

describe("Configurações › Dados: a seção do artigo", () => {
  it("aparece quando o trabalho é um artigo, com a data de submissão e a identificação", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "artigo" });
    const artigo = secao(html, "Artigo");
    expect(artigo).toBeDefined();
    expect(artigo).toContain("Data de submissão");
    expect(artigo).toContain("Identificação e disponibilidade");
  });

  it("não aparece num TCC (e os dois campos não ficam soltos na grade)", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" });
    expect(secao(html, "Artigo")).toBeUndefined();
    expect(html).not.toContain("Data de submissão");
    expect(html).not.toContain("Identificação e disponibilidade");
  });

  it("continua à vista se já há algo escrito, para a pessoa poder apagar", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc", identificacaoEDisponibilidade: "doi:10.1/x" });
    expect(secao(html, "Artigo")).toContain("Identificação e disponibilidade");
  });

  it("não aparece no assistente (dados resumidos)", () => {
    expect(secao(desenhar({ ...dadosVazios(), tipo: "artigo" }, false), "Artigo")).toBeUndefined();
  });

  it("a área de concentração e o texto da folha de aprovação ficam na seção da folha de aprovação", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" });
    const folha = secao(html, "Folha de aprovação")!;
    expect(folha).toContain("Área de concentração");
    expect(folha).toContain("Texto da folha de aprovação");
    // E só ali: fora da seção, a grade não a tem mais.
    expect(html.replace(folha, "")).not.toContain("Área de concentração");
  });
});

describe("Configurações › Dados: a natureza em outro idioma (3n-4d)", () => {
  const natureza = (d: DadosDoTrabalho) => fraseDoAjuda(d, "Sobre Natureza do trabalho");

  it("em português, a explicação de sempre: o Apud monta a frase", () => {
    const frase = natureza({ ...dadosVazios(), tipo: "tcc" });
    expect(frase).toContain("Deixe em branco: o programa monta a frase");
    expect(frase).not.toContain("só monta esta frase em português");
  });

  it("em outro idioma, a explicação diz que o Apud não monta a frase, no lugar da de sempre", () => {
    for (const idioma of ["en", "es", "fr", "it", "de"]) {
      const frase = natureza({ ...dadosVazios(), tipo: "tcc", idioma });
      expect(frase).toContain("Esta frase só é montada em português. Em outro idioma, escreva a sua; em branco, ela não sai.");
      expect(frase).not.toContain("Deixe em branco: o Apud monta a frase");
      act(() => raiz?.unmount());
      raiz = undefined;
      document.body.innerHTML = "";
    }
  });

  it("o texto cinza do campo, em outro idioma, não promete a frase montada", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc", idioma: "en" });
    expect(html).not.toContain("o Apud monta a frase.");
  });
});

describe("Configurações › Dados: a tela nova (R6m-1, polimento)", () => {
  it("abre só Identificação e Autoria; as outras partes são linhas fechadas, com o resumo do que já tem", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" });
    expect(html).toContain('aria-label="Identificação"');
    expect(html).toContain('aria-label="Autoria"');
    expect(html.match(/aria-expanded="false" aria-controls/g)!.length).toBeGreaterThanOrEqual(2);
    expect(html).not.toContain('aria-expanded="true" aria-controls');
  });

  it("os botões de cada autor são de ícone, com os mesmos nomes de antes", () => {
    const html = desenhar({ ...dadosVazios(), autores: ["Ana", "Bia"] });
    for (const nome of ["Subir o autor 2", "Descer o autor 1", "Tirar o autor 2"]) expect(html).toContain(`aria-label="${nome}"`);
    expect(html).not.toContain(">Tirar<");
  });

  it("no assistente (resumido) só vêm a identificação e a autoria", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" }, false);
    expect(html).not.toContain("ap-linha-que-abre");
    expect(html).not.toContain("Disciplina");
  });
});

describe("Configurações › Dados: o campo do autor (R18a)", () => {
  function DadosComEstado({ inicial }: { inicial: DadosDoTrabalho }) {
    const [d, setD] = useState(inicial);
    return <CamposDosDados dados={d} aoMudar={setD} nomeDaNorma="ABNT" completo />;
  }
  const autor = () => document.body.querySelector<HTMLInputElement>("input[data-autor]")!;
  const montar = () => {
    localStorage.clear();
    raiz = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => raiz!.render(<DadosComEstado inicial={dadosVazios()} />));
    act(() => autor().focus());
  };
  const escrever = (valor: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(autor(), valor);
      autor().dispatchEvent(new Event("input", { bubbles: true }));
    });

  it("aprende o nome ao sair do campo, e não a cada letra; depois o sugere", () => {
    montar();
    escrever("Mari");
    escrever("Maria Silva");
    expect(lerNomesDeAutor()).toEqual([]);
    act(() => autor().blur());
    expect(lerNomesDeAutor()).toEqual(["Maria Silva"]);
    act(() => autor().focus());
    escrever("sil");
    expect(Array.from(document.body.querySelectorAll('[role="option"]')).map((o) => o.textContent)).toEqual(["Maria Silva"]);
  });

  it("fechar a janela com o cursor no campo também aprende", () => {
    montar();
    escrever("João Souza");
    act(() => raiz!.unmount());
    raiz = undefined;
    expect(lerNomesDeAutor()).toEqual(["João Souza"]);
  });
});
