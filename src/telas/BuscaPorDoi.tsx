// A busca pelo DOI e o e-mail do Crossref (da gaveta, desde a 5d; na 5e-5 passou a servir também à
// aba "Biblioteca" da tela inicial). A busca não salva nada: achando, quem usa abre o formulário
// já preenchido, e a pessoa confere e salva.

import { useEffect, useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { gravarEmailDeContato, lerEmailDeContato } from "../referencias/contato";
import { buscarPorDoi, type Consultador } from "../referencias/buscaDoi";
import { resumoDaReferencia } from "../referencias/lista";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";

interface Props {
  /** As fontes de agora: um DOI que já está entre elas não vira outra igual. */
  referencias: readonly Referencia[];
  /** Quem consulta o Crossref. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** O Crossref achou: a fonte a conferir e os avisos do que olhar. */
  aoAchar: (referencia: Referencia, avisos: string[]) => void;
  /** O DOI já existe: a pessoa quer editar a fonte que está lá. */
  aoEditarRepetida: (existente: Referencia) => void;
}

/** O que a busca pelo DOI mostra abaixo do campo. */
type EstadoDoDoi =
  | { tipo: "parado" }
  | { tipo: "buscando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "repetida"; existente: Referencia };

export default function BuscaPorDoi({ referencias, consultar, aoAchar, aoEditarRepetida }: Props) {
  const [textoDoi, setTextoDoi] = useState("");
  const [estadoDoi, setEstadoDoi] = useState<EstadoDoDoi>({ tipo: "parado" });
  // A busca em andamento. Fechar a tela (ou cancelar) a interrompe.
  const buscaEmCurso = useRef<AbortController | null>(null);
  useEffect(() => () => buscaEmCurso.current?.abort(), []);

  const buscarDoi = async () => {
    buscaEmCurso.current?.abort();
    const controle = new AbortController();
    buscaEmCurso.current = controle;
    setEstadoDoi({ tipo: "buscando" });
    const desfecho = await buscarPorDoi(textoDoi, referencias as Referencia[], controle.signal, consultar);
    // Cancelada, ou já começou outra busca: esta resposta não vale mais.
    if (buscaEmCurso.current !== controle) return;
    buscaEmCurso.current = null;
    switch (desfecho.tipo) {
      case "achou":
        // Abre o formulário já preenchido. Nada é salvo: a pessoa confere e salva.
        setEstadoDoi({ tipo: "parado" });
        setTextoDoi("");
        aoAchar(desfecho.referencia, desfecho.avisos);
        break;
      case "repetida":
        setEstadoDoi({ tipo: "repetida", existente: desfecho.existente });
        break;
      case "erro":
        setEstadoDoi({ tipo: "erro", mensagem: desfecho.mensagem });
        break;
      case "cancelada":
        setEstadoDoi({ tipo: "parado" });
        break;
    }
  };

  const cancelarBusca = () => {
    buscaEmCurso.current?.abort();
    buscaEmCurso.current = null;
    setEstadoDoi({ tipo: "parado" });
  };

  const buscando = estadoDoi.tipo === "buscando";
  const esperaDoCrossref = useEspera(buscando);

  return (
    <>
      <form
        className="doi-busca"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!buscando) void buscarDoi();
        }}
      >
        <label className="gaveta-rotulo" htmlFor="doi-da-fonte">
          Buscar pelo DOI
        </label>
        <div className="doi-linha">
          <input
            id="doi-da-fonte"
            value={textoDoi}
            placeholder="Cole o DOI aqui"
            autoComplete="off"
            spellCheck={false}
            readOnly={buscando}
            aria-invalid={estadoDoi.tipo === "erro" ? true : undefined}
            aria-describedby={estadoDoi.tipo === "erro" ? "doi-erro" : undefined}
            onChange={(ev) => {
              setTextoDoi(ev.target.value);
              if (estadoDoi.tipo === "erro" || estadoDoi.tipo === "repetida") setEstadoDoi({ tipo: "parado" });
            }}
          />
          {buscando ? (
            <button type="button" className="btn" onClick={cancelarBusca}>
              Cancelar
            </button>
          ) : (
            <button type="submit" className="btn primario">
              Buscar
            </button>
          )}
        </div>
        {estadoDoi.tipo === "parado" && (
          <p className="dica-form">Cole o DOI, ou o endereço https://doi.org/…. O Apud busca os dados no Crossref e abre a fonte para você conferir antes de salvar.</p>
        )}
        {(buscando || esperaDoCrossref.visivel) && (
          <p className="dica-form" role="status">
            {esperaDoCrossref.visivel && <AbelhaDaEspera pronto={esperaDoCrossref.pronto} aoTerminar={esperaDoCrossref.terminou} />}
            Buscando no Crossref{esperaDoCrossref.visivel ? "" : "…"}
          </p>
        )}
        {estadoDoi.tipo === "erro" && (
          <p className="erro-doi" id="doi-erro" role="alert">
            {estadoDoi.mensagem}
          </p>
        )}
        {estadoDoi.tipo === "repetida" && (
          <div className="doi-repetida" role="status">
            <p>Este DOI já está nas suas fontes. Não criei outra igual:</p>
            <p className="fonte-texto">
              <b>{resumoDaReferencia(estadoDoi.existente).autores}</b> ({resumoDaReferencia(estadoDoi.existente).ano})
              <br />
              {resumoDaReferencia(estadoDoi.existente).titulo}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                aoEditarRepetida(estadoDoi.existente);
                setEstadoDoi({ tipo: "parado" });
                setTextoDoi("");
              }}
            >
              Editar essa fonte
            </button>
          </div>
        )}
      </form>

      <EmailDoCrossref />
    </>
  );
}

/**
 * O e-mail da pessoa para o Crossref (opcional). Fica só neste computador e só
 * vai junto com a busca pelo DOI: o Crossref responde melhor a quem se identifica.
 */
function EmailDoCrossref() {
  const [guardado, setGuardado] = useState(() => lerEmailDeContato());
  const [texto, setTexto] = useState(guardado);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const mudou = texto.trim() !== guardado;

  const guardar = () => {
    const r = gravarEmailDeContato(texto);
    if (!r.ok) {
      setAviso({ tipo: "erro", texto: r.erro });
      return;
    }
    setGuardado(r.email);
    setTexto(r.email);
    setAviso({ tipo: "ok", texto: r.email ? "E-mail guardado. As próximas buscas vão com ele." : "E-mail apagado. As buscas continuam funcionando, sem ele." });
  };

  return (
    <details className="email-crossref">
      <summary className="dica-form">{guardado ? `E-mail para o Crossref: ${guardado}` : "E-mail para o Crossref (opcional)"}</summary>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          guardar();
        }}
      >
        <p className="dica-form">
          O Crossref responde mais rápido e com mais estabilidade a quem se identifica. O e-mail fica só neste computador e só vai junto com a
          busca pelo DOI, para o Crossref. Sem ele, a busca funciona do mesmo jeito.
        </p>
        <div className="doi-linha">
          <input
            id="email-do-crossref"
            type="email"
            aria-label="Seu e-mail para o Crossref"
            placeholder="nome@exemplo.com"
            autoComplete="email"
            spellCheck={false}
            value={texto}
            aria-invalid={aviso?.tipo === "erro" ? true : undefined}
            onChange={(ev) => {
              setTexto(ev.target.value);
              setAviso(null);
            }}
          />
          <button type="submit" className="btn" disabled={!mudou}>
            {texto.trim() || !guardado ? "Guardar" : "Apagar"}
          </button>
        </div>
        {aviso && (
          <p className={aviso.tipo === "erro" ? "erro-doi" : "dica-form"} role={aviso.tipo === "erro" ? "alert" : "status"}>
            {aviso.texto}
          </p>
        )}
      </form>
    </details>
  );
}
