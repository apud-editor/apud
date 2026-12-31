import { useSyncExternalStore } from "react";
import { linhasDoCodigo } from "../documento/equacao";
import { ehFormula, ehTexto, type Trecho } from "../documento/modelo";
import { aoCarregarAPeca, desenhoDoCodigo, pecaPronta } from "../equacoes/peca";
import { codigoInteiro } from "../equacoes/ler";
import { codigoEmTexto } from "../equacoes/texto";

/** O desenho pequeno de um código sem atalhos da pessoa: num botão, na busca, na lista do "#", na Estrutura. Sem a peça que desenha, a fórmula em texto. */
export function DesenhoDaFormula({ codigo }: { codigo: string }) {
  useSyncExternalStore(aoCarregarAPeca, pecaPronta);
  const html = desenhoDoCodigo(codigo, "amostra");
  // O HTML vem da MathLive, e só do que o nosso leitor entende (peca.ts).
  return html ? <span className="eq-amostra" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} /> : <span className="eq-amostra" aria-hidden="true">{codigoEmTexto(codigo)}</span>;
}

/** A fórmula desenhada, com o nome dela em texto para o leitor de tela. */
export function FormulaDesenhada({ codigo }: { codigo: string }) {
  return (
    <>
      <DesenhoDaFormula codigo={codigo} />
      <span className="ap-so-leitor">{codigoEmTexto(codigo)}</span>
    </>
  );
}

/** Uma equação numa linha de lista: a primeira linha dela, com "…" se há outras. */
export function EquacaoNumaLinha({ codigo }: { codigo: string }) {
  const linhas = linhasDoCodigo({ formula: codigo });
  // O `&` só alinha as linhas de uma conta: sozinha, a linha não o tem.
  const primeira = linhas[0].replace(/(^|[^\\])&/g, "$1");
  return (
    <>
      <FormulaDesenhada codigo={primeira} />
      {linhas.length > 1 ? " …" : null}
    </>
  );
}

/** Um texto curto (o título de uma seção) com as fórmulas dele desenhadas. As notas e as citações ficam de fora, como em `textoSimples`. */
export function TextoComFormulas({ trechos }: { trechos: readonly Trecho[] }) {
  return trechos.map((t, i) => (ehTexto(t) ? t.texto : ehFormula(t) ? <FormulaDesenhada key={i} codigo={codigoInteiro(t)} /> : null));
}
