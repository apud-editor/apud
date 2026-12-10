// 17c: a barra de status, a janela da contagem por parte e o CSS do modo foco.

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { contarTrabalho } from "../documento/contagem";
import type { Bloco } from "../documento/modelo";
import BarraDeStatus from "./BarraDeStatus";
import JanelaDaContagem from "./JanelaDaContagem";
import { Situacao } from "./TelaDoTrabalho";

const desenhar = (palavras: number | null, selecionadas: number | null = null) =>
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
    expect(desenhar(8430, 120)).toContain(">120 de 8.430 palavras</button>");
  });

  it("antes da primeira conta, só o Salvo (nenhum zero falso)", () => {
    const html = desenhar(null);
    expect(html).not.toContain("palavras");
    expect(html).toContain("Salvo às 14:32");
  });

  it("é um rodapé nomeado, e a contagem abre a janela (é um botão)", () => {
    const html = desenhar(10);
    expect(html).toContain('<footer class="bs" aria-label="Estado do trabalho">');
    expect(html).toContain('class="bs-palavras"');
  });
});

describe("a janela da contagem por parte", () => {
  const blocos = [
    { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
    { tipo: "paragrafo", trechos: [{ texto: "um dois três quatro" }] },
    { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
  ] as Bloco[];
  const contagem = contarTrabalho({ abertura: { blocos: [] }, blocos, citacao: () => ({ corpo: "" }), referenciaCruzada: () => "", rotuloDoResumo: () => "Resumo", referencias: null });
  const html = renderToStaticMarkup(<JanelaDaContagem contagem={contagem} aoFechar={() => {}} />);

  it("é uma janela com uma tabela: parte, palavras, caracteres e sem espaços", () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Contagem de palavras");
    for (const coluna of ["Parte", "Palavras", "Caracteres", "Sem espaços"]) expect(html).toContain(`>${coluna}</th>`);
  });

  it("lista o Texto, o capítulo recuado, as notas, as referências sem dados, o apêndice e o total", () => {
    for (const parte of ["Texto", "Introdução", "Notas", "Referências", "Apêndice A: Roteiro", "Total"]) expect(html).toContain(`>${parte}</th>`);
    expect(html).toContain('<tr class="recuada"><th scope="row">Introdução</th>');
    expect(html).toContain('<td colSpan="3" class="sem-dados">');
    expect(html).toContain('<tr class=" total"><th scope="row">Total</th><td>6</td>');
  });
});

describe("o CSS do modo foco", () => {
  const css = readFileSync(new URL("../App.css", import.meta.url), "utf8");

  it("esconde tudo que não é a folha, sem desmontar nada (as barras do bloco, que flutuam sobre o texto, ficam: 17e-C)", () => {
    expect(css).toMatch(/\.colunas\.modo-foco > :not\(\.folha, \.contexto-flutuante\)\s*\{\s*display: none;/);
  });

  it("esmaece os blocos que não têm o cursor e a Abertura quando o cursor não está nela", () => {
    expect(css).toMatch(/\.folha\.modo-foco \.texto > :not\(\.bloco-selecionado\),\s*\.folha\.modo-foco \.ab:not\(:focus-within\)\s*\{\s*opacity:/);
  });

  it("só anima o esmaecer sem a preferência por movimento reduzido", () => {
    const bloco = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.folha\.modo-foco \.texto > \*[^}]*\}/)?.[0];
    expect(bloco).toContain("transition: opacity");
    expect(css.replace(bloco ?? "", "")).not.toMatch(/\.folha\.modo-foco[^{]*\{[^}]*transition/);
  });
});
