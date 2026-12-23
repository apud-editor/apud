// O trecho colado de um PDF (R15c): cada linha da página vem com um fim de linha. Aqui as linhas de um parágrafo se juntam, a
// palavra cortada com hífen no fim da linha se une, e uma linha em branco separa parágrafos.
//
// Na dúvida sobre um hífen ("bem-" / "estar"), ele fica: um hífen a mais se vê e se tira; um a menos muda a palavra da citação
// sem ninguém notar. Um número de nota grudado na palavra fica como está.

/** Começos que costumam levar hífen. */
const COM_HIFEN = new Set("bem recém além aquém vice não guarda porta segunda terça quarta quinta sexta norte sul afro luso anglo franco ítalo nipo sino latino euro meio meia decreto matéria público privada".split(" "));
/** Depois destes, o hífen da palavra e o do fim da linha não se distinguem, a não ser pelo resto. */
const DEPOIS_DE_EX = /^(presiden|alun|marid|mulher|ministr|prefeit|governador|diretor|professor|combatent|secretári|deputad|senador|funcionári|membr|chefe|coloni)/i;
const PRE_SEM_HIFEN: Record<string, RegExp> = {
  pré: /^(di|vi|mi|stim)/i,
  pró: /^(pri|xim|dig|log|tes)/i,
  pós: /^(tum)/i,
};
const SEM_COM_HIFEN = /^(terra|teto|vergonha|número|fim|graça|cerimônia|par|sal)s?$/i;
/** Palavras comuns que parecem um verbo com o pronome ("par-" / "te"). */
const NAO_E_PRONOME = new Set(
  "parte forte norte sorte morte corte noite leite arte porte suporte transporte esporte recorte consorte base fase frase crise tese quase análise hipótese síntese ênfase antítese diocese catequese gênese paralise nome fome volume costume regime crime informe conforme uniforme enorme firme detalhe entalhe".split(" "),
);
/** O que vem depois do hífen é um pronome ("tornou-se", "fazê-lo")? Cada um só cabe depois de certos finais de verbo. */
function ePronome(antes: string, depois: string): boolean {
  const a = antes.toLowerCase();
  const d = depois.toLowerCase();
  if (NAO_E_PRONOME.has(a + d)) return false;
  // "transtor-" / "nos": o infinitivo em "or" é só o de "pôr".
  if (/or$/.test(a) && !/por$/.test(a)) return false;
  if (/^(o|a|os|as)$/.test(d)) return true;
  if (/^l[oa]s?$/.test(d)) return /[áéêíôúi]$/.test(a);
  if (/^(no|na|nas)$/.test(d)) return /(m|ão|õe)$/.test(a);
  if (d === "vos") return /([aeouáéêíôúrsm])$/.test(a);
  return /^(se|me|te|lhes?|nos)$/.test(d) && /[aeiouáéêíôúrsmz]$/.test(a);
}

/** "histórico-" / "cultural": o acento agudo ou circunflexo cai numa das três últimas sílabas. Se junto ele ficaria mais longe
 * do fim, ou se os dois lados têm o seu, são duas palavras, e o hífen é delas. */
function saoDuasPalavras(antes: string, depois: string): boolean {
  const ACENTO = /[áéíóúâêô]/i;
  const onde = antes.search(ACENTO);
  if (onde < 0) return false;
  if (ACENTO.test(depois)) return true;
  const silabas = (t: string) => (t.match(/[aeiouáéíóúâêôãõà]+/gi) ?? []).length;
  return silabas(antes.slice(onde)) - 1 + silabas(depois) > 2;
}

const VOGAL_H_L = /^[aeiouáéíóúâêôãõhl]/i;

/** A palavra cortada no fim da linha guarda o hífen? */
function guardaOHifen(antes: string, depois: string, texto: string): boolean {
  if (/^[\p{Lu}\d]/u.test(depois) || /\d$/.test(antes)) return true;
  // O resto do trecho diz: a palavra aparece inteira noutro lugar, com ou sem o hífen.
  const la = (palavra: string) => new RegExp(`(?<![\\p{L}\\p{N}-])${palavra}(?![\\p{L}\\p{N}-])`, "iu").test(texto);
  if (la(`${antes}-${depois}`)) return true;
  if (la(antes + depois)) return false;
  // "clas-" / "se", "cor-" / "rer": a letra dobrada se parte assim, e nenhum pronome vem depois dela.
  if (/s$/i.test(antes) && /^s/i.test(depois)) return false;
  if (/r$/i.test(antes) && /^r/i.test(depois)) return false;
  const a = antes.toLowerCase();
  if (a === "ex") return DEPOIS_DE_EX.test(depois);
  if (a === "sem") return SEM_COM_HIFEN.test(depois);
  if (a === "mal") return VOGAL_H_L.test(depois);
  if (a in PRE_SEM_HIFEN) return !PRE_SEM_HIFEN[a].test(depois);
  return COM_HIFEN.has(a) || saoDuasPalavras(antes, depois) || ePronome(antes, depois);
}

/** As linhas de um parágrafo, numa só. */
function juntarAsLinhas(linhas: string[], texto: string): string {
  let saida = "";
  for (const linha of linhas.map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim()).filter(Boolean)) {
    if (!saida) {
      saida = linha;
      continue;
    }
    if (saida.endsWith("\u00ad")) {
      saida = saida.slice(0, -1) + linha;
      continue;
    }
    // Em português, a palavra que já tem hífen o repete na outra linha ("teórico-" / "-metodológico"): fica um só.
    if (/[\p{L}\p{N}][-\u2010\u2011]$/u.test(saida) && /^[-\u2010\u2011]\p{L}/u.test(linha)) {
      saida += linha.slice(1);
      continue;
    }
    const cortada = /([\p{L}\p{N}]+)[-\u2010\u2011]$/u.exec(saida);
    const resto = cortada && /^[\p{L}\p{N}]+/u.exec(linha)?.[0];
    if (!cortada || !resto) saida += ` ${linha}`;
    // Um segundo hífen na palavra ("guarda-chu-" / "va") é sempre o do fim da linha.
    else if (!/[\p{L}\p{N}]-[\p{L}\p{N}]+[-\u2010\u2011]$/u.test(saida) && guardaOHifen(cortada[1], resto, texto)) saida += linha;
    else saida = saida.slice(0, -1) + linha;
  }
  return saida.replace(/\u00ad/g, "");
}

/** O trecho como parágrafos: um "\n" entre um e outro. */
export function remendar(texto: string): string {
  // A virada de página no meio de um parágrafo não o parte.
  const certo = texto.replace(/\r\n?|[\u2028\u2029\v]/g, "\n").replace(/\n?\f/g, "\n").replace(/[-\u2010\u2011][ \t\u00a0]+\n/g, "-\n");
  return certo
    .split(/\n[ \t\u00a0]*\n+/)
    .map((p) => juntarAsLinhas(p.split("\n"), certo))
    .filter(Boolean)
    .join("\n");
}
