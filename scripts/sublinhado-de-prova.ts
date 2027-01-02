// O trabalho de prova do sublinhado (R15a): um sublinhado em cada lugar em que o negrito vale, sozinho e com o negrito, o
// itálico e o sobrescrito. É o que os testes levam e trazem pelo .apud, pelo editor, pelo .docx e pelo Markdown
// (src/documento/sublinhado.test.ts).

import { adicionarAAbertura, documentoVazio, type Abertura, type Bloco, type BlocoDaAbertura, type Marca, type TrechoDeTexto } from "../src/documento/modelo";
import { listaDaAbertura } from "../src/forma/abertura-na-lista";
import type { ModeloResolvido } from "../src/modelos/tipos";
import { trabalhoNovo } from "../src/telas/trabalho";
import type { Trabalho } from "../src/arquivos/formato";

const s = (texto: string, ...marcas: Marca[]): TrechoDeTexto => ({ texto, marcas });
const t = (texto: string): TrechoDeTexto => ({ texto });
/** "nome liso", "nome forte", "nome leve" e "nome total": o sublinhado sozinho, com o negrito, com o itálico e com os dois. */
const emTudo = (nome: string): TrechoDeTexto[] => [
  t(`Aqui, `),
  s(`${nome} liso`, "sublinhado"),
  t(", "),
  s(`${nome} forte`, "negrito", "sublinhado"),
  t(", "),
  s(`${nome} leve`, "italico", "sublinhado"),
  t(" e "),
  s(`${nome} total`, "negrito", "italico", "sublinhado"),
  t("."),
];

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg==";

export const TEXTO_SUBLINHADO: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [t("O começo "), s("sublinhado", "sublinhado"), t(" de um capítulo")] },
  {
    tipo: "paragrafo",
    trechos: [...emTudo("parágrafo").slice(0, -1), t(". A área tem 5 m"), s("2", "sublinhado", "sobrescrito"), t(" e uma nota"), { nota: { trechos: emTudo("nota") } }, t(" no meio.")],
  },
  { tipo: "titulo", nivel: 2, trechos: [t("Uma seção "), s("de leve", "italico", "sublinhado")] },
  {
    tipo: "lista",
    sequencia: false,
    itens: [{ trechos: emTudo("item"), subitens: [{ trechos: [t("um subitem "), s("com traço", "sublinhado"), t(";")] }] }, { trechos: [t("o último item.")] }],
  },
  { tipo: "citacaoLonga", paragrafos: [emTudo("citação")] },
  {
    tipo: "tabela",
    id: "tab1",
    titulo: [t("Tabela com "), s("legenda", "sublinhado")],
    linhas: [
      [[t("Grupo")], [t("Valor "), s("médio", "negrito", "sublinhado")]],
      [[s("Célula", "sublinhado")], [t("12")]],
    ],
    cabecalho: 1,
    fonte: [t("Dados da "), s("pesquisa", "sublinhado"), t(".")],
  },
  { tipo: "figura", id: "fig1", imagem: "ponto", titulo: [t("Figura com "), s("outra legenda", "italico", "sublinhado")], fonte: [t("Acervo da "), s("escola", "sublinhado"), t(".")] },
  { tipo: "paragrafo", trechos: [t("O fim do texto.")] },
];

const ABERTURA_SUBLINHADA: BlocoDaAbertura[] = [
  { tipo: "dedicatoria", paragrafos: [[t("À "), s("família", "sublinhado"), t(".")]] },
  { tipo: "agradecimentos", paragrafos: [emTudo("agradecimento")] },
  { tipo: "epigrafe", paragrafos: [[t("A escuta "), s("começa", "italico", "sublinhado"), t(" cedo.")]], autoria: "Autora Fictícia" },
  { tipo: "resumo", idioma: "pt-BR", paragrafos: [emTudo("resumo")], palavrasChave: ["Escola"] },
];

/** O trabalho de prova, num TCC de mentira, no modelo dado. */
export function trabalhoSublinhado(modelo: ModeloResolvido): Trabalho {
  const dados = { ...documentoVazio().dados, tipo: "tcc" as const, titulo: "O traço embaixo das letras" };
  const novo = trabalhoNovo({ dados } as Parameters<typeof trabalhoNovo>[0], modelo, new Date("2026-12-23T12:00:00Z"));
  const abertura = ABERTURA_SUBLINHADA.reduce<Abertura>((a, b) => {
    const com = adicionarAAbertura(a, b.tipo, "idioma" in b ? b.idioma : undefined);
    return { ...com, blocos: com.blocos.map((x) => (x.tipo === b.tipo ? b : x)) };
  }, { blocos: [{ tipo: "folhaDeRosto" }, { tipo: "sumario" }] as BlocoDaAbertura[], guardados: [], semIdentificacao: false });
  return {
    ...novo,
    documento: { ...novo.documento, imagens: [{ id: "ponto", formato: "png", dados: PNG, largura: 4, altura: 4 }], blocos: [...listaDaAbertura(abertura.blocos, modelo, "tcc"), ...TEXTO_SUBLINHADO] },
  };
}

/** Todos os pedaços sublinhados de um texto do Apud, no lugar em que estão: o texto e as marcas. */
export function sublinhados(x: unknown, saida: string[] = []): string[] {
  if (Array.isArray(x)) for (const y of x) sublinhados(y, saida);
  else if (x && typeof x === "object") {
    const { texto, marcas } = x as Partial<TrechoDeTexto>;
    if (typeof texto === "string" && marcas?.includes("sublinhado")) saida.push(`${texto} (${marcas.join(", ")})`);
    else Object.values(x).forEach((y) => sublinhados(y, saida));
  }
  return saida;
}

/** O mesmo trabalho sem nenhum sublinhado. */
export function semSublinhado<T>(x: T): T {
  if (Array.isArray(x)) return x.map(semSublinhado) as T;
  if (!x || typeof x !== "object") return x;
  const saida = Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "marcas" ? (v as Marca[]).filter((m) => m !== "sublinhado") : semSublinhado(v)]));
  if (Array.isArray(saida.marcas) && !saida.marcas.length) delete saida.marcas;
  return saida as T;
}
