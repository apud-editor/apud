// O que a pessoa vê quando o arquivo da biblioteca não abre (estragado, ou de um Apud mais novo) e o
// "Refazer a biblioteca a partir dos trabalhos" (5e-2). Serve à aba "Biblioteca" da gaveta e,
// desde a 5e-5, à da tela inicial.

import { useState } from "react";
import type { TrabalhoParaABiblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { Botao } from "../pecas/Botao";
import Icone from "../pecas/Icone";
import { ConfirmacaoDePerda } from "../pecas/Janela";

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
    // Um cartão no meio (polimento da R6m-2): o aviso, o título, o que houve e a saída, com o perigo à vista no botão.
    <section className="ob-indisp" aria-labelledby="ob-indisp-titulo">
      <span className="ob-indisp__icone">
        <Icone nome="aviso" />
      </span>
      <h2 id="ob-indisp-titulo" className="ob-indisp__titulo">
        A biblioteca não abriu
      </h2>
      <p className="ob-indisp__texto">{erro.charAt(0).toUpperCase() + erro.slice(1)}. Os seus trabalhos continuam funcionando como sempre.</p>
      {esperaAMudanca || refazendo ? null : (
        <>
          {/* As reticências dizem que antes vem a pergunta; o vermelho fica na pergunta, onde a ação acontece. */}
          <Botao altura={36} onClick={() => setConfirmando(true)}>
            Refazer a biblioteca…
          </Botao>
          <p className="ob-indisp__apoio">Monta a biblioteca de novo com as obras dos seus trabalhos.</p>
        </>
      )}
      {confirmando ? (
        // Refazer troca a biblioteca por uma feita só com as obras dos trabalhos: a pergunta é a das ações perigosas. O arquivo de
        // agora fica guardado com outro nome.
        <ConfirmacaoDePerda
          titulo="Refazer a biblioteca?"
          frase="O arquivo de agora fica guardado com outro nome, e uma biblioteca nova é feita só com as obras dos seus trabalhos."
          rotuloDoPerigo="Refazer a biblioteca"
          aoConfirmar={() => void refazer()}
          aoCancelar={() => setConfirmando(false)}
        />
      ) : null}
      {refazendo || esperaDaBiblioteca.visivel ? (
        <p className="ob-indisp__espera" role="status">
          {esperaDaBiblioteca.visivel ? <AbelhaDaEspera pronto={esperaDaBiblioteca.pronto} aoTerminar={esperaDaBiblioteca.terminou} /> : null}
          Refazendo a biblioteca{esperaDaBiblioteca.visivel ? "" : "…"}
        </p>
      ) : null}
      {problema ? (
        <p className="erro-doi" role="alert">
          {problema}
        </p>
      ) : null}
    </section>
  );
}
