// @vitest-environment jsdom
// "Ignorar" o que falta, no formulário da obra (R11b): embaixo da referência pronta, "Faltam: revista e páginas" com
// "Ignorar"; depois, "Ignorados: revista e páginas" com "Avisar de novo". A escolha só vale ao salvar.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../../documento/modelo";
import { referenciaParaFormulario, type Formulario } from "../../referencias/formulario";
import type { ChaveMostrada } from "../../referencias/previa-do-formulario";
import FormularioDeReferencia from "../FormularioDeReferencia";
import type { EstiloDoFormulario } from "../estilo-do-formulario";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: `${r.titulo}. ${r.publicacao?.titulo ?? ""}, p. ${r.paginas ?? ""}` }]),
  camposMostrados: async () => new Set<ChaveMostrada>(["titulo", "publicacao.titulo", "paginas"] as ChaveMostrada[]),
};

const artigo: Referencia = { id: "silva2019", tipo: "artigo", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Escuta e cuidado", data: { ano: 2019 } } as Referencia;

const esperar = (ms = 350) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

describe("Ignorar o que falta no formulário (R11b)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const linhas = () => Array.from(div.querySelectorAll(".form-ref__faltam")).map((p) => p.textContent);
  const botao = (texto: string) => Array.from(div.querySelectorAll<HTMLButtonElement>(".form-ref__faltam button")).find((b) => b.textContent === texto);
  const pontos = () => div.querySelectorAll(".campo-form .ap-ponto-que-falta").length;
  const marcas = () => Array.from(div.querySelectorAll(".form-ref__falta")).map((m) => m.textContent);

  async function abrir(props: Partial<Parameters<typeof FormularioDeReferencia>[0]> = {}) {
    const salvas: Referencia[] = [];
    const mudancas: Formulario[] = [];
    let cancelou = false;
    await act(async () => {
      raiz.render(
        <FormularioDeReferencia
          base={artigo}
          existentes={[]}
          aoSalvar={(r) => salvas.push(r)}
          aoCancelar={() => (cancelou = true)}
          aoMudarFormulario={(f) => mudancas.push(f)}
          estilo={estilo}
          {...props}
        />,
      );
    });
    await esperar();
    return { salvas, mudancas, cancelou: () => cancelou };
  }

  it("“Ignorar” some com os pontos e os colchetes, troca pela linha dos ignorados, e o foco vai junto", async () => {
    await abrir();
    expect(linhas()).toEqual(["Faltam: revista e páginasIgnorar"]);
    expect(pontos()).toBe(2);
    expect(marcas()).toEqual(["[revista]", "[páginas]"]);
    const ignorar = botao("Ignorar")!;
    expect(ignorar.getAttribute("aria-label")).toBe("Ignorar o que falta: revista e páginas");
    await act(async () => ignorar.click());
    await esperar();
    expect(linhas()).toEqual(["Ignorados: revista e páginasAvisar de novo"]);
    expect(pontos()).toBe(0);
    expect(marcas()).toEqual([]);
    const avisar = botao("Avisar de novo")!;
    expect(avisar.getAttribute("aria-label")).toBe("Avisar de novo: revista e páginas");
    expect(document.activeElement).toBe(avisar);
    // "Avisar de novo" desfaz, e o foco volta ao "Ignorar".
    await act(async () => avisar.click());
    await esperar();
    expect(linhas()).toEqual(["Faltam: revista e páginasIgnorar"]);
    expect(document.activeElement).toBe(botao("Ignorar"));
  });

  it("as duas linhas juntas: uma marca que a obra já tinha e um dado que ainda falta", async () => {
    await abrir({ base: { ...artigo, ignorados: ["paginas"] } });
    expect(linhas()).toEqual(["Falta: revistaIgnorar", "Ignorado: páginasAvisar de novo"]);
    expect(pontos()).toBe(1);
  });

  it("vale ao salvar; cancelar não grava nada", async () => {
    const { salvas, cancelou } = await abrir();
    await act(async () => botao("Ignorar")!.click());
    await act(async () => div.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(salvas.map((r) => r.ignorados)).toEqual([["paginas", "publicacao.titulo"]]);
    expect(cancelou()).toBe(false);
    // A obra de antes continua sem a marca: o formulário é uma cópia.
    expect(artigo.ignorados).toBeUndefined();
  });

  it("o rascunho guarda a escolha, e o formulário retomado volta com ela", async () => {
    const { mudancas } = await abrir();
    await act(async () => botao("Ignorar")!.click());
    const ultimo = mudancas[mudancas.length - 1];
    expect(ultimo.ignorados).toEqual(["paginas", "publicacao.titulo"]);
    act(() => raiz.unmount());
    raiz = createRoot(div);
    await abrir({ retomado: ultimo });
    expect(linhas()).toEqual(["Ignorados: revista e páginasAvisar de novo"]);
  });

  it("o formulário de uma obra de antes (sem a lista) abre sem marca, e preencher o dado tira a marca", async () => {
    expect(referenciaParaFormulario(artigo).ignorados).toBeUndefined();
    const { salvas } = await abrir({ base: { ...artigo, ignorados: ["paginas"] } });
    const paginas = Array.from(div.querySelectorAll("label.campo-form")).find((l) => l.textContent?.startsWith("Páginas"))!.querySelector("input")!;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(paginas, "10-20");
      paginas.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await esperar();
    expect(linhas()).toEqual(["Falta: revistaIgnorar"]);
    await act(async () => div.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(salvas[0].ignorados).toBeUndefined();
    expect(salvas[0].paginas).toBe("10-20");
  });
});
