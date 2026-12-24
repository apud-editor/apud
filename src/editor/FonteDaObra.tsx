// O botão "Fonte da obra…" da barra da figura e da tabela (5e-5, ideia 27), com a janelinha dele.
//
// Duas etapas curtas: escolher a obra (a mesma busca e a mesma ordem do "@": as mais citadas
// primeiro) e, com ela escolhida, a página e a caixa "Adaptado de". "Pôr na fonte" acrescenta a
// citação ao fim da linha da fonte (as contas estão em fonte-da-ilustracao.ts). A obra continua
// ligada ao cadastro: muda com ele, entra na lista de referências e acompanha a norma.
// Enter escolhe e confirma, Esc fecha e volta para o texto.

import { CampoDeBusca } from "../pecas/CampoDeBusca";
import { useMemo, useState } from "react";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import type { Ancora } from "../pecas/useFlutuar";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { Referencia } from "../documento/modelo";
import { obrasDoArroba } from "../citacoes/rapida";
import { resumoDaReferencia, vezesDasObras } from "../referencias/lista";
import { citacoesDoEditor } from "./arroba";
import { voltarAoTexto } from "./voltar-ao-texto";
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
  /** "Cadastrar uma obra", quando o trabalho não tem nenhuma (o mesmo botão da janela Citar; R14c). */
  aoCadastrar?: () => void;
  /** Fecha a janelinha (com `voltarAoTexto`, o cursor volta para o texto). */
  aoFechar: (voltarAoTexto: boolean) => void;
  /** Começa com esta obra escolhida (só nos testes de tela). */
  escolhidaDeInicio?: Referencia;
}

/** O miolo da janelinha: a busca da obra e, com ela escolhida, a página e "Adaptado de". */
export function ConteudoDaFonte({ editor, posDoBloco, lerReferencias, aoAcrescentar, aoCadastrar, aoFechar, escolhidaDeInicio }: Props) {
  const [busca, setBusca] = useState("");
  const [escolhida, setEscolhida] = useState<Referencia | null>(escolhidaDeInicio ?? null);
  const [pagina, setPagina] = useState("");
  const [adaptado, setAdaptado] = useState(false);

  // As obras e a contagem das citações são lidas ao abrir (a janelinha começa do zero toda vez).
  const referencias = useMemo(() => lerReferencias(), [lerReferencias]);
  const vistas = useMemo(
    () => (!escolhida ? obrasDoArroba(referencias, busca, vezesDasObras(citacoesDoEditor(editor.state.doc))).slice(0, MAXIMO_DE_OBRAS_NA_FONTE) : []),
    [escolhida, referencias, busca, editor],
  );

  const poNaFonte = () => {
    if (!escolhida) return;
    const tr = acrescentarFonte(editor.state, posDoBloco, { citacao: citacaoDaFonte(escolhida.id, pagina), adaptado });
    if (tr) {
      editor.view.dispatch(tr);
      aoAcrescentar?.();
    }
    aoFechar(true);
  };

  if (escolhida) {
    const r = resumoDaReferencia(escolhida);
    return (
      <div className="fo-fonte">
        <div className="fo-fonte__escolhida">
          <span>
            <b>{r.autores}</b> ({r.ano})
            <span className="fo-fonte__titulo">{r.titulo}</span>
          </span>
          <Botao variante="quieto" altura={24} onClick={() => setEscolhida(null)}>
            Trocar
          </Botao>
        </div>
        <label className="fo-fonte__linha">
          <span className="fo-fonte__nome">Página (opcional)</span>
          <CampoDeTexto
            rotulo="Página da obra, se a figura ou tabela está numa página só"
            value={pagina}
            placeholder="15"
            data-foco-inicial=""
            onChange={setPagina}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                poNaFonte();
              }
            }}
          />
        </label>
        <Interruptor ligado={adaptado} aoMudar={setAdaptado} data-dica="Escreve “Adaptado de” antes da obra, para a figura ou tabela que você refez a partir da dela.">
          Adaptado de
        </Interruptor>
        <div className="fo-fonte__acoes">
          <Botao onClick={() => aoFechar(true)}>Cancelar</Botao>
          <Botao variante="principal" onClick={poNaFonte}>
            Pôr na fonte
          </Botao>
        </div>
      </div>
    );
  }
  if (referencias.length === 0)
    return (
      <SemObras
        {...(aoCadastrar
          ? {
              aoCadastrar: () => {
                aoFechar(false);
                aoCadastrar();
              },
            }
          : {})}
      />
    );
  return (
    <div className="fo-fonte">
      <CampoDeBusca
        rotulo="Buscar a obra por autor ou título"
        value={busca}
        placeholder="Buscar por autor ou título"
        data-foco-inicial=""
        onChange={setBusca}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" && vistas[0]) {
            ev.preventDefault();
            setEscolhida(vistas[0]);
          }
        }}
      />
      {vistas.length === 0 ? (
        <p className="fo-fonte__vazio">Nenhuma obra com essa busca.</p>
      ) : (
        <ul className="fo-fonte__lista">
          {vistas.map((r) => {
            const resumo = resumoDaReferencia(r);
            return (
              <li key={r.id}>
                <button type="button" className="fo-fonte__obra" onClick={() => setEscolhida(r)}>
                  <span>
                    <b>{resumo.autores}</b> ({resumo.ano})
                  </span>
                  <span className="fo-fonte__titulo">{resumo.titulo}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** O que se vê onde se escolhe uma obra e o trabalho não tem nenhuma: a frase e o botão de cadastrar (R14c). */
export function SemObras({ aoCadastrar }: { aoCadastrar?: () => void }) {
  return (
    <div className="fo-fonte__vazio">
      <p>Nenhuma obra cadastrada ainda.</p>
      {aoCadastrar ? (
        <Botao variante="quieto" altura={28} icone="novo" onClick={aoCadastrar}>
          Cadastrar uma obra
        </Botao>
      ) : null}
    </div>
  );
}

/** "Fonte…" da barra da figura e da tabela: a janelinha embaixo de quem a abriu (R6c: a peça Janelinha). */
export function JanelinhaDaFonte({ ancora, ...props }: Props & { ancora: Ancora }) {
  const fechar = (comOTeclado: boolean) => {
    props.aoFechar(false);
    if (comOTeclado) voltarAoTexto(props.editor);
  };
  return (
    <Janelinha nome="Fonte da obra" titulo="Fonte da obra" aoRolar="ficar" ancora={ancora} largura={360} aoFechar={() => fechar(false)}>
      <ConteudoDaFonte {...props} aoFechar={fechar} />
    </Janelinha>
  );
}
