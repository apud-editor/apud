// "O modelo mudou" (R6k, M-67): a janelinha que a marca do cabeçalho abre. O modelo de onde o trabalho veio ganhou mudanças que
// mexem no PDF, e a pessoa decide uma a uma: "Manter" deixa como está, "Atualizar" aceita o valor novo. Vale na hora, sem
// "OK"; o aviso que sai a cada escolha traz o "Desfazer". No pé, "Manter tudo" e "Atualizar tudo". O que mudou e o que
// cada linha diz vem de `o-modelo-mudou.ts` (a conta é de `modelos/mudou.ts`).

import type { RefObject } from "react";
import { Botao } from "../../pecas/Botao";
import { Janelinha } from "../../pecas/Janelinha";
import type { ModeloMudou } from "../../modelos/mudou";
import { frasePorQuantidade, linhasDoModeloMudou } from "../o-modelo-mudou";

export type DecisaoDaMudanca = "manter" | "atualizar";

interface Props {
  /** O nome do modelo de agora ("APA"). */
  nomeDoModelo: string;
  mudou: ModeloMudou;
  /** O que a pessoa já escolheu em cada linha (pelo número da linha). */
  decisoes: Readonly<Record<number, DecisaoDaMudanca>>;
  aoDecidir: (linha: number, decisao: DecisaoDaMudanca) => void;
  aoDecidirTudo: (decisao: DecisaoDaMudanca) => void;
  /** A marca do cabeçalho: a janelinha abre embaixo dela. */
  ancora: RefObject<HTMLElement | null>;
  aoFechar: () => void;
}

export default function JanelinhaDoModeloMudou({ nomeDoModelo, mudou, decisoes, aoDecidir, aoDecidirTudo, ancora, aoFechar }: Props) {
  const linhas = linhasDoModeloMudou(mudou);
  return (
    <Janelinha nome={`O modelo ${nomeDoModelo} mudou`} titulo={`O modelo ${nomeDoModelo} mudou`} apoio={frasePorQuantidade(linhas.length)} ancora={ancora} largura={468} aoFechar={aoFechar}>
      <div className="mm">
        <div className="mm-linhas" role="list">
          {linhas.map((l, i) => (
            <div key={l.chaves.join("|")} className="mm-linha" role="listitem" data-dica={l.escolhas.join(" ") || undefined}>
              <div className="mm-textos">
                <span className="mm-lugar">{l.titulo.replace(/ › /g, " · ")}</span>
                {l.valores.map((v, k) => (
                  <span key={k} className="mm-valor">
                    {v.rotulo ? `${v.rotulo}: ` : ""}
                    {v.antes} → <strong>{v.depois}</strong>
                  </span>
                ))}
              </div>
              <Botao variante="quieto" altura={28} aria-label={`Manter ${l.titulo.replace(/ › /g, " · ")}`} data-escolhida={decisoes[i] === "manter" ? "" : undefined} onClick={() => aoDecidir(i, "manter")}>
                Manter
              </Botao>
              <Botao altura={28} aria-label={`Atualizar ${l.titulo.replace(/ › /g, " · ")}`} data-escolhida={decisoes[i] === "atualizar" ? "" : undefined} onClick={() => aoDecidir(i, "atualizar")}>
                Atualizar
              </Botao>
            </div>
          ))}
        </div>
        <div className="mm-pe">
          <Botao altura={28} onClick={() => aoDecidirTudo("manter")}>
            Manter tudo
          </Botao>
          <Botao altura={28} variante="principal" onClick={() => aoDecidirTudo("atualizar")}>
            Atualizar tudo
          </Botao>
        </div>
      </div>
    </Janelinha>
  );
}
