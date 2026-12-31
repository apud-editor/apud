// A página de um bloco nas Configurações do trabalho (R6k, aprovada pelo Francisco em 18/12/2026). O "Opções avançadas…" do
// ⚙ abre aqui, e não mais numa gaveta à direita do texto: no alto, o nome do bloco, "Só este | Iguais" e a amostra da
// página (o bloco marcado por uma barra na margem; em "Só este", os vizinhos apagados); embaixo, todas as opções do elemento
// em cartões, como as outras páginas da janela. Escreve pelas mesmas funções do painel (escreverNaLinha, voltarNaLinha).

import { erroNaTela } from "../editor/erro-na-tela";
import { Fragment, useMemo, useState } from "react";
import type { Excecoes } from "../documento/modelo";
import type { MudarTodos } from "../editor/Ajustes";
import { Linha } from "../editor/LinhaNaTela";
import { jeitoDaAmostra, type AmostraDoBloco, type JeitoDaAmostra, type OpcoesDoBloco } from "../editor/opcoes-do-bloco";
import {
  cartoesDoPainel,
  completarValor,
  escreverNaLinha,
  escritaDaLinha,
  linhasNaTela,
  voltarNaLinha,
  type DepoisDeEscrever,
  type ModoDoPainel,
} from "../editor/painel-controles";
import { painelDoElemento, type LinhaDoPainel, type Painel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import type { NomeDeIcone } from "../pecas/funcoes";
import Icone from "../pecas/Icone";
import CartaoDeLinhas from "./CartaoDeLinhas";

/** "parágrafos", "títulos de nível 2": o plural do bloco, para "3 parágrafos mudam". */
export function pluralDoBloco(nome: string, n: number): string {
  const um = n === 1;
  const nivel = /^Título (\d)$/.exec(nome)?.[1];
  if (nivel) return um ? `título de nível ${nivel}` : `títulos de nível ${nivel}`;
  const plurais: Record<string, [string, string]> = {
    Parágrafo: ["parágrafo", "parágrafos"],
    "Citação longa": ["citação longa", "citações longas"],
    Lista: ["lista", "listas"],
    Figura: ["figura", "figuras"],
    Tabela: ["tabela", "tabelas"],
    Quadro: ["quadro", "quadros"],
    Código: ["código", "códigos"],
    Algoritmo: ["algoritmo", "algoritmos"],
    "Nota de rodapé": ["nota", "notas"],
  };
  const par = plurais[nome];
  return par ? par[um ? 0 : 1] : um ? "bloco" : "blocos iguais";
}

/** A frase embaixo da escolha: quantos blocos mudam. */
export function quantosMudam(alvo: Pick<OpcoesDoBloco, "nome" | "frase" | "amostra">, modo: ModoDoPainel): string {
  const so = `Só ${alvo.frase} muda`;
  if (modo === "este") return so;
  const n = alvo.amostra?.iguais;
  if (n === undefined) return "Os iguais mudam";
  return n === 1 ? so : `${n} ${pluralDoBloco(alvo.nome, n)} mudam`;
}

interface Props {
  alvo: OpcoesDoBloco;
  /** O modo em que a janelinha estava ("só este" quando o bloco já tinha exceção). */
  modoInicial: ModoDoPainel;
  /** O modelo do trabalho sem as escolhas, e com elas (o do PDF). */
  base: ModeloResolvido;
  modelo: ModeloResolvido;
  aoMudarTodos: MudarTodos;
  /** O ícone do assunto em que o bloco mora. */
  icone?: NomeDeIcone;
}

export default function PaginaDoBloco({ alvo, modoInicial, base, modelo: doTrabalho, aoMudarTodos, icone }: Props) {
  const [modo, setModo] = useState<ModoDoPainel>(modoInicial);
  const modelo = useMemo(() => (modo === "este" && alvo.modeloNeste?.(doTrabalho)) || doTrabalho, [modo, alvo, doTrabalho]);
  // As exceções do bloco mudam enquanto a página está aberta: a página guarda as de agora.
  const [excecoes, setExcecoes] = useState<Excecoes | undefined>(alvo.excecoes);
  const [mensagem, setMensagem] = useState<({ chave: string } & DepoisDeEscrever) | null>(null);
  const escreve = useMemo(
    () => ({
      elemento: alvo.elemento,
      excecoes,
      escreverExcecoes: (ex: Excecoes | undefined) => {
        alvo.escreverExcecoes(ex);
        setExcecoes(ex);
      },
    }),
    [alvo, excecoes],
  );

  const painel: Painel | null = useMemo(() => {
    try {
      return painelDoElemento(base, modelo, alvo.elemento, modo === "este" ? excecoes : undefined);
    } catch {
      return null;
    }
  }, [base, modelo, alvo.elemento, modo, excecoes]);

  if (!painel) return <p className="cfg-contagem">Não há o que ajustar em {alvo.frase}.</p>;

  const chaveDaLinha = (l: LinhaDoPainel) => `${l.todosEm}/${l.propriedade}`;
  const depois = (l: LinhaDoPainel, r: DepoisDeEscrever) => setMensagem(r.erro || r.avisos.length ? { chave: chaveDaLinha(l), ...r } : null);
  const aceitaSoEste = painel.aceitaSoEste;
  const modoQueVale: ModoDoPainel = aceitaSoEste ? modo : "todos";

  // Um cartão por aba de cada seção (Aparência, Montagem, Opções): a mesma conta da coluna do Editor de modelo (R8h).
  const cartoes = cartoesDoPainel(painel);
  const normaDiz = painel.secoes.flatMap((s) => s.oQueANormaDiz.map((r) => ({ ...r, secao: s.nome })));

  return (
    <div className="pb">
      <section className="pb-alcance" aria-label={`Opções: ${alvo.nome}`} data-sem-amostra={alvo.amostra ? undefined : ""}>
        <div className="pb-escolha">
          <div className="pb-nome">
            {icone && <Icone nome={icone} tamanho={18} />}
            <span>{alvo.nome}</span>
          </div>
          {aceitaSoEste && (
            <EscolhaEntrePoucas<ModoDoPainel>
              rotulo="Vale para"
              valor={modo}
              aoMudar={(m) => {
                setModo(m);
                setMensagem(null);
              }}
              opcoes={[
                // R6k-4: a mesma ordem e os mesmos nomes do menu da barra.
                { valor: "este", rotulo: `Só ${alvo.frase}` },
                { valor: "todos", rotulo: "Iguais" },
              ]}
            />
          )}
          <p className="pb-quantos" role="status">
            <span className="pb-ponto" aria-hidden="true" />
            {quantosMudam(alvo, modoQueVale)}
          </p>
        </div>
        {alvo.amostra && <Amostra amostra={alvo.amostra} modo={modoQueVale} todos={jeitoDaAmostra(doTrabalho, alvo.elemento)} este={jeitoDaAmostra(modelo, alvo.elemento, modoQueVale === "este" ? excecoes : undefined)} />}
      </section>

      {cartoes.map((c) => (
        <CartaoDeLinhas key={c.chave} titulo={c.titulo}>
          {linhasNaTela(c.linhas).map((t) => {
            const valor = t.linha.valor;
            const minha = mensagem?.chave === chaveDaLinha(t.linha) ? mensagem : null;
            return (
              <Fragment key={`${c.secao.elemento}/${t.linha.propriedade}`}>
                <Linha
                  l={t.linha}
                  rotulo={t.rotulo}
                  controle={t.controle}
                  valor={valor}
                  modo={modoQueVale}
                  frase={alvo.frase}
                  edicao={null}
                  naJanela
                  aoEscrever={(texto) => depois(t.linha, escreverNaLinha(t.linha, modoQueVale, escritaDaLinha(t.linha, completarValor(t.linha, texto)), escreve, modelo, aoMudarTodos))}
                  aoVoltar={() => depois(t.linha, voltarNaLinha(t.linha, modoQueVale, base, escreve, aoMudarTodos))}
                />
                {minha?.erro && (
                  <p className="pc-erro" role="alert">
                    {erroNaTela(minha.erro)}
                  </p>
                )}
                {minha?.avisos
                  .filter((a) => a !== t.linha.foraDaNorma?.aviso)
                  .map((a) => (
                    <p key={a} className="pc-aviso" role="status">
                      {a}
                    </p>
                  ))}
              </Fragment>
            );
          })}
        </CartaoDeLinhas>
      ))}

      {normaDiz.length > 0 && (
        <details className="pc-norma">
          <summary>O que a norma diz</summary>
          <ul>
            {normaDiz.map((r) => (
              <li key={`${r.secao}/${r.propriedade}`}>
                <strong>{r.propriedade[0].toLocaleUpperCase("pt-BR") + r.propriedade.slice(1)}:</strong> {r.texto}
                <span className="pc-origem"> ({r.origem})</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** O estilo de um parágrafo da amostra, pelo jeito que vale para ele. */
const estiloDo = (j: JeitoDaAmostra): React.CSSProperties => ({
  textAlign: j.alinhamento,
  lineHeight: j.entrelinha,
  textIndent: `${j.recuo}px`,
  fontSize: `${j.letra}px`,
  fontWeight: j.negrito ? 700 : 400,
  fontStyle: j.italico ? "italic" : "normal",
  textTransform: j.maiusculas ? "uppercase" : "none",
  fontFamily: `"${j.fonte}", serif`,
  // O espaço antes e depois do bloco (R8d, linha 63); sem ele, o pequeno espaço de sempre entre os trechos (configuracoes.css).
  ...(j.antes ? { marginTop: `${j.antes}px` } : {}),
  ...(j.depois ? { marginBottom: `${j.depois}px` } : {}),
});

/** O de um código de programação (R27d-1): a letra de máquina de escrever, à esquerda e sem recuo, como ele sai. */
const estiloDoCodigo = (j: JeitoDaAmostra): React.CSSProperties => ({ ...estiloDo(j), textAlign: "left", textIndent: 0, fontSize: "8.5px", fontFamily: "var(--fonte-maquina)" });
/** O de um algoritmo (R27d-2): um passo por linha, à esquerda e sem recuo, na letra do texto. */
const estiloDosPassos = (j: JeitoDaAmostra): React.CSSProperties => ({ ...estiloDo(j), textAlign: "left", textIndent: 0 });
const linhasDoTrecho = (t: Pick<AmostraDoBloco, "codigo" | "passos">) => (t.codigo ? "codigo" : t.passos ? "passos" : undefined);
const estiloDoTrecho = (t: Pick<AmostraDoBloco, "codigo" | "passos">) => (t.codigo ? estiloDoCodigo : t.passos ? estiloDosPassos : estiloDo);

/** O jeito de um vizinho de outro tipo: o texto comum, sem o que a página muda. */
const neutro = (fonte: string): JeitoDaAmostra => ({ alinhamento: "justify", entrelinha: 1.45, recuo: 0, letra: 10, negrito: false, italico: false, maiusculas: false, fonte, antes: 0, depois: 0 });

/**
 * A amostra da página (aprovada em 18/12/2026): uma folha pequena, branca nos dois temas, com o bloco do cursor e os vizinhos.
 * O que muda leva uma barra na margem (forte no bloco do cursor, suave nos iguais); o que não muda fica apagado. É só desenho.
 */
function Amostra({ amostra, modo, todos, este }: { amostra: AmostraDoBloco; modo: ModoDoPainel; todos: JeitoDaAmostra; este: JeitoDaAmostra }) {
  const vizinho = (t: AmostraDoBloco["antes"], lado: string) => {
    if (!t) return null;
    const muda = modo === "todos" && t.igual;
    return (
      <p className="pb-trecho" data-muda={muda ? "" : undefined} data-linhas={linhasDoTrecho(t)} data-lado={lado} style={estiloDoTrecho(t)(t.igual ? todos : neutro(todos.fonte))}>
        {muda && <span className="pb-barra" data-suave="" />}
        {t.texto}
      </p>
    );
  };
  return (
    <div className="pb-amostra" aria-hidden="true">
      <div className="pb-folha">
        {vizinho(amostra.antes, "antes")}
        <p className="pb-trecho" data-muda="" data-este="" data-linhas={linhasDoTrecho(amostra)} style={estiloDoTrecho(amostra)(modo === "este" ? este : todos)}>
          <span className="pb-barra" />
          {amostra.este}
        </p>
        {vizinho(amostra.depois, "depois")}
      </div>
    </div>
  );
}
