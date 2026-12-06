// Trazer obras de outro programa (5f-4b): o Zotero, o Mendeley, o JabRef e as bases de dados.
//
// A pessoa escolhe um arquivo (CSL-JSON, BibTeX ou RIS); esta tela o lê e mostra a lista para conferir: uma
// linha por obra, com uma caixinha (escolha do Francisco, 06/12/2026). As obras novas vêm marcadas; as que já
// estão na biblioteca vêm desmarcadas, e marcá-las é "trazer assim mesmo". Clicar numa obra abre o formulário
// para conferir e corrigir antes de trazer. Nada entra enquanto a pessoa não clicar em "Trazer".
//
// As contas estão em src/trazer (a leitura de cada formato e `trazerParaALoja`); esta tela só as liga. A mesma
// tela serve à gaveta (as obras entram na biblioteca e no trabalho) e à aba "Biblioteca" do Painel (só na
// biblioteca): quem a usa diz o que fazer com as obras em `aoTrazer`.

import { useEffect, useMemo, useState } from "react";
import type { Referencia } from "../documento/modelo";
import type { Biblioteca } from "../biblioteca/biblioteca";
import type { ArquivoEscolhido } from "../arquivos/armazenamento";
import { lerArquivoDeFora } from "../trazer/arquivo";
import { trazerParaABiblioteca } from "../trazer/biblioteca";
import type { ObraTrazida } from "../trazer/csl-json";
import type { OrigemDaBuscaNaTela } from "./BuscaDeObra";
import { resumoDaReferencia } from "../referencias/lista";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import FormularioDeReferencia from "./FormularioDeReferencia";
import type { EstiloDoFormulario } from "./estilo-do-formulario";

/** Uma obra da lista para conferir: o que veio do arquivo ou do PDF, e de onde. */
export interface ObraDaLista extends ObraTrazida {
  /** O que a linha diz de onde a obra veio ("Artigo de revista · pelo DOI achado em x.pdf"), depois do tipo. */
  nota?: string;
  /** Um aviso que fica à vista na linha (o DOI achado no PDF pode ser de outra obra). */
  alerta?: string;
  /** Quando a obra veio de uma busca (o PDF), o formulário diz a origem, e não "veio do arquivo". */
  origemDaBusca?: OrigemDaBuscaNaTela;
}

/** Um PDF em que o Apud não achou a obra: o nome, o motivo e o palpite do título para a busca preenchida. */
export interface PdfSemObra {
  nome: string;
  motivo: string;
  titulo?: string;
}

interface Props {
  arquivo: ArquivoEscolhido;
  /** Os códigos que já existem (no trabalho e na biblioteca), para o código novo não repetir. */
  existentes: string[];
  /** As obras do mesmo lugar, para a chave legível não repetir (o formulário confere). */
  outras?: readonly Referencia[];
  /** A biblioteca de agora, para dizer quais obras já estão nela. Nula quando ainda não abriu. */
  biblioteca: Biblioteca | null;
  estilo?: EstiloDoFormulario;
  /** Para onde as obras vão, na frase do fim: só a biblioteca (o Painel) ou a biblioteca e este trabalho (a gaveta). */
  tambemNoTrabalho: boolean;
  /**
   * Faz as obras entrarem. `tambem` tem as posições (na lista `obras`) das que a pessoa quer trazer mesmo já
   * estando na biblioteca. Devolve quantas entraram e quantas já estavam, ou nulo quando não deu.
   */
  aoTrazer: (obras: Referencia[], tambem: ReadonlySet<number>) => { entraram: number; jaEstavam: number } | null;
  aoFechar: () => void;
}

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lida"; obras: ObraTrazida[]; erros: string[] };

export const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** As posições das obras que a biblioteca já tem (ou que o mesmo arquivo já trouxe antes). */
export function posicoesJaNaBiblioteca(biblioteca: Biblioteca | null, obras: readonly Referencia[]): Set<number> {
  if (!biblioteca) return new Set();
  return new Set(trazerParaABiblioteca(biblioteca, obras, "").repetidas.map((r) => r.indice));
}

interface ListaProps {
  obras: readonly ObraDaLista[];
  marcadas: ReadonlySet<number>;
  repetidas: ReadonlySet<number>;
  aoMarcar: (indice: number, marcada: boolean) => void;
  aoConferir: (indice: number) => void;
}

/** A lista para conferir: uma linha por obra, com a caixinha, o resumo, o "já está" e o que se perde. */
export function ListaParaConferir({ obras, marcadas, repetidas, aoMarcar, aoConferir }: ListaProps) {
  return (
    <ul className="fontes trazer-lista">
      {obras.map((o, i) => {
        const resumo = resumoDaReferencia(o.referencia);
        return (
          <li key={i} className="fonte">
            <div className="fonte-linha">
              <input
                type="checkbox"
                className="trazer-caixa"
                checked={marcadas.has(i)}
                aria-label={`Trazer ${resumo.autores} (${resumo.ano}) ${resumo.titulo}`}
                onChange={(ev) => aoMarcar(i, ev.target.checked)}
              />
              <span className="fonte-texto">
                <b>{resumo.autores}</b> ({resumo.ano})
                <br />
                {resumo.titulo}
                <br />
                <span className="dica-form">
                  {resumo.tipo}
                  {o.nota ? ` · ${o.nota}` : ""}
                </span>
                {repetidas.has(i) && (
                  <>
                    <br />
                    <span className="marca-da-busca">já está na biblioteca</span>
                  </>
                )}
                {o.alerta && <span className="aviso-doi alerta-da-obra">{o.alerta}</span>}
              </span>
              <button type="button" className="mini" onClick={() => aoConferir(i)}>
                Conferir
              </button>
            </div>
            {o.perdas.length > 0 && (
              <details className="trazer-perdas">
                <summary>O que não coube</summary>
                <ul>
                  {o.perdas.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export const cabecalhoDeTrazer = (
  <div className="gaveta-secao-topo">
    <span className="gaveta-rotulo">Trazer obras</span>
  </div>
);

interface ObrasParaTrazerProps {
  obras: ObraDaLista[];
  /** A frase do alto, sobre o que foi lido. */
  introducao: string;
  /** O nome do arquivo de onde as obras vieram (o formulário diz "Esta obra veio do arquivo …"); sem ele, cada obra traz a própria origem. */
  arquivo?: string;
  /** Os itens que não deram para ler, com o motivo (recolhido, no alto). */
  erros?: string[];
  /** Os PDFs em que o Apud não achou a obra, numa parte à parte, cada um com o botão de buscar pelo título. */
  semObra?: PdfSemObra[];
  aoBuscarPeloTitulo?: (pdf: PdfSemObra) => void;
  existentes: string[];
  outras?: readonly Referencia[];
  biblioteca: Biblioteca | null;
  estilo?: EstiloDoFormulario;
  tambemNoTrabalho: boolean;
  aoTrazer: Props["aoTrazer"];
  aoFechar: () => void;
}

/**
 * A lista das obras lidas, para marcar as que vêm, conferir uma a uma e trazer (a 5f-4b, do arquivo; a 5f-5a, dos PDFs).
 * Nada entra enquanto a pessoa não clicar em "Trazer".
 */
export function ObrasParaTrazer({ obras: lidas, introducao, arquivo, erros = [], semObra = [], aoBuscarPeloTitulo, existentes, outras, biblioteca, estilo, tambemNoTrabalho, aoTrazer, aoFechar }: ObrasParaTrazerProps) {
  const [obras, setObras] = useState<ObraDaLista[]>(lidas);
  // As obras novas já vêm marcadas, e as repetidas (já na biblioteca) desmarcadas.
  const [marcadas, setMarcadas] = useState<Set<number>>(() => {
    const jaTem = posicoesJaNaBiblioteca(biblioteca, lidas.map((o) => o.referencia));
    return new Set(lidas.map((_, i) => i).filter((i) => !jaTem.has(i)));
  });
  const [conferindo, setConferindo] = useState<number | null>(null);
  const [feito, setFeito] = useState<{ entraram: number; jaEstavam: number } | null | "falhou">(null);

  const repetidas = useMemo(() => posicoesJaNaBiblioteca(biblioteca, obras.map((o) => o.referencia)), [biblioteca, obras]);

  const trazer = () => {
    const escolhidas = obras.filter((_, i) => marcadas.has(i)).map((o) => o.referencia);
    // As repetidas entre as escolhidas, contadas só entre elas: a pessoa as marcou sabendo que já estão.
    const tambem = posicoesJaNaBiblioteca(biblioteca, escolhidas);
    setFeito(aoTrazer(escolhidas, tambem) ?? "falhou");
  };

  if (feito) {
    return (
      <div className="trazer-obras" role="status">
        {cabecalhoDeTrazer}
        {feito === "falhou" ? (
          <p className="erro-doi">A biblioteca não está aberta, e nenhuma obra entrou. Tente de novo daqui a pouco.</p>
        ) : (
          <>
            <p>
              {feito.entraram === 0 ? "Nenhuma obra entrou." : `${plural(feito.entraram, "obra entrou", "obras entraram")} ${tambemNoTrabalho ? "na biblioteca e neste trabalho" : "na biblioteca"}.`}
              {feito.jaEstavam > 0 ? ` ${plural(feito.jaEstavam, "já estava", "já estavam")} na biblioteca e ficou de fora.` : ""}
            </p>
          </>
        )}
        <div className="acoes-form">
          <button type="button" className="btn primario" onClick={aoFechar}>
            Pronto
          </button>
        </div>
      </div>
    );
  }

  if (conferindo !== null && obras[conferindo]) {
    const o = obras[conferindo];
    return (
      <FormularioDeReferencia
        base={o.referencia}
        origemDoArquivo={{ arquivo: o.origemDaBusca?.doPdf ?? arquivo ?? "", perdas: o.perdas, busca: o.origemDaBusca }}
        existentes={[...existentes, ...obras.filter((_, i) => i !== conferindo).map((x) => x.referencia.id)]}
        outras={[...(outras ?? []), ...obras.filter((_, i) => i !== conferindo).map((x) => x.referencia)]}
        estilo={estilo}
        aoSalvar={(r) => {
          setObras((antes) => antes.map((x, i) => (i === conferindo ? { ...x, referencia: r } : x)));
          setConferindo(null);
        }}
        aoCancelar={() => setConferindo(null)}
      />
    );
  }

  const total = obras.length;
  const todasMarcadas = marcadas.size === total;
  return (
    <div className="trazer-obras">
      {cabecalhoDeTrazer}
      <p className="dica-form">{introducao}</p>
      {erros.length > 0 && (
        <details className="trazer-perdas aviso-doi">
          <summary>{plural(erros.length, "obra não deu para ler", "obras não deram para ler")}</summary>
          <ul>
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </details>
      )}
      {total > 0 && (
        <>
          <div className="gaveta-secao-topo">
            <button type="button" className="mini" onClick={() => setMarcadas(todasMarcadas ? new Set() : new Set(obras.map((_, i) => i)))}>
              {todasMarcadas ? "Desmarcar todas" : "Marcar todas"}
            </button>
          </div>
          <ListaParaConferir
            obras={obras}
            marcadas={marcadas}
            repetidas={repetidas}
            aoMarcar={(i, m) =>
              setMarcadas((antes) => {
                const novas = new Set(antes);
                if (m) novas.add(i);
                else novas.delete(i);
                return novas;
              })
            }
            aoConferir={setConferindo}
          />
        </>
      )}
      {semObra.length > 0 && (
        <>
          <div className="gaveta-secao-topo sem-obra-topo">
            <span className="gaveta-rotulo">{`Não achei a obra (${semObra.length})`}</span>
          </div>
          <ul className="fontes trazer-lista pdfs-sem-obra">
            {semObra.map((p, i) => (
              <li key={`${p.nome}-${i}`} className="fonte">
                <div className="fonte-linha">
                  <span className="fonte-texto">
                    <span className="nome-do-pdf">{p.nome}</span>
                    <br />
                    <span className="dica-form">{p.motivo}</span>
                  </span>
                  {aoBuscarPeloTitulo && (
                    <button type="button" className="mini" onClick={() => aoBuscarPeloTitulo(p)}>
                      Buscar pelo título
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="acoes-form">
        <button type="button" className="btn" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="btn primario" disabled={marcadas.size === 0} onClick={trazer}>
          {marcadas.size === 0 ? "Trazer" : `Trazer ${plural(marcadas.size, "obra", "obras")}`}
        </button>
      </div>
    </div>
  );
}

export default function TrazerObras({ arquivo, existentes, outras, biblioteca, estilo, tambemNoTrabalho, aoTrazer, aoFechar }: Props) {
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const espera = useEspera(leitura.tipo === "lendo");

  // Lê o arquivo uma vez.
  useEffect(() => {
    let vivo = true;
    lerArquivoDeFora(arquivo.arquivo, arquivo.conteudo, { existentes }).then(
      (r) => {
        if (!vivo) return;
        if ("erro" in r) return setLeitura({ tipo: "erro", mensagem: r.erro });
        setLeitura({ tipo: "lida", obras: r.obras, erros: r.erros });
      },
      () => vivo && setLeitura({ tipo: "erro", mensagem: `Não consegui ler “${arquivo.arquivo}”.` }),
    );
    return () => {
      vivo = false;
    };
    // Lê uma vez, ao abrir; a biblioteca e os códigos de agora entram na conta e não a refazem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arquivo]);

  if (leitura.tipo === "lendo") {
    return (
      <div className="trazer-obras">
        {cabecalhoDeTrazer}
        {espera.visivel && (
          <p className="dica-form" role="status">
            <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
            Lendo o arquivo
          </p>
        )}
      </div>
    );
  }

  if (leitura.tipo === "erro") {
    return (
      <div className="trazer-obras">
        {cabecalhoDeTrazer}
        <p className="erro-doi" role="alert">
          {leitura.mensagem.charAt(0).toUpperCase() + leitura.mensagem.slice(1)}
        </p>
        <div className="acoes-form">
          <button type="button" className="btn" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      </div>
    );
  }

  const total = leitura.obras.length;
  return (
    <ObrasParaTrazer
      obras={leitura.obras}
      arquivo={arquivo.arquivo}
      erros={leitura.erros}
      introducao={total === 0 ? `Não achei nenhuma obra em “${arquivo.arquivo}”.` : `${plural(total, "obra", "obras")} em “${arquivo.arquivo}”. Marque as que quer trazer; clique em “Conferir” para ver ou corrigir uma obra antes.`}
      existentes={existentes}
      outras={outras}
      biblioteca={biblioteca}
      estilo={estilo}
      tambemNoTrabalho={tambemNoTrabalho}
      aoTrazer={aoTrazer}
      aoFechar={aoFechar}
    />
  );
}
