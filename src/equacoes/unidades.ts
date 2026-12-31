import type { No } from "./ler";

// As medidas (R27e-1): `\qty{9,81}{m/s^2}`, `\num{1,5e-3}`, `\unit{kg}` e `\ang{30}`, como no pacote siunitx do LaTeX.
//
// - O número sai como foi escrito: a vírgula ou o ponto não muda, e os milhares não se separam sozinhos.
// - A unidade sai em letra reta. Ela pode vir em sinais (`m/s^2`, `kJ.mol^{-1}`) ou em nomes (`\kilo\joule\per\mol`), e o nome só
//   vale aqui dentro: fora, `\bar` é a barra em cima.
// - Uma palavra desconhecida sai em letra reta, sem aviso: há áreas com unidades próprias.

/** O que o leitor empresta: ler um pedaço de fórmula, e parar com o erro no lugar certo. */
export interface Emprestado {
  formula: (codigo: string, onde: number, reto?: boolean) => No[];
  falhar: (motivo: string, onde: number) => never;
  descer: <T>(fazer: () => T) => T;
}

/** Os prefixos do SI, pelo nome do siunitx. */
const PREFIXOS: Readonly<Record<string, string>> = {
  quecto: "q", ronto: "r", yocto: "y", zepto: "z", atto: "a", femto: "f", pico: "p", nano: "n", micro: "µ", milli: "m", centi: "c", deci: "d", deca: "da", deka: "da", hecto: "h", kilo: "k", mega: "M", giga: "G", tera: "T", peta: "P", exa: "E", zetta: "Z", yotta: "Y", ronna: "R", quetta: "Q",
};
/** As unidades: as do SI, as aceitas com ele e as de uso comum. */
const UNIDADES: Readonly<Record<string, string>> = {
  ampere: "A", candela: "cd", kelvin: "K", kilogram: "kg", metre: "m", meter: "m", mole: "mol", mol: "mol", second: "s", gram: "g",
  becquerel: "Bq", degreeCelsius: "°C", celsius: "°C", coulomb: "C", farad: "F", gray: "Gy", hertz: "Hz", henry: "H", joule: "J", katal: "kat", lumen: "lm", lux: "lx", newton: "N", ohm: "Ω", pascal: "Pa", radian: "rad", siemens: "S", sievert: "Sv", steradian: "sr", tesla: "T", volt: "V", watt: "W", weber: "Wb",
  astronomicalunit: "au", bel: "B", dalton: "Da", day: "d", decibel: "dB", degree: "°", electronvolt: "eV", hectare: "ha", hour: "h", litre: "L", liter: "L", arcminute: "′", arcmin: "′", minute: "min", arcsecond: "″", arcsec: "″", neper: "Np", tonne: "t",
  percent: "%", bar: "bar", atomicmassunit: "u", atmosphere: "atm", atm: "atm", angstrom: "Å", calorie: "cal", mmHg: "mmHg", poise: "P", gauss: "G", revolution: "rev", rpm: "rpm", bit: "bit", byte: "B", molar: "M",
};
/** As abreviaturas do siunitx (`\kg`, `\eV`), que ele também aceita sem o prefixo. */
const ABREVIADAS: Readonly<Record<string, string>> = Object.fromEntries(
  "fg pg ng ug:µg mg g kg pm nm um:µm mm cm dm m km as fs ps ns us:µs ms s fmol pmol nmol umol:µmol mmol mol kmol pA nA uA:µA mA A kA ul:µl ml l hl uL:µL mL L hL mHz Hz kHz MHz GHz THz mN N kN MN Pa kPa MPa GPa mohm:mΩ kohm:kΩ Mohm:MΩ pV nV uV:µV mV V kV W nW uW:µW mW kW MW GW J uJ:µJ mJ kJ eV meV keV MeV GeV TeV kWh F fF pF nF uF:µF mF H fH pH nH uH:µH mH C nC mC uC:µC K dB T mT kcal"
    .split(" ")
    .map((x) => (x.includes(":") ? (x.split(":") as [string, string]) : [x, x])),
);
/** Os sinais que uma unidade usa e que também são comandos da matemática. */
const SINAIS: Readonly<Record<string, string>> = { Omega: "Ω", mu: "µ", circ: "°", degree: "°", textdegree: "°", textmu: "µ", AA: "Å" };
/** A unidade que encosta no número: 30°, 12′. */
const ENCOSTADAS = new Set(["°", "′", "″"]);

const tem = (lista: Readonly<Record<string, string>>, nome: string): boolean => Object.prototype.hasOwnProperty.call(lista, nome);
/** Um nome que vale dentro de uma unidade: ali, ele manda num atalho da pessoa com o mesmo nome (`\N` é o newton). */
export const ehNomeDeUnidade = (nome: string): boolean => temNomeDeUnidade(nome) || tem(ABREVIADAS, nome);
/** Os nomes por extenso (`\kilo`, `\metre`, `\per`), que nenhum atalho pode ter. As abreviaturas (`\N`, `\m`) pode. */
export const temNomeDeUnidade = (nome: string): boolean => tem(PREFIXOS, nome) || tem(UNIDADES, nome) || ["per", "squared", "cubed", "square", "cubic", "tothe", "raiseto"].includes(nome);

/** Como o nome de uma unidade se escreve em sinais: `\\kilo` é "k", `\\per` é "/". */
export const sinaisDoNome = (nome: string): string | undefined =>
  ({ per: "/", squared: "^2", cubed: "^3" })[nome] ?? (tem(PREFIXOS, nome) ? PREFIXOS[nome] : tem(UNIDADES, nome) ? UNIDADES[nome] : tem(ABREVIADAS, nome) ? ABREVIADAS[nome] : undefined);

const letra = (l: string): No => ({ tipo: "letra", letra: l, alfabeto: "reto" });
const marca = (l: string): No => ({ tipo: "letra", letra: l, alfabeto: "reto", sinal: true });
const numero = (n: string): No => ({ tipo: "numero", numero: n, alfabeto: "italico" });
const sinal = (s: string, papel: Extract<No, { tipo: "sinal" }>["papel"]): No => ({ tipo: "sinal", sinal: s, papel });
/** O espaço fino do LaTeX (`\,`). */
export const FINO: No = { tipo: "espaco", em: 3 / 18 };

const COMPARACOES: readonly (readonly [RegExp, string, "relacao"])[] = [
  [/^(?:<=|\\leq?(?![a-zA-Z])|≤)/, "≤", "relacao"],
  [/^(?:>=|\\geq?(?![a-zA-Z])|≥)/, "≥", "relacao"],
  [/^(?:<|\\lt(?![a-zA-Z]))/, "<", "relacao"],
  [/^(?:>|\\gt(?![a-zA-Z]))/, ">", "relacao"],
  [/^(?:\\approx(?![a-zA-Z])|≈)/, "≈", "relacao"],
  [/^(?:~|\\sim(?![a-zA-Z])|∼)/, "∼", "relacao"],
];
const MAIS_OU_MENOS = /^(?:\+-|\+\/-|±|\\pm(?![a-zA-Z]))\s*/;
/** Os algarismos, com a vírgula ou o ponto. Um espaço entre dois separa os milhares, como a pessoa escreveu. */
const ALGARISMOS = /^(?:\d(?:[\d.,]|\s(?=\d)|~(?=\d)|\\,\s?(?=\d))*|[.,]\d+)/;

/** Os algarismos em peças: o espaço de milhares que a pessoa escreveu vira o fino. */
const algarismos = (s: string): No[] => s.split(/\s|~|\\,\s?/).flatMap((p, i): No[] => (i ? [FINO, numero(p)] : [numero(p)]));

interface NumeroLido {
  nos: No[];
  /** Tem "±": com uma unidade ou uma potência de dez depois, vai entre parênteses. */
  faixa: boolean;
}

function lerNumero(codigo: string, onde: number, e: Emprestado): NumeroLido {
  let i = 0;
  const pular = () => {
    while (/\s/.test(codigo[i] ?? "")) i++;
  };
  const come = (r: RegExp): string | null => {
    const m = r.exec(codigo.slice(i));
    if (!m) return null;
    i += m[0].length;
    return m[0];
  };
  const naoEntendi = (): never => e.falhar(`o número não foi entendido: ${codigo.trim()}`, onde + i);
  const nos: No[] = [];
  pular();
  for (const [r, s, papel] of COMPARACOES)
    if (come(r)) {
      nos.push(sinal(s, papel));
      break;
    }
  pular();
  const sinalAntes = MAIS_OU_MENOS.test(codigo.slice(i)) ? (come(MAIS_OU_MENOS), "±") : come(/^(?:\\mp(?![a-zA-Z])|∓)/) ? "∓" : come(/^\+/) ? "+" : come(/^[-−]/) ? "−" : "";
  pular();
  const miolo: No[] = sinalAntes ? [sinal(sinalAntes, "conta")] : [];
  const mantissa = come(ALGARISMOS);
  if (mantissa) {
    // A pontuação no fim ("5,") não é do número.
    if (/[.,]$/.test(mantissa)) naoEntendi();
    miolo.push(...algarismos(mantissa));
    pular();
    const incerteza = come(/^\(\s*[\d.,]+\s*\)/);
    if (incerteza) miolo.push(sinal("(", "abre"), numero(incerteza.slice(1, -1).trim()), sinal(")", "fecha"));
  }
  pular();
  let faixa = false;
  while (mantissa && come(MAIS_OU_MENOS)) {
    faixa = true;
    const outra = come(ALGARISMOS) ?? naoEntendi();
    miolo.push(sinal("±", "conta"), ...algarismos(outra));
    pular();
  }
  const expoente = come(/^[eEdD]\s*[+\-−]?\s*\d+/);
  if (!mantissa && !expoente) naoEntendi();
  if (expoente) {
    const [, s, n] = /([+\-−]?)\s*(\d+)$/.exec(expoente) as RegExpExecArray;
    const potencia: No = { tipo: "indices", base: numero("10"), sobe: [...(s && s !== "+" ? [sinal("−", "conta")] : []), numero(n)] };
    const dentro = faixa ? [sinal("(", "abre"), ...miolo, sinal(")", "fecha")] : miolo;
    nos.push(...dentro, ...(mantissa ? [sinal("×", "conta")] : []), potencia);
    faixa = false;
  } else nos.push(...miolo);
  pular();
  if (i < codigo.length) naoEntendi();
  return { nos, faixa };
}

/** Uma unidade com a potência dela, e se está embaixo da barra. */
interface Parte {
  nos: No[];
  embaixo: boolean;
}

const elevado = (nos: No[], sobe: No[]): No[] => {
  const base = nos[nos.length - 1];
  if (!base) return [{ tipo: "indices", sobe }];
  return [...nos.slice(0, -1), base.tipo === "indices" && !base.sobe ? { ...base, sobe } : { tipo: "indices", base, sobe }];
};

/** O expoente escrito: "2", "-1", "1/2" ou o que estiver entre as chaves. */
const doExpoente = (s: string, onde: number, e: Emprestado): No[] => (/^\s*[-−]?\d+\s*$/.test(s) ? [...(/[-−]/.test(s) ? [sinal("−", "conta")] : []), numero(s.replace(/[^\d]/g, ""))] : e.formula(s, onde, true));
const DE_CIMA: Readonly<Record<string, string>> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

/** Onde fecha a chave que abre em `i`; -1 se não fecha. */
export function fimDaChave(s: string, i: number): number {
  let fundo = 0;
  for (let k = i; k < s.length; k++) {
    if (s[k] === "\\") k++;
    else if (s[k] === "{") fundo++;
    else if (s[k] === "}" && --fundo === 0) return k;
  }
  return -1;
}

/** A unidade, já em letra reta. `sozinha`: sem número antes, e a que só tem o de baixo da barra leva o 1. */
function lerUnidade(codigo: string, onde: number, e: Emprestado, sozinha: boolean): No[] {
  const partes: Parte[] = [];
  /** O que vai para dentro da peça em andamento, da escrita em sinais. */
  let solta: No[] = [];
  let i = 0;
  let prefixo = "";
  let potencia: No[] | null = null;
  let embaixo = false;
  /** O último pedaço veio de um nome: `\squared` e `^2` são dele. */
  let doNome = false;
  const fechar = () => {
    if (solta.length) partes.push({ nos: solta, embaixo: false });
    solta = [];
  };
  const argumento = (nome: string): { texto: string; onde: number } => {
    while (/\s/.test(codigo[i] ?? "")) i++;
    if (codigo[i] !== "{") {
      if (codigo[i] === undefined) e.falhar(`falta uma parte depois de ${nome}`, onde + i);
      // `^\\circ`, `^\\text{a}`: o comando inteiro, com o que é dele entre chaves.
      const texto = String.fromCodePoint(codigo.codePointAt(i) as number);
      let fim = i + (codigo[i] === "\\" ? (/^\\(?:[a-zA-Z]+|[^])?/.exec(codigo.slice(i)) as RegExpExecArray)[0].length : texto.length);
      while (codigo[i] === "\\" && codigo[fim] === "{" && fimDaChave(codigo, fim) > 0) fim = fimDaChave(codigo, fim) + 1;
      const r = { texto: codigo.slice(i, fim), onde: onde + i };
      i = fim;
      return r;
    }
    const fim = fimDaChave(codigo, i);
    if (fim < 0) e.falhar("uma chave { não fecha", onde + i);
    const r = { texto: codigo.slice(i + 1, fim), onde: onde + i + 1 };
    i = fim + 1;
    return r;
  };
  const elevar = (sobe: No[]) => {
    if (doNome && partes.length) partes[partes.length - 1].nos = elevado(partes[partes.length - 1].nos, sobe);
    else solta = elevado(solta, sobe);
  };
  while (i < codigo.length) {
    const c = String.fromCodePoint(codigo.codePointAt(i) as number);
    if (c === "\\") {
      const m = /^\\([a-zA-Z]+)\s*/.exec(codigo.slice(i));
      const aqui = i;
      if (!m) {
        // `\%`, `\,` e os outros de um sinal só.
        const s = codigo[i + 1] ?? "";
        i += 2;
        if (s === "," || s === " " || s === ";" || s === ":") {
          if (solta.length) solta.push(FINO);
        } else if (/[%#$&_]/.test(s)) {
          solta.push(marca(s));
          doNome = false;
        } else e.falhar(s ? `comando desconhecido numa unidade: \\${s}` : "há uma barra invertida no fim da unidade", onde + aqui);
        continue;
      }
      i += m[0].length;
      const nome = m[1];
      const unidade = tem(UNIDADES, nome) ? UNIDADES[nome] : tem(ABREVIADAS, nome) ? ABREVIADAS[nome] : undefined;
      if (nome === "per") {
        fechar();
        embaixo = true;
      } else if (tem(PREFIXOS, nome)) prefixo += PREFIXOS[nome];
      else if (nome === "square" || nome === "cubic") potencia = [numero(nome === "square" ? "2" : "3")];
      else if (nome === "raiseto") {
        const a = argumento("\\raiseto");
        potencia = doExpoente(a.texto, a.onde, e);
      } else if (nome === "squared" || nome === "cubed") elevar([numero(nome === "squared" ? "2" : "3")]);
      else if (nome === "tothe") {
        const a = argumento("\\tothe");
        elevar(doExpoente(a.texto, a.onde, e));
      } else if (nome === "degree" && /^[CF](?![\p{L}])/u.test(codigo.slice(i))) {
        // `\\degree C`: um grau Celsius, e não um grau e um coulomb.
        solta.push(marca("°"));
        doNome = false;
      } else if (unidade !== undefined) {
        // `\kilo m`: o prefixo em nome, com a unidade em letra, cai no caso de baixo.
        fechar();
        let nos: No[] = [...(prefixo + unidade)].map((l) => (/[\p{L}]/u.test(l) ? letra(l) : marca(l)));
        if (potencia) nos = elevado(nos, potencia);
        partes.push({ nos, embaixo });
        prefixo = "";
        potencia = null;
        embaixo = false;
        doNome = true;
      } else if (nome in SINAIS) {
        solta.push(/[°]/.test(SINAIS[nome]) ? marca(SINAIS[nome]) : letra(SINAIS[nome]));
        doNome = false;
      } else if (nome === "cdot" || nome === "times") {
        solta.push(sinal(nome === "cdot" ? "⋅" : "×", "conta"));
        doNome = false;
      } else {
        // Outro comando (`\text{…}`, `\mathrm{…}`, um atalho): o leitor de sempre diz o que é, com os argumentos dele.
        let fim = i;
        for (let k = i; codigo[k] === "{"; ) {
          const f = fimDaChave(codigo, k);
          if (f < 0) e.falhar("uma chave { não fecha", onde + k);
          fim = k = f + 1;
        }
        solta.push(...e.formula(codigo.slice(aqui, fim), onde + aqui, true));
        i = fim;
        doNome = false;
      }
      continue;
    }
    i += c.length;
    if (c === "^") {
      const m = /^[-−]?\d+/.exec(codigo.slice(i));
      if (m) {
        elevar(doExpoente(m[0], onde + i, e));
        i += m[0].length;
      } else {
        const a = argumento("^");
        // `^\\circ C`: o grau, escrito como quem faz a bolinha com um expoente.
        if (/^\\(?:circ|degree)$/.test(a.texto.trim())) {
          while (/\s/.test(codigo[i] ?? "")) i++;
          solta.push(marca("°"));
          doNome = false;
          continue;
        }
        elevar(doExpoente(a.texto, a.onde, e));
      }
      continue;
    }
    if (c === "_") {
      const a = argumento("_");
      const desce = e.formula(a.texto, a.onde, true);
      const onde2 = doNome && partes.length ? partes[partes.length - 1] : null;
      const nos = onde2 ? onde2.nos : solta;
      const base = nos.pop();
      nos.push(base?.tipo === "indices" && !base.desce ? { ...base, desce } : { tipo: "indices", ...(base ? { base } : {}), desce });
      continue;
    }
    if (DE_CIMA[c] !== undefined) {
      let s = DE_CIMA[c];
      while (DE_CIMA[codigo[i]] !== undefined) s += DE_CIMA[codigo[i++]];
      elevar(doExpoente(s, onde + i, e));
      continue;
    }
    if (c === "&") e.falhar("há um & dentro da unidade", onde + i - 1);
    if (c === "}") e.falhar("há uma chave } a mais", onde + i - 1);
    if (c === "{") {
      const fim = fimDaChave(codigo, i - 1);
      if (fim < 0) e.falhar("uma chave { não fecha", onde + i - 1);
      solta.push(...lerUnidade(codigo.slice(i, fim), onde + i, e, false));
      i = fim + 1;
      doNome = false;
      continue;
    }
    if (c === "$") {
      const fim = codigo.indexOf("$", i);
      if (fim < 0) e.falhar("um cifrão $ não fecha", onde + i - 1);
      solta.push(...e.formula(codigo.slice(i, fim), onde + i));
      i = fim + 1;
      doNome = false;
      continue;
    }
    if (/\s/.test(c) || c === "." || c === "~" || c === "·" || c === "⋅" || c === "*") {
      // O ponto e o espaço entre duas unidades são o mesmo: o espaço fino.
      if (c === "⋅" || c === "·" || c === "*") {
        if (doNome) fechar();
        solta.push(sinal("⋅", "conta"));
        doNome = false;
      } else if (solta.length && solta[solta.length - 1] !== FINO && codigo.slice(i).trim() && !/^\s*[/^)]/.test(codigo.slice(i)) && !barraNoFim(solta)) solta.push(FINO);
      continue;
    }
    if (doNome) {
      // Uma letra depois de um nome é outra unidade.
      fechar();
      doNome = false;
    }
    if (prefixo) {
      solta.push(...[...prefixo].map(letra));
      prefixo = "";
    }
    if (embaixo && !solta.length) {
      solta.push(marca("/"));
      embaixo = false;
    }
    solta.push(/\d/.test(c) ? { tipo: "numero", numero: c, alfabeto: "reto" } : c === "-" || c === "−" ? sinal("−", "conta") : c === "'" || c === "’" ? marca("′") : c === '"' || c === "”" ? marca("″") : c === "µ" || /\p{L}/u.test(c) ? letra(c === "μ" ? "µ" : c) : marca(c));
  }
  if (prefixo) solta.push(...[...prefixo].map(letra));
  fechar();
  const cima = partes.filter((p) => !p.embaixo);
  const baixo = partes.filter((p) => p.embaixo);
  const comEspaco = (l: Parte[]): No[] => l.flatMap((p, k) => (k && !ehBarra(p.nos[0]) && !ehBarra(l[k - 1].nos.at(-1)) ? [FINO, ...p.nos] : p.nos));
  if (!baixo.length) return comEspaco(cima);
  const denominador = comEspaco(baixo);
  return [...(cima.length ? comEspaco(cima) : sozinha ? [numero("1")] : []), marca("/"), ...(baixo.length > 1 ? [sinal("(", "abre"), ...denominador, sinal(")", "fecha")] : denominador)];
}

const ehBarra = (n: No | undefined): boolean => n?.tipo === "letra" && n.letra === "/";
/** Depois da barra, o espaço que a pessoa digitou não é uma multiplicação ("m / s"). */
const barraNoFim = (nos: readonly No[]): boolean => {
  const u = nos[nos.length - 1];
  return (u?.tipo === "letra" && (u.letra === "/" || u.letra === "(")) || (u?.tipo === "sinal" && u.papel !== "fecha");
};

/** A medida não se parte no fim da linha: tudo numa peça só. */
const inteira = (dentro: No[], falta = false): No => ({ tipo: "junto", dentro, ...(falta ? { falta: true } : {}) });

export const umNumero = (codigo: string, onde: number, e: Emprestado): No => (codigo.trim() ? inteira(lerNumero(codigo, onde, e).nos) : inteira([], true));

export const umaUnidade = (codigo: string, onde: number, e: Emprestado): No => (codigo.trim() ? inteira(lerUnidade(codigo, onde, e, true)) : inteira([], true));

export function umaMedida(n: { texto: string; onde: number }, u: { texto: string; onde: number }, e: Emprestado): No {
  const lido = n.texto.trim() ? lerNumero(n.texto, n.onde, e) : null;
  const unidade = u.texto.trim() ? lerUnidade(u.texto, u.onde, e, false) : [];
  const nos = !lido ? [] : lido.faixa && unidade.length ? [sinal("(", "abre"), ...lido.nos, sinal(")", "fecha")] : lido.nos;
  const primeiro = unidade[0]?.tipo === "indices" ? unidade[0].base : unidade[0];
  const segundo = unidade[1]?.tipo === "indices" ? unidade[1].base : unidade[1];
  const encosta = primeiro?.tipo === "letra" && ((ENCOSTADAS.has(primeiro.letra) && !(segundo?.tipo === "letra" && /^[CF]$/.test(segundo.letra))) || primeiro.letra === "/");
  return inteira([...nos, ...(nos.length && unidade.length && !encosta ? [FINO] : []), ...unidade], !lido || !unidade.length);
}

/** `\ang{12;34;56}`: graus, minutos e segundos, sem espaço. */
export function umAngulo(codigo: string, onde: number, e: Emprestado): No {
  if (!codigo.trim()) return inteira([], true);
  const partes = codigo.split(";");
  if (partes.length > 3) e.falhar(`o ângulo não foi entendido: ${codigo.trim()}`, onde);
  const nos: No[] = [];
  let ate = 0;
  partes.forEach((p, k) => {
    if (p.trim()) nos.push(...lerNumero(p, onde + ate, e).nos, marca(["°", "′", "″"][k]));
    ate += p.length + 1;
  });
  if (!nos.length) e.falhar(`o ângulo não foi entendido: ${codigo.trim()}`, onde);
  return inteira(nos);
}
