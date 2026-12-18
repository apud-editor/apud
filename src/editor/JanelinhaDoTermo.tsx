// A janelinha de marcar um termo do índice remissivo (3n-4c-2), embaixo do trecho marcado, na peça `Janelinha` (R6m-1):
// clicar fora ou no ✕ aplica o que foi mudado, Esc descarta, "Tirar do índice" desmarca. Os três campos: como o termo entra
// no índice (a forma, "Freud, Sigmund"), o subcabeçalho e se é um assunto ou um nome.

import { useEffect, useMemo, useRef, useState } from "react";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Janelinha } from "../pecas/Janelinha";
import { noPonto } from "../pecas/posicao";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import { Teclas } from "./Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import type { DadosDoTermo } from "./termo-do-indice";

interface Props {
  estado: EstadoDaMarcaDoIndice;
  /** O trecho no texto: a janelinha abre embaixo dele e anda com ele quando a tela rola. */
  ancora?: () => Element | null;
  aoAplicar: (d: DadosDoTermo) => void;
  aoTirar: () => void;
  /** Fecha sem mudar nada. */
  aoFechar: () => void;
}

export default function JanelinhaDoTermo({ estado, ancora, aoAplicar, aoTirar, aoFechar }: Props) {
  const trecho = estado.trecho!;
  const [dados, setDados] = useState<DadosDoTermo>(trecho.dados);
  const mudou = dados.forma.trim() !== trecho.dados.forma.trim() || dados.sub.trim() !== trecho.dados.sub.trim() || dados.tipo !== trecho.dados.tipo;
  // Mais recente de tudo, para os fechamentos que vêm de fora do React.
  const ultimo = useRef({ dados, mudou });
  ultimo.current = { dados, mudou };
  // O Esc descarta; o ✕ e o clique fora gravam só o que a pessoa mudou (marcar uma palavra sem mexer nos campos, o termo
  // é o próprio texto, pede o OK). Quem sabe qual foi o Esc é um ouvinte de captura, que roda antes de tudo.
  const descartando = useRef(false);
  const fechada = useRef(false);
  const aplicarOuFechar = () => {
    if (fechada.current) return;
    fechada.current = true;
    const { dados: d, mudou: m } = ultimo.current;
    if (m) aoAplicar(d);
    else aoFechar();
  };
  const aoFecharAJanelinha = () => {
    if (descartando.current) {
      fechada.current = true;
      aoFechar();
    } else aplicarOuFechar();
  };

  useUmaJanelinhaPorVez(aplicarOuFechar);

  useEffect(() => {
    const aoApertarEsc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      descartando.current = true;
      setTimeout(() => (descartando.current = false));
    };
    document.addEventListener("keydown", aoApertarEsc, true);
    return () => document.removeEventListener("keydown", aoApertarEsc, true);
  }, []);

  // A janelinha abre embaixo do trecho (o elemento dele); sem ele (os testes), no ponto que a tela deu.
  const elemento = ancora?.() ?? null;
  const ancoraDaPeca = useMemo(() => (elemento ? { current: elemento } : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao]);

  return (
    <Janelinha nome="Marcar no índice" titulo="Marcar no índice" ancora={ancoraDaPeca} largura={340} aoFechar={aoFecharAJanelinha}>
      <div
        className="jx-corpo"
        onKeyDown={(ev) => {
          // Enter num campo confirma; o Enter de um botão é do botão.
          if (ev.key === "Enter" && (ev.target as HTMLElement).tagName === "INPUT") {
            ev.preventDefault();
            fechada.current = true;
            aoAplicar(dados);
          }
        }}
      >
        <p className="jx-trecho">
          <span className="jx-rotulo">Termo</span> “{trecho.texto}”
        </p>
        <label className="jx-campo" htmlFor="jt-forma">
          <span className="jx-rotulo">Como entra no índice</span>
          <CampoDeTexto id="jt-forma" rotulo="Como entra no índice" value={dados.forma} placeholder={trecho.texto} onChange={(v) => setDados({ ...dados, forma: v })} />
        </label>
        <label className="jx-campo" htmlFor="jt-sub">
          <span className="jx-rotulo">Subcabeçalho</span>
          <CampoDeTexto id="jt-sub" rotulo="Subcabeçalho" value={dados.sub} placeholder="Opcional" onChange={(v) => setDados({ ...dados, sub: v })} />
        </label>
        <EscolhaEntrePoucas
          rotulo="Lista do índice"
          opcoes={[
            { valor: "assunto", rotulo: "Assunto" },
            { valor: "nome", rotulo: "Nome" },
          ]}
          valor={dados.tipo}
          aoMudar={(v) => setDados({ ...dados, tipo: v })}
        />
        <div className="jx-acoes">
          {trecho.jaMarcado ? (
            <Botao variante="quieto" altura={28} onClick={aoTirar}>
              Tirar do índice
            </Botao>
          ) : (
            <span />
          )}
          <Botao variante="principal" altura={28} onClick={() => aoAplicar(dados)}>
            OK
          </Botao>
        </div>
        <Teclas className="arroba-teclas" dicas={[["Enter", "confirma"], ["Esc", "fecha sem mudar"]]} />
      </div>
    </Janelinha>
  );
}
