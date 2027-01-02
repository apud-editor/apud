import type { LinhaDoPainel } from "../modelos/painel";
import { Botao } from "../pecas/Botao";

/**
 * "Voltar tudo ao estilo" (R27o-5), embaixo do cartão da forma das referências: desfaz de uma vez as mudanças dele. Com uma
 * mudança só, basta o "Voltar ao estilo" da linha.
 */
export default function VoltarTudoAoEstilo({ linhas, aoVoltar }: { linhas: readonly LinhaDoPainel[]; aoVoltar: (mudadas: readonly LinhaDoPainel[]) => void }) {
  const mudadas = linhas.filter((l) => l.origem === "este trabalho");
  if (mudadas.length < 2) return null;
  return (
    <div className="pc-voltar-tudo">
      <Botao variante="quieto" altura={28} onClick={() => aoVoltar(mudadas)} data-dica={`Desfaz as ${mudadas.length} mudanças da forma das referências.`}>
        Voltar tudo ao estilo
      </Botao>
    </div>
  );
}
