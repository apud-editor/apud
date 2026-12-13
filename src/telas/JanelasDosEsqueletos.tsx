// As janelas dos esqueletos de texto no editor (etapa 16d): "Esqueleto…" (do menu Inserir: escolher e pôr no
// texto, "Inserir aqui" ou "Substituir o conteúdo"), "Salvar como esqueleto…" e a confirmação de apagar um
// esqueleto da pessoa.

import { useState } from "react";
import type { Esqueleto, EsqueletoDisponivel } from "../esqueletos/esqueleto";
import type { ModoDoEsqueleto } from "../editor/dica-da-secao";
import EscolhaDoEsqueleto from "./EscolhaDoEsqueleto";
import { problemaDoNomeDoEsqueleto, type EsqueletosDisponiveis } from "./esqueletos-disponiveis";
import Janela from "./Janela";
import { nomeEntreAspas } from "../percurso/aspas";
import { JanelaDoNome } from "./JanelasDosModelos";

interface PropsDoEsqueleto {
  disponiveis: EsqueletosDisponiveis;
  /** O texto de agora não tem nada escrito: "Substituir o conteúdo" não perde nada e não precisa perguntar. */
  textoSemNada: boolean;
  aoPor: (esqueleto: Esqueleto, modo: ModoDoEsqueleto) => void;
  aoApagar: (e: EsqueletoDisponivel) => void;
  aoCancelar: () => void;
}

/**
 * "Esqueleto…": escolhe um esqueleto e o põe no texto. "Inserir aqui" entra no lugar do cursor; "Substituir o
 * conteúdo" troca o texto todo, e antes pergunta (o Ctrl+Z desfaz).
 */
export function JanelaDoEsqueleto({ disponiveis, textoSemNada, aoPor, aoApagar, aoCancelar }: PropsDoEsqueleto) {
  const [escolhido, setEscolhido] = useState(disponiveis.doApud[0]?.id ?? "");
  const [perguntando, setPerguntando] = useState(false);
  const esqueleto = [...disponiveis.doApud, ...disponiveis.daPessoa].find((e) => e.id === escolhido);

  if (perguntando && esqueleto) {
    return (
      <Janela idDoTitulo="titulo-do-esqueleto" titulo="Substituir o conteúdo?" aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
        <p className="dica-form">
          O texto que você escreveu sai do lugar e as seções do esqueleto {nomeEntreAspas(esqueleto.esqueleto.nome)} entram no lugar dele. Se mudar de ideia, o Ctrl+Z traz o texto de volta.
        </p>
        <div className="troca-botoes">
          <button type="button" className="btn" onClick={() => setPerguntando(false)}>
            Voltar
          </button>
          <button type="button" className="btn perigo" onClick={() => aoPor(esqueleto.esqueleto, "substituir")}>
            Substituir
          </button>
        </div>
      </Janela>
    );
  }

  return (
    <Janela idDoTitulo="titulo-do-esqueleto" titulo="Esqueleto de texto" aoFechar={aoCancelar} classe="janela-do-esqueleto" focoInicial="input:checked">
      <p className="dica-form">
        As seções de um tipo de trabalho, cada uma com uma orientação em cinza que some quando você escreve. A orientação não sai no PDF nem no Word, e o esqueleto não muda o modelo.
      </p>
      <div className="lista-do-esqueleto">
        <EscolhaDoEsqueleto disponiveis={disponiveis} escolhido={escolhido} aoEscolher={setEscolhido} aoApagar={aoApagar} umaColuna />
      </div>
      <div className="troca-botoes">
        <button type="button" className="btn" onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="button" className="btn" disabled={!esqueleto} onClick={() => (textoSemNada ? aoPor(esqueleto!.esqueleto, "substituir") : setPerguntando(true))}>
          Substituir o conteúdo
        </button>
        <button type="button" className="btn primario" disabled={!esqueleto} onClick={() => aoPor(esqueleto!.esqueleto, "aqui")}>
          Inserir aqui
        </button>
      </div>
    </Janela>
  );
}

interface PropsDeSalvar {
  disponiveis: EsqueletosDisponiveis;
  /** Quantas seções e quantas orientações o esqueleto levaria, para a janela dizer. */
  resumo: { secoes: number; orientacoes: number };
  aoSalvar: (nome: string) => Promise<void>;
  aoCancelar: () => void;
}

/** "Salvar como esqueleto…": o nome, e o que vai e o que não vai. */
export function JanelaDeSalvarComoEsqueleto({ disponiveis, resumo, aoSalvar, aoCancelar }: PropsDeSalvar) {
  const frase = `${resumo.secoes === 1 ? "1 seção" : `${resumo.secoes} seções`}${resumo.orientacoes ? `, ${resumo.orientacoes === 1 ? "1 com orientação" : `${resumo.orientacoes} com orientação`}` : ""}`;
  return (
    <JanelaDoNome
      titulo="Salvar como esqueleto"
      explicacao={`Guarda os títulos do trabalho, com o nível, e a orientação das seções que ainda estão vazias. O texto não vai. Vão ${frase}.`}
      inicial=""
      rotuloDoCampo="Nome do esqueleto"
      problema={(nome) => problemaDoNomeDoEsqueleto(nome, disponiveis)}
      botao="Salvar o esqueleto"
      aoCancelar={aoCancelar}
      aoConfirmar={aoSalvar}
    />
  );
}

interface PropsDeApagar {
  nome: string;
  aoConfirmar: () => Promise<void>;
  aoCancelar: () => void;
}

/** "Apagar o esqueleto?": o arquivo sai da pasta; os trabalhos que usaram o esqueleto não mudam. */
export function JanelaDeApagarEsqueleto({ nome, aoConfirmar, aoCancelar }: PropsDeApagar) {
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  return (
    <Janela idDoTitulo="titulo-de-apagar-esqueleto" titulo={`Apagar o esqueleto ${nomeEntreAspas(nome)}?`} aoFechar={aoCancelar} classe="janela-do-nome" focoInicial="button.btn:not(.perigo)">
      <p className="dica-form">O arquivo do esqueleto sai da pasta, e não dá para desfazer. Os trabalhos que já usaram o esqueleto não mudam.</p>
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

