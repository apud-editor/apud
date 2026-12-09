// O painel completo (etapa 3e): todas as opções do elemento onde está o cursor, numa
// gaveta à direita. Só desenha: lê painelDoElemento e escreve pelas funções do
// motor (mudarSoEste, mudarTodos, tirarExcecao), como a janelinha do ⚙.
//
// - "Todos os iguais" muda o elemento inteiro, neste trabalho (as escolhas do
//   trabalho); "Só este" põe uma exceção no bloco do cursor.
// - Cada linha mostra o controle do tipo, de onde vem o valor, o cadeado quando a
//   norma fixa, o aviso quando sai da norma e "Voltar ao do modelo".
// - No fim, recolhido, "O que a norma diz": regras que o Apud guarda sem aplicar sozinho.
// - Segue o bloco do cursor. Vale no PDF; o editor não imita o PDF (veja a Prévia).

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Excecoes } from "../documento/modelo";
import { ABAS, ehDestaqueOuPalavra, painelDoElemento, type Aba, type LinhaDoPainel, type Painel } from "../modelos/painel";
import { soANorma } from "../modelos/excecoes";
import { COMO_NO_TITULO } from "../modelos/valores";
import type { ModeloResolvido } from "../modelos/tipos";
import type { MudarTodos } from "./Ajustes";
import { explicacaoDaLinha, explicacaoDaSecao } from "./exemplos-do-painel";
import { avisoParaOModelo, useEdicaoDoModelo, type EdicaoDoModelo } from "./edicao-do-modelo";
import { elementoPeloId } from "../modelos/elementos";

const nomeDoElemento = (id: string) => elementoPeloId(id)?.nome ?? id;
import { Icone } from "./icones";
import type { Escrita } from "./janelinha";
import {
  completarValor,
  destaqueDepoisDe,
  destaqueLigado,
  escreveEmTodos,
  escreverSoEsteNoAlvo,
  escritaDaLinha,
  linhaSoParaLer,
  linhasNaTela,
  opcoesDaLinha,
  partesDoDestaqueNaLinha,
  podeVoltarAoDoModelo,
  rotuloDaOpcao,
  valoresComuns,
  secoesDaAba,
  valorDoModeloNaLinha,
  valorNaTela,
  voltarSoEsteNoAlvo,
  type ModoDoPainel,
} from "./painel-controles";

/** O que o painel mostra e onde escreve: o bloco do cursor, uma nota, uma peça da capa. */
export interface AlvoDoPainel {
  /** Muda quando o alvo é outro (o cursor foi para outro bloco): o painel recomeça. */
  chave: string;
  /** O elemento da árvore: "paragrafo", "listas", "ilustracoes.figura". */
  elemento: string;
  /** "Parágrafo", "Lista", "Figura": para o título do painel. */
  nome: string;
  /** "este parágrafo", "esta lista": para as frases. */
  frase: string;
  excecoes?: Excecoes;
  /** A linha que a busca do Editor de modelo pediu: o painel abre na aba dela e a põe à vista. */
  linha?: string;
  /** Só estas linhas, nesta ordem (uma parte das regras de citação, no Editor de modelo, 4b-6b). Sem abas. */
  linhas?: readonly string[];
  /**
   * Um grupo de linhas de mais de um elemento, com um título (14e, "Notas" na parte "Como citar" do Editor de
   * modelo): as regras de citação e as da Nota de rodapé juntas. Vem depois das linhas do alvo.
   */
  grupo?: { titulo: string; partes: { elemento: string; linhas: readonly string[] }[] };
  /** O que vem antes das linhas (o estilo das referências e "Trocar o estilo…", uma nota). */
  antes?: ReactNode;
  /** O painel inteiro é esta tabela, sem linhas nem abas (as palavras de cada idioma, 3n-4d). */
  tabela?: ReactNode;
  /** Escreve (ou apaga, com undefined) as exceções do alvo. */
  escreverExcecoes: (excecoes: Excecoes | undefined) => void;
}

/** O pedido de abrir o painel (a janelinha: "Mais opções…"): qual modo mostrar. */
export interface PedidoDoPainel {
  n: number;
  modo: ModoDoPainel | null;
}

interface Props {
  alvo: AlvoDoPainel | null;
  /** O modelo do trabalho sem as escolhas, e com elas (o do PDF). */
  base: ModeloResolvido;
  modelo: ModeloResolvido;
  aoMudarTodos: MudarTodos;
  pedido?: PedidoDoPainel;
  aoFechar: () => void;
  aoAbrirPrevia: () => void;
}

const ROTULO_DA_ABA: Record<Aba, string> = { aparência: "Aparência", montagem: "Montagem", opções: "Opções" };

/** O painel com só as linhas pedidas, na ordem pedida (as que não existem ficam de fora). */
function soAsLinhas(p: Painel, linhas: readonly string[]): Painel {
  const ordem = new Map(linhas.map((l, i) => [l, i]));
  return {
    ...p,
    secoes: p.secoes.map((s) => ({
      ...s,
      abas: Object.fromEntries(ABAS.map((a) => [a, s.abas[a].filter((l) => ordem.has(l.propriedade)).sort((x, y) => ordem.get(x.propriedade)! - ordem.get(y.propriedade)!)])) as typeof s.abas,
    })),
  };
}

/** "da ABNT", "da APA", mas "do Em branco" (o modelo). */
const daOuDo = (nome: string) => (nome === "Em branco" ? "do" : "da");

export default function PainelCompleto({ alvo, base, modelo, aoMudarTodos, pedido, aoFechar, aoAbrirPrevia }: Props) {
  // No Editor de modelo (4b-6a), tudo muda o modelo: não há "só este".
  const edicao = useEdicaoDoModelo();
  const [modoEscolhido, setModo] = useState<ModoDoPainel>(alvo?.excecoes ? "este" : "todos");
  const modo: ModoDoPainel = edicao ? "todos" : modoEscolhido;
  const [aba, setAba] = useState<Aba>("aparência");
  const [avisos, setAvisos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const chave = alvo?.chave ?? "";

  // Outro bloco: recomeça (abre em "Só este" quando o bloco já tem exceção).
  useEffect(() => {
    setModo(alvo?.excecoes ? "este" : "todos");
    setAvisos([]);
    setErro(null);
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  // A janelinha pediu o painel num modo.
  useEffect(() => {
    if (pedido?.modo) setModo(pedido.modo);
    setAvisos([]);
    setErro(null);
  }, [pedido?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const painel = useMemo(() => {
    if (!alvo) return null;
    try {
      // Em "todos", cada linha mostra o valor do elemento, sem a exceção do bloco (o mesmo que a janelinha).
      const p = painelDoElemento(base, modelo, alvo.elemento, modo === "este" ? alvo.excecoes : undefined, edicao?.nome);
      return alvo.linhas ? soAsLinhas(p, alvo.linhas) : p;
    } catch {
      return null;
    }
  }, [base, modelo, alvo?.elemento, alvo?.excecoes, alvo?.linhas, modo, edicao?.nome]); // eslint-disable-line react-hooks/exhaustive-deps

  // O grupo (14e): cada parte é o painel de um elemento, só com as linhas pedidas.
  const painelDoGrupo = useMemo(() => {
    if (!alvo?.grupo) return [];
    return alvo.grupo.partes.flatMap((parte) => {
      try {
        const p = soAsLinhas(painelDoElemento(base, modelo, parte.elemento, undefined, edicao?.nome), parte.linhas);
        const ordem = new Map(parte.linhas.map((l, i) => [l, i]));
        return p.secoes.map((secao) => ({ secao, linhas: ABAS.flatMap((a) => secao.abas[a]).sort((x, y) => ordem.get(x.propriedade)! - ordem.get(y.propriedade)!) })).filter((x) => x.linhas.length > 0);
      } catch {
        return [];
      }
    });
  }, [base, modelo, alvo?.grupo, edicao?.nome]); // eslint-disable-line react-hooks/exhaustive-deps

  // Uma linha pedida pela busca do Editor de modelo: a aba dela, e a linha à vista.
  const linhaPedida = alvo?.linha;
  useEffect(() => {
    if (!linhaPedida || (!painel && !alvo?.tabela)) return;
    const naAba = painel ? ABAS.find((a) => painel.secoes.some((sc) => sc.abas[a].some((l) => l.propriedade === linhaPedida))) : undefined;
    if (naAba) setAba(naAba);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`.pc-linha[data-propriedade="${CSS.escape(linhaPedida)}"]`);
      if (!el) return;
      el.scrollIntoView?.({ block: "center" });
      el.classList.add("pc-achada");
      window.setTimeout(() => el.classList.remove("pc-achada"), 1600);
    });
  }, [chave, linhaPedida, painel !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Outro alvo: se o elemento não tem nada na aba escolhida, o painel vai para a primeira em que ele tem (a Página só tem Opções).
  useEffect(() => {
    const proprio = painel?.secoes[0];
    if (!proprio || proprio.abas[aba].length > 0) return;
    const comLinhas = ABAS.find((a) => proprio.abas[a].length > 0);
    if (comLinhas) setAba(comLinhas);
  }, [chave, painel !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const escrever = (l: LinhaDoPainel, escrita: Escrita) => {
    if (!alvo) return;
    if (escreveEmTodos(l, modo)) {
      const r = aoMudarTodos(l.todosEm, escrita);
      setErro(r.ok ? null : r.erro);
      setAvisos(r.ok ? (edicao ? r.avisos.map(avisoParaOModelo) : r.avisos) : []);
      return;
    }
    const r = escreverSoEsteNoAlvo(modelo, alvo, escrita);
    if (!r.ok) {
      setErro(r.erro);
      setAvisos([]);
      return;
    }
    alvo.escreverExcecoes(r.excecoes);
    setErro(null);
    setAvisos(r.avisos);
  };

  const voltar = (l: LinhaDoPainel) => {
    if (!alvo) return;
    if (escreveEmTodos(l, modo)) {
      const texto = valorDoModeloNaLinha(base, l);
      if (texto === undefined) return;
      const r = aoMudarTodos(l.todosEm, escritaDaLinha(l, texto));
      setErro(r.ok ? null : r.erro);
      setAvisos([]);
      return;
    }
    alvo.escreverExcecoes(voltarSoEsteNoAlvo(alvo, l.propriedade));
    setErro(null);
    setAvisos([]);
  };

  const cabecalho = (
    <div className="pc-topo">
      <strong className="pc-titulo">{alvo ? `${edicao ? "Regras" : "Opções"}: ${alvo.nome}` : edicao ? "Regras do modelo" : "Opções do bloco"}</strong>
      <span style={{ flex: 1 }} />
      <button type="button" className="btn" style={{ minHeight: 32 }} onClick={aoAbrirPrevia} title="Mostra a Prévia do PDF, no lugar deste painel (Alt+P)">
        Prévia
      </button>
      <button type="button" className="fb" aria-label="Fechar o painel" title="Fechar" onClick={aoFechar}>
        <Icone nome="fechar" tamanho={16} />
      </button>
    </div>
  );

  // A tabela de um idioma (3n-4d): o título e a tabela, sem abas.
  if (alvo?.tabela) {
    return (
      <aside className="pc" aria-label={`Regras: ${alvo.nome}`} data-ajustes="">
        {cabecalho}
        <p className="dica pc-dica">Muda o modelo {edicao?.nome}: vale em todo trabalho que o usa.</p>
        {alvo.tabela}
      </aside>
    );
  }

  if (!alvo || !painel) {
    return (
      <aside className="pc" aria-label="Opções do bloco" data-ajustes="">
        {cabecalho}
        <p className="dica pc-vazio">
          {edicao
            ? "Clique num bloco do documento de exemplo, ou num elemento do índice, para ver as regras dele aqui."
            : "Clique num parágrafo, título, lista, figura, tabela ou citação para ver as opções dele aqui."}
        </p>
      </aside>
    );
  }

  // Com as linhas pedidas (uma parte das regras de citação), sem abas: todas as linhas, de qualquer aba.
  const secoes = alvo.linhas
    ? painel.secoes.map((secao) => ({ secao, linhas: ABAS.flatMap((a) => secao.abas[a]) })).filter((x) => x.linhas.length > 0)
    : secoesDaAba(painel.secoes, aba);
  const desenharSecao = (secao: Painel["secoes"][number], linhas: LinhaDoPainel[], comNome: boolean) => (
    <section key={secao.elemento} className="pc-secao" aria-label={secao.nome}>
      {comNome && <h3 className="pc-secao-nome">{secao.nome}</h3>}
      {explicacaoDaSecao(modelo, secao.elemento) && <p className="pc-nota pc-exemplo">{explicacaoDaSecao(modelo, secao.elemento)}</p>}
      {linhasNaTela(linhas).map((t) => (
        <Linha
          key={`${secao.elemento}/${t.linha.propriedade}`}
          l={t.linha}
          rotulo={t.rotulo}
          controle={t.controle}
          valor={valorNaTela(linhas, t.linha)}
          exemplo={explicacaoDaLinha(modelo, secao.elemento, t.linha.propriedade, valorNaTela(linhas, t.linha))}
          modo={modo}
          frase={alvo.frase}
          edicao={edicao}
          aoEscrever={(texto) => escrever(t.linha, escritaDaLinha(t.linha, completarValor(t.linha, texto)))}
          aoVoltar={() => voltar(t.linha)}
        />
      ))}
    </section>
  );
  const normaDiz = painel.secoes.flatMap((s) => s.oQueANormaDiz.map((r) => ({ ...r, secao: s.nome })));
  const temExcecoes = !!alvo.excecoes && Object.keys(alvo.excecoes).length > 0;

  return (
    <aside className="pc" aria-label={`${edicao ? "Regras" : "Opções"}: ${alvo.nome}`} data-ajustes="">
      {cabecalho}
      {painel.secoes[0]?.caminho !== alvo.nome && <p className="pc-caminho">{painel.secoes[0]?.caminho}</p>}
      <p className="dica pc-dica">Vale no PDF. Veja o efeito na Prévia.</p>

      {edicao ? (
        <p className="dica pc-dica">Muda o modelo {edicao.nome}: vale para todos os iguais, em todo trabalho com este modelo.</p>
      ) : painel.aceitaSoEste ? (
        <div className="janelinha-seg pc-modo" role="group" aria-label="Aplicar a">
          <button type="button" className={modo === "todos" ? "on" : ""} aria-pressed={modo === "todos"} onClick={() => setModo("todos")}>
            Todos os iguais
          </button>
          <button type="button" className={modo === "este" ? "on" : ""} aria-pressed={modo === "este"} onClick={() => setModo("este")}>
            Só {alvo.frase}
            {temExcecoes && <span className="pc-ponto" aria-label="com exceção" />}
          </button>
        </div>
      ) : (
        <p className="dica pc-dica">Este elemento muda para todos os iguais; ele não tem “só este”.</p>
      )}

      {alvo.antes}

      {!alvo.linhas && <div className="pc-abas" role="tablist" aria-label="Seções do painel">
        {ABAS.map((a) => (
          <button key={a} type="button" role="tab" aria-selected={aba === a} className={aba === a ? "on" : ""} onClick={() => setAba(a)}>
            {ROTULO_DA_ABA[a]}
          </button>
        ))}
      </div>}

      {erro && (
        <p className="janelinha-erro" role="alert">
          {erro}
        </p>
      )}
      {avisos.map((a) => (
        <p key={a} className="pc-aviso" role="status">
          {a}
        </p>
      ))}

      <div className="pc-linhas" role="tabpanel">
        {secoes.length === 0 && !alvo.linhas && <p className="dica">Nada nesta aba para {alvo.frase}.</p>}
        {secoes.map(({ secao, linhas }, i) => desenharSecao(secao, linhas, painel.secoes.length > 1 || i > 0))}
        {alvo.grupo && painelDoGrupo.length > 0 && (
          <section className="pc-grupo" aria-label={alvo.grupo.titulo}>
            <h3 className="pc-grupo-nome">{alvo.grupo.titulo}</h3>
            {painelDoGrupo.map(({ secao, linhas }) => desenharSecao(secao, linhas, false))}
          </section>
        )}
      </div>

      {normaDiz.length > 0 && (
        <details className="pc-norma">
          <summary>O que a norma diz</summary>
          <p className="dica">Regras que o Apud guarda, mas ainda não aplica sozinho.</p>
          <ul>
            {normaDiz.map((r) => (
              <li key={`${r.secao}/${r.propriedade}`}>
                <strong>{r.propriedade[0].toLocaleUpperCase("pt-BR") + r.propriedade.slice(1)}:</strong> {r.texto}
                <span className="pc-origem"> ({r.origem})</span>
                {r.nota && <span className="dica"> {r.nota}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Uma linha

function Linha({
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
