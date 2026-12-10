// A linha do painel (etapa 3e) e os controles de cada tipo, separados do PainelCompleto na 17d-1 para
// a janela de configurações desenhar a mesma linha, sem copiar código: o controle, "de onde vem",
// o aviso de fora da norma e "Voltar ao do modelo". Só desenha: quem escreve é quem usa (o painel, a janela).

import { useEffect, useRef, useState } from "react";
import { ehDestaqueOuPalavra, type LinhaDoPainel } from "../modelos/painel";
import { soANorma } from "../modelos/excecoes";
import { COMO_NO_TITULO } from "../modelos/valores";
import { elementoPeloId } from "../modelos/elementos";
import { avisoParaOModelo, type EdicaoDoModelo } from "./edicao-do-modelo";
import {
  destaqueDepoisDe,
  destaqueLigado,
  ehOPadraoDaNorma,
  PADRAO_DA_NORMA,
  linhaSoParaLer,
  linhasNaTela,
  opcoesDaLinha,
  partesDoDestaqueNaLinha,
  podeVoltarAoDoModelo,
  rotuloDaOpcao,
  valoresComuns,
  type ModoDoPainel,
} from "./painel-controles";

const nomeDoElemento = (id: string) => elementoPeloId(id)?.nome ?? id;

/** "da ABNT", "da APA", mas "do Em branco" (o modelo). */
const daOuDo = (nome: string) => (nome === "Em branco" ? "do" : "da");

export function Linha({
  l,
  rotulo,
  controle,
  valor,
  exemplo,
  modo,
  frase,
  edicao,
  aoEscrever,
  aoVoltar,
}: {
  l: LinhaDoPainel;
  rotulo: string;
  controle: ReturnType<typeof linhasNaTela>[number]["controle"];
  valor: string;
  /** A frase de exemplo da linha (etapa 3k-2), com o valor de agora. */
  exemplo?: string;
  modo: ModoDoPainel;
  frase: string;
  /** No Editor de modelo: o que o modelo escreve é "Alterado", e Voltar volta ao de cima. */
  edicao?: EdicaoDoModelo | null;
  aoEscrever: (texto: string) => void;
  aoVoltar: () => void;
}) {
  const soLer = linhaSoParaLer(l, modo);
  // No Editor de modelo, um valor que o elemento só segue (do Texto, por exemplo) volta no elemento de onde vem.
  const voltar = !soLer && podeVoltarAoDoModelo(l, modo) && !(edicao && l.onde && l.onde !== l.todosEm);
  const id = `pc-${l.todosEm}-${l.propriedade}`.replace(/[^\w-]+/g, "-");
  const fixa = l.situacao.tipo === "fixa" ? l.situacao : null;
  const soEste = l.temExcecao && modo === "este";
  const alterado = !!edicao && l.origem === "este trabalho";
  // O valor do modelo, sem mais nada, não precisa de linha ("Do modelo ABNT" embaixo de tudo era ruído): a origem é um selo
  // só para o que mudou ("Deste trabalho"), para o "só este" ("Só neste parágrafo") e para o que vale para o texto todo.
  // O modelo de base ("Em branco") nunca aparece num trabalho. O que o cadeado dizia vai no nome da linha.
  const deOndeVem = edicao ? `${daOuDo(edicao.nomeDeCima)} ${edicao.nomeDeCima}` : soEste || l.origem === "este trabalho" ? l.deOndeVem : "";
  const textoDaOrigem = [deOndeVem, l.doTrabalho && "vale para o texto todo"].filter(Boolean).join(" · ");
  const mostrarOrigem = !!edicao || !!textoDaOrigem;
  // Onde o valor está guardado, quando não é na própria linha: mudar em "Títulos" muda os cinco níveis.
  const dicaDaOrigem = !edicao && l.origem === "este trabalho" && l.onde && l.onde !== l.todosEm ? `Mudado neste trabalho, em ${nomeDoElemento(l.onde)}: vale para todos os iguais.` : l.origem === "este trabalho" ? "Mudado neste trabalho." : undefined;
  const dicaDaNorma = fixa ? `A ${fixa.norma} fixa este valor: “${fixa.pedido}” (${soANorma(fixa.origem)}). Você pode mudar; o ${edicao ? "modelo" : "trabalho"} sai da norma neste ponto.` : undefined;
  return (
    <div className={`pc-linha ${soLer ? "so-ler" : ""}`} data-propriedade={l.propriedade}>
      <div className="pc-rotulo-linha">
        <label htmlFor={id} className="pc-rotulo" title={dicaDaNorma}>
          {rotulo}
        </label>
        {alterado ? (
          <span className="pc-alterado" title={`O modelo ${edicao!.nome} muda este valor; o ${daOuDo(edicao!.nomeDeCima)} ${edicao!.nomeDeCima} é outro.`}>
            {l.onde && l.onde !== l.todosEm ? `Alterado em ${nomeDoElemento(l.onde)}` : "Alterado"}
          </span>
        ) : (
          mostrarOrigem && (
            <span className={`pc-origem ${soEste ? "so-este" : ""}`} title={dicaDaOrigem}>
              {soEste && <span className="pc-ponto" aria-hidden="true" />}
              {textoDaOrigem[0].toLocaleUpperCase("pt-BR") + textoDaOrigem.slice(1)}
            </span>
          )
        )}
      </div>
      <Controle l={l} controle={controle} id={id} valor={valor} desligado={soLer} aoEscrever={aoEscrever} />
      {soLer && <p className="pc-nota">Esta opção só muda para todos os iguais.</p>}
      {exemplo && <p className="pc-nota pc-exemplo">{exemplo}</p>}
      {l.nota && <p className="pc-nota pc-nota-da-regra">{l.nota}</p>}
      {l.foraDaNorma && !soLer && (
        <p className="pc-fora" role="note">
          {edicao ? avisoParaOModelo(l.foraDaNorma.aviso) : l.foraDaNorma.aviso}
        </p>
      )}
      {l.situacao.tipo === "escolha" && !l.foraDaNorma && !soLer && (
        <p className="pc-nota">
          A {l.situacao.norma} oferece: {l.situacao.opcoes.join(", ").replace(/\.$/, "")}.
        </p>
      )}
      {voltar && (
        <button
          type="button"
          className="pc-voltar"
          onClick={aoVoltar}
          title={edicao ? `Volta ao valor da ${edicao.nomeDeCima}, neste modelo.` : modo === "este" ? `Tira o “só este” desta opção: ${frase} volta a seguir o modelo.` : "Volta ao valor do modelo, neste trabalho."}
        >
          {edicao ? `Voltar ao da ${edicao.nomeDeCima}` : "Voltar ao do modelo"}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// O controle de cada tipo

function Controle({
  l,
  controle,
  id,
  valor,
  desligado,
  aoEscrever,
}: {
  l: LinhaDoPainel;
  controle: ReturnType<typeof linhasNaTela>[number]["controle"];
  id: string;
  valor: string;
  desligado: boolean;
  aoEscrever: (texto: string) => void;
}) {
  switch (controle) {
    case "chave": {
      const ligada = valor.trim().toLocaleLowerCase("pt-BR") === "sim";
      return (
        <button id={id} type="button" role="switch" aria-checked={ligada} disabled={desligado} className={`janelinha-chave pc-chave ${ligada ? "on" : ""}`} onClick={() => aoEscrever(ligada ? "não" : "sim")}>
          <span>{ligada ? "Sim" : "Não"}</span>
          <span className="janelinha-tg" aria-hidden="true" />
        </button>
      );
    }
    case "espaçamento": {
      // Como no Word: uma lista com os espaçamentos comuns e o "Personalizar…" para os outros múltiplos (1,25, 1,75…).
      return <ListaComPersonalizar id={id} l={l} comuns={ESPACAMENTOS_COMUNS} valor={valor} desligado={desligado} aoEscrever={aoEscrever} />;
    }
    case "botões":
    case "opções": {
      const opcoes = [...opcoesDaLinha(l)];
      const atual = opcoes.find((o) => o.toLocaleLowerCase("pt-BR") === valor.toLocaleLowerCase("pt-BR"));
      // Um valor que não está na lista (a fonte de um modelo antigo): aparece como o que vale, para não sumir.
      return (
        <SeletorComPadrao l={l} valor={atual ?? valor}>
          <select id={id} className="pc-select" value={atual ?? valor} disabled={desligado} onChange={(ev) => aoEscrever(ev.target.value)}>
            {!atual && <option value={valor}>{rotuloDaOpcao(valor, l.daNorma, valor)}</option>}
            {opcoes.map((o) => (
              <option key={o} value={o}>
                {rotuloDaOpcao(o, l.daNorma, valor)}
              </option>
            ))}
          </select>
        </SeletorComPadrao>
      );
    }
    case "destaque": {
      const partes = partesDoDestaqueNaLinha(l);
      // 3n-4c: o destaque do sumário aceita "como no título" (3n-2b): um botão a mais, que desliga os outros.
      const comoNoTitulo = ehDestaqueOuPalavra(l.tipo);
      const noTitulo = valor.trim().toLocaleLowerCase("pt-BR") === COMO_NO_TITULO;
      return (
        <div className="pc-destaque" role="group" aria-label={l.rotulo}>
          {comoNoTitulo && (
            <button type="button" aria-pressed={noTitulo} disabled={desligado} className={noTitulo ? "on" : ""} onClick={() => aoEscrever(COMO_NO_TITULO)}>
              Como no título
            </button>
          )}
          {partes.map((p) => {
            const ligado = destaqueLigado(valor, p);
            return (
              <button key={p} type="button" aria-pressed={ligado} disabled={desligado} className={ligado ? "on" : ""} onClick={() => aoEscrever(destaqueDepoisDe(valor, p))}>
                {p[0].toLocaleUpperCase("pt-BR") + p.slice(1)}
              </button>
            );
          })}
        </div>
      );
    }
    default: {
      const comuns = valoresComuns(l);
      if (comuns) return <ListaComPersonalizar id={id} l={l} comuns={comuns} valor={valor} desligado={desligado} aoEscrever={aoEscrever} />;
      return <Campo id={id} l={l} valor={valor} desligado={desligado} aoEscrever={aoEscrever} />;
    }
  }
}

/**
 * A lista com o "padrão" em cinza claro ao lado do valor, quando o valor de agora é o que a norma pede. O navegador
 * não deixa pintar só uma parte do texto da lista, então a palavra fica por cima, à direita, sem pegar o clique.
 */
function SeletorComPadrao({ l, valor, children }: { l: LinhaDoPainel; valor: string; children: React.ReactNode }) {
  const padrao = ehOPadraoDaNorma(valor, l.daNorma);
  return (
    <span className="pc-select-caixa">
      {children}
      {padrao && (
        <span className="pc-padrao" title={`O valor que a ${l.daNorma!.norma} pede`}>
          {PADRAO_DA_NORMA}
        </span>
      )}
    </span>
  );
}

/** Os espaçamentos entre linhas da lista (o que o modelo escreve: "simples", "1,5", "duplo"). */
const ESPACAMENTOS_COMUNS = ["simples", "1,15", "1,5", "duplo"] as const;

/** Uma entrada da lista que não é valor: abre o campo para escrever qualquer um. */
const PERSONALIZAR = "__personalizar__";

/**
 * Medida e espaço (4b-5, decisão 18): uma lista com os valores comuns e, no fim,
 * "Personalizar…", que abre o campo para qualquer valor que o modelo aceite.
 * O valor que não está na lista aparece como o que vale (e o campo abre com ele).
 */
function ListaComPersonalizar({ id, l, comuns, valor, desligado, aoEscrever }: { id: string; l: LinhaDoPainel; comuns: readonly string[]; valor: string; desligado: boolean; aoEscrever: (texto: string) => void }) {
  const [personalizando, setPersonalizando] = useState(false);
  // O campo fecha quando o valor mudou (o modelo aceitou); se o modelo recusou, fica aberto com o que a pessoa escreveu.
  useEffect(() => setPersonalizando(false), [valor]);
  const minusculo = valor.toLocaleLowerCase("pt-BR");
  const atual = comuns.find((o) => o.toLocaleLowerCase("pt-BR") === minusculo);
  return (
    <div className="pc-lista-personalizar">
      <SeletorComPadrao l={l} valor={atual ?? valor}>
        <select
          id={id}
          className="pc-select"
          value={atual ?? valor}
          disabled={desligado}
          onChange={(ev) => {
            if (ev.target.value === PERSONALIZAR) setPersonalizando(true);
            else {
              setPersonalizando(false);
              aoEscrever(ev.target.value);
            }
          }}
        >
          {!atual && <option value={valor}>{rotuloDaOpcao(valor, l.daNorma, valor)}</option>}
          {comuns.map((o) => (
            <option key={o} value={o}>
              {rotuloDaOpcao(o, l.daNorma, valor)}
            </option>
          ))}
          <option value={PERSONALIZAR}>Personalizar…</option>
        </select>
      </SeletorComPadrao>
      {personalizando && (
        <Campo
          id={`${id}-personalizar`}
          l={l}
          valor={valor}
          desligado={desligado}
          aoEscrever={aoEscrever}
          aoFechar={() => setPersonalizando(false)}
          comFoco
        />
      )}
    </div>
  );
}

/** Medida, quantidade, texto e lista: um campo que escreve ao sair dele ou ao apertar Enter. Esc desfaz. */
function Campo({ id, l, valor, desligado, aoEscrever, aoFechar, comFoco }: { id: string; l: LinhaDoPainel; valor: string; desligado: boolean; aoEscrever: (texto: string) => void; aoFechar?: () => void; comFoco?: boolean }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => setRascunho(valor), [valor]);
  // Esc desfaz: o blur que vem logo depois não pode escrever o rascunho (o estado ainda é o de antes do Esc).
  const desfez = useRef(false);
  const confirmar = () => {
    if (desfez.current) {
      desfez.current = false;
      setRascunho(valor);
      aoFechar?.();
      return;
    }
    if (rascunho.trim() === valor.trim() || !rascunho.trim()) {
      setRascunho(valor);
      aoFechar?.();
      return;
    }
    aoEscrever(rascunho);
  };
  return (
    <input
      id={id}
      className="pc-campo"
      type="text"
      value={rascunho}
      disabled={desligado}
      autoFocus={comFoco}
      title={l.tipo}
      onChange={(ev) => setRascunho(ev.target.value)}
      onBlur={confirmar}
      onKeyDown={(ev) => {
        if (ev.key === "Enter") ev.currentTarget.blur();
        if (ev.key === "Escape") {
          ev.stopPropagation();
          desfez.current = true;
          setRascunho(valor);
          ev.currentTarget.blur();
        }
      }}
    />
  );
}
