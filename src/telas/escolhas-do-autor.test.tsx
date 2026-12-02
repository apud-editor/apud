// As Escolhas do autor na tela (5c-2): a escolha nova do sobrenome entre
// parênteses e o aviso de quando a escolha ainda não muda nada.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import type { Referencia } from "../documento/modelo";
import { escolhasDoAutor } from "../referencias/escolhas";
import EscolhasDoAutor from "./EscolhasDoAutor";

const ibge: Referencia = { id: "i", tipo: "livro", autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística" }], titulo: "Censo", data: { ano: 2020 } };

describe("as Escolhas do autor", () => {
  it("o sobrenome entre parênteses, com o texto combinado com o Francisco, primeiro da lista", () => {
    const html = renderToStaticMarkup(<EscolhasDoAutor escolhas={escolhasDoAutor(carregarPerfil("abnt.txt").perfil)} nomeDaNorma="ABNT" aoEscolher={() => {}} />);
    expect(html.indexOf("Sobrenome entre parênteses")).toBeLessThan(html.indexOf("Obras com quatro ou mais autores"));
    expect(html).toContain("(Silva, 2019), como a NBR 10520:2023 pede, ou (SILVA, 2019), como a ABNT pedia até 2022. Na frase, continua Silva (2019).");
    expect(html).toContain("Maiúsculas e minúsculas<span class=\"dica-form\"> (padrão da norma)</span>");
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
});
