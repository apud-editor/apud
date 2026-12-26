// A letra e o tamanho são duas escolhas (R22b). Até a revisão 37 da APA, o modelo os escolhia num par ("Georgia 11 pt"): o
// valor ficava preso ao atalho "fonte e tamanho", e o trabalho guardava a escolha com o nome do par. Aqui, o que foi gravado
// assim vira, ao abrir, dois valores soltos com a mesma letra e o mesmo tamanho. Nada na tela nem no PDF muda, e a versão dos
// arquivos não sobe: a forma de duas linhas é a que a ABNT sempre teve.

import { normalizar } from "../perfis/texto";
import { destinoDaEscolha } from "./ajustes";
import { atalho as definicaoDoAtalho } from "./elementos";
import { chaveDaEscolha } from "./excecoes";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido, Recusada, ValoresPorElemento } from "./tipos";

const PAR = "fonte e tamanho";
const DO_PAR: readonly string[] = ["fonte", "tamanho"];
/** De onde a APA tirava o par, até a revisão 37. */
const ORIGEM_DO_PAR = "APA 7 (Student Paper Setup Guide)";

/** O que um modelo (a cópia do trabalho ou um da pessoa) guarda e esta troca toca. */
interface Guardado {
  valores: ValoresPorElemento;
  atalhos: ValoresPorElemento;
  recusadas?: Recusada[];
}

/**
 * Os valores que uma escolha em par prendia ficam soltos e ajustáveis, como a norma agora os dá (com a situação de antes, o
 * trabalho que trocou a letra seria perguntado ao abrir). O mesmo nas mudanças que a pessoa recusou, para não perguntar de
 * novo. Um atalho que não é uma escolha ("margens: 2,5 cm") fica como está.
 */
export function semEscolhaEmPar<T extends Guardado>(m: T): T {
  const soltos = new Set<string>();
  const valores: ValoresPorElemento = new Map(
    [...m.valores].map(([elemento, props]) => [
      elemento,
      new Map(
        [...props].map(([nome, v]) => {
          const par = v.atalho ? m.atalhos.get(elemento)?.get(v.atalho) : undefined;
          // O par da letra sem o registro: a pessoa aceitou só metade de uma mudança do modelo. Sem o nome do par: um modelo
          // salvo de um trabalho que a tinha recusado, com o valor da APA fixo.
          const daApaSemOPar = !v.atalho && elemento === "texto" && DO_PAR.includes(nome) && v.situacao.tipo === "confirmada" && v.origem === ORIGEM_DO_PAR;
          if (par ? par.situacao.tipo !== "escolha" : v.atalho !== PAR && !daApaSemOPar) return [nome, v];
          soltos.add(`${elemento}/${nome}`);
          const { atalho: _atalho, ...solto } = v;
          return [nome, { ...solto, situacao: { tipo: "ajustavel" as const } }];
        }),
      ),
    ]),
  );
  if (!soltos.size) return m;
  const atalhos: ValoresPorElemento = new Map(
    [...m.atalhos].map(([elemento, props]) => [elemento, new Map([...props].filter(([, v]) => v.situacao.tipo !== "escolha"))] as const).filter(([, props]) => props.size),
  );
  // Um bloco que segue o texto (a citação longa) mostrava a situação do par: a recusa vale com a de antes e com a de agora,
  // porque não se sabe se o valor recusado vinha do texto. A que não servir sai na próxima mudança do modelo.
  const recusadas = m.recusadas?.flatMap((r) => {
    if (!("elemento" in r) || r.situacao.tipo !== "confirmada" || !DO_PAR.includes(r.propriedade)) return [r];
    const solta = { ...r, situacao: { tipo: "ajustavel" as const } };
    return soltos.has(`${r.elemento}/${r.propriedade}`) ? [solta] : [r, solta];
  });
  return { ...m, valores, atalhos, ...(recusadas ? { recusadas } : {}) };
}

/**
 * As escolhas de um trabalho num modelo, com o par "Texto › fonte e tamanho" em duas. A metade igual ao valor do modelo não é
 * uma escolha, e sai (`modelo`, quando se sabe qual é). Um par que não se lê fica como está: a conferência das escolhas avisa.
 */
export function semOParNasEscolhas(escolhas: Record<string, string>, modelo: ModeloResolvido | undefined): Record<string, string> {
  const doPar = (chave: string) => {
    const d = destinoDaEscolha(chave);
    return d?.elemento === "texto" && d.propriedade === PAR;
  };
  if (!Object.keys(escolhas).some(doPar)) return escolhas;
  const def = definicaoDoAtalho("texto", PAR)!;
  const soltas = new Set(Object.keys(escolhas).map(normalizar));
  return Object.fromEntries(
    Object.entries(escolhas).flatMap(([chave, valor]): Array<[string, string]> => {
      const lido = doPar(chave) ? def.tipo.ler(valor, PAR) : undefined;
      if (!lido?.ok) return [[chave, valor]];
      return def
        .expandir(lido.valor, lido.texto)
        .filter(([p, texto]) => !soltas.has(normalizar(chaveDaEscolha("texto", p))) && normalizar(modelo ? (valorEfetivo(modelo, "texto", p)?.texto ?? "") : "") !== normalizar(texto))
        .map(([p, texto]) => [chaveDaEscolha("texto", p), texto]);
    }),
  );
}
