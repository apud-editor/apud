// O que falta, em amarelo, na referência pronta do formulário da obra (R4b-6; R6j, M-53): o campo vazio que o modelo
// usaria entra na referência com o nome dele entre colchetes ("[revista]", "[páginas]"), num fundo amarelo-claro; embaixo
// da caixa, uma linha cinza diz o que falta ("Faltam: revista e páginas"). Ao preencher, some. Quais campos faltam é a
// conta da faixa amarela dos campos (a mesma de "faltam dados", src/referencias/faltam.ts).
//
// Como: o nome do campo vai para o esboço da obra entre dois caracteres de uso privado (U+E000 e U+E001), que o motor
// das referências deixa passar como texto; na tela, o pedaço entre eles vira a marca amarela.

import type { PedacoDaLista } from "../../citacoes/lista";
import type { ChaveDoCampo, Formulario } from "../../referencias/formulario";
import { listaDosDados } from "../../referencias/faltam";
import { PedacosDaLista } from "../ListaDeReferenciasNoTexto";

const ABRE = "\uE000";
const FECHA = "\uE001";

/** O formulário com o nome de cada campo que falta no lugar do valor vazio (só para montar a referência pronta). */
export function comAsFaltas(f: Formulario, faltando: ReadonlyArray<{ chave: ChaveDoCampo; rotulo: string }>): Formulario {
  if (faltando.length === 0) return f;
  const texto = { ...f.texto };
  for (const c of faltando) texto[c.chave] = `${ABRE}${c.rotulo.toLocaleLowerCase("pt-BR")}${FECHA}`;
  return { ...f, texto };
}

/** "Faltam: revista e páginas" (ou "Falta: revista"), ou nada. */
export function fraseDasFaltas(faltando: ReadonlyArray<{ rotulo: string }>): string | null {
  if (faltando.length === 0) return null;
  return `${faltando.length === 1 ? "Falta" : "Faltam"}: ${listaDosDados(faltando)}`;
}

/** "Ignorado: páginas" (ou "Ignorados: revista e páginas"), ou nada (R11b). */
export function fraseDosIgnorados(ignorados: ReadonlyArray<{ rotulo: string }>): string | null {
  if (ignorados.length === 0) return null;
  return `${ignorados.length === 1 ? "Ignorado" : "Ignorados"}: ${listaDosDados(ignorados)}`;
}

/** Os pedaços da referência, com os que faltam separados (marcados com `falta`). */
export function pedacosComFaltas(pedacos: readonly PedacoDaLista[]): Array<PedacoDaLista & { falta?: true }> {
  const saida: Array<PedacoDaLista & { falta?: true }> = [];
  let dentro = false;
  for (const p of pedacos) {
    if (p.formula !== undefined) {
      saida.push(p);
      continue;
    }
    // Um pedaço pode abrir uma falta e fechá-la em outro (o motor parte o texto pela forma: itálico, negrito).
    const partes = p.texto.split(/([\uE000\uE001])/);
    for (const parte of partes) {
      if (parte === ABRE) dentro = true;
      else if (parte === FECHA) dentro = false;
      else if (parte) saida.push({ ...p, texto: parte, ...(dentro ? { falta: true as const } : {}) });
    }
  }
  return saida;
}

/**
 * A referência pronta, com o que falta entre colchetes, em amarelo. Com `aoIrAoCampo`, cada trecho marcado é um botão que
 * leva ao campo daquele dado, com o foco nele (R9b, W18); recebe o nome do campo como aparece entre os colchetes.
 */
export function MarcaDaFalta({ pedacos, aoIrAoCampo }: { pedacos: readonly PedacoDaLista[]; aoIrAoCampo?: (nome: string) => void }) {
  const partes = pedacosComFaltas(pedacos);
  return (
    <>
      {partes.map((p, i) => {
        const { falta, ...pedaco } = p;
        if (!falta) return <PedacosDaLista key={i} pedacos={[pedaco]} />;
        return (
          <mark key={i} className="form-ref__falta">
            {aoIrAoCampo ? (
              <button type="button" className="form-ref__falta-ir" data-dica="Ir ao campo" onClick={() => aoIrAoCampo(pedaco.texto)}>
                [{pedaco.texto}]
              </button>
            ) : (
              <>[{pedaco.texto}]</>
            )}
          </mark>
        );
      })}
    </>
  );
}
