// As janelas da tela Trabalhos (R6f), nas peças do sistema de design: o nome (nova pasta, renomear a pasta, renomear o
// trabalho) e a confirmação de apagar a pasta. Apagar um trabalho não pergunta (R3e): o aviso traz "Desfazer".

import { useState, type ReactNode } from "react";
import { Botao } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import { ConfirmacaoDePerda, Janela } from "../../pecas/Janela";
import { nomeEntreAspas } from "../../percurso/aspas";
import { quantosTrabalhos } from "../pastas";

interface PropsDoNome {
  titulo: string;
  rotuloDoCampo: string;
  inicial: string;
  /** O que impede o nome, ou nada. */
  problema?: (nome: string) => string | undefined;
  /** O nome pode ficar vazio (a nota de uma revisão do modelo, R6l). */
  opcional?: boolean;
  /** Uma frase antes do campo (o que o modelo novo leva, R6l). */
  explicacao?: ReactNode;
  /** O que vem entre o campo e os botões (uma opção a mais: "Usar o modelo novo neste trabalho"). */
  children?: ReactNode;
  botao: string;
  /** Faz o que a janela pede; um erro fica escrito na janela, e ela continua aberta. */
  aoConfirmar: (nome: string) => Promise<void>;
  aoCancelar: () => void;
}

/** A janela de um nome: o campo com o foco, o erro embaixo dele, "Cancelar" e o botão que confirma. Enter confirma. */
export function JanelaDoNome({ titulo, rotuloDoCampo, inicial, problema, opcional, explicacao, children, botao, aoConfirmar, aoCancelar }: PropsDoNome) {
  const [nome, setNome] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  const confirmar = async () => {
    if (fazendo) return;
    const p = problema?.(nome) ?? (nome.trim() || opcional ? undefined : "Escreva um nome.");
    if (p) {
      setErro(p);
      return;
    }
    setFazendo(true);
    setErro(null);
    try {
      await aoConfirmar(nome);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setFazendo(false);
    }
  };
  return (
    <Janela
      titulo={titulo}
      aoFechar={aoCancelar}
      largura={440}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" disabled={fazendo} onClick={() => void confirmar()}>
            {botao}
          </Botao>
        </>
      }
    >
      <form
        className="tt-janela-do-nome"
        onSubmit={(e) => {
          e.preventDefault();
          void confirmar();
        }}
      >
        {explicacao ? <p className="tt-janela-do-nome__explicacao">{explicacao}</p> : null}
        <label className="tt-janela-do-nome__rotulo" htmlFor="tt-campo-do-nome">
          {rotuloDoCampo}
        </label>
        <CampoDeTexto
          id="tt-campo-do-nome"
          rotulo={rotuloDoCampo}
          value={nome}
          data-foco-inicial
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "tt-erro-do-nome" : undefined}
          onChange={(v) => {
            setNome(v);
            setErro(null);
          }}
          onFocus={(e) => e.currentTarget.select()}
        />
        {erro ? (
          <p id="tt-erro-do-nome" className="tt-janela-do-nome__erro" role="alert">
            {erro}
          </p>
        ) : null}
        {children}
      </form>
    </Janela>
  );
}

/** "Apagar a pasta?" (M-60): os trabalhos voltam para a tela Trabalhos, fora das pastas, e nenhum é apagado. O foco começa
 * em "Cancelar"; o botão de confirmar é vermelho (R4b-4). */
export function JanelaDeApagarPasta({ pasta, quantos, aoConfirmar, aoCancelar }: { pasta: string; quantos: number; aoConfirmar: () => void; aoCancelar: () => void }) {
  return (
    <ConfirmacaoDePerda
      titulo={`Apagar a pasta ${nomeEntreAspas(pasta)}?`}
      frase={quantos === 0 ? "A pasta está vazia e sai da lista." : `${quantosTrabalhos(quantos)} ${quantos === 1 ? "sai" : "saem"} da pasta e ${quantos === 1 ? "fica" : "ficam"} em Trabalhos. Nenhum é apagado.`}
      rotuloDoPerigo="Apagar a pasta"
      aoConfirmar={aoConfirmar}
      aoCancelar={aoCancelar}
    />
  );
}
