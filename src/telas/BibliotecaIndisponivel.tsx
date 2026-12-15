// O que a pessoa vê quando o arquivo da biblioteca não abre (estragado, ou de um Apud mais novo) e o
// "Refazer a biblioteca a partir dos trabalhos" (5e-2). Serve à aba "Biblioteca" da gaveta e,
// desde a 5e-5, à da tela inicial.

import { useState } from "react";
import type { TrabalhoParaABiblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";

interface Props {
  /** Por que a biblioteca não abre, como a loja disse. */
  erro: string;
  /** A biblioteca está em ordem e só espera a mudança de lugar (R3g-2): não há o que refazer. */
  esperaAMudanca?: boolean;
  loja: LojaDaBiblioteca;
  /** Os trabalhos de onde a biblioteca é refeita (a gaveta passa o aberto com o que está na tela). */
  lerTrabalhos: () => Promise<readonly TrabalhoParaABiblioteca[]>;
  /** A biblioteca foi refeita: quantas obras tem agora e onde ficou a cópia do arquivo de antes. */
  aoRefazer: (feito: { obras: number; copia: string }) => void;
}

export default function BibliotecaIndisponivel({ erro, esperaAMudanca, loja, lerTrabalhos, aoRefazer }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [refazendo, setRefazendo] = useState(false);
  const esperaDaBiblioteca = useEspera(refazendo);
  const [problema, setProblema] = useState<string | null>(null);

  const refazer = async () => {
    setConfirmando(false);
    setRefazendo(true);
    setProblema(null);
    try {
      const { copia } = await loja.refazer(await lerTrabalhos());
      aoRefazer({ obras: loja.atual()?.obras.length ?? 0, copia });
    } catch (e) {
      setProblema(`Não consegui refazer a biblioteca: ${(e as Error).message}. O arquivo continua como estava.`);
    } finally {
      setRefazendo(false);
    }
  };

  return (
    <div className="biblioteca-indisponivel">
      <p className="dica-form">{erro.charAt(0).toUpperCase() + erro.slice(1)}. Os seus trabalhos continuam funcionando como sempre.</p>
      {esperaAMudanca ? null : confirmando ? (
        <div className="confirmar-refazer" role="alertdialog" aria-label="Confirmar que vai refazer a biblioteca">
          <p>O arquivo atual fica guardado com outro nome, e uma biblioteca nova é feita com as obras dos seus trabalhos.</p>
          <div className="acoes-form">
            <button type="button" className="btn" onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
            <button type="button" className="btn primario" onClick={() => void refazer()}>
              Refazer a biblioteca
            </button>
          </div>
        </div>
      ) : (
        !refazendo && (
          <button type="button" className="btn" onClick={() => setConfirmando(true)}>
            Refazer a biblioteca a partir dos trabalhos
          </button>
        )
      )}
      {(refazendo || esperaDaBiblioteca.visivel) && (
        <p className="dica-form" role="status">
          {esperaDaBiblioteca.visivel && <AbelhaDaEspera pronto={esperaDaBiblioteca.pronto} aoTerminar={esperaDaBiblioteca.terminou} />}
          Refazendo a biblioteca{esperaDaBiblioteca.visivel ? "" : "…"}
        </p>
      )}
      {problema && (
        <p className="erro-doi" role="alert">
          {problema}
        </p>
      )}
    </div>
  );
}
