// O trabalho de prova das colunas das tabelas (R27r): palavras compridas em colunas estreitas, que não podem passar para a coluna vizinha.
// Textos próprios e dados fictícios.
//
// Uso: npx tsx scripts/prova-das-colunas.ts [pasta]   grava o PDF e o código dele, na ABNT e na APA

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Tabela, type Trecho } from "../src/documento/modelo";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarNorma } from "./prova-lib";

const t = (texto: string): Trecho[] => (texto ? [{ texto }] : []);
/** Uma tabela com a primeira linha de cabeçalho, com a fonte "os autores". */
export const tabelaDeColunas = (titulo: string, linhas: (string | Trecho[])[][], mais: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  cabecalho: 1,
  titulo: t(titulo),
  fonte: t("os autores."),
  linhas: linhas.map((l) => l.map((c) => (typeof c === "string" ? t(c) : c))),
  ...mais,
});

const PALAVRAS = ["Atendimento", "Desenvolvimento", "Responsável", "Acompanhamento", "Planejamento", "Coordenação", "Administração", "Comunicação", "Infraestrutura"];
const muitas = (n: number): string[][] => [PALAVRAS.slice(0, n), ...["Semanal", "Responsabilidade"].map((p, l) => PALAVRAS.slice(0, n).map((_, k) => (k % 3 === l ? p : `${(k + 2) * (l + 3)}`)))];

export const MOTIVOS = [["N", "Motivo", "%"], ["1", "Responsabilidade", "40"], ["2", "Desenvolvimento", "60"]];
export const CASOS: Record<string, Tabela> = {
  motivos: tabelaDeColunas("Motivos da procura", MOTIVOS),
  tituloLargo: tabelaDeColunas("Motivos da procura pelo serviço de atendimento no primeiro semestre do ano", [["N", "Motivo", "Setor", "Responsável", "%"], ["1", "Internacionalização", "A", "B", "40"]]),
  sete: tabelaDeColunas("Sete colunas", muitas(7)),
  nove: tabelaDeColunas("Nove colunas", muitas(9)),
  noveEscolhidas: tabelaDeColunas("Nove colunas, com as larguras escolhidas", muitas(9), { larguras: Array.from({ length: 9 }, () => 11.1) }),
  junta: tabelaDeColunas("Com células juntadas", [["Setor", "Responsabilidades", ""], ["A", "Desenvolvimento", "1"], ["Internacionalização", "2", "3"]], { juncoes: [{ linha: 0, coluna: 1, linhas: 1, colunas: 2 }] }),
  primeiraLonga: tabelaDeColunas("A primeira coluna com um texto comprido", [["Pergunta", "Concordância", "Discordância"], ["O serviço de atendimento respondeu a todas as perguntas que foram feitas durante a visita, sem demora?", "40", "60"]]),
  numeros: tabelaDeColunas("Números compridos e maiúsculas", [["CÓDIGO", "RESPONSABILIDADE", "A", "B", "C", "D"], ["12345678901234567890", "DESENVOLVIMENTO", "Acompanhamento", "Administração", "Infraestrutura", "9876543210987654321"]]),
  cabe: tabelaDeColunas("Tudo cabe", [["Ano", "Alunos", "Turmas"], ["2025", "120", "4"], ["2026", "135", "5"]]),
};

export const trabalhoDasColunas = (blocos: Bloco[] = Object.values(CASOS)): Documento => ({ ...documentoVazio(), dados: { ...documentoVazio().dados, titulo: "Colunas das tabelas" }, blocos });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? "saida";
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  for (const arquivo of ["abnt.txt", "apa.txt"]) {
    const norma = carregarNorma(arquivo);
    const typst = documentoParaTypstComLista(trabalhoDasColunas(), norma.modelo, { titulo: "Colunas das tabelas", csl: norma.csl });
    writeFileSync(join(pasta, `colunas-${arquivo.replace(".txt", "")}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      throw new Error("o Typst não compilou");
    }
    writeFileSync(join(pasta, `colunas-${arquivo.replace(".txt", "")}.pdf`), compilador.pdf(r.result));
  }
}
