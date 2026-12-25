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
//
// Duas formas que escrevem o mesmo texto (R19c: numa instituição sem sigla,
// "autor no texto" e "nome completo") viram um botão só, o da primeira.

import { exemploDaForma, formaNaLinha, formasNoTexto, type FormaNoTexto } from "../citacoes/leve";
import { useEffect, useMemo, useState } from "react";
import { temNomeConhecido } from "../citacoes/nome-completo";
import type { CitacaoMontada } from "../citacoes/motor";
import type { Citacao, Referencia } from "../documento/modelo";
import { PedacosDaCitacao, type PreviaDaCitacao } from "./previa-da-citacao";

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

type Montadas = Partial<Record<FormaNoTexto, CitacaoMontada | null>>;

/**
 * Os exemplos de todas as formas. Nos estilos importados chegam depois (do worker): até lá, cada botão fica com o que
 * tinha (pela forma, e não pela posição: a lista muda de tamanho de uma obra para outra), e `deAgora` é falso.
 */
function useExemplos(formas: readonly FormaNoTexto[], exemplos: (Citacao | null)[], previa: PreviaDaCitacao): { montadas: Montadas; deAgora: boolean } {
  const chave = JSON.stringify([formas, exemplos]);
  const pedido = useMemo(
    () => {
      const cada = exemplos.map((e) => {
        try {
          return e ? previa(e) : null;
        } catch {
          return null;
        }
      });
      const porForma = (lista: (CitacaoMontada | null)[]): Montadas => Object.fromEntries(formas.map((f, i) => [f, lista[i]]));
      return cada.some((c) => c instanceof Promise) ? Promise.all(cada.map((c) => Promise.resolve(c).catch(() => null))).then(porForma) : porForma(cada as (CitacaoMontada | null)[]);
    },
    // A chave diz quando a citação mudou.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chave],
  );
  const [chegou, setChegou] = useState<{ de: unknown; montadas: Montadas }>({ de: null, montadas: {} });
  useEffect(() => {
    if (!(pedido instanceof Promise)) return;
    let viva = true;
    void pedido.then((montadas) => viva && setChegou({ de: pedido, montadas }));
    return () => {
      viva = false;
    };
  }, [pedido]);
  return pedido instanceof Promise ? { montadas: chegou.montadas, deAgora: chegou.de === pedido } : { montadas: pedido, deAgora: true };
}

const textoDe = (m: CitacaoMontada | null | undefined) => (m?.pedacos.length ? m.pedacos.map((p) => p.texto).join("") : null);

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
  const formas = formasNoTexto(obra);
  const { montadas, deAgora } = useExemplos(
    formas,
    formas.map((f) => (citacao ? exemploDaForma(citacao, f) : null)),
    previa,
  );
  // O mesmo texto, um botão só: o da primeira forma que o escreve. Sem o texto (ainda não chegou), nada se junta.
  // Só se juntam botões com a prévia desta citação: a de antes é de outra.
  const textos = formas.map((f) => (deAgora ? textoDe(montadas[f]) : null));
  const ficam = formas.map((_, i) => i).filter((i) => !textos[i] || textos.indexOf(textos[i]) === i);
  // Se a forma da citação é uma das que saíram, acende a que ficou com o mesmo texto (a citação não muda).
  const daCitacao = formas.indexOf(formaNaLinha(atual, obra));
  const acesa = textos[daCitacao] ? textos.indexOf(textos[daCitacao]) : daCitacao;
  return (
    <div className="formas-do-autor">
      <p className="formas-rotulo" id={id}>
        {rotulo}
      </p>
      <div className="formas-opcoes" role="group" aria-labelledby={id}>
        {ficam.map((i) => {
          const f = formas[i];
          const nome = nomeDaForma(f, obra);
          const montada = montadas[f];
          return (
            <button key={f} type="button" className={i === acesa ? "on" : ""} aria-pressed={i === acesa} data-dica={nome} aria-label={nome} onClick={() => aoEscolher(f)}>
              {montada?.pedacos.length ? <PedacosDaCitacao pedacos={montada.pedacos} /> : nome}
            </button>
          );
        })}
      </div>
    </div>
  );
}
