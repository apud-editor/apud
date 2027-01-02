// O que o estilo das referências faz em cada regra que o modelo deixa "como no estilo" (R14f): "com 3 autores ou mais",
// "iniciais", "Disponível em:". A tela mostra este valor no lugar da frase, que não dizia nada.
//
// Não há tabela por norma: quem responde é o próprio estilo. O motor de citações monta obras inventadas com o arquivo CSL (o
// do Apud ou o de uma revista), e o valor é lido do que saiu. Assim vale o que o estilo faz de verdade, também quando a opção
// vem de cima no arquivo, de uma parte copiada ou do arquivo de termos do idioma:
//   - o et al.: obras com 2, 3, 4… autores; o valor é a primeira em que falta algum nome;
//   - as palavras e os meses: a mesma obra montada de novo com uma marca no lugar da palavra (pelas mudanças por cima do
//     estilo, por-cima.ts); o que estava no lugar da marca é a palavra do estilo. Sem marca, o estilo não usa aquela palavra.
// O estilo é o de antes das mudanças que o modelo pede: o valor não muda quando a pessoa escolhe outra opção.
//
// Quando o valor não cabe em poucas palavras, vai um exemplo montado pelo motor ("Ex.: …").

import { LeitorDeCitacoes } from "../modelos/citacoes";
import type { PerfilResolvido } from "../perfis/tipos";
import type { ItemCsl } from "./csl-json";
import { idiomaDoEstilo } from "./idioma-do-estilo";
import { textoDaReferencia, type CitacoesDoEstilo, type ListaPronta, type ObraNaChamada } from "./lista";
import { OBRAS_DA_FORMA, pedacosNoEstilo, type PedacoDaForma } from "./forma-na-tela";
import { aplicarMudancasPorCima } from "./por-cima";
import { pedeONumerico } from "./numerico";
import { RECUO_DO_ESTILO_EM_CM } from "../modelos/valores";

/** O valor de uma regra no estilo. */
export interface ValorNoEstilo {
  /** O que o campo mostra ("Abreviar com 3 autores ou mais"). */
  campo: string;
  /** O que a lista aberta mostra, antes de "(como no estilo)", quando é diferente do campo ("com 3 autores ou mais"). */
  naLista?: string;
  /** O resto, para a dica do nome ("Saem os 19 primeiros…"). */
  detalhe?: string;
  /** O destaque do pedaço de referência (R27o-5: o título do livro em negrito). */
  destaque?: PedacoDaForma["destaque"];
}

/** Os valores pelo nome da regra ("estilo, prenomes"; na lista de referências, "ordem" e "recuo das linhas seguintes"). */
export type ValoresDoEstilo = ReadonlyMap<string, ValorNoEstilo>;

/** Quem monta: no programa, o worker (lista-no-worker.ts); nos testes, o motor direto. */
export interface MotorDoEstilo {
  montar(csl: string, itens: ItemCsl[]): Promise<ListaPronta>;
  citar(csl: string, itens: ItemCsl[], chamadas: ObraNaChamada[][], notas: number[]): Promise<CitacoesDoEstilo>;
}

/** Até quantos autores a obra inventada vai: a APA abrevia com 21. Acima disto, vale "todos os autores". */
const MAXIMO_DE_AUTORES = 30;
const doisDigitos = (n: number) => String(n).padStart(2, "0");
/** Cada autor tem um sobrenome só dele: assim o estilo não acrescenta nomes para diferenciar as obras. */
const sobrenome = (autores: number, i: number) => `Autor${doisDigitos(autores)}n${doisDigitos(i)}`;
const data = (ano: number, mes?: number, dia?: number) => ({ "date-parts": [[ano, ...(mes ? [mes] : []), ...(dia ? [dia] : [])]] });

const livroCom = (autores: number): ItemCsl => ({
  id: `autores-${autores}`,
  type: "book",
  title: `Obra ${doisDigitos(autores)}`,
  author: Array.from({ length: autores }, (_, i) => ({ family: sobrenome(autores, i + 1), given: "Bruno" })),
  publisher: "Editora",
  "publisher-place": "Cidade",
  issued: data(2001),
});
const COM_AUTORES = Array.from({ length: MAXIMO_DE_AUTORES - 1 }, (_, i) => livroCom(i + 2));
const DUPLA: ItemCsl = { ...livroCom(2), id: "dupla", author: [{ family: "Silveira", given: "Bruno" }, { family: "Moraes", given: "Ernesto" }] };
const NA_ORDEM: ItemCsl[] = (
  [
    ["Moraes", 2005],
    ["Zanella", 2015],
    ["Abreu", 2010],
  ] as const
).map(([family, ano]) => ({ ...livroCom(1), id: family, author: [{ family, given: "Bruno" }], issued: data(ano) }));
const PAGINA: ItemCsl = { id: "pagina", type: "webpage", title: "Assunto", author: [{ family: "Silveira", given: "Bruno" }], "container-title": "Portal", URL: "https://exemplo.org/a", issued: data(2001, 3, 15), accessed: data(2003, 3, 10) };
/** A página sem data: a APA e o Chicago só escrevem o acesso nela. */
const SEM_DATA: ItemCsl = (({ issued: _, ...resto }) => ({ ...resto, id: "sem-data", author: [{ family: "Moraes", given: "Bruno" }] }))(PAGINA);
const CAPITULO: ItemCsl = { id: "capitulo", type: "chapter", title: "Assunto", author: [{ family: "Silveira", given: "Bruno" }], editor: [{ family: "Moraes", given: "Ernesto" }], "container-title": "Coletânea", publisher: "Editora", "publisher-place": "Cidade", page: "10-20", issued: data(2001) };
const NO_MES = Array.from({ length: 12 }, (_, i): ItemCsl => ({ id: `mes-${i + 1}`, type: "article-journal", title: `Assunto ${doisDigitos(i + 1)}`, author: [{ family: `Mensal${doisDigitos(i + 1)}`, given: "Bruno" }], "container-title": "Revista Comprida", "container-title-short": "Rev. Compr.", volume: "4", page: "10-20", issued: data(2001, i + 1, 15) }));
/** O mesmo artigo, como notícia e como página: um estilo que não escreve o mês do artigo pode escrever o delas. */
const comoOutroTipo = (tipo: string) => NO_MES.map((o, i) => ({ ...o, id: `${tipo}-${i + 1}`, type: tipo, URL: "https://exemplo.org/a", accessed: data(2003, i + 1, 10) }));
const NOTICIAS = comoOutroTipo("article-newspaper");
const PAGINAS = comoOutroTipo("webpage");

const MARCA = { "available at": "Qendereco", accessed: "Qacesso", in: "Qdentro" } as const;
const MARCA_DO_MES = Array.from({ length: 12 }, (_, i) => `Qmes${String.fromCharCode(97 + i)}`);

/** Os autores que saíram: com todos, undefined; senão, quantos dos primeiros. */
function autoresQueSairam(texto: string, autores: number): { faltam: boolean; primeiros: number } {
  let primeiros = 0;
  const saiu = (i: number) => texto.toLowerCase().includes(sobrenome(autores, i).toLowerCase());
  while (primeiros < autores && saiu(primeiros + 1)) primeiros++;
  return { faltam: primeiros < autores, primeiros };
}

function etAl(textos: Map<number, string>): ValorNoEstilo | undefined {
  if (![...textos.values()].some((t) => /autor\d\dn01/i.test(t))) return undefined;
  for (const [n, texto] of [...textos].sort((a, b) => a[0] - b[0])) {
    const { faltam, primeiros } = autoresQueSairam(texto, n);
    if (!faltam) continue;
    if (!primeiros) return undefined;
    return { campo: `Abreviar com ${n} autores ou mais`, naLista: `com ${n} autores ou mais`, detalhe: primeiros === 1 ? "Sai só o primeiro autor." : `Saem os ${primeiros} primeiros autores.` };
  }
  return { campo: "todos os autores" };
}

/** O que está em `normal` no lugar da marca de `marcado` (o resto do texto é igual nos dois). */
function noLugarDaMarca(normal: string, marcado: string, marca: string): string | undefined {
  const i = marcado.toLowerCase().indexOf(marca.toLowerCase());
  if (i < 0) return undefined;
  // O texto igual nos dois: antes da marca, até a marca de antes; depois dela, até a seguinte.
  const antes = marcado.slice(0, i).split(/Q[a-z]+/i).pop()!;
  const depois = marcado.slice(i + marca.length).split(/Q[a-z]+/i)[0];
  const inicio = normal.indexOf(antes) + antes.length;
  if (inicio < antes.length) return undefined;
  const fim = depois ? normal.indexOf(depois, inicio) : normal.length;
  return fim > inicio ? normal.slice(inicio, fim).trim() || undefined : undefined;
}

const mesPorExtenso = (idioma: string, mes: number) => new Intl.DateTimeFormat(idioma, { month: "long", timeZone: "UTC" }).format(Date.UTC(2001, mes - 1, 15)).toLowerCase();

/** Um exemplo do que o motor montou. */
const exemplo = (texto: string | undefined): ValorNoEstilo | undefined => (texto?.trim() ? { campo: `Ex.: ${texto.trim()}` } : undefined);

/** Lê do estilo o valor de cada regra. `csl` é o estilo sem as mudanças do modelo (NormaDoTrabalho.cslDoEstilo). */
export async function valoresDoEstilo(csl: string, motor: MotorDoEstilo): Promise<Map<string, ValorNoEstilo>> {
  const idioma = idiomaDoEstilo(csl);
  const obras = [...COM_AUTORES, DUPLA, PAGINA, SEM_DATA, CAPITULO, ...NO_MES, ...NOTICIAS, ...PAGINAS, ...OBRAS_DA_FORMA];
  const comMarcas = aplicarMudancasPorCima(csl, { palavras: { ...MARCA }, meses: MARCA_DO_MES }, idioma);
  const [normal, marcada, ordenada, citada] = await Promise.all([
    motor.montar(csl, obras),
    motor.montar(comMarcas, [PAGINA, SEM_DATA, CAPITULO, ...NO_MES, ...NOTICIAS, ...PAGINAS]),
    motor.montar(csl, NA_ORDEM),
    motor.citar(csl, COM_AUTORES, COM_AUTORES.map((o) => [{ id: o.id }]), COM_AUTORES.map((_, i) => i + 1)),
  ]);
  const textos = (l: ListaPronta) => new Map(l.referencias.map((r) => [r.id, textoDaReferencia(r).slice(r.margem ?? 0)]));
  const t = textos(normal);
  const m = textos(marcada);
  const valores = new Map<string, ValorNoEstilo>();
  const por = (regra: string, v: ValorNoEstilo | undefined) => v && valores.set(regra, v);

  por("estilo, et al. na lista", etAl(new Map(COM_AUTORES.map((o, i) => [i + 2, t.get(o.id) ?? ""]))));
  por("estilo, et al. na citação", etAl(new Map(COM_AUTORES.map((_, i) => [i + 2, citada.citacoes[i]?.map((p) => p.texto).join("") ?? ""]))) ?? { campo: "a citação não mostra os autores" });

  // Os nomes, na obra de dois autores: "Silveira, B., & Moraes, E.".
  const dupla = t.get("dupla") ?? "";
  por("estilo, prenomes", /bruno/i.test(dupla) ? { campo: "por extenso" } : /(silveira,? b\b)|(\bb\.? silveira)/i.test(dupla) ? { campo: "iniciais" } : exemplo(dupla.split("Obra")[0]));
  por("estilo, sobrenome", dupla.includes("SILVEIRA") ? { campo: "maiúsculas" } : dupla.includes("Silveira") ? { campo: "como escrito" } : exemplo(dupla.split("Obra")[0]));
  const entre = /silveira(.*?)(?=ernesto|moraes|\be\b\.? moraes)/i.exec(dupla)?.[1].replace(/bruno|(?<=^,? ?)B\b\.?/i, "");
  if (entre !== undefined) por("estilo, antes do último autor", entre.includes("&") ? { campo: "&" } : { campo: /\p{L}+/u.exec(entre)?.[0] ?? "nenhum" });

  const palavra = (regra: string, obra: string, marca: string, naoUsa: string) => {
    const [n, c] = [t.get(obra) ?? "", m.get(obra) ?? ""];
    const lida = noLugarDaMarca(n, c, marca);
    por(regra, lida ? { campo: lida } : c.toLowerCase().includes(marca.toLowerCase()) ? exemplo(n) : { campo: naoUsa });
  };
  // Sem a marca, o estilo não usa o termo: ou não escreve palavra nenhuma ali, ou a escreve direto (então vai o exemplo).
  const url = /(?:^|[.;,)\]] )([^.;,)\]]*?)\s*[<[(]?https:\/\/exemplo/.exec(t.get("pagina") ?? "")?.[1];
  if (url && !m.get("pagina")?.includes(MARCA["available at"])) por("estilo, rótulo do endereço", { campo: url });
  else palavra("estilo, rótulo do endereço", "pagina", MARCA["available at"], "nenhum");
  // O acesso: há estilos que só o escrevem na página sem data, e há os que usam outra palavra ("citado", "Recuperado").
  const comAcesso = ["pagina", "sem-data"].find((o) => m.get(o)?.toLowerCase().includes(MARCA.accessed.toLowerCase())) ?? ["pagina", "sem-data"].find((o) => t.get(o)?.includes("2003"));
  if (!comAcesso) por("estilo, rótulo do acesso", { campo: "a data do acesso não sai" });
  else if (m.get(comAcesso)?.toLowerCase().includes(MARCA.accessed.toLowerCase())) palavra("estilo, rótulo do acesso", comAcesso, MARCA.accessed, "nenhum");
  // A data vai inteira também quando o ano vem antes: "citado 2003 mar 10".
  else por("estilo, rótulo do acesso", exemplo(/[^.;[(]*2003(?:[ -]\p{L}{3,}\.?[ -]\d{1,2}\b)?/u.exec(t.get(comAcesso)!)?.[0]));
  palavra("estilo, in", "capitulo", MARCA.in, "nenhum");

  const artigo = t.get("mes-1") ?? "";
  por("estilo, nome da revista", artigo.includes("Revista Comprida") ? { campo: "por extenso" } : /Rev\.? Compr/.test(artigo) ? { campo: "abreviado" } : exemplo(artigo));

  // Os meses: abreviados (a forma curta do termo, que a regra troca), por extenso ou ausentes.
  for (const tipo of ["mes", "article-newspaper", "webpage"]) {
    const curtos = MARCA_DO_MES.map((marca, i) => noLugarDaMarca(t.get(`${tipo}-${i + 1}`) ?? "", m.get(`${tipo}-${i + 1}`) ?? "", marca));
    if (curtos.every(Boolean)) {
      por("estilo, meses", { campo: curtos.join(", ") });
      break;
    }
    if (t.get(`${tipo}-1`)?.toLowerCase().includes(mesPorExtenso(idioma, 1))) {
      por("estilo, meses", { campo: "por extenso" });
      break;
    }
  }
  if (!valores.has("estilo, meses")) por("estilo, meses", { campo: "o mês não sai" });

  // A forma das peças na lista (R27o-5): o pedaço que o estilo escreve.
  for (const [regra, p] of pedacosNoEstilo(normal)) por(regra, { campo: p.texto, ...(p.destaque ? { destaque: p.destaque } : {}) });

  por("recuo das linhas seguintes", { campo: normal.recuoDoEstilo ? `${String(RECUO_DO_ESTILO_EM_CM).replace(".", ",")} cm` : "nenhum" });
  const ordem = ordenada.referencias.map((r) => r.id[0]).join("");
  const ORDENS: Record<string, string> = { AMZ: "alfabética", MAZ: "pelo ano, da mais antiga", ZAM: "pelo ano, da mais nova", MZA: "pela ordem em que aparecem no texto" };
  por("ordem", ORDENS[ordem] ? { campo: ORDENS[ordem] } : exemplo(ordenada.referencias.map((r) => r.id).join(", ")));
  return valores;
}

/**
 * O que muda nos estilos do Apud: neles, quem escreve a citação no texto é o Apud, pelas regras do modelo, e não o arquivo CSL
 * (o et al. vem de "Autores na chamada"); e no sistema numérico a lista sai na ordem dos números.
 */
export function valoresNoEstiloDoApud(valores: ValoresDoEstilo, perfil: PerfilResolvido): ValoresDoEstilo {
  const r = new LeitorDeCitacoes(perfil);
  const numerico = pedeONumerico(r);
  const novos = new Map(valores);
  const minimo = r.e("citação, três ou mais autores", "primeiro autor e et al.") ? 3 : r.e("autores, quatro ou mais", "primeiro com et al.") ? 4 : null;
  novos.set(
    "estilo, et al. na citação",
    numerico ? { campo: "a citação não mostra os autores" } : minimo ? { campo: `Abreviar com ${minimo} autores ou mais`, naLista: `com ${minimo} autores ou mais`, detalhe: "Sai só o primeiro autor." } : { campo: "todos os autores" },
  );
  if (numerico) novos.set("ordem", { campo: "pela ordem em que aparecem no texto" });
  return novos;
}
