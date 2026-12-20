import type { Contagem } from "../documento/contagem";
import { Botao } from "../pecas/Botao";
import { Janela } from "../pecas/Janela";

const numero = (n: number) => n.toLocaleString("pt-BR");

/**
 * A contagem por parte (17c; decisão 37, ideia 12): só informação (decisão 11: o Apud não confere limites). As revistas
 * contam de jeitos diferentes; com tudo separado, a pessoa soma o que a revista pede. Os capítulos são uma divisão
 * do Texto: não entram no Total.
 */
export default function JanelaDaContagem({ contagem, aoFechar }: { contagem: Contagem; aoFechar: () => void }) {
  const linha = (l: Contagem["linhas"][number]) => (
    <tr key={l.id} data-recuada={l.recuada ? "" : undefined} data-total={l.id === "total" ? "" : undefined}>
      <th scope="row">{l.rotulo}</th>
      {l.semDados ? (
        <td colSpan={3} className="je-contagem__sem-dados">
          —
        </td>
      ) : (
        <>
          <td>{numero(l.palavras)}</td>
          <td>{numero(l.caracteres)}</td>
          <td>{numero(l.semEspacos)}</td>
        </>
      )}
    </tr>
  );
  return (
    <Janela
      titulo="Contagem de palavras"
      aoFechar={aoFechar}
      largura={560}
      acoes={
        // Uma janela só de leitura: o Fechar fica com contorno, sem a cor de ação (R8g, linha 39).
        <Botao altura={36} data-foco-inicial onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <table className="je-contagem">
        <thead>
          <tr>
            <th scope="col">Parte</th>
            <th scope="col">Palavras</th>
            <th scope="col">Caracteres</th>
            <th scope="col">Sem espaços</th>
          </tr>
        </thead>
        <tbody>
          {contagem.linhas.filter((l) => l.id !== "total").map((l) => linha(l))}
        </tbody>
        {/* O Total fica preso no pé da tabela (R6m-1, polimento): com muitas partes, a lista rola e ele continua à vista. */}
        <tfoot>{contagem.linhas.filter((l) => l.id === "total").map((l) => linha(l))}</tfoot>
      </table>
    </Janela>
  );
}
