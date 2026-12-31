// @vitest-environment jsdom
// R8b (o resto da linha 5 da lista final; pendência 43a): na coluna Referências de um trabalho, fechar a coluna com uma
// obra pela metade jogava fora o que foi escrito, sem aviso. Agora vale a regra da janela da Biblioteca: o rascunho fica,
// "Obra não salva" traz "Continuar", que reabre a coluna no formulário, como estava. A tela de mentira daqui abre e fecha a
// coluna como a TelaDoTrabalho (o painel da direita) e usa o mesmo `useObraPelaMetade`.

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { LugarDosAvisos, limparOsAvisos } from "../pecas/Aviso";
import Gaveta from "./Gaveta";
import { AVISO_DA_OBRA_NAO_SALVA, useObraPelaMetade } from "./obra-pela-metade";
import { chaveDoRascunho, esquecerOsRascunhosDasObras, LUGAR_DA_BIBLIOTECA, lugarDoTrabalho, moverOsRascunhos, rascunhoDaObra } from "./obras/rascunho-da-obra";
import { escreverNo } from "../editor/titulo-no-teste";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const DOI = { ok: true, json: { message: { type: "book", title: ["Um livro do DOI"], author: [{ family: "Costa", given: "Ana" }], issued: { "date-parts": [[2019]] }, publisher: "Vozes", "publisher-location": "Petrópolis" } } };
const nada = () => {};
const RELATO = lugarDoTrabalho("2026-12-01T10:00:00.000Z", "Relato.apud");
const ARTIGO = lugarDoTrabalho("2026-12-05T10:00:00.000Z", "Artigo.apud");

type Painel = "referencias" | "previa" | null;
let mudarPainel: (p: Painel) => void = () => {};
let sair: () => void = () => {};
let salvas: Referencia[] = [];

/** A tela do trabalho, de mentira: a coluna Referências (ou a Prévia) no painel da direita. */
function Trabalho({ lugar, referencias, inicio = null }: { lugar: string; referencias: Referencia[]; inicio?: Painel }) {
  const [painel, setPainel] = useState<Painel>(inicio);
  mudarPainel = setPainel;
  const obra = useObraPelaMetade({ lugar, colunaAberta: painel === "referencias", abrirAColuna: () => setPainel("referencias") });
  sair = obra.aoSair;
  return painel === "referencias" ? (
    <Gaveta
      referencias={referencias}
      escolhas={[]}
      nomeDaNorma="ABNT"
      lerBlocos={() => []}
      mudancas={new EventTarget()}
      aoSalvar={(r) => salvas.push(r)}
      aoApagar={nada}
      aoAbrirEscolhas={nada}
      aoFechar={() => setPainel(null)}
      consultar={async () => DOI as never}
      rascunhos={{ lugar, aoMudar: obra.aoMudar, retomar: obra.retomar }}
    />
  ) : painel === "previa" ? (
    <div className="previa-de-mentira" />
  ) : null;
}

describe("a obra pela metade na coluna Referências (R8b, pendência 43a)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const esperar = (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const clicar = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
  const botao = (texto: string, onde: ParentNode = document) => Array.from(onde.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent?.trim() === texto || b.getAttribute("aria-label") === texto);
  const coluna = () => div.querySelector<HTMLElement>(".gaveta-referencias");
  const titulo = () => coluna()?.querySelector<HTMLElement>('[contenteditable][id$="-titulo"]') ?? null;
  const escrever = (campo: HTMLElement, valor: string) =>
    act(async () => {
      escreverNo(campo, valor);
    });
  const aviso = () => document.querySelector(".ap-aviso")?.textContent ?? "";
  const continuar = () => clicar(botao("Continuar", document.querySelector(".ap-aviso")!));
  const abrirTrabalho = async (lugar = RELATO, referencias: Referencia[] = [], inicio: Painel = "referencias") => {
    await act(async () =>
      raiz.render(
        <>
          <Trabalho key={lugar} lugar={lugar} referencias={referencias} inicio={inicio} />
          <LugarDosAvisos />
        </>,
      ),
    );
    await esperar();
  };
  const novaObra = async () => {
    await clicar(botao("Nova obra", coluna()!));
    await esperar();
  };

  beforeEach(() => {
    esquecerOsRascunhosDasObras();
    limparOsAvisos();
    salvas = [];
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    limparOsAvisos();
    esquecerOsRascunhosDasObras();
  });

  it("o ✕ (ou o Alt+R) com algo escrito: a coluna fecha, avisa “Obra não salva”, e “Continuar” a reabre no formulário, como estava", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Uma obra pela metade");
    await clicar(botao("Fechar as Referências", coluna()!));
    expect(coluna()).toBeNull();
    expect(aviso()).toContain(AVISO_DA_OBRA_NAO_SALVA);
    await continuar();
    await esperar();
    expect(coluna()).not.toBeNull();
    expect(titulo()?.textContent).toBe("Uma obra pela metade");
  });

  it("abrir outro painel no lugar da coluna (a Prévia) faz o mesmo", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Pela metade");
    await act(async () => mudarPainel("previa"));
    expect(div.querySelector(".previa-de-mentira")).not.toBeNull();
    expect(aviso()).toContain(AVISO_DA_OBRA_NAO_SALVA);
    await continuar();
    await esperar();
    expect(titulo()?.textContent).toBe("Pela metade");
  });

  it("sem nada escrito, fecha sem aviso; “Cancelar” descarta; salvar apaga o rascunho", async () => {
    await abrirTrabalho();
    await novaObra();
    await clicar(botao("Fechar as Referências", coluna()!));
    expect(aviso()).toBe("");
    // Cancelar descarta: fechar depois não avisa, e "Nova obra" abre vazia.
    await act(async () => mudarPainel("referencias"));
    await novaObra();
    await escrever(titulo()!, "Para descartar");
    await clicar(botao("Cancelar", coluna()!));
    await clicar(botao("Fechar as Referências", coluna()!));
    expect(aviso()).toBe("");
    await act(async () => mudarPainel("referencias"));
    await novaObra();
    expect(titulo()?.textContent).toBe("");
    expect(rascunhoDaObra(chaveDoRascunho(RELATO))).toBeUndefined();
  });

  it("“Nova obra” também volta com o rascunho", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Ainda não terminei");
    await clicar(botao("Fechar as Referências", coluna()!));
    limparOsAvisos();
    await act(async () => mudarPainel("referencias"));
    await novaObra();
    expect(titulo()?.textContent).toBe("Ainda não terminei");
  });

  it("a obra achada na busca abre com os dados dela, e não com o rascunho de “Nova obra” (R17d)", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Ainda não terminei");
    await clicar(botao("Fechar as Referências", coluna()!));
    limparOsAvisos();
    await act(async () => mudarPainel("referencias"));
    await escrever(coluna()!.querySelector<HTMLInputElement>("#busca-de-obra")!, "10.1234/livro.2019.7");
    await clicar(botao("Buscar", coluna()!));
    await esperar(120);
    expect(titulo()?.textContent).toBe("Um livro do DOI");
    // O rascunho de "Nova obra" fica: nem escrever na obra achada, nem fechar, nem cancelar o apaga.
    await escrever(titulo()!, "Um livro do DOI, corrigido");
    await clicar(botao("Fechar as Referências", coluna()!));
    await continuar();
    await esperar();
    expect(titulo()?.textContent).toBe("Um livro do DOI, corrigido");
    await clicar(botao("Cancelar", coluna()!));
    await novaObra();
    expect(titulo()?.textContent).toBe("Ainda não terminei");
  });

  it("“Editar”: o rascunho é daquela obra; salvar o apaga", async () => {
    const obras = [livro("a", "Silva", "Clínica e cuidado"), livro("b", "Souza", "Escuta no CAPS")];
    await abrirTrabalho(RELATO, obras);
    const editar = async (t: string) => {
      const linha = Array.from(coluna()!.querySelectorAll(".obra-da-gaveta")).find((l) => l.textContent?.includes(t))!;
      await clicar(linha.querySelector(".obra-da-gaveta__resumo"));
      await clicar(botao("Editar", coluna()!));
      await esperar();
    };
    await editar("Escuta no CAPS");
    await escrever(titulo()!, "Escuta no CAPS II");
    await clicar(botao("Fechar as Referências", coluna()!));
    expect(aviso()).toContain(AVISO_DA_OBRA_NAO_SALVA);
    limparOsAvisos();
    await act(async () => mudarPainel("referencias"));
    await editar("Clínica e cuidado");
    expect(titulo()?.textContent).toBe("Clínica e cuidado");
    await clicar(botao("Cancelar", coluna()!));
    await editar("Escuta no CAPS");
    expect(titulo()?.textContent).toBe("Escuta no CAPS II");
    await clicar(botao("Salvar", coluna()!));
    expect(salvas.map((r) => r.titulo)).toEqual(["Escuta no CAPS II"]);
    expect(rascunhoDaObra(chaveDoRascunho(RELATO, "b"))).toBeUndefined();
  });

  it("a obra achada pela busca volta com a faixa “de onde vieram os dados” (pendência 43b)", async () => {
    await abrirTrabalho();
    // Na coluna, a busca na internet é o campo único do alto da lista.
    await escrever(coluna()!.querySelector<HTMLInputElement>("#busca-de-obra")!, "10.1234/livro.2019.7");
    await clicar(botao("Buscar", coluna()!));
    await esperar(120);
    expect(titulo()?.textContent).toBe("Um livro do DOI");
    const faixa = coluna()!.querySelector(".fr-aviso")?.textContent ?? "";
    expect(faixa).toContain("Confira cada campo");
    await escrever(titulo()!, "Um livro do DOI, corrigido");
    await clicar(botao("Fechar as Referências", coluna()!));
    await continuar();
    await esperar();
    expect(titulo()?.textContent).toBe("Um livro do DOI, corrigido");
    expect(coluna()!.querySelector(".fr-aviso")?.textContent).toBe(faixa);
  });

  it("sair do trabalho com uma obra pela metade: o rascunho espera a volta, e a volta avisa", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Para depois");
    // Sai (a tela do trabalho some), passa por outro trabalho e volta.
    sair();
    await act(async () => raiz.render(<LugarDosAvisos />));
    expect(aviso()).toBe("");
    await abrirTrabalho(ARTIGO, [], null);
    expect(aviso()).toBe("");
    await abrirTrabalho(RELATO, [], null);
    expect(aviso()).toContain(AVISO_DA_OBRA_NAO_SALVA);
    await continuar();
    await esperar();
    expect(titulo()?.textContent).toBe("Para depois");
    // Visto o aviso, ele não volta na próxima abertura.
    limparOsAvisos();
    await act(async () => raiz.render(<LugarDosAvisos />));
    await abrirTrabalho(RELATO, [], null);
    expect(aviso()).toBe("");
  });

  it("o rascunho de um trabalho não aparece em outro trabalho nem na Biblioteca; trocar o nome do arquivo o leva junto", async () => {
    await abrirTrabalho(RELATO);
    await novaObra();
    await escrever(titulo()!, "Só do Relato");
    await clicar(botao("Fechar as Referências", coluna()!));
    limparOsAvisos();
    await abrirTrabalho(ARTIGO);
    await novaObra();
    expect(titulo()?.textContent).toBe("");
    expect(rascunhoDaObra(chaveDoRascunho(LUGAR_DA_BIBLIOTECA))).toBeUndefined();
    const renomeado = lugarDoTrabalho("2026-12-01T10:00:00.000Z", "Relato final.apud");
    moverOsRascunhos(RELATO, renomeado);
    expect(rascunhoDaObra(chaveDoRascunho(renomeado))?.formulario.texto.titulo).toBe("Só do Relato");
    expect(rascunhoDaObra(chaveDoRascunho(RELATO))).toBeUndefined();
  });

  it("“Continuar” de um rascunho que já foi salvo (ou descartado) não abre nada", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Uma obra");
    await clicar(botao("Fechar as Referências", coluna()!));
    esquecerOsRascunhosDasObras();
    await continuar();
    expect(coluna()).toBeNull();
  });
  const esc = (alvo: Element) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));

  it("o Esc no formulário com algo escrito (R8a + R8b): fecha o formulário e não a coluna, guarda o rascunho e avisa; “Continuar” volta", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Pelo Esc");
    await esc(titulo()!);
    expect(coluna()).not.toBeNull();
    expect(titulo()).toBeNull();
    expect(aviso()).toContain(AVISO_DA_OBRA_NAO_SALVA);
    expect(rascunhoDaObra(chaveDoRascunho(RELATO))).toBeDefined();
    // Fechar a coluna depois não repete o aviso.
    await clicar(botao("Continuar", document.querySelector(".ap-aviso")!));
    await esperar();
    expect(titulo()?.textContent).toBe("Pelo Esc");
  });

  it("o Esc no formulário sem nada escrito fecha só o formulário, sem aviso; “Nova obra” abre vazia", async () => {
    await abrirTrabalho();
    await novaObra();
    await esc(titulo()!);
    expect(coluna()).not.toBeNull();
    expect(titulo()).toBeNull();
    expect(aviso()).toBe("");
    await novaObra();
    expect(titulo()?.textContent).toBe("");
  });

  it("depois do Esc com algo escrito, fechar a coluna não avisa de novo; “Nova obra” volta com o rascunho", async () => {
    await abrirTrabalho();
    await novaObra();
    await escrever(titulo()!, "Uma vez só");
    await esc(titulo()!);
    limparOsAvisos();
    await clicar(botao("Fechar as Referências", coluna()!));
    expect(aviso()).toBe("");
    await act(async () => mudarPainel("referencias"));
    await novaObra();
    expect(titulo()?.textContent).toBe("Uma vez só");
  });
});
