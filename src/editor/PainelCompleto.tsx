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

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Excecoes } from "../documento/modelo";
import { ABAS, painelDoElemento, type Aba, type LinhaDoPainel, type Painel, type SecaoDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import type { MudarTodos } from "./Ajustes";
import { explicacaoDaLinha, explicacaoDaSecao } from "./exemplos-do-painel";
import { avisoParaOModelo, useEdicaoDoModelo } from "./edicao-do-modelo";
import { Linha } from "./LinhaNaTela";
import { MARCA_DO_ESC } from "../telas/foco-dos-paineis";
import { MARCA_DO_FECHAR } from "../telas/foco-na-peca";

import { Icone } from "./icones";
import type { Escrita } from "./janelinha";
import {
  completarValor,
  escreveEmTodos,
  escreverSoEsteNoAlvo,
  escritaDaLinha,
  linhaSoParaLer,
  linhasNaTela,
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

/** Com até tantas linhas no elemento, o painel é uma lista só (sem abas): o que cabe numa tela não precisa de abas (item 8 da revisão). */
export const LINHAS_SEM_ABAS = 10;

/** As abas que têm alguma linha, na ordem de hoje (Aparência, Montagem, Opções): a aba vazia não aparece. */
export const abasComLinhas = (secoes: readonly SecaoDoPainel[]): Aba[] => ABAS.filter((a) => secoes.some((s) => s.abas[a].length > 0));

/** O painel tem abas só quando há mais de uma com linhas e mais de dez linhas no elemento. */
export function painelTemAbas(secoes: readonly SecaoDoPainel[]): boolean {
  const total = secoes.reduce((n, s) => n + ABAS.reduce((m, a) => m + s.abas[a].length, 0), 0);
  return total > LINHAS_SEM_ABAS && abasComLinhas(secoes).length > 1;
}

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

  // Outro alvo: se o elemento não tem nada na aba escolhida, o painel vai para a primeira em que ele tem.
  useEffect(() => {
    if (!painel) return;
    const comLinhas = abasComLinhas(painel.secoes);
    if (comLinhas.length > 0 && !comLinhas.includes(aba)) setAba(comLinhas[0]);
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
      <button type="button" className="fb" aria-label="Fechar o painel" title="Fechar" {...{ [MARCA_DO_FECHAR]: "" }} onClick={aoFechar}>
        <Icone nome="fechar" tamanho={16} />
      </button>
    </div>
  );

  // A tabela de um idioma (3n-4d): o título e a tabela, sem abas.
  if (alvo?.tabela) {
    return (
      <aside className="pc" aria-label={`Regras: ${alvo.nome}`} data-ajustes="" {...{ [MARCA_DO_ESC]: "" }}>
        {cabecalho}
        <p className="dica pc-dica">Muda o modelo {edicao?.nome}: vale em todo trabalho que o usa.</p>
        {alvo.tabela}
      </aside>
    );
  }

  if (!alvo || !painel) {
    return (
      <aside className="pc" aria-label="Opções do bloco" data-ajustes="" {...{ [MARCA_DO_ESC]: "" }}>
        {cabecalho}
        <p className="dica pc-vazio">
          {edicao
            ? "Clique num bloco do documento de exemplo, ou num elemento do índice, para ver as regras dele aqui."
            : "Clique num parágrafo, título, lista, figura, tabela ou citação para ver as opções dele aqui."}
        </p>
      </aside>
    );
  }

  // Sem abas (as linhas pedidas, ou até dez linhas no elemento, ou só uma aba com linhas): uma lista só, na ordem de hoje,
  // com o nome da aba como título pequeno quando há mais de uma. Com abas, só as que têm linhas.
  const comAbas = !alvo.linhas && painelTemAbas(painel.secoes);
  const secoes =
    alvo.linhas || !comAbas ? painel.secoes.map((secao) => ({ secao, linhas: ABAS.flatMap((a) => secao.abas[a]) })).filter((x) => x.linhas.length > 0) : secoesDaAba(painel.secoes, aba);
  const comTitulosDeAba = !alvo.linhas && !comAbas && abasComLinhas(painel.secoes).length > 1;
  const desenharSecao = (secao: Painel["secoes"][number], linhas: LinhaDoPainel[], comNome: boolean) => {
    const naTela = linhasNaTela(linhas);
    const grupos = comTitulosDeAba
      ? ABAS.map((a) => ({ aba: a as Aba | null, itens: naTela.filter((t) => secao.abas[a].includes(t.linha)) })).filter((g) => g.itens.length > 0)
      : [{ aba: null as Aba | null, itens: naTela }];
    return (
      <section key={secao.elemento} className="pc-secao" aria-label={secao.nome}>
        {comNome && <h3 className="pc-secao-nome">{secao.nome}</h3>}
        {explicacaoDaSecao(modelo, secao.elemento) && <p className="pc-nota pc-exemplo">{explicacaoDaSecao(modelo, secao.elemento)}</p>}
        {grupos.map((g) => (
          <Fragment key={g.aba ?? "linhas"}>
            {g.aba && grupos.length > 1 && <h4 className="pc-grupo-aba">{ROTULO_DA_ABA[g.aba]}</h4>}
            {g.itens.map((t) => (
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
          </Fragment>
        ))}
      </section>
    );
  };
  const avisosNasLinhas = new Set(
    [...secoes.flatMap((s) => s.linhas), ...painelDoGrupo.flatMap((g) => g.linhas)]
      .filter((l) => l.foraDaNorma && !linhaSoParaLer(l, modo))
      .map((l) => (edicao ? avisoParaOModelo(l.foraDaNorma!.aviso) : l.foraDaNorma!.aviso)),
  );
  const normaDiz = painel.secoes.flatMap((s) => s.oQueANormaDiz.map((r) => ({ ...r, secao: s.nome })));
  const temExcecoes = !!alvo.excecoes && Object.keys(alvo.excecoes).length > 0;

  return (
    <aside className="pc" aria-label={`${edicao ? "Regras" : "Opções"}: ${alvo.nome}`} data-ajustes="" {...{ [MARCA_DO_ESC]: "" }}>
      {cabecalho}
      {painel.secoes[0]?.caminho !== alvo.nome && <p className="pc-caminho">{painel.secoes[0]?.caminho}</p>}
      {edicao ? (
        <p className="dica pc-dica">Muda o modelo {edicao.nome}: vale em todo trabalho que o usa.</p>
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
      ) : null}

      {alvo.antes}

      {comAbas && <div className="pc-abas" role="tablist" aria-label="Seções do painel">
        {abasComLinhas(painel.secoes).map((a) => (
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
      {/* O aviso de fora da norma a própria linha já mostra, junto do controle: aqui só o que a linha não diz (pendência 4 do Polimento). */}
      {avisos
        .filter((a) => !avisosNasLinhas.has(a))
        .map((a) => (
        <p key={a} className="pc-aviso" role="status">
          {a}
        </p>
      ))}

      <div className="pc-linhas" role="tabpanel">
        {secoes.length === 0 && !alvo.linhas && <p className="dica">Não há o que ajustar em {alvo.frase}.</p>}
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
