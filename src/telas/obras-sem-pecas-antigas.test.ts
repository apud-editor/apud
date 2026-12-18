// R6m-2: as telas das obras, as conferências e o Sobre usam só as peças comuns (src/pecas/) e as variáveis do sistema de
// design. Nada de antes da reforma: o botão .btn, a Janela antiga de src/telas, os ícones de src/editor/icones. E o "último
// tipo" (gravado e nunca usado, pendência 38b) saiu.

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const arquivos = [
  "src/telas/TrazerObras.tsx",
  "src/telas/TrazerPdfs.tsx",
  "src/telas/BuscaDeObra.tsx",
  "src/telas/BibliotecaIndisponivel.tsx",
  "src/telas/FormularioDeReferencia.tsx",
  "src/telas/EscolhaDoTipo.tsx",
  "src/telas/Gaveta.tsx",
  "src/telas/MarcasDaObra.tsx",
  "src/telas/ConferenciaDoTexto.tsx",
  "src/telas/Sobre.tsx",
  "src/telas/obras/TelaBiblioteca.tsx",
  "src/janela/ControlesDaJanela.tsx",
];
const codigo = (a: string) => readFileSync(a, "utf-8");

describe("as obras, as conferências e o Sobre sem as peças de antes da reforma", () => {
  it("nenhum .btn, nenhuma Janela antiga e nenhum ícone de src/editor/icones", () => {
    for (const a of arquivos) {
      const c = codigo(a);
      expect(c, `${a}: .btn`).not.toMatch(/className="[^"]*\bbtn\b/);
      expect(c, `${a}: Janela antiga`).not.toMatch(/from "(\.\/|\.\.\/telas\/)Janela"/);
      if (a === "src/telas/FormularioDeReferencia.tsx") continue;
      expect(c, `${a}: ícones antigos`).not.toMatch(/editor\/icones/);
    }
  });

  it("no formulário da obra, só a alça ⠿ do autor ainda vem de src/editor/icones (ícone novo: o Francisco aprova)", () => {
    const c = codigo("src/telas/FormularioDeReferencia.tsx");
    expect(c.match(/<IconeDoEditor /g)).toHaveLength(1);
    expect(c).toContain('<IconeDoEditor nome="alca"');
  });

  it("o botão .btn e as faixas antigas não têm mais regra nos estilos novos das telas", () => {
    for (const n of ["importar-obras.css", "conferencia.css", "sobre.css", "controles-da-janela.css"]) {
      const css = codigo(`src/estilo/${n}`);
      expect(css, n).not.toMatch(/\.btn\b|\.mini\b|\.janela-citacao|\.janela-fundo|--tinta|--borda-antes|--folha-antes/);
    }
  });

  it("o último tipo saiu: o arquivo, o teste e a propriedade do EscolhaDoTipo", () => {
    expect(existsSync("src/telas/ultimo-tipo.ts")).toBe(false);
    expect(existsSync("src/telas/ultimo-tipo.test.ts")).toBe(false);
    for (const a of ["src/telas/EscolhaDoTipo.tsx", "src/telas/FormularioDeReferencia.tsx", "src/telas/Gaveta.tsx"]) {
      const c = codigo(a);
      expect(c, a).not.toMatch(/ultimo-tipo|gravarUltimoTipo|lerUltimoTipo|ultimo\??: |tipoEmDestaque.*ultimo/);
    }
  });

  it("os estilos antigos saíram do índice, e os novos estão nele", () => {
    const indice = codigo("src/estilo/indice.css");
    for (const velho of ["trazer-e-levar-obras.css", "telas-vazias-e-sobre.css"]) expect(indice).not.toContain(velho);
    for (const novo of ["importar-obras.css", "conferencia.css", "sobre.css", "controles-da-janela.css"]) expect(indice).toContain(`@import "./${novo}";`);
  });

  it("o crédito do citeproc-js fica no pé do conteúdo das três abas (Painel), e não em cada aba", () => {
    const painel = codigo("src/telas/Painel.tsx");
    expect(painel.match(/<CreditoDoCiteproc /g)).toHaveLength(1);
    expect(painel.indexOf("<CreditoDoCiteproc")).toBeGreaterThan(painel.indexOf("<TelaModelos"));
    expect(painel.indexOf("<CreditoDoCiteproc")).toBeGreaterThan(painel.indexOf("<TelaBiblioteca"));
    expect(painel.indexOf("<CreditoDoCiteproc")).toBeGreaterThan(painel.indexOf("<TelaTrabalhos"));
  });
});
