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
// Na lei, na jurisprudência e na norma técnica (5g-3), também os nomes da obra:
// o completo, o curto e o popular, "Lei nº 13.840 (Brasil, 2019)". Nenhum botão
// repete o texto de outro (escolha do Francisco, 06/12/2026): o que daria o
// mesmo texto de um anterior some (na lei, o "Nome completo no texto", que dá
// "Brasil (2019)"; na APA, o curto, igual ao "Autor no texto"), e acende o
// primeiro com o mesmo texto da forma da citação.
//
// Fica na janelinha da citação e na janela de citar (no lugar da caixa "Autor
// no texto", que virou parte dela). Cada forma vem do motor (ou, num estilo
// importado, do processador): a linha mostra o que a norma escreve, sem a
// página; a página aparece na prévia "Na norma".

import { exemploDaForma, formaNaLinha, formasNoTexto, type FormaNoTexto } from "../citacoes/leve";
import { pedacosComoTexto, type CitacaoMontada } from "../citacoes/motor";
import { temNomeConhecido } from "../citacoes/nome-completo";
import type { Citacao, Referencia } from "../documento/modelo";
import { PedacosDaCitacao, usePrevias, type PreviaDaCitacao } from "./previa-da-citacao";

/** O nome de cada forma, para quem não vê a tela e enquanto a prévia não chega. */
export const NOME_DA_FORMA: Record<FormaNoTexto, string> = {
  parenteses: "Entre parênteses",
  sobrenome: "Autor no texto",
  "nome completo": "Nome completo no texto",
  "nome do cadastro": "Nome completo do cadastro no texto",
  "só o ano": "Só o ano (o nome você escreve na frase)",
  "nome da obra": "Nome completo da obra no texto",
  "nome curto da obra": "Nome curto da obra no texto",
  "nome popular da obra": "Nome pelo qual a obra é conhecida no texto",
};

/** A obra pelos olhos de quem cita: "a lei", "a decisão", "a norma". */
const A_OBRA: Partial<Record<string, string>> = { lei: "lei", jurisprudencia: "decisão", "norma-tecnica": "norma" };

/**
 * O nome da forma para a obra: com o nome conhecido, o "nome completo" é o nome pelo qual a pessoa é
 * conhecida (5g-2); na lei, na jurisprudência e na norma técnica, os nomes dizem de quê (5g-3).
 */
export function nomeDaForma(forma: FormaNoTexto, obra: Referencia | undefined): string {
  if (forma === "nome completo" && temNomeConhecido(obra)) return "Nome pelo qual é conhecida no texto";
  const qual = obra ? A_OBRA[obra.tipo] : undefined;
  if (qual && forma === "nome da obra") return `Nome completo da ${qual} no texto`;
  if (qual && forma === "nome curto da obra") return `Nome curto da ${qual} no texto`;
  if (qual && forma === "nome popular da obra") return `Nome pelo qual a ${qual} é conhecida no texto`;
  return NOME_DA_FORMA[forma];
}

/**
 * Os botões que ficam e o aceso: sem as prévias de todos, todos, com o aceso de
 * sempre; com elas, o que repete o texto de um anterior some, e acende o
 * primeiro com o mesmo texto da forma da citação.
 */
export function botoesSemRepetir(formas: readonly FormaNoTexto[], textos: Array<string | null> | null, acesa: FormaNoTexto): { formas: FormaNoTexto[]; acesa: FormaNoTexto } {
  if (!textos || textos.some((t) => t === null)) return { formas: [...formas], acesa };
  const ficam = formas.filter((_, i) => textos.indexOf(textos[i]) === i);
  const i = formas.indexOf(acesa);
  const igual = i >= 0 ? formas[textos.indexOf(textos[i])] : acesa;
  return { formas: ficam, acesa: igual };
}

function BotaoDaForma({ nome, ativa, montada, aoEscolher }: { nome: string; ativa: boolean; montada: CitacaoMontada | null; aoEscolher: () => void }) {
  return (
    <button type="button" className={ativa ? "on" : ""} aria-pressed={ativa} title={nome} aria-label={nome} onClick={aoEscolher}>
      {montada ? <PedacosDaCitacao pedacos={montada.pedacos} /> : nome}
    </button>
  );
}

/**
 * A linha das formas. `citacao` é a citação de agora (uma obra só), para os
 * exemplos; sem ela (a obra ainda não foi escolhida), os botões mostram o nome
 * de cada forma. `obra` é a obra cadastrada, que diz se a linha tem os dois
 * botões do nome (5g-2) e os nomes da obra (5g-3).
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
  const todas = formasNoTexto(obra);
  const exemplos = todas.map((f) => (citacao ? exemploDaForma(citacao, f) : null));
  const montadas = usePrevias(() => exemplos.map((e) => (e ? previa(e) : null)), JSON.stringify(exemplos));
  const textos = montadas ? montadas.map((m) => (m ? pedacosComoTexto(m.pedacos) : null)) : null;
  const { formas, acesa } = botoesSemRepetir(todas, textos, formaNaLinha(atual, obra));
  return (
    <div className="formas-do-autor">
      <p className="formas-rotulo" id={id}>
        {rotulo}
      </p>
      <div className="formas-opcoes" role="group" aria-labelledby={id}>
        {formas.map((f) => (
          <BotaoDaForma key={f} nome={nomeDaForma(f, obra)} ativa={f === acesa} montada={montadas?.[todas.indexOf(f)] ?? null} aoEscolher={() => aoEscolher(f)} />
        ))}
      </div>
    </div>
  );
}
