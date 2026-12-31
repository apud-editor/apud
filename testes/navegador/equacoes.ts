// A página do teste das equações (equacoes.test.ts): o campo da fórmula, sozinho.
import * as campo from "../../src/equacoes/campo";
import type { Atalho } from "../../src/equacoes/atalhos";
import * as catalogo from "../../src/equacoes/catalogo";
import * as idaEVolta from "../../src/equacoes/ida-e-volta";
import * as ler from "../../src/equacoes/ler";
import { carregarAPeca, desenhoDoCodigo as desenhoDaFormula } from "../../src/equacoes/peca";
import { comandoCompleto, gruposDaBusca } from "../../src/equacoes/procurar";

const w = window as unknown as Record<string, unknown>;
const A = { ...campo, ...catalogo, ...idaEVolta, ...ler };
const peca = await carregarAPeca();
let K: campo.CampoDaFormula | undefined;
const lugar = document.getElementById("a") as HTMLElement;

w.A = A;
/** Os atalhos da pessoa: o teste os troca em `w.atalhos`. */
const NENHUM: Atalho[] = [];
w.atalhos = NENHUM;
const atalhos = () => w.atalhos as Atalho[];
w.mesma = (a: string, b: string) => A.mesmaFormula(a, b, atalhos());
w.abrir = (codigo: string, naFrase = false) => {
  K?.destruir();
  lugar.innerHTML = "";
  const saiu: string[] = (w.saiu = []);
  let onde: unknown;
  K = new A.CampoDaFormula(peca, lugar, {
    codigo,
    naFrase,
    aoMudar: () => {},
    aoSair: (para) => void saiu.push(`sair ${para}`),
    aoDesfazer: () => void saiu.push("desfazer"),
    aoRefazer: () => void saiu.push("refazer"),
    aoPedirABusca: () => {
      saiu.push("busca");
      naBusca = "\\";
    },
    aoMover: (l) => (w.onde = onde = l),
    aoRecusar: () => void saiu.push("recusa"),
    atalhos,
    aoAbrirAFechada: (f) => void saiu.push(`abrir ${f.antes}[${f.peca}]${f.depois}`),
  });
  void onde;
  w.K = K;
  K.focar("fim");
};

/** O que está escrito na busca que o `\\` abre. */
let naBusca: string | null = null;
const apagarUma = (k: campo.CampoDaFormula) => (k as unknown as { apagar(para: number, palavra: boolean): void }).apagar(-1, false);
/** O código digitado letra por letra, sem parar, como quem escreve em LaTeX: a busca abre no `\\` e fecha com o comando completo. */
w.emLatex = (codigo: string, naFrase = false, errando = false): string => {
  (w.abrir as (c: string, f: boolean) => void)("", naFrase);
  const k = K as campo.CampoDaFormula;
  naBusca = null;
  for (const c of `${codigo} `) {
    if (naBusca === null) {
      k.digitar(c);
      // Uma letra errada e o Backspace, depois de cada sinal.
      if (errando && naBusca === null && c !== " ") (k.digitar("k"), apagarUma(k));
      continue;
    }
    naBusca += c;
    const o = comandoCompleto(naBusca);
    if (!o) continue;
    naBusca = null;
    if (o.faz === "comando") k.comando(o.comando, o.modelo, o.depois);
    else if (o.faz === "inserir") k.inserir(o.modelo);
    else if (o.faz === "colar") k.colar(o.codigo);
    else if (o.faz === "abrir") k.abrirNoLatex(o.abre, o.fecha, o.depois);
    else if (o.faz === "fechar") k.fecharNoLatex(o.texto, o.depois);
    else k.linhaNoLatex();
  }
  return naBusca === null ? k.codigo() : `${k.codigo()} [na busca: ${naBusca}]`;
};

/** Cada item do catálogo como uma fórmula inteira, com letras nas caixas. */
w.doCatalogo = A.CATALOGO.map((i) => {
  let n = 0;
  const m = (i.modelo ?? i.comando).replace(/#\?/g, () => "xyzwuv"[n++ % 6]);
  const { faz } = i.efeito;
  if (i.efeito.faz === "medida" && i.efeito.qual !== "unidade") return m.replace("{x}", "{5}");
  if (faz === "tamanhoDoSinal") return `${m}(`;
  if (faz === "limites") return `\\sum${m}_a^b`;
  if (faz === "alfabetoAteOFim" || faz === "tamanho" || faz === "espaco" || faz === "negar") return `a${m} =b`;
  if (faz === "ignorar") return `a${m}{q}`;
  if (faz === "filete") return "\\begin{array}{c}a\\\\\\hline b\\end{array}";
  return m;
});

/** As fórmulas que o desenho (o da fórmula fechada, o da busca) não sabe fazer. */
w.malDesenhadas = (codigos: string[]): string[] =>
  codigos.filter((c) => {
    const html = desenhoDaFormula(c);
    return !html || /ML__error/.test(html);
  });
w.desenho = desenhoDaFormula;
/** Quanto o desenho fechado é mais alto que a mesma fórmula, aberta agora. */
w.maisAltaFechada = (codigo: string, naFrase: boolean): number => {
  const d = document.createElement("span");
  d.innerHTML = desenhoDaFormula(codigo, naFrase ? "frase" : "linha") ?? "";
  d.style.fontSize = getComputedStyle((K as campo.CampoDaFormula).campo).fontSize;
  document.body.append(d);
  const alto = (e?: Element | null) => e?.querySelector?.(".ML__latex")?.getBoundingClientRect().height ?? NaN;
  const quanto = alto(d) - (K?.campo.shadowRoot?.querySelector(".ML__latex")?.getBoundingClientRect().height ?? NaN);
  d.remove();
  return quanto;
};
w.daBusca = gruposDaBusca().flatMap((g) => g.itens.map((i) => i.amostra));

/**
 * Abre a fórmula, escreve uma letra em cada lugar do cursor, apaga-a e compara a árvore do nosso leitor com a de antes. As teclas
 * são as de verdade para o campo (o `keydown` e o `beforeinput`), mas dadas aqui dentro: são milhares.
 */
w.idaEVolta = (codigo: string): string[] => {
  const ruins: string[] = [];
  (w.abrir as (c: string) => void)(codigo);
  const k = K as campo.CampoDaFormula;
  if (k.codigo() !== codigo) ruins.push(`só de abrir: ${k.codigo()}`);
  if (!k.fiel) return [...ruins, "não é fiel"];
  const fosso = k.campo.shadowRoot?.querySelector("[part=keyboard-sink]") as HTMLElement;
  const ate = k.campo.lastOffset;
  const passo = Math.max(1, Math.floor(ate / 12));
  for (let i = 0; i <= ate; i += passo) {
    k.campo.position = i;
    fosso.dispatchEvent(new InputEvent("beforeinput", { data: "q", inputType: "insertText", bubbles: true, composed: true, cancelable: true }));
    const com = k.codigo();
    fosso.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", code: "Backspace", bubbles: true, composed: true, cancelable: true }));
    if (com === codigo) ruins.push(`em ${i} a letra não entrou`);
    if (!A.mesmaFormula(codigo, k.codigo(), atalhos())) {
      ruins.push(`em ${i}, com a letra: ${com} | depois: ${k.codigo()}`);
      break;
    }
  }
  return ruins;
};
w.pronto = true;
