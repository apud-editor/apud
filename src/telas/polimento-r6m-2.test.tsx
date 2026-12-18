// @vitest-environment jsdom
// O polimento da R6m-2 (18/12/2026), aprovado nas prévias: o campo único da gaveta, a janela Importar obras quando nada é
// novo e a caixa de marcar todas, a obra sem autor, os grupos da conferência que abrem e fecham, os endereços curtos do
// Sobre e o cartão da biblioteca que não abriu. O que se vê é conferido no Chrome (documentos/estado/R6m-2.md).
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import type { Referencia } from "../documento/modelo";
import type { Consultador } from "../referencias/buscaDoi";
import type { PedidoDeEndereco } from "../referencias/rede";
import type { Conferencia } from "../trazer/texto/tradutor";
import BuscaDeObra, { fraseDaBuscaNaInternet } from "./BuscaDeObra";
import { ListasDaConferencia } from "./ConferenciaDoTexto";
import Gaveta from "./Gaveta";
import ObrasDaGaveta from "./ObrasDaGaveta";
import { enderecoCurto } from "./Sobre";
import { ObrasParaTrazer } from "./TrazerObras";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const nada = () => {};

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
const desenhar = (no: React.ReactNode) => act(async () => raiz.render(no));
const botao = (texto: string) => Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === texto) as HTMLButtonElement | undefined;
const escrever = (el: HTMLInputElement, valor: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("a frase da linha de buscar na internet", () => {
  it("diz o que foi colado: DOI, ISBN, endereço ou o texto escrito", () => {
    expect(fraseDaBuscaNaInternet("10.1000/freire1996")).toBe("Buscar este DOI na internet");
    expect(fraseDaBuscaNaInternet("978-0-306-40615-7")).toBe("Buscar este ISBN na internet");
    expect(fraseDaBuscaNaInternet("https://exemplo.org/artigo")).toBe("Buscar a obra deste endereço");
    expect(fraseDaBuscaNaInternet("  Pedagogia da autonomia ")).toBe("Buscar “Pedagogia da autonomia” na internet");
  });
});

describe("o campo único da gaveta", () => {
  const obras = [livro("a", "Silva", "Psicologia clínica"), livro("b", "Souza", "O diário de campo")];
  const gaveta = (consultar?: Consultador) =>
    desenhar(<Gaveta referencias={obras} escolhas={[]} nomeDaNorma="ABNT" lerBlocos={() => []} mudancas={new EventTarget()} aoSalvar={nada} aoApagar={nada} aoAbrirEscolhas={nada} aoFechar={nada} {...(consultar ? { consultar } : {})} />);
  const campo = () => div.querySelector<HTMLInputElement>('input[aria-label="Buscar obra, ou colar DOI, ISBN ou endereço"]')!;
  const titulos = () => Array.from(div.querySelectorAll(".obra-da-gaveta__titulo")).map((t) => t.textContent);

  it("escrever filtra as obras deste trabalho e mostra a linha de buscar na internet, com o botão Buscar", async () => {
    await gaveta();
    expect(div.querySelector(".doi-internet")).toBeNull();
    await escrever(campo(), "diário");
    expect(titulos()).toEqual(["O diário de campo"]);
    expect(div.querySelector(".doi-internet__frase")?.textContent).toBe("Buscar “diário” na internet");
    expect(botao("Buscar")?.type).toBe("submit");
  });

  it("um texto que nenhuma obra tem diz isso; um DOI não (a linha de buscar já diz o que fazer)", async () => {
    await gaveta();
    await escrever(campo(), "Pedagogia");
    expect(div.textContent).toContain("Nenhuma obra deste trabalho tem esse texto.");
    await escrever(campo(), "10.1000/freire1996");
    expect(div.textContent).not.toContain("Nenhuma obra deste trabalho tem esse texto.");
    expect(div.querySelector(".doi-internet__frase")?.textContent).toBe("Buscar este DOI na internet");
  });

  it("o Enter (o envio do formulário) busca na internet o que foi escrito", async () => {
    // A consulta fica pendente (sem rede no teste): basta ver que ela foi pedida com o DOI.
    const consultar = vi.fn(() => new Promise(() => {})) as unknown as Consultador;
    await gaveta(consultar);
    await escrever(campo(), "10.1000/freire1996");
    await act(async () => void campo().form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(consultar).toHaveBeenCalled();
    expect((consultar as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toContain("10.1000/freire1996");
    // Buscando: a linha mostra a abelha e "Buscando a obra", e o Cancelar.
    expect(div.querySelector(".doi-internet[data-buscando]")?.textContent).toContain("Buscando a obra");
    expect(botao("Cancelar")).toBeTruthy();
  });
});

describe("a lista das obras achadas pelo título, no campo único", () => {
  // Erro achado na conferência no Chrome: com a lista aberta, escrever outra coisa deixava a lista velha na tela e
  // escondia a linha de buscar. Escrever de novo é outra busca: a lista fecha.
  it("escrever outra coisa com a lista aberta fecha a lista e devolve a linha de buscar", async () => {
    const pedir: PedidoDeEndereco = async () => ({
      ok: true,
      json: { message: { items: [{ type: "book", title: ["Pedagogia da autonomia"], author: [{ family: "Freire", given: "Paulo" }], issued: { "date-parts": [[1996]] } }] } },
    }) as unknown as Awaited<ReturnType<PedidoDeEndereco>>;
    const aoMostrarLista = vi.fn();
    await desenhar(<BuscaDeObra referencias={[]} pedir={pedir} aoAchar={nada} aoEditarRepetida={nada} aoMostrarLista={aoMostrarLista} aoFiltrar={nada} />);
    const campo = div.querySelector<HTMLInputElement>("#busca-de-obra")!;
    await escrever(campo, "Pedagogia da autonomia");
    await act(async () => void campo.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(aoMostrarLista).toHaveBeenLastCalledWith(true);
    expect(div.querySelector(".doi-internet")).toBeNull();
    await escrever(campo, "Pedagogia do oprimido");
    expect(aoMostrarLista).toHaveBeenLastCalledWith(false);
    expect(div.querySelector(".doi-internet__frase")?.textContent).toBe("Buscar “Pedagogia do oprimido” na internet");
  });
});

describe("a janela Importar obras quando nada é novo", () => {
  it("todas já na biblioteca: a faixa diz uma vez, as linhas não levam etiqueta e o pé só tem Fechar", async () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, livro("x", "Silva", "Um livro novo"), "2026-12-06T10:00:00Z");
    const aoFechar = vi.fn();
    await desenhar(<ObrasParaTrazer obras={[{ referencia: livro("a", "Silva", "Um livro novo"), perdas: [] }]} introducao="1 obra · de “a.bib”" existentes={[]} biblioteca={biblioteca} tambemNoTrabalho={false} aoTrazer={() => null} aoFechar={aoFechar} />);
    expect(document.querySelector(".ob-imp__nada")?.textContent).toBe("A obra já está na biblioteca. Não há nada para importar.");
    expect(document.body.textContent).not.toContain("já está na biblioteca ");
    expect(document.querySelector(".ob-imp__linha .ap-etiqueta")).toBeNull();
    expect(botao("Cancelar")).toBeUndefined();
    expect(botao("Importar")).toBeUndefined();
    await act(async () => botao("Fechar")!.click());
    expect(aoFechar).toHaveBeenCalled();
  });

  it("com obras novas, a caixa de marcar todas e a conta de quantas vão", async () => {
    const obras = [livro("a", "Silva", "Um"), livro("b", "Souza", "Dois")].map((referencia) => ({ referencia, perdas: [] }));
    await desenhar(<ObrasParaTrazer obras={obras} introducao="2 obras · de “a.bib”" existentes={[]} biblioteca={null} tambemNoTrabalho={false} aoTrazer={() => null} aoFechar={nada} />);
    expect(document.querySelector(".ob-imp__nada")).toBeNull();
    const mestra = () => document.querySelector<HTMLElement>('.ob-imp__resumo [role="checkbox"]')!;
    expect(mestra().getAttribute("aria-checked")).toBe("true");
    expect(document.querySelector(".ob-imp__quantas")?.textContent).toBe("2 de 2 selecionadas");
    await act(async () => mestra().click());
    expect(document.querySelector(".ob-imp__quantas")?.textContent).toBe("0 de 2 selecionadas");
    expect(botao("Importar")!.disabled).toBe(true);
    await act(async () => mestra().click());
    expect(botao("Importar 2 obras")!.disabled).toBe(false);
  });
});

describe("a obra sem autor na gaveta", () => {
  it("começa pelo título (com o ano), e o “sem autor” fica em letra de apoio", () => {
    const semAutor = { id: "s", tipo: "livro", autores: [], titulo: "Constituição comentada", data: { ano: 2019 } } as unknown as Referencia;
    const html = renderToStaticMarkup(
      <ObrasDaGaveta obras={[semAutor]} anos={{ s: "2019" }} citacoes={new Map()} nosBlocos={new Map()} marcas={{}} foraDaLista={[]} aoEditar={nada} aoNovoCapitulo={nada} aoApagar={nada} />,
    );
    expect(html).toMatch(/<b>Constituição comentada<\/b> \(2019\)/);
    expect(html).toContain('<span class="obra-da-gaveta__apoio">sem autor</span>');
  });
});

describe("os grupos da conferência", () => {
  const conferencia: Conferencia = {
    reconhecido: { titulos: 0, paragrafos: 1, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0 },
    simples: [{ rotulo: "Subscrito (ficou como texto comum)", ocorrencias: [{ detalhe: "H2O" }] }],
    naoVeio: [
      { rotulo: "Comentário", ocorrencias: [{ detalhe: "Conferir a página" }] },
      { rotulo: "Imagem (insira pela Figura)", ocorrencias: [{}, {}] },
    ],
    sugestoes: [],
  };

  it("cada grupo abre e fecha, com a conta numa etiqueta; só o primeiro vem aberto", () => {
    const html = renderToStaticMarkup(<ListasDaConferencia conferencia={conferencia} />);
    const detalhes = html.match(/<details class="cf-detalhes"[^>]*>/g)!;
    expect(detalhes).toHaveLength(2);
    expect(detalhes[0]).toContain("open");
    expect(detalhes[1]).not.toContain("open");
    expect(html).toContain('<span class="cf-nome">Comentário</span><span class="ap-etiqueta"');
    // O grupo sem textos para mostrar não abre: é só a linha, com a conta.
    expect(html).toMatch(/<div class="cf-cabeca">.*Imagem \(insira pela Figura\).*>2</);
  });

  it("sem nada em “Não veio”, o primeiro de “Ficou como texto simples” vem aberto", () => {
    const html = renderToStaticMarkup(<ListasDaConferencia conferencia={{ ...conferencia, naoVeio: [] }} />);
    expect(html).toMatch(/<details class="cf-detalhes" open/);
  });
});

describe("o Sobre", () => {
  it("o endereço aparece curto, sem o https:// e sem a barra do fim", () => {
    expect(enderecoCurto("https://citationstyles.org/")).toBe("citationstyles.org");
    expect(enderecoCurto("https://github.com/Juris-M/citeproc-js")).toBe("github.com/Juris-M/citeproc-js");
    expect(enderecoCurto("http://exemplo.org")).toBe("exemplo.org");
  });
});

describe("a gaveta na coluna estreita (a 1000 px)", () => {
  // Erro achado na foto a 1000 px: a regra que deixa "Selecionar" só com o ícone escondia também o nome da ordem.
  it("só o Selecionar perde o nome; a ordem continua com o nome", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/estilo/citar.css", "utf-8");
    const regra = css.slice(css.indexOf("@media (max-width: 1100px)"));
    expect(regra).toMatch(/^@media \(max-width: 1100px\) \{\s*\.obras-da-gaveta__selecionar \.ap-botao\[aria-pressed\] \.ap-botao__texto \{/);
  });
});
