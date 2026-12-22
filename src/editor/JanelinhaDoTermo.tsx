// A janelinha de marcar um termo do índice remissivo (3n-4c-2), embaixo do trecho marcado, na peça `Janelinha` (R6m-1).
// É uma janelinha de escrever (R8e, linha 6): só "Salvar" e o Enter gravam; o Esc, o ✕, o clique fora e "Cancelar"
// fecham sem gravar. Com algo mudado, o Esc, o ✕ e o clique fora guardam o rascunho, com o aviso "Termo não salvo" e
// "Continuar". "Tirar do índice" desmarca. Os três campos: como o termo entra no índice (a forma, "Freud, Sigmund"), o
// subcabeçalho e se é um assunto ou um nome.

import { useMemo, useRef, useState } from "react";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Janelinha } from "../pecas/Janelinha";
import { noPonto } from "../pecas/posicao";
import type { EstadoDaMarcaDoIndice } from "./edicao-do-termo";
import { Teclas } from "../pecas/Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import type { DadosDoTermo } from "./termo-do-indice";

interface Props {
  estado: EstadoDaMarcaDoIndice;
  /** O trecho no texto: a janelinha abre embaixo dele e anda com ele quando a tela rola. */
  ancora?: () => Element | null;
  aoAplicar: (d: DadosDoTermo) => void;
  aoTirar: () => void;
  /** Fecha sem mudar nada ("Cancelar", ou nada mudou). */
  aoFechar: () => void;
  /** Fechou sem gravar (o Esc, o ✕, o clique fora, outra janelinha) com algo mudado: os campos, para o aviso (R8e). */
  aoGuardarRascunho?: (d: DadosDoTermo) => void;
}

export default function JanelinhaDoTermo({ estado, ancora, aoAplicar, aoTirar, aoFechar, aoGuardarRascunho }: Props) {
  const trecho = estado.trecho!;
  const [dados, setDados] = useState<DadosDoTermo>((estado.rascunho as DadosDoTermo | undefined) ?? trecho.dados);
  const mudou = dados.forma.trim() !== trecho.dados.forma.trim() || dados.sub.trim() !== trecho.dados.sub.trim() || dados.tipo !== trecho.dados.tipo;
  // Mais recente de tudo, para os fechamentos que vêm de fora do React.
  const ultimo = useRef({ dados, mudou });
  ultimo.current = { dados, mudou };
  const fechada = useRef(false);
  const salvar = (d: DadosDoTermo) => {
    if (fechada.current) return;
    fechada.current = true;
    aoAplicar(d);
  };
  /** O Esc, o ✕, o clique fora e outra janelinha: sem gravar; com algo mudado, o rascunho e o aviso. */
  const fecharSemGravar = () => {
    if (fechada.current) return;
    fechada.current = true;
    const { dados: d, mudou: m } = ultimo.current;
    if (m && aoGuardarRascunho) aoGuardarRascunho(d);
    else aoFechar();
  };
  const cancelar = () => {
    if (fechada.current) return;
    fechada.current = true;
    aoFechar();
  };

  useUmaJanelinhaPorVez(fecharSemGravar);

  // A janelinha abre embaixo do trecho (o elemento dele); sem ele (os testes), no ponto que a tela deu.
  const elemento = ancora?.() ?? null;
  const ancoraDaPeca = useMemo(() => (elemento ? { current: elemento } : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao]);

  return (
    <Janelinha nome="Marcar no índice" titulo="Marcar no índice" aoRolar="escrever" ancora={ancoraDaPeca} largura={340} aoFechar={fecharSemGravar}>
      <div
        className="jx-corpo"
        onKeyDown={(ev) => {
          // Enter num campo confirma; o Enter de um botão é do botão.
          if (ev.key === "Enter" && (ev.target as HTMLElement).tagName === "INPUT") {
            ev.preventDefault();
            salvar(dados);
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
          <span className="jx-acoes__fim">
            <Botao altura={28} onClick={cancelar}>
              Cancelar
            </Botao>
            <Botao variante="principal" altura={28} onClick={() => salvar(dados)}>
              Salvar
            </Botao>
          </span>
        </div>
        <Teclas dicas={[["Enter", "salva"], ["Esc", "fecha sem salvar"]]} />
      </div>
    </Janelinha>
  );
}
