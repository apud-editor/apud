// As escolhas do autor (5c-2, 14e), nas Configurações: os pontos em que a norma aceita mais de uma forma. Cada escolha é uma
// linha de um cartão (R6m-1): o nome à esquerda e o controle à direita (botões lado a lado se são poucas e curtas, senão uma
// lista); a explicação, curta ou longa, mora sempre no "?" do nome (R6m-1, polimento: nenhuma linha de explicação embaixo).

import { useEffect, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { Ajuda } from "../pecas/Ajuda";
import { avisoDosDados } from "../modelos/notas-das-regras";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import type { ItemDoMenu } from "../pecas/Menu";
import { comInicialMaiuscula, type EscolhaDoAutor } from "../referencias/escolhas";
import CartaoDeLinhas from "./CartaoDeLinhas";
import ListaDaJanela from "./ListaDaJanela";

interface Props {
  escolhas: EscolhaDoAutor[];
  nomeDaNorma: string;
  aoEscolher: (e: EscolhaDoAutor, valor: string) => void;
  /** As obras do trabalho, para o aviso de quando a escolha ainda não muda nada (5c-2: a sigla sem nenhuma sigla no cadastro). */
  referencias?: readonly Referencia[];
  /** O nome do primeiro cartão, quando as escolhas não vêm em grupos com nome ("Citação no texto"). */
  tituloDoPrimeiro?: string;
}

/** As escolhas do autor: os pontos em que a norma aceita mais de uma forma. Ficam nas Configurações do trabalho. */
export default function EscolhasDoAutor({ escolhas, nomeDaNorma, aoEscolher, referencias = [], tituloDoPrimeiro }: Props) {
  if (escolhas.length === 0) return <p className="pc-nota">A {nomeDaNorma} não tem escolhas para o autor neste ponto.</p>;
  return (
    // Dois nomes diferentes (R8a, linha 19): "Todas as configurações" tem um cartão que também se chama "Escolhas do autor".
    <section className="ed" aria-label={tituloDoPrimeiro ? `Escolhas do autor: ${tituloDoPrimeiro.toLowerCase()}` : "Escolhas do autor da página"}>
      {agrupar(escolhas).map((g, i) => (
        <CartaoDeLinhas key={g.nome ?? `solto-${i}`} {...(g.nome ? { titulo: g.nome } : i === 0 && tituloDoPrimeiro ? { titulo: tituloDoPrimeiro } : { "aria-label": "Escolhas" })}>
          {g.escolhas.map((e) => (
            <Escolha key={e.chave} e={e} aoEscolher={aoEscolher} referencias={referencias} />
          ))}
        </CartaoDeLinhas>
      ))}
    </section>
  );
}

/** As escolhas seguidas do mesmo grupo (14e, "Notas") ficam juntas; as outras vão soltas, como sempre. */
function agrupar(escolhas: EscolhaDoAutor[]): { nome?: string; escolhas: EscolhaDoAutor[] }[] {
  const saida: { nome?: string; escolhas: EscolhaDoAutor[] }[] = [];
  for (const e of escolhas) {
    const ultimo = saida[saida.length - 1];
    if (ultimo && ultimo.nome === e.grupo && (e.grupo || !ultimo.nome)) ultimo.escolhas.push(e);
    else saida.push({ ...(e.grupo ? { nome: e.grupo } : {}), escolhas: [e] });
  }
  return saida;
}

/** As opções de uma escolha, com o que a pessoa lê em cada uma. */
export function opcoesDaEscolha(e: EscolhaDoAutor): { valor: string; rotulo: string }[] {
  return e.opcoes.map((o) => ({ valor: o, rotulo: e.rotulos?.[o] ?? comInicialMaiuscula(o) }));
}

/** Poucas e curtas (até três, e 36 letras ao todo): botões lado a lado. Senão, uma lista. */
const cabemLadoALado = (opcoes: { rotulo: string }[]) => opcoes.length >= 2 && opcoes.length <= 3 && opcoes.reduce((n, o) => n + o.rotulo.length, 0) <= 36;

export function Escolha({ e, aoEscolher, referencias }: { e: EscolhaDoAutor; aoEscolher: Props["aoEscolher"]; referencias: readonly Referencia[] }) {
  const aviso = avisoDosDados(e.chave, e.atual, referencias);
  const id = `escolha-${e.chave}`.replace(/[^\w-]+/g, "-");
  const opcoes = opcoesDaEscolha(e);
  const texto = e.tipo === "texto";
  const lado = !texto && cabemLadoALado(opcoes);
  const mudou = e.atual !== e.padrao;
  const rotuloDoPadrao = opcoes.find((o) => o.valor === e.padrao)?.rotulo ?? e.padrao;
  // A explicação e a nota da norma moram no "?" do nome (R6m-1, polimento): nenhuma linha de explicação embaixo da escolha.
  const ajuda = [e.explicacao, e.nota].filter(Boolean).join(" ");
  const itens: ItemDoMenu[] = opcoes.map((o) => ({
    tipo: "item",
    id: o.valor,
    rotulo: o.rotulo,
    marcado: e.atual === o.valor,
    ...(o.valor === e.padrao && !e.rotulos ? { detalhe: "padrão da norma" } : {}),
    aoEscolher: () => aoEscolher(e, o.valor),
  }));
  return (
    <div className="pc-linha cfg-linha ed-linha" data-escolha={e.chave} data-chave={mudou ? `escolha/${e.chave}` : undefined} data-diferente={mudou ? "" : undefined} data-controle={lado ? "botoes" : texto ? "texto" : "lista"}>
      <div className="pc-rotulo-linha">
        {lado ? (
          <span className="pc-rotulo">{e.nome}</span>
        ) : (
          <label htmlFor={id} className="pc-rotulo">
            {e.nome}
          </label>
        )}
        {ajuda && <Ajuda nome={`Sobre ${e.nome}`} frase={ajuda} />}
        {mudou && !texto && <span className="pc-origem">Padrão da norma: {rotuloDoPadrao}</span>}
      </div>
      {mudou && (
        <Botao variante="quieto" altura={24} data-voltar="" onClick={() => aoEscolher(e, e.padrao)} data-dica="Volta à forma que a norma pede, neste trabalho.">
          Voltar ao padrão
        </Botao>
      )}
      <div className="pc-controle">
        {texto ? (
          <CampoDeTextoDaEscolha id={id} e={e} aoEscolher={aoEscolher} />
        ) : lado ? (
          <EscolhaEntrePoucas rotulo={e.nome} opcoes={opcoes} valor={e.atual} aoMudar={(v) => aoEscolher(e, v)} />
        ) : (
          <ListaDaJanela semCaixa id={id} rotulo={e.nome} valor={rotuloDoValor(opcoes, e.atual)} itens={itens} />
        )}
      </div>
      {aviso && (
        <p className="pc-fora" role="note">
          {aviso}
        </p>
      )}
    </div>
  );
}

const rotuloDoValor = (opcoes: { valor: string; rotulo: string }[], atual: string) => opcoes.find((o) => o.valor === atual)?.rotulo ?? atual;

/**
 * Uma escolha de texto livre (o título das notas de fim, 14e): grava ao sair do campo ou no Enter, e não a cada tecla.
 * Vazio volta ao valor do modelo.
 */
function CampoDeTextoDaEscolha({ id, e, aoEscolher }: { id: string; e: EscolhaDoAutor; aoEscolher: Props["aoEscolher"] }) {
  const [rascunho, setRascunho] = useState(e.atual);
  useEffect(() => setRascunho(e.atual), [e.atual]);
  const gravar = () => {
    const valor = rascunho.trim() || e.padrao;
    setRascunho(valor);
    if (valor !== e.atual) aoEscolher(e, valor);
  };
  return (
    <CampoDeTexto
      id={id}
      rotulo={e.nome}
      value={rascunho}
      onChange={setRascunho}
      onBlur={gravar}
      onKeyDown={(ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          gravar();
        }
      }}
    />
  );
}
