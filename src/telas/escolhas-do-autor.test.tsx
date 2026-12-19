// As Escolhas do autor na tela (5c-2): a escolha nova do sobrenome entre
// parênteses e o aviso de quando a escolha ainda não muda nada.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import type { Referencia } from "../documento/modelo";
import { escolhasDoAutor } from "../referencias/escolhas";
import EscolhasDoAutor, { opcoesDaEscolha } from "./EscolhasDoAutor";

const ibge: Referencia = { id: "i", tipo: "livro", autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística" }], titulo: "Censo", data: { ano: 2020 } };

describe("as Escolhas do autor", () => {
  it("o sobrenome entre parênteses, com o texto combinado com o Francisco, primeiro da lista", () => {
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhasDoAutor(carregarPerfil("abnt.txt").perfil)} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    expect(html.indexOf("Sobrenome entre parênteses")).toBeLessThan(html.indexOf("Obras com quatro ou mais autores"));
    // O texto combinado com o Francisco mora no “?” do nome (R6m-1, polimento), não numa linha embaixo.
    const sobrenome = escolhasDoAutor(carregarPerfil("abnt.txt").perfil).find((e) => e.nome === "Sobrenome entre parênteses")!;
    expect(`${sobrenome.explicacao ?? ""} ${sobrenome.nota ?? ""}`).toContain("(Silva, 2019), como a NBR 10520:2023 pede, ou (SILVA, 2019), como a ABNT pedia até 2022. Na frase, continua Silva (2019).");
    expect(html).toContain('aria-label="Sobre Sobrenome entre parênteses"');
    expect(html).not.toContain("como a NBR 10520:2023 pede");
    // A linha traz o nome da escolha; o padrão da norma aparece na lista dela.
    expect(html).toContain("Maiúsculas e minúsculas");
  });

  it("a área das Escolhas do autor tem um nome só dela, diferente do cartão 'Escolhas do autor' das configurações (R8a, linha 19)", () => {
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhasDoAutor(carregarPerfil("abnt.txt").perfil)} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    const nome = /<section class="ed" aria-label="([^"]+)"/.exec(html)?.[1];
    expect(nome).toBeTruthy();
    expect(nome).not.toBe("Escolhas do autor");
    expect(nome!.startsWith("Escolhas do autor")).toBe(true);
  });

  it("a sigla escolhida sem nenhuma sigla no cadastro: o aviso diz que ainda não muda nada", () => {
    const escolhas = escolhasDoAutor(carregarPerfil("abnt.txt").perfil, { "citação, sigla da instituição": "só a sigla" });
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhas} nomeDaNorma="ABNT" aoEscolher={() => {}} referencias={[ibge]} />);
    expect(html).toContain("Nenhuma instituição autora deste trabalho tem sigla no cadastro");
    const comSigla = renderToStaticMarkup(
      <EscolhasDoAutor escolhas={escolhas} nomeDaNorma="ABNT" aoEscolher={() => {}} referencias={[{ ...ibge, autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }] }]} />,
    );
    expect(comSigla).not.toContain("Nenhuma instituição autora");
  });

  it("“Como citar” (14b-2): a primeira escolha, com as formas da ABNT e os estilos prontos; o número da citação só no numérico", () => {
    const abnt = carregarModelo("abnt.txt");
    const html = (ajustes = {}) => renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhasDoTrabalho(abnt, ajustes)} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    const h = html();
    expect(h.indexOf("Como citar")).toBeLessThan(h.indexOf("Sobrenome entre parênteses"));
    // As formas são as opções da escolha (a lista da linha as mostra ao abrir).
    const comoCitar = escolhasDoTrabalho(abnt, {})[0];
    expect(opcoesDaEscolha(comoCitar).map((o) => o.rotulo)).toEqual(expect.arrayContaining(["Autor e data (ABNT)", "Numérico (ABNT)", "Vancouver", "IEEE"]));
    expect(h).not.toContain("Sistema de chamada");
    expect(h).not.toContain("Número da citação");
    expect(html({ "sistema de chamada": "numérico" })).toContain("Número da citação");
    expect(html({ "estilo csl": "ieee.csl" })).not.toContain("Número da citação");
  });
});
