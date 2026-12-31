// A citação no texto num estilo importado (parte 4a-3b, decisão 17 da V2).
//
// Nos estilos do Apud, quem monta a citação é o motor do Apud
// (citacoes/motor.ts), que faz melhor o que o CSL não sabe dizer. Num estilo
// importado de uma revista, quem sabe a forma da citação é o estilo: numérica,
// autor e data, autor e página (MLA). Então a citação vem do processador (o
// citeproc-js, no worker, citacoes/lista.ts), e o Apud acrescenta só o que é
// dele:
//   - o apud: "(Freud, 1915 apud Costa, 2021, p. 12)", com a expressão e a
//     vírgula das regras do modelo;
//   - o "grifo nosso" e a "tradução nossa", depois da página;
//   - a fala de participante, "(Participante 3)", que não vai ao processador;
//   - o localizador digitado: a página vai como página do estilo ("p. 15",
//     "15" no MLA); os outros ("art. 5", "local. 7"), como texto depois.
// A citação com o autor no texto vai em duas partes: o autor ("author-only")
// e o resto, sem o autor ("suppress-author"): "Silva e Souza (2019, p. 4)".
// Num estilo numérico, que não tem a forma "só o autor", o nome vem do motor
// do Apud: "Silva e Souza [2]".
//
// Num estilo de citação sobrescrita ("texto¹"), o que o Apud acrescenta fica
// fora do número: "Freud, 1915 apud ²" e "² (grifo nosso)".
//
// A obra "fora da lista" (5f-1a) o processador não conhece: sozinha, a chamada
// é a do Apud, "(Garcia, 2015)"; junto de obras da lista, ela entra no autor e
// data do Apud antes do sinal de fechar do estilo, "(1; Garcia, 2015)" e
// "[1; Garcia, 2015]", ou, no sobrescrito, na linha, "¹ (Garcia, 2015)" (14a-2,
// como no numérico do Apud). Antes, ela sumia.
//
// Os avisos (página que falta, obra sem data, citação longa demais) continuam
// do motor do Apud, com as regras do modelo.
//
// Num estilo de notas (class="note", 14d-3: o Chicago de notas, a ABNT de
// notas), cada citação vira uma nota de rodapé. O Apud conta as notas, como no
// sistema de notas dele (as da pessoa e as automáticas numa numeração só), e dá
// ao processador o número da nota de cada chamada (`noteIndex`), para o estilo
// saber a primeira vez, as seguintes e o "Ibid."; o processador escreve o
// conteúdo da nota. No texto fica só o que o motor do Apud deixa nele: o nome,
// na narrativa ("Segundo Silva¹"). A citação dentro de uma nota da pessoa leva
// o número dela, e a de um título, nenhum (0: no texto).
//
// Este módulo é só conta, sem o citeproc-js (a tela o usa): monta o pedido
// para o processador e junta a resposta. Quem chama o processador é o worker
// (citacoes/lista-no-worker.ts) ou, nos scripts e nos testes, conversor/com-lista.ts.

import { textoDe } from "../documento/lista";
import type { PerfilResolvido } from "../perfis/tipos";
import { ehCitacao, ehNota, obrasDaCitacao, textosDosBlocos, trechosNaOrdemDeLeitura, type Citacao, type Documento, type ObraCitada } from "../documento/modelo";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import type { ItemCsl } from "./csl-json";
import type { ObraNaChamada, PedacoDaLista } from "./lista";
import { citacoesDoTexto, comAMao, comAMaoNaNota, comODepois, criarMotor, ET_SEQ, juntar, type CitacaoMontada, type Pedaco } from "./motor";
import { ehNomeCompleto } from "./nome-completo";
import { notasPeloEstilo } from "./notas";
import { trechosMarcados } from "./titulo-marcado";
import { montarTodas } from "./todas";

/** O que vai para o processador: as obras citadas e as chamadas, na ordem do texto. */
export interface PedidoAoEstilo {
  itens: ItemCsl[];
  chamadas: ObraNaChamada[][];
  /** Num estilo de notas (14d-3), o número da nota de cada chamada (o `noteIndex`; 0 é no texto). */
  notas?: number[];
}

/** Como cada citação do texto sai: de quais chamadas e o que o Apud põe em volta. */
type Plano =
  | { tipo: "do apud" }
  | { tipo: "chamada"; chamada: number; antes?: Pedaco[]; depois?: string; fora?: Pedaco[]; espacos?: true }
  | { tipo: "narrativa"; autor: number; resto: number; antes?: Pedaco[]; depois?: string }
  // Num estilo de notas (14d-3): a chamada inteira vai na nota; no texto, o que o motor do Apud deixa.
  | { tipo: "nota"; chamada?: number; fora?: Pedaco[] };

/** A citação do estilo é sobrescrita ("texto¹"): o layout da <citation> tem vertical-align="sup". */
export function citacaoSobrescrita(csl: string): boolean {
  const citacao = csl.replace(/<!--[\s\S]*?-->/g, "").match(/<citation\b[\s\S]*?<\/citation>/)?.[0] ?? "";
  return /<layout\b[^>]*\bvertical-align="sup"/.test(citacao);
}

/** Escapa o texto da pessoa para ir como prefixo ou sufixo do processador (que lê marcas como <i>). */
const escaparMarcas = (texto: string) => texto.replace(/&/g, "&#38;").replace(/</g, "&#60;").replace(/>/g, "&#62;");

/**
 * O que vem depois da página, que é do Apud: o outro localizador, o grifo, a
 * tradução e o texto livre depois (5d), "grifos no original".
 */
function complementoDoApud(o: ObraCitada, regras: LeitorDeCitacoes): string {
  const partes: string[] = [];
  if (o.localizador?.tipo === "outro") partes.push(`${o.localizador.rotulo.trim()} ${o.localizador.valor.trim()}`.trim());
  if (o.grifo && regras.e("citação, destaque seu, onde", "na chamada")) partes.push(regras.texto("citação, destaque seu"));
  if (o.traducao) partes.push(regras.texto("citação, tradução sua"));
  return partes.filter(Boolean).join(", ");
}

/** O sufixo da obra para o processador: ", grifo nosso" e o texto livre depois, colado quando começa por pontuação. */
function sufixoDoApud(o: ObraCitada, regras: LeitorDeCitacoes): string {
  const extra = complementoDoApud(o, regras);
  const livre = o.depois?.trim();
  const comVirgula = extra ? `, ${extra}` : "";
  if (!livre) return comVirgula;
  // "et seq." cola na página, sem vírgula (14e).
  if (ET_SEQ.test(livre)) return `${comVirgula} ${livre}`;
  return /^[,;:.]/u.test(livre) ? `${comVirgula}${livre}` : `${comVirgula}, ${livre}`;
}

/** O que o Apud põe depois de uma chamada sobrescrita, entre parênteses: "grifo nosso, grifos no original". */
const depoisDoSobrescrito = (o: ObraCitada, regras: LeitorDeCitacoes) => comODepois(complementoDoApud(o, regras), o.depois);

/**
 * O texto livre antes (5d), como o processador o recebe: "cf. ". Numa obra que
 * não é a primeira da chamada, com um espaço na frente: o estilo pode separar as
 * obras sem espaço ("(1,ver também 2)", o Vancouver); o espaço a mais sai depois
 * (`semEspacosDobrados`).
 */
const prefixoLivre = (o: ObraCitada, primeira = true) => (o.antes?.trim() ? `${primeira ? "" : " "}${escaparMarcas(o.antes.trim())} ` : "");

/** O espaço dobrado e o espaço depois do sinal de abrir, que o prefixo de uma obra do meio deixa ("(1,  ver"; "( ver"). */
function semEspacosDobrados(pedacos: Pedaco[]): Pedaco[] {
  return juntar(pedacos.map((p) => ({ ...p }))).map((p, i, todos) => {
    if (p.formula !== undefined) return p;
    let texto = p.texto.replace(/ {2,}/g, " ").replace(/([([]) /g, "$1");
    if (i > 0 && texto.startsWith(" ") && /[\s([]$/.test(todos[i - 1].texto)) texto = texto.slice(1);
    return { ...p, texto };
  });
}

/**
 * A chamada do estilo com as obras fora da lista (14a-2): antes do sinal de
 * fechar, quando a chamada é um par de sinais só, "(1; Garcia, 2015)" e
 * "[1-3; Garcia, 2015]"; quando não é (o IEEE põe cada obra nos seus
 * colchetes, "[1], [2]"), entre parênteses depois: "[1], [2] (Garcia, 2015)".
 */
function comAsDeFora(pedacos: Pedaco[], fora: Pedaco[]): Pedaco[] {
  const saida = pedacos.map((p) => ({ ...p }));
  const ultimo = saida[saida.length - 1];
  const fecho = ultimo?.formula === undefined ? ultimo?.texto.match(/[)\]]$/)?.[0] : undefined;
  const texto = saida.map((p) => p.texto).join("");
  const abre = fecho === ")" ? "(" : "[";
  const umPar = fecho !== undefined && texto.split(abre).length === 2 && texto.split(fecho).length === 2;
  if (!ultimo || !fecho || !umPar) return juntar([...saida, { texto: " (" }, ...fora, { texto: ")" }]);
  ultimo.texto = ultimo.texto.slice(0, -1);
  const naoVazio = ultimo.texto ? [ultimo] : [];
  return juntar([...saida.slice(0, -1), ...naoVazio, { texto: "; " }, ...fora, { texto: fecho }]);
}

/** O texto livre antes, como pedaço do Apud (antes de uma chamada sobrescrita, ou do autor na narrativa). */
const antesComoPedacos = (obras: ObraCitada[]): Pedaco[] => {
  const textos = obras.map((o) => o.antes?.trim()).filter(Boolean);
  return textos.length ? [{ texto: `${textos.join("; ")} ` }] : [];
};

/**
 * Uma obra como vai na chamada: a página do estilo e, fora do sobrescrito, o
 * que o Apud acrescenta (o texto livre antes como "prefix", o resto como
 * "suffix", 5d).
 */
function obraNaChamada(o: ObraCitada, regras: LeitorDeCitacoes, sobrescrita: boolean, extras: Partial<ObraNaChamada> = {}, primeira = true): ObraNaChamada {
  const pagina = o.localizador?.tipo === "pagina" && o.localizador.valor.trim() ? { locator: o.localizador.valor.trim(), label: "page" } : {};
  const depois = sobrescrita ? "" : sufixoDoApud(o, regras);
  const antes = sobrescrita ? "" : prefixoLivre(o, primeira);
  return { id: o.referencia, ...pagina, ...(antes ? { prefix: antes } : {}), ...(depois ? { suffix: escaparMarcas(depois) } : {}), ...extras };
}

/** Os pedaços como texto com as marcas que o processador lê (<i>), para ir no prefixo. */
const comoMarcas = (pedacos: Pedaco[]) =>
  pedacos
    .map((p) => {
      const marcas = p.sobrescrito ? (["sobrescrito"] as const) : p.subscrito ? (["subscrito"] as const) : undefined;
      const texto = p.formula !== undefined ? trechosMarcados([{ formula: p.formula, legivel: p.texto }]) : trechosMarcados([{ texto: escaparMarcas(p.texto), ...(marcas ? { marcas: [...marcas] } : {}) }]);
      return p.italico ? `<i>${texto}</i>` : texto;
    })
    .join("");

/** O plano de cada citação do texto e o pedido ao processador. */
function planejar(doc: Documento, perfil: PerfilResolvido, csl: string): { pedido: PedidoAoEstilo; planos: Plano[] } {
  if (notasPeloEstilo(perfil)) return planejarAsNotas(doc, perfil);
  const motor = criarMotor(doc, perfil);
  const regras = new LeitorDeCitacoes(perfil);
  const sobrescrita = citacaoSobrescrita(csl);
  const existe = new Set(motor.citadas);
  const cadastradas = new Set(doc.referencias.map((r) => r.id));
  const chamadas: ObraNaChamada[][] = [];
  const nova = (obras: ObraNaChamada[]) => chamadas.push(obras) - 1;
  const planos = citacoesDoTexto(textoDe(doc)).map((c): Plano => {
    const obras = obrasDaCitacao(c).filter((o) => existe.has(o.referencia));
    if (!obras.length) return { tipo: "do apud" };
    switch (c.tipo) {
      case "parenteses": {
        // As obras fora da lista (14a-2): no autor e data do Apud, na mesma chamada.
        const fora = motor.foraDaLista(c.obras.filter((o) => !existe.has(o.referencia) && cadastradas.has(o.referencia)));
        const depois = sobrescrita ? obras.map((o) => depoisDoSobrescrito(o, regras)).filter(Boolean).join("; ") : undefined;
        const antes = sobrescrita ? antesComoPedacos(obras) : [];
        const espacos = !sobrescrita && obras.slice(1).some((o) => o.antes?.trim());
        return {
          tipo: "chamada",
          chamada: nova(obras.map((o, i) => obraNaChamada(o, regras, sobrescrita, {}, i === 0))),
          ...(antes.length ? { antes } : {}),
          ...(depois ? { depois } : {}),
          ...(fora.length ? { fora } : {}),
          ...(espacos ? { espacos: true as const } : {}),
        };
      }
      case "narrativa": {
        // O texto livre antes (5d) vai na frente do autor, pelo Apud: "cf. Silva (2019)". Com só o
        // ano, dentro dos parênteses, pelo processador: "(cf. 2019)".
        const o = c.obra;
        const depois = sobrescrita ? depoisDoSobrescrito(o, regras) : "";
        const dentro = c.autor === "só o ano" && !sobrescrita;
        const antes = dentro ? [] : antesComoPedacos([o]);
        const { prefix, ...semPrefixo } = obraNaChamada(o, regras, sobrescrita, { "suppress-author": true });
        const resto = dentro && prefix ? { ...semPrefixo, prefix } : semPrefixo;
        return {
          tipo: "narrativa",
          autor: nova([{ id: o.referencia, "author-only": true }]),
          resto: nova([resto]),
          ...(antes.length ? { antes } : {}),
          ...(depois ? { depois } : {}),
        };
      }
      case "apud": {
        // "Freud, 1915 apud": a obra original (o texto da pessoa ou, desde a 5d, a obra cadastrada,
        // escrita pelo Apud) e a expressão, com a vírgula e o destaque do modelo. O texto livre antes, no começo.
        const expressao = regras.texto("citação de citação, expressão");
        const italico = regras.e("citação de citação, destaque", "itálico");
        const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
        const original: Pedaco[] = [...motor.original(c), { texto: virgula }];
        if (sobrescrita) {
          const depois = depoisDoSobrescrito(c.obra, regras);
          const antes = juntar([...antesComoPedacos([c.obra]), ...original, { texto: " " }, italico ? { texto: expressao, italico: true } : { texto: expressao }, { texto: " " }]);
          return { tipo: "chamada", chamada: nova([obraNaChamada(c.obra, regras, true)]), antes, ...(depois ? { depois } : {}) };
        }
        const marca = italico ? `<i>${escaparMarcas(expressao)}</i>` : escaparMarcas(expressao);
        return { tipo: "chamada", chamada: nova([obraNaChamada(c.obra, regras, false, { prefix: `${prefixoLivre(c.obra)}${comoMarcas(original)} ${marca} ` })]) };
      }
      case "sem-referencia":
        return { tipo: "do apud" };
    }
  });
  return { pedido: { itens: motor.itens, chamadas }, planos };
}

/**
 * O número da nota de cada citação do texto, na ordem de citacoesDoTexto (14d-3):
 * o da nota automática que ela abre; dentro de uma nota da pessoa, o dela; num
 * lugar sem nota (um título), 0. A conta é a do motor (montarTodas), que conta
 * as da pessoa e as automáticas numa numeração só.
 */
function numerosDasNotas(doc: Documento, montadas: readonly CitacaoMontada[]): number[] {
  const numeros: number[] = [];
  let contagem = 0;
  let daPessoa = 0;
  for (const trechos of textosDosBlocos(textoDe(doc))) {
    for (const { trecho: t, naNota } of trechosNaOrdemDeLeitura(trechos)) {
      if (ehNota(t)) daPessoa = ++contagem;
      if (!ehCitacao(t)) continue;
      const numero = montadas[numeros.length]?.nota?.numero;
      if (numero !== undefined) contagem = numero;
      numeros.push(numero ?? (naNota ? daPessoa : 0));
    }
  }
  return numeros;
}

/**
 * O plano num estilo de notas (14d-3): cada citação com obra da lista vai
 * inteira ao processador, com o número da nota. O texto livre antes ("Cf.") vai
 * como prefixo, menos na narrativa, em que o motor do Apud o deixa no texto,
 * com o nome ("cf. Silva¹"). O apud vai como na chamada no texto: a original e
 * a expressão, como prefixo.
 */
function planejarAsNotas(doc: Documento, perfil: PerfilResolvido): { pedido: PedidoAoEstilo; planos: Plano[] } {
  const motor = criarMotor(doc, perfil);
  const regras = new LeitorDeCitacoes(perfil);
  const existe = new Set(motor.citadas);
  const cadastradas = new Set(doc.referencias.map((r) => r.id));
  const numeros = numerosDasNotas(doc, montarTodas(doc, perfil));
  const chamadas: ObraNaChamada[][] = [];
  const notas: number[] = [];
  const planos = citacoesDoTexto(textoDe(doc)).map((c, i): Plano => {
    const obras = obrasDaCitacao(c).filter((o) => existe.has(o.referencia));
    // Só obras fora da lista (5f-1a), que o processador não conhece: a nota no autor e data do Apud, "Garcia, 2015, p. 7",
    // como elas saem junto de obras da lista (14a-2).
    if (!obras.length && c.tipo === "parenteses") {
      const fora = motor.foraDaLista(c.obras.filter((o) => cadastradas.has(o.referencia)));
      return fora.length ? { tipo: "nota", fora } : { tipo: "do apud" };
    }
    if (!obras.length || c.tipo === "sem-referencia") return { tipo: "do apud" };
    const nova = (obrasDaChamada: ObraNaChamada[]) => {
      notas.push(numeros[i] ?? 0);
      return chamadas.push(obrasDaChamada) - 1;
    };
    switch (c.tipo) {
      case "parenteses": {
        const fora = motor.foraDaLista(c.obras.filter((o) => !existe.has(o.referencia) && cadastradas.has(o.referencia)));
        return { tipo: "nota", chamada: nova(obras.map((o, k) => obraNaChamada(o, regras, false, {}, k === 0))), ...(fora.length ? { fora } : {}) };
      }
      case "narrativa": {
        const { prefix, ...semPrefixo } = obraNaChamada(c.obra, regras, false);
        return { tipo: "nota", chamada: nova([c.autor === "só o ano" && prefix ? { ...semPrefixo, prefix } : semPrefixo]) };
      }
      case "apud": {
        const expressao = regras.texto("citação de citação, expressão");
        const italico = regras.e("citação de citação, destaque", "itálico");
        const virgula = regras.sim("citação de citação, vírgula antes") ? "," : "";
        const original: Pedaco[] = [...motor.original(c), { texto: virgula }];
        const marca = italico ? `<i>${escaparMarcas(expressao)}</i>` : escaparMarcas(expressao);
        return { tipo: "nota", chamada: nova([obraNaChamada(c.obra, regras, false, { prefix: `${prefixoLivre(c.obra)}${comoMarcas(original)} ${marca} ` })]) };
      }
    }
  });
  return { pedido: { itens: motor.itens, chamadas, notas }, planos };
}

/** As abreviaturas que o estilo pode deixar no fim de uma nota: o ponto delas fica ("Ibid."). */
const ABREVIATURA_NO_FIM = /(?:^|[\s(])(?:ibid|ibidem|id|idem|cit|et al|s\.d|s\.l|s\.n)$/iu;

/**
 * O conteúdo da nota que o processador dá, sem o ponto final (o Apud o põe na
 * nota numerada, como nas notas dele). O ponto de uma abreviatura no fim fica:
 * "Ibid." dentro de uma nota da pessoa, que não leva o ponto do Apud.
 */
function semOPontoFinal(pedacos: Pedaco[]): Pedaco[] {
  const saida = pedacos.map((p) => ({ ...p }));
  const ultimo = saida[saida.length - 1];
  if (!ultimo || ultimo.formula !== undefined || !/\.\s*$/u.test(ultimo.texto)) return saida;
  const sem = ultimo.texto.replace(/\.\s*$/u, "");
  const antes = saida.slice(0, -1).map((p) => p.texto).join("") + sem;
  // Um ponto sozinho depois de um pedaço em itálico ("Ibid" + "."): a abreviatura está no pedaço de antes.
  if (ABREVIATURA_NO_FIM.test(antes)) return saida;
  ultimo.texto = sem;
  return saida.filter((p) => p.texto);
}

/** O pedido ao processador: as obras citadas e as chamadas de um trabalho num estilo importado. */
export function pedidoAoEstilo(doc: Documento, perfil: PerfilResolvido, csl: string): PedidoAoEstilo {
  return planejar(doc, perfil, csl).pedido;
}

/** Um pedaço do processador como pedaço de citação (o endereço não entra: a citação não leva link). */
function comoPedaco(p: PedacoDaLista): Pedaco {
  return {
    texto: p.texto,
    ...(p.formula !== undefined ? { formula: p.formula } : {}),
    ...(p.italico ? { italico: true } : {}),
    ...(p.negrito ? { negrito: true } : {}),
    ...(p.sobrescrito ? { sobrescrito: true } : {}),
    ...(p.subscrito ? { subscrito: true } : {}),
    ...(p.versalete ? { versalete: true } : {}),
  };
}

/** O autor que o estilo dá na citação narrativa, sem a pontuação que o estilo deixa no fim ("Silva; Souza, "). */
function soOAutor(pedacos: Pedaco[]): Pedaco[] {
  const saida = pedacos.map((p) => ({ ...p }));
  while (saida.length) {
    const ultimo = saida[saida.length - 1];
    if (ultimo.formula !== undefined) break;
    ultimo.texto = ultimo.texto.replace(/[\s,;:]+$/u, "");
    if (ultimo.texto) break;
    saida.pop();
  }
  return saida;
}

const sobrescritos = (pedacos: Pedaco[]) => pedacos.length > 0 && pedacos.every((p) => p.sobrescrito);

/**
 * As citações do texto num estilo importado, na ordem do texto: o texto vem do
 * processador (a resposta, uma por chamada do pedido), e os avisos, as obras e
 * a fala de participante, do motor do Apud (montarTodas, com o mesmo modelo).
 * Quando o processador não dá uma forma (uma chamada vazia), fica a do Apud.
 */
export function citacoesDoEstilo(doc: Documento, perfil: PerfilResolvido, csl: string, resposta: PedacoDaLista[][]): CitacaoMontada[] {
  const { planos } = planejar(doc, perfil, csl);
  const doApud = montarTodas(doc, perfil);
  const motor = criarMotor(doc, perfil);
  const citacoes = citacoesDoTexto(textoDe(doc));
  const daChamada = (i: number) => (resposta[i] ?? []).map(comoPedaco);
  return planos.map((plano, i): CitacaoMontada => {
    const c = citacoes[i];
    // A citação escrita à mão (5d) vem do Apud com o texto da pessoa; aqui o automático é o do processador.
    const apud = doApud[i];
    const automatica: CitacaoMontada = apud.automatica ? { ...apud, pedacos: apud.automatica } : apud;
    const doEstilo = (pedacos: Pedaco[]) => comAMao(c, { ...automatica, pedacos });
    if (plano.tipo === "do apud") return apud;
    if (plano.tipo === "nota") {
      // Num estilo de notas (14d-3): o conteúdo do processador na nota que o motor do Apud contou; no texto,
      // o que ele deixa (o nome, na narrativa). As obras fora da lista, no autor e data do Apud, no fim.
      const doProcessador = plano.chamada === undefined ? [] : semOPontoFinal(daChamada(plano.chamada));
      if ((plano.chamada !== undefined && !doProcessador.length) || !apud.nota) return apud;
      const fora = plano.fora ? [...(doProcessador.length ? [{ texto: "; " }] : []), ...plano.fora] : [];
      const { latina: _latina, ...nota } = apud.nota;
      const { automatica: _automatica, ...semAMao } = apud;
      return comAMaoNaNota(c, { ...semAMao, nota: { ...nota, pedacos: juntar([...doProcessador, ...fora]) } });
    }
    if (plano.tipo === "chamada") {
      let pedacos = daChamada(plano.chamada);
      if (!pedacos.length) return apud;
      if (plano.espacos) pedacos = semEspacosDobrados(pedacos);
      // As obras fora da lista (14a-2): dentro dos sinais do estilo; no sobrescrito, na linha, com o resto do Apud.
      const fora = plano.fora ?? [];
      if (fora.length && !sobrescritos(pedacos)) pedacos = comAsDeFora(pedacos, fora);
      const naLinha = [...(plano.depois ? [{ texto: plano.depois }] : []), ...(fora.length && sobrescritos(pedacos) ? [fora] : [])];
      const juntos: Pedaco[] = naLinha.flatMap((p, k) => [...(k ? [{ texto: "; " }] : []), ...(Array.isArray(p) ? p : [p])]);
      const depois = juntos.length ? juntar([{ texto: " (" }, ...juntos, { texto: ")" }]) : [];
      return doEstilo([...(plano.antes ?? []), ...pedacos, ...depois]);
    }
    // A narrativa: o autor do estilo (ou, num estilo numérico, o do Apud) e o resto. Sem o resto
    // (o MLA sem página: "Lima et al."), só o autor. O texto livre antes (5d) vai na frente.
    const resto = daChamada(plano.resto);
    const narrativa = c as Extract<Citacao, { tipo: "narrativa" }>;
    const antes = plano.antes ?? [];
    const depois = plano.depois ? [{ texto: ` (${plano.depois})` }] : [];
    // A forma do autor (5c): "só o ano" fica só com o resto, o "suppress-author" do CSL; o "nome
    // completo" e o "nome do cadastro" (5g-2) vêm do Apud (o CSL não tem essas formas), como o nome
    // num estilo numérico.
    if (narrativa.autor === "só o ano") return resto.length ? doEstilo([...antes, ...resto, ...depois]) : apud;
    const autorDoEstilo = ehNomeCompleto(narrativa.autor) ? [] : soOAutor(daChamada(plano.autor));
    if (!resto.length) return autorDoEstilo.length ? doEstilo([...antes, ...autorDoEstilo, ...depois]) : apud;
    const autor = autorDoEstilo.length ? autorDoEstilo : motor.nomesNaNarrativa(narrativa.obra.referencia, narrativa.autor);
    const entre = sobrescritos(resto) ? [] : [{ texto: " " }];
    return doEstilo([...antes, ...autor, ...entre, ...resto, ...depois]);
  });
}
