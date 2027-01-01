import { porExtenso, trocarUsos, type Atalho } from "./atalhos";
import { EFEITOS } from "./catalogo";
import { LETRAS_DAS_CAIXAS, textoDaCaixa, type Disfarces, type Moldura } from "./disfarces";
import { escreverFormula } from "./latex";
import { grupoSemEfeito, lerCodigo, semCifroes, type FormulaLida, type No } from "./ler";
import { levaArgumento, marcarPares, semMarcas } from "./pares";
import { argumento, ehEspaco, ehSinal, escrever, grupo, letras, LINHAS_DO_LIMITE, partir, semPontas, sinal, vazia, type Pedaco } from "./pedacos";
import { partirAsReacoes } from "./quimica";
import { fimDaChave } from "./unidades";
import { temDecimalColada, virgulasDaPeca, virgulasParaAPeca } from "./virgulas";

// A ida e a volta do código entre o trabalho e a peça de fórmula (R27a-2). A peça (a MathLive) mostra e edita a fórmula, mas,
// depois de qualquer mudança, reescreve o código inteiro do jeito dela: troca comandos, e alguns ela nem conhece. Aqui o código
// se prepara antes de entrar nela e se conserta ao sair, para que mudar uma letra não mude o resto.
//
// O que a peça não conhece entra disfarçado: num comando dela que se reconhece na volta (`\class{…}`), ou num comando nosso, que
// ela devolve como veio (COMANDOS_DA_PECA). O que nem assim volta igual se descobre em `voltaIgual`, e a tela abre a fórmula com
// o código à vista.

/** Os comandos que a peça não conhece e que se explicam a ela: como se desenham. Ela os devolve como foram escritos. */
export const COMANDOS_DA_PECA: Readonly<Record<string, { def: string; args?: number }>> = {
  dots: { def: "\\ldots" },
  hdots: { def: "\\ldots" },
  dotsc: { def: "\\ldots" },
  dotso: { def: "\\ldots" },
  dotsb: { def: "\\cdots" },
  dotsm: { def: "\\cdots" },
  dotsi: { def: "\\cdots" },
  thinspace: { def: "\\," },
  negthinspace: { def: "\\!" },
  mathds: { def: "\\mathbb{#1}", args: 1 },
  overbracket: { def: "\\overgroup{#1}", args: 1 },
  underbracket: { def: "\\undergroup{#1}", args: 1 },
  hline: { def: "{}" },
  notag: { def: "{}" },
  nonumber: { def: "{}" },
  label: { def: "{}", args: 1 },
  tag: { def: "{}", args: 1 },
};

/** Os disfarces do negrito inclinado: a peça trocaria os dois comandos pelo negrito reto. O nome vira a classe do estilo. */
const NEGRITOS = { "\\boldsymbol": "apud-negrito-inclinado", "\\bm": "apud-negrito-inclinado-bm" } as const;
const COMANDO_DO_NEGRITO: Readonly<Record<string, string>> = { [NEGRITOS["\\boldsymbol"]]: "\\boldsymbol", [NEGRITOS["\\bm"]]: "\\bm" };

const FORMAS_ANTIGAS: Readonly<Record<string, string>> = { "\\rm": "\\mathrm", "\\bf": "\\mathbf", "\\it": "\\mathit", "\\cal": "\\mathcal" };
const ALINHADOS = new Set(["aligned", "align", "align*", "split", "eqnarray", "eqnarray*", "alignat", "alignat*", "alignedat", "flalign", "flalign*"]);
const CENTRADOS = new Set(["gathered", "gather", "gather*", "equation", "equation*", "displaymath", "multline", "multline*"]);

/** As linhas de um grupo com `\\` dentro (o `\substack`). */
function linhasDoGrupo(l: readonly Pedaco[]): Pedaco[][] {
  const linhas: Pedaco[][] = [[]];
  for (const p of l) {
    if (ehSinal(p, "\\\\")) linhas.push([]);
    else linhas[linhas.length - 1].push(p);
  }
  return linhas;
}

/** O código com os atalhos por extenso; o que não tem fim fica como está. */
const extenso = (codigo: string, atalhos: readonly Atalho[] = []): string => {
  const r = porExtenso(codigo, atalhos);
  return "codigo" in r ? r.codigo : codigo;
};

/** Os atalhos da pessoa no jeito da peça: com caixas em que se escreve ou, quando não dá, numa peça fechada. */
function comOsAtalhos(codigo: string, d: Disfarces): string {
  if (!d.atalhos.length) return codigo;
  // Os textos ficam de fora, também na parte que é fórmula (`\\text{em $\\R$}`): quem se fecha é o texto inteiro.
  const textos: string[] = [];
  let semTextos = "";
  let i = 0;
  for (const m of codigo.matchAll(/\\(?:text(?:rm|normal|it|bf|sf|tt|md|up)?|mbox)(?![a-zA-Z])\s*(?=\{)/g)) {
    if (m.index < i) continue;
    const fim = fimDaChave(codigo, m.index + m[0].length);
    if (fim < 0) break;
    textos.push(codigo.slice(m.index, fim + 1));
    semTextos += codigo.slice(i, m.index) + UM_TEXTO;
    i = fim + 1;
  }
  const pronto = trocarUsos(semTextos + codigo.slice(i), d.atalhos, ({ atalho, caixas }, onde, trocar, faltam) => {
    // Num texto, numa medida e numa reação, quem se fecha é a peça inteira.
    if (onde !== "formula") return null;
    const m = d.moldura(atalho);
    const escrito = `\\${atalho.nome}${caixas.map((c) => `{${c}}`).join("")}`;
    const pronto = m ? d.comCaixas(m, caixas.map((c, k) => trocar(c, k))) : fechada(escrito, d);
    return faltam ? `{${pronto}}` : m ? pronto : `${pronto} `;
  });
  return pronto.split(UM_TEXTO).reduce((tudo, p, k) => tudo + textos[k - 1] + p);
}
/** Guarda o lugar de um texto. Uma letra que ninguém digita. */
const UM_TEXTO = "\ue005";

/** Uma peça em que não se escreve: ela se desenha como o nosso leitor a entende, e volta como foi escrita. */
const fechada = (codigo: string, d: Disfarces): string => d.fechar(codigo, escrever(desenhar(partirAsReacoes(extenso(codigo, d.atalhos)).codigo, "\\square")));

/** O desenho de um código, para o que a peça não conhece. `vazia`: o que se vê numa caixa por preencher. */
function desenhar(codigo: string, vazia: string): Pedaco[] {
  return entrar(partir(codigo), undefined, vazia);
}

/** Uma medida ou uma reação, desenhada pela árvore do nosso leitor. */
function desenhoDaArvore(comando: string, partes: readonly string[], vazia: string): Pedaco[] {
  const uma = (codigo: string): Pedaco[] => {
    const { formula } = lerCodigo(codigo);
    return partir(formula ? escreverFormula(formula) : vazia);
  };
  const cheias = partes.map((p) => p.replace(/\\placeholder\s*\{\}/g, "").trim());
  if (cheias.length && cheias.every(Boolean)) return uma(`${comando}${cheias.map((p) => `{${p}}`).join("")}`);
  if (cheias.length < 2) return partir(vazia);
  return [...(cheias[0] ? uma(`\\num{${cheias[0]}}`) : partir(vazia)), sinal("\\,"), ...(cheias[1] ? uma(`\\unit{${cheias[1]}}`) : partir(vazia))];
}

const DE_DENTRO = /\\(?:ce|qty|SI|num|unit|si|ang)(?![a-zA-Z])/;
/** O texto de um `\text{…}`: o que está entre cifrões é fórmula, e se desenha como as outras. */
const textoDesenhado = (s: string, vazia: string): string => (DE_DENTRO.test(s) ? s.replace(/((?:^|[^\\])(?:\\\\)*)\$((?:\\[^]|[^\\$])*)\$/g, (_, antes: string, dentro: string) => `${antes}$${escrever(desenhar(dentro, vazia))}$`) : s);

function entrar(lista: readonly Pedaco[], d?: Disfarces, caixa = "\\placeholder{}"): Pedaco[] {
  // No campo aberto, o par comum cresce se entrar nele uma fração (pares.ts).
  const l = d && !d.semPares ? marcarPares(lista, (c) => d.porExtensoDaFechada(c)) : lista;
  const saida: Pedaco[] = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    const cruas: string[] = [];
    if (ehSinal(p)) while (l[i + 1 + cruas.length]?.tipo === "cru") cruas.push((l[i + 1 + cruas.length] as { s: string }).s);
    const comando = ehSinal(p) ? p.s : "";
    const faz = EFEITOS.get(comando)?.faz;
    if (cruas.length || faz === "medida" || faz === "quimica") {
      const inteiro = comando + cruas.join("");
      if (faz === "medida" || faz === "quimica") {
        const opcoes = cruas[0]?.startsWith("[") ? cruas[0] : "";
        const partes = cruas.slice(opcoes ? 1 : 0).map((c) => c.slice(1, -1));
        const aberta = d && faz === "medida" && extenso(inteiro, d.atalhos) === inteiro ? d.abrirMedida(comando, opcoes, partes) : null;
        if (aberta) saida.push(...partir(aberta));
        else if (d) saida.push(sinal(fechada(inteiro, d)));
        else saida.push(...desenhoDaArvore(comando, partes, caixa));
        i += cruas.length;
        continue;
      }
      // Um texto com um atalho, uma medida ou uma reação dentro: a peça não os conhece, e ele se fecha inteiro.
      if (d && (DE_DENTRO.test(inteiro) || extenso(inteiro, d.atalhos) !== inteiro)) {
        saida.push(sinal(fechada(inteiro, d)));
        i += cruas.length;
        continue;
      }
    }
    if (p.tipo === "cru") {
      // Para a peça, o "%" começa um comentário; o nosso leitor o lê como porcentagem.
      saida.push({ ...p, s: textoDesenhado(p.s, caixa).replace(/(^|[^\\])([%#])/g, "$1\\$2") });
      continue;
    }
    if (p.tipo === "ambiente") {
      saida.push(entrarNoAmbiente(p, d, caixa));
      continue;
    }
    if (p.tipo === "grupo") {
      const antes = [...l.slice(0, i)].reverse().find((x) => !ehEspaco(x));
      const depois = l.slice(i + 1).find((x) => !ehEspaco(x));
      // `{}^{14}C`: o vazio que segura o índice do elemento não é uma caixa por preencher.
      const base = (ehSinal(depois, "^") || ehSinal(depois, "_")) && !(ehSinal(antes) && (/^[\^_]$/.test(antes.s) || levaArgumento(antes.s)));
      if (!p.dentro.length && !base) saida.push(grupo(partir(caixa)));
      else saida.push(grupo(entrar(p.dentro, d, caixa)));
      continue;
    }
    if (p.s === "%" || p.s === "#") {
      saida.push(sinal(`\\${p.s}`));
      continue;
    }
    if (p.s === "\\textnormal") {
      saida.push(sinal("\\text"));
      continue;
    }
    if (p.s === "\\boldsymbol" || p.s === "\\bm") {
      const a = argumento(l, i + 1);
      if (a) {
        saida.push(sinal("\\class"), letras(NEGRITOS[p.s]), grupo(vazia(a.dentro) ? partir(caixa) : entrar(a.dentro, d, caixa)));
        i = a.fim - 1;
        continue;
      }
    }
    if (p.s === "\\substack") {
      const a = argumento(l, i + 1);
      if (a) {
        saida.push({ tipo: "ambiente", nome: LINHAS_DO_LIMITE, argumento: "", linhas: linhasDoGrupo(a.dentro).map((x) => [vazia(x) ? partir(caixa) : entrar(x, d, caixa)]) });
        i = a.fim - 1;
        continue;
      }
    }
    if (COMANDOS_DA_PECA[p.s.slice(1)]?.args && p.s.length > 1) {
      let j = i + 1;
      if (ehSinal(l[j], "*")) j++;
      const a = argumento(l, j);
      if (a) {
        saida.push(p, grupo(a.dentro));
        i = a.fim - 1;
        continue;
      }
    }
    if (FORMAS_ANTIGAS[p.s]) {
      // A forma antiga vale até o fim do grupo, até a seguinte ou até o parêntese que cresce fechar.
      let fim = i + 1;
      for (let dentro = 0; fim < l.length; fim++) {
        const q = l[fim];
        if (!ehSinal(q)) continue;
        if (FORMAS_ANTIGAS[q.s] && !dentro) break;
        if (q.s === "\\left" || q.s === "\\mleft") dentro++;
        else if ((q.s === "\\right" || q.s === "\\mright" || q.s === "\\middle") && !dentro) break;
        else if (q.s === "\\right" || q.s === "\\mright") dentro--;
      }
      const resto = semPontas(l.slice(i + 1, fim));
      saida.push(...comALetra(entrar(resto, d, caixa), FORMAS_ANTIGAS[p.s]));
      i = fim - 1;
      continue;
    }
    saida.push(p);
  }
  return saida;
}

/** A forma antiga (`\bf x + \alpha`) letra por letra: um grupo em volta de tudo tiraria o espaço dos sinais. */
function comALetra(l: readonly Pedaco[], comando: string): Pedaco[] {
  const saida: Pedaco[] = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (p.tipo === "grupo") saida.push(grupo(comALetra(p.dentro, comando)));
    else if (ehSinal(p) && /^[\p{L}\d]$/u.test(p.s)) {
      const juntas = [p];
      while (/^[\p{L}\d]$/u.test((l[i + 1] as { s?: string })?.s ?? "")) juntas.push(l[++i] as typeof p);
      saida.push(sinal(comando), grupo(juntas));
    } else {
      const efeito = ehSinal(p) ? EFEITOS.get(p.s) : undefined;
      if (efeito?.faz === "sinal" && efeito.papel === "letra" && /^\p{L}$/u.test(efeito.sinal)) saida.push(sinal(comando), grupo([p]));
      // O comando que já escolhe a letra de dentro manda nela.
      else if (efeito?.faz === "alfabeto" || efeito?.faz === "nomeDeFuncao") {
        saida.push(p);
        if (l[i + 1]) saida.push(l[++i]);
      } else saida.push(p);
    }
  }
  return saida;
}

function entrarNoAmbiente(p: Extract<Pedaco, { tipo: "ambiente" }>, d: Disfarces | undefined, caixa: string): Pedaco {
  const conta = ALINHADOS.has(p.nome) ? "aligned" : CENTRADOS.has(p.nome) ? "gathered" : null;
  const linhas = [...p.linhas];
  if (linhas.length > 1 && linhas[linhas.length - 1].length === 1 && vazia(linhas[linhas.length - 1][0])) linhas.pop();
  return {
    tipo: "ambiente",
    nome: conta ?? p.nome,
    argumento: conta ? "" : p.argumento,
    // A célula vazia de uma matriz é uma caixa por preencher; a de uma conta (`&= x`) é assim mesmo.
    linhas: linhas.map((celulas) => celulas.map((c) => (!vazia(c) ? entrar(semPontas(c), d, caixa) : conta ? [] : partir(caixa)))),
  };
}

/**
 * O código como a peça de fórmula o entende, para abrir nela o que está no trabalho (ou o que a pessoa colou). `d`: os disfarces do
 * campo aberto, que sabem voltar; sem eles, é só um desenho.
 */
export function paraAPeca(codigo: string, d?: Disfarces): string {
  const limpo = semCifroes(codigo);
  let l = semPontas(partir(partirAsReacoes(d ? comOsAtalhos(limpo, d) : limpo).codigo));
  // `equation` em volta de uma conta: valem as linhas de dentro.
  while (l.length === 1 && l[0].tipo === "ambiente" && CENTRADOS.has(l[0].nome) && l[0].nome !== "gathered" && l[0].linhas.length === 1 && l[0].linhas[0].length === 1) l = semPontas(l[0].linhas[0][0]);
  // Linhas soltas, sem o ambiente em volta: o nosso leitor as aceita, e a peça juntaria tudo numa linha só.
  if (l.some((p) => ehSinal(p, "\\\\") || ehSinal(p, "&"))) {
    const nome = l.some((p) => ehSinal(p, "&")) ? "aligned" : "gathered";
    l = partir(`\\begin{${nome}}${escrever(l)}\\end{${nome}}`);
  }
  return escrever(entrar(virgulasParaAPeca(l), d));
}

/** Como a pessoa escrevia o que se escreve de dois jeitos. */
interface Jeito {
  /** A linha da derivada: `x'`, e não `x^{\prime}`. */
  comLinhas: boolean;
  /** Uma matriz com células em branco. */
  comBrancas: boolean;
  d?: Disfarces;
}

/** As caixas de um atalho, e o que ficou em volta delas com uma letra no lugar de cada uma. */
function semAsCaixas(l: readonly Pedaco[], caixas: Map<number, Pedaco[]>, repetidas: { ha: boolean }): Pedaco[] {
  const saida: Pedaco[] = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (p.tipo === "grupo") saida.push(grupo(semAsCaixas(p.dentro, caixas, repetidas)));
    else if (p.tipo === "ambiente") saida.push({ ...p, linhas: p.linhas.map((c) => c.map((x) => semAsCaixas(x, caixas, repetidas))) });
    else {
      const nome = ehSinal(p, "\\class") ? argumento(l, i + 1) : null;
      const dentro = nome && argumento(l, nome.fim);
      const k = nome ? /^apud-arg-([1-4])$/.exec(escrever(nome.dentro))?.[1] : undefined;
      if (dentro && k) {
        if (caixas.has(Number(k))) repetidas.ha = true;
        caixas.set(Number(k), dentro.dentro);
        saida.push(sinal(LETRAS_DAS_CAIXAS[Number(k) - 1]));
        i = dentro.fim - 1;
      } else if (dentro && nome && /^apud-m/.test(escrever(nome.dentro))) {
        // Um atalho dentro do outro: as caixas dele são dele.
        saida.push(...l.slice(i, dentro.fim));
        i = dentro.fim - 1;
      } else saida.push(p);
    }
  }
  return saida;
}

/** Tira o alfabeto que a caixa já tem: em `\vetor{x}`, o negrito é do atalho. */
function semOAlfabeto(l: readonly Pedaco[], alfabeto: string): Pedaco[] {
  return l.flatMap((p, i): Pedaco[] => {
    if (ehSinal(p, alfabeto)) return [];
    if (p.tipo === "ambiente") return [{ ...p, linhas: p.linhas.map((c) => c.map((x) => semOAlfabeto(x, alfabeto))) }];
    if (p.tipo !== "grupo") return [p];
    return ehSinal(l[i - 1], alfabeto) ? semOAlfabeto(p.dentro, alfabeto) : [grupo(semOAlfabeto(p.dentro, alfabeto))];
  });
}

/** O atalho de volta: se a moldura é a mesma, ele com o que está nas caixas; se a pessoa a mudou, tudo por extenso. */
function sairDoAtalho(m: Moldura, dentro: readonly Pedaco[], jeito: Jeito): Pedaco[] {
  const caixas = new Map<number, Pedaco[]>();
  const repetidas = { ha: false };
  const emVolta = escrever(comChaves(sair(semAsCaixas(dentro, caixas, repetidas), jeito)));
  const d = jeito.d as Disfarces;
  if (!repetidas.ha && caixas.size === m.alfabetos.length && mesmaFormula(semMarcas(emVolta), d.comLetras(m)))
    return [
      sinal(`\\${m.atalho.nome}`),
      ...m.alfabetos.map((alfabeto, k) => {
        const c = sair(caixas.get(k + 1) as Pedaco[], jeito);
        return grupo(alfabeto ? semOAlfabeto(c, alfabeto) : c);
      }),
    ];
  d.desfez = true;
  return sair(dentro, jeito);
}

/** A medida de volta: o que está em cada caixa ou, na que ninguém mudou, o que a pessoa tinha escrito. */
function sairDaMedida(classe: string, dentro: readonly Pedaco[], jeito: Jeito): Pedaco[] {
  const m = (jeito.d as Disfarces).medidaDoNome(classe);
  if (!m) return [];
  const partes = new Map<string, Pedaco[]>();
  const sobra: Pedaco[] = [];
  for (let i = 0; i < dentro.length; i++) {
    const nome = ehSinal(dentro[i], "\\class") ? argumento(dentro, i + 1) : null;
    const a = nome && argumento(dentro, nome.fim);
    if (nome && a) {
      const qual = escrever(nome.dentro);
      partes.set(qual, [...(partes.get(qual) ?? []), ...a.dentro]);
      i = a.fim - 1;
    } else if (!ehEspaco(dentro[i]) && !ehSinal(dentro[i], "\\,") && !ehSinal(dentro[i], "\\degree")) sobra.push(dentro[i]);
  }
  const caixa = (c: { cru: string; visto: string } | undefined, qual: string, unidade: boolean): Pedaco[] => {
    if (!c) return [];
    const agora = textoDaCaixa(partes.get(qual) ?? [], unidade, (l) => escrever(comChaves(sair(l, jeito))));
    return [{ tipo: "cru", s: `{${agora === c.visto ? c.cru : agora.trim()}}` }];
  };
  return [sinal(m.comando), ...(m.opcoes ? [{ tipo: "cru", s: m.opcoes } as Pedaco] : []), ...caixa(m.numero, "apud-num", false), ...caixa(m.unidade, "apud-unit", true), ...sair(sobra, jeito)];
}

function sair(l: readonly Pedaco[], jeito: Jeito): Pedaco[] {
  const saida: Pedaco[] = [];
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (p.tipo === "cru") {
      saida.push(p);
      continue;
    }
    if (p.tipo === "grupo") {
      const dentro = sair(p.dentro, jeito);
      const antes = [...l.slice(0, i)].reverse().find((x) => !ehEspaco(x));
      const primeiro = dentro[0];
      // Ela fecha entre chaves o que vem depois de um `\displaystyle`, e o "=" de lá perderia o espaço dele.
      if (ehSinal(primeiro) && EFEITOS.get(primeiro.s)?.faz === "tamanho" && vazia(l.slice(i + 1)) && !(antes?.tipo === "grupo") && !(ehSinal(antes) && (/^[\^_]$/.test(antes.s) || levaArgumento(antes.s)))) saida.push(...dentro);
      // O nome da função já é reto.
      else if (ehSinal(antes, "\\operatorname") && dentro.length === 2 && ehSinal(primeiro, "\\mathrm") && dentro[1].tipo === "grupo") saida.push(dentro[1]);
      else saida.push(grupo(dentro));
      continue;
    }
    if (p.tipo === "ambiente") {
      const linhas = p.linhas.map((celulas) => celulas.map((c) => semPontas(sair(c, jeito))));
      if (p.nome === LINHAS_DO_LIMITE) {
        saida.push(sinal("\\substack"), grupo(linhas.flatMap((c, n) => [...(n ? [sinal("\\\\")] : []), ...c.flat()])));
        continue;
      }
      // Na linha curta a peça põe as colunas que faltam. Numa matriz elas contam; numa conta e num sistema, não.
      if (p.nome === "aligned" || p.nome === "cases" || p.nome === "dcases" || p.nome === "rcases")
        for (const celulas of linhas) while (celulas.length > 1 && celulaVazia(celulas[celulas.length - 1])) celulas.pop();
      // A caixa que ficou vazia numa célula (R27a-2): `{}`, e não a célula em branco, que é como se escreve uma matriz com buracos.
      const comCaixa = !jeito.comBrancas && p.nome !== "aligned" && p.nome !== "gathered";
      saida.push({ ...p, linhas: comCaixa ? linhas.map((celulas) => celulas.map((c) => (c.length ? c : [grupo([])]))) : linhas });
      continue;
    }
    const eraFechada = jeito.d?.codigoDaFechada(p.s);
    if (eraFechada !== undefined) {
      saida.push({ tipo: "cru", s: eraFechada });
      // O espaço era do nome da peça.
      while (ehEspaco(l[i + 1])) i++;
      continue;
    }
    if (p.s === "\\class") {
      const nome = argumento(l, i + 1);
      const dentro = nome && argumento(l, nome.fim);
      if (nome && dentro) {
        const classe = escrever(nome.dentro);
        const comando = COMANDO_DO_NEGRITO[classe];
        const moldura = jeito.d?.molduraDoNome(classe);
        if (jeito.d && (moldura || /^apud-q/.test(classe))) {
          const volta = moldura ? sairDoAtalho(moldura, dentro.dentro, jeito) : sairDaMedida(classe, dentro.dentro, jeito);
          const seguinte = l.slice(dentro.fim).find((x) => !ehEspaco(x));
          const solta = moldura && !ehSinal(volta[0], `\\${moldura.atalho.nome}`) && volta.length > 1 && (ehSinal(seguinte, "^") || ehSinal(seguinte, "_"));
          saida.push(...(solta ? [grupo(volta)] : volta));
          i = dentro.fim - 1;
          continue;
        }
        const conteudo = sair(dentro.dentro, jeito);
        const seguinte = l.slice(dentro.fim).find((x) => !ehEspaco(x));
        if (comando) saida.push(sinal(comando), grupo(conteudo));
        // O expoente é do pedaço todo.
        else if (conteudo.length > 1 && (ehSinal(seguinte, "^") || ehSinal(seguinte, "_"))) saida.push(grupo(conteudo));
        else saida.push(...conteudo);
        i = dentro.fim - 1;
        continue;
      }
    }
    if (p.s === "\\placeholder") {
      let j = i + 1;
      if (ehSinal(l[j], "[")) j = l.findIndex((x, n) => n > j && ehSinal(x, "]")) + 1;
      const a = argumento(l, j);
      if (a) {
        // Sozinha no grupo, a chave de fora já é a caixa.
        const sozinha = l.every((x, n) => (n >= i && n < a.fim) || ehEspaco(x));
        if (vazia(a.dentro)) saida.push(...(sozinha ? [] : [grupo([])]));
        else saida.push(...sair(a.dentro, jeito));
        i = a.fim - 1;
        continue;
      }
    }
    if (p.s === "\\hspace") {
      // Ela devolve a medida sem as chaves.
      let j = i + 1;
      const estrela = ehSinal(l[j], "*") ? [l[j++]] : [];
      const medida = /^\s*-?[\d.,]*\s*[a-z]{2}/.exec(escrever(l.slice(j, j + 14)));
      if (medida && ehSinal(l[j])) {
        saida.push(p, ...estrela, letras(medida[0].trim()));
        i = j + medida[0].length - 1;
        continue;
      }
    }
    // O negrito inclinado viaja disfarçado: um `\bm` que ela escreve é o negrito reto de um sinal.
    if (p.s === "\\bm") {
      saida.push(sinal("\\mathbf"));
      continue;
    }
    if (p.s === "\\textmd" || p.s === "\\textup") {
      const cru = l[i + 1];
      const dentro = cru?.tipo === "cru" ? /^\{\\text(?:up|md)(\{[^]*\})\}$/.exec(cru.s) : null;
      saida.push(sinal("\\text"));
      if (dentro) {
        saida.push({ tipo: "cru", s: dentro[1] });
        i++;
      }
      continue;
    }
    if (p.s === "^" && jeito.comLinhas) {
      // `f^{\prime}` volta a ser `f'`. A peça põe as linhas da derivada no começo do expoente.
      const a = argumento(l, i + 1);
      const dentro = a ? semPontas(a.dentro) : [];
      let linhas = 0;
      let j = 0;
      for (; j < dentro.length; j++) {
        const q = dentro[j];
        if (ehSinal(q, "\\prime")) linhas++;
        else if (ehSinal(q, "\\doubleprime")) linhas += 2;
        else if (!ehEspaco(q)) break;
      }
      if (a && linhas) {
        const resto = sair(dentro.slice(j), jeito);
        // Os sinais de derivada vêm antes do índice de baixo que a peça tenha escrito primeiro: `x_{1}'` se lê igual.
        saida.push(sinal("'".repeat(linhas)));
        if (resto.length) saida.push(sinal("^"), grupo(resto));
        i = a.fim - 1;
        continue;
      }
    }
    saida.push(p.s === "\\doubleprime" ? sinal("\\prime\\prime") : p);
  }
  return saida;
}

const celulaVazia = (c: readonly Pedaco[]): boolean => c.every((p) => ehEspaco(p) || (p.tipo === "grupo" && !p.dentro.length));

/** Uma matriz ou um sistema com uma célula sem nada. */
const temBrancas = (l: readonly Pedaco[]): boolean =>
  l.some((p) => (p.tipo === "grupo" ? temBrancas(p.dentro) : p.tipo === "ambiente" && !ALINHADOS.has(p.nome) && !CENTRADOS.has(p.nome) && p.linhas.some((x) => x.some((c) => vazia(c) || temBrancas(c)))));

/**
 * O código que a peça devolveu, como ele se guarda no trabalho. `original`: o de antes, que diz como a pessoa escrevia o que se
 * escreve de dois jeitos (a linha da derivada, `x'` ou `x^{\prime}`; a célula em branco ou `{}`).
 */
export const daPeca = (latex: string, original = "", d?: Disfarces): string => semMarcas(daPecaMarcado(latex, original, d), d?.atalhos);

/** O mesmo, e com a marca dos pares que a pessoa abriu pela tecla (pares.ts). */
export function daPecaMarcado(latex: string, original = "", d?: Disfarces): string {
  const comLinhas = !/\^\s*\{?\s*\\prime/.test(original) || original.includes("'");
  const antes = partir(original);
  return escrever(virgulasDaPeca(comChaves(semPontas(sair(partir(latex), { comLinhas, comBrancas: temBrancas(antes), d }))), temDecimalColada(antes)));
}

const QUANTAS_CHAVES: Readonly<Record<string, number>> = { "\\frac": 2, "\\dfrac": 2, "\\tfrac": 2, "\\cfrac": 2, "\\binom": 2, "\\dbinom": 2, "\\tbinom": 2, "\\sqrt": 1 };

/** A peça economiza as chaves (`\frac12`); quem lê o código espera `\frac{1}{2}`. */
function comChaves(l: readonly Pedaco[]): Pedaco[] {
  const saida: Pedaco[] = [];
  let faltam = 0;
  l.forEach((p, i) => {
    const q: Pedaco = p.tipo === "grupo" ? { ...p, dentro: comChaves(p.dentro) } : p.tipo === "ambiente" ? { ...p, linhas: p.linhas.map((c) => c.map(comChaves)) } : p;
    if (faltam && !ehEspaco(p)) {
      faltam--;
      return void saida.push(q.tipo === "grupo" ? q : grupo([q]));
    }
    // O grau da raiz (`\sqrt[3]{x}`) já vem com as chaves.
    if (p.tipo === "sinal" && QUANTAS_CHAVES[p.s] && !(p.s === "\\sqrt" && ehSinal(l[i + 1], "["))) faltam = QUANTAS_CHAVES[p.s];
    saida.push(q);
  });
  return saida;
}

/** Os pedaços de um texto como peças soltas: `\text{se $x$}` é `\text{se }x`, e dois pedaços no mesmo jeito são um. */
function semCostura(nos: readonly No[]): No[] {
  const saida: No[] = [];
  for (const n of nos)
    for (const p of n.tipo === "texto" ? n.pedacos : [n]) {
      if ("formula" in p) saida.push(...p.formula);
      else if ("espaco" in p) saida.push({ tipo: "espaco", em: p.espaco });
      else if ("texto" in p) {
        const antes = saida[saida.length - 1];
        const [a] = antes?.tipo === "texto" ? antes.pedacos : [];
        const junta = a && "texto" in a && !a.negrito === !p.negrito && !a.italico === !p.italico && a.letra === p.letra;
        if (!p.texto) continue;
        if (junta) saida[saida.length - 1] = { tipo: "texto", pedacos: [{ ...a, texto: a.texto + p.texto }] };
        else saida.push({ tipo: "texto", pedacos: [p] });
      } else saida.push(p);
    }
  return saida;
}

/** A lista sem o que não muda o desenho: chaves em volta de uma peça só, grupos vazios, a ordem dos índices. */
function nosIguais(costurados: readonly No[]): unknown[] {
  const nos = semCostura(costurados);
  return nos.flatMap((n, i) => {
    if (n.tipo === "grupo") {
      if (!n.nos.length) return [];
      if (i === nos.length - 1 && n.nos[0].tipo === "tamanho") return nosIguais(n.nos);
      const dentro = nosIguais(n.nos);
      if (n.nos.length === 1 && n.nos[0].tipo !== "sinal" && n.nos[0].tipo !== "tamanho") return dentro;
      if (grupoSemEfeito(n.nos)) return dentro;
      return [{ tipo: "grupo", nos: dentro }];
    }
    return [objetoIgual(n)];
  });
}

function objetoIgual(n: object): unknown {
  const no = n as No;
  // Um sinal (a barra, o ∞) não tem alfabeto; os algarismos e a grega maiúscula são retos nos dois jeitos.
  if (no.tipo === "letra" && no.sinal && no.letra !== "-" && no.alfabeto !== "italico") return objetoIgual({ ...no, alfabeto: "italico" });
  if (no.tipo === "numero" && no.alfabeto === "reto") return objetoIgual({ ...no, alfabeto: "italico" });
  if (no.tipo === "letra" && no.alfabeto === "reto" && /[Α-Ω]/.test(no.letra)) return objetoIgual({ ...no, alfabeto: "italico" });
  const saida: Record<string, unknown> = {};
  for (const chave of Object.keys(n).sort()) {
    const v = (n as Record<string, unknown>)[chave];
    saida[chave] = valorIgual(v);
  }
  if ((n as No).tipo === "indices" && Array.isArray(saida.base) && !saida.base.length) delete saida.base;
  // As colunas vazias do fim de uma conta ou de um sistema não se desenham.
  if ((n as No).tipo === "contas" || (n as No).tipo === "casos") saida.linhas = (saida.linhas as unknown[][][]).map(semFim);
  return saida;
}

const ehNo = (v: unknown): v is No => typeof v === "object" && v !== null && "tipo" in v;

function valorIgual(v: unknown): unknown {
  if (Array.isArray(v)) return v.length && v.every(ehNo) ? nosIguais(v) : v.map(valorIgual);
  if (ehNo(v)) {
    const l = nosIguais([v]);
    return l.length === 1 ? l[0] : l;
  }
  return typeof v === "object" && v !== null ? objetoIgual(v) : v;
}

function semFim(celulas: unknown[][]): unknown[][] {
  let fim = celulas.length;
  while (fim > 1 && !celulas[fim - 1].length) fim--;
  return celulas.slice(0, fim);
}

const comparavel = (f: FormulaLida): string =>
  JSON.stringify({
    // Com uma linha só, o alinhamento não se vê.
    alinhada: f.linhas.length > 1 && f.alinhada,
    linhas: f.linhas.map((l) => ({ celulas: semFim(l.celulas.map(nosIguais)), semNumero: !!l.semNumero })),
  });

/** As duas fórmulas se leem do mesmo jeito: a árvore do nosso leitor só difere no que não muda o desenho. */
export function mesmaFormula(a: string, b: string, atalhos: readonly Atalho[] = []): boolean {
  const la = lerCodigo(extenso(a, atalhos));
  const lb = lerCodigo(extenso(b, atalhos));
  if (!la.formula || !lb.formula) return !la.formula && !lb.formula && a.replace(/\s+/g, "") === b.replace(/\s+/g, "");
  return comparavel(la.formula) === comparavel(lb.formula);
}

/** O pedaço é um sinal de relação ("=", "≤", "→"): é nele que as linhas de uma conta se alinham. */
const ehRelacao = (p: Pedaco): boolean => {
  if (!ehSinal(p)) return false;
  if (p.s === "=" || p.s === "<" || p.s === ">") return true;
  const efeito = EFEITOS.get(p.s);
  return efeito?.faz === "sinal" && efeito.papel === "relacao";
};

/**
 * A fórmula de uma linha só transformada na primeira linha de uma conta (o Enter), já como a peça a entende. A conta se alinha na
 * primeira igualdade; sem nenhuma, no começo, e a linha seguinte começa ali. A linha nova traz o "=" e uma caixa.
 */
export function emConta(codigo: string, d?: Disfarces): string {
  const l = semPontas(partir(paraAPeca(codigo, d)));
  let fundo = 0;
  let onde = -1;
  let outra = -1;
  l.forEach((p, i) => {
    if (ehSinal(p, "\\left") || ehSinal(p, "\\mleft")) fundo++;
    else if (ehSinal(p, "\\right") || ehSinal(p, "\\mright")) fundo--;
    if (fundo || !ehRelacao(p)) return;
    if (onde < 0 && ehSinal(p, "=")) onde = i;
    if (outra < 0) outra = i;
  });
  const corte = onde >= 0 ? onde : outra;
  const primeira = corte > 0 ? `${escrever(semPontas(l.slice(0, corte)))}&${escrever(l.slice(corte))}` : `&${escrever(l)}`;
  return `\\begin{aligned}${primeira}\\\\&=\\placeholder{}\\end{aligned}`;
}

/** A conta que ficou com uma linha só volta a ser a fórmula de sempre. Devolve null se ela tem mais de uma linha, ou nenhuma. */
export function semConta(codigo: string): string | null {
  const l = semPontas(partir(codigo));
  const p = l[0];
  if (l.length !== 1 || p.tipo !== "ambiente" || (p.nome !== "aligned" && p.nome !== "gathered") || p.linhas.length !== 1) return null;
  return escrever(semPontas(p.linhas[0].flatMap(semPontas)));
}

/** O código com as linhas escritas uma embaixo da outra, para se ler (o painel "código LaTeX" e a cópia). Lê-se igual. */
export function comLinhasEmbaixo(codigo: string): string {
  const l = semPontas(partir(codigo));
  const p = l[0];
  if (l.length !== 1 || p.tipo !== "ambiente") return codigo;
  const linhas = p.linhas.map((celulas) => `  ${celulas.map((c) => escrever(semPontas(c))).join(" & ").trim()}`);
  return `\\begin{${p.nome}}${p.argumento}\n${linhas.join(" \\\\\n")}\n\\end{${p.nome}}`;
}

/** Os comandos e os ambientes que o código usa, um por vez que aparece ("\\frac", "\\begin{pmatrix}"): os "usados neste trabalho". */
export function comandosDoCodigo(codigo: string): string[] {
  const saida: string[] = [];
  const ver = (l: readonly Pedaco[]) => {
    for (const p of l) {
      if (p.tipo === "grupo") ver(p.dentro);
      else if (p.tipo === "ambiente") {
        saida.push(`\\begin{${p.nome}}`);
        p.linhas.forEach((celulas) => celulas.forEach(ver));
      } else if (p.tipo === "sinal" && p.s.length > 1 && p.s.startsWith("\\")) saida.push(p.s);
    }
  };
  ver(partir(semCifroes(codigo)));
  return saida;
}
