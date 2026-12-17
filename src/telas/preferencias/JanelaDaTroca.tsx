// "Trocar a pasta dos trabalhos" (R6h, pendência 11): a janela que diz o que vai acontecer antes de começar, o carregando
// grande enquanto os arquivos vão, e o aviso do fim. As regras são as da R3g-3 (src-tauri/arquivos/src/troca.rs): leva
// tudo (os trabalhos, as pastas e "Arquivos do Apud"), copia, confere cada cópia e só então tira da pasta antiga; se algo
// der errado no meio, nada sai da antiga e ela continua valendo. A pasta nova precisa estar vazia ou ser uma pasta de
// trabalhos do Apud sem nomes repetidos; com nomes repetidos, a troca nem começa e a janela diz quais são.
//
// Não é uma confirmação de perda (nada se perde): é uma janela comum, com "Trocar a pasta" como botão principal.

import { useEffect, useRef, useState } from "react";
import type { AndamentoDaTroca, TrocaDaPasta, TrocaDaPastaDosTrabalhos } from "../../arquivos/armazenamento";
import { Escrevendo } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import { avisar } from "../../pecas/Aviso";
import { Botao } from "../../pecas/Botao";
import { Janela } from "../../pecas/Janela";

type Fase =
  | { tipo: "pronta"; plano: TrocaDaPasta }
  | { tipo: "levando"; plano: TrocaDaPasta; andamento: AndamentoDaTroca | null }
  | { tipo: "terminou"; plano: TrocaDaPasta; resultado: { ok: true; ficaram: string[] } | { ok: false; erro: string } };

/**
 * O "Trocar…": a janela do Windows para escolher a pasta e a leitura do que a troca vai fazer. Devolve null se a pessoa
 * cancelou; se não deu para escolher ou ler, avisa e devolve null.
 */
export async function escolherAPastaNova(troca: TrocaDaPastaDosTrabalhos): Promise<TrocaDaPasta | null> {
  let nova: string | null;
  try {
    nova = await troca.escolher();
  } catch (e) {
    avisar({ texto: `Não consegui abrir a escolha da pasta: ${mensagem(e)}`, erro: true });
    return null;
  }
  if (!nova) return null;
  try {
    return await troca.conferir(nova);
  } catch (e) {
    avisar({ texto: `Não consegui ler a pasta escolhida: ${mensagem(e)}`, erro: true });
    return null;
  }
}

interface Props {
  troca: TrocaDaPastaDosTrabalhos;
  /** O que a troca vai fazer, lido depois que a pessoa escolheu a pasta. */
  plano: TrocaDaPasta;
  /** Grava o trabalho aberto antes de levar os arquivos. */
  antesDeTrocar?: () => Promise<void>;
  /** Cancelou (ou a troca deu errado): volta para as Preferências. */
  aoVoltar: () => void;
  /** A pasta mudou. */
  aoTrocar: (nova: string) => void;
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** "5 trabalhos, 2 pastas e os Arquivos do Apud (a biblioteca e os modelos)". */
export function oQueVai(p: Pick<TrocaDaPasta, "trabalhos" | "pastas" | "arquivosDoApud">): string {
  const partes: string[] = [];
  if (p.trabalhos) partes.push(plural(p.trabalhos, "trabalho", "trabalhos"));
  if (p.pastas) partes.push(plural(p.pastas, "pasta", "pastas"));
  if (p.arquivosDoApud) partes.push("os Arquivos do Apud (a biblioteca e os modelos)");
  if (!partes.length) return "Nada: a pasta de agora está vazia.";
  const ultimo = partes.pop()!;
  return partes.length ? `${partes.join(", ")} e ${ultimo}.` : `${ultimo[0]!.toUpperCase()}${ultimo.slice(1)}.`;
}

/** O texto do carregando: o arquivo da vez e quantos faltam. */
export function textoDoAndamento(a: AndamentoDaTroca | null): string {
  if (!a) return "Preparando a troca…";
  const conta = a.total ? ` (${Math.min(a.feitos + 1, a.total)} de ${a.total})` : "";
  return a.tirando ? `Tirando da pasta antiga “${a.arquivo}”${conta}` : `Levando “${a.arquivo}”${conta}`;
}

const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function JanelaDaTroca({ troca, plano: planoInicial, antesDeTrocar, aoVoltar, aoTrocar }: Props) {
  const [fase, setFase] = useState<Fase>({ tipo: "pronta", plano: planoInicial });
  const levando = fase.tipo === "levando";
  const espera = useEspera(levando);
  const avisado = useRef(false);

  // "Escolher outra pasta…": esta janela fica à vista enquanto a do Windows está aberta.
  const [escolhendo, setEscolhendo] = useState(false);
  const escolherOutra = async () => {
    setEscolhendo(true);
    const novo = await escolherAPastaNova(troca);
    setEscolhendo(false);
    if (novo) setFase({ tipo: "pronta", plano: novo });
  };

  const trocar = async (plano: TrocaDaPasta) => {
    setFase({ tipo: "levando", plano, andamento: null });
    try {
      await antesDeTrocar?.();
      const ficaram = await troca.trocar(plano.nova, (andamento) => setFase((f) => (f.tipo === "levando" ? { ...f, andamento } : f)));
      setFase({ tipo: "terminou", plano, resultado: { ok: true, ficaram } });
    } catch (e) {
      setFase({ tipo: "terminou", plano, resultado: { ok: false, erro: mensagem(e) } });
    }
  };

  // Acabou: a abelha termina a página, e só então a janela fecha e o aviso aparece.
  useEffect(() => {
    if (fase.tipo !== "terminou" || espera.visivel || avisado.current) return;
    avisado.current = true;
    const { plano, resultado } = fase;
    if (resultado.ok) {
      const { ficaram } = resultado;
      avisar({
        texto: ficaram.length
          ? `A pasta dos trabalhos agora é ${plano.nova}. ${plural(ficaram.length, "arquivo mudou", "arquivos mudaram")} durante a troca e ${ficaram.length === 1 ? "ficou" : "ficaram"} também na pasta antiga: a pasta nova tem a versão de antes.`
          : `A pasta dos trabalhos agora é ${plano.nova}.`,
      });
      aoTrocar(plano.nova);
    } else {
      avisar({ texto: `Não troquei a pasta. ${resultado.erro}`, erro: true });
      aoVoltar();
    }
  }, [fase, espera.visivel, aoTrocar, aoVoltar]);

  if (fase.tipo === "levando" || fase.tipo === "terminou") {
    const andamento = fase.tipo === "levando" ? fase.andamento : null;
    return (
      <Janela titulo="Trocando a pasta dos trabalhos" largura={520} aoFechar={() => {}} semFechar>
        <div className="pf-troca pf-troca--levando" role="status" aria-live="polite">
          {espera.visivel ? <Escrevendo altura={64} pronto={espera.pronto} aoTerminar={espera.terminou} /> : null}
          <p className="pf-troca__andamento">{fase.tipo === "terminou" ? "Pronto." : textoDoAndamento(andamento)}</p>
          <p className="pf-troca__de-para">
            {fase.plano.antiga} → {fase.plano.nova}
          </p>
        </div>
      </Janela>
    );
  }

  const { plano } = fase;
  const pode = !plano.recusa && plano.conflitos.length === 0;
  return (
    <Janela
      titulo="Trocar a pasta dos trabalhos"
      largura={520}
      aoFechar={aoVoltar}
      acoes={
        <>
          <Botao altura={36} disabled={escolhendo} onClick={aoVoltar}>
            Cancelar
          </Botao>
          {pode ? (
            <Botao altura={36} variante="principal" onClick={() => void trocar(plano)}>
              Trocar a pasta
            </Botao>
          ) : (
            <Botao altura={36} variante="principal" disabled={escolhendo} onClick={() => void escolherOutra()}>
              Escolher outra pasta…
            </Botao>
          )}
        </>
      }
    >
      <div className="pf-troca">
        <dl className="pf-troca__lugares">
          <dt>De</dt>
          <dd>{plano.antiga}</dd>
          <dt>Para</dt>
          <dd>{plano.nova}</dd>
        </dl>
        {plano.recusa ? (
          <p className="pf-troca__problema" role="alert">
            {plano.recusa}
          </p>
        ) : plano.conflitos.length ? (
          <div className="pf-troca__problema" role="alert">
            <p>A pasta escolhida já tem itens com estes nomes. Renomeie ou tire esses itens de lá, ou escolha outra pasta:</p>
            <ul className="pf-troca__lista">
              {plano.conflitos.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className="pf-troca__bloco">
              <p className="pf-troca__rotulo">Vão para a pasta nova</p>
              <p>{oQueVai(plano)}</p>
            </div>
            <p>Cada arquivo é copiado e conferido; só então sai da pasta antiga. Se algo der errado no meio, nada sai da pasta antiga, e ela continua valendo.</p>
            {plano.ficam.length ? (
              <div className="pf-troca__bloco">
                <p className="pf-troca__rotulo">Ficam na pasta antiga (não são trabalhos)</p>
                <ul className="pf-troca__lista">
                  {plano.ficam.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Janela>
  );
}
