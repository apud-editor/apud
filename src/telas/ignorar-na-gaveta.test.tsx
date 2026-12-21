// @vitest-environment jsdom
// "Ignorar os dados que faltam" no ⋯ da obra, na coluna Referências do trabalho (R11b): só na obra com a etiqueta "faltam
// dados"; a obra é gravada como no Salvar do formulário (aqui, a tela de mentira guarda como a TelaDoTrabalho), e o aviso
// diz o que foi ignorado, com "Desfazer".

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import type { ChaveMostrada } from "../referencias/previa-do-formulario";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import Gaveta from "./Gaveta";
import { ignorarOQueFaltaComAviso } from "./obras/ignorar-o-que-falta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const estilo: EstiloDoFormulario = {
  montar: async (rs) => rs.map((r) => [{ texto: r.titulo }]),
  camposMostrados: async () => new Set<ChaveMostrada>(["titulo", "publicacao.titulo", "paginas"] as ChaveMostrada[]),
};
const silva: Referencia = { id: "silva2019", tipo: "artigo", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Escuta e cuidado", data: { ano: 2019 }, publicacao: { titulo: "Revista de Saúde" } } as Referencia;
const lima: Referencia = { id: "lima2020", tipo: "artigo", autores: [{ sobrenome: "Lima", prenomes: "Rui" }], titulo: "Clínica", data: { ano: 2020 }, publicacao: { titulo: "Revista X" }, paginas: "1-9" } as Referencia;
const nada = () => {};

let obrasAgora: Referencia[] = [];

/** O trabalho de mentira: guarda as obras e grava o "Ignorar" como a TelaDoTrabalho. */
function Trabalho({ inicio }: { inicio: Referencia[] }) {
  const [obras, setObras] = useState(inicio);
  obrasAgora = obras;
  const salvar = (r: Referencia) => setObras((antes) => antes.map((x) => (x.id === r.id ? r : x)));
  return (
    <Gaveta
      referencias={obras}
      escolhas={[]}
      nomeDaNorma="ABNT"
      lerBlocos={() => []}
      mudancas={new EventTarget()}
      aoSalvar={salvar}
      aoApagar={nada}
      aoAbrirEscolhas={nada}
      aoFechar={nada}
      estilo={estilo}
      aoIgnorarOQueFalta={(obra, faltam) =>
        ignorarOQueFaltaComAviso(obra, faltam, (mudar) => {
          const atual = obrasAgora.find((x) => x.id === obra.id);
          if (atual) salvar(mudar(atual));
          return !!atual;
        })
      }
    />
  );
}

describe("Ignorar os dados que faltam, no ⋯ da gaveta (R11b)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const esperar = (ms = 50) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
  const obra = (titulo: string) => Array.from(div.querySelectorAll<HTMLElement>(".obra-da-gaveta")).find((l) => l.textContent?.includes(titulo))!;
  const linhaDoMenu = (texto: string) => Array.from(document.querySelectorAll<HTMLElement>('[role^="menuitem"]')).find((b) => b.textContent?.includes(texto));
  const abrirOMenu = async (titulo: string) => {
    await clicar(obra(titulo).querySelector(".obra-da-gaveta__resumo"));
    await esperar();
    await clicar(obra(titulo).querySelector('button[aria-label^="Mais ações"]'));
  };
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
  });

  it("só na obra com a etiqueta; marca o que falta, a etiqueta some, e o “Desfazer” a traz de volta", async () => {
    await act(async () =>
      raiz.render(
        <>
          <Trabalho inicio={[silva, lima]} />
          <LugarDosAvisos />
        </>,
      ),
    );
    await esperar();
    expect(obra("Escuta e cuidado").textContent).toContain("faltam dados");
    expect(obra("Clínica").textContent).not.toContain("faltam dados");
    await abrirOMenu("Clínica");
    expect(linhaDoMenu("Ignorar os dados que faltam")).toBeUndefined();
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await abrirOMenu("Escuta e cuidado");
    await clicar(linhaDoMenu("Ignorar os dados que faltam"));
    await esperar();
    expect(document.querySelector(".ap-aviso")?.textContent).toContain("Páginas: ignorado em Silva (2019).");
    expect(obrasAgora.find((o) => o.id === "silva2019")?.ignorados).toEqual(["paginas"]);
    expect(obra("Escuta e cuidado").textContent).not.toContain("faltam dados");
    const desfazer = Array.from(document.querySelectorAll<HTMLButtonElement>(".ap-aviso button")).find((b) => b.textContent === "Desfazer");
    await clicar(desfazer);
    await esperar();
    expect(obrasAgora.find((o) => o.id === "silva2019")?.ignorados).toBeUndefined();
    expect(obra("Escuta e cuidado").textContent).toContain("faltam dados");
  });
});
