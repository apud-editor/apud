// "Como no estilo" na tela (R14f): a linha mostra o que o estilo faz ("Abreviar com 3 autores ou mais"), e a frase desce para
// baixo do nome ("como no estilo da APA"). Quem lê o valor é citacoes/valor-do-estilo.ts, no worker da lista; aqui fica só o
// que a linha precisa: se a regra aceita a frase, o valor (quando chega) e o nome do estilo.
//
// Quem abre as telas das regras (o trabalho e o Editor de modelo, TelaDoTrabalho) põe a norma de agora no contexto. Sem ele,
// ou se o estilo não montar, a linha mostra a frase, como antes.

import { createContext, useContext, useEffect, useState } from "react";
import { motorDaLista } from "../citacoes/lista-no-worker";
import { ehDaForma, motivoNaTela } from "../citacoes/forma-na-tela";
import { valoresDoEstilo, valoresNoEstiloDoApud, type MotorDoEstilo, type ValoresDoEstilo, type ValorNoEstilo } from "../citacoes/valor-do-estilo";
import { tituloDoEstiloImportado } from "../modelos/galeria";
import type { NormaDoTrabalho } from "../modelos/norma";
import type { LinhaDoPainel } from "../modelos/painel";
import { COMO_NO_ESTILO } from "../modelos/valores";

export interface EstiloDaTela {
  lerNorma: () => NormaDoTrabalho;
  /** Quem monta as obras do valor; no programa, o worker. */
  motor?: MotorDoEstilo;
}
export const EstiloDaTelaContexto = createContext<EstiloDaTela | null>(null);

const noWorker: MotorDoEstilo = {
  montar: (csl, itens) => motorDaLista.montarSolto(csl, itens),
  citar: (csl, itens, chamadas, notas) => motorDaLista.citar(csl, itens, chamadas, false, notas),
};

/** As frases que deixam a regra com o estilo. */
const FRASES = [COMO_NO_ESTILO, "como o estilo manda"];
export const fraseDoEstilo = (l: Pick<LinhaDoPainel, "tipo" | "opcoes">): string | undefined => FRASES.find((f) => l.opcoes?.includes(f) || l.tipo.includes(`“${f}”`));

/** Os valores já lidos, por estilo (null: o estilo não montou). */
const lidos = new Map<string, ValoresDoEstilo | null>();
const lendo = new Map<string, Promise<void>>();
function ler(csl: string, motor: MotorDoEstilo): Promise<void> {
  const agora = lendo.get(csl);
  if (agora) return agora;
  const pedido = Promise.resolve()
    .then(() => valoresDoEstilo(csl, motor))
    .then(
      (v) => void lidos.set(csl, v),
      () => void lidos.set(csl, null),
    )
    .finally(() => lendo.delete(csl));
  lendo.set(csl, pedido);
  // Poucos estilos por sessão: guarda os últimos.
  while (lidos.size > 16) lidos.delete(lidos.keys().next().value!);
  return pedido;
}

/** O que a linha mostra quando a regra é do estilo. */
export interface ComoNoEstilo {
  /** O que o modelo guarda ("como no estilo"). Escolher a opção grava isto, como sempre. */
  frase: string;
  /** O valor no estilo; "lendo" enquanto não chega; undefined quando não deu para ler. */
  valor: ValorNoEstilo | "lendo" | undefined;
  /** "da APA", "da ABNT", "“Vancouver”". */
  nome: string;
}

export function nomeDoEstiloNaFrase(norma: NormaDoTrabalho): string {
  const titulo = tituloDoEstiloImportado(norma.modelo);
  if (titulo) return `“${titulo}”`;
  const arquivo = norma.perfil.regras.get("estilo csl")?.texto ?? "";
  return `da ${arquivo.replace(/\.csl$/, "").toUpperCase()}`;
}

export function useComoNoEstilo(l: LinhaDoPainel): ComoNoEstilo | null {
  const tela = useContext(EstiloDaTelaContexto);
  const frase = fraseDoEstilo(l);
  const [, setChegou] = useState(0);
  const norma = frase && tela ? tela.lerNorma() : null;
  const csl = norma?.cslDoEstilo;
  const motor = tela?.motor ?? noWorker;
  useEffect(() => {
    if (!csl || lidos.has(csl)) return;
    let vivo = true;
    void ler(csl, motor).then(() => vivo && setChegou((n) => n + 1));
    return () => {
      vivo = false;
    };
  }, [csl, motor]);
  if (!frase || !norma || !csl) return null;
  const valores = lidos.get(csl);
  const nome = nomeDoEstiloNaFrase(norma);
  if (valores === undefined) return { frase, valor: "lendo", nome };
  if (valores === null) return { frase, valor: undefined, nome };
  return { frase, valor: (norma.estiloImportado ? valores : valoresNoEstiloDoApud(valores, norma.perfil)).get(l.propriedade), nome };
}

/** Uma opção da forma da lista (R27o-5): por que o estilo não a deixa mudar, se não deixa. Null: a linha é de outra coisa. */
export function useFormaDaLista(l: LinhaDoPainel): { motivo?: string } | null {
  const tela = useContext(EstiloDaTelaContexto);
  if (l.todosEm !== "citacoes" || !ehDaForma(l.propriedade)) return null;
  const norma = tela?.lerNorma();
  if (!norma) return {};
  const prenomes = norma.perfil.regras.get("estilo, prenomes")?.texto;
  const porExtenso = (prenomes === COMO_NO_ESTILO ? lidos.get(norma.cslDoEstilo)?.get("estilo, prenomes")?.campo : prenomes) === "por extenso";
  const motivo = motivoNaTela(l.propriedade, norma, porExtenso);
  return motivo ? { motivo } : {};
}

/** O texto do campo quando o valor é a frase. */
export const valorDoEstiloNoCampo = (e: ComoNoEstilo): string => (e.valor === "lendo" ? "" : (e.valor?.campo ?? e.frase));

/** O nome da opção na lista aberta: "Com 3 autores ou mais (como no estilo)". */
export function opcaoDoEstilo(e: ComoNoEstilo): string {
  if (e.valor === "lendo" || !e.valor) return e.frase;
  const texto = e.valor.naLista ?? e.valor.campo;
  return `${texto[0].toLocaleUpperCase("pt-BR")}${texto.slice(1)} (como no estilo)`;
}
