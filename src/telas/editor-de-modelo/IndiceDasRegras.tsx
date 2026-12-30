// O índice "Regras do modelo" do Editor de modelo (R6l; reforma-decisoes-visual.md, seção 7, "O que a R4b-6 acrescentou"): a
// gaveta da esquerda, que recolhe (o ✕ e o botão da barra, como a Estrutura). No alto, a busca e o filtro "Só o que mudou" (um
// interruptor, com o número ao lado); embaixo, os assuntos com o ícone das Configurações, o número de elementos mudados de
// cada um em `destaque` e os elementos. O elemento que o modelo muda vem em `destaque`; o que está aberto no painel, marcado.
// Os elementos são uma parada só do Tab, e dentro deles andam ↑ e ↓ (como a Estrutura).

import { CampoDeBusca } from "../../pecas/CampoDeBusca";
import { useMemo, useRef, useState } from "react";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import type { NomeDeIcone } from "../../pecas/funcoes";
import Icone from "../../pecas/Icone";
import { Interruptor } from "../../pecas/Interruptor";
import { CabecalhoDaGaveta } from "../moldura/GavetaDaMoldura";
import { useParadaUnica } from "../moldura/paradas";
import { NOME_DO_EM_BRANCO, type ModeloResolvido } from "../../modelos/tipos";
import { ICONE_DO_ASSUNTO } from "../Configuracoes";
import { ASSUNTOS, buscarRegras, type AssuntoDoIndice } from "../editor-de-modelo";

/**
 * O ícone de cada assunto: os das Configurações (a tabela aprovada, funcoes.ts). "Depois do texto" usa o do apêndice (não há
 * ícone desenhado para ele) e "Idiomas", o globo da Iconoir (o Francisco escolheu entre quatro, R6m-1).
 */
export const ICONE_DO_ASSUNTO_NO_INDICE: Record<AssuntoDoIndice["id"], NomeDeIcone> = {
  "pagina-e-texto": ICONE_DO_ASSUNTO["pagina-e-texto"]!,
  titulos: ICONE_DO_ASSUNTO.titulos!,
  abertura: ICONE_DO_ASSUNTO.abertura!,
  citacoes: ICONE_DO_ASSUNTO.citacoes!,
  ilustracoes: ICONE_DO_ASSUNTO.ilustracoes!,
  equacoes: ICONE_DO_ASSUNTO.equacoes!,
  enunciados: ICONE_DO_ASSUNTO.enunciados!,
  notas: ICONE_DO_ASSUNTO.notas!,
  referencias: ICONE_DO_ASSUNTO.referencias!,
  "depois-do-texto": "apendice",
  idiomas: "idiomas",
};

interface Props {
  deCima: ModeloResolvido;
  modelo: ModeloResolvido;
  /** Os elementos que o modelo muda em relação ao de cima (os ids dos itens). */
  alterados: Set<string>;
  /** O item das regras abertas no painel. */
  atual: string | null;
  aoAbrir: (elemento: string, linha?: string) => void;
  nomeDeCima: string;
  /** Recolhe a gaveta. */
  aoEsconder: () => void;
  /** Por cima do texto (janela estreita): abrir um item a fecha. */
  aoEscolher?: () => void;
}

/**
 * De onde o modelo vem, sem ele mesmo (R8h, linha 70): "ABNT", "ABNT › Minha faculdade". O Em branco, de onde todo modelo parte, só
 * aparece quando o modelo vem direto dele (nunca para quem partiu da ABNT ou da APA).
 */
export function caminhoDoModelo(cadeia: readonly string[]): string[] {
  const deCima = cadeia.slice(0, -1);
  return deCima.length > 1 ? deCima.filter((nome) => nome !== NOME_DO_EM_BRANCO) : deCima;
}

export default function IndiceDasRegras({ deCima, modelo, alterados, atual, aoAbrir, nomeDeCima, aoEsconder, aoEscolher }: Props) {
  const [busca, setBusca] = useState("");
  const [soMudou, setSoMudou] = useState(false);
  const achados = useMemo(() => buscarRegras(deCima, modelo, busca), [deCima, modelo, busca]);
  const cadeia = caminhoDoModelo(modelo.cadeia.map((c) => c.nome));
  const lista = useRef<HTMLDivElement>(null);
  const teclado = useParadaUnica(lista, true, 0);
  const abrir = (elemento: string, linha?: string) => {
    aoAbrir(elemento, linha);
    aoEscolher?.();
  };
  const procurando = busca.trim() !== "";
  return (
    <nav className="em-indice" aria-label="Regras do modelo">
      <CabecalhoDaGaveta titulo="Regras do modelo" aoFechar={aoEsconder} nomeDoFechar={`Recolher o índice (${ATALHO_DA_ESTRUTURA.texto})`} />
      <div className="em-indice__alto">
        <div
          className="em-busca"
          onKeyDown={(e) => {
            if (e.key === "Escape" && busca) {
              e.stopPropagation();
              setBusca("");
            }
          }}
        >
          <CampoDeBusca rotulo="Buscar regra" placeholder="Buscar regra (ex.: recuo)" value={busca} onChange={setBusca} autoComplete="off" spellCheck={false} />
        </div>
        {!procurando && (
          <div className="em-so-mudou">
            <Interruptor ligado={soMudou} aoMudar={setSoMudou}>
              Só o que mudou
            </Interruptor>
            <span className="em-numero" role="img" aria-label={`${alterados.size} ${alterados.size === 1 ? "elemento mudado" : "elementos mudados"}`}>
              {alterados.size}
            </span>
          </div>
        )}
      </div>
      <div ref={lista} className="em-indice__lista" {...teclado}>
        {procurando ? (
          <div className="em-achados" role="list" aria-label="Regras achadas">
            <p className="em-contagem" role="status">
              {achados.length ? (achados.length === 1 ? "1 regra" : `${achados.length} regras`) : "Nenhuma regra com essas palavras."}
            </p>
            {achados.map((a) => (
              <button key={`${a.elemento}/${a.linha ?? ""}`} type="button" role="listitem" className="em-item em-achado" onClick={() => abrir(a.elemento, a.linha)}>
                <span>{a.rotulo}</span>
                <span className="em-onde">{a.onde}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <p className="em-cadeia" data-dica="De onde o modelo vem: cada um muda só o que precisa do de cima.">
              {cadeia.join(" › ")} › <b>este modelo</b>
            </p>
            {soMudou && alterados.size === 0 && <p className="em-vazio">Nada mudou ainda: este modelo segue {nomeDeCima} em tudo.</p>}
            {ASSUNTOS.map((a) => {
              const itens = soMudou ? a.itens.filter((i) => alterados.has(i.id)) : a.itens;
              if (soMudou && !itens.length) return null;
              const quantos = a.itens.filter((i) => alterados.has(i.id)).length;
              return (
                <section key={a.id} className="em-assunto" aria-label={a.nome}>
                  <h3 className="em-assunto__titulo">
                    <Icone nome={ICONE_DO_ASSUNTO_NO_INDICE[a.id]} tamanho={18} />
                    <span>{a.nome}</span>
                    {quantos > 0 && (
                      <span className="em-numero" role="img" aria-label={`${quantos} ${quantos === 1 ? "elemento mudado" : "elementos mudados"}`}>
                        {quantos}
                      </span>
                    )}
                  </h3>
                  {itens.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      className="em-item"
                      data-marcado={atual === i.id ? "" : undefined}
                      data-mudou={alterados.has(i.id) ? "" : undefined}
                      aria-current={atual === i.id ? "true" : undefined}
                      onClick={() => abrir(i.id)}
                    >
                      <span>{i.nome}</span>
                      {alterados.has(i.id) && <span className="ap-so-leitor">, mudado neste modelo</span>}
                    </button>
                  ))}
                </section>
              );
            })}
          </>
        )}
      </div>
    </nav>
  );
}
