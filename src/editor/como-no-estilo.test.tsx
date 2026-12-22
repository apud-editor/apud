// @vitest-environment jsdom
// "Como no estilo" na linha da regra (R14f): o campo diz o valor, a frase vai embaixo do nome, e escolher grava o mesmo de antes.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { montarCitacoes, montarLista } from "../citacoes/lista";
import { estilosEmbutidos } from "../modelos/embutidos";
import { mudarNoModelo } from "../modelos/editar";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { porCimaDe } from "../modelos/herdar";
import { normaDoTrabalho } from "../modelos/norma";
import { EstiloDaTelaContexto } from "./como-no-estilo";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import PainelCompleto from "./PainelCompleto";
import { escolherNaLista } from "./teste-de-lista";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const apa = carregarModelo("apa.txt");
const LINHAS = ["estilo, et al. na citação", "estilo, et al. na lista", "estilo, prenomes", "estilo, antes do último autor", "estilo, in"];
let escrito: unknown[] = [];

function Tela() {
  const [atual, setAtual] = useState(() => modeloAPartirDe(apa, "Faculdade X", { codigo: "m-1a2b3c4d" }));
  const modelo = porCimaDe(apa, atual);
  const estilo = {
    lerNorma: () => normaDoTrabalho(modelo, estilosEmbutidos()),
    motor: { montar: async (c: string, i: never[]) => montarLista(c, i), citar: async (c: string, i: never[], ch: never[], n: number[]) => montarCitacoes(c, i, ch, false, n) } as never,
  };
  return (
    <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "APA" }}>
      <EstiloDaTelaContexto.Provider value={estilo}>
        <PainelCompleto
          alvo={{ chave: "a", elemento: "citacoes", nome: "Estilo das referências", frase: "", linhas: LINHAS, escreverExcecoes: () => {} }}
          base={apa}
          modelo={modelo}
          aoMudarTodos={(elemento, escrita) => {
            escrito.push(escrita);
            const r = mudarNoModelo(apa, atual, elemento, escrita);
            if (!r.ok) return r;
            setAtual(r.modelo);
            return { ok: true, avisos: r.avisos };
          }}
          aoFechar={() => {}}
          aoAbrirPrevia={() => {}}
        />
      </EstiloDaTelaContexto.Provider>
    </EdicaoDoModeloContexto.Provider>
  );
}

let div: HTMLDivElement;
let raiz: Root;
const linha = (p: string) => div.querySelector<HTMLElement>(`.pc-linha[data-propriedade="${p}"]`)!;
const campo = (p: string) => linha(p).querySelector<HTMLInputElement>(".ap-campo__entrada")!;
beforeEach(async () => {
  escrito = [];
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
  await act(async () => raiz.render(<Tela />));
  for (let i = 0; i < 100 && !campo(LINHAS[0]).value; i++) await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

describe("as regras “como no estilo” na APA", () => {
  it("o campo mostra o valor do estilo, e a frase vai embaixo do nome", () => {
    expect(LINHAS.map((l) => campo(l).value)).toEqual(["Abreviar com 3 autores ou mais", "Abreviar com 21 autores ou mais", "iniciais", "&", "Em"]);
    expect(linha(LINHAS[0]).querySelector(".pc-rotulo-linha")!.textContent).toContain("como no estilo da APA");
    // A APA do Apud escreve “iniciais” ela mesma: não é do estilo.
    expect(linha("estilo, prenomes").textContent).not.toContain("como no estilo da APA");
    expect(Array.from(div.querySelectorAll<HTMLInputElement>(".ap-campo__entrada")).map((c) => c.value)).not.toContain("como no estilo");
  });

  it("escolher outra opção grava a opção; voltar à do estilo grava “como no estilo”, e não o valor", async () => {
    const p = "estilo, antes do último autor";
    escolherNaLista(campo(p), "Nenhum");
    await act(async () => {});
    expect(linha(p).textContent).toContain("na APA: como no estilo (&)");
    escolherNaLista(campo(p), "& (como no estilo)");
    await act(async () => {});
    expect(escrito).toEqual([[[p, "nenhum"]], [[p, "como no estilo"]]]);
    expect(campo(p).value).toBe("&");
  });

  it("sair do campo sem mudar nada não grava o valor do estilo no modelo", async () => {
    await act(async () => campo("estilo, in").focus());
    await act(async () => campo("estilo, in").blur());
    expect(escrito).toEqual([]);
  });

  it("as linhas com palavras descem para a largura toda, e o campo quebra em vez de cortar", () => {
    for (const l of LINHAS) {
      expect(linha(l).hasAttribute("data-largo"), l).toBe(true);
      expect(campo(l).tagName, l).toBe("TEXTAREA");
    }
  });
});
