import { readFileSync } from "node:fs";
// 17c: a barra de status e a janela da contagem por parte. (O CSS do modo foco é testado em src/estilo/modo-foco-css.test.ts.)

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { contarTrabalho } from "../documento/contagem";
import type { Bloco } from "../documento/modelo";
import BarraDeStatus from "./BarraDeStatus";
import JanelaDaContagem from "./JanelaDaContagem";
import { Situacao } from "./TelaDoTrabalho";

const desenhar = (palavras: number | null, selecionadas: { noTexto: number; fora: number } | null = null) =>
  renderToStaticMarkup(
    <BarraDeStatus palavras={palavras} selecionadas={selecionadas} aoAbrirContagem={() => {}}>
      <Situacao s={{ tipo: "salvo", quando: new Date(2026, 11, 9, 14, 32) }} />
    </BarraDeStatus>,
  );

describe("a barra de status", () => {
  it("mostra as palavras do texto e o Salvo com o horário", () => {
    const html = desenhar(8430);
    expect(html).toContain(">8.430 palavras</button>");
    expect(html).toContain("Salvo às 14:32");
  });

  it("com um trecho selecionado, mostra as dele e as do texto", () => {
    expect(desenhar(8430, { noTexto: 120, fora: 0 })).toContain(">120 de 8.430 palavras</button>");
  });

  // R14b: um trecho só fora do Texto (num apêndice) não é "de" o total.
  it("com o trecho só fora do texto, diz só quantas foram escolhidas", () => {
    expect(desenhar(8430, { noTexto: 0, fora: 40 })).toContain(">40 palavras escolhidas</button>");
    expect(desenhar(8430, { noTexto: 0, fora: 1 })).toContain(">1 palavra escolhida</button>");
    expect(desenhar(8430, { noTexto: 12, fora: 40 })).toContain(">12 de 8.430 palavras</button>");
  });

  it("antes da primeira conta, só o Salvo (nenhum zero falso)", () => {
    const html = desenhar(null);
    expect(html).not.toContain("palavras");
    expect(html).toContain("Salvo às 14:32");
  });

  it("é um rodapé nomeado, e a contagem abre a janela (é um botão)", () => {
    const html = desenhar(10);
    expect(html).toContain('<footer class="md-estado" aria-label="Estado do trabalho">');
    expect(html).toContain('class="md-estado__palavras"');
  });
});

describe("a janela da contagem por parte", () => {
  const blocos = [
    { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
    { tipo: "paragrafo", trechos: [{ texto: "um dois três quatro" }] },
    { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
  ] as Bloco[];
  const contagem = contarTrabalho({ abertura: { blocos: [] }, blocos, titulo: "", citacao: () => ({ corpo: "" }), referenciaCruzada: () => "", rotuloDoResumo: () => "Resumo", referencias: null });
  const html = renderToStaticMarkup(<JanelaDaContagem contagem={contagem} aoFechar={() => {}} />);

  // R8g, linha 39: janela só de leitura: o “Fechar” é de contorno, e não o azul cheio da ação principal.
  it("o “Fechar” é de contorno", () => {
    expect(html).toMatch(/<button[^>]*data-variante="comum"[^>]*>Fechar<\/button>|<button[^>]*data-variante="comum"[^>]*>(?:<[^>]*>)*Fechar/);
    expect(html).not.toMatch(/data-variante="principal"[^>]*>(?:<[^>]*>)*Fechar/);
  });

  it("é uma janela com uma tabela: parte, palavras, caracteres e sem espaços", () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Contagem de palavras");
    for (const coluna of ["Parte", "Palavras", "Caracteres", "Sem espaços"]) expect(html).toContain(`>${coluna}</th>`);
  });

  it("lista o Texto, o capítulo recuado, as notas, as referências sem dados, o apêndice e o total", () => {
    for (const parte of ["Texto", "Introdução", "Notas", "Referências", "Apêndice A: Roteiro", "Total"]) expect(html).toContain(`>${parte}</th>`);
    expect(html).toContain('<tr data-recuada=""><th scope="row">Introdução</th>');
    expect(html).toContain('<td colSpan="3" class="je-contagem__sem-dados">');
    expect(html).toContain('<tr data-total=""><th scope="row">Total</th><td>6</td>');
  });

  it("deixa o Total preso no pé da tabela, para não sumir com a rolagem", () => {
    expect(html).toMatch(/<tfoot><tr data-total="">.*<\/tfoot>/);
    expect(html.indexOf("<tfoot>")).toBeGreaterThan(html.indexOf("</tbody>"));
    const css = readFileSync("src/estilo/janelas-da-escrita.css", "utf8");
    expect(css).toMatch(/\.je-contagem[^{]*tfoot[^{]*\{[^}]*position: sticky/);
  });
});
