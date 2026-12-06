// Levar as obras para outro programa (5f-4b): o botão "Levar…" com os três formatos.
//
// Escolha do Francisco (06/12/2026): um botão só, e o menuzinho pergunta o formato: CSL-JSON ("não perde
// nada"), BibTeX ou RIS. Depois abre a janela "Salvar como" do Windows. Leva todas as obras do lugar: as do
// trabalho (na gaveta) ou as da biblioteca (no Painel). As contas estão em src/trazer; aqui só se liga.

import { useState } from "react";
import type { Referencia } from "../documento/modelo";
import { arquivosDeObras } from "../arquivos/armazenamento";
import { DADOS_DO_FORMATO, FORMATOS_DE_OBRAS, textoParaLevar, type FormatoDeObras } from "../trazer/arquivo";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";

interface Props {
  obras: readonly Referencia[];
  /** O nome do arquivo, sem a extensão ("Biblioteca do Apud", ou o nome do trabalho). */
  nomeDoArquivo: string;
  /** Para onde vai a frase "Levei N obras para …" (quem usa mostra onde quiser). */
  aoAvisar: (aviso: { tipo: "feito" | "erro"; texto: string }) => void;
  /** O botão grande, como os do alto da Biblioteca do Painel (na gaveta, o botão é o pequeno). */
  grande?: boolean;
  /** Só os testes trocam: quem grava o arquivo. */
  levar?: (nomeSugerido: string, texto: string) => Promise<string | null>;
}

/** O menuzinho de formatos (separado para os testes desenharem aberto). */
export function MenuDeFormatos({ aoEscolher }: { aoEscolher: (f: FormatoDeObras) => void }) {
  return (
    <div className="menu-levar" role="menu" aria-label="Formato do arquivo">
      {FORMATOS_DE_OBRAS.map((f) => (
        <button key={f} type="button" role="menuitem" className="menu-levar-item" onClick={() => aoEscolher(f)}>
          <b>{DADOS_DO_FORMATO[f].nome}</b>
          <span className="dica-form">{DADOS_DO_FORMATO[f].frase}</span>
        </button>
      ))}
    </div>
  );
}

const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

export default function LevarObras({ obras, nomeDoArquivo, aoAvisar, grande, levar = arquivosDeObras.levar }: Props) {
  const [aberto, setAberto] = useState(false);
  const [levando, setLevando] = useState(false);
  const espera = useEspera(levando);

  const escolher = async (formato: FormatoDeObras) => {
    setAberto(false);
    setLevando(true);
    try {
      const texto = await textoParaLevar(formato, obras);
      const onde = await levar(`${nomeDoArquivo}${DADOS_DO_FORMATO[formato].extensao}`, texto);
      // Cancelou a janela "Salvar como": não houve nada para contar.
      if (onde) aoAvisar({ tipo: "feito", texto: `Levei ${plural(obras.length)} em ${DADOS_DO_FORMATO[formato].nome} para ${onde}.${formato === "csl-json" ? "" : " Alguns dados só o CSL-JSON guarda."}` });
    } catch (e) {
      aoAvisar({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui levar as obras." });
    } finally {
      setLevando(false);
    }
  };

  return (
    <span className="levar-obras">
      <button
        type="button"
        className={`btn ${grande ? "grande" : ""}`}
        style={grande ? undefined : { minHeight: 32 }}
        disabled={obras.length === 0 || levando}
        title={obras.length === 0 ? "Ainda não há obras para levar" : "Levar as obras para o Zotero, o Mendeley ou outro programa"}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        onKeyDown={(ev) => ev.key === "Escape" && setAberto(false)}
      >
        Levar…
      </button>
      {(levando || espera.visivel) && (
        <span className="dica-form" role="status">
          <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
          Preparando o arquivo
        </span>
      )}
      {aberto && <MenuDeFormatos aoEscolher={escolher} />}
    </span>
  );
}
