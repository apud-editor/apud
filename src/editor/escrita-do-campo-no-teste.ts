// Só para os testes (R6n-1): o que a barra escrevia quando a pessoa escolhia um valor num campo, "só este" ou "todos". O
// programa só usa o "todos" da letra (`escritaDaLetra`); o tamanho e a entrelinha escrevem por `src/modelos/alcance.ts`.
// Os testes de PDF e de desfazer seguem escrevendo pelos dois caminhos antigos, para provar o mesmo que provavam.

import type { ModeloResolvido } from "../modelos/tipos";
import type { CampoDoBloco } from "./campos-da-barra";
import { escritaDaFonteDoTrabalho, escritaDoTamanhoDoTrabalho, type Escrita } from "./janelinha";

export type Escopo = "todos" | "este";

export function escritaDoCampo(modelo: ModeloResolvido, campo: CampoDoBloco, escopo: Escopo, escrito: string): { elemento: string; escrita: Escrita } {
  if (escopo === "este") return { elemento: campo.elementoDoBloco, escrita: [[campo.propriedade, escrito]] };
  if (campo.id === "letra") return { elemento: "texto", escrita: escritaDaFonteDoTrabalho(modelo, escrito) };
  if (campo.id === "tamanho" && campo.elementoDeTodos === "texto") return { elemento: "texto", escrita: escritaDoTamanhoDoTrabalho(modelo, escrito) };
  return { elemento: campo.elementoDeTodos, escrita: [[campo.propriedade, escrito]] };
}
