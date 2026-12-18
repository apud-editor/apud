import { useId } from "react";
import type { DadosDoTrabalho } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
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
    <div className="mb" role="group" aria-label="Membros da banca examinadora">
      {membros.length === 0 && <p className="mb-vazio">Nenhum membro ainda. Ponha o orientador e os outros, na ordem em que devem sair.</p>}
      {membros.map((m, i) => {
        const nome = m.orientador ? "Orientador(a)" : `Membro ${i + 1}`;
        return (
          <fieldset key={i} className="mb-membro">
            <legend className="ap-so-leitor">{nome}</legend>
            <div className="mb-topo">
              <span className="mb-nome" aria-hidden="true">
                {nome}
              </span>
              <Botao variante="quieto" altura={24} aria-label={`Subir ${nome.toLowerCase()}`} disabled={i === 0} onClick={() => aoMudar(moverMembro(dados, i, "cima"))}>
                ↑
              </Botao>
              <Botao variante="quieto" altura={24} aria-label={`Descer ${nome.toLowerCase()}`} disabled={i === membros.length - 1} onClick={() => aoMudar(moverMembro(dados, i, "baixo"))}>
                ↓
              </Botao>
              <Botao
                variante="quieto"
                altura={24}
                aria-label={m.orientador ? "Tirar o orientador da banca" : `Tirar o membro ${i + 1}`}
                title={m.orientador ? "Tira só da banca: o nome continua no campo Orientador." : undefined}
                onClick={() => aoMudar(semMembro(dados, i))}
              >
                {m.orientador ? "Tirar da banca" : "Tirar"}
              </Botao>
            </div>
            <div className="mb-campos">
              {PARTES_DO_MEMBRO.map((parte, j) => {
                const id = `${base}-${i}-${parte}`;
                const { rotulo, exemplo } = ROTULO_DA_PARTE[parte];
                return (
                  <div key={parte} className={`mb-campo mb-campo--${parte}`}>
                    <label className="mb-rotulo" htmlFor={id}>
                      {rotulo}
                    </label>
                    <CampoDeTexto
                      id={id}
                      rotulo={rotulo}
                      value={m[parte]}
                      autoComplete="off"
                      autoFocus={!!focarAoAbrir && i === 0 && j === 0}
                      placeholder={parte === "funcao" && m.orientador ? funcaoDoOrientador || exemplo : exemplo}
                      onChange={(texto) => aoMudar(comParteDoMembro(dados, i, parte, texto))}
                    />
                    {parte === "nome" && m.orientador && <span className="mb-dica">É o nome do campo Orientador: escrever aqui muda lá.</span>}
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <div className="mb-botoes">
        <Botao altura={28} onClick={() => aoMudar(comMembroNovo(dados))}>
          + Membro
        </Botao>
        {!temOrientador && (
          <Botao altura={28} title="O nome vem do campo Orientador" onClick={() => aoMudar(comOrientadorNaBanca(dados))}>
            + Orientador
          </Botao>
        )}
      </div>
    </div>
  );
}
