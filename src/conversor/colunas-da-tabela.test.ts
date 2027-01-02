// R27r: nenhuma palavra de uma tabela passa para a coluna vizinha, e a tabela em que tudo cabe sai como sempre.

import { describe, expect, it } from "vitest";
import { compilador, lerPdf, type Pedaco } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { CASOS, MOTIVOS, tabelaDeColunas, trabalhoDasColunas } from "../../scripts/prova-das-colunas";
import type { Tabela, Trecho } from "../documento/modelo";
import { documentoParaTypstComLista } from "./com-lista";

const NORMAS = { ABNT: carregarNorma("abnt.txt"), APA: carregarNorma("apa.txt") };
type Norma = keyof typeof NORMAS;

const montar = (tabela: Tabela, norma: Norma) => {
  const { modelo, csl } = NORMAS[norma];
  const doc = trabalhoDasColunas([tabela]);
  return { doc, modelo, typst: documentoParaTypstComLista(doc, modelo, { titulo: "Prova", csl }) };
};
const pedacosDe = async (tabela: Tabela, norma: Norma) => (await lerPdf(montar(tabela, norma))).flatMap((p) => p.pedacos.filter((x) => x.texto.trim()));

/** Os pares de pedaços da mesma linha em que um começa antes de o outro acabar (ou colado nele). */
function porCima(pedacos: Pedaco[], folga = 2): string[] {
  const pares: string[] = [];
  for (const a of pedacos) for (const b of pedacos) if (a !== b && Math.abs(a.y - b.y) < 3 && a.x <= b.x && b.x < a.fim + folga && !(a.x === b.x && pedacos.indexOf(a) > pedacos.indexOf(b))) pares.push(`${a.texto}|${b.texto}`);
  return pares;
}
/** A célula de uma coluna estreita, com as palavras partidas emendadas. */
const emendado = (pedacos: Pedaco[]) => pedacos.map((p) => p.texto).join("").replace(/[\u00ad\u2010-]/g, "");

describe.each(Object.keys(NORMAS) as Norma[])("as colunas da tabela na %s", (norma) => {
  it.each(Object.keys(CASOS))("%s: nenhuma palavra sai por cima da vizinha", async (caso) => {
    const pedacos = await pedacosDe(CASOS[caso], norma);
    expect(porCima(pedacos)).toEqual([]);
    // Nem da margem direita (2 cm na ABNT, 2,54 na APA).
    const direita = 595.28 - (norma === "ABNT" ? 2 : 2.54) * (72 / 2.54);
    const noPapel = norma === "APA" ? 612 - 72 : direita;
    expect(Math.max(...pedacos.filter((p) => !/^\d$/.test(p.texto)).map((p) => p.fim))).toBeLessThanOrEqual(Math.max(direita, noPapel) + 0.5);
  });

  it("uma palavra em pedaços (negrito no meio) e uma nota na célula também ficam na coluna", async () => {
    const pedacos: Trecho[] = [{ texto: "Desen", marcas: ["negrito"] }, { texto: "volvimento" }];
    const comNota: Trecho[] = [{ texto: "Responsabilidade" }, { nota: { trechos: [{ texto: "Uma nota com internacionalização inteira." }] } }];
    const linha = (k: number) => (k % 2 ? pedacos : comNota);
    const saida = await pedacosDe(tabelaDeColunas("Pedaços", [Array.from({ length: 8 }, (_, k) => `C${k}`), Array.from({ length: 8 }, (_, k) => linha(k))]), norma);
    expect(porCima(saida.filter((p) => !/^\d$/.test(p.texto)), 0)).toEqual([]);
    expect(saida.map((p) => p.texto).join(" ")).toContain("internacionalização inteira");
  });
});

it("o título mais largo que a tabela não aperta a coluna do meio", async () => {
  const pedacos = await pedacosDe(tabelaDeColunas("Motivos da procura", MOTIVOS), "ABNT");
  const de = (texto: string) => pedacos.find((p) => p.texto === texto)!;
  expect(de("40").x - de("Responsabilidade").fim).toBeGreaterThan(6);
});

it("a palavra que se parte ganha hífen nas sílabas, também em maiúsculas; o número comprido só quando nada mais encolhe", async () => {
  const sete = await pedacosDe(CASOS.sete, "ABNT");
  expect(sete.map((p) => p.texto)).toEqual(expect.arrayContaining(["Atendi", "mento"]));
  const maiusculas = await pedacosDe(CASOS.numeros, "ABNT");
  expect(maiusculas.map((p) => p.texto)).toEqual(expect.arrayContaining(["VOLVI", "12345678901234567890"]));
  const numeros = await pedacosDe(tabelaDeColunas("Números", [["A", "B", "C", "D", "E"], Array.from({ length: 5 }, (_, k) => `${k + 1}2345678901234567890`)]), "ABNT");
  // O número partido vem em pedaços encostados, sem hífen, que mudaria o valor.
  expect(porCima(numeros, -0.5)).toEqual([]);
  expect(numeros.map((p) => p.texto).join("")).toContain("2345678901234567890");
  expect(numeros.filter((p) => /\d/.test(p.texto) && !/Tabela/.test(p.texto)).every((p) => /^\d+$/.test(p.texto))).toBe(true);
});

it("as larguras que a pessoa escolheu ficam como estão", async () => {
  const larguras = [60, 10, 30];
  const pedacos = await pedacosDe(tabelaDeColunas("Escolhidas", [["a", "b", "c"], ["1", "Responsabilidade", "3"]], { larguras }), "ABNT");
  const texto = 16 * (72 / 2.54);
  const c = pedacos.find((p) => p.texto === "c")!;
  expect((c.x + c.fim) / 2).toBeCloseTo(3 * (72 / 2.54) + texto * 0.85, 0);
  expect(emendado(pedacos.filter((p) => p.x > 3 * (72 / 2.54) + texto * 0.6 && p.fim < 3 * (72 / 2.54) + texto * 0.7 + 1))).toContain("Responsabilidade");
});

it("quando tudo cabe, as colunas são as de sempre", () => {
  // A conta das colunas devolve as larguras pedidas, sem mexer nelas, e nenhuma célula se parte.
  const { typst } = montar(CASOS.cabe, "ABNT");
  const comSonda = typst.replace("  let tabela = table(columns:", "  [#metadata((iguais: colunas.all(c => c == auto or type(c) == fraction), partidas: partidas.len())) <sonda>]\n  let tabela = table(columns:");
  const sondas = compilador.query({ mainFileContent: comSonda }, { selector: "<sonda>" }) as { value: unknown }[];
  expect(sondas.length).toBeGreaterThan(0);
  for (const s of sondas) expect(s.value).toEqual({ iguais: true, partidas: 0 });
});

it("uma célula enorme numa coluna estreita não para o PDF, e a palavra mais comprida dela se parte", async () => {
  const texto = `${"um texto de uma célula ".repeat(300)}Responsabilidades`;
  const pedacos = await pedacosDe(tabelaDeColunas("Enorme", [["A", "B"], ["1", texto]], { larguras: [90, 10] }), "ABNT");
  expect(Math.max(...pedacos.filter((p) => !/^\d+$/.test(p.texto)).map((p) => p.fim))).toBeLessThanOrEqual(595.28 - 2 * (72 / 2.54) + 0.5);
  expect(pedacos.reduce((n, p) => n + (p.texto.match(/célula/g)?.length ?? 0), 0)).toBe(300);
});

it("a palavra que só entra no respiro da própria coluna, sem encostar na vizinha, não se parte", async () => {
  // 12% de 16 cm são 54,4 pt; com os respiros, o lugar do texto tem 44,8 pt, e "Trabalhos" tem uns 48.
  const larguras = [30, 12, 30];
  const sozinha = await pedacosDe(tabelaDeColunas("Folga", [["a", "Trabalhos", "c"], ["1", "2", "3"]], { larguras }), "ABNT");
  expect(sozinha.map((p) => p.texto)).toContain("Trabalhos");
  // Ao lado de outra que também entra no respiro, as duas se encostariam.
  const juntas = await pedacosDe(tabelaDeColunas("Folga", [["a", "Trabalhos", "Trabalhos"], ["1", "2", "3"]], { larguras: [30, 10.8, 10.8] }), "ABNT");
  expect(porCima(juntas)).toEqual([]);
  expect(juntas.map((p) => p.texto)).not.toContain("Trabalhos");
});

it("a tabela de uma coluna só também parte o que não cabe", async () => {
  const pedacos = await pedacosDe(tabelaDeColunas("Sequência", [["Sequência"], ["ATGCGTACG".repeat(14)]]), "ABNT");
  expect(Math.max(...pedacos.map((p) => p.fim))).toBeLessThanOrEqual(595.28 - 2 * (72 / 2.54) + 0.5);
});

it("a palavra com um número sobrescrito também se parte nas sílabas, e o endereço não ganha hífen", async () => {
  const comNumero: Trecho[] = [{ texto: "Desenvolvimento" }, { texto: "1", marcas: ["sobrescrito"] }];
  const endereco = "https://www.universidade.edu.br/repositorio";
  const pedacos = await pedacosDe(tabelaDeColunas("Partes", [["A", "B", "C"], [comNumero, endereco, "1"]], { larguras: [10, 11, 60] }), "ABNT");
  // "univers" e "idade": a linha acaba onde acaba. Em sílabas (com hífen) seria "univer" e "sidade".
  const porLinha = new Map<string, string>();
  for (const p of pedacos) {
    const linha = `${p.x < 168 ? "A" : "B"}${Math.round(p.y)}`;
    porLinha.set(linha, (porLinha.get(linha) ?? "") + p.texto);
  }
  expect([...porLinha.values()]).toEqual(expect.arrayContaining(["Desen", "volvi", "mento", ".univers", "idade"]));
  expect(porCima(pedacos.filter((p) => p.texto !== "1"), -0.5)).toEqual([]);
});

it("um cabeçalho alto demais, com uma nota na tabela, não impede o PDF", async () => {
  const cabeca = Array.from({ length: 16 }, (_, k) => (k % 2 ? "Desenvolvimento organizacional das equipes" : "Atendimento institucional permanente dos serviços"));
  const comNota: Trecho[] = [{ texto: "valor" }, { nota: { trechos: [{ texto: "Uma nota." }] } }];
  const pedacos = await pedacosDe(tabelaDeColunas("Alta", [cabeca, Array.from({ length: 16 }, (_, k) => (k === 1 ? comNota : "12"))]), "APA");
  expect(porCima(pedacos.filter((p) => !/^\d+$/.test(p.texto)), 0)).toEqual([]);
});
