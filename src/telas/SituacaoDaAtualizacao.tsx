// A atualização na janela "Sobre", ao lado da versão (R12c): procurar, a resposta e o "Atualizar". É também onde a
// acha quem fechou o aviso. Só aqui uma procura que falhou aparece.

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Atualizador } from "../atualizacao/atualizador";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { Botao } from "../pecas/Botao";

/** Só para quem as recebe, ao lado da versão. Não é um botão, e nada na tela liga ou desliga isso. */
export function RecebeTestes({ atualizador }: { atualizador: Atualizador }) {
  const [recebe, setRecebe] = useState(false);
  useEffect(() => {
    let aberta = true;
    void atualizador.recebeTestes().then((r) => aberta && setRecebe(r));
    return () => void (aberta = false);
  }, [atualizador]);
  return recebe ? <span>· Recebe versões de teste</span> : null;
}

export function SituacaoDaAtualizacao({ atualizador }: { atualizador: Atualizador }) {
  const estado = useSyncExternalStore(atualizador.ouvir, atualizador.estado, atualizador.estado);
  // A resposta de outra vez que a janela abriu não vale mais.
  useEffect(() => atualizador.esquecerAResposta(), [atualizador]);
  const esperando = estado.tipo === "procurando" || estado.tipo === "baixando" || estado.tipo === "fechando";
  const espera = useEspera(esperando);

  const texto = {
    parado: null,
    nova: null,
    procurando: "Procurando",
    "em-dia": "Você tem a versão mais nova",
    falhou: "Não consegui procurar: confira a internet",
    baixando: estado.tipo === "baixando" ? `Baixando a ${estado.versao}: ${estado.porcento}%` : null,
    fechando: "Salvando para atualizar",
  }[estado.tipo];

  return (
    <span className="sb-atualizacao" role="status">
      {texto ? (
        <span className="sb-atualizacao__texto">
          {esperando && espera.visivel ? <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} /> : null}
          {texto}
          {esperando && !espera.visivel ? "…" : ""}
        </span>
      ) : null}
      {estado.tipo === "parado" || estado.tipo === "falhou" ? (
        <Botao variante="quieto" altura={24} onClick={() => void atualizador.procurar()}>
          {estado.tipo === "falhou" ? "Procurar de novo" : "Procurar atualização"}
        </Botao>
      ) : null}
      {estado.tipo === "nova" ? (
        <Botao altura={24} onClick={() => void atualizador.atualizar()}>
          {`Atualizar para a ${estado.versao}`}
        </Botao>
      ) : null}
    </span>
  );
}
