// A linha do painel (etapa 3e) e os controles de cada tipo, separados do PainelCompleto na 17d-1 para
// a janela de configurações desenhar a mesma linha, sem copiar código: o controle, o cadeado, "de onde vem",
// o aviso de fora da norma e "Voltar ao do modelo". Só desenha: quem escreve é quem usa (o painel, a janela).

import { useEffect, useRef, useState } from "react";
import { ehDestaqueOuPalavra, type LinhaDoPainel } from "../modelos/painel";
import { soANorma } from "../modelos/excecoes";
import { COMO_NO_TITULO } from "../modelos/valores";
import { elementoPeloId } from "../modelos/elementos";
import { avisoParaOModelo, type EdicaoDoModelo } from "./edicao-do-modelo";
import { Icone } from "./icones";
import {
  destaqueDepoisDe,
  destaqueLigado,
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
  return (
    <div className={`pc-linha ${soLer ? "so-ler" : ""}`} data-propriedade={l.propriedade}>
      <div className="pc-rotulo-linha">
        <label htmlFor={id} className="pc-rotulo">
          {rotulo}
        </label>
        {fixa && (
          <span className="pc-cadeado" title={`A ${fixa.norma} fixa este valor: “${fixa.pedido}” (${soANorma(fixa.origem)}). Mudar tira o ${edicao ? "modelo" : "trabalho"} da norma neste ponto.`}>
            <Icone nome="cadeado" tamanho={13} />
            <span className="oculto">A norma fixa este valor</span>
          </span>
        )}
        {alterado ? (
          <span className="pc-alterado" title={`O modelo ${edicao!.nome} muda este valor; o ${daOuDo(edicao!.nomeDeCima)} ${edicao!.nomeDeCima} é outro.`}>
            {l.onde && l.onde !== l.todosEm ? `Alterado em ${nomeDoElemento(l.onde)}` : "Alterado"}
          </span>
        ) : (
          <span className={`pc-origem ${soEste ? "so-este" : ""}`}>
            {soEste && <span className="pc-ponto" aria-hidden="true" />}
            {edicao ? `${daOuDo(edicao.nomeDeCima)} ${edicao.nomeDeCima}` : l.deOndeVem}
            {l.doTrabalho && " · vale para o texto todo"}
          </span>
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
      const opcoes: Array<[string, string, boolean]> = [
        ["1", "simples", valor === "simples"],
        ["1,5", "1,5", valor === "1,5"],
        ["2", "duplo", valor === "duplo"],
      ];
      // Os múltiplos que não têm botão (1,15, 1,25…) valem pelo "Personalizar…", como na janelinha.
      return <EspacamentoComPersonalizar id={id} l={l} opcoes={opcoes} valor={valor} desligado={desligado} aoEscrever={aoEscrever} />;
    }
    case "botões": {
      const opcoes = opcoesDaLinha(l).map((o): [string, string, boolean] => [o, o, o.toLocaleLowerCase("pt-BR") === valor.toLocaleLowerCase("pt-BR")]);
      return <Botoes id={id} rotulo={l.rotulo} opcoes={opcoes} desligado={desligado} aoEscolher={aoEscrever} />;
    }
    case "opções": {
      const opcoes = [...opcoesDaLinha(l)];
      const atual = opcoes.find((o) => o.toLocaleLowerCase("pt-BR") === valor.toLocaleLowerCase("pt-BR"));
      // Um valor que não está na lista (a fonte de um modelo antigo): aparece como o que vale, para não sumir.
      return (
        <select id={id} className="pc-select" value={atual ?? valor} disabled={desligado} onChange={(ev) => aoEscrever(ev.target.value)}>
          {!atual && <option value={valor}>{rotuloDaOpcao(valor, l.daNorma)}</option>}
          {opcoes.map((o) => (
            <option key={o} value={o}>
              {rotuloDaOpcao(o, l.daNorma)}
            </option>
          ))}
        </select>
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
        {!atual && <option value={valor}>{rotuloDaOpcao(valor, l.daNorma)}</option>}
        {comuns.map((o) => (
          <option key={o} value={o}>
            {rotuloDaOpcao(o, l.daNorma)}
          </option>
        ))}
        <option value={PERSONALIZAR}>Personalizar…</option>
      </select>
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

/** O espaçamento entre linhas: os três botões e, ao lado, o "Personalizar…" para os outros múltiplos (1,15, 1,25…). */
function EspacamentoComPersonalizar({ id, l, opcoes, valor, desligado, aoEscrever }: { id: string; l: LinhaDoPainel; opcoes: Array<[string, string, boolean]>; valor: string; desligado: boolean; aoEscrever: (texto: string) => void }) {
  const [personalizando, setPersonalizando] = useState(false);
  useEffect(() => setPersonalizando(false), [valor]);
  const proprio = !opcoes.some(([, , ativa]) => ativa);
  return (
    <div className="pc-lista-personalizar">
      <Botoes id={id} rotulo={l.rotulo} opcoes={opcoes} desligado={desligado} aoEscolher={aoEscrever} />
      <button
        type="button"
        className={`janelinha-personalizar-botao ${proprio ? "on" : ""}`}
        aria-expanded={personalizando}
        aria-label={`Personalizar: ${l.rotulo}`}
        disabled={desligado}
        onClick={() => setPersonalizando((a) => !a)}
      >
        Personalizar…{proprio && valor ? <span className="janelinha-personalizar-valor"> · {valor}</span> : null}
      </button>
      {personalizando && <Campo id={`${id}-personalizar`} l={l} valor={valor} desligado={desligado} aoEscrever={aoEscrever} aoFechar={() => setPersonalizando(false)} comFoco />}
    </div>
  );
}

function Botoes({ id, rotulo, opcoes, desligado, aoEscolher }: { id: string; rotulo: string; opcoes: Array<[string, string, boolean]>; desligado: boolean; aoEscolher: (escrito: string) => void }) {
  return (
    <div id={id} className="janelinha-seg pc-botoes" role="group" aria-label={rotulo}>
      {opcoes.map(([rotulo, escrito, ativa]) => (
        <button key={escrito} type="button" className={ativa ? "on" : ""} aria-pressed={ativa} disabled={desligado} onClick={() => aoEscolher(escrito)}>
          {rotulo[0].toLocaleUpperCase("pt-BR") + rotulo.slice(1)}
        </button>
      ))}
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
