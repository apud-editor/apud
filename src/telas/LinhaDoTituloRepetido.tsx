import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { listaDaAbertura } from "../forma/abertura-na-lista";
import type { Abertura, Bloco, DadosDoTrabalho } from "../documento/modelo";
import { tituloRepetido } from "../forma/abertura";
import type { ModeloResolvido } from "../modelos/tipos";
import { HistoricoDoTituloRepetido, naoRepetirAqui, repetirAqui, type TituloRepetidoDoDocumento } from "./titulo-repetido";

interface Props {
  modelo: ModeloResolvido;
  dados: DadosDoTrabalho;
  /** O "só este" de agora (o do título repetido, que fecha a Abertura na lista do trabalho). */
  valor: TituloRepetidoDoDocumento;
  aoMudar: (novo: TituloRepetidoDoDocumento) => void;
  /** O texto de agora: o título só se repete quando o texto não começa por ele. */
  lerBlocos?: () => Bloco[];
  /** Avisa quando o texto muda (a linha se refaz depois de uma pausa). */
  mudancas?: EventTarget;
  /** A abertura: a página de título no alto do texto (etapa 3k-1b) já mostra o título, e ele não se repete. */
  abertura?: Abertura;
}

/**
 * A linha fina do título repetido, no alto do texto (decisão 19, etapa 3j-2):
 * tudo o que sai no PDF aparece no editor. Na APA, o título do trabalho se
 * repete no começo do texto; aqui ele aparece como a linha "Página nova", em
 * cinza, sem ser um bloco do texto (o que a pessoa escreve não muda).
 *
 *  - Clicar e apertar Delete: "só este: não repetir". A linha fica apagada, com
 *    o botão "Repetir aqui" para voltar; o Ctrl+Z (Ctrl+Y refaz) também volta.
 *  - O texto já começa pelo título: a linha só avisa, em cinza.
 */
export default function LinhaDoTituloRepetido({ modelo, dados, valor, aoMudar, lerBlocos, mudancas, abertura }: Props) {
  const [blocos, setBlocos] = useState<Bloco[]>(() => lerBlocos?.() ?? []);
  useEffect(() => {
    if (!lerBlocos || !mudancas) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => setBlocos(lerBlocos()), 300);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, mudancas]);

  const historico = useRef(new HistoricoDoTituloRepetido());
  const raiz = useRef<HTMLDivElement>(null);
  // Depois de mudar, o cursor vai para o que a linha mostra agora (para o Ctrl+Z e o Delete seguintes).
  const focarDepois = useRef(false);
  useLayoutEffect(() => {
    if (!focarDepois.current) return;
    focarDepois.current = false;
    raiz.current?.querySelector<HTMLElement>("button")?.focus();
  });

  const linha = tituloRepetido(modelo, { dados, blocos: [...listaDaAbertura(abertura?.blocos ?? [], valor, modelo), ...blocos] });
  if (!linha) return null;

  const mudar = (novo: TituloRepetidoDoDocumento) => {
    historico.current.guardar(valor);
    focarDepois.current = true;
    aoMudar(novo);
  };
  const desfazer = () => {
    const r = historico.current.desfazer(valor);
    if (!r) return;
    focarDepois.current = true;
    aoMudar(r.valor);
  };
  const refazer = () => {
    const r = historico.current.refazer(valor);
    if (!r) return;
    focarDepois.current = true;
    aoMudar(r.valor);
  };
  const teclas = (ev: React.KeyboardEvent) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k === "z" && !ev.shiftKey) desfazer();
    else if (k === "y" || (k === "z" && ev.shiftKey)) refazer();
    else return;
    ev.preventDefault();
  };

  if (linha.sai) {
    return (
      <div ref={raiz} className="ab-titulo-repetido-lugar" onKeyDown={teclas}>
        <button
          type="button"
          className="ab-titulo-repetido"
          aria-label={`Título repetido no começo do texto: ${linha.texto}. Aperte Delete para não repetir neste trabalho.`}
          title="O PDF repete o título aqui. Clique e aperte Delete para não repetir só neste trabalho (Ctrl+Z desfaz). Para mudar o título, use Configurações › Dados."
          onKeyDown={(ev) => {
            if (ev.key !== "Delete" && ev.key !== "Backspace") return;
            ev.preventDefault();
            mudar(naoRepetirAqui(modelo, valor));
          }}
        >
          <span className="ab-titulo-repetido-rotulo">Título repetido</span>
          <span className="ab-titulo-repetido-texto">{linha.texto}</span>
        </button>
      </div>
    );
  }

  if (linha.motivo === "só este") {
    return (
      <div ref={raiz} className="ab-titulo-repetido-lugar" onKeyDown={teclas}>
        <div className="ab-titulo-repetido apagada" role="group" aria-label={`Título não repetido neste trabalho: ${linha.texto}`}>
          <span className="ab-titulo-repetido-rotulo">Título não repetido</span>
          <span className="ab-titulo-repetido-texto">{linha.texto}</span>
          <button type="button" className="ab-titulo-repetido-volta" title="Volta a repetir o título no começo do texto (Ctrl+Z também)" onClick={() => mudar(repetirAqui(modelo, valor))}>
            Repetir aqui
          </button>
        </div>
      </div>
    );
  }

  // Etapa 3k-1b: a página de título no alto do texto (MLA) já tem o título.
  const noAlto = linha.motivo === "a página de título fica no alto do texto";
  return (
    <div ref={raiz} className="ab-titulo-repetido-lugar">
      <div
        className="ab-titulo-repetido fixa"
        role="note"
        title={noAlto ? "A página de título fica no alto do texto, com o título: o PDF não o repete." : "O primeiro título do texto já é o título do trabalho: o PDF não o repete."}
      >
        <span className="ab-titulo-repetido-rotulo">Título repetido</span>
        <span className="ab-titulo-repetido-texto">
          {noAlto ? "A página de título está no alto do texto: o Apud não repete o título." : "O texto já começa pelo título: o Apud não o repete."}
        </span>
      </div>
    </div>
  );
}
