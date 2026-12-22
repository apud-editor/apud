// As notas das regras na tela (5c-2): a regra que só um estilo do Apud lê, e a
// que só muda algo quando o cadastro tem o dado.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarPerfil } from "../../scripts/prova-lib";
import type { Referencia } from "../documento/modelo";
import { escolhasDoAutor } from "../referencias/escolhas";
import { avisoDosDados, notaDaNotaDeRodape, notaDoEstilo, notaDosDados, obrasSemDiaEMes } from "./notas-das-regras";
import { painelDoElemento } from "./painel";

const livro = (id: string, sobrenome: string, data: Referencia["data"], extra: Partial<Referencia> = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo: `Obra ${id}`, data, ...extra });

describe("a nota do estilo: neste estilo não muda nada", () => {
  it("as regras que só o estilo da ABNT do Apud lê: com outro estilo, a nota; no da ABNT, nada", () => {
    for (const regra of ["referências, destaque do título", "referências, sem local", "referências, sem editora", "referências, sem local e editora"]) {
      expect(notaDoEstilo(regra, "abnt.csl")).toBeUndefined();
      expect(notaDoEstilo(regra, "apa.csl")).toBe("Neste estilo, não muda nada: só o estilo da ABNT que vem no programa lê esta regra.");
      expect(notaDoEstilo(regra, "revista-x.csl")).toMatch(/^Neste estilo, não muda nada/);
    }
    // O et al. da ABNT: na chamada vale sempre; na lista, só no estilo dela.
    expect(notaDoEstilo("autores, quatro ou mais", "abnt.csl")).toBeUndefined();
    expect(notaDoEstilo("autores, quatro ou mais", "apa.csl")).toMatch(/^Vale na chamada\. Na lista de referências, neste estilo, não muda nada/);
    // As que o motor ou a preparação dos dados leem valem em qualquer estilo do Apud.
    expect(notaDoEstilo("referências, título da obra", "apa.csl")).toBeUndefined();
    expect(notaDoEstilo("citação, mesmo autor e ano, ordem das letras", "apa.csl")).toBeUndefined();
    expect(notaDoEstilo("referências, destaque do título", undefined)).toBeUndefined();
  });

  it("aparece no painel do Editor de modelo (G · Autores e títulos, na APA) e nas Escolhas do autor", () => {
    const apa = carregarModelo("apa.txt");
    const linhas = painelDoElemento(apa, apa, "citacoes", undefined, "APA").secoes[0].abas.montagem.concat(painelDoElemento(apa, apa, "citacoes", undefined, "APA").secoes[0].abas.opções);
    const destaque = linhas.find((l) => l.propriedade === "referências, destaque do título");
    expect(destaque?.nota).toBe("Neste estilo, não muda nada: só o estilo da ABNT que vem no programa lê esta regra.");
    const abnt = carregarModelo("abnt.txt");
    const daAbnt = painelDoElemento(abnt, abnt, "citacoes", undefined, "ABNT").secoes[0];
    const todas = [...daAbnt.abas.montagem, ...daAbnt.abas.opções, ...daAbnt.abas.aparência];
    expect(todas.find((l) => l.propriedade === "referências, destaque do título")?.nota).toBeUndefined();
    expect(todas.find((l) => l.propriedade === "citação, sigla da instituição")?.nota).toMatch(/^Só muda algo quando a instituição autora tem a sigla no cadastro/);
    // Nas Escolhas do autor da ABNT, no estilo dela: sem nota.
    expect(escolhasDoAutor(carregarPerfil("abnt.txt").perfil).find((e) => e.chave === "referências, destaque do título")?.nota).toBeUndefined();
  });
});

describe("o aviso dos dados", () => {
  it("a sigla e a jurisdição só mudam algo quando o cadastro as tem", () => {
    const sem = [livro("a", "Silva", { ano: 2020 }), { ...livro("b", "", { ano: 2020 }), autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística" }] }];
    expect(avisoDosDados("citação, sigla da instituição", "só a sigla", sem)).toMatch(/^Nenhuma instituição autora deste trabalho tem sigla no cadastro/);
    expect(avisoDosDados("citação, sigla da instituição", "não usar", sem)).toBeUndefined();
    const com = [{ ...sem[1], autores: [{ instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }] }];
    expect(avisoDosDados("citação, sigla da instituição", "só a sigla", com)).toBeUndefined();
    expect(avisoDosDados("referências, jurisdição do órgão", "antes do órgão", sem)).toMatch(/^Nenhuma instituição deste trabalho tem a jurisdição/);
    expect(avisoDosDados("referências, jurisdição do órgão", "não mostrar", sem)).toBeUndefined();
  });

  it("a ordem pela data: avisa as obras do mesmo autor e ano sem o dia e o mês (o desempate continua pelo título)", () => {
    const obras = [
      livro("a", "Souza", { ano: 2020, mes: 3, dia: 2 }),
      livro("b", "Souza", { ano: 2020 }),
      livro("c", "Lima", { ano: 2019, mes: 1, dia: 5 }),
      livro("d", "Lima", { ano: 2019, mes: 2, dia: 1 }),
      livro("e", "Costa", { ano: 2018 }),
    ];
    expect(obrasSemDiaEMes(obras)).toEqual(["Souza (2020)"]);
    expect(avisoDosDados("citação, mesmo autor e ano, ordem das letras", "pela data", obras)).toBe(
      "Falta o dia e o mês da publicação em obras do mesmo autor e ano (Souza (2020)): nelas, o desempate continua pelo título.",
    );
    expect(avisoDosDados("citação, mesmo autor e ano, ordem das letras", "pelo título", obras)).toBeUndefined();
    expect(avisoDosDados("citação, mesmo autor e ano, ordem das letras", "pela data", obras.slice(2))).toBeUndefined();
  });

  it("sem as obras (o Editor de modelo), a nota diz o que a regra precisa", () => {
    expect(notaDosDados("citação, mesmo autor e ano, ordem das letras")).toMatch(/^Pela data/);
    expect(notaDosDados("estilo, nome da revista")).toMatch(/a revista sem ele sai por extenso/);
    expect(notaDosDados("citação, ano")).toBeUndefined();
  });
});

describe("as notas da Nota de rodapé e das expressões latinas (14d-2)", () => {
  it("a numeração e o título das notas de fim dizem quando valem", () => {
    expect(notaDaNotaDeRodape("numeração das notas")).toMatch(/pé da página/);
    expect(notaDaNotaDeRodape("título das notas de fim")).toMatch(/fim de cada capítulo/);
    expect(notaDaNotaDeRodape("tamanho")).toBeUndefined();
  });

  it("as expressões latinas: só no sistema de notas, pela página; num estilo de revista, não mudam nada", () => {
    expect(notaDosDados("expressões latinas")).toMatch(/mesma página/);
    expect(notaDoEstilo("expressões latinas", "revista.csl")).toMatch(/não muda nada/);
    expect(notaDoEstilo("expressões latinas", "abnt.csl")).toBeUndefined();
  });
});
