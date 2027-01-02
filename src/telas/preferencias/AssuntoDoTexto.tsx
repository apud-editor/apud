// "Texto na tela" nas Preferências (R20c): como a pessoa vê o texto neste computador. A amostra fica parada no alto do miolo
// enquanto as linhas deste assunto rolam, e sobe com o resto ao passar para o seguinte. Tudo vale na hora.

import { useEffect, useRef } from "react";
import { Ajuda } from "../../pecas/Ajuda";
import { Botao } from "../../pecas/Botao";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Interruptor } from "../../pecas/Interruptor";
import { ALINHAMENTOS, ESPACOS, FUNDOS, LARGURAS, LETRAS, TEXTO_PADRAO, mudarTextoNaTela, noPadrao, useTextoEscolhido } from "../../tema/texto-na-tela";
import ZoomNoRodape from "../ZoomNoRodape";
import { ZOOM_NORMAL, tamanhoNormalDoTexto, useZoomMostrado } from "../zoom-do-texto";
import { Assunto } from "./Assunto";

export const FRASE_DO_TEXTO_NA_TELA = "Muda só o jeito de ver o texto neste computador. O PDF e o Word seguem o modelo do trabalho.";

export function AssuntoDoTexto({ mostrar }: { mostrar: boolean }) {
  const texto = useTextoEscolhido();
  const zoom = useZoomMostrado();
  const secao = useRef<HTMLElement>(null);
  const amostra = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (mostrar) secao.current?.scrollIntoView?.({ block: "start" });
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    amostra.current?.style.setProperty("zoom", String(zoom / 100));
  }, [zoom]);

  return (
    <Assunto
      secao={secao}
      data-texto-na-tela
      icone="texto-na-tela"
      titulo="Texto na tela"
      ajuda={<Ajuda nome="O que o Texto na tela muda" frase={FRASE_DO_TEXTO_NA_TELA} />}
      acao={
        noPadrao(texto) && zoom === ZOOM_NORMAL ? null : (
          <Botao
            variante="quieto"
            altura={28}
            onClick={() => {
              mudarTextoNaTela(TEXTO_PADRAO);
              tamanhoNormalDoTexto();
            }}
          >
            Voltar às opções iniciais
          </Botao>
        )
      }
    >
      <div className="pf-amostra-presa">
        <div className="pf-amostra" lang="pt-BR" aria-hidden="true">
          <div className="pf-amostra__texto">
            <p ref={amostra}>
              Quem escreve um trabalho acadêmico passa mais tempo relendo do que digitando, e confere se a citação sustenta o que o texto afirma <span className="citacao">(Moraes; Teixeira, 2021)</span>.
            </p>
          </div>
        </div>
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Letra</span>
        <EscolhaEntrePoucas rotulo="Letra" opcoes={LETRAS.map((l) => ({ valor: l.valor, rotulo: l.rotulo, dica: l.fonte }))} valor={texto.letra} aoMudar={(letra) => mudarTextoNaTela({ letra })} />
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Tamanho</span>
        <ZoomNoRodape />
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Espaço entre linhas</span>
        <EscolhaEntrePoucas rotulo="Espaço entre linhas" opcoes={[...ESPACOS]} valor={texto.espaco} aoMudar={(espaco) => mudarTextoNaTela({ espaco })} />
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Alinhamento</span>
        <EscolhaEntrePoucas rotulo="Alinhamento" opcoes={[...ALINHAMENTOS]} valor={texto.alinhamento} aoMudar={(alinhamento) => mudarTextoNaTela({ alinhamento })} />
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Largura do texto</span>
        <EscolhaEntrePoucas rotulo="Largura do texto" opcoes={[...LARGURAS]} valor={texto.largura} aoMudar={(largura) => mudarTextoNaTela({ largura })} />
      </div>
      <div className="pf-linha">
        <span className="pf-linha__nome">Fundo</span>
        <EscolhaEntrePoucas
          rotulo="Fundo"
          opcoes={FUNDOS.map((f) => ({ valor: f.valor, rotulo: f.rotulo, antes: <span className="pf-bolinha" data-fundo-da-bolinha={f.valor} aria-hidden="true" /> }))}
          valor={texto.fundo}
          aoMudar={(fundo) => mudarTextoNaTela({ fundo })}
        />
      </div>
      <div className="pf-linha pf-linha--interruptor">
        <Interruptor ligado={texto.afastadas} aoMudar={(afastadas) => mudarTextoNaTela({ afastadas })}>
          Letras mais afastadas
        </Interruptor>
      </div>
      <div className="pf-linha pf-linha--interruptor">
        <Interruptor ligado={texto.linhaNoMeio} aoMudar={(linhaNoMeio) => mudarTextoNaTela({ linhaNoMeio })}>
          Linha do cursor no meio da tela
        </Interruptor>
      </div>
    </Assunto>
  );
}
