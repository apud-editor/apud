// Trazer obras de outro programa (5f-4b): o Zotero, o Mendeley, o JabRef e as bases de dados.
//
// A pessoa escolhe um arquivo (CSL-JSON, BibTeX ou RIS); esta tela o lê e mostra a lista para conferir: uma
// linha por obra, com uma caixinha (escolha do Francisco, 06/12/2026). As obras novas vêm marcadas. As que já
// estão na biblioteca: na gaveta, com um trabalho aberto, vêm marcadas como "usar a que já está" (entram no
// trabalho ligadas à da biblioteca, sem repetir; R0c-3, A-D2 = B-D6, escolha do Claude), e "Trazer como obra
// nova" continua, como escolha explícita; no Painel, vêm desmarcadas, e marcá-las é trazer como obra nova.
// A etiqueta de cada repetida diz onde ela já está (A-10 = B-10). Clicar numa obra abre o formulário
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
  /** As obras do trabalho aberto (na gaveta), para dizer as que ele já tem. */
  doTrabalho?: readonly Referencia[];
  /**
   * Faz as obras entrarem. `tambem` tem as posições (na lista `obras`) das que a pessoa quer trazer como obra
   * nova mesmo já estando na biblioteca; na gaveta, as outras que já estão entram no trabalho ligadas à da
   * biblioteca. Devolve quantas entraram, quantas se ligaram e quantas já estavam, ou nulo quando não deu.
   */
  aoTrazer: (obras: Referencia[], tambem: ReadonlySet<number>) => FeitoAoTrazer | null;
  aoFechar: () => void;
}

/** O que entrou: as obras novas na biblioteca, as que já estavam e entraram no trabalho, e as que ficaram de fora. */
export interface FeitoAoTrazer {
  entraram: number;
  ligadas?: number;
  jaEstavam: number;
}

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lida"; obras: ObraTrazida[]; erros: string[] };

export const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** Onde a obra repetida já está: na biblioteca, já neste trabalho (na gaveta) ou mais acima na mesma lista. */
export type OndeJaEsta = "biblioteca" | "trabalho" | "lista";

/** As posições das obras que a biblioteca já tem (ou que o mesmo arquivo já trouxe antes), e onde cada uma já está. */
export function obrasQueJaEstao(biblioteca: Biblioteca | null, obras: readonly Referencia[], doTrabalho?: readonly Referencia[]): Map<number, OndeJaEsta> {
  if (!biblioteca) return new Map();
  const { repetidas } = trazerParaABiblioteca(biblioteca, obras, "");
  const naBiblioteca = new Set(biblioteca.obras.map((o) => o.codigo));
  const noTrabalho = new Set((doTrabalho ?? []).flatMap((r) => (r.biblioteca ? [r.biblioteca.codigo] : [])));
  return new Map(
    repetidas.map((r): [number, OndeJaEsta] => {
      const codigo = r.naBiblioteca.codigo;
      return [r.indice, !naBiblioteca.has(codigo) ? "lista" : noTrabalho.has(codigo) ? "trabalho" : "biblioteca"];
    }),
  );
}

/** A etiqueta de cada repetida. */
const ETIQUETA: Record<OndeJaEsta, string> = { biblioteca: "já está na biblioteca", trabalho: "já está neste trabalho", lista: "repete uma obra de cima" };

interface ListaProps {
  obras: readonly ObraDaLista[];
  marcadas: ReadonlySet<number>;
  repetidas: ReadonlyMap<number, OndeJaEsta>;
  /** As repetidas que a pessoa quer trazer como obra nova (na gaveta; no Painel, toda repetida marcada é obra nova). */
  comoNovas?: ReadonlySet<number>;
  /** Na gaveta: a repetida da biblioteca pode entrar no trabalho ligada à que já está. */
  podeUsarAQueJaEsta?: boolean;
  aoMarcar: (indice: number, marcada: boolean) => void;
  aoTrocarComoNova?: (indice: number, comoNova: boolean) => void;
  aoConferir: (indice: number) => void;
}

/**
 * A etiqueta da obra repetida (onde ela já está) e, na gaveta, para a que já está na biblioteca e vem marcada, o
 * botão que troca entre usar a que já está e trazê-la como obra nova (A-10 = B-10). Sem frase de explicação
 * (escolha do Francisco, 11/12/2026): não duplicar na biblioteca é o que se espera do Apud.
 */
function JaEsta({ indice, onde, marcada, comoNova, podeUsar, aoTrocar }: { indice: number; onde: OndeJaEsta; marcada: boolean; comoNova: boolean; podeUsar: boolean; aoTrocar?: ListaProps["aoTrocarComoNova"] }) {
  return (
    <span className="trazer-ja-esta">
      <span className="marca-da-busca">{ETIQUETA[onde]}</span>
      {podeUsar && onde === "biblioteca" && marcada && aoTrocar && (
        <button type="button" className="mini" onClick={() => aoTrocar(indice, !comoNova)}>
          {comoNova ? "Usar a que já está" : "Trazer como obra nova"}
        </button>
      )}
    </span>
  );
}

const volumeDe = (r: Referencia) => r.volume ?? r.publicacao?.volume ?? "";

/** A lista para conferir: uma linha por obra, com a caixinha, o resumo, o "já está" e o que se perde. */
export function ListaParaConferir({ obras, marcadas, repetidas, comoNovas, podeUsarAQueJaEsta = false, aoMarcar, aoTrocarComoNova, aoConferir }: ListaProps) {
  return (
    <ul className="fontes trazer-lista">
      {obras.map((o, i) => {
        const resumo = resumoDaReferencia(o.referencia);
        const onde = repetidas.get(i);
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
                  {/* O volume à vista (R6j, M-50): os volumes de uma obra não aparecem mais iguais. */}
                  {volumeDe(o.referencia) ? ` · v. ${volumeDe(o.referencia)}` : ""}
                  {o.nota ? ` · ${o.nota}` : ""}
                </span>
                {onde && <JaEsta indice={i} onde={onde} marcada={marcadas.has(i)} comoNova={!!comoNovas?.has(i)} podeUsar={podeUsarAQueJaEsta} aoTrocar={aoTrocarComoNova} />}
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

/** A frase do fim: o que entrou na biblioteca, o que entrou no trabalho e o que ficou de fora. */
export function fraseDoQueEntrou(feito: FeitoAoTrazer, tambemNoTrabalho: boolean): string {
  const partes: string[] = [];
  if (feito.entraram > 0) partes.push(`${plural(feito.entraram, "obra entrou", "obras entraram")} ${tambemNoTrabalho ? "na biblioteca e neste trabalho" : "na biblioteca"}.`);
  if (feito.ligadas) partes.push(`${plural(feito.ligadas, "obra que já estava na biblioteca entrou", "obras que já estavam na biblioteca entraram")} neste trabalho.`);
  if (!partes.length) partes.push("Nenhuma obra entrou.");
  if (feito.jaEstavam > 0) partes.push(`${plural(feito.jaEstavam, "já estava", "já estavam")} ${tambemNoTrabalho ? "neste trabalho" : "na biblioteca"} e ${feito.jaEstavam === 1 ? "ficou" : "ficaram"} de fora.`);
  return partes.join(" ");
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
  doTrabalho?: readonly Referencia[];
  aoTrazer: Props["aoTrazer"];
  aoFechar: () => void;
}

/**
 * A lista das obras lidas, para marcar as que vêm, conferir uma a uma e trazer (a 5f-4b, do arquivo; a 5f-5a, dos PDFs).
 * Nada entra enquanto a pessoa não clicar em "Trazer".
 */
export function ObrasParaTrazer({ obras: lidas, introducao, arquivo, erros = [], semObra = [], aoBuscarPeloTitulo, existentes, outras, biblioteca, estilo, tambemNoTrabalho, doTrabalho, aoTrazer, aoFechar }: ObrasParaTrazerProps) {
  const [obras, setObras] = useState<ObraDaLista[]>(lidas);
  // As obras novas já vêm marcadas. As repetidas: na gaveta, a que já está na biblioteca vem marcada para usar a
  // que já está; as outras (no Painel, as que este trabalho já tem e as que repetem uma de cima) vêm desmarcadas.
  const [marcadas, setMarcadas] = useState<Set<number>>(() => {
    const jaTem = obrasQueJaEstao(
      biblioteca,
      lidas.map((o) => o.referencia),
      doTrabalho,
    );
    return new Set(lidas.map((_, i) => i).filter((i) => !jaTem.has(i) || (tambemNoTrabalho && jaTem.get(i) === "biblioteca")));
  });
  /** As repetidas da biblioteca que a pessoa quer trazer como obra nova (na gaveta). */
  const [comoNovas, setComoNovas] = useState<Set<number>>(() => new Set());
  const [conferindo, setConferindo] = useState<number | null>(null);
  const [feito, setFeito] = useState<FeitoAoTrazer | null | "falhou">(null);

  const repetidas = useMemo(
    () =>
      obrasQueJaEstao(
        biblioteca,
        obras.map((o) => o.referencia),
        doTrabalho,
      ),
    [biblioteca, obras, doTrabalho],
  );

  const trazer = () => {
    const indices = obras.map((_, i) => i).filter((i) => marcadas.has(i));
    const escolhidas = indices.map((i) => obras[i].referencia);
    // As repetidas entre as escolhidas, contadas só entre elas, entram como obra nova, menos (na gaveta) a que já
    // está na biblioteca e que a pessoa deixou em "usar a que já está": essa entra no trabalho ligada à de lá.
    const jaEstao = obrasQueJaEstao(biblioteca, escolhidas, doTrabalho);
    const tambem = new Set([...jaEstao].filter(([k, onde]) => !(tambemNoTrabalho && onde === "biblioteca" && !comoNovas.has(indices[k]))).map(([k]) => k));
    setFeito(aoTrazer(escolhidas, tambem) ?? "falhou");
  };

  if (feito) {
    return (
      <div className="trazer-obras" role="status">
        {cabecalhoDeTrazer}
        {feito === "falhou" ? (
          <p className="erro-doi">A biblioteca não está aberta, e nenhuma obra entrou. Tente de novo daqui a pouco.</p>
        ) : (
          <p>{fraseDoQueEntrou(feito, tambemNoTrabalho)}</p>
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
            comoNovas={comoNovas}
            podeUsarAQueJaEsta={tambemNoTrabalho}
            aoTrocarComoNova={(i, nova) =>
              setComoNovas((antes) => {
                const novas = new Set(antes);
                if (nova) novas.add(i);
                else novas.delete(i);
                return novas;
              })
            }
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

export default function TrazerObras({ arquivo, existentes, outras, biblioteca, estilo, tambemNoTrabalho, doTrabalho, aoTrazer, aoFechar }: Props) {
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
      doTrabalho={doTrabalho}
      aoTrazer={aoTrazer}
      aoFechar={aoFechar}
    />
  );
}
