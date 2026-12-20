// O que vem antes do texto (capa, folha de rosto, página de título, resumos,
// dedicatória, epígrafe, agradecimentos e sumário): as decisões que não são
// medidas da norma. Quais elementos saem e em que ordem, a frase da natureza
// do trabalho, os rótulos de cada idioma e a data por extenso. Funções puras.
//
// A forma de cada elemento na página (medidas, destaques, rótulos da norma)
// fica em `folhas.ts` (`formaDaAbertura`, a forma resolvida da 6a-1c).

import { aberturaDe, pecasDe, textoDe, tituloRepetidoDe } from "../documento/lista";
import {
  ehTexto,
  type Bloco,
  type DadosDoTrabalho,
  type Data,
  type Epigrafe,
  type Errata,
  type Excecoes,
  type FaixasDaFolha,
  type FichaCatalografica,
  IDIOMA_OUTRO,
  type ListaDeSiglas,
  type Documento,
  type PaginaDaAbertura,
  type PaginaEmBrancoDaAbertura,
  type Resumo,
  type TextoDaAbertura,
  type TipoDaAbertura,
  type TipoDeTrabalho,
} from "../documento/modelo";
import { comoArtigo, descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { MENOS_EM_ARTIGO, SO_EM_ARTIGO } from "../perfis/valores";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import { ehPortugues, palavraNoIdioma, type TraducaoDoModelo } from "../modelos/idiomas";
import type { ModeloResolvido } from "../modelos/tipos";
import { faixasDasLinhas } from "./pecas";

// ---------------------------------------------------------------------------
// Quais elementos saem, e em que ordem

export type ElementoDaAbertura = (
  | { tipo: "capa"; faixas?: FaixasDaFolha; pdf?: string }
  | { tipo: "folhaDeRosto"; faixas?: FaixasDaFolha; pdf?: string }
  | { tipo: "fichaCatalografica"; bloco: FichaCatalografica }
  | { tipo: "paginaDeTitulo"; faixas?: FaixasDaFolha }
  | { tipo: "errata"; bloco: Errata }
  | { tipo: "folhaDeAprovacao"; faixas?: FaixasDaFolha }
  | { tipo: "dedicatoria"; bloco: TextoDaAbertura }
  | { tipo: "agradecimentos"; bloco: TextoDaAbertura }
  | { tipo: "epigrafe"; bloco: Epigrafe }
  | { tipo: "resumo"; resumo: Resumo }
  | { tipo: "listaDeIlustracoes"; excecoes?: Excecoes; especie?: string }
  | { tipo: "listaDeTabelas"; excecoes?: Excecoes }
  | { tipo: "listaDeSiglas"; bloco: ListaDeSiglas }
  | { tipo: "listaDeSimbolos"; bloco: ListaDeSiglas }
  | { tipo: "sumario"; excecoes?: Excecoes }
  | { tipo: "paginaEmBranco"; bloco: PaginaEmBrancoDaAbertura }
) & {
  /**
   * R3g-1: na lista do trabalho, há uma quebra de página logo antes do bloco.
   * Sem ela, ele fica na página do elemento de cima, onde a norma deixa
   * (forma/folhas-da-abertura.ts).
   */
  quebraAntes?: true;
};

/** O elemento da árvore de cada parte da abertura. */
export const ELEMENTO_DA_ABERTURA: Record<ElementoDaAbertura["tipo"], string> = {
  capa: "abertura.capa",
  folhaDeRosto: "abertura.folhaDeRosto",
  fichaCatalografica: "abertura.fichaCatalografica",
  paginaDeTitulo: "abertura.paginaDeTitulo",
  errata: "abertura.errata",
  folhaDeAprovacao: "abertura.folhaDeAprovacao",
  dedicatoria: "abertura.dedicatoria",
  agradecimentos: "abertura.agradecimentos",
  epigrafe: "abertura.epigrafe",
  resumo: "abertura.resumo",
  listaDeIlustracoes: "abertura.listas.ilustracoes",
  listaDeTabelas: "abertura.listas.tabelas",
  listaDeSiglas: "abertura.listas.siglas",
  listaDeSimbolos: "abertura.listas.simbolos",
  sumario: "abertura.sumario",
  paginaEmBranco: "abertura.paginaEmBranco",
};

/**
 * Se o modelo pede o elemento ("existe: sim"). Desde a paridade entre as
 * normas (29/11/2026), isso é só o ponto de partida: diz o que vem num
 * trabalho novo e o que a norma pede (para a nota discreta "A APA não pede
 * capa"). Não esconde nem bloqueia nada: qualquer elemento pode entrar na
 * Abertura em qualquer modelo, e o que está na Abertura sai no PDF.
 * A ABNT não pede página de título; a APA não pede capa, folha de rosto,
 * ficha, errata, folha de aprovação, dedicatória, epígrafe, agradecimentos,
 * listas nem sumário.
 */
export function pedidoNoModelo(modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho) {
  return (e: ElementoDaAbertura["tipo"]) => {
    const v = valorEfetivo(modelo, ELEMENTO_DA_ABERTURA[e], "existe")?.valor;
    // R8f: "só em artigo" (a página de título da ABNT: o título e a autoria no alto do artigo, NBR 6022). Sem o tipo do
    // trabalho, não pede.
    if (v?.tipo === "opcao" && v.valor === SO_EM_ARTIGO) return !!tipoDoTrabalho && comoArtigo(tipoDoTrabalho);
    return v?.tipo === "simnao" && v.valor;
  };
}

/**
 * Os blocos da abertura que saem no PDF, na ordem da lista do trabalho
 * (R3g-1). Num trabalho feito pelas telas de hoje, é a ordem da NBR 14724:
 * capa, folha de rosto, ficha catalográfica, página de título, errata, folha
 * de aprovação, dedicatória, agradecimentos, epígrafe, resumos, listas e
 * sumário, sempre o último (lugar-da-norma.ts). Todo bloco que está na Abertura sai, em
 * qualquer modelo: a norma só decide o que vem num trabalho novo (paridade
 * entre as normas). Bloco de texto vazio (dedicatória sem texto, resumo sem
 * texto, errata sem linhas nem referência, lista de siglas sem pares) não sai.
 */
export function elementosDaAbertura(doc: Pick<Documento, "blocos" | "dados">, modelo: ModeloResolvido): ElementoDaAbertura[] {
  const temTexto = (paragrafos: { texto: string }[][]) => paragrafos.some((p) => p.some((t) => t.texto.trim()));
  const lista: ElementoDaAbertura[] = [];
  // R3g-1: na ordem da lista do trabalho (uma peça fora da ordem da norma sai onde está), com a quebra de cada peça.
  let quebra = false;
  for (const b of aberturaDe(doc)) {
    const quebraAntes = quebra;
    quebra = b.tipo === "quebra";
    const por = (el: ElementoDaAbertura) => lista.push(quebraAntes ? { ...el, quebraAntes: true } : el);
    // As linhas da página, nas faixas (R3g-1). Sem linhas, as do modelo.
    const faixas = (p: PaginaDaAbertura) => (p.linhas ? { faixas: faixasDasLinhas(modelo, p.tipo, p.linhas, doc.dados) } : {});
    switch (b.tipo) {
      case "dedicatoria":
      case "agradecimentos":
        if (temTexto(b.paragrafos)) por({ tipo: b.tipo, bloco: b });
        break;
      case "epigrafe":
        if (temTexto(b.paragrafos)) por({ tipo: "epigrafe", bloco: b });
        break;
      case "resumo":
        if (b.trechos.some((t) => ehTexto(t) && t.texto.trim())) por({ tipo: "resumo", resumo: b });
        break;
      case "sumario":
      case "listaDeTabelas":
        por(b.excecoes ? { tipo: b.tipo, excecoes: b.excecoes } : { tipo: b.tipo });
        break;
      case "listaDeIlustracoes":
        // 3n-2a: a lista de uma espécie só.
        por({ tipo: b.tipo, ...(b.excecoes ? { excecoes: b.excecoes } : {}), ...(b.especie ? { especie: b.especie } : {}) });
        break;
      case "capa":
      case "folhaDeRosto":
        // 3n-1b (ideia 2): o PDF pronto que sai no lugar da folha montada.
        por({ tipo: b.tipo, ...faixas(b), ...(b.pdf ? { pdf: b.pdf } : {}) });
        break;
      case "paginaDeTitulo":
      case "folhaDeAprovacao":
        por({ tipo: b.tipo, ...faixas(b) });
        break;
      case "errata":
        if (temErrata(b)) por({ tipo: "errata", bloco: b });
        break;
      case "listaDeSiglas":
      case "listaDeSimbolos":
        if (b.itens.some((p) => [...p.termo, ...p.significado].some((t) => t.texto.trim()))) por({ tipo: b.tipo, bloco: b });
        break;
      case "fichaCatalografica":
        por({ tipo: "fichaCatalografica", bloco: b });
        break;
      case "paginaEmBranco":
        por({ tipo: "paginaEmBranco", bloco: b });
        break;
    }
  }
  return lista;
}

/** A errata tem o que mostrar: a referência do trabalho ou uma linha com algo escrito. */
export function temErrata(b: Errata): boolean {
  const algum = (ts: { texto: string }[]) => ts.some((t) => t.texto.trim());
  return algum(b.referencia) || linhasDaErrata(b).length > 0;
}

/** As linhas da errata que saem: sem as que estão todas em branco. */
export function linhasDaErrata(b: Errata): Errata["linhas"] {
  const algum = (ts: { texto: string }[]) => ts.some((t) => t.texto.trim());
  return b.linhas.filter((l) => l.folha.trim() || l.linha.trim() || algum(l.ondeSeLe) || algum(l.leiaSe));
}

// ---------------------------------------------------------------------------
// Página nova entre os elementos

/**
 * Os elementos que ocupam a folha inteira (a capa, a dedicatória no pé da
 * página...): o que vem depois deles começa sempre numa página nova.
 */
export const OCUPAM_A_FOLHA: ReadonlySet<TipoDaAbertura> = new Set(["capa", "folhaDeRosto", "fichaCatalografica", "paginaDeTitulo", "folhaDeAprovacao", "dedicatoria", "epigrafe", "paginaEmBranco"]);

/**
 * Os elementos que podem ficar sem página nova ("só este"), por exemplo dois
 * resumos na mesma página, ou a lista de símbolos logo depois da de siglas. A
 * errata não: ela é encartada no trabalho, numa folha só dela (NBR 14724).
 */
export const PODEM_FICAR_SEM_PAGINA_NOVA: ReadonlySet<TipoDaAbertura> = new Set([
  "agradecimentos",
  "resumo",
  "listaDeIlustracoes",
  "listaDeTabelas",
  "listaDeSiglas",
  "listaDeSimbolos",
  "sumario",
]);

/**
 * Se o elemento começa numa página nova: o modelo diz (Abertura › página nova) e o bloco pode ter um "só este". Com
 * "menos em artigo" (R8f: o resumo do artigo em ABNT, logo abaixo do título e da autoria, NBR 6022), o tipo do trabalho
 * decide; sem o tipo, vale como "sim".
 */
export function comecaEmPaginaNovaNaAbertura(modelo: ModeloResolvido, tipo: TipoDaAbertura, excecoes?: Excecoes, tipoDoTrabalho?: TipoDeTrabalho): boolean {
  if (!PODEM_FICAR_SEM_PAGINA_NOVA.has(tipo)) return true;
  const v = valorNoBloco(modelo, ELEMENTO_DA_ABERTURA[tipo], "página nova", excecoes)?.valor;
  if (v?.tipo === "opcao" && v.valor === MENOS_EM_ARTIGO) return !tipoDoTrabalho || !comoArtigo(tipoDoTrabalho);
  return v?.tipo === "simnao" ? v.valor : true;
}

/**
 * Se a página nova antes de um elemento pode sair: ele aceita, e o anterior não
 * ocupa a folha inteira (depois da capa, a página nova vem de qualquer jeito).
 * O primeiro elemento não tem página nova antes.
 */
export function paginaNovaPodeSair(anterior: TipoDaAbertura | undefined, tipo: TipoDaAbertura, modelo?: ModeloResolvido): boolean {
  return !!anterior && PODEM_FICAR_SEM_PAGINA_NOVA.has(tipo) && !ocupaAFolha(anterior, modelo);
}

/**
 * Se o elemento ocupa a folha inteira. A página de título que não ocupa uma
 * página própria (etapa 3k-1b, MLA) fica no alto da página, e o que vem
 * depois pode ficar na mesma página.
 */
export function ocupaAFolha(tipo: TipoDaAbertura, modelo?: ModeloResolvido): boolean {
  if (tipo === "paginaDeTitulo" && modelo && !paginaDeTituloPropria(modelo)) return false;
  return OCUPAM_A_FOLHA.has(tipo);
}

// ---------------------------------------------------------------------------
// Natureza do trabalho (folha de rosto)

/**
 * O gênero do nome da instituição, pela primeira palavra: "a" (Universidade,
 * Faculdade, Fundação), "o" (Instituto, Centro) ou "" quando não dá para saber
 * (uma sigla, por exemplo).
 */
export function generoDoNome(nome: string): "a" | "o" | "" {
  const primeira = nome.trim().split(/\s+/)[0] ?? "";
  if (/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{2,}$/.test(primeira)) return "";
  const p = primeira.toLowerCase();
  if (/(a|dade|ção|são|gem)$/.test(p)) return "a";
  if (/(o|or)$/.test(p)) return "o";
  return "";
}

/** "da Universidade X" / "do Instituto Y" / "de UNIVALI". */
export const deNome = (nome: string) => ({ a: "da", o: "do", "": "de" })[generoDoNome(nome)] + " " + nome.trim();
/** "à Universidade X" / "ao Instituto Y" / "a UNIVALI". */
const aNome = (nome: string) => ({ a: "à", o: "ao", "": "a" })[generoDoNome(nome)] + " " + nome.trim();

/**
 * A frase da natureza que o Apud monta pelo tipo, a disciplina, o curso e a
 * instituição (decisão de 21/11/2026). Se a pessoa escreveu a dela, vale a
 * dela. Sem nenhum dado, devolve "" (a natureza não sai).
 *   Trabalho apresentado à disciplina de Psicopatologia, do curso de
 *   Psicologia da Universidade do Vale do Itajaí, como requisito parcial para
 *   aprovação na disciplina.
 */
export function naturezaDoTrabalho(d: DadosDoTrabalho): string {
  if (d.natureza?.trim()) return d.natureza.trim();
  // Em outro idioma, o Apud não monta a frase (a escolha do Francisco, 3n-3a):
  // sai só a natureza que a pessoa escreveu.
  if (!ehPortugues(d.idioma)) return "";
  const disciplina = d.disciplina?.trim();
  const curso = d.curso?.trim();
  const instituicao = d.instituicao?.trim();
  if (!disciplina && !curso && !instituicao) return "";
  const partes: string[] = [];
  const tipo = descricaoDoTipo(d.tipo);
  if (disciplina && tipo.deDisciplina) partes.push(`à disciplina de ${disciplina}`);
  if (curso) partes.push(`${partes.length ? "do" : "ao"} curso de ${curso}${instituicao ? ` ${deNome(instituicao)}` : ""}`);
  else if (instituicao) partes.push(partes.length ? deNome(instituicao) : aNome(instituicao));
  const fim = tipo.deDisciplina && !disciplina ? "como requisito parcial para aprovação" : tipo.requisito;
  return `${tipo.apresentado} ${partes.join(", ")}, ${fim}.`;
}

// ---------------------------------------------------------------------------
// Rótulos de cada idioma

/** "pt-BR" → "pt". */
export const lingua = (idioma: string) => idioma.toLowerCase().split(/[-_]/)[0];

const IDIOMAS_NO_MODELO: Record<string, string> = { pt: "português", en: "inglês", es: "espanhol", fr: "francês", it: "italiano", de: "alemão" };

/**
 * O nome do idioma nas propriedades do modelo ("título em espanhol"). Os
 * rótulos de cada idioma (Resumo, Abstract, Resumen...) ficam no modelo Em
 * branco, e a norma pode trocar; um idioma sem rótulo usa os do inglês.
 */
export function nomeDoIdiomaNoModelo(idioma: string): string {
  return IDIOMAS_NO_MODELO[lingua(idioma)] ?? "inglês";
}

/**
 * O rótulo do resumo (RESUMO, Abstract...) e o das palavras-chave: os escritos
 * pela pessoa no bloco (o resumo em "Outro idioma…", etapa 3j) ou, sem eles,
 * os do modelo para o idioma (um idioma sem rótulo no modelo usa os do inglês,
 * como antes).
 */
export function rotulosDoResumo(modelo: ModeloResolvido, resumo: Resumo): { rotulo: string; rotuloDasPalavrasChave: string } {
  const idioma = nomeDoIdiomaNoModelo(resumo.idioma);
  const doModelo = (el: string, prop: string) => valorEfetivo(modelo, el, prop)?.texto ?? "";
  return {
    rotulo: resumo.rotulo?.trim() || doModelo("abertura.resumo", `título em ${idioma}`),
    rotuloDasPalavrasChave: resumo.rotuloDasPalavrasChave?.trim() || doModelo("abertura.resumo.palavrasChave", `rótulo em ${idioma}`),
  };
}

/** Se o resumo é num idioma que o Apud não conhece (os rótulos são da pessoa). */
export const resumoEmOutroIdioma = (r: Resumo) => r.idioma === IDIOMA_OUTRO;

// ---------------------------------------------------------------------------
// Datas, nomes e palavras-chave

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/**
 * "22 de novembro de 2026", "novembro de 2026" ou "2026", conforme o que se
 * sabe da data. Com a tradução do modelo (um trabalho em outro idioma, 3n-3a),
 * os meses e os moldes da tabela do idioma ("{mês} {dia}, {ano}" →
 * "November 22, 2026").
 */
export function dataPorExtenso(d: Data, traducao?: TraducaoDoModelo): string {
  const meses = traducao?.meses.length === 12 ? traducao.meses : MESES;
  const mes = d.mes && d.mes >= 1 && d.mes <= 12 ? meses[d.mes - 1] : undefined;
  const molde = (m: string | undefined) => m?.replace(/\{dia\}/g, String(d.dia)).replace(/\{mês\}/g, mes ?? "").replace(/\{ano\}/g, String(d.ano));
  if (mes && d.dia) return (traducao?.meses.length === 12 && molde(traducao.dataCompleta)) || `${d.dia} de ${mes} de ${d.ano}`;
  if (mes) return (traducao?.meses.length === 12 && molde(traducao.mesEAno)) || `${mes} de ${d.ano}`;
  return String(d.ano);
}

/** "30/11/2026", "11/2026" ou "2026": a data na forma numérica, com dia e mês de dois algarismos. */
export function dataNumerica(d: Data): string {
  const mes = d.mes && d.mes >= 1 && d.mes <= 12 ? String(d.mes).padStart(2, "0") : undefined;
  if (mes && d.dia) return `${String(d.dia).padStart(2, "0")}/${mes}/${d.ano}`;
  if (mes) return `${mes}/${d.ano}`;
  return String(d.ano);
}

/** A data como o modelo pede (etapa 3k-1a): por extenso ("30 de novembro de 2026") ou numérica ("30/11/2026"). */
export function dataDoModelo(d: Data, modelo: ModeloResolvido): string {
  return valorEfetivo(modelo, "abertura", "formato da data")?.texto === "numérico" ? dataNumerica(d) : dataPorExtenso(d, modelo.traducao);
}

/** O ano que sai na capa e na folha de rosto: o do trabalho ou, se faltar, o da data de entrega. */
export const anoDoTrabalho = (d: DadosDoTrabalho): number | undefined => d.ano ?? d.dataDeEntrega?.ano;

/** "Ana", "Ana e Bruno", "Ana, Bruno e Carla" (o "e" no idioma do trabalho: "Ana and Bruno"). */
export function juntarNomes(nomes: string[], e = "e"): string {
  const n = nomes.map((x) => x.trim()).filter(Boolean);
  if (n.length <= 1) return n[0] ?? "";
  return `${n.slice(0, -1).join(", ")} ${e} ${n[n.length - 1]}`;
}

/** "Título: subtítulo", como pedem a capa da ABNT e a página de título da APA. */
export function tituloCompleto(d: DadosDoTrabalho): { titulo: string; subtitulo: string } {
  return { titulo: d.titulo.trim(), subtitulo: d.subtitulo?.trim() ?? "" };
}

/**
 * As palavras-chave como saem: separadas pelo separador do modelo, com ou sem
 * ponto no fim. As palavras ficam como a pessoa escreveu (o Apud não muda as
 * letras). Um ponto que a pessoa já pôs no fim não fica dobrado.
 */
export function palavrasChave(palavras: string[], separador: "ponto e vírgula" | "vírgula" | "ponto", final: "ponto" | "nenhum"): string {
  const sep = separador === "vírgula" ? ", " : separador === "ponto" ? ". " : "; ";
  const lista = palavras.map((p) => p.trim().replace(/[.;,]+$/, "")).filter(Boolean);
  if (!lista.length) return "";
  return lista.join(sep) + (final === "ponto" ? "." : "");
}

/**
 * APA: o título do trabalho se repete no começo do texto, menos quando o texto
 * já começa por ele (a pessoa escreveu o título como primeiro título do texto).
 */
export function repetirTituloNoTexto(d: DadosDoTrabalho, blocos: Bloco[]): boolean {
  const titulo = d.titulo.trim();
  if (!titulo) return false;
  const primeiro = blocos.find((b) => !(b.tipo === "paragrafo" && !b.trechos.some((t) => !ehTexto(t) || t.texto.trim())));
  if (primeiro?.tipo !== "titulo") return true;
  const texto = primeiro.trechos.map((t) => (ehTexto(t) ? t.texto : "")).join("").trim();
  const simples = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ");
  const completo = d.subtitulo?.trim() ? `${titulo}: ${d.subtitulo.trim()}` : titulo;
  return simples(texto) !== simples(titulo) && simples(texto) !== simples(completo);
}

/** O elemento do título repetido na árvore, e a propriedade que o "só este" muda. */
export const ELEMENTO_DO_TITULO_REPETIDO = "titulos.repetido";
export const REPETIR_NO_COMECO = "repetir no começo do texto";

/** O título repetido no começo do texto, como o editor mostra e o PDF escreve (decisão 19, etapa 3j). */
export interface LinhaDoTituloRepetido {
  /** O título como sai: "Título: subtítulo". */
  texto: string;
  /** Se sai no PDF. */
  sai: boolean;
  /**
   * Por que não sai: a pessoa tirou com "só este", o texto já começa pelo
   * título, ou a página de título fica no alto do texto, com o título (etapa 3k-1b).
   */
  motivo?: "só este" | "o texto já começa pelo título" | "a página de título fica no alto do texto";
}

/**
 * O título do trabalho repetido no começo do texto (APA; decisão 19). Tudo o
 * que sai no PDF aparece no editor: a 3j-2 mostra esta linha fina no alto do
 * texto, e Delete guarda o "só este: não repetir" no bloco do título repetido.
 * Null quando não há linha: o trabalho não tem título, ou nem o modelo (com as
 * escolhas do trabalho) nem o "só este" pedem a repetição.
 */
export function tituloRepetido(modelo: ModeloResolvido, doc: Pick<Documento, "dados" | "blocos">): LinhaDoTituloRepetido | null {
  const titulo = doc.dados.titulo.trim();
  if (!titulo) return null;
  const sim = (v: { valor: { tipo: string; valor?: unknown } } | undefined) => v?.valor.tipo === "simnao" && v.valor.valor === true;
  const doModelo = sim(valorEfetivo(modelo, ELEMENTO_DO_TITULO_REPETIDO, REPETIR_NO_COMECO));
  // R3g-1: o "só este" fica no bloco do título repetido, o último da Abertura.
  const vale = sim(valorNoBloco(modelo, ELEMENTO_DO_TITULO_REPETIDO, REPETIR_NO_COMECO, tituloRepetidoDe(doc)?.excecoes));
  if (!doModelo && !vale) return null;
  const sub = doc.dados.subtitulo?.trim();
  const texto = sub ? `${titulo}: ${sub}` : titulo;
  if (!vale) return { texto, sai: false, motivo: "só este" };
  if (!repetirTituloNoTexto(doc.dados, textoDe(doc))) return { texto, sai: false, motivo: "o texto já começa pelo título" };
  // Etapa 3k-1b: a página de título no alto da primeira página já mostra o título, logo acima do texto (MLA).
  if (pecasDe(doc).some((b) => b.tipo === "paginaDeTitulo") && !paginaDeTituloPropria(modelo)) {
    return { texto, sai: false, motivo: "a página de título fica no alto do texto" };
  }
  return { texto, sai: true };
}

// ---------------------------------------------------------------------------
// A página de título da APA e o cabeçalho (etapa 3h)

/** Se a página de título está no modo profissional da APA: o trabalho é para revista (o artigo) e o modelo pede. */
export function modoProfissional(modelo: ModeloResolvido, d: DadosDoTrabalho): boolean {
  return descricaoDoTipo(d.tipo).paraRevista && valorEfetivo(modelo, "abertura.paginaDeTitulo", "modo quando o trabalho é artigo")?.texto === "profissional";
}

/** "Curso, Instituição": a afiliação da página de título da APA, numa linha. */
export function afiliacaoDoTrabalho(d: DadosDoTrabalho): string {
  return [d.curso?.trim(), d.instituicao?.trim()].filter(Boolean).join(", ");
}

/** APA 7 (2.18): o título curto tem até 50 letras e espaços. */
export const LIMITE_DO_TITULO_CURTO = 50;

export interface TituloCurto {
  /** O texto que sai no cabeçalho, como a pessoa escreveu (as maiúsculas vêm do modelo). Vazio: não sai. */
  texto: string;
  /** Veio do título do trabalho, porque a pessoa não escreveu o título curto. */
  doTitulo: boolean;
  /** O que avisar no editor (nada impede o PDF). */
  aviso?: string;
}

/**
 * O título curto do cabeçalho: o que a pessoa escreveu ou, se ela não
 * escreveu, o título do trabalho (sem o subtítulo), quando ele cabe em 50
 * letras e espaços. Título longo sem título curto: o cabeçalho sai sem ele,
 * com um aviso. Título curto escrito com mais de 50: sai como está, com aviso.
 */
export function tituloCurtoDoTrabalho(d: DadosDoTrabalho): TituloCurto {
  const escrito = d.tituloCurto?.trim().replace(/\s+/g, " ") ?? "";
  if (escrito) {
    return escrito.length > LIMITE_DO_TITULO_CURTO
      ? { texto: escrito, doTitulo: false, aviso: `O título curto tem ${escrito.length} letras e espaços; a APA pede até ${LIMITE_DO_TITULO_CURTO}.` }
      : { texto: escrito, doTitulo: false };
  }
  const titulo = d.titulo.trim().replace(/\s+/g, " ");
  if (!titulo) return { texto: "", doTitulo: true };
  if (titulo.length <= LIMITE_DO_TITULO_CURTO) return { texto: titulo, doTitulo: true };
  return {
    texto: "",
    doTitulo: true,
    aviso: `O título tem mais de ${LIMITE_DO_TITULO_CURTO} letras e espaços: escreva um título curto para o cabeçalho (Configurações › Dados).`,
  };
}

/** As palavras que vêm depois do sobrenome e fazem parte dele ("Silva Filho", "Souza Júnior"). */
const DEPOIS_DO_SOBRENOME = new Set(["filho", "filha", "júnior", "junior", "jr", "jr.", "neto", "neta", "sobrinho", "sobrinha", "segundo", "terceiro"]);

/**
 * O sobrenome de um nome completo, como no cabeçalho do MLA: a última palavra
 * ("Ana Beatriz Souza" → "Souza"), com o Filho, o Júnior ou o Neto junto
 * ("Carlos Silva Filho" → "Silva Filho").
 */
export function sobrenomeDoAutor(nome: string): string {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  if (palavras.length <= 1) return palavras[0] ?? "";
  const ultima = palavras[palavras.length - 1];
  return DEPOIS_DO_SOBRENOME.has(ultima.toLocaleLowerCase("pt-BR")) && palavras.length > 2 ? `${palavras[palavras.length - 2]} ${ultima}` : ultima;
}

/**
 * O que vai antes do número no cabeçalho do MLA (etapa 3k-1b): o sobrenome do
 * autor ("Silva") ou, com mais de um, os sobrenomes juntos ("Silva e Lima").
 * Vazio quando o modelo não pede, quando o trabalho não tem autor ou na
 * versão sem identificação.
 */
export function sobrenomeNoCabecalho(modelo: ModeloResolvido, d: DadosDoTrabalho, semIdentificacao = false): string {
  if (semIdentificacao || valorEfetivo(modelo, "pagina.cabecalho", "sobrenome do autor")?.texto !== "antes do número") return "";
  return juntarNomes(d.autores.map(sobrenomeDoAutor), palavraNoIdioma(modelo, "e"));
}

/**
 * Se a página de título ocupa uma página própria (etapa 3k-1b). Com "não"
 * (MLA, o bloco de abertura de um artigo), as peças vão no alto da primeira
 * página e o texto começa logo abaixo.
 */
export function paginaDeTituloPropria(modelo: ModeloResolvido): boolean {
  const v = valorEfetivo(modelo, "abertura.paginaDeTitulo", "ocupa uma página própria")?.valor;
  return v?.tipo === "simnao" ? v.valor : true;
}

/**
 * Um trabalho novo deste tipo começa com o título e a autoria no alto do texto (R8f: o artigo em ABNT, NBR 6022): o
 * modelo pede a página de título para o tipo, e ela não ocupa uma página própria. A folha da janela "Novo trabalho" mostra
 * os autores embaixo do título quando é assim.
 */
export function tituloNoAltoDoTexto(modelo: ModeloResolvido, tipo: TipoDeTrabalho): boolean {
  return pedidoNoModelo(modelo, tipo)("paginaDeTitulo") && !paginaDeTituloPropria(modelo);
}

/** Se o cabeçalho mostra o título curto, pelo modelo e pelo modo da página de título. */
export function cabecalhoComTituloCurto(modelo: ModeloResolvido, d: DadosDoTrabalho): boolean {
  const quando = valorEfetivo(modelo, "pagina.cabecalho", "título curto")?.texto;
  return quando === "sempre" || (quando === "só no modo profissional" && modoProfissional(modelo, d));
}
