// A janelinha do DOI ou ISBN colado no "@" (5f-4c, decisão 32): busca a obra e mostra a referência
// pronta (a mesma do pé do formulário). "Citar" salva a obra e põe a citação no lugar do "@…"; "Conferir
// no formulário" abre a gaveta com os dados. Fechar sem citar (Esc, ✕ ou clique fora) tira o "@…" do texto (R9a, W4); só
// o "Deixar como texto" do erro o deixa lá. O foco começa no ✕ enquanto busca e passa ao botão principal quando a obra chega.

import { useEffect, useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import type { PedacoDaLista } from "../citacoes/lista";
import type { ResolvidoDoColado } from "../referencias/buscaDeObra";
import type { IdentificadorColado } from "../editor/arroba";
import type { Posicao } from "../editor/posicao";
import { Botao } from "../pecas/Botao";
import { Janelinha } from "../pecas/Janelinha";
import { noPonto } from "../pecas/posicao";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { OrigemDaBuscaNaTela } from "./BuscaDeObra";
import { PedacosDaLista } from "./ListaDeReferenciasNoTexto";
import { deOndeVieram } from "../referencias/buscaDeObra";
import type { Ancora } from "../pecas/useFlutuar";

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
  /** O "@…" no texto: a janelinha abre embaixo dele e o acompanha. Sem ele (os testes), vale `posicao`. */
  noTexto?: Ancora;
  /** A obra está no trabalho (já estava, ou acabou de ser salva): a citação entra no lugar do "@…". */
  aoCitar: (obra: Referencia) => void;
  /** "Conferir no formulário": a janelinha fecha e o formulário abre na gaveta (a citação entra se a pessoa salvar). */
  aoConferir: (referencia: Referencia, origem: OrigemDaBuscaNaTela) => void;
  /** Fecha sem citar (Esc, ✕ ou clique fora): o "@…" sai do texto. */
  aoFechar: () => void;
  /** "Deixar como texto", no erro: fecha e o que foi colado fica no texto. */
  aoDeixar: () => void;
}

type Estado = { tipo: "buscando" } | { tipo: "erro"; mensagem: string } | { tipo: "pronta"; referencia: Referencia; avisos: string[]; origem: OrigemDaBuscaNaTela; pedacos: PedacoDaLista[] | null };

export default function JanelinhaDoColado({ colado, cadastro, posicao, noTexto, aoCitar, aoConferir, aoFechar, aoDeixar }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: "buscando" });
  const miolo = useRef<HTMLDivElement>(null);
  // Quando a obra (ou o erro) chega, o foco passa do ✕ ao botão principal: o Enter cita, e não fecha (W4). Só se o foco
  // ainda está na janelinha (ou solto): quem já foi para outro lugar não é puxado de volta.
  useEffect(() => {
    if (estado.tipo === "buscando") return;
    const caixa = miolo.current?.closest<HTMLElement>(".ap-janelinha");
    const ativo = document.activeElement;
    if (ativo && ativo !== document.body && !caixa?.contains(ativo)) return;
    miolo.current?.querySelector<HTMLElement>("[data-foco-inicial]")?.focus();
  }, [estado.tipo]);
  const [ancora] = useState<Ancora>(() => noTexto ?? noPonto(posicao.x, posicao.y - 6));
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

  const citar = (referencia: Referencia) => aoCitar(cadastro.salvar(referencia));

  const rotulo = colado.tipo === "doi" ? "Cadastrar e citar o DOI" : colado.tipo === "isbn" ? "Cadastrar e citar o ISBN" : "Cadastrar e citar a página";

  return (
    <Janelinha nome={rotulo} titulo={rotulo} aoRolar="ficar" ancora={ancora} largura={420} aoFechar={aoFechar}>
      <div ref={miolo} className="citar-janelinha citar-do-colado">
        {estado.tipo === "buscando" && (
          <p className="citar-apoio" role="status">
            {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
            Buscando a obra{espera.visivel ? "" : "…"}
          </p>
        )}
        {estado.tipo === "erro" && (
          <>
            <p className="citar-erro" role="alert">
              {estado.mensagem}
            </p>
            <div className="citar-acoes">
              <Botao data-foco-inicial onClick={aoDeixar}>
                Deixar como texto
              </Botao>
            </div>
          </>
        )}
        {estado.tipo === "pronta" && (
          <>
            <p className="citar-apoio">{deOndeVieram(estado.origem.servico, undefined, estado.origem.doEndereco)}</p>
            <p className="citar-referencia">{estado.pedacos ? <PedacosDaLista pedacos={estado.pedacos} /> : estado.referencia.titulo}</p>
            {estado.avisos.length > 0 && (
              <ul className="citar-avisos">
                {estado.avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
            <div className="citar-acoes">
              <Botao variante="quieto" onClick={() => aoConferir(estado.referencia, estado.origem)}>
                Conferir no formulário
              </Botao>
              <Botao variante="principal" data-foco-inicial onClick={() => citar(estado.referencia)}>
                Citar
              </Botao>
            </div>
          </>
        )}
      </div>
    </Janelinha>
  );
}
