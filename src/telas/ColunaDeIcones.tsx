// Coluna estreita de ícones, na direita da tela de escrita: abre e fecha a
// Prévia, as Referências e as Opções do bloco (os mesmos painéis dos menus e dos atalhos).

import { Icone } from "../editor/icones";
import { ATALHOS_DOS_PAINEIS, type Painel } from "./atalhos";

const BOTOES: {
  painel: Painel;
  icone: "previa" | "referencias" | "ajustes";
  rotulo: string;
}[] = [
  { painel: "previa", icone: "previa", rotulo: "Prévia" },
  { painel: "referencias", icone: "referencias", rotulo: "Referências" },
  { painel: "ajustes", icone: "ajustes", rotulo: "Opções do bloco" },
];

export default function ColunaDeIcones({
  aberto,
  aoAlternar,
  paineis,
  rotuloDasOpcoes,
}: {
  /** Qual painel está aberto agora (nenhum = null). */
  aberto: Painel | null;
  aoAlternar: (p: Painel) => void;
  /** Só estes painéis (o Editor de modelo, 4b-6a: a Prévia e as regras). */
  paineis?: Painel[];
  /** Outro nome para as Opções do bloco ("Regras do modelo"). */
  rotuloDasOpcoes?: string;
}) {
  return (
    <div
      className="colicones"
      role="toolbar"
      aria-label="Painéis"
      aria-orientation="vertical"
    >
      {BOTOES.filter((b) => !paineis || paineis.includes(b.painel)).map((b0) => {
        const b = b0.painel === "ajustes" && rotuloDasOpcoes ? { ...b0, rotulo: rotuloDasOpcoes } : b0;
        const atalho = ATALHOS_DOS_PAINEIS[b.painel].texto;
        return (
          <button
            key={b.painel}
            type="button"
            className={`fb colicones-botao ${aberto === b.painel ? "on" : ""}`}
            aria-label={b.rotulo}
            aria-pressed={aberto === b.painel}
            aria-keyshortcuts={atalho}
            title={`${b.rotulo} (${atalho})`}
            onClick={() => aoAlternar(b.painel)}
          >
            <Icone nome={b.icone} tamanho={20} />
          </button>
        );
      })}
    </div>
  );
}
