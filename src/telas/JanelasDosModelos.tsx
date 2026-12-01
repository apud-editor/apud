// As janelas pequenas da galeria dos modelos (parte 4b-1): o nome de um modelo
// (salvar como modelo, novo modelo, duplicar, renomear) e a confirmação de
// apagar. A conta (o que pode, o que não pode) fica em modelos/galeria.ts.

import { useState, type ReactNode } from "react";
import Janela from "./Janela";

interface PropsDoNome {
  titulo: string;
  explicacao?: ReactNode;
  inicial: string;
  /** O que impede o nome (vazio, repetido…), ou undefined. */
  problema: (nome: string) => string | undefined;
  /** O texto do botão que confirma ("Salvar o modelo", "Renomear"). */
  botao: string;
  /** Faz o que a janela pede; um erro fica escrito na janela, e ela continua aberta. */
  aoConfirmar: (nome: string) => Promise<void>;
  aoCancelar: () => void;
  /** O que vem entre o campo e os botões (uma opção a mais). */
  children?: ReactNode;
  /** O nome do campo (4b-2: as pastas dos trabalhos usam esta janela também). */
  rotuloDoCampo?: string;
  /** Uma classe a mais na janela (4b-4: a do novo modelo é mais larga). */
  classeExtra?: string;
}

/** A janela que pede o nome de um modelo, com o motivo quando o nome não serve. */
export function JanelaDoNome({ titulo, explicacao, inicial, problema, botao, aoConfirmar, aoCancelar, children, rotuloDoCampo = "Nome do modelo", classeExtra }: PropsDoNome) {
  const [nome, setNome] = useState(inicial);
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  const motivo = problema(nome);

  const confirmar = async () => {
    setTentou(true);
    if (motivo || fazendo) return;
    setFazendo(true);
    setErro(null);
    try {
      await aoConfirmar(nome.trim().replace(/\s+/g, " "));
    } catch (e) {
      setErro((e as Error).message);
      setFazendo(false);
    }
  };

  return (
    <Janela idDoTitulo="titulo-do-nome" titulo={titulo} aoFechar={aoCancelar} classe={`janela-do-nome ${classeExtra ?? ""}`} focoInicial="input">
      {explicacao && <p className="dica-form">{explicacao}</p>}
      <form
        className="janela-do-nome-form"
        onSubmit={(e) => {
          e.preventDefault();
          void confirmar();
        }}
      >
        <label className="campo-form">
          <span>{rotuloDoCampo}</span>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            aria-invalid={tentou && !!motivo}
            aria-describedby={tentou && motivo ? "problema-do-nome" : undefined}
            maxLength={120}
          />
        </label>
        {tentou && motivo && (
          <p id="problema-do-nome" className="erro-campo">
            {motivo}
          </p>
        )}
        {children}
        {erro && (
          <p className="erro-form" role="alert">
            {erro}
          </p>
        )}
        <div className="troca-botoes">
          <button type="button" className="btn" onClick={aoCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn primario" disabled={fazendo}>
            {botao}
          </button>
        </div>
      </form>
    </Janela>
  );
}

interface PropsDeApagar {
  nome: string;
  aoConfirmar: () => Promise<void>;
  aoCancelar: () => void;
}

/** "Apagar o modelo?", com o que acontece com os trabalhos. */
export function JanelaDeApagar({ nome, aoConfirmar, aoCancelar }: PropsDeApagar) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  return (
    <Janela idDoTitulo="titulo-de-apagar" titulo={`Apagar o modelo “${nome}”?`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
      <p className="dica-form">
        O arquivo do modelo sai da pasta, e não dá para desfazer. Os trabalhos feitos com ele continuam abrindo iguais: cada um leva uma cópia do modelo dentro do arquivo.
      </p>
      {erro && (
        <p className="erro-form" role="alert">
          {erro}
        </p>
      )}
      <div className="troca-botoes">
        <button type="button" className="btn" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn perigo"
          disabled={fazendo}
          onClick={async () => {
            setFazendo(true);
            setErro(null);
            try {
              await aoConfirmar();
            } catch (e) {
              setErro((e as Error).message);
              setFazendo(false);
            }
          }}
        >
          Apagar
        </button>
      </div>
    </Janela>
  );
}
