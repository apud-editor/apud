// Os artigos de prova da R27o-8: as linhas numeradas desde o título, o resumo em partes, uma lista de referências antes dos métodos e outra
// depois, as obras citadas só numa tabela depois das do texto, a página sem número e a data da obra original entre colchetes. Texto próprio,
// dados e obras fictícios.
//
// Uso: npx tsx scripts/prova-da-pagina-e-das-listas.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown de cada um
//      npx tsx scripts/prova-da-pagina-e-das-listas.ts --gravar  regrava o arquivo da prova no Windows: o primeiro, ainda com uma lista só

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { comAbertura, comTexto } from "../src/documento/lista";
import { documentoVazio, type Bloco, type BlocoDaAbertura, type Documento, type Referencia, type Trecho } from "../src/documento/modelo";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, carregarNorma } from "./prova-lib";
import { documentoParaWordNoNode } from "./word-lib";

const t = (texto: string, negrito = false): Trecho => ({ texto, ...(negrito ? { marcas: ["negrito"] } : {}) }) as Trecho;
const citar = (...obras: string[]): Trecho => ({ citacao: { tipo: "parenteses", obras: obras.map((referencia) => ({ referencia })) } }) as Trecho;
const naPagina = (referencia: string, valor: string): Trecho => ({ citacao: { tipo: "narrativa", obra: { referencia, localizador: { tipo: "pagina", valor } } } }) as Trecho;
const par = (...trechos: (string | Trecho)[]): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((x) => (typeof x === "string" ? t(x) : x)) });
const h = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [t(texto)] }) as Bloco;
const lista = (): Bloco => ({ tipo: "referencias" });

const artigo = (id: string, sobrenome: string, prenomes: string, titulo: string, revista: string, ano: number, paginas: string): Referencia => ({ id, tipo: "artigo", autores: [{ sobrenome, prenomes }], titulo, publicacao: { titulo: revista, volume: "7", numero: "2" }, paginas, data: { ano } });
const REFERENCIAS: Referencia[] = [
  artigo("nery", "Nery", "Lia Campos", "A chuva que a escola mede", "Revista da Escola Aberta", 2021, "11-24"),
  artigo("pinto", "Pinto", "Davi Rocha", "Pluviômetros de garrafa", "Cadernos de Ciência na Escola", 2019, "40-52"),
  artigo("sales", "Sales", "Rita Moura", "O caderno do tempo", "Revista da Escola Aberta", 2020, "5-18"),
  artigo("braga", "Braga", "Ivo Lemos", "Ler o céu antes da aula", "Ensino e Clima", 2018, "77-90"),
  artigo("couto", "Couto", "Nara Dias", "Erros de leitura em aparelhos caseiros", "Medidas", 2022, "101-112"),
  artigo("freire", "Freire", "Téo Assis", "Chuva em cinco bairros", "Ensino e Clima", 2017, "33-41"),
  artigo("lobo", "Lobo", "Sara Pires", "Dez anos de chuva no pátio", "Cadernos de Ciência na Escola", 2016, "60-71"),
  { id: "moura", tipo: "livro", autores: [{ sobrenome: "Moura", prenomes: "Elias" }], titulo: "O tempo das nuvens", cidade: "Ouro Claro", editora: "Casa do Pátio", data: { ano: 2014 }, original: { data: { ano: 1975 } } } as unknown as Referencia,
];

const RESUMO: BlocoDaAbertura = {
  tipo: "resumo",
  idioma: "pt-BR",
  paragrafos: [
    [t("Objetivo: ", true), t("saber se um pluviômetro de garrafa, feito pelos alunos, mede a chuva tão bem quanto o da estação do bairro.")],
    [t("Métodos: ", true), t("cinco turmas anotaram a chuva do pátio durante um semestre, sempre às sete da manhã, e compararam os números com os da estação.")],
    [t("Conclusão: ", true), t("a diferença média foi de 1,4 mm, pequena o bastante para o uso em aula.")],
  ],
  palavrasChave: ["chuva", "escola", "medida"],
} as BlocoDaAbertura;

const TABELA: Bloco = {
  tipo: "tabela", id: "tab-chuva", cabecalho: 1, titulo: [t("Chuva medida em outros pátios, em milímetros por ano")], fonte: [t("as obras citadas.")],
  linhas: [["Lugar", "Chuva"], [[t("Cinco bairros "), citar("freire")], "1.240"], [[t("Um pátio, dez anos "), citar("lobo")], "1.310"], [[t("Cadernos do tempo "), citar("sales")], "1.275"]].map((l) => l.map((c) => (typeof c === "string" ? [t(c)] : c))),
} as unknown as Bloco;

const INTRODUCAO: Bloco[] = [
  h("Introdução"),
  par("Medir a chuva é uma das primeiras coisas que uma escola pode fazer com o próprio pátio ", citar("nery"), ". O aparelho mais barato é uma garrafa cortada, e há mais de um jeito de montá-lo ", citar("pinto"), ". O que ainda não se sabe é quanto ele erra, e é essa a pergunta deste artigo de prova, com dados fictícios."),
  par("Quem anota todos os dias aprende também a esperar a resposta ", citar("sales", "nery"), ". Outras escolas já mediram a chuva do pátio por anos seguidos, com aparelhos parecidos."),
  TABELA,
  par("As turmas menores leem o céu antes de ler o número ", citar("braga"), ", e isso ajuda a achar o dia em que o caderno ficou em branco."),
];
const METODOS: Bloco[] = [
  h("Métodos"),
  par("Cada turma montou dois aparelhos e anotou os dois. As leituras seguiram o roteiro de outra escola ", citar("pinto"), ", e os erros foram contados como se faz com aparelhos caseiros ", citar("couto"), ". Quando a garrafa transbordava, a leitura do dia não entrava na conta, e o caderno dizia por quê."),
  par("A comparação com a estação do bairro usou a média de cada semana, e não a de cada dia, porque a chuva da madrugada às vezes caía num dia para a escola e em outro para a estação."),
];

function trabalho(blocos: Bloco[], titulo: string): Documento {
  const base = documentoVazio();
  const usadas = JSON.stringify(blocos);
  const doc = { ...base, dados: { ...base.dados, tipo: "artigo" as const, titulo, tituloCurto: "A chuva no pátio", autores: ["Lia Campos Nery", "Davi Rocha Pinto"], ano: 2027 }, referencias: REFERENCIAS.filter((r) => usadas.includes(`"referencia":"${r.id}"`)) };
  return comAbertura(comTexto(doc, blocos), [{ tipo: "paginaDeTitulo" } as BlocoDaAbertura, RESUMO]);
}

const LISTAS = { "Lista de referências › listas": "uma em cada bloco de lista" };
const TABELAS = { "Lista de referências › obras só em tabelas e figuras": "depois das do texto" };
const NUMERICO = { "sistema de chamada": "numérico", "citação, forma do número": "sobrescrito" };
const SEM_NUMERO = { "Página › Número da página › posição": "nenhum" };
const LINHAS = { "Página › numeração das linhas": "sim", "Página › numeração das linhas, começa": "na primeira página" };
const TITULO = "A chuva que cabe numa garrafa";

const PROVAS: { nome: string; modelo: "abnt.txt" | "apa.txt"; ajustes: Record<string, string>; doc: Documento }[] = [
  { nome: "1 - duas listas e linhas numeradas desde o título", modelo: "abnt.txt", ajustes: { ...NUMERICO, ...LISTAS, ...LINHAS }, doc: trabalho([...INTRODUCAO.filter((b) => b !== TABELA), lista(), ...METODOS, lista()], TITULO) },
  { nome: "2 - obras só na tabela, números do programa", modelo: "abnt.txt", ajustes: { ...NUMERICO, ...TABELAS }, doc: trabalho([...INTRODUCAO, ...METODOS, lista()], TITULO) },
  { nome: "3 - obras só na tabela, Vancouver", modelo: "abnt.txt", ajustes: { "estilo csl": "vancouver-nlm.csl", ...TABELAS }, doc: trabalho([...INTRODUCAO, ...METODOS, lista()], TITULO) },
  {
    nome: "4 - sem número de página, resumo em três partes",
    modelo: "abnt.txt",
    ajustes: { ...SEM_NUMERO, "citação, data da obra original": "antes do ano, entre colchetes" },
    doc: trabalho([...INTRODUCAO.filter((b) => b !== TABELA), par("A nuvem baixa engana quem só olha para cima ", citar("moura"), ". ", naPagina("moura", "29"), " já avisava que o pátio vê mais do que a janela."), ...METODOS, lista()], TITULO),
  },
  { nome: "5 - APA, duas listas, linhas desde o título, sem número de página", modelo: "apa.txt", ajustes: { ...LISTAS, ...LINHAS, ...SEM_NUMERO }, doc: trabalho([...INTRODUCAO, lista(), ...METODOS, lista()], TITULO) },
];

const agora = "2027-01-02T12:00:00.000Z";
if (process.argv[2] === "--gravar") {
  const { modelo: arquivo, ajustes, doc } = PROVAS[0];
  const { "Lista de referências › listas": _, ...semAsListas } = ajustes as Record<string, string>;
  const modelo = carregarModelo(arquivo);
  writeFileSync(join("testes", "figuras", "duas-listas.apud"), escreverArquivo({ nome: "Duas listas", modelo, ajustes: { [modelo.identificacao.nome]: semAsListas }, criadoEm: agora, modificadoEm: agora, documento: doc }));
  process.exit(0);
}
const pasta = process.argv[2] ?? join("testes", "prova", "saida");
mkdirSync(pasta, { recursive: true });
const compilador = criarCompiladorDeTeste();
for (const { nome, modelo: arquivo, ajustes, doc } of PROVAS) {
  const norma = carregarNorma(arquivo, ajustes);
  const r = compilador.compile({ mainFileContent: documentoParaTypstComLista(doc, norma.modelo, { titulo: TITULO, csl: norma.csl }) });
  if (!r.result) {
    r.printDiagnostics();
    process.exit(1);
  }
  const modelo = carregarModelo(arquivo);
  writeFileSync(join(pasta, `${nome}.pdf`), compilador.pdf(r.result));
  writeFileSync(join(pasta, `${nome}.docx`), await documentoParaWordNoNode(doc, norma, TITULO));
  writeFileSync(join(pasta, `${nome}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
  writeFileSync(join(pasta, `${nome}.apud`), escreverArquivo({ nome, modelo, ajustes: { [modelo.identificacao.nome]: ajustes }, criadoEm: agora, modificadoEm: agora, documento: doc }));
  console.log(join(pasta, nome));
}
