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
import FormularioDeReferencia from "../FormularioDeReferencia";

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
  aoCancelar: () => void;
}

export function JanelaDaObra({ base, existentes, outras, estilo, inicial, consultar, pedir, aoSalvar, aoCancelar }: Props) {
  const id = useId();
  const [achada, setAchada] = useState<{ referencia: Referencia; origem?: OrigemDaBuscaNaTela; repetida?: boolean } | null>(null);
  const [listaAberta, setListaAberta] = useState(false);
  const [usouAInicial, setUsouAInicial] = useState(false);
  /** A coluna da direita, onde o formulário desenha a referência pronta. */
  const [lado, setLado] = useState<HTMLDivElement | null>(null);
  const editando = base ?? (achada?.repetida ? achada.referencia : undefined);
  const nova = !base;
  return (
    <Janela
      titulo={editando ? "Editar obra" : "Nova obra"}
      largura={880}
      semFolga
      aoFechar={aoCancelar}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" type="submit" form={id} disabled={listaAberta}>
            Salvar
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
              aoAchar={(referencia, origem) =>
                setAchada({ referencia, origem })
              }
              aoEditarRepetida={(existente) =>
                setAchada({ referencia: existente, repetida: true })
              }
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
              aoSalvar={(r) => aoSalvar(r, editando)}
              aoCancelar={aoCancelar}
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
