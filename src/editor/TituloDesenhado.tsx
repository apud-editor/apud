// O título como ele se lê numa linha da tela (R27e-3): a capa e as outras folhas, a lista de obras. A fórmula vem desenhada.

import { useEffect } from "react";
import { ehTexto, type TrechoDoTitulo } from "../documento/modelo";
import { carregarAPeca } from "../equacoes/peca";
import { codigoInteiro } from "../equacoes/ler";
import { FormulaDesenhada } from "./DesenhoDaFormula";

export function TituloDesenhado({ trechos }: { trechos: readonly TrechoDoTitulo[] }) {
  const temFormula = trechos.some((t) => !ehTexto(t));
  useEffect(() => {
    if (temFormula) void carregarAPeca();
  }, [temFormula]);
  return trechos.map((t, i) => {
    if (!ehTexto(t)) return <FormulaDesenhada key={i} codigo={codigoInteiro(t)} />;
    let no = <>{t.texto}</>;
    if (t.marcas?.includes("sobrescrito")) no = <sup>{no}</sup>;
    if (t.marcas?.includes("subscrito")) no = <sub>{no}</sub>;
    if (t.marcas?.includes("italico")) no = <em>{no}</em>;
    return <span key={i}>{no}</span>;
  });
}
