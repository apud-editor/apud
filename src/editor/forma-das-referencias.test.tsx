// @vitest-environment jsdom
// A forma das referências na tela (R27o-5): cada valor mostra um pedaço de referência, o que o estilo não deixa mudar fica
// apagado com o motivo, e "Voltar ao estilo" desfaz uma mudança ou todas.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { montarCitacoes, montarLista } from "../citacoes/lista";
import { FORMA_A_VISTA } from "../citacoes/forma-na-tela";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { estilosEmbutidos } from "../modelos/embutidos";
import { porCimaDe } from "../modelos/herdar";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { alvoDoElemento } from "../telas/editor-de-modelo";
import { EstiloDaTelaContexto } from "./como-no-estilo";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import PainelCompleto from "./PainelCompleto";
import { escolherNaLista } from "./teste-de-lista";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let escrito: unknown[] = [];
function Tela({ base, nome }: { base: ModeloResolvido; nome: string }) {
  const [atual, setAtual] = useState(() => modeloAPartirDe(base, "Faculdade X", { codigo: "m-1a2b3c4d" }));
  const modelo = porCimaDe(base, atual);
  const estilo = {
    lerNorma: () => normaDoTrabalho(modelo, estilosEmbutidos()),
    motor: { montar: async (c: string, i: never[]) => montarLista(c, i), citar: async (c: string, i: never[], ch: never[], n: number[]) => montarCitacoes(c, i, ch, false, n) } as never,
  };
  return (
    <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: nome }}>
      <EstiloDaTelaContexto.Provider value={estilo}>
        <PainelCompleto
          alvo={{ chave: "a", ...alvoDoElemento("g-forma"), escreverExcecoes: () => {} }}
          base={base}
          modelo={modelo}
          aoMudarTodos={(elemento, escrita) => {
            escrito.push(...escrita);
            const r = mudarNoModelo(base, atual, elemento, escrita);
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
const botao = (nome: string | RegExp, onde: Element = div) => [...onde.querySelectorAll("button")].find((b) => (typeof nome === "string" ? b.textContent === nome : nome.test(b.textContent ?? "")));
const esperar = async (pronto: () => boolean) => {
  for (let i = 0; i < 100 && !pronto(); i++) await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
};
async function abrir(arquivo: string, nome: string) {
  escrito = [];
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
  await act(async () => raiz.render(<Tela base={carregarModelo(arquivo)} nome={nome} />));
  await esperar(() => /Equidade/.test(linha(FORMA_A_VISTA[0])?.textContent ?? "") || /Equidade/.test(campo(FORMA_A_VISTA[0])?.value ?? ""));
}
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});
const ANO = "estilo, ano";
const ARTIGO = "estilo, título do artigo";

describe("a forma das referências", () => {
  it("aparecem as três mais usadas, e as outras em “Mostrar todas”", async () => {
    await abrir("abnt.txt", "ABNT");
    const nomes = () => [...div.querySelectorAll<HTMLElement>(".pc-linha[data-propriedade]")].map((l) => l.dataset.propriedade);
    expect(nomes()).toEqual(FORMA_A_VISTA);
    await act(async () => botao(/^Mostrar todas \(8\)/)!.click());
    expect(nomes()).toHaveLength(11);
    // As iniciais só existem quando os prenomes não saem por extenso.
    expect(linha("estilo, partículas nas iniciais").textContent).toContain("os prenomes saem por extenso na lista");
    expect(campo("estilo, partículas nas iniciais").disabled).toBe(true);
  });

  it("cada valor é um pedaço de referência; o modelo guarda o nome da opção, e “Voltar ao estilo” devolve o do estilo", async () => {
    await abrir("abnt.txt", "ABNT");
    expect(campo(ANO).value).toBe("São Paulo: Vértice, 1986");
    escolherNaLista(campo(ANO), "Sachs, I. (1986)");
    await act(async () => {});
    expect(escrito).toEqual([[ANO, "depois dos autores"]]);
    expect(campo(ANO).value).toBe("Sachs, I. (1986)");
    expect(linha(ANO).textContent).toContain("no estilo: São Paulo: Vértice, 1986");
    expect(botao("Voltar tudo ao estilo")).toBeUndefined();
    await act(async () => botao("Voltar ao estilo", linha(ANO))!.click());
    expect(campo(ANO).value).toBe("São Paulo: Vértice, 1986");
    expect(linha(ANO).textContent).toContain("como no estilo da ABNT");
  });

  it("a opção que escreve o exemplo como o estilo também aparece: ela muda outras obras", async () => {
    await abrir("abnt.txt", "ABNT");
    await act(async () => botao(/^Mostrar todas/)!.click());
    const LIVRO = "estilo, título do livro";
    act(() => campo(LIVRO).focus());
    act(() => void campo(LIVRO).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    const opcoes = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);
    expect(opcoes).toHaveLength(6);
    expect(opcoes.filter((o) => /em todas as obras/.test(o ?? ""))).toHaveLength(1);
    expect(opcoes.filter((o) => /como no estilo/.test(o ?? ""))).toHaveLength(1);
  });

  it("“Voltar tudo ao estilo” desfaz todas", async () => {
    await abrir("abnt.txt", "ABNT");
    escolherNaLista(campo(ANO), "Sachs, I. (1986)");
    await act(async () => {});
    escolherNaLista(campo(ARTIGO), "“Equidade na saúde”");
    await act(async () => {});
    await act(async () => botao("Voltar tudo ao estilo")!.click());
    expect([campo(ANO).value, campo(ARTIGO).value]).toEqual(["São Paulo: Vértice, 1986", "Equidade na saúde"]);
    expect(botao(/Voltar/)).toBeUndefined();
  });

  it("o que o estilo não mostra fica apagado, com o motivo (a APA não escreve a cidade)", async () => {
    await abrir("apa.txt", "APA");
    await act(async () => botao(/^Mostrar todas/)!.click());
    const cidade = linha("estilo, entre a cidade e a editora");
    expect(cidade.textContent).toContain("este estilo não mostra a cidade");
    expect(campo("estilo, entre a cidade e a editora").disabled).toBe(true);
    expect(campo(ANO).disabled).toBe(false);
  });
});
