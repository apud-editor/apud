// A janelinha do DOI ou ISBN colado no "@" (5f-4c, decisão 32): busca a obra e mostra a referência
// pronta (a mesma do pé do formulário). "Citar" salva a obra e põe a citação no lugar do "@…"; "Conferir
// no formulário" abre a gaveta com os dados; Esc ou um erro deixam o que foi colado como texto.

import { useEffect, useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import type { PedacoDaLista } from "../citacoes/lista";
import type { ResolvidoDoColado } from "../referencias/buscaDeObra";
import type { IdentificadorColado } from "../editor/arroba";
import { ondeFica, type Posicao } from "../editor/posicao";
import { topoLivre } from "../editor/seguir";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { OrigemDaBuscaNaTela } from "./BuscaDeObra";
import { PedacosDaLista } from "./ListaDeReferenciasNoTexto";
import { deOndeVieram } from "../referencias/buscaDeObra";

/** O que a tela do trabalho faz pelo "@": buscar, montar a referência, salvar e abrir o formulário. */
export interface CadastroPeloArroba {
  /** Onde está a obra (no trabalho, na biblioteca ou só fora). Quem entra da biblioteca no trabalho já vem como `obra`. */
  resolver(colado: IdentificadorColado, sinal: AbortSignal): Promise<{ tipo: "obra"; obra: Referencia } | Exclude<ResolvidoDoColado, { tipo: "no-trabalho" | "na-biblioteca" }>>;
  /** A obra no estilo do trabalho (nulo se não deu para montar). */
  montar(r: Referencia): Promise<PedacoDaLista[] | null>;
  /** Salva a obra no trabalho e na biblioteca; devolve a obra como ficou. */
  salvar(r: Referencia): Referencia;
  /** Abre o formulário preenchido na gaveta; `aoSalvar` roda se a pessoa salvar. */
  conferir(r: Referencia, origem: OrigemDaBuscaNaTela, aoSalvar: (obra: Referencia) => void): void;
}

interface Props {
  colado: IdentificadorColado;
  cadastro: CadastroPeloArroba;
  posicao: Posicao;
  /** A obra está no trabalho (já estava, ou acabou de ser salva): a citação entra no lugar do "@…". */
  aoCitar: (obra: Referencia) => void;
  /** "Conferir no formulário": a janelinha fecha e o formulário abre na gaveta (a citação entra se a pessoa salvar). */
  aoConferir: (referencia: Referencia, origem: OrigemDaBuscaNaTela) => void;
  /** Fecha deixando o texto como estava. */
  aoFechar: () => void;
}

type Estado = { tipo: "buscando" } | { tipo: "erro"; mensagem: string } | { tipo: "pronta"; referencia: Referencia; avisos: string[]; origem: OrigemDaBuscaNaTela; pedacos: PedacoDaLista[] | null };

export default function JanelinhaDoColado({ colado, cadastro, posicao, aoCitar, aoConferir, aoFechar }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: "buscando" });
  const caixa = useRef<HTMLDivElement>(null);
  const espera = useEspera(estado.tipo === "buscando");
  const aoCitarRef = useRef(aoCitar);
  aoCitarRef.current = aoCitar;

  useEffect(() => {
    const controle = new AbortController();
    void cadastro.resolver(colado, controle.signal).then(async (r) => {
      if (controle.signal.aborted) return;
      if (r.tipo === "cancelada") return;
      if (r.tipo === "obra") return aoCitarRef.current(r.obra);
      if (r.tipo === "erro") return setEstado({ tipo: "erro", mensagem: r.mensagem });
      // Um endereço colado (5f-5b): os dados vieram da própria página, ou do serviço pelo DOI ou ISBN que ela traz.
      const doEndereco = colado.tipo === "endereco" ? (r.via ?? "pagina") : undefined;
      const origem: OrigemDaBuscaNaTela = { servico: r.origem, busca: colado.tipo === "endereco" ? (doEndereco === "pagina" ? "pagina" : doEndereco!) : colado.tipo, avisos: r.avisos, ...(doEndereco ? { doEndereco } : {}) };
      const pedacos = await cadastro.montar(r.referencia).catch(() => null);
      if (!controle.signal.aborted) setEstado({ tipo: "pronta", referencia: r.referencia, avisos: r.avisos, origem, pedacos });
    });
    return () => controle.abort();
  }, [colado, cadastro]);

  // Embaixo do texto digitado, ou em cima se não couber, sem sair da tela.
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const { x, y } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight, topoLivre());
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [posicao, estado.tipo]);

  // Clicar fora fecha, como o Esc; o foco vai para o botão que cita (Enter) ou, no erro, para o Fechar.
  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(ev.target as Node)) aoFechar();
    };
    document.addEventListener("mousedown", aoApertar);
    return () => document.removeEventListener("mousedown", aoApertar);
  }, [aoFechar]);
  useEffect(() => {
    if (estado.tipo !== "buscando") caixa.current?.querySelector<HTMLElement>("[data-foco]")?.focus();
  }, [estado.tipo]);

  const citar = (referencia: Referencia) => aoCitar(cadastro.salvar(referencia));

  return (
    <div
      ref={caixa}
      className="janelinha-citacao janelinha-do-colado"
      role="dialog"
      aria-label={colado.tipo === "doi" ? "Cadastrar e citar o DOI" : colado.tipo === "isbn" ? "Cadastrar e citar o ISBN" : "Cadastrar e citar a página"}
      onKeyDown={(ev) => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        ev.stopPropagation();
        aoFechar();
      }}
    >
      {estado.tipo === "buscando" && (
        <p className="dica-form" role="status">
          {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
          Buscando a obra{espera.visivel ? "" : "…"}
        </p>
      )}
      {estado.tipo === "erro" && (
        <>
          <p className="erro-doi" role="alert">
            {estado.mensagem}
          </p>
          <div className="acoes-form">
            <button type="button" className="btn" data-foco onClick={aoFechar}>
              Deixar como texto
            </button>
          </div>
        </>
      )}
      {estado.tipo === "pronta" && (
        <>
          <p className="dica-form">{deOndeVieram(estado.origem.servico, undefined, estado.origem.doEndereco)}</p>
          {estado.pedacos ? (
            <p className="referencia-pronta">
              <PedacosDaLista pedacos={estado.pedacos} />
            </p>
          ) : (
            <p className="referencia-pronta">{estado.referencia.titulo}</p>
          )}
          {estado.avisos.length > 0 && (
            <ul className="avisos-do-colado">
              {estado.avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
          <div className="acoes-form">
            <button type="button" className="btn" onClick={() => aoConferir(estado.referencia, estado.origem)}>
              Conferir no formulário
            </button>
            <button type="button" className="btn primario" data-foco onClick={() => citar(estado.referencia)}>
              Citar
            </button>
          </div>
          <p className="dica rodape-menu">Enter para citar · Esc para deixar como texto</p>
        </>
      )}
    </div>
  );
}
