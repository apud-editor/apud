// @vitest-environment jsdom
// R14c: os achados pequenos da revisão da tela (R13) que se conferem sem o Chrome. O número é o do achado.
import { readFileSync } from "node:fs";
import { act, createElement, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Referencia } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";
import { Menu } from "../pecas/Menu";
import { CampoDeBusca } from "../pecas/CampoDeBusca";
import { ordenarParaGaveta } from "../referencias/lista";
import { separarAEscolha } from "../trazer/texto/abrir";
import { SemObras } from "../editor/FonteDaObra";
import { nomeDaCopiaDoTrabalho } from "./trabalhos/nome-da-copia";
import { ordenar } from "./trabalhos/lembrancas";
import Gaveta from "./Gaveta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const css = (nome: string) => readFileSync(`src/estilo/${nome}.css`, "utf-8");
const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: sobrenome ? [{ sobrenome, prenomes: "Ana" }] : [], titulo, data: { ano: 2019 } }) as Referencia;

describe("25: “Autor (A–Z)” põe a obra sem autor pelo título", () => {
  it("no meio das outras", () => {
    const obras = [livro("z", "Zago", "Zelo"), livro("sem", "", "Manual de escuta"), livro("a", "Alves", "Clínica")];
    expect(ordenarParaGaveta(obras).map((o) => o.id)).toEqual(["a", "sem", "z"]);
  });
});

describe("27: a cópia diz que é cópia no começo do nome", () => {
  it("“(cópia)”, “(cópia 2)”, sem acumular", () => {
    expect(nomeDaCopiaDoTrabalho("Ensaio", ["Ensaio"])).toBe("(cópia) Ensaio");
    expect(nomeDaCopiaDoTrabalho("Ensaio", ["Ensaio", "(cópia) Ensaio"])).toBe("(cópia 2) Ensaio");
    expect(nomeDaCopiaDoTrabalho("(cópia) Ensaio", ["Ensaio", "(cópia) Ensaio"])).toBe("(cópia 2) Ensaio");
    expect(nomeDaCopiaDoTrabalho("Ensaio (cópia)", ["Ensaio (cópia)"])).toBe("(cópia) Ensaio (cópia)");
  });

  it("na ordem por nome, a cópia fica junto do original", () => {
    const linhas = ["Zebra", "(cópia 2) Ensaio", "Ensaio", "(cópia) Ensaio", "Artigo"].map((nome) => ({ arquivo: `${nome}.apud`, modificado: 0 }));
    expect(ordenar(linhas, "nome").map((l) => l.arquivo.replace(".apud", ""))).toEqual(["Artigo", "Ensaio", "(cópia) Ensaio", "(cópia 2) Ensaio", "Zebra"]);
  });
});

describe("35: escolher só PDF", () => {
  const arquivo = (nome: string) => new File(["x"], nome);
  it("diz que o programa não importa PDF, com a lista de formatos", () => {
    const r = separarAEscolha([arquivo("tese.pdf")]);
    expect("erro" in r && r.erro).toMatch(/^O programa não importa PDF\. Escolha um arquivo .*\.docx/);
  });
  it("só imagem continua pedindo o texto", () => {
    const r = separarAEscolha([arquivo("foto.png")]);
    expect("erro" in r && r.erro).toMatch(/^Escolha também o texto/);
  });
});

describe("as peças", () => {
  const m = montagem();

  it("30/31: a busca tem a lupa; o ✕ só com texto, limpa e devolve o cursor", async () => {
    function Teste() {
      const [v, setV] = useState("abc");
      return <CampoDeBusca rotulo="Buscar trabalho" value={v} onChange={setV} />;
    }
    await m.desenhar(<Teste />);
    const input = m.div.querySelector("input")!;
    expect(input.getAttribute("aria-label")).toBe("Buscar trabalho");
    expect(m.div.querySelector('[data-icone="buscar"]')).not.toBeNull();
    await m.clicar(m.div.querySelector('[aria-label="Limpar a busca"]')!);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(m.div.querySelector('[aria-label="Limpar a busca"]')).toBeNull();
  });

  it("18: a seta pinta a linha e o leitor a anuncia; o ✓ fica no que já é", async () => {
    const ancora = document.createElement("button");
    document.body.appendChild(ancora);
    await m.desenhar(
      <Menu
        rotulo="Tipos"
        papel="lista"
        ancora={{ current: ancora }}
        aoFechar={() => {}}
        itens={[
          { tipo: "item", id: "a", rotulo: "Título", marcado: true, naSeta: false, aoEscolher: () => {} },
          { tipo: "item", id: "b", rotulo: "Citação", naSeta: true, aoEscolher: () => {} },
        ]}
      />,
    );
    const linhas = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
    expect(linhas.map((l) => l.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(linhas.map((l) => l.hasAttribute("data-marcado"))).toEqual([true, false]);
    expect(linhas.map((l) => l.hasAttribute("data-na-seta"))).toEqual([false, true]);
    ancora.remove();
  });

  it("16: sem obras, a janelinha diz e dá o botão de cadastrar", async () => {
    const aoCadastrar = vi.fn();
    await m.desenhar(<SemObras aoCadastrar={aoCadastrar} />);
    expect(m.div.textContent).toContain("Nenhuma obra cadastrada ainda.");
    await m.clicar(m.div.querySelector("button")!);
    expect(aoCadastrar).toHaveBeenCalled();
  });

  it("13: a obra nova aparece aberta, e a busca que a esconderia se limpa", async () => {
    function Trabalho() {
      const [obras, setObras] = useState([livro("a", "Alves", "Clínica")]);
      return createElement(Gaveta, {
        referencias: obras,
        escolhas: [],
        nomeDaNorma: "ABNT",
        lerBlocos: () => [],
        mudancas: new EventTarget(),
        aoSalvar: (r: Referencia) => setObras((antes) => [...antes, r]),
        aoApagar: () => {},
        aoAbrirEscolhas: () => {},
        aoFechar: () => {},
      });
    }
    await m.desenhar(<Trabalho />);
    const escrever = async (el: HTMLInputElement, texto: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
    const botao = (nome: string) => Array.from(m.div.querySelectorAll("button")).find((b) => b.textContent?.trim() === nome);
    await escrever(m.div.querySelector<HTMLInputElement>('input[type="search"], input[aria-label^="Buscar"]')!, "Alves");
    await m.clicar(botao("Nova obra")!);
    const campo = (rotulo: RegExp) => {
      const l = Array.from(m.div.querySelectorAll("label")).find((x) => rotulo.test(x.textContent ?? ""))!;
      return document.getElementById(l.htmlFor) as HTMLInputElement;
    };
    await escrever(campo(/^Título/), "Manual novo");
    await escrever(m.div.querySelector<HTMLInputElement>('input[aria-label*="obrenome"], input[id*="sobrenome"]') ?? campo(/Sobrenome/), "Borges");
    await act(async () => void m.div.querySelector<HTMLFormElement>("form.form-ref")!.requestSubmit());
    expect(m.div.querySelector(".obra-da-gaveta__aberta")?.closest("li")?.textContent).toContain("Manual novo");
    expect(m.div.querySelector<HTMLInputElement>('input[aria-label^="Buscar"]')!.value).toBe("");
  });
});

describe("o que é só de estilo (o resto se confere no Chrome)", () => {
  it("14: na coluna Referências só a lista rola", () => {
    expect(css("obras")).toMatch(/\[data-lista\][^{]*\{[^}]*overflow: hidden/);
  });
  it("22: as linhas das Configurações não se espremem", () => {
    expect(css("configuracoes")).toMatch(/\.cfg-assunto \{[^}]*flex: none/);
  });
  it("23: “Idioma do trecho” é um cartão só", () => {
    expect(css("janelinhas-do-texto")).toMatch(/\.jx-idiomas > \.ap-menu \{[^}]*box-shadow: none/);
  });
  it("26: o cartão escolhido fica cinza inteiro", () => {
    expect(css("trabalhos")).toMatch(/\.tt-cartao\[data-escolhido\] \{[^}]*background: var\(--marcado\)/);
  });
  it("29: o nome da pasta leva a dica com o nome inteiro", () => {
    expect(readFileSync("src/telas/trabalhos/ColunaDosTrabalhos.tsx", "utf-8")).toContain('className="tt-lugar__nome tt-pasta__nome" data-dica={p}');
  });
});
