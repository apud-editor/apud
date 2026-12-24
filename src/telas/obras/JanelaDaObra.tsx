// O formulário da obra numa janela, na Biblioteca (R3c: "Na Biblioteca, 'Editar' e 'Nova obra' abrem uma janela";
// R6j, M-53). É o mesmo formulário da coluna Referências, em duas colunas (prévia aprovada pelo Francisco, como o "Novo
// trabalho"): à esquerda, os campos (em "Nova obra", a busca pelo DOI, ISBN, endereço ou título no alto, e "ou preencha"
// embaixo dela); à direita, "Como fica na lista", a referência como vai sair, sempre à vista enquanto a pessoa preenche.
// A janela dá o título e o pé ("Cancelar", "Salvar").

import { useId, useState } from "react";
import type { Referencia } from "../../documento/modelo";
import { Botao } from "../../pecas/Botao";
import { Janela } from "../../pecas/Janela";
import type { Consultador } from "../../referencias/buscaDoi";
import type { PedidoDeEndereco } from "../../referencias/rede";
import BuscaDeObra, { type BuscaInicial, type OrigemDaBuscaNaTela } from "../BuscaDeObra";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import FormularioDeReferencia, { NOME_DO_BOTAO } from "../FormularioDeReferencia";
import type { Formulario } from "../../referencias/formulario";
import { chaveDoRascunho, descartarORascunho, guardarORascunho, LUGAR_DA_BIBLIOTECA, rascunhoDaObra } from "./rascunho-da-obra";

interface Props {
  /** A obra a editar; sem ela, uma obra nova (com a busca no alto). */
  base?: Referencia;
  existentes: string[];
  outras: readonly Referencia[];
  estilo?: EstiloDoFormulario;
  /** A busca que abre a janela (um DOI escrito na busca da Biblioteca). */
  inicial?: BuscaInicial | null;
  consultar?: Consultador;
  pedir?: PedidoDeEndereco;
  /** `editando`: a obra que já estava na biblioteca (a busca achou uma repetida e a pessoa quis editá-la). */
  aoSalvar: (r: Referencia, editando?: Referencia) => void;
  /** "Cancelar": a janela fecha e o rascunho é descartado. */
  aoCancelar: () => void;
  /** O Esc ou o ✕ com algo escrito e não salvo (R7u-3): quem usa fecha a janela, guarda o rascunho e avisa "Obra não salva". */
  aoFecharComRascunho?: () => void;
}

export function JanelaDaObra({ base, existentes, outras, estilo, inicial, consultar, pedir, aoSalvar, aoCancelar, aoFecharComRascunho }: Props) {
  const id = useId();
  /** A chave do rascunho, na Biblioteca (R8b: cada lugar tem os seus; o de um trabalho não aparece aqui). */
  const chaveDe = (codigo?: string) => chaveDoRascunho(LUGAR_DA_BIBLIOTECA, codigo);
  /** O rascunho com que a janela abre: o desta obra, ou o de "Nova obra". */
  const [doRascunho] = useState(() => rascunhoDaObra(chaveDe(base?.id)));
  // A obra achada pela busca volta com o rascunho, com a faixa "de onde vieram os dados" (R8b, pendência 43b).
  const [achada, setAchada] = useState<{ referencia: Referencia; origem?: OrigemDaBuscaNaTela; repetida?: boolean } | null>(() => (!base && doRascunho?.achada) || null);
  const [listaAberta, setListaAberta] = useState(false);
  const [usouAInicial, setUsouAInicial] = useState(false);
  /** A coluna da direita, onde o formulário desenha a referência pronta. */
  const [lado, setLado] = useState<HTMLDivElement | null>(null);
  const editando = base ?? (achada?.repetida ? achada.referencia : undefined);
  const nova = !base;
  // O rascunho (R7u-3): o que foi escrito e não salvo fica na memória, na chave da obra (ou "nova"); ao abrir, a janela
  // volta com ele. Só o formulário de partida o retoma: depois de uma busca que achou a obra, o formulário é o dela.
  const chave = chaveDe(editando?.id);
  const [retomado, setRetomado] = useState<Formulario | undefined>(() => doRascunho?.formulario);
  const [escrito, setEscrito] = useState(false);
  /** "Limpar" muda a chave: o formulário e a busca recomeçam em branco. */
  const [recomeco, setRecomeco] = useState(0);
  const aoMudarOFormulario = (formulario: Formulario, mudou: boolean) => {
    setEscrito(mudou);
    if (mudou) guardarORascunho(chave, { formulario, ...(achada && !achada.repetida ? { achada: { referencia: achada.referencia, origem: achada.origem } } : {}) });
    else descartarORascunho(chave);
  };
  const descartar = () => {
    descartarORascunho(chave);
    descartarORascunho(chaveDe(base?.id));
  };
  const limpar = () => {
    descartar();
    setRetomado(undefined);
    setAchada(null);
    setEscrito(false);
    setRecomeco((n) => n + 1);
  };
  const cancelar = () => {
    descartar();
    aoCancelar();
  };
  const fechar = () => (escrito && aoFecharComRascunho ? aoFecharComRascunho() : aoCancelar());
  return (
    <Janela
      key={recomeco}
      titulo={editando ? "Editar obra" : "Nova obra"}
      largura={880}
      semFolga
      aoFechar={fechar}
      acoes={
        <>
          {nova && escrito ? (
            <Botao altura={36} variante="quieto" onClick={limpar}>
              Limpar
            </Botao>
          ) : null}
          <Botao altura={36} onClick={cancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" type="submit" form={id} disabled={listaAberta}>
            {NOME_DO_BOTAO}
          </Botao>
        </>
      }
    >
      <div className="ob-janela-da-obra">
        <div className="ob-janela-da-obra__campos">
          {nova && !achada?.repetida ? (
            <BuscaDeObra
              inicial={usouAInicial ? null : inicial}
              aoUsarInicial={() => setUsouAInicial(true)}
              referencias={outras}
              consultar={consultar}
              pedir={pedir}
              lugar="biblioteca"
              aoAchar={(referencia, origem) => {
                // Uma busca nova: o formulário é o da obra achada, e não mais o do rascunho.
                setRetomado(undefined);
                setAchada({ referencia, origem });
              }}
              aoEditarRepetida={(existente) => {
                setRetomado(undefined);
                setAchada({ referencia: existente, repetida: true });
              }}
              aoMostrarLista={setListaAberta}
            />
          ) : null}
          {nova && !achada && !listaAberta ? (
            <div className="ob-janela-da-obra__ou">ou preencha</div>
          ) : null}
          {!listaAberta ? (
            <FormularioDeReferencia
              key={
                achada
                  ? `achada-${achada.referencia.id}-${achada.origem?.servico ?? "repetida"}`
                  : (base?.id ?? "nova")
              }
              naJanela={{ id }}
              base={base ?? achada?.referencia}
              origemDaBusca={achada?.origem}
              existentes={existentes}
              outras={outras}
              estilo={estilo}
              retomado={retomado}
              aoMudarFormulario={aoMudarOFormulario}
              aoSalvar={(r) => {
                descartar();
                aoSalvar(r, editando);
              }}
              aoCancelar={cancelar}
              lugarDaPronta={lado}
            />
          ) : null}
        </div>
        <aside
          className="ob-janela-da-obra__lado"
          aria-label="Como fica na lista"
        >
          <div className="ob-janela-da-obra__lado-dentro">
            {!listaAberta ? (
              <span className="ob-janela-da-obra__lado-nome">
                Como fica na lista
              </span>
            ) : null}
            <div ref={setLado} />
          </div>
        </aside>
      </div>
    </Janela>
  );
}
