// O painel completo (etapa 3e) desenhado: o que a pessoa vê, sem navegador.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import PainelCompleto, { type AlvoDoPainel } from "./PainelCompleto";

const abnt = carregarModelo("abnt.txt");

const alvo = (over: Partial<AlvoDoPainel> = {}): AlvoDoPainel => ({
  chave: "p1",
  elemento: "paragrafo",
  nome: "Parágrafo",
  frase: "este parágrafo",
  escreverExcecoes: () => {},
  ...over,
});

const desenhar = (a: AlvoDoPainel | null) =>
  renderToStaticMarkup(<PainelCompleto alvo={a} base={abnt} modelo={abnt} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />);

describe("o painel completo", () => {
  it("mostra o nome do bloco, as duas formas de aplicar e as três abas", () => {
    const html = desenhar(alvo());
    expect(html).toContain("Parágrafo");
    expect(html).toContain("Todos os iguais");
    expect(html).toContain("Só este");
    for (const aba of ["Aparência", "Montagem", "Opções"]) expect(html).toContain(aba);
  });

  it("abre em “Só este” quando o bloco já tem exceção, e a mostra como exceção", () => {
    const html = desenhar(alvo({ excecoes: { alinhamento: "centralizado" } }));
    expect(html).toMatch(/aria-pressed="true"[^>]*>Só este|Só este[^<]*<\/button>/);
    expect(html).toContain("só este");
  });

  it("serve para lista, figura, tabela e nota", () => {
    for (const [elemento, nome] of [
      ["listas", "Lista"],
      ["ilustracoes.figura", "Figura"],
      ["ilustracoes.tabela", "Tabela"],
      ["nota", "Nota de rodapé"],
    ]) {
      const html = desenhar(alvo({ elemento, nome, frase: "este bloco", chave: elemento }));
      expect(html, elemento).toContain(nome);
      expect(html, elemento).toContain("O que a norma diz");
    }
  });

  it("as linhas de medida e de espaço trazem a lista com “Personalizar…” (4b-5)", () => {
    const html = desenhar(alvo());
    expect(html).toContain("Personalizar…");
    // A lista traz os valores comuns do recuo, como no Word.
    expect(html).toContain("1,25 cm");
    const citacao = desenhar(alvo({ elemento: "citacaoLonga", nome: "Citação longa", chave: "c1" }));
    expect(citacao).toContain("meia linha");
    expect(citacao).toContain("6 pt");
  });

  it("sem bloco selecionado, explica em vez de ficar vazio", () => {
    expect(desenhar(null).length).toBeGreaterThan(50);
  });
});
