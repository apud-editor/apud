// O botão "Fonte da obra…" da barra da figura e da tabela (5e-5, ideia 27), com a janelinha dele.
//
// Duas etapas curtas: escolher a obra (a mesma busca e a mesma ordem do "@": as mais citadas
// primeiro) e, com ela escolhida, a página e a caixa "Adaptado de". "Pôr na fonte" acrescenta a
// citação ao fim da linha da fonte (as contas estão em fonte-da-ilustracao.ts). A obra continua
// ligada ao cadastro: muda com ele, entra na lista de referências e acompanha a norma.
// Enter escolhe e confirma, Esc fecha e volta para o texto.

import { useEffect, useMemo, useRef, useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { Referencia } from "../documento/modelo";
import { obrasDoArroba } from "../citacoes/rapida";
import { resumoDaReferencia, vezesDasObras } from "../referencias/lista";
import { citacoesDoEditor } from "./arroba";
import { acrescentarFonte, citacaoDaFonte } from "./fonte-da-ilustracao";

/** Quantas obras a janelinha mostra de uma vez; as outras aparecem ao digitar mais. */
export const MAXIMO_DE_OBRAS_NA_FONTE = 6;

interface Props {
  editor: EditorTipTap;
  /** Onde o bloco da figura ou da tabela começa. */
  posDoBloco: number;
  /** As obras cadastradas, lidas na hora de abrir. */
  lerReferencias: () => Referencia[];
  /** A citação entrou no texto (o Editor refaz a contagem das citações). */
  aoAcrescentar?: () => void;
  /** Começa aberta (só nos testes de tela). */
  abertoDeInicio?: boolean;
  /**
   * A janelinha sem o botão (17e-C): quem abre é um item do "⋯" da barra, e quem chama diz se está aberta e o que fazer
   * ao fechar.
   */
  controle?: { aberto: boolean; aoFechar: () => void };
  /** Começa com esta obra escolhida (só nos testes de tela). */
  escolhidaDeInicio?: Referencia;
}

export function FonteDaObra({ editor, posDoBloco, lerReferencias, aoAcrescentar, abertoDeInicio = false, escolhidaDeInicio, controle }: Props) {
  const [abertoPorDentro, setAbertoPorDentro] = useState(abertoDeInicio);
  const aberto = controle ? controle.aberto : abertoPorDentro;
  const setAberto = (v: boolean) => {
    if (!controle) setAbertoPorDentro(v);
    else if (!v) controle.aoFechar();
  };
  const [busca, setBusca] = useState("");
  const [escolhida, setEscolhida] = useState<Referencia | null>(escolhidaDeInicio ?? null);
  const [pagina, setPagina] = useState("");
  const [adaptado, setAdaptado] = useState(false);
  const caixa = useRef<HTMLSpanElement>(null);

  // As obras e a contagem das citações são lidas ao abrir (a janelinha começa do zero toda vez).
  const referencias = useMemo(() => (aberto ? lerReferencias() : []), [aberto, lerReferencias]);
  const vistas = useMemo(
    () => (aberto && !escolhida ? obrasDoArroba(referencias, busca, vezesDasObras(citacoesDoEditor(editor.state.doc))).slice(0, MAXIMO_DE_OBRAS_NA_FONTE) : []),
    [aberto, escolhida, referencias, busca, editor],
  );

  const fechar = (voltarAoTexto: boolean) => {
    setAberto(false);
    setBusca("");
    setEscolhida(null);
    setPagina("");
    setAdaptado(false);
    if (voltarAoTexto) editor.commands.focus();
  };

  // Fecha ao clicar fora, e com o Esc em qualquer lugar.
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) fechar(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      fechar(true);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, editor]);

  const poNaFonte = () => {
    if (!escolhida) return;
    const tr = acrescentarFonte(editor.state, posDoBloco, { citacao: citacaoDaFonte(escolhida.id, pagina), adaptado });
    if (tr) {
      editor.view.dispatch(tr);
      aoAcrescentar?.();
    }
    fechar(true);
  };

  const alternar = () => (aberto ? fechar(false) : setAberto(true));

  return (
    <span className={`fonte-da-obra ${controle ? "sem-botao" : ""}`} ref={caixa}>
      {!controle && (
        <button
          type="button"
          className={`btn ${aberto ? "on" : ""}`}
          aria-haspopup="dialog"
          aria-expanded={aberto}
          title="Escolher uma obra cadastrada para a fonte desta figura ou tabela. A citação acompanha a obra e entra na lista de referências."
          onMouseDown={(ev) => {
            ev.preventDefault();
            alternar();
          }}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              alternar();
            }
          }}
        >
          Fonte da obra…
        </button>
      )}
      {aberto && (
        <div className="menu-da-fonte" role="dialog" aria-label="Fonte da obra">
          {escolhida ? (
            <>
              <div className="fonte-escolhida">
                <span>
                  <b>{resumoDaReferencia(escolhida).autores}</b> ({resumoDaReferencia(escolhida).ano})
                  <br />
                  {resumoDaReferencia(escolhida).titulo}
                </span>
                <button type="button" className="mini" onClick={() => setEscolhida(null)}>
                  Trocar
                </button>
              </div>
              <label className="fonte-campo">
                <span className="fonte-rotulo">Página (opcional)</span>
                <input
                  type="text"
                  className="campo"
                  value={pagina}
                  placeholder="15"
                  autoFocus
                  aria-label="Página da obra, se a figura ou tabela está numa página só"
                  onChange={(ev) => setPagina(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") {
                      ev.preventDefault();
                      poNaFonte();
                    }
                  }}
                />
              </label>
              <label className="marcar-simples" title="Escreve “Adaptado de” antes da obra, para a figura ou tabela que você refez a partir da dela.">
                <input type="checkbox" checked={adaptado} onChange={(ev) => setAdaptado(ev.target.checked)} />
                Adaptado de
              </label>
              <div className="largura-acoes">
                <button type="button" className="btn" onClick={() => fechar(true)}>
                  Cancelar
                </button>
                <button type="button" className="btn primario" onClick={poNaFonte}>
                  Pôr na fonte
                </button>
              </div>
            </>
          ) : referencias.length === 0 ? (
            <p className="largura-dica">Nenhuma obra cadastrada ainda. Cadastre na gaveta de referências, e ela aparece aqui.</p>
          ) : (
            <>
              <label className="oculto" htmlFor="busca-da-fonte-da-obra">
                Buscar a obra por autor ou título
              </label>
              <input
                id="busca-da-fonte-da-obra"
                type="search"
                className="campo"
                value={busca}
                placeholder="Buscar por autor ou título"
                autoFocus
                onChange={(ev) => setBusca(ev.target.value)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" && vistas[0]) {
                    ev.preventDefault();
                    setEscolhida(vistas[0]);
                  }
                }}
              />
              {vistas.length === 0 ? (
                <p className="largura-dica">Nenhuma obra com essa busca.</p>
              ) : (
                <ul className="fonte-da-obra-lista">
                  {vistas.map((r) => {
                    const resumo = resumoDaReferencia(r);
                    return (
                      <li key={r.id}>
                        <button type="button" className="fonte-da-obra-escolha" onClick={() => setEscolhida(r)}>
                          <b>{resumo.autores}</b> ({resumo.ano})
                          <span className="dica-form">{resumo.titulo}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </span>
  );
}
