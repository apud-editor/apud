// A janela "Juntar obras" (R5a; ligada ao motor na R6j, M-46, pendência 13): duas obras repetidas da Biblioteca viram
// uma. No alto, as duas obras (autor e ano, e onde cada uma é usada); embaixo, só os campos diferentes, com o valor de
// cada uma para escolher; "Como fica", a referência pronta com o que foi escolhido. No pé: quantos trabalhos passam a
// usar a obra, "Não dá para desfazer.", "Cancelar" (com o foco) e "Juntar" em vermelho. A conta é `juntarNaBiblioteca`;
// os trabalhos trocam a obra nas citações ao abrir (ou ao destravar).

import { useEffect, useId, useMemo, useState } from "react";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { camposDiferentes } from "../../biblioteca/biblioteca";
import type { PedacoDaLista } from "../../citacoes/lista";
import type { Referencia } from "../../documento/modelo";
import { Botao } from "../../pecas/Botao";
import { EscolhaComDescricao } from "../../pecas/Escolha";
import { Janela } from "../../pecas/Janela";
import { resumoDaReferencia } from "../../referencias/lista";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import { PedacosDaLista } from "../ListaDeReferenciasNoTexto";
import { ROTULO_DO_CAMPO, valorDoCampo } from "../obras-mudaram";
import { dadosJuntados, fraseDaJuntada, usadaEmNaLista, type UsoDaObra } from "./lista-da-biblioteca";

interface Props {
  fica: ObraDaBiblioteca;
  sai: ObraDaBiblioteca;
  uso: ReadonlyMap<string, readonly UsoDaObra[]> | null;
  /** Quantos trabalhos passam a usar a obra que fica. */
  trabalhos: number;
  estilo?: EstiloDoFormulario;
  aoCancelar: () => void;
  aoJuntar: (dados: Referencia) => void;
}

const nomeCurto = (r: Referencia) => {
  const x = resumoDaReferencia(r);
  return `${x.autores}, ${x.ano}`;
};

const ondeE = (usos: readonly UsoDaObra[] | undefined) => {
  const u = usadaEmNaLista(usos);
  return u ? `usada em ${u}` : "sem trabalho";
};

export function JanelaJuntar({ fica, sai, uso, trabalhos, estilo, aoCancelar, aoJuntar }: Props) {
  // A chave de citação não é dado da obra: fica a da obra que fica, sem perguntar.
  const campos = useMemo(() => camposDiferentes(fica.obra, sai.obra).filter((c) => c !== "chave"), [fica, sai]);
  // De início, o valor da obra que fica; um campo vazio nela pega o da outra (nada se perde sem a pessoa escolher).
  const [daQueSai, setDaQueSai] = useState<ReadonlySet<string>>(() => new Set(campos.filter((c) => valorDoCampo(fica.obra, c) === "(vazio)")));
  const dados = useMemo(() => dadosJuntados(fica.obra, sai.obra, daQueSai), [fica, sai, daQueSai]);
  const idDaFrase = useId();
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  useEffect(() => {
    if (!estilo) return;
    let viva = true;
    estilo.montar([dados]).then(
      ([p]) => viva && setPronta(p?.length ? p : null),
      () => viva && setPronta(null),
    );
    return () => {
      viva = false;
    };
  }, [dados, estilo]);

  return (
    <Janela
      titulo="Juntar obras"
      largura={680}
      aoFechar={aoCancelar}
      descritaPor={idDaFrase}
      acoes={
        <>
          <Botao altura={36} data-foco-inicial onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="perigoso" onClick={() => aoJuntar(dados)}>
            Juntar
          </Botao>
        </>
      }
    >
      <p id={idDaFrase} className="ap-janela__consequencia">
        {fraseDaJuntada(trabalhos)}
      </p>
      <div className="ob-juntar">
        <div className="ob-juntar__cabecalho">
          <span />
          <span>
            {nomeCurto(fica.obra)}
            <small>{ondeE(uso?.get(fica.codigo))}</small>
          </span>
          <span>
            {nomeCurto(sai.obra)}
            <small>{ondeE(uso?.get(sai.codigo))}</small>
          </span>
        </div>
        {campos.length === 0 ? (
          <p className="ob-juntar__iguais">As duas obras têm os mesmos dados.</p>
        ) : (
          campos.map((c) => {
            const rotulo = ROTULO_DO_CAMPO[c] ?? c;
            return (
              <div key={c} className="ob-juntar__linha">
                <span className="ob-juntar__campo">{rotulo}</span>
                <EscolhaComDescricao
                  rotulo={`Qual ${rotulo.toLowerCase()} fica`}
                  valor={daQueSai.has(c) ? "sai" : "fica"}
                  aoMudar={(v) =>
                    setDaQueSai((atual) => {
                      const n = new Set(atual);
                      if (v === "sai") n.add(c);
                      else n.delete(c);
                      return n;
                    })
                  }
                  opcoes={[
                    { valor: "fica", rotulo: valorDoCampo(fica.obra, c) === "(vazio)" ? "vazio" : valorDoCampo(fica.obra, c) },
                    { valor: "sai", rotulo: valorDoCampo(sai.obra, c) === "(vazio)" ? "vazio" : valorDoCampo(sai.obra, c) },
                  ]}
                />
              </div>
            );
          })
        )}
        {estilo ? (
          <div className="ob-juntar__como-fica" aria-live="polite">
            <span>Como fica</span>
            <p>{pronta ? <PedacosDaLista pedacos={pronta} /> : null}</p>
          </div>
        ) : null}
      </div>
    </Janela>
  );
}
