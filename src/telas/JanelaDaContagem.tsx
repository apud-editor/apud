import type { Contagem } from "../documento/contagem";
import Janela from "./Janela";

const numero = (n: number) => n.toLocaleString("pt-BR");

/**
 * A contagem por parte (17c; decisão 37, ideia 12): só informação (decisão 11: o Apud não confere limites). As revistas
 * contam de jeitos diferentes; com tudo separado, a pessoa soma o que a revista pede. Os capítulos são uma divisão
 * do Texto: não entram no Total.
 */
export default function JanelaDaContagem({ contagem, aoFechar }: { contagem: Contagem; aoFechar: () => void }) {
  return (
    <Janela idDoTitulo="titulo-da-contagem" titulo="Contagem de palavras" aoFechar={aoFechar} classe="janela-contagem">
      <div className="contagem-corpo">
        <table className="contagem-tabela">
          <thead>
            <tr>
              <th scope="col">Parte</th>
              <th scope="col">Palavras</th>
              <th scope="col">Caracteres</th>
              <th scope="col">Sem espaços</th>
            </tr>
          </thead>
          <tbody>
            {contagem.linhas.map((l) => (
              <tr key={l.id} className={`${l.recuada ? "recuada" : ""}${l.id === "total" ? " total" : ""}`}>
                <th scope="row">{l.rotulo}</th>
                {l.semDados ? (
                  <td colSpan={3} className="sem-dados">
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
            ))}
          </tbody>
        </table>
      </div>
      <div className="acoes-form">
        <button type="button" className="btn primario" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </Janela>
  );
}
