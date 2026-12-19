// A linha "Como entra no texto" (5c-2, escolha do Francisco, 02/12/2026): as
// quatro formas de uma citação de uma obra só, escritas com o nome da própria
// obra, como o "Suprimir autor" do Zotero:
//
//   (Silva, 2019) · Silva (2019) · João Pedro Silva (2019) · (2019)
//
// Na obra com o nome pelo qual a pessoa é conhecida (5g-2, escolha do
// Francisco, 06/12/2026), cinco: o nome conhecido e o nome do cadastro são dois
// botões, "Juliana Pavan (2025)" e "Juliana Martins Pavan (2025)".
//
// Fica na janelinha da citação e na janela de citar (no lugar da caixa "Autor
// no texto", que virou parte dela). Cada forma vem do motor (ou, num estilo
// importado, do processador): a linha mostra o que a norma escreve, sem a
// página; a página aparece na prévia "Na norma".

import { exemploDaForma, formaNaLinha, formasNoTexto, type FormaNoTexto } from "../citacoes/leve";
import { temNomeConhecido } from "../citacoes/nome-completo";
import type { Citacao, Referencia } from "../documento/modelo";
import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";

/** O nome de cada forma, para quem não vê a tela e enquanto a prévia não chega. */
export const NOME_DA_FORMA: Record<FormaNoTexto, string> = {
  parenteses: "Entre parênteses",
  sobrenome: "Autor no texto",
  "nome completo": "Nome completo no texto",
  "nome do cadastro": "Nome completo do cadastro no texto",
  "só o ano": "Só o ano (o nome você escreve na frase)",
};

/** O nome da forma para a obra: com o nome conhecido, o "nome completo" é o nome pelo qual a pessoa é conhecida (5g-2). */
export function nomeDaForma(forma: FormaNoTexto, obra: Referencia | undefined): string {
  return forma === "nome completo" && temNomeConhecido(obra) ? "Nome pelo qual é conhecida no texto" : NOME_DA_FORMA[forma];
}

function BotaoDaForma({ citacao, forma, nome, ativa, previa, aoEscolher }: { citacao: Citacao | null; forma: FormaNoTexto; nome: string; ativa: boolean; previa: PreviaDaCitacao; aoEscolher: () => void }) {
  const exemplo = citacao ? exemploDaForma(citacao, forma) : null;
  const montada = usePrevia(() => (exemplo ? previa(exemplo) : null), JSON.stringify(exemplo));
  return (
    <button type="button" className={ativa ? "on" : ""} aria-pressed={ativa} data-dica={nome} aria-label={nome} onClick={aoEscolher}>
      {montada?.pedacos.length ? <PedacosDaCitacao pedacos={montada.pedacos} /> : nome}
    </button>
  );
}

/**
 * A linha das formas. `citacao` é a citação de agora (uma obra só), para os
 * exemplos; sem ela (a obra ainda não foi escolhida), os botões mostram o nome
 * de cada forma. `obra` é a obra cadastrada, que diz se a linha tem os dois
 * botões do nome (5g-2).
 */
export function FormasDoAutor({
  id,
  rotulo,
  citacao,
  obra,
  atual,
  previa,
  aoEscolher,
}: {
  id: string;
  rotulo: string;
  citacao: Citacao | null;
  obra: Referencia | undefined;
  atual: FormaNoTexto;
  previa: PreviaDaCitacao;
  aoEscolher: (forma: FormaNoTexto) => void;
}) {
  const acesa = formaNaLinha(atual, obra);
  return (
    <div className="formas-do-autor">
      <p className="formas-rotulo" id={id}>
        {rotulo}
      </p>
      <div className="formas-opcoes" role="group" aria-labelledby={id}>
        {formasNoTexto(obra).map((f) => (
          <BotaoDaForma key={f} citacao={citacao} forma={f} nome={nomeDaForma(f, obra)} ativa={f === acesa} previa={previa} aoEscolher={() => aoEscolher(f)} />
        ))}
      </div>
    </div>
  );
}
