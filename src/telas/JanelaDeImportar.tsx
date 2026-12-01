// A janela de importar um modelo que alguém mandou (parte 4b-3, decisão 6):
// diz o que vai entrar, o que o Apud avisou ao conferir e, quando a pessoa já
// tem um modelo igual mais velho, pergunta se atualiza o dela ou guarda o
// recebido como cópia. A conta é de modelos/importar.ts.

import { useState } from "react";
import type { PlanoDeImportacao } from "../modelos/importar";
import Janela from "./Janela";
import { resumoDoPlano } from "./mandar-e-importar";

interface Props {
  /** O nome do arquivo que a pessoa escolheu. */
  arquivo: string;
  /** O que vai acontecer com a escolha de agora. */
  plano: PlanoDeImportacao;
  /**
   * O plano se a pessoa atualizar o dela. A pergunta sai dele, e não de `plano`:
   * com "guardar como cópia" o plano não atualiza nada, e a pergunta sumiria
   * junto, sem a pessoa poder voltar atrás.
   */
  planoSeAtualizar: PlanoDeImportacao;
  /** Atualizar o modelo que a pessoa já tem (o padrão) ou guardar o recebido como cópia. */
  atualizar: boolean;
  aoMudarAtualizar: (atualizar: boolean) => void;
  /** Grava; um erro fica escrito na janela, e ela continua aberta. */
  aoImportar: () => Promise<void>;
  aoCancelar: () => void;
}

export default function JanelaDeImportar({ arquivo, plano, planoSeAtualizar, atualizar, aoMudarAtualizar, aoImportar, aoCancelar }: Props) {
  const r = resumoDoPlano(plano);
  const pergunta = resumoDoPlano(planoSeAtualizar).atualizam;
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);

  const importar = async () => {
    setFazendo(true);
    setErro(null);
    try {
      await aoImportar();
    } catch (e) {
      setErro((e as Error).message);
      setFazendo(false);
    }
  };

  return (
    <Janela idDoTitulo="titulo-de-importar" titulo={`Importar o modelo “${r.nome}”`} aoFechar={aoCancelar} classe="janela-do-nome janela-de-importar" focoInicial="button.primario, button.btn">
      <p className="dica-form">
        O arquivo <b>{arquivo}</b> foi conferido: está inteiro e é de um Apud que este sabe ler.
      </p>
      {r.entram.length > 0 && (
        <p className="dica-form im-linha">
          <b>{r.entram.length === 1 ? "Vai entrar nos seus modelos:" : "Vão entrar nos seus modelos:"}</b> {r.entram.map((n) => `“${n}”`).join(", ")}
          {r.entram.length > 1 && " (o modelo e os modelos de onde ele vem)"}.
        </p>
      )}
      {planoSeAtualizar.atualiza && (
        <fieldset className="grupo-form im-pergunta">
          <legend>Você já tem {pergunta.length === 1 ? "este modelo" : "estes modelos"}, numa revisão mais velha</legend>
          <label className="opcao-escolha">
            <input type="radio" name="atualizar-ao-importar" checked={atualizar} onChange={() => aoMudarAtualizar(true)} />
            <span>
              Atualizar {pergunta.length === 1 ? "o meu" : "os meus"}
              <span className="im-pequeno">
                {" "}
                ({pergunta.map((a) => `“${a.nome}”: revisão ${a.de} → ${a.para}`).join("; ")}). Os trabalhos feitos com {pergunta.length === 1 ? "ele" : "eles"} vão mostrar o que mudou, e você escolhe.
              </span>
            </span>
          </label>
          <label className="opcao-escolha">
            <input type="radio" name="atualizar-ao-importar" checked={!atualizar} onChange={() => aoMudarAtualizar(false)} />
            <span>
              Guardar o recebido como cópia
              <span className="im-pequeno"> (com “(recebido)” no nome), sem mexer no meu.</span>
            </span>
          </label>
        </fieldset>
      )}
      {plano.avisos.length > 0 && (
        <ul className="im-avisos" aria-label="O que o Apud avisa">
          {plano.avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      {erro && (
        <p className="erro-form" role="alert">
          {erro}
        </p>
      )}
      <div className="troca-botoes">
        <button type="button" className="btn" onClick={aoCancelar}>
          {r.nadaMuda ? "Fechar" : "Cancelar"}
        </button>
        {!r.nadaMuda && (
          <button type="button" className="btn primario" disabled={fazendo} onClick={() => void importar()}>
            Importar
          </button>
        )}
      </div>
    </Janela>
  );
}
