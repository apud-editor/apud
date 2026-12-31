// Trazer e levar referências em BibTeX e RIS (parte 5f-2b), pela citation-js (licença MIT;
// https://citation.js.org), passando pelo CSL-JSON da 5f-2a.
//
// Trazer: a citation-js lê o arquivo e devolve o CSL-JSON, que o `deCslJson` (csl-json.ts) leva ao
// Apud, com as perdas e as repetidas como lá. O Apud acerta o que a citation-js lê diferente do
// Zotero, medido em 05/12/2026 com as 48 obras de prova:
//   - no RIS, o tipo de cada registro: o filme (MPCT) chegava como programa de TV, o vídeo (VIDEO),
//     o som (SOUND) e os slides (SLIDE) como filme; o Apud lê o TY de cada registro e decide;
//   - no RIS, a chave (ID) não voltava como a chave legível.
// Levar: o CSL-JSON da 5f-2a (sem a cópia do Apud, que nenhum dos dois formatos tem lugar para
// guardar) vira o texto pela citation-js. O BibTeX sai no dialeto do BibLaTeX, que guarda os tipos
// (o filme, a música, a carta, a norma, a patente, o conjunto de dados) e os campos novos (a data de
// acesso, a data original, o tradutor), e que o Zotero, o Mendeley, o JabRef e o Overleaf leem. No
// RIS, o Apud põe o TY que o Zotero usa para o vídeo (VIDEO) e para os slides (SLIDE).
//
// Funções puras, sem rede: a citation-js só buscaria um endereço se recebesse um, e o Apud só lhe dá texto.

import { Cite, plugins } from "@citation-js/core";
import "@citation-js/plugin-bibtex";
import "@citation-js/plugin-ris";
import { ehFormula, type Referencia, type TrechoDoTitulo } from "../documento/modelo";
import type { ItemCsl } from "../citacoes/csl-json";
import { codigoInteiro } from "../equacoes/ler";
import { antesDaCitationJs, type NoArxiv } from "./bibtex-antes";
import { CAMPO_DO_APUD, deCslJson, enderecoNoArxiv, levarEmCslJson, type ArquivoTrazido, type OpcoesDeTrazer } from "./csl-json";
import { cabeEmLetras, ehIndiceDeLetras, formulaGuardada, semSinaisDeDentro, trocarGuardadas } from "./titulo-de-fora";

// O .bib com os acentos como são (o BibLaTeX e o Zotero leem UTF-8): sem isso, a citation-js troca
// "ã" por {\~ a} e o "º" de "Lei nº" se perde ("Lei no").
(plugins.config.get("@bibtex") as { format: { asciiOnly: boolean } }).format.asciiOnly = false;

/**
 * A nota que a citation-js escreve no BibTeX com a data de acesso, "[Online; accessed 2025-05-15]": o
 * BibLaTeX já a guarda no `urldate`. Ela sai do arquivo que o Apud leva e do que ele traz.
 */
const NOTA_DO_ACESSO = /^\[Online; accessed [^\]]*\]$/;

// ---------------------------------------------------------------------------
// Trazer

/** O tipo do CSL de cada TY do RIS em que a citation-js e o Zotero discordam (o do Zotero vale). */
const TIPO_DO_RIS: Record<string, string> = {
  MPCT: "motion_picture",
  VIDEO: "motion_picture",
  SOUND: "song",
  MUSIC: "song",
  SLIDE: "speech",
};
/** O caso do tipo no Apud que o TY do RIS diz (o vídeo, e não o filme). */
const CASO_DO_RIS: Record<string, string> = { VIDEO: "vídeo" };

/**
 * Os registros de um arquivo RIS, cada um com o TY e o texto dele (do TY ao ER). Uma linha sem a
 * marca ("TI  - ") continua o valor da de cima: `juntar` diz com o quê (um espaço, num arquivo de
 * outro programa; nada, no que a citation-js escreve, porque ela corta o valor a cada 70 letras).
 */
function registrosDoRis(texto: string, juntar = " "): Array<{ ty: string; texto: string }> {
  const saida: Array<{ ty: string; texto: string }> = [];
  let atual: string[] | null = null;
  let ty = "";
  // A obra sem o "ER" do fim (R0c-8, A-D15): entra, fechada aqui, quando vem outra obra ou o fim do arquivo.
  const fecharAAberta = () => {
    while (atual?.length && !atual[atual.length - 1].trim()) atual.pop();
    if (atual) saida.push({ ty, texto: [...atual, "ER  - "].join("\n") + "\n" });
  };
  for (const linha of texto.replace(/^﻿/, "").split(/\r?\n/)) {
    const tag = /^([A-Z][A-Z0-9])  - ?(.*)$/.exec(linha);
    if (tag?.[1] === "TY") {
      fecharAAberta();
      atual = [linha];
      ty = tag[2].trim();
    } else if (atual && !tag && linha.trim() && atual.length > 1) {
      atual[atual.length - 1] += juntar ? juntar + linha.trim() : linha;
    } else if (atual) {
      atual.push(linha);
      if (tag?.[1] === "ER") {
        saida.push({ ty, texto: atual.join("\n") + "\n" });
        atual = null;
      }
    }
  }
  fecharAAberta();
  return saida;
}

/** O que a citation-js devolve de um texto, sem o que ela acrescenta para si (`_graph`). */
function lerComACitationJs(texto: string, formato: "@biblatex/text" | "@ris/file"): Record<string, unknown>[] {
  // A tipagem da citation-js pede todas as opções; as que faltam ficam no valor dela.
  const opcoes = { forceType: formato, generateGraph: false } as unknown as ConstructorParameters<typeof Cite>[1];
  const dados = new Cite(texto, opcoes).data as Record<string, unknown>[];
  return dados.map(({ _graph: _g, ...item }) => item);
}

/**
 * Um item lido do arquivo: o item do CSL-JSON, com o caso que o arquivo diz (o vídeo do RIS), ou o motivo de
 * não ter sido lido. O caso fica junto do item, e não pela posição (R0c-8, A-D16).
 */
type ItemLido = { item: unknown; caso?: string } | { erro: string; chave?: string };

/** As obras dos itens lidos, com os erros pelo número da obra no arquivo (o primeiro é 1). */
function trazerItens(itens: readonly ItemLido[], opcoes: OpcoesDeTrazer): ArquivoTrazido {
  const existentes = new Set(opcoes.existentes);
  const saida: ArquivoTrazido = { obras: [], erros: [] };
  itens.forEach((lido, i) => {
    const trazida = "erro" in lido ? lido : deCslJson(lido.item, { ...opcoes, existentes });
    if ("erro" in trazida) {
      const chave = "chave" in trazida && trazida.chave ? ` (${trazida.chave})` : "";
      saida.erros.push(`a obra ${i + 1}${chave}: ${trazida.erro}`);
      return;
    }
    // O caso que o TY diz: o deCslJson só vê o tipo do CSL, que é o mesmo do filme.
    if ("caso" in lido && lido.caso && trazida.referencia.tipo === "filme-e-video") trazida.referencia.subtipo = lido.caso;
    existentes.add(trazida.referencia.id);
    saida.obras.push(trazida);
  });
  return saida;
}

/**
 * As obras de um .bib, cada uma com o texto dela, para ler uma a uma quando o arquivo inteiro não se lê
 * (R0c-8, A-D18). As definições (@string, @preamble) vão na frente de cada obra; os comentários ficam de fora.
 */
function obrasDoBibtex(texto: string): Array<{ chave: string; texto: string }> {
  const pedacos = texto.split(/^(?=[ \t]*@)/m).filter((p) => /^\s*@/.test(p));
  const definicoes = pedacos.filter((p) => /^\s*@\s*(?:string|preamble)\s*[{(]/i.test(p)).join("\n");
  return pedacos
    .filter((p) => !/^\s*@\s*(?:string|preamble|comment)\s*[{(]/i.test(p))
    .map((p) => ({ chave: /^\s*@\s*\w+\s*[{(]\s*([^,\s]*)/.exec(p)?.[1] ?? "", texto: `${definicoes}\n${p}` }));
}

/** O item da citation-js como o Apud o traz: sem o código dela (a chave do BibTeX já vai em citation-key) e sem a nota do acesso. */
const itemDoBibtex = ({ id: _id, note, ...item }: Record<string, unknown>): Record<string, unknown> =>
  typeof note === "string" && !NOTA_DO_ACESSO.test(note.trim()) ? { ...item, note } : item;

/**
 * O item com o que o arquivo diz do arXiv (R27e-3): a pré-impressão entra como tal, com o arXiv no lugar de quem publica. O link só
 * entra na obra que não tem link nem DOI: num artigo que já saiu, ele mudaria a referência.
 */
function comOArxiv(item: Record<string, unknown>, a: NoArxiv | undefined): Record<string, unknown> {
  if (!a) return item;
  return {
    ...item,
    ...(item.URL || item.DOI ? {} : { URL: enderecoNoArxiv(a.numero) }),
    ...(a.preImpressao ? { type: "article", ...(a.outraEditora ? {} : { publisher: "arXiv" }) } : {}),
  };
}

/** O texto de um arquivo BibTeX ou BibLaTeX (.bib), como o Zotero, o Mendeley e o JabRef o escrevem. */
export function lerBibtex(doArquivo: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  if (!/@\s*[a-z]+\s*[{(]/i.test(doArquivo)) return { erro: "o arquivo não é um BibTeX (não tem nenhuma obra, como @article{…})" };
  const { texto, arxiv } = antesDaCitationJs(semSinaisDeDentro(doArquivo), escaparNoBibtex);
  const comoItem = () => {
    const vezes = new Map<string, number>();
    return (item: Record<string, unknown>): ItemLido => {
      const chave = String(item["citation-key"] ?? item.id ?? "");
      const n = vezes.get(chave) ?? 0;
      vezes.set(chave, n + 1);
      return { item: comOArxiv(itemDoBibtex(item), arxiv.get(chave)?.[n]) };
    };
  };
  try {
    return trazerItens(lerComACitationJs(texto, "@biblatex/text").map(comoItem()), { ...opcoes, latexLido: true });
  } catch {
    // O arquivo inteiro não se leu: uma obra a uma, e o aviso diz qual não deu.
  }
  const cada = comoItem();
  const itens: ItemLido[] = obrasDoBibtex(texto).flatMap(({ chave, texto: obra }): ItemLido[] => {
    try {
      return lerComACitationJs(obra, "@biblatex/text").map(cada);
    } catch {
      return [{ erro: "o texto dela no BibTeX está estragado (uma chave “{” sem fechar?)", chave }];
    }
  });
  if (!itens.some((i) => !("erro" in i))) return { erro: "o arquivo BibTeX está estragado e não pôde ser lido" };
  return trazerItens(itens, { ...opcoes, latexLido: true });
}

/** A data com o mês de um registro RIS ("DA  - 2020/03/04/"), ou nada. */
function dataInteira(registro: string): number[] | undefined {
  const m = /^DA  - (\d{4})[/-](\d{1,2})(?:[/-](\d{1,2}))?(?!\d)/m.exec(registro);
  return m ? m.slice(1).filter(Boolean).map(Number) : undefined;
}

/** O texto de um arquivo RIS (.ris), como o Zotero, o Mendeley e as bases de dados o escrevem. */
export function lerRis(texto: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  const registros = registrosDoRis(semSinaisDeDentro(texto));
  if (!registros.length) return { erro: "o arquivo não é um RIS (não tem nenhuma obra, começando por TY  - )" };
  const itens = registros.map(({ ty, texto: registro }): ItemLido => {
    let item: Record<string, unknown> | undefined;
    try {
      [item] = lerComACitationJs(registro, "@ris/file");
    } catch {
      item = undefined;
    }
    if (!item) return { erro: "o registro RIS está estragado" };
    const { id, reporter, ...resto } = item;
    // Na notícia, a citation-js lê o autor como "reporter", e em vários tipos deixa de fora o mês e o dia do DA (R17d).
    if (reporter) resto.author ??= reporter;
    const inteira = dataInteira(registro);
    const lida = (resto.issued as { "date-parts"?: unknown[][] } | undefined)?.["date-parts"]?.[0];
    if (inteira && (!lida || (lida.length === 1 && Number(lida[0]) === inteira[0]))) resto.issued = { "date-parts": [inteira] };
    // A chave (ID) do registro volta como a chave legível; o código temporário da citation-js, não.
    const chave = typeof id === "string" && !/^temp_id_/.test(id) ? id : undefined;
    return {
      item: { ...resto, ...(TIPO_DO_RIS[ty] ? { type: TIPO_DO_RIS[ty] } : {}), ...(chave && !resto["citation-key"] ? { "citation-key": chave } : {}) },
      caso: CASO_DO_RIS[ty],
    };
  });
  return trazerItens(itens, opcoes);
}

// ---------------------------------------------------------------------------
// Levar

/**
 * Um nome do CSL-JSON como o BibTeX e o RIS o levam sem perder nada (R9b, W21). A citation-js não escreve a
 * partícula do fim dos prenomes (dropping-particle): "Silva, Maria Lucia Lopes da" saía "Silva, Maria Lucia
 * Lopes". Ela volta para o fim dos prenomes, como o Apud a guarda e como o Zotero a escreve ("Silva, Maria
 * Lucia Lopes da"; o Apud a lê de volta igual). No BibTeX, o sobrenome de mais de uma palavra vai entre
 * chaves ({de Castro}, {Van der Berg}, {Souza Santos}): sem elas, o "de" e o "Van der" se leem como partícula
 * e o nome volta trocado ("Castro, Ana de").
 */
function nomeParaLevar(nome: unknown, formato: "bibtex" | "ris"): unknown {
  if (typeof nome !== "object" || nome === null || Array.isArray(nome) || !("family" in nome)) return nome;
  const { "dropping-particle": particula, ...resto } = nome as Record<string, unknown> & { family: unknown; given?: unknown };
  const saida: Record<string, unknown> = { ...resto };
  if (typeof particula === "string" && particula.trim()) saida.given = [resto.given, particula].filter((p) => typeof p === "string" && p.trim()).join(" ");
  if (formato === "bibtex" && typeof resto.family === "string" && /\s/.test(resto.family.trim())) saida.family = `{${resto.family.trim()}}`;
  // Depois de um sinal com a barra ("\\_"), a citation-js come o espaço, e o " and " deixaria de separar os autores (R17d).
  if (formato === "bibtex" && typeof saida.given === "string" && /[^\p{L}\p{N}.]$/u.test(saida.given)) saida.given = `{${saida.given}}`;
  return saida;
}

/** Os sinais que o BibTeX lê como comando (R17d): sem a barra, um "%" ou uma chave solta estragava o arquivo inteiro. */
const SINAL_DO_BIBTEX: Record<string, string> = { "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" };
/** Um "<b>" que a pessoa escreveu não é marca de negrito: sem as chaves, a citation-js o abriria em código e não o fecharia. */
const escaparNoBibtex = (t: string): string => t.replace(/[\\{}$&%#_~^]/g, (s) => SINAL_DO_BIBTEX[s] ?? `\\${s}`).replace(/<(?=[/a-z])/gi, "{<}");
/** O que o BibLaTeX lê ao pé da letra, sem comandos, ou que não é texto. No endereço, só a chave, que fecharia o campo, vai em código. */
const AO_PE_DA_LETRA = new Set(["id", "type", "citation-key", "URL", "DOI"]);

/** Um valor do CSL-JSON com os textos escapados para o BibTeX. */
function noBibtex(campo: string, valor: unknown): unknown {
  if (campo === "URL" && typeof valor === "string") return valor.replace(/[{}]/g, encodeURIComponent);
  if (AO_PE_DA_LETRA.has(campo)) return valor;
  if (typeof valor === "string") return escaparNoBibtex(valor);
  if (Array.isArray(valor)) return valor.map((v) => noBibtex("", v));
  if (typeof valor === "object" && valor !== null) return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, noBibtex(k, v)]));
  return valor;
}

// O título com aparência (R27e-3): a fórmula e os índices vão guardados pelos escapes e pela citation-js, e só no texto pronto viram
// código. A fórmula que caberia em letras diz que é uma: sem isso, ela voltaria em letras.
const [SOBE, DESCE, VOLTA] = ["\uE015", "\uE016", "\uE017"];
const tituloNoBibtex = (t: TrechoDoTitulo): string => {
  if (ehFormula(t)) return formulaGuardada(codigoInteiro(t).replace(/\s+/g, " ").trim());
  const marca = t.marcas?.includes("sobrescrito") ? SOBE : t.marcas?.includes("subscrito") ? DESCE : "";
  return marca ? marca + t.texto + VOLTA : t.texto;
};
const comOsTitulos = (texto: string): string =>
  trocarGuardadas(texto, (codigo) => (cabeEmLetras(codigo) || ehIndiceDeLetras(codigo) ? `\\ensuremath{${codigo}}` : `$${codigo}$`))
    .replace(/\uE015/g, "\\textsuperscript{")
    .replace(/\uE016/g, "\\textsubscript{")
    .replace(/\uE017/g, "}");

/**
 * O arXiv no BibTeX, como o próprio arXiv o escreve: o número no "eprint". Ele sai do link ou do DOI da obra. Só na pré-impressão e no
 * artigo de revista: noutro tipo, o "eprint" a faria voltar como uma pré-impressão, e o link já diz onde ela está.
 */
function eprintDe(r: Referencia): string | undefined {
  if (r.tipo !== "pre-impressao" && !(r.tipo === "artigo" && r.publicacao?.titulo?.trim())) return undefined;
  const doLink = /^https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/([^\s?#]+?)(?:\.pdf)?$/i.exec(r.url?.trim() ?? "")?.[1];
  return doLink ?? /^10\.48550\/arxiv\.(\S+)$/i.exec(r.doi ?? "")?.[1];
}

/** Os itens do CSL-JSON para a citation-js: sem a cópia do Apud, que o BibTeX e o RIS não guardam, e com os nomes inteiros. */
const semACopia = (obras: readonly Referencia[], formato: "bibtex" | "ris"): ItemCsl[] =>
  levarEmCslJson(obras, formato === "bibtex" ? tituloNoBibtex : undefined).map(({ [CAMPO_DO_APUD]: _copia, ...item }) =>
    Object.fromEntries(Object.entries(formato === "bibtex" ? (noBibtex("", item) as ItemCsl) : item).map(([campo, valor]) => [campo, Array.isArray(valor) ? valor.map((n) => nomeParaLevar(n, formato)) : valor])) as ItemCsl,
  );

/** O texto do arquivo .bib (no dialeto do BibLaTeX), com a chave legível de cada obra. */
export function textoEmBibtex(obras: readonly Referencia[]): string {
  if (!obras.length) return "";
  const itens = semACopia(obras, "bibtex");
  let texto = (new Cite(itens).format("biblatex", { format: "text" }) as string).replace(/^\s*note = \{\[Online; accessed [^\]]*\]\},\n/gm, "");
  // A data incerta da ABNT ("[201-?]") não é uma data do BibLaTeX: a citation-js não a escreve. Ela vai
  // no `year`, como escrita, como o Zotero faz com a data fora do padrão.
  // O documento sonoro vai como @audio, o tipo do Zotero para a gravação de som (a citation-js escreve
  // @music, que é a partitura, e o lê de volta como uma).
  obras.forEach((r, i) => {
    const chave = String(itens[i].id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (r.tipo === "documento-sonoro") texto = texto.replace(new RegExp(`^@music\\{${chave},$`, "m"), `@audio{${String(itens[i].id)},`);
    const eprint = eprintDe(r);
    if (eprint) texto = texto.replace(new RegExp(`^(@\\w+\\{${chave},\\n)`, "m"), `$1\teprint = {${eprint}},\n\teprinttype = {arxiv},\n`);
    if (!r.data && r.dataIncerta) texto = texto.replace(new RegExp(`^(@\\w+\\{${chave},\\n)`, "m"), `$1\tyear = {${r.dataIncerta}},\n`);
  });
  return comOsTitulos(texto);
}

/** O TY do RIS que o Zotero usa, quando o da citation-js é outro: o vídeo (VIDEO) e os slides (SLIDE). */
function tyDoZotero(r: Referencia): string | undefined {
  if (r.tipo === "filme-e-video" && r.subtipo === "vídeo") return "VIDEO";
  if (r.tipo === "apresentacao") return "SLIDE";
  return undefined;
}

/**
 * O que a citation-js não escreve em alguns tipos (a notícia saía sem o autor e sem o dia; R17d): os autores e a data
 * inteira, logo depois do TY, quando faltam.
 */
function comOQueFalta(registro: string, item: ItemCsl): string {
  const tem = (...marcas: string[]) => marcas.some((m) => new RegExp(`^${m}  - .`, "m").test(registro));
  const linhas: string[] = [];
  if (!tem("AU", "A1")) {
    for (const n of (item.author ?? []) as { family?: string; given?: string; literal?: string }[]) {
      const nome = n.literal ?? [n.family, n.given].filter(Boolean).join(", ");
      if (nome) linhas.push(`AU  - ${nome}`);
    }
  }
  const [ano, mes, dia] = (item.issued as { "date-parts"?: number[][] } | undefined)?.["date-parts"]?.[0] ?? [];
  if (mes && !tem("DA")) linhas.push(`DA  - ${ano}/${mes}/${dia ?? ""}/`);
  return linhas.length ? registro.replace(/^(TY  - .*)$/m, (ty) => [ty, ...linhas].join("\n")) : registro;
}

/** O texto do arquivo .ris, com a chave legível de cada obra no ID. */
export function textoEmRis(obras: readonly Referencia[]): string {
  if (!obras.length) return "";
  const itens = semACopia(obras, "ris");
  const texto = new Cite(itens).format("ris", { format: "text" }) as string;
  // As linhas que a citation-js cortou a cada 70 letras voltam a ser uma só (o RIS não corta valores).
  const registros = registrosDoRis(texto, "");
  return registros
    .map(({ texto: registro }, i) => {
      const r = obras[i];
      const ty = r && tyDoZotero(r);
      let saida = ty ? registro.replace(/^TY  - .*$/m, `TY  - ${ty}`) : registro;
      // A data incerta da ABNT ("[201-?]") vai no ano (PY), como escrita: a citation-js não a escreve.
      if (r && !r.data && r.dataIncerta && !/^PY  - /m.test(saida)) saida = saida.replace(/^(TY  - .*)$/m, `$1\nPY  - ${r.dataIncerta}`);
      return itens[i] ? comOQueFalta(saida, itens[i]) : saida;
    })
    .join("");
}
