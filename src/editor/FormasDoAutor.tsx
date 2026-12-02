// A linha "Como entra no texto" (5c-2, escolha do Francisco, 02/12/2026): as
// quatro formas de uma citação de uma obra só, escritas com o nome da própria
// obra, como o "Suprimir autor" do Zotero:
//
//   (Silva, 2019) · Silva (2019) · João Pedro Silva (2019) · (2019)
//
// Fica na janelinha da citação e na janela de citar (no lugar da caixa "Autor
// no texto", que virou parte dela). Cada forma vem do motor (ou, num estilo
// importado, do processador): a linha mostra o que a norma escreve, sem a
// página; a página aparece na prévia "Na norma".

import { exemploDaForma, FORMAS_NO_TEXTO, type FormaNoTexto } from "../citacoes/leve";
import type { Citacao } from "../documento/modelo";
import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";

/** O nome de cada forma, para quem não vê a tela e enquanto a prévia não chega. */
export const NOME_DA_FORMA: Record<FormaNoTexto, string> = {
  parenteses: "Entre parênteses",
  sobrenome: "Autor no texto",
  "nome completo": "Nome completo no texto",
  "só o ano": "Só o ano (o nome você escreve na frase)",
};

function BotaoDaForma({ citacao, forma, ativa, previa, aoEscolher }: { citacao: Citacao | null; forma: FormaNoTexto; ativa: boolean; previa: PreviaDaCitacao; aoEscolher: () => void }) {
  const exemplo = citacao ? exemploDaForma(citacao, forma) : null;
  const montada = usePrevia(() => (exemplo ? previa(exemplo) : null), JSON.stringify(exemplo));
  return (
    <button type="button" className={ativa ? "on" : ""} aria-pressed={ativa} title={NOME_DA_FORMA[forma]} aria-label={NOME_DA_FORMA[forma]} onClick={aoEscolher}>
      {montada ? <PedacosDaCitacao pedacos={montada.pedacos} /> : NOME_DA_FORMA[forma]}
    </button>
  );
}

/**
 * A linha das formas. `citacao` é a citação de agora (uma obra só), para os
 * exemplos; sem ela (a obra ainda não foi escolhida), os botões mostram o nome
 * de cada forma.
 */
export function FormasDoAutor({
  id,
  rotulo,
  citacao,
  atual,
  previa,
  aoEscolher,
}: {
  id: string;
  rotulo: string;
  citacao: Citacao | null;
  atual: FormaNoTexto;
  previa: PreviaDaCitacao;
  aoEscolher: (forma: FormaNoTexto) => void;
}) {
  return (
    <div className="formas-do-autor">
      <p className="formas-rotulo" id={id}>
        {rotulo}
      </p>
      <div className="formas-opcoes" role="group" aria-labelledby={id}>
        {FORMAS_NO_TEXTO.map((f) => (
          <BotaoDaForma key={f} citacao={citacao} forma={f} ativa={f === atual} previa={previa} aoEscolher={() => aoEscolher(f)} />
        ))}
      </div>
    </div>
  );
}
