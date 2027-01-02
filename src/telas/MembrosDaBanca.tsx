import { useEffect, useId, useRef } from "react";
import type { DadosDoTrabalho } from "../documento/modelo";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { comCoorientadorNaBanca, comMembroNovo, comOrientadorNaBanca, coorientadoresForaDaBanca, comParteDoMembro, haOrientadorNaBanca, membrosNaTela, moverMembro, PARTES_DO_MEMBRO, ROTULO_DA_PARTE, semMembro, type MembroNaTela } from "./banca";

interface Props {
  dados: DadosDoTrabalho;
  /** Escreve nos dados do trabalho (a banca e o campo Orientador são dados, como o autor). */
  aoMudar: (d: DadosDoTrabalho) => void;
  /** A função que o modelo dá ao orientador quando a pessoa não escreve outra: aparece em cinza no campo Função. */
  funcaoDoOrientador?: string;
  /** E a que ele dá ao coorientador (R27o-4). */
  funcaoDoCoorientador?: string;
  /** O primeiro campo pega o cursor ao abrir (a peça da folha de aprovação). */
  focarAoAbrir?: boolean;
  /** Em Configurações › Dados (R6m-1, polimento): os membros numa tabela, uma linha por pessoa (Nome, Titulação, Instituição, Função). Na Abertura, a lista de sempre. */
  emTabela?: boolean;
}

/**
 * Os membros da banca examinadora, um abaixo do outro, como na folha de
 * aprovação (etapa 3j-2; escolha do Francisco, 30/11/2026). É a mesma lista na
 * peça da folha e em Configurações › Dados: os dois escrevem nos mesmos dados.
 * O orientador é o membro que usa o nome do campo Orientador.
 */
export default function MembrosDaBanca({ dados, aoMudar, funcaoDoOrientador = "", funcaoDoCoorientador = "", focarAoAbrir, emTabela }: Props) {
  const base = useId();
  const membros = membrosNaTela(dados);
  const temOrientador = haOrientadorNaBanca(dados);
  // R27o-1: "+ Membro" e "+ Orientador" levam o cursor ao nome de quem entrou.
  const lista = useRef<HTMLDivElement>(null);
  const entrou = useRef<"membro" | "orientador" | number | null>(null);
  useEffect(() => {
    if (!entrou.current) return;
    const i = entrou.current === "membro" ? membros.length - 1 : membros.findIndex((m) => (entrou.current === "orientador" ? m.orientador : m.coorientador === entrou.current));
    entrou.current = null;
    lista.current?.querySelectorAll<HTMLInputElement>("input[data-nome]")[i]?.focus();
  }, [membros]);
  const porMembro = () => {
    entrou.current = "membro";
    aoMudar(comMembroNovo(dados));
  };
  const porOrientador = () => {
    entrou.current = "orientador";
    aoMudar(comOrientadorNaBanca(dados));
  };
  const [coorientador] = coorientadoresForaDaBanca(dados);
  const porCoorientador = () => {
    entrou.current = coorientador;
    aoMudar(comCoorientadorNaBanca(dados));
  };
  const nomeDe = (m: MembroNaTela, i: number) => (m.orientador ? "Orientador(a)" : m.coorientador ? "Coorientador(a)" : `Membro ${i + 1}`);
  const dicaDoNome = (m: MembroNaTela) => (m.orientador ? "É o nome do campo Orientador: escrever aqui muda lá." : m.coorientador ? "É o nome do campo Coorientador: escrever aqui muda lá." : undefined);
  const exemploDa = (parte: string, m: MembroNaTela, exemplo: string) => (parte !== "funcao" ? exemplo : (m.orientador ? funcaoDoOrientador : m.coorientador ? funcaoDoCoorientador : "") || exemplo);
  if (emTabela) {
    return (
      <div ref={lista} className="mb mb--tabela" role="group" aria-label="Membros da banca examinadora">
        {membros.length === 0 && <p className="mb-vazio">Nenhum membro ainda. Ponha o orientador e os outros, na ordem em que devem sair.</p>}
        {membros.length > 0 && (
          <div className="mb-linha mb-linha--cabeca" aria-hidden="true">
            {PARTES_DO_MEMBRO.map((parte) => (
              <span key={parte} className={`mb-coluna mb-coluna--${parte}`}>
                {ROTULO_DA_PARTE[parte].rotulo}
              </span>
            ))}
            <span className="mb-acoes" />
          </div>
        )}
        {membros.map((m, i) => {
          const nome = nomeDe(m, i);
          return (
            <div key={i} className="mb-linha" role="group" aria-label={nome}>
              {PARTES_DO_MEMBRO.map((parte) => {
                const { rotulo, exemplo } = ROTULO_DA_PARTE[parte];
                return (
                  <span key={parte} className={`mb-coluna mb-coluna--${parte}`}>
                    <CampoDeTexto
                      rotulo={rotulo}
                      value={m[parte]}
                      autoComplete="off"
                      {...(parte === "nome" ? { spellCheck: false, "data-nome": "" } : {})}
                      data-dica={parte === "nome" ? dicaDoNome(m) : undefined}
                      placeholder={exemploDa(parte, m, exemplo)}
                      onChange={(texto) => aoMudar(comParteDoMembro(dados, i, parte, texto))}
                    />
                  </span>
                );
              })}
              <span className="mb-acoes">
                <BotaoDeIcone nome={`Subir ${nome.toLowerCase()}`} icone="subir" altura={28} data-mover="cima" disabled={i === 0} onClick={() => aoMudar(moverMembro(dados, i, "cima"))} />
                <BotaoDeIcone nome={`Descer ${nome.toLowerCase()}`} icone="descer" altura={28} data-mover="baixo" disabled={i === membros.length - 1} onClick={() => aoMudar(moverMembro(dados, i, "baixo"))} />
                <BotaoDeIcone
                  nome={m.orientador ? "Tirar o orientador da banca (o nome continua no campo Orientador)" : m.coorientador ? "Tirar o coorientador da banca (o nome continua no campo Coorientador)" : `Tirar o membro ${i + 1}`}
                  icone="fechar"
                  altura={28}
                  perigoso
                  onClick={() => aoMudar(semMembro(dados, i))}
                />
              </span>
            </div>
          );
        })}
        <div className="mb-botoes">
          <Botao variante="quieto" altura={28} data-parada="" onClick={porMembro}>
            + Membro
          </Botao>
          {!temOrientador && (
            <Botao variante="quieto" altura={28} data-dica="O nome vem do campo Orientador" data-parada="" onClick={porOrientador}>
              + Orientador
            </Botao>
          )}
          {!!coorientador && (
            <Botao variante="quieto" altura={28} data-dica="O nome vem do campo Coorientador" data-parada="" onClick={porCoorientador}>
              + Coorientador
            </Botao>
          )}
        </div>
      </div>
    );
  }
  return (
    <div ref={lista} className="mb" role="group" aria-label="Membros da banca examinadora">
      {membros.length === 0 && <p className="mb-vazio">Nenhum membro ainda. Ponha o orientador e os outros, na ordem em que devem sair.</p>}
      {membros.map((m, i) => {
        const nome = nomeDe(m, i);
        return (
          <fieldset key={i} className="mb-membro">
            <legend className="ap-so-leitor">{nome}</legend>
            <div className="mb-topo">
              <span className="mb-nome" aria-hidden="true">
                {nome}
              </span>
              <Botao variante="quieto" altura={24} aria-label={`Subir ${nome.toLowerCase()}`} data-mover="cima" disabled={i === 0} onClick={() => aoMudar(moverMembro(dados, i, "cima"))}>
                ↑
              </Botao>
              <Botao variante="quieto" altura={24} aria-label={`Descer ${nome.toLowerCase()}`} data-mover="baixo" disabled={i === membros.length - 1} onClick={() => aoMudar(moverMembro(dados, i, "baixo"))}>
                ↓
              </Botao>
              <BotaoDeIcone
                nome={m.orientador ? "Tirar o orientador da banca" : m.coorientador ? "Tirar o coorientador da banca" : `Tirar o membro ${i + 1}`}
                data-dica={m.orientador || m.coorientador ? `Tira só da banca: o nome continua no campo ${m.orientador ? "Orientador" : "Coorientador"}.` : undefined}
                icone="fechar"
                altura={24}
                perigoso
                onClick={() => aoMudar(semMembro(dados, i))}
              />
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
                      {...(parte === "nome" ? { spellCheck: false, "data-nome": "" } : {})}
                      autoFocus={!!focarAoAbrir && i === 0 && j === 0}
                      placeholder={exemploDa(parte, m, exemplo)}
                      onChange={(texto) => aoMudar(comParteDoMembro(dados, i, parte, texto))}
                    />
                    {parte === "nome" && dicaDoNome(m) && <span className="mb-dica">{dicaDoNome(m)}</span>}
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <div className="mb-botoes">
        <Botao altura={28} data-parada="" onClick={porMembro}>
          + Membro
        </Botao>
        {!temOrientador && (
          <Botao altura={28} data-dica="O nome vem do campo Orientador" data-parada="" onClick={porOrientador}>
            + Orientador
          </Botao>
        )}
        {!!coorientador && (
          <Botao altura={28} data-dica="O nome vem do campo Coorientador" data-parada="" onClick={porCoorientador}>
            + Coorientador
          </Botao>
        )}
      </div>
    </div>
  );
}
