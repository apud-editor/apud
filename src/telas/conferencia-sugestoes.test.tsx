// A lista de sugestões da conferência (16f): uma linha por sugestão, com a caixinha, "Marcar todas" e o ponto
// do "ignorar até"; e o que a pessoa marcou é o que segue para o trabalho.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Conferencia } from "../trazer/texto/tradutor";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { ListasDaConferencia, sugestoesEscolhidas } from "./ConferenciaDoTexto";

const SUGESTOES: SugestaoDaConferencia[] = [
  { id: "ignorar", tipo: "ignorar", ate: 1, pontos: [{ ate: 0, texto: "UNIVERSIDADE" }, { ate: 1, texto: "Orientador" }] },
  { id: "titulo:3", tipo: "titulo", bloco: 3, nivel: 1, texto: "1 INTRODUÇÃO", perto: "A escuta é" },
  { id: "legenda:5", tipo: "legenda", bloco: 5, alvo: 6, parte: "titulo", ilustracao: "tabela", texto: "Atendimentos" },
];
const conferencia: Conferencia = { reconhecido: { titulos: 0, paragrafos: 4, citacoesLongas: 0, listas: 0, notas: 0, tabelas: 0, figuras: 0 }, simples: [], naoVeio: [], sugestoes: SUGESTOES };
const desenhar = (marcadas: string[]) => renderToStaticMarkup(<ListasDaConferencia conferencia={conferencia} escolha={{ marcadas: new Set(marcadas), aoMudar: () => {} }} />);

describe("as sugestões na conferência (16f)", () => {
  it("uma linha por sugestão, sem nada marcado de início, e o ponto do ignorar", () => {
    const html = desenhar([]);
    expect(html).toContain(">3 sugestões<");
    expect(html).toContain("Marcar todas");
    expect(html.match(/role="checkbox"/g)).toHaveLength(3);
    expect(html).not.toContain('aria-checked="true"');
    expect(html).toContain("Título de nível 1");
    expect(html).toContain("Título da tabela");
    // O ponto do "ignorar até" é um botão que abre a lista, e mostra o ponto de agora.
    expect(html).toContain("“Orientador”");
    expect(html).not.toContain(">até<");
    expect(html).toContain("antes de “A escuta é”");
  });

  it("com todas marcadas, o botão vira Desmarcar todas", () => {
    const html = desenhar(SUGESTOES.map((s) => s.id));
    expect(html).toContain("Desmarcar todas");
    expect(html.match(/aria-checked="true"/g)).toHaveLength(3);
  });

  it("só o que a pessoa marcou segue, com o ponto do ignorar que ela escolheu", () => {
    const escolhidas = sugestoesEscolhidas(SUGESTOES, { marcadas: new Set(["ignorar", "legenda:5"]), ate: 0 });
    expect(escolhidas.map((s) => s.id)).toEqual(["ignorar", "legenda:5"]);
    expect(escolhidas[0]).toMatchObject({ tipo: "ignorar", ate: 0 });
    expect(sugestoesEscolhidas(SUGESTOES, { marcadas: new Set() })).toEqual([]);
  });
});
