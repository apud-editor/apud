import { useEffect, useId, useRef, useState } from "react";
import type { DadosDoTrabalho } from "../documento/modelo";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import type { FormaDasAfiliacoes, QuandoNumerarAsAfiliacoes } from "../forma/afiliacoes";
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
            data-dica={`${on ? "Tirar" : "Pôr"} “${nomeDaAfiliacao(dados, k)}” em ${nomeDoAutor(dados, autor)}`}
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
  previaRecolhida,
}: {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  forma?: FormaNaTela;
  focarAoAbrir?: boolean;
  /** Na Abertura, a ligação com os autores aparece aqui, uma linha por autor (em Dados, ela fica ao lado de cada nome). */
  comMarcasNosAutores?: boolean;
  /** A prévia de como sai fica fechada atrás de "Ver como sai" (R6m-1, polimento; em Dados). Sem isto, ela fica sempre à vista, como na Abertura. */
  previaRecolhida?: boolean;
}) {
  const [previaAberta, setPreviaAberta] = useState(false);
  const base = useId();
  const lista = dados.afiliacoes ?? [];
  const focar = useRef<number | null>(focarAoAbrir ? Math.max(0, lista.findIndex((a) => !a.texto.trim())) : null);

  useEffect(() => {
    if (focar.current === null) return;
    const k = focar.current;
    focar.current = null;
    document.getElementById(`${base}-afiliacao-${k}`)?.focus();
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
          <CampoDeTexto
            id={`${base}-afiliacao-${k}`}
            rotulo={`Afiliação ${k + 1}`}
            placeholder="Departamento, instituição"
            value={a.texto}
            autoComplete="off"
            onChange={(v) => aoMudar(comTextoDaAfiliacao(dados, k, v))}
          />
          <BotaoDeIcone nome={`Subir a afiliação ${k + 1}`} icone="subir" altura={28} data-mover="cima" disabled={k === 0} onClick={() => aoMudar(moverAfiliacao(dados, k, k - 1))} />
          <BotaoDeIcone nome={`Descer a afiliação ${k + 1}`} icone="descer" altura={28} data-mover="baixo" disabled={k === lista.length - 1} onClick={() => aoMudar(moverAfiliacao(dados, k, k + 1))} />
          <BotaoDeIcone nome={`Apagar a afiliação ${k + 1}`} icone="fechar" altura={28} perigoso onClick={() => aoMudar(semAfiliacao(dados, k))} />
        </div>
      ))}
      <div className="la-botoes">
        <Botao
          variante="quieto"
          altura={28}
          data-parada=""
          onClick={() => {
            focar.current = lista.length;
            aoMudar(comNovaAfiliacao(dados));
          }}
        >
          + Afiliação
        </Botao>
        {previaRecolhida && previa && previa.linhas.length > 0 && (
          <Botao variante="quieto" altura={28} icone={previaAberta ? "abrir-lista" : "seta-direita"} aria-expanded={previaAberta} onClick={() => setPreviaAberta((a) => !a)}>
            Ver como sai
          </Botao>
        )}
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

      {!previaRecolhida && (
        <p className="pc-nota">
          {variosAutores
            ? "Os números ao lado de cada autor dizem de quem é cada afiliação. No PDF, os números seguem a ordem dos autores."
            : "Uma afiliação por linha, como deve sair. Apagando todas, a afiliação volta a ser o curso e a instituição."}
        </p>
      )}

      {previa && previa.linhas.length > 0 && (!previaRecolhida || previaAberta) && (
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
        <p className="pc-nota" role="status">
          {previa.semAfiliacao.length === 1 ? `${previa.semAfiliacao[0]} ainda não tem afiliação` : `${previa.semAfiliacao.join(", ")} ainda não têm afiliação`}: {comMarcasNosAutores ? "marque os números ao lado do nome, acima." : "marque os números ao lado do nome, em Autores."}
        </p>
      )}
      {previa && previa.deNinguem.length > 0 && (
        <p className="af-aviso" role="status">
          {avisoDeNinguem(previa.deNinguem, forma?.forma === "nota de rodapé")}
        </p>
      )}
    </div>
  );
}
