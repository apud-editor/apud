// A tira de ícones da direita da tela de escrita (R6a): 48 px, `superficie`, parada, sempre no mesmo lugar. Abre e fecha
// a Prévia, as Referências, as Anotações e as Opções do bloco (os mesmos painéis dos menus e dos atalhos). É uma parada só do Tab;
// dentro dela andam ↑ e ↓ (reforma-decisoes-ux.md, seção 3.1).

import { useRef } from "react";
import { BotaoDeIcone } from "../pecas/Botao";
import type { NomeDeIcone } from "../pecas/funcoes";
import { ATALHOS_DOS_PAINEIS, type Painel } from "./atalhos";
import { useParadaUnica } from "./moldura/paradas";

const BOTOES: { painel: Painel; icone: NomeDeIcone; rotulo: string }[] = [
  { painel: "previa", icone: "previa", rotulo: "Prévia" },
  { painel: "referencias", icone: "referencias", rotulo: "Referências" },
  { painel: "anotacoes", icone: "anotacoes", rotulo: "Anotações" },
  { painel: "ajustes", icone: "opcoes-do-bloco", rotulo: "Opções do bloco" },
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
  /** Outro nome para as Opções do bloco ("Regras do elemento", no Editor de modelo). */
  rotuloDasOpcoes?: string;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  const teclado = useParadaUnica(raiz, true);
  return (
    <aside className="md-regiao" aria-label="Atalhos dos painéis">
      <div ref={raiz} className="md-tira" role="toolbar" aria-label="Painéis" aria-orientation="vertical" data-area="Painéis" data-dica-a-esquerda="" {...teclado}>
        {BOTOES.filter((b) => !paineis || paineis.includes(b.painel)).map((b) => {
          const rotulo = b.painel === "ajustes" && rotuloDasOpcoes ? rotuloDasOpcoes : b.rotulo;
          const atalho = ATALHOS_DOS_PAINEIS[b.painel].texto;
          return (
            <BotaoDeIcone
              key={b.painel}
              nome={`${rotulo} (${atalho})`}
              icone={b.icone}
              // A folha do PDF um pouco maior que os vizinhos, para as letras se lerem (R14e); o botão é o mesmo.
              tamanhoDoIcone={b.painel === "previa" ? 24 : undefined}
              ligado={aberto === b.painel}
              aria-keyshortcuts={atalho}
              onClick={() => aoAlternar(b.painel)}
            />
          );
        })}
      </div>
    </aside>
  );
}
