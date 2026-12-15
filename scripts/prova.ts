// Roda o documento de prova com os modelos ABNT e APA e compara com o gabarito.
//
// Uso:
//   npm run prova            confere e mostra só as diferenças
//   npm run prova -- --tudo  mostra também todas as chamadas e referências
//   npm run prova -- --gravar  grava a saída atual como gabarito. Use só
//                            depois de conferir que as diferenças estão certas.
//
// Também grava o PDF das chamadas e referências em testes/prova/saida/.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { nomeDoModelo } from "../src/modelos/norma";
import { documentoParaTypstComLista as documentoParaTypst } from "../src/conversor/com-lista";
import { escreverArquivo } from "../src/arquivos/formato";
import {
  carregarNorma,
  carregarPerfil,
  comoNaNorma,
  compararComGabarito,
  documentoDeProva,
  escreverGabarito,
  gerarPdf,
  lerGabarito,
  mapearImagens,
  PASTA_PROVA,
  rodarProva,
  naLista,
} from "./prova-lib";

const mostrarTudo = process.argv.includes("--tudo");
const gravar = process.argv.includes("--gravar");
const NORMAS = [
  { perfil: "abnt.txt", gabarito: "gabarito-abnt.txt", pdf: "prova-abnt.pdf" },
  { perfil: "apa.txt", gabarito: "gabarito-apa.txt", pdf: "prova-apa.pdf" },
];

let algumaDiferenca = false;
mkdirSync(join(PASTA_PROVA, "saida"), { recursive: true });

// O documento de prova como trabalho do Apud: dá para abrir no programa
// (copie para Documentos\Apud) e para ver a página inteira no PDF.
const { documento: deAntes } = documentoDeProva();
// R3g-1: o documento de prova na lista do trabalho, com a ABNT (o modelo do .apud gravado).
const documento = naLista(deAntes, carregarPerfil("abnt.txt").modelo);
const agora = new Date().toISOString();
writeFileSync(
  join(PASTA_PROVA, "saida", "documento-de-prova.apud"),
  escreverArquivo({
    nome: "Documento de prova",
    modelo: carregarPerfil("abnt.txt").modelo,
    ajustes: {},
    criadoEm: agora,
    modificadoEm: agora,
    documento,
  }),
);
// A página inteira pelo conversor do Apud, nas duas normas.
{
  const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "public", "fontes")] }] });
  for (const [arquivo, sigla] of [["abnt.txt", "abnt"], ["apa.txt", "apa"]]) {
    const { modelo, csl } = carregarNorma(arquivo);
    const naNorma = comoNaNorma(deAntes, modelo);
    mapearImagens(compilador, naNorma);
    const r = compilador.compile({ mainFileContent: documentoParaTypst(naNorma, modelo, { titulo: "Documento de prova", csl }) });
    if (!r.result) {
      r.printDiagnostics();
      throw new Error(`o conversor não conseguiu montar o documento de prova em ${sigla}`);
    }
    writeFileSync(join(PASTA_PROVA, "saida", `documento-de-prova-${sigla}.pdf`), compilador.pdf(r.result));
    console.log(`Documento de prova inteiro, pelo conversor: testes/prova/saida/documento-de-prova-${sigla}.pdf`);
  }
}

for (const norma of NORMAS) {
  const resultado = rodarProva(norma.perfil);
  writeFileSync(join(PASTA_PROVA, "saida", norma.pdf), gerarPdf(resultado.typst));
  console.log(`\n=== ${norma.perfil} (PDF em testes/prova/saida/${norma.pdf}) ===`);

  if (mostrarTudo || !existsSync(join(PASTA_PROVA, norma.gabarito))) {
    console.log("\n== Chamadas ==");
    for (const c of resultado.chamadas) console.log(`${c.escrita}  →  ${c.saida}`);
    console.log("\n== Referências ==");
    for (const r of resultado.referencias) console.log(r);
  }
  if (gravar) {
    const nome = nomeDoModelo(carregarPerfil(norma.perfil).modelo);
    writeFileSync(join(PASTA_PROVA, norma.gabarito), escreverGabarito(resultado, nome));
    console.log(`\n${norma.gabarito} gravado com a saída atual (${nome}).`);
    continue;
  }
  if (!existsSync(join(PASTA_PROVA, norma.gabarito))) {
    console.log(`\n(sem ${norma.gabarito} para comparar)`);
    continue;
  }
  const diferencas = compararComGabarito(resultado, lerGabarito(norma.gabarito));
  if (diferencas.length) {
    algumaDiferenca = true;
    console.log(`\n✗ ${diferencas.length} diferença(s) em relação a ${norma.gabarito}:`);
    for (const d of diferencas) console.log(`  ${d}`);
  } else {
    console.log(`\n✓ igual ao ${norma.gabarito}: ${resultado.chamadas.length} chamadas e ${resultado.referencias.length} referências.`);
  }
}

process.exit(algumaDiferenca ? 1 : 0);
