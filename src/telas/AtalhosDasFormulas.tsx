// Os atalhos da pessoa nas fórmulas, em Configurações › Equações (R27e-1): o nome, a fórmula e o desenho de cada um. São do trabalho,
// e não do modelo. Colar `\newcommand…` num dos campos cria todos de uma vez.

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { DesenhoDaFormula } from "../editor/DesenhoDaFormula";
import { caixasDoValor, lerDefinicoes, porExtenso, problemaDoAtalho, temDefinicoes, type Atalho } from "../equacoes/atalhos";
import { comMudado, comNovos, semEsse, type MudancaDosAtalhos } from "../equacoes/lista-de-atalhos";
import { semCifroes } from "../equacoes/ler";
import { carregarAPeca } from "../equacoes/peca";
import { Ajuda } from "../pecas/Ajuda";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { ConfirmacaoDePerda } from "../pecas/Janela";

interface Props {
  atalhos: readonly Atalho[];
  /** Em quantas fórmulas do trabalho o atalho está, também por dentro de outro. */
  contarUsos: (nome: string) => number;
  aoMudar: (m: MudancaDosAtalhos) => void;
}

/** O atalho como se vê: o nome com a barra e o desenho do que ele vale, com as caixas por preencher. */
export const amostraDoAtalho = (a: Atalho, atalhos: readonly Atalho[]): string => {
  const r = porExtenso(`\\${a.nome}${"{}".repeat(a.caixas ?? 0)}`, atalhos);
  return "codigo" in r ? r.codigo : "";
};

/** O que se escreveu nos dois campos, como um atalho. As caixas são as que a fórmula usa. */
function atalhoEscrito(nome: string, valor: string, antes?: Atalho): Atalho {
  const limpo = semCifroes(valor);
  const { quantas } = caixasDoValor(limpo);
  // Uma definição do LaTeX pode ter uma caixa que a fórmula não usa: ela fica, enquanto a fórmula não muda.
  const caixas = antes && limpo === antes.valor ? (antes.caixas ?? 0) : quantas;
  return { nome: nome.trim().replace(/^\\/, ""), valor: limpo, ...(caixas ? { caixas } : {}) };
}

export default function AtalhosDasFormulas({ atalhos, contarUsos, aoMudar }: Props) {
  /** O que está aberto para escrever: um atalho, pelo nome, ou um novo (""). */
  const [aberto, setAberto] = useState<string | null>(null);
  const [apagando, setApagando] = useState<{ nome: string; usos: number } | null>(null);
  const [recado, setRecado] = useState<string[]>([]);
  const caixa = useRef<HTMLDivElement>(null);
  const focoEm = useRef<string | null>(null);

  useEffect(() => void carregarAPeca(), []);
  // Depois de salvar, cancelar ou apagar, o teclado fica na lista.
  useEffect(() => {
    if (focoEm.current === null) return;
    const quer = focoEm.current;
    focoEm.current = null;
    const linha = [...(caixa.current?.querySelectorAll<HTMLElement>("[data-atalho]") ?? [])].find((l) => l.dataset.atalho === quer);
    (linha?.querySelector<HTMLElement>("button") ?? caixa.current?.querySelector<HTMLElement>("[data-novo-atalho]"))?.focus();
  });

  const fechar = (foco: string) => {
    focoEm.current = foco;
    setAberto(null);
  };
  const colarDefinicoes = (texto: string) => {
    const { atalhos: novos, recusados } = lerDefinicoes(texto, atalhos);
    if (novos.length) aoMudar(comNovos(atalhos, novos));
    setRecado([
      ...(novos.length ? [novos.length === 1 ? `\\${novos[0].nome} entrou.` : `${novos.length} atalhos entraram.`] : []),
      ...recusados.map((r) => `\\${r.nome} não entrou. ${r.motivo}`),
      ...(novos.length || recusados.length ? [] : ["Não há um atalho inteiro no que se colou."]),
    ]);
    fechar(novos[novos.length - 1]?.nome ?? "");
  };
  const apagar = (nome: string) => {
    const i = atalhos.findIndex((a) => a.nome === nome);
    setRecado([]);
    aoMudar(semEsse(atalhos, nome));
    setApagando(null);
    fechar((atalhos[i + 1] ?? atalhos[i - 1])?.nome ?? "");
  };
  const abrir = (nome: string) => (setRecado([]), setAberto(nome));

  const editor = (antes?: Atalho) => (
    <Escrever
      key={antes?.nome ?? ""}
      antes={antes}
      atalhos={atalhos}
      aoColar={colarDefinicoes}
      aoCancelar={() => fechar(antes?.nome ?? "")}
      aoSalvar={(novo) => {
        if (!antes) aoMudar(comNovos(atalhos, [novo]));
        else if (antes.nome !== novo.nome || antes.valor !== novo.valor || antes.caixas !== novo.caixas) aoMudar(comMudado(atalhos, antes.nome, novo));
        fechar(novo.nome);
      }}
    />
  );

  return (
    <section ref={caixa} className="cfg-grupo" aria-label="Atalhos" data-lugar="atalhos">
      <h4 className="cfg-grupo-titulo cfg-atalhos__titulo">
        Atalhos
        <Ajuda nome="O que é um atalho" frase="Um nome curto para uma fórmula que se repete neste trabalho: \R vira ℝ. Com #1 na fórmula, o atalho tem uma caixa para preencher. Um \newcommand do LaTeX pode ser colado aqui." />
      </h4>
      <div className="cfg-cartao">
        {atalhos.map((a) =>
          aberto === a.nome ? (
            editor(a)
          ) : (
            <div key={a.nome} className="cfg-atalho" role="group" aria-label={`Atalho \\${a.nome}`} data-atalho={a.nome}>
              <button type="button" className="cfg-atalho__nome" data-dica="Mudar o atalho" onClick={() => abrir(a.nome)}>
                <span className="cfg-atalho__codigo">\{a.nome}</span>
                <DesenhoDaFormula codigo={amostraDoAtalho(a, atalhos)} />
              </button>
              <BotaoDeIcone
                nome={`Apagar o atalho \\${a.nome}`}
                icone="apagar"
                altura={28}
                perigoso
                onClick={() => {
                  const usos = contarUsos(a.nome);
                  if (usos) setApagando({ nome: a.nome, usos });
                  else apagar(a.nome);
                }}
              />
            </div>
          ),
        )}
        {aberto === "" ? (
          editor()
        ) : (
          <div className="cfg-atalhos__novo">
            <Botao variante="quieto" altura={28} data-novo-atalho="" onClick={() => abrir("")}>
              + Atalho
            </Botao>
          </div>
        )}
      </div>
      <div className="cfg-atalhos__recado" role="status">
        {recado.map((r) => (
          <p key={r}>{r}</p>
        ))}
      </div>
      {apagando && (
        <ConfirmacaoDePerda
          titulo={`Apagar o atalho \\${apagando.nome}?`}
          frase={apagando.usos === 1 ? "Ele está em 1 fórmula. Ela continua igual, com o que ele valia escrito por extenso." : `Ele está em ${apagando.usos} fórmulas. Elas continuam iguais, com o que ele valia escrito por extenso.`}
          rotuloDoPerigo="Apagar"
          aoConfirmar={() => apagar(apagando.nome)}
          aoCancelar={() => setApagando(null)}
        />
      )}
    </section>
  );
}

/** Os dois campos de um atalho, com o desenho ao lado. Só "Salvar" e o Enter gravam. */
function Escrever({ antes, atalhos, aoSalvar, aoCancelar, aoColar }: { antes?: Atalho; atalhos: readonly Atalho[]; aoSalvar: (a: Atalho) => void; aoCancelar: () => void; aoColar: (texto: string) => void }) {
  const [nome, setNome] = useState(antes ? `\\${antes.nome}` : "");
  const [valor, setValor] = useState(antes?.valor ?? "");
  /** O erro aparece ao salvar, e daí em diante acompanha o que se escreve. */
  const [conferindo, setConferindo] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const outros = atalhos.filter((a) => a.nome !== antes?.nome);
  const novo = atalhoEscrito(nome, valor, antes);
  const erro = conferindo ? problemaDoAtalho(novo, outros) : null;
  const amostra = novo.valor ? amostraDoAtalho({ ...novo, nome: "apudamostra" }, [...outros, { ...novo, nome: "apudamostra" }]) : "";

  useEffect(() => {
    const campo = caixa.current?.querySelector("input");
    campo?.focus();
    campo?.select();
  }, []);

  const salvar = () => {
    if (temDefinicoes(valor) || temDefinicoes(nome)) return aoColar(`${nome}\n${valor}`);
    if (problemaDoAtalho(novo, outros)) return setConferindo(true);
    aoSalvar(novo);
  };
  const aoTeclar = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      salvar();
    } else if (e.key === "Escape") {
      // O Esc desiste do atalho, e não fecha as Configurações.
      e.preventDefault();
      e.stopPropagation();
      aoCancelar();
    }
  };
  const aoColarNoCampo = (e: ClipboardEvent) => {
    const texto = e.clipboardData.getData("text/plain");
    if (!temDefinicoes(texto)) return;
    e.preventDefault();
    aoColar(texto);
  };
  const campo = { autoComplete: "off", autoCorrect: "off", spellCheck: false, onPaste: aoColarNoCampo, onKeyDown: aoTeclar };

  return (
    <div ref={caixa} className="cfg-atalho cfg-atalho--aberto" role="group" aria-label={antes ? `Mudar o atalho \\${antes.nome}` : "Atalho novo"}>
      <div className="cfg-atalho__campos">
        <label className="cfg-atalho__campo" data-parte="nome">
          <span className="cfg-atalho__rotulo">Nome</span>
          <CampoDeTexto rotulo="Nome do atalho" placeholder="\norma" value={nome} onChange={setNome} {...campo} />
        </label>
        <label className="cfg-atalho__campo" data-parte="valor">
          <span className="cfg-atalho__rotulo">Fórmula</span>
          <CampoDeTexto rotulo="Fórmula do atalho, em LaTeX" placeholder="\left\lVert #1\right\rVert" value={valor} onChange={setValor} {...campo} />
        </label>
        <span className="cfg-atalho__desenho">
          <DesenhoDaFormula codigo={amostra} />
        </span>
      </div>
      {erro && (
        <p className="pc-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="cfg-atalho__pe">
        <Botao altura={28} onClick={aoCancelar}>
          Cancelar
        </Botao>
        <Botao altura={28} variante="principal" onClick={salvar}>
          Salvar
        </Botao>
      </div>
    </div>
  );
}
