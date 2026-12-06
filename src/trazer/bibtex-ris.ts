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
// RIS, o Apud põe o TY que o Zotero usa para o vídeo (VIDEO) e para os slides (SLIDE), e o título
// curto (ST) da lei e da norma, que a citation-js não escreve nem lê nesses tipos (5g-3).
//
// Funções puras, sem rede: a citation-js só buscaria um endereço se recebesse um, e o Apud só lhe dá texto.

import { Cite, plugins } from "@citation-js/core";
import "@citation-js/plugin-bibtex";
import "@citation-js/plugin-ris";
import type { Referencia } from "../documento/modelo";
import type { ItemCsl } from "../citacoes/csl-json";
import { CAMPO_DO_APUD, deCslJson, levarEmCslJson, type ArquivoTrazido, type OpcoesDeTrazer } from "./csl-json";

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
  for (const linha of texto.replace(/^﻿/, "").split(/\r?\n/)) {
    const tag = /^([A-Z][A-Z0-9])  - ?(.*)$/.exec(linha);
    if (tag?.[1] === "TY") {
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
  return saida;
}

/** O que a citation-js devolve de um texto, sem o que ela acrescenta para si (`_graph`). */
function lerComACitationJs(texto: string, formato: "@biblatex/text" | "@ris/file"): Record<string, unknown>[] {
  // A tipagem da citation-js pede todas as opções; as que faltam ficam no valor dela.
  const opcoes = { forceType: formato, generateGraph: false } as unknown as ConstructorParameters<typeof Cite>[1];
  const dados = new Cite(texto, opcoes).data as Record<string, unknown>[];
  return dados.map(({ _graph: _g, ...item }) => item);
}

/** As obras de uma lista de itens do CSL-JSON, com os erros por número. */
function trazerItens(itens: unknown[], opcoes: OpcoesDeTrazer, erros: string[] = []): ArquivoTrazido {
  const existentes = new Set(opcoes.existentes);
  const saida: ArquivoTrazido = { obras: [], erros };
  itens.forEach((item, i) => {
    const trazida = deCslJson(item, { ...opcoes, existentes });
    if ("erro" in trazida) saida.erros.push(`a obra ${i + 1}: ${trazida.erro}`);
    else {
      existentes.add(trazida.referencia.id);
      saida.obras.push(trazida);
    }
  });
  return saida;
}

/** O texto de um arquivo BibTeX ou BibLaTeX (.bib), como o Zotero, o Mendeley e o JabRef o escrevem. */
export function lerBibtex(texto: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  if (!/@\s*[a-z]+\s*[{(]/i.test(texto)) return { erro: "o arquivo não é um BibTeX (não tem nenhuma obra, como @article{…})" };
  let itens: Record<string, unknown>[];
  try {
    itens = lerComACitationJs(texto, "@biblatex/text");
  } catch {
    return { erro: "o arquivo BibTeX está estragado e não pôde ser lido" };
  }
  // O código da citation-js é a chave do BibTeX, que já vai em citation-key; o Apud dá o código dele.
  return trazerItens(
    itens.map(({ id: _id, note, ...item }) => (typeof note === "string" && !NOTA_DO_ACESSO.test(note.trim()) ? { ...item, note } : item)),
    opcoes,
  );
}

/** O texto de um arquivo RIS (.ris), como o Zotero, o Mendeley e as bases de dados o escrevem. */
export function lerRis(texto: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  const registros = registrosDoRis(texto);
  if (!registros.length) return { erro: "o arquivo não é um RIS (não tem nenhuma obra, começando por TY  - )" };
  const itens: unknown[] = [];
  const erros: string[] = [];
  registros.forEach(({ ty, texto: registro }, i) => {
    let item: Record<string, unknown> | undefined;
    try {
      [item] = lerComACitationJs(registro, "@ris/file");
    } catch {
      item = undefined;
    }
    if (!item) {
      erros.push(`a obra ${i + 1}: o registro RIS está estragado`);
      itens.push(null);
      return;
    }
    const { id, ...resto } = item;
    // A chave (ID) do registro volta como a chave legível; o código temporário da citation-js, não.
    const chave = typeof id === "string" && !/^temp_id_/.test(id) ? id : undefined;
    // O título curto (ST), que a citation-js só lê em alguns tipos (não na lei nem na norma): o nome
    // pelo qual a obra é conhecida (5g-3).
    const curto = !resto["title-short"] ? /^ST  - (.+)$/m.exec(registro)?.[1]?.trim() : undefined;
    itens.push({
      ...resto,
      ...(TIPO_DO_RIS[ty] ? { type: TIPO_DO_RIS[ty] } : {}),
      ...(chave && !resto["citation-key"] ? { "citation-key": chave } : {}),
      ...(curto ? { "title-short": curto } : {}),
    });
  });
  const trazido = trazerItens(
    itens.filter((x) => x !== null),
    opcoes,
    erros,
  );
  // O caso que o TY diz (o vídeo): o deCslJson só vê o tipo do CSL, que é o mesmo do filme.
  const comCaso = registros.filter((_, i) => itens[i] !== null);
  trazido.obras.forEach((o, i) => {
    const caso = CASO_DO_RIS[comCaso[i]?.ty];
    if (caso && o.referencia.tipo === "filme-e-video") o.referencia.subtipo = caso;
  });
  return trazido;
}

// ---------------------------------------------------------------------------
// Levar

/** Os itens do CSL-JSON para a citation-js: sem a cópia do Apud, que o BibTeX e o RIS não guardam. */
const semACopia = (obras: readonly Referencia[]): ItemCsl[] => levarEmCslJson(obras).map(({ [CAMPO_DO_APUD]: _copia, ...item }) => item as ItemCsl);

/** O texto do arquivo .bib (no dialeto do BibLaTeX), com a chave legível de cada obra. */
export function textoEmBibtex(obras: readonly Referencia[]): string {
  if (!obras.length) return "";
  const itens = semACopia(obras);
  let texto = (new Cite(itens).format("biblatex", { format: "text" }) as string).replace(/^\s*note = \{\[Online; accessed [^\]]*\]\},\n/gm, "");
  // A data incerta da ABNT ("[201-?]") não é uma data do BibLaTeX: a citation-js não a escreve. Ela vai
  // no `year`, como escrita, como o Zotero faz com a data fora do padrão.
  // O documento sonoro vai como @audio, o tipo do Zotero para a gravação de som (a citation-js escreve
  // @music, que é a partitura, e o lê de volta como uma).
  obras.forEach((r, i) => {
    const chave = String(itens[i].id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (r.tipo === "documento-sonoro") texto = texto.replace(new RegExp(`^@music\\{${chave},$`, "m"), `@audio{${String(itens[i].id)},`);
    if (!r.data && r.dataIncerta) texto = texto.replace(new RegExp(`^(@\\w+\\{${chave},\\n)`, "m"), `$1\tyear = {${r.dataIncerta}},\n`);
  });
  return texto;
}

/** O TY do RIS que o Zotero usa, quando o da citation-js é outro: o vídeo (VIDEO) e os slides (SLIDE). */
function tyDoZotero(r: Referencia): string | undefined {
  if (r.tipo === "filme-e-video" && r.subtipo === "vídeo") return "VIDEO";
  if (r.tipo === "apresentacao") return "SLIDE";
  return undefined;
}

/** O texto do arquivo .ris, com a chave legível de cada obra no ID. */
export function textoEmRis(obras: readonly Referencia[]): string {
  if (!obras.length) return "";
  const itens = semACopia(obras);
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
      // O título curto (ST), que a citation-js não escreve na lei nem na norma: o nome pelo qual a
      // obra é conhecida (5g-3), como o Zotero escreve o "Short Title".
      const curto = itens[i]?.["title-short"];
      if (typeof curto === "string" && !/^ST  - /m.test(saida)) saida = saida.replace(/^(TI  - .*)$/m, `$1\nST  - ${curto}`);
      return saida;
    })
    .join("");
}
