import { useEffect, useId, useRef } from "react";
import type { DadosDoTrabalho } from "../documento/modelo";
import type { FormaDasAfiliacoes, QuandoNumerarAsAfiliacoes } from "../conversor/afiliacoes";
import { alternarLigacao, comNovaAfiliacao, comTextoDaAfiliacao, ligado, moverAfiliacao, previaDasAfiliacoes, semAfiliacao } from "./afiliacoes";

/** A forma das afiliações no trabalho, para a prévia (vem do modelo). */
export interface FormaNaTela {
  forma: FormaDasAfiliacoes;
  numeros: QuandoNumerarAsAfiliacoes;
}

/** O aviso da afiliação que não é de nenhum autor: na nota de rodapé ela não sai (não teria chamada). */
export function avisoDeNinguem(textos: string[], emNota: boolean): string {
  const uma = textos.length === 1;
  const quem = uma ? `“${textos[0]}” não é de nenhum autor` : `${textos.map((t) => `“${t}”`).join(", ")} não são de nenhum autor`;
  if (emNota) return `${quem}: na nota de rodapé, ${uma ? "ela não sai" : "elas não saem"}, porque não ${uma ? "teria" : "teriam"} chamada. Ligue-${uma ? "a" : "as"} a um autor pelos números.`;
  return `${quem}: ${uma ? "ela sai" : "elas saem"} no fim da lista, sem autor ligado.`;
}

const nomeDaAfiliacao =(d: DadosDoTrabalho, k: number) => d.afiliacoes?.[k]?.texto.trim() || `afiliação ${k + 1}`;
const nomeDoAutor = (d: DadosDoTrabalho, i: number) => d.autores[i]?.trim() || `autor ${i + 1}`;

/**
 * Os números das afiliações ao lado de um autor (etapa 3k-2): um botão por
 * afiliação, ligado quando ela é do autor. Clicar liga ou desliga. O número é
 * o lugar da afiliação na lista; os números do PDF seguem a ordem dos autores
 * (a prévia mostra como saem).
 */
export function MarcasDoAutor({ dados, autor, aoMudar }: { dados: DadosDoTrabalho; autor: number; aoMudar: (d: DadosDoTrabalho) => void }) {
  const lista = dados.afiliacoes ?? [];
  if (lista.length === 0) return null;
  return (
    <span className="marcas-do-autor" role="group" aria-label={`Afiliações de ${nomeDoAutor(dados, autor)}`}>
      {lista.map((_, k) => {
        const on = ligado(dados, autor, k);
        return (
          <button
            key={k}
            type="button"
            className={`marca-do-autor ${on ? "on" : ""}`}
            aria-pressed={on}
            aria-label={`Afiliação ${k + 1} (${nomeDaAfiliacao(dados, k)})`}
            title={`${on ? "Tirar" : "Pôr"} “${nomeDaAfiliacao(dados, k)}” em ${nomeDoAutor(dados, autor)}`}
            onClick={() => aoMudar(alternarLigacao(dados, autor, k))}
          >
            {k + 1}
          </button>
        );
      })}
    </span>
  );
}

/**
 * A lista das afiliações (etapa 3k-2): um campo por afiliação, com subir,
 * descer e apagar, "+ Afiliação" e a prévia de como sai no PDF. Usada em
 * Configurações › Dados e na peça Afiliação da Abertura (o mesmo dado). Cada
 * letra já muda os dados, como a banca.
 */
export default function ListaDeAfiliacoes({
  dados,
  aoMudar,
  forma,
  focarAoAbrir,
  comMarcasNosAutores,
}: {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  forma?: FormaNaTela;
  focarAoAbrir?: boolean;
  /** Na Abertura, a ligação com os autores aparece aqui, uma linha por autor (em Dados, ela fica ao lado de cada nome). */
  comMarcasNosAutores?: boolean;
}) {
  const base = useId();
  const lista = dados.afiliacoes ?? [];
  const campos = useRef<Array<HTMLInputElement | null>>([]);
  const focar = useRef<number | null>(focarAoAbrir ? Math.max(0, lista.findIndex((a) => !a.texto.trim())) : null);

  useEffect(() => {
    if (focar.current === null) return;
    const k = focar.current;
    focar.current = null;
    campos.current[k]?.focus();
  });

  const previa = forma ? previaDasAfiliacoes(dados, forma.forma, forma.numeros) : null;
  const variosAutores = dados.autores.length > 1;

  return (
    <div className="lista-de-afiliacoes">
      {lista.map((a, k) => (
        <div key={k} className="linha-afiliacao">
          <span className="numero-da-afiliacao" aria-hidden="true">
            {k + 1}
          </span>
          <input
            ref={(el) => {
              campos.current[k] = el;
            }}
            id={`${base}-afiliacao-${k}`}
            aria-label={`Afiliação ${k + 1}`}
            placeholder="Departamento, instituição"
            value={a.texto}
            autoComplete="off"
            onChange={(e) => aoMudar(comTextoDaAfiliacao(dados, k, e.target.value))}
          />
          <button type="button" className="mini" aria-label={`Subir a afiliação ${k + 1}`} disabled={k === 0} onClick={() => aoMudar(moverAfiliacao(dados, k, k - 1))}>
            ↑
          </button>
          <button type="button" className="mini" aria-label={`Descer a afiliação ${k + 1}`} disabled={k === lista.length - 1} onClick={() => aoMudar(moverAfiliacao(dados, k, k + 1))}>
            ↓
          </button>
          <button type="button" className="mini" aria-label={`Apagar a afiliação ${k + 1}`} onClick={() => aoMudar(semAfiliacao(dados, k))}>
            Apagar
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="mini"
          onClick={() => {
            focar.current = lista.length;
            aoMudar(comNovaAfiliacao(dados));
          }}
        >
          + Afiliação
        </button>
      </div>

      {comMarcasNosAutores && variosAutores && lista.length > 0 && (
        <div className="afiliacoes-dos-autores">
          {dados.autores.map((_, i) => (
            <div key={i} className="afiliacao-do-autor">
              <span className="nome-na-afiliacao">{nomeDoAutor(dados, i)}</span>
              <MarcasDoAutor dados={dados} autor={i} aoMudar={aoMudar} />
            </div>
          ))}
        </div>
      )}

      <p className="dica-form">
        {variosAutores
          ? "Os números ao lado de cada autor dizem de quem é cada afiliação. No PDF, os números seguem a ordem dos autores."
          : "Uma afiliação por linha, como deve sair. Apagando todas, a afiliação volta a ser o curso e a instituição."}
      </p>

      {previa && previa.linhas.length > 0 && (
        <div className="previa-das-afiliacoes" aria-label="Como sai no PDF">
          <span className="rotulo-da-previa">Como sai{previa.emNota ? " (as afiliações vão em nota de rodapé)" : ""}</span>
          {previa.autores && <span className="previa-autores">{previa.autores}</span>}
          {previa.linhas.map((l, i) => (
            <span key={i} className={`previa-afiliacao ${previa.emNota ? "em-nota" : ""}`}>
              {l}
            </span>
          ))}
        </div>
      )}
      {previa && previa.semAfiliacao.length > 0 && (
        <p className="dica-form" role="status">
          {previa.semAfiliacao.length === 1 ? `${previa.semAfiliacao[0]} ainda não tem afiliação` : `${previa.semAfiliacao.join(", ")} ainda não têm afiliação`}: {comMarcasNosAutores ? "marque os números ao lado do nome, acima." : "marque os números ao lado do nome, em Autores."}
        </p>
      )}
      {previa && previa.deNinguem.length > 0 && (
        <p className="aviso-form" role="status">
          {avisoDeNinguem(previa.deNinguem, forma?.forma === "nota de rodapé")}
        </p>
      )}
    </div>
  );
}
