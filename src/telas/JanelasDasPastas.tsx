// As janelinhas das pastas dos trabalhos (parte 4b-2): para onde levar um
// trabalho e apagar uma pasta. O nome de uma pasta usa a janela do nome dos
// modelos (JanelasDosModelos.tsx). A conta fica em pastas.ts.

import { useState } from "react";
import Janela from "./Janela";
import { quantosTrabalhos, type DestinoDoTrabalho } from "./pastas";
import { Icone } from "../editor/icones";
import { nomeEntreAspas } from "../percurso/aspas";

interface PropsDeMover {
  nome: string;
  destinos: DestinoDoTrabalho[];
  /** Leva o trabalho; um erro fica escrito na janela, e ela continua aberta. */
  aoEscolher: (pasta: string | null) => Promise<void>;
  aoNovaPasta: () => void;
  aoCancelar: () => void;
}

/** "Mover para…": a lista geral e as pastas, e a opção de criar uma pasta nova. */
export function JanelaDeMover({ nome, destinos, aoEscolher, aoNovaPasta, aoCancelar }: PropsDeMover) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  const escolher = async (pasta: string | null) => {
    if (fazendo) return;
    setFazendo(true);
    setErro(null);
    try {
      await aoEscolher(pasta);
    } catch (e) {
      setErro((e as Error).message);
      setFazendo(false);
    }
  };
  return (
    <Janela idDoTitulo="titulo-de-mover" titulo={`Mover ${nomeEntreAspas(nome)} para…`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.pa-destino">
      <ul className="pa-destinos">
        {destinos.map((d) => (
          <li key={d.pasta ?? "nenhuma"}>
            <button type="button" className="pa-destino" disabled={fazendo} onClick={() => void escolher(d.pasta)}>
              <Icone nome="pasta" />
              <span>{d.rotulo}</span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="pa-destino" disabled={fazendo} onClick={aoNovaPasta}>
            <Icone nome="pastaMais" />
            <span>Nova pasta…</span>
          </button>
        </li>
      </ul>
      {erro && (
        <p className="erro-form" role="alert">
          {erro}
        </p>
      )}
      <div className="troca-botoes">
        <button type="button" className="btn" onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </Janela>
  );
}

interface PropsDeApagarPasta {
  pasta: string;
  quantos: number;
  aoConfirmar: () => Promise<void>;
  aoCancelar: () => void;
}

/** "Apagar a pasta?" (era "Desfazer a pasta?", R2d-2, M-60): os trabalhos voltam para a lista geral, e nenhum é apagado. */
export function JanelaDeApagarPasta({ pasta, quantos, aoConfirmar, aoCancelar }: PropsDeApagarPasta) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  return (
    <Janela idDoTitulo="titulo-de-apagar-pasta" titulo={`Apagar a pasta ${nomeEntreAspas(pasta)}?`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
      <p className="dica-form">
        {quantos === 0
          ? "A pasta está vazia e sai da lista."
          : `${quantosTrabalhos(quantos)} ${quantos === 1 ? "volta" : "voltam"} para a lista geral, e nenhum é apagado.`}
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
          Apagar a pasta
        </button>
      </div>
    </Janela>
  );
}

interface PropsDeApagarTrabalho {
  nome: string;
  /** No programa, o trabalho vai para a Lixeira do Windows; na prévia no navegador, sai da memória. */
  naLixeira: boolean;
  aoConfirmar: () => Promise<void>;
  aoCancelar: () => void;
}

/**
 * "Apagar o trabalho?" (R0c-12, percepção 11; regra 1 da reforma: tudo o que se cria se apaga). No programa, o
 * arquivo vai para a Lixeira do Windows, de onde volta; a frase diz isso, porque é o que decide. O foco começa no
 * "Cancelar".
 */
export function JanelaDeApagarTrabalho({ nome, naLixeira, aoConfirmar, aoCancelar }: PropsDeApagarTrabalho) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  return (
    <Janela idDoTitulo="titulo-de-apagar-trabalho" titulo={`Apagar o trabalho ${nomeEntreAspas(nome)}?`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
      <p className="dica-form">{naLixeira ? "O trabalho vai para a Lixeira do Windows. De lá, dá para recuperá-lo." : "O trabalho sai da prévia, e não dá para desfazer."}</p>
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
