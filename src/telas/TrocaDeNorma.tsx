import { useState } from "react";
import type { TipoDaAbertura } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import { Janela } from "../pecas/Janela";
import { Selecionar } from "../pecas/Selecionar";
import { quemPede } from "./abertura";
import { rotuloDeVoltar, TITULO_NO_COMECO, type ItemDaTroca, type PerguntaDaTroca } from "./troca-de-norma";

interface Props {
  pergunta: PerguntaDaTroca;
  /** A resposta: o que tirar da abertura (o texto fica guardado), o que pôr e se o texto começa pelo título do trabalho. */
  aoAplicar: (tirar: TipoDaAbertura[], por: TipoDaAbertura[], comOTitulo: boolean) => void;
  /** "Manter as folhas" (ou "Deixar como está", sem folhas na pergunta): o modelo novo fica, e a abertura não muda; tudo continua saindo no PDF. */
  aoManter: () => void;
  /** O nome do modelo de antes, para o botão de voltar. */
  nomeDeAntes: string;
  /** "Voltar à …" (e Esc, e o ✕): desfaz a troca de modelo (R14b). */
  aoVoltar: () => void;
}

/**
 * A pergunta depois de trocar a norma (paridade entre as normas): o que a nova
 * norma não pede (marcado para tirar) e o que ela põe num trabalho novo
 * (marcado para pôr). Nada muda sem a pessoa escolher. (R6m-1: na peça `Janela`; os círculos são os de "Selecionar".)
 */
export default function TrocaDeNorma({ pergunta, aoAplicar, aoManter, nomeDeAntes, aoVoltar }: Props) {
  // O que perderia algo além do texto (a arrumação de uma folha, a ficha posta) começa desmarcado.
  const [tirar, setTirar] = useState(() => new Set(pergunta.naoPede.filter((i) => !i.perde).map((i) => i.tipo)));
  const [por, setPor] = useState(() => new Set(pergunta.comecaCom.map((i) => i.tipo)));
  const [comOTitulo, setComOTitulo] = useState(!!pergunta.tituloNoComeco);
  const quem = quemPede(pergunta.norma);

  const alternar = (conjunto: Set<TipoDaAbertura>, mudar: (s: Set<TipoDaAbertura>) => void, t: TipoDaAbertura) => {
    const novo = new Set(conjunto);
    if (novo.has(t)) novo.delete(t);
    else novo.add(t);
    mudar(novo);
  };

  // Quando a janela só oferece o título no começo do texto (R14h), não há folhas para manter.
  const temFolhas = pergunta.naoPede.length + pergunta.comecaCom.length > 0;
  const mudancas = tirar.size + por.size + (comOTitulo ? 1 : 0);
  const textoDoAplicar = mudancas === 0 ? "Aplicar" : mudancas === 1 ? "Aplicar 1 mudança" : `Aplicar ${mudancas} mudanças`;
  // Os que perderiam mais que o texto vêm em outro grupo, desmarcados: o nome diz por quê.
  const simples = pergunta.naoPede.filter((i) => !i.perde);
  const comPerda = pergunta.naoPede.filter((i) => i.perde);
  const linha = (i: ItemDaTroca, conjunto: Set<TipoDaAbertura>, mudar: (s: Set<TipoDaAbertura>) => void) => (
    <label key={i.tipo} className="je-item" data-dica={i.perde}>
      <Selecionar nome={i.rotulo} marcado={conjunto.has(i.tipo)} aoMudar={() => alternar(conjunto, mudar, i.tipo)} />
      <span className="je-item__nome">{i.rotulo}</span>
      {i.perde && <Etiqueta tom="cinza">{i.perde.startsWith("a ficha") ? "perde a ficha posta" : "perde o arranjo da folha"}</Etiqueta>}
    </label>
  );

  return (
    <Janela
      titulo={`O trabalho agora segue a ${pergunta.norma}`}
      aoFechar={aoVoltar}
      largura={640}
      acoes={
        <>
          <Botao altura={36} onClick={aoVoltar}>
            {rotuloDeVoltar(nomeDeAntes)}
          </Botao>
          <Botao altura={36} onClick={aoManter}>
            {temFolhas ? "Manter as folhas" : "Deixar como está"}
          </Botao>
          <Botao altura={36} variante="principal" data-foco-inicial onClick={() => aoAplicar([...tirar], [...por], comOTitulo)}>
            {textoDoAplicar}
          </Botao>
        </>
      }
    >
      <div className="je-form">
        {pergunta.naoPede.length > 0 && (
          <fieldset className="je-grupo">
            <legend className="je-pergunta">
              {quem} não pede {pergunta.naoPede.length === 1 ? "este elemento" : `estes ${pergunta.naoPede.length} elementos`}
            </legend>
            <p className="je-dica">Os marcados saem da abertura; o texto escrito fica guardado e volta em “Adicionar à abertura”.</p>
            {simples.length > 0 && <div className="je-itens">{simples.map((i) => linha(i, tirar, setTirar))}</div>}
          </fieldset>
        )}
        {comPerda.length > 0 && (
          <fieldset className="je-grupo">
            <legend className="je-pergunta">Ficam, para não perder o que você arrumou</legend>
            <div className="je-itens">{comPerda.map((i) => linha(i, tirar, setTirar))}</div>
          </fieldset>
        )}
        {(pergunta.comecaCom.length > 0 || pergunta.tituloNoComeco) && (
          <fieldset className="je-grupo">
            <legend className="je-pergunta">{quem} já traz, num trabalho novo</legend>
            <div className="je-itens">
              {pergunta.comecaCom.map((i) => linha(i, por, setPor))}
              {pergunta.tituloNoComeco && (
                <label className="je-item">
                  <Selecionar nome={TITULO_NO_COMECO} marcado={comOTitulo} aoMudar={() => setComOTitulo((v) => !v)} />
                  <span className="je-item__nome">{TITULO_NO_COMECO}</span>
                </label>
              )}
            </div>
          </fieldset>
        )}
      </div>
    </Janela>
  );
}
