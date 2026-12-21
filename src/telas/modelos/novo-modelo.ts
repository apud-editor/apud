// A conta da janela "Novo modelo…" (R11a, de volta por decisão do Francisco em 21/12/2026; antes, partes 4b-1, 4b-4 e
// 14b-2): as bases na ordem, as formas de "Como citar" de cada base e o modelo que se grava. A tela é
// JanelaDoNovoModelo.tsx.

import { comEstiloImportado, modeloAPartirDe } from "../../modelos/arquivo-de-modelo";
import type { ModeloDaPessoa } from "../../modelos/da-pessoa";
import { NOME_DO_EM_BRANCO, type Modelo, type ModeloResolvido } from "../../modelos/tipos";
import type { EstiloDoModelo } from "../../citacoes/estilo-importado";
import { comoCitar, comoCitarNoEditor, modeloComComoCitar } from "../../referencias/como-citar";
import type { EstiloEscolhido } from "../estilo-da-revista";

/** A opção "O de uma revista", que toda base tem (e a única do Em branco). */
export const DA_REVISTA = "revista";
/** "O da base", numa base da pessoa sem formas para escolher. */
export const DA_BASE = "base";

export const ERRO_SEM_ESTILO = "Escolha o estilo da revista: procure pelo nome dela ou importe o arquivo .csl que ela mandou.";

export const ehEmBranco = (b: ModeloResolvido) => b.identificacao.nome === NOME_DO_EM_BRANCO;

/**
 * As bases da janela, na ordem: os modelos do Apud (ABNT e APA), o Em branco e os modelos da pessoa que abrem, pelo
 * nome (em ordem alfabética).
 */
export function basesDoNovoModelo(doApud: ModeloResolvido[], emBranco: ModeloResolvido | undefined, daPessoa: ModeloDaPessoa[]): ModeloResolvido[] {
  const daPessoaQueAbrem = daPessoa
    .flatMap((m) => (m.resolvido ? [m.resolvido] : []))
    .sort((a, b) => a.identificacao.nome.localeCompare(b.identificacao.nome, "pt-BR", { sensitivity: "base" }));
  return [...doApud, ...(emBranco ? [emBranco] : []), ...daPessoaQueAbrem];
}

/** Uma forma de "Como citar" da janela. */
export interface FormaDaJanela {
  id: string;
  rotulo: string;
}

/**
 * As formas de "Como citar" de uma base: as dela (`comoCitar`) e, no fim, "O de uma revista". No Em branco, só a da
 * revista; numa base sem formas para escolher, "O da base" e "O de uma revista". `padrao` é a que a base usa.
 */
export function formasDaBase(base: ModeloResolvido): { formas: FormaDaJanela[]; padrao: string } {
  const revista = { id: DA_REVISTA, rotulo: "O de uma revista" };
  if (ehEmBranco(base)) return { formas: [revista], padrao: DA_REVISTA };
  const como = comoCitar(base);
  if (!como) return { formas: [{ id: DA_BASE, rotulo: "O da base" }, revista], padrao: DA_BASE };
  return { formas: [...como.opcoes.map((o) => ({ id: o.id, rotulo: o.rotulo })), revista], padrao: como.padrao };
}

/** A forma que fica marcada ao trocar a base: a mesma, se a base nova a tem; senão, o padrão da base nova. */
export function formaNaBaseNova(forma: string, base: ModeloResolvido): string {
  const { formas, padrao } = formasDaBase(base);
  return formas.some((f) => f.id === forma) ? forma : padrao;
}

/**
 * O modelo que a janela grava: vem da base, com o estilo da revista (se a forma é a da revista) ou com a forma de citar
 * escolhida, que só se grava quando difere da que a base usa. Devolve a frase do erro, se não dá para criar.
 */
export function modeloNovo(nome: string, base: ModeloResolvido, forma: string, estilo: EstiloEscolhido | null, estilos: readonly EstiloDoModelo[]): Modelo | string {
  const novo = modeloAPartirDe(base, nome.trim().replace(/\s+/g, " "));
  if (forma === DA_REVISTA) return estilo ? comEstiloImportado(novo, estilo.estilo) : ERRO_SEM_ESTILO;
  const { padrao } = formasDaBase(base);
  if (forma === padrao || forma === DA_BASE) return novo;
  const como = comoCitarNoEditor(base, base);
  if (!como) return novo;
  const r = modeloComComoCitar(base, novo, como, forma, estilos);
  return r.ok ? r.modelo : r.erro;
}
