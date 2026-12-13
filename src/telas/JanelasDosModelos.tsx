// As janelas pequenas da galeria dos modelos (parte 4b-1): o nome de um modelo
// (salvar como modelo, novo modelo, duplicar, renomear) e a confirmação de
// apagar. A conta (o que pode, o que não pode) fica em modelos/galeria.ts.

import { useState, type ReactNode } from "react";
import { listarComE } from "../perfis/texto";
import Janela from "./Janela";
import { nomeEntreAspas } from "../percurso/aspas";

interface PropsDoNome {
  titulo: string;
  explicacao?: ReactNode;
  inicial: string;
  /** O que impede o nome (vazio, repetido…), ou undefined. */
  problema: (nome: string) => string | undefined;
  /** O texto do botão que confirma ("Salvar o modelo", "Renomear"). */
  botao: string;
  /**
   * Um segundo jeito de confirmar, ao lado do principal (o "Só criar" do Novo
   * modelo, quando o principal é "Criar e editar"). Enter confirma pelo principal.
   */
  outroBotao?: { rotulo: string; aoConfirmar: (nome: string) => Promise<void> };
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
export function JanelaDoNome({ titulo, explicacao, inicial, problema, botao, outroBotao, aoConfirmar, aoCancelar, children, rotuloDoCampo = "Nome do modelo", classeExtra }: PropsDoNome) {
  const [nome, setNome] = useState(inicial);
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  const motivo = problema(nome);

  const confirmar = async (fazer = aoConfirmar) => {
    setTentou(true);
    if (motivo || fazendo) return;
    setFazendo(true);
    setErro(null);
    try {
      await fazer(nome.trim().replace(/\s+/g, " "));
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
          {outroBotao && (
            <button type="button" className="btn" disabled={fazendo} onClick={() => void confirmar(outroBotao.aoConfirmar)}>
              {outroBotao.rotulo}
            </button>
          )}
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
  /** Os modelos da pessoa que vêm deste (herdam dele ou tiram dele as citações): passam a valer sozinhos. */
  vemDele?: string[];
  aoConfirmar: () => Promise<void>;
  aoCancelar: () => void;
}

/** O que acontece com os modelos que vêm do apagado, numa frase (ou nada, se nenhum vem dele). */
export function fraseDeQuemVemDele(nome: string, vemDele: string[]): string | undefined {
  if (!vemDele.length) return undefined;
  return vemDele.length === 1
    ? `O modelo ${listarComE(vemDele)} vem dele e passa a valer sozinho, com tudo o que tirava de ${nomeEntreAspas(nome)}.`
    : `Os modelos ${listarComE(vemDele)} vêm dele e passam a valer sozinhos, com tudo o que tiravam de ${nomeEntreAspas(nome)}.`;
}

/** "Apagar o modelo?", com o que acontece com os trabalhos e com os modelos que vêm dele. */
export function JanelaDeApagar({ nome, vemDele = [], aoConfirmar, aoCancelar }: PropsDeApagar) {
  const frase = fraseDeQuemVemDele(nome, vemDele);
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  return (
    <Janela idDoTitulo="titulo-de-apagar" titulo={`Apagar o modelo ${nomeEntreAspas(nome)}?`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
      <p className="dica-form">
        O arquivo do modelo sai da pasta, e não dá para desfazer. Os trabalhos feitos com ele continuam abrindo iguais: cada um leva uma cópia do modelo dentro do arquivo.
      </p>
      {frase && <p className="dica-form">{frase}</p>}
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
