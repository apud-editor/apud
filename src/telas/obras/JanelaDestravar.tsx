// A janela "Destravar as obras" (R5a; ligada ao motor na R6j, pendência 12): só as obras que mudaram na Biblioteca desde
// que foram travadas. Em cada uma, o autor e o ano, o título, e cada campo que mudou com "Antes" e "Agora"; à direita,
// "Atualizar · Continuar travada". No pé, quantas obras não mudaram, "Cancelar" e "Destravar" (o botão principal, com o
// foco: destravar não é ação perigosa, R4b-4).

import { useId, useState } from "react";
import type { EscolhaAoDestravar } from "../../biblioteca/trava";
import { Botao } from "../../pecas/Botao";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Janela } from "../../pecas/Janela";
import type { LinhaDaObraQueMudou } from "../obras-mudaram";

interface Props {
  linhas: LinhaDaObraQueMudou[];
  /** Quantas das obras que vão ser destravadas não mudaram na Biblioteca. */
  outras: number;
  /** "Destravar as obras" (o trabalho inteiro) ou "Destravar a obra" (o cadeado de uma). */
  titulo?: string;
  aoCancelar: () => void;
  aoDestravar: (escolhas: Record<string, EscolhaAoDestravar>) => void;
}

/** A frase do pé: as que não mudaram. */
export function fraseDasOutras(outras: number): string | undefined {
  if (outras <= 0) return undefined;
  return outras === 1 ? "A outra obra não mudou na Biblioteca." : `As outras ${outras} obras não mudaram na Biblioteca.`;
}

export function JanelaDestravar({ linhas, outras, titulo = "Destravar as obras", aoCancelar, aoDestravar }: Props) {
  const idDaFrase = useId();
  const [escolhas, setEscolhas] = useState<Record<string, EscolhaAoDestravar>>(() => Object.fromEntries(linhas.map((l) => [l.obra, "atualizar" as const])));
  return (
    <Janela
      titulo={titulo}
      largura={680}
      aoFechar={aoCancelar}
      descritaPor={outras > 0 ? idDaFrase : undefined}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" data-foco-inicial onClick={() => aoDestravar(escolhas)}>
            Destravar
          </Botao>
        </>
      }
    >
      {outras > 0 ? (
        <p id={idDaFrase} className="ap-janela__consequencia">
          {fraseDasOutras(outras)}
        </p>
      ) : null}
      <ul className="ob-destravar" aria-label="Obras que mudaram na Biblioteca">
        {linhas.map((l) => (
          <li key={l.obra} className="ob-destravar__linha">
            <div className="ob-destravar__textos">
              <span className="ob-destravar__obra">
                <b>{l.titulo}</b> <span className="ob-destravar__nome">{l.nome}</span>
              </span>
              {l.mudancas.map((m) => (
                <span key={m.campo} className="ob-destravar__mudanca">
                  {m.rotulo}: <span className="ob-destravar__antes">Antes {m.antes || "vazio"}</span> · Agora {m.depois || "vazio"}
                </span>
              ))}
            </div>
            <EscolhaEntrePoucas
              rotulo={`${l.titulo}: o que fazer`}
              valor={escolhas[l.obra]}
              aoMudar={(v) => setEscolhas({ ...escolhas, [l.obra]: v })}
              opcoes={[
                { valor: "atualizar", rotulo: "Atualizar" },
                { valor: "continuar travada", rotulo: "Continuar travada" },
              ]}
            />
          </li>
        ))}
      </ul>
    </Janela>
  );
}
