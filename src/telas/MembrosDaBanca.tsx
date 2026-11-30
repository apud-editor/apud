import { useId } from "react";
import type { DadosDoTrabalho } from "../documento/modelo";
import { comMembroNovo, comOrientadorNaBanca, comParteDoMembro, haOrientadorNaBanca, membrosNaTela, moverMembro, PARTES_DO_MEMBRO, ROTULO_DA_PARTE, semMembro } from "./banca";

interface Props {
  dados: DadosDoTrabalho;
  /** Escreve nos dados do trabalho (a banca e o campo Orientador são dados, como o autor). */
  aoMudar: (d: DadosDoTrabalho) => void;
  /** A função que o modelo dá ao orientador quando a pessoa não escreve outra: aparece em cinza no campo Função. */
  funcaoDoOrientador?: string;
  /** O primeiro campo pega o cursor ao abrir (a peça da folha de aprovação). */
  focarAoAbrir?: boolean;
}

/**
 * Os membros da banca examinadora, um abaixo do outro, como na folha de
 * aprovação (etapa 3j-2; escolha do Francisco, 30/11/2026). É a mesma lista na
 * peça da folha e em Configurações › Dados: os dois escrevem nos mesmos dados.
 * O orientador é o membro que usa o nome do campo Orientador.
 */
export default function MembrosDaBanca({ dados, aoMudar, funcaoDoOrientador = "", focarAoAbrir }: Props) {
  const base = useId();
  const membros = membrosNaTela(dados);
  const temOrientador = haOrientadorNaBanca(dados);
  return (
    <div className="ab-banca" role="group" aria-label="Membros da banca examinadora">
      {membros.length === 0 && <p className="dica ab-banca-vazia">Nenhum membro ainda. Ponha o orientador e os outros, na ordem em que devem sair.</p>}
      {membros.map((m, i) => {
        const nome = m.orientador ? "Orientador(a)" : `Membro ${i + 1}`;
        return (
          <fieldset key={i} className="ab-membro">
            <legend>{nome}</legend>
            <div className="ab-membro-campos">
              {PARTES_DO_MEMBRO.map((parte, j) => {
                const id = `${base}-${i}-${parte}`;
                const { rotulo, exemplo } = ROTULO_DA_PARTE[parte];
                return (
                  <label key={parte} className={`ab-membro-campo ${parte}`} htmlFor={id}>
                    <span className="ab-parte-rotulo">{rotulo}</span>
                    <input
                      id={id}
                      value={m[parte]}
                      autoComplete="off"
                      autoFocus={!!focarAoAbrir && i === 0 && j === 0}
                      placeholder={parte === "funcao" && m.orientador ? funcaoDoOrientador || exemplo : exemplo}
                      onChange={(e) => aoMudar(comParteDoMembro(dados, i, parte, e.target.value))}
                    />
                    {parte === "nome" && m.orientador && <span className="dica ab-parte-dica">É o nome do campo Orientador: escrever aqui muda lá.</span>}
                  </label>
                );
              })}
            </div>
            <div className="ab-membro-botoes">
              <button type="button" className="mini" aria-label={`Subir ${nome.toLowerCase()}`} disabled={i === 0} onClick={() => aoMudar(moverMembro(dados, i, "cima"))}>
                ↑
              </button>
              <button type="button" className="mini" aria-label={`Descer ${nome.toLowerCase()}`} disabled={i === membros.length - 1} onClick={() => aoMudar(moverMembro(dados, i, "baixo"))}>
                ↓
              </button>
              <button
                type="button"
                className="mini"
                aria-label={m.orientador ? "Tirar o orientador da banca" : `Tirar o membro ${i + 1}`}
                title={m.orientador ? "Tira só da banca: o nome continua no campo Orientador." : undefined}
                onClick={() => aoMudar(semMembro(dados, i))}
              >
                {m.orientador ? "Tirar da banca" : "Tirar"}
              </button>
            </div>
          </fieldset>
        );
      })}
      <div className="ab-banca-botoes">
        <button type="button" className="btn" onClick={() => aoMudar(comMembroNovo(dados))}>
          + Membro
        </button>
        {!temOrientador && (
          <button type="button" className="btn" title="O nome vem do campo Orientador" onClick={() => aoMudar(comOrientadorNaBanca(dados))}>
            + Orientador
          </button>
        )}
      </div>
    </div>
  );
}
