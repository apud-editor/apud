import { useEffect, type MutableRefObject } from "react";
import { documentoParaTypst } from "../conversor/typst";
import { motor } from "../conversor/motor";
import type { Documento } from "../documento/modelo";
import { soAsQueTalvezNaoCaibam } from "../equacoes/largas";
import type { NormaDoTrabalho } from "../modelos/norma";

/** A pausa de quem escreve antes de perguntar. A conta é leve, mas não precisa correr a cada letra. */
const PAUSA_MS = 1200;

interface Props {
  lerTexto: MutableRefObject<(() => Documento) | null>;
  lerNorma: MutableRefObject<() => NormaDoTrabalho>;
  /** Avisa quando o texto ou a norma mudam. */
  mudancas: EventTarget;
  /** Marca no texto as equações destes lugares. */
  marcar: (lugares: number[]) => void;
}

/** Marca no texto as equações que não cabem na linha da página (R27o-6, item 49), com a conta do motor do PDF. Só ele se carrega por causa disto, e só quando há uma equação comprida. */
export function useMarcarAsLargas({ lerTexto, lerNorma, mudancas, marcar }: Props): void {
  useEffect(() => {
    let ativo = true;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let ocupado = false;
    let deNovo = false;
    let ultima = "";
    const perguntar = async () => {
      if (ocupado) return void (deNovo = true);
      const doc = lerTexto.current?.();
      if (!doc) return;
      ocupado = true;
      try {
        const pedido = soAsQueTalvezNaoCaibam(doc);
        const typst = pedido ? documentoParaTypst(pedido.doc, lerNorma.current().modelo, {}) : "";
        // As mesmas equações, nos mesmos lugares e na mesma página: a resposta é a de antes.
        const pergunta = `${pedido?.lugares.join(",") ?? ""}\n${typst}`;
        if (pergunta !== ultima) {
          const { largas } = pedido ? await motor.pdfComAvisos(typst) : { largas: [] };
          if (ativo && !deNovo) {
            ultima = pergunta;
            marcar(largas.flatMap((i) => pedido?.lugares[i] ?? []));
          }
        }
      } catch {
        // Sem a resposta, só falta a marca: a exportação continua avisando.
      } finally {
        ocupado = false;
      }
      if (ativo && deNovo) {
        deNovo = false;
        void perguntar();
      }
    };
    const agendar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => void perguntar(), PAUSA_MS);
    };
    agendar();
    mudancas.addEventListener("mudou", agendar);
    return () => {
      ativo = false;
      clearTimeout(espera);
      mudancas.removeEventListener("mudou", agendar);
    };
  }, [lerTexto, lerNorma, mudancas, marcar]);
}
