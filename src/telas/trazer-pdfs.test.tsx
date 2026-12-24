// @vitest-environment jsdom
// A tela de importar PDFs (5f-5a): as contas (trazer-pdfs.ts) e o que se desenha. A janela vai num portal em document.body
// (R6m-2), que a renderToStaticMarkup não desenha: as janelas são montadas de verdade, e a lista, que não é janela, continua
// em renderToStaticMarkup.

import { act } from "react";
import { createRoot } from "react-dom/client";
import type { ReactElement } from "react";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { AVISO_DO_DOI_DE_OUTRA_OBRA } from "../pdf/achados";
import type { LeituraDoPdf } from "../pdf/ler-obra";
import { MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, MENSAGEM_DO_PDF_SO_IMAGEM, type DesfechoDoPdf } from "../pdf/obra-do-pdf";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import FormularioDeReferencia from "./FormularioDeReferencia";
import { ListaParaConferir, ObrasParaTrazer } from "./TrazerObras";
import TrazerPdfs from "./TrazerPdfs";
import { buscaDeUmPdf, buscaPeloTituloDe, introducaoDosPdfs, listaDosPdfs } from "./trazer-pdfs";

const artigo = (id: string, titulo: string, doi = `10.1590/${id}`): Referencia => ({ id, tipo: "artigo", autores: [{ sobrenome: "Freire", prenomes: "P." }], titulo, data: { ano: 2003 }, doi }) as unknown as Referencia;
const leitura = (extra: Partial<LeituraDoPdf> = {}): LeituraDoPdf => ({ nome: "a.pdf", primeiraPagina: "Pedagogia da autonomia", semTexto: false, ...extra });
const achou = (nome: string, referencia: Referencia, avisos: string[] = [], via: "doi" | "isbn" = "doi"): DesfechoDoPdf => ({ tipo: "achou", nome, referencia, avisos, origem: via === "doi" ? "Crossref" : "BrasilAPI", via, leitura: leitura({ nome }) });
const nada = () => {};
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monta o elemento (uma janela, que vai para document.body) e devolve o que ficou no documento. */
async function janelaDesenhada(el: ReactElement, soOPrimeiroQuadro = false): Promise<string> {
  const lugar = document.createElement("div");
  document.body.appendChild(lugar);
  const raiz = createRoot(lugar);
  if (soOPrimeiroQuadro) act(() => raiz.render(el));
  else await act(async () => raiz.render(el));
  const html = document.body.innerHTML;
  act(() => raiz.unmount());
  lugar.remove();
  return html;
}

describe("o que um PDF só deixa pronto no campo de buscar", () => {
  it("com DOI achado: o DOI no campo, a busca já roda, e o PDF vai junto para conferir o título", () => {
    expect(buscaDeUmPdf(leitura({ identificador: { tipo: "doi", doi: "10.1590/x", onde: "texto" } }))).toEqual({
      texto: "10.1590/x",
      buscarJa: true,
      doPdf: { nome: "a.pdf", primeiraPagina: "Pedagogia da autonomia" },
    });
  });

  it("com ISBN achado: o ISBN no campo e a busca já roda", () => {
    expect(buscaDeUmPdf(leitura({ identificador: { tipo: "isbn", isbn: "9788535914849" } }))).toMatchObject({ texto: "9788535914849", buscarJa: true });
  });

  it("sem nada: o título que se leu no campo, sem buscar, com a mensagem que diz que não achou", () => {
    const b = buscaDeUmPdf(leitura({ nome: "relatorio.pdf", titulo: "A escola e o letramento" }));
    expect(b).toEqual({
      texto: "A escola e o letramento",
      buscarJa: false,
      aviso: `${MENSAGEM_DO_PDF_SEM_IDENTIFICADOR} Escrevi o título que li em “relatorio.pdf”; confira e busque.`,
    });
  });

  it("sem nada e sem título confiável: o campo abre vazio", () => {
    expect(buscaDeUmPdf(leitura())).toEqual({ texto: "", buscarJa: false, aviso: `${MENSAGEM_DO_PDF_SEM_IDENTIFICADOR} Escreva o título da obra para buscar.` });
  });

  it("o PDF só de imagem diz isso", () => {
    expect(buscaDeUmPdf(leitura({ semTexto: true })).aviso).toContain(MENSAGEM_DO_PDF_SO_IMAGEM);
  });

  it("buscar pelo título de um PDF da lista abre a busca preenchida", () => {
    expect(buscaPeloTituloDe({ nome: "b.pdf", motivo: "algo", titulo: "Título lido" })).toEqual({ texto: "Título lido", buscarJa: false, aviso: "algo Escrevi o título que li em “b.pdf”; confira e busque." });
  });
});

describe("a lista de vários PDFs", () => {
  const desfechos: DesfechoDoPdf[] = [
    achou("1.pdf", artigo("aaaa", "Pedagogia da autonomia")),
    { tipo: "sem-obra", nome: "2.pdf", motivo: MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, titulo: "Título do dois" },
    achou("3.pdf", artigo("aaaa", "Letramento digital"), [AVISO_DO_DOI_DE_OUTRA_OBRA], "doi"),
    achou("4.pdf", artigo("dddd", "O cortiço"), [], "isbn"),
    { tipo: "cancelada", nome: "5.pdf" },
  ];
  const { obras, semObra } = listaDosPdfs(desfechos, ["eeee"], () => 0.123456);

  it("separa as obras achadas dos PDFs sem obra, na ordem, e deixa de fora os cancelados", () => {
    expect(obras.map((o) => o.referencia.titulo)).toEqual(["Pedagogia da autonomia", "Letramento digital", "O cortiço"]);
    expect(semObra).toEqual([{ nome: "2.pdf", motivo: MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, titulo: "Título do dois" }]);
  });

  it("cada obra diz de onde veio, e o aviso do DOI de outra obra fica à vista só nela", () => {
    expect(obras.map((o) => o.nota)).toEqual(["pelo DOI achado em 1.pdf", "pelo DOI achado em 3.pdf", "pelo ISBN achado em 4.pdf"]);
    expect(obras.map((o) => o.alerta)).toEqual([undefined, AVISO_DO_DOI_DE_OUTRA_OBRA, undefined]);
    expect(obras[2].origemDaBusca).toMatchObject({ servico: "BrasilAPI", busca: "isbn", doPdf: "4.pdf" });
  });

  it("os códigos não se repetem entre as obras lidas juntas", () => {
    const ids = obras.map((o) => o.referencia.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toBe("aaaa");
    expect(ids).not.toContain("eeee");
  });

  it("a frase do alto", () => {
    expect(introducaoDosPdfs(4, 3)).toBe("Li 4 PDFs e achei 3 obras.");
    expect(introducaoDosPdfs(1, 1)).toContain("Li 1 PDF e achei 1 obra.");
    expect(introducaoDosPdfs(2, 0)).toBe("Li 2 PDFs e não achei nenhuma obra.");
  });
});

describe("o que se desenha", () => {
  const obras = [
    { referencia: artigo("a", "Pedagogia da autonomia"), perdas: [], nota: "pelo DOI achado em freire.pdf" },
    { referencia: artigo("b", "Letramento digital"), perdas: [], alerta: AVISO_DO_DOI_DE_OUTRA_OBRA },
    { referencia: artigo("c", "Já tenho"), perdas: [] },
  ];
  const lista = renderToStaticMarkup(<ListaParaConferir obras={obras} marcadas={new Set([0, 1])} repetidas={new Map([[2, "biblioteca" as const]])} aoMarcar={nada} aoConferir={nada} />);

  it("a linha diz como a obra foi achada", () => {
    expect(lista).toContain("pelo DOI achado em freire.pdf");
  });

  it("\"já está na biblioteca\" é uma etiqueta com destaque, e não só o texto cinza", () => {
    expect(lista).toMatch(/<span class="ap-etiqueta"[^>]*>já está na biblioteca<\/span>/);
    expect(lista.match(/já está na biblioteca/g)).toHaveLength(1);
  });

  it("o aviso do DOI de outra obra fica à vista na linha", () => {
    expect(lista).toContain(`<span class="ob-imp__alerta">${AVISO_DO_DOI_DE_OUTRA_OBRA}</span>`);
  });

  const semObra = [{ nome: "relatorio-final.pdf", motivo: MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, titulo: "A escola" }, { nome: "escaneado.pdf", motivo: MENSAGEM_DO_PDF_SO_IMAGEM }];
  const telaDe = () =>
    janelaDesenhada(<ObrasParaTrazer obras={obras} semObra={semObra} aoBuscarPeloTitulo={nada} introducao="Li 5 PDFs e achei 3 obras." existentes={[]} biblioteca={null} tambemNoTrabalho aoTrazer={() => null} aoFechar={nada} />);

  it("os PDFs sem obra ficam à parte, cada um com o nome, o motivo e o botão de buscar pelo título", async () => {
    const tela = await telaDe();
    expect(tela).toContain("Não achei a obra (2)");
    expect(tela).toContain("relatorio-final.pdf");
    expect(tela).toContain(MENSAGEM_DO_PDF_SO_IMAGEM);
    expect(tela.match(/>Buscar pelo título</g)).toHaveLength(2);
    // A parte dos achados vem antes da dos não achados.
    expect(tela.indexOf("Não achei a obra")).toBeGreaterThan(tela.indexOf("Letramento digital"));
  });

  it("as obras achadas vêm marcadas, e o botão diz quantas", async () => {
    expect(await telaDe()).toContain("Importar 3 obras");
  });

  it("sem PDF sem obra, a parte não aparece", async () => {
    expect(await janelaDesenhada(<ObrasParaTrazer obras={obras} introducao="" existentes={[]} biblioteca={null} tambemNoTrabalho aoTrazer={() => null} aoFechar={nada} />)).not.toContain("Não achei a obra");
  });

  it("dentro de um trabalho, a obra já na biblioteca vem marcada para usar a que já está, com a etiqueta (R0c-3); na Biblioteca, desmarcada", async () => {
    const { biblioteca } = cadastrarNaBiblioteca(BIBLIOTECA_VAZIA, artigo("x", "Já tenho", "10.1590/c"), "2026-12-06T10:00:00Z");
    const t = await janelaDesenhada(<ObrasParaTrazer obras={obras} introducao="" existentes={[]} biblioteca={biblioteca} tambemNoTrabalho aoTrazer={() => null} aoFechar={nada} />);
    expect(t).toContain("Importar 3 obras");
    // W22 (R9b): marcada, a etiqueta diz o que o marcado faz.
    expect(t).toMatch(/<span class="ap-etiqueta"[^>]*>já está na biblioteca: usa a mesma<\/span>/);
    expect(t).toContain(">Importar como obra nova<");
    expect(t).toContain("Usar neste trabalho");
    const p = await janelaDesenhada(<ObrasParaTrazer obras={obras} introducao="" existentes={[]} biblioteca={biblioteca} tambemNoTrabalho={false} aoTrazer={() => null} aoFechar={nada} />);
    expect(p).toContain("Importar 2 obras");
    expect(p).not.toContain("Importar como obra nova");
    expect(p).not.toContain("Usar a que já está");
    expect(p).not.toContain("Usar neste trabalho");
  });

  it("a tela dos PDFs começa lendo, com o botão de cancelar", async () => {
    const t = await janelaDesenhada(<TrazerPdfs pdfs={[{ nome: "a.pdf", bytes: new Uint8Array(0) }]} existentes={[]} biblioteca={null} tambemNoTrabalho aoTrazer={() => null} aoBuscar={nada} aoFechar={nada} />, true);
    expect(t).toContain("Importar obras");
    expect(t).toContain(">Cancelar</span>");
  });
});

describe("o formulário de uma obra achada num PDF", () => {
  const base = artigo("a", "Pedagogia da autonomia");

  it("na lista de vários: diz o serviço e o DOI achado no PDF, traz o aviso e guarda a correção na lista", () => {
    const html = renderToStaticMarkup(
      <FormularioDeReferencia
        base={base}
        origemDoArquivo={{ arquivo: "freire.pdf", perdas: [], busca: { servico: "Crossref", busca: "doi", avisos: [AVISO_DO_DOI_DE_OUTRA_OBRA], doPdf: "freire.pdf" } }}
        existentes={[]}
        aoSalvar={nada}
        aoCancelar={nada}
      />,
    );
    expect(html).toContain("Conferir a obra do PDF");
    expect(html).toContain("Estes dados vieram do Crossref, pelo DOI achado no PDF “freire.pdf”.");
    expect(html).toContain(AVISO_DO_DOI_DE_OUTRA_OBRA);
    expect(html).toContain("Guardar a correção");
    expect(html).not.toContain("Esta obra veio do arquivo");
  });

  it("de um PDF só (a busca da 5f-4c): o mesmo texto, e o botão de sempre", () => {
    const html = renderToStaticMarkup(<FormularioDeReferencia base={base} origemDaBusca={{ servico: "BrasilAPI", busca: "isbn", avisos: [], doPdf: "livro.pdf" }} existentes={[]} aoSalvar={nada} aoCancelar={nada} />);
    expect(html).toContain("Conferir a obra do PDF");
    expect(html).toContain("Estes dados vieram da BrasilAPI, pelo ISBN achado no PDF “livro.pdf”.");
    expect(html).toContain("clicar em “Salvar”");
  });

  it("uma obra escolhida na lista de títulos, mesmo de um PDF, não diz que veio de um DOI do PDF", () => {
    const html = renderToStaticMarkup(<FormularioDeReferencia base={base} origemDaBusca={{ servico: "Crossref", busca: "titulo", avisos: [], doPdf: "a.pdf" }} existentes={[]} aoSalvar={nada} aoCancelar={nada} />);
    expect(html).toContain("Conferir a obra encontrada");
    expect(html).toContain("Estes dados vieram do Crossref.");
    expect(html).not.toContain("achado no PDF");
  });
});
