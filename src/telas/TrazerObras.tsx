// Importar obras de outro programa (5f-4b; R6m-2: a janela "Importar obras").
//
// A pessoa escolhe (ou solta) um arquivo (CSL-JSON, BibTeX ou RIS) ou PDFs; esta janela mostra a lista para conferir: uma
// linha por obra, com o círculo de escolha, o volume ao lado do ano e a etiqueta de onde a repetida já está. É irmã da
// janela "Exportar obras" (LevarObras.tsx), como a etapa 3 decidiu (reforma-decisoes-ux.md, 3.3): o resumo do que veio é
// uma linha no alto, e o do que entrou é um aviso depois (não há segunda janela). As obras novas vêm marcadas. As que já
// estão na biblioteca: de dentro de um trabalho, com "Usar neste trabalho" marcada, vêm marcadas como "usar a que já
// está" (entram no trabalho ligadas à da biblioteca, sem repetir; R0c-3, A-D2 = B-D6), e "Importar como obra nova"
// continua, como escolha explícita; na Biblioteca, vêm desmarcadas, e marcá-las é importar como obra nova. A etiqueta de
// cada repetida diz onde ela já está (A-10 = B-10). "Conferir" abre o formulário da obra na mesma janela, para ver e
// corrigir antes de importar. Nada entra enquanto a pessoa não clicar em "Importar".
//
// As contas estão em src/trazer (a leitura de cada formato e `trazerParaALoja`); esta janela só as liga. A mesma janela
// serve à gaveta (as obras entram na biblioteca e, com a caixa marcada, no trabalho) e à tela Biblioteca (só na
// biblioteca): quem a usa diz o que fazer com as obras em `aoTrazer`.

import { useEffect, useId, useMemo, useState } from "react";
import type { Referencia } from "../documento/modelo";
import type { Biblioteca } from "../biblioteca/biblioteca";
import type { ArquivoEscolhido } from "../arquivos/armazenamento";
import { lerArquivoDeFora } from "../trazer/arquivo";
import { trazerParaABiblioteca } from "../trazer/biblioteca";
import type { ObraTrazida } from "../trazer/csl-json";
import type { OrigemDaBuscaNaTela } from "./BuscaDeObra";
import { resumoDaReferencia } from "../referencias/lista";
import { MelPingando } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { avisar } from "../pecas/Aviso";
import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import { Janela } from "../pecas/Janela";
import { Selecionar } from "../pecas/Selecionar";
import Icone from "../pecas/Icone";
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
  /** Para onde as obras vão: só a biblioteca (a tela Biblioteca) ou a biblioteca e este trabalho (a gaveta, com a caixa "Usar neste trabalho"). */
  tambemNoTrabalho: boolean;
  /** As obras do trabalho aberto (na gaveta), para dizer as que ele já tem. */
  doTrabalho?: readonly Referencia[];
  aoTrazer: AoTrazer;
  aoFechar: () => void;
}

/**
 * Faz as obras entrarem. `tambem` tem as posições (na lista `obras`) das que a pessoa quer importar como obra nova mesmo
 * já estando na biblioteca; `noTrabalho` é a caixa "Usar neste trabalho" (sempre falsa fora de um trabalho): marcada, as
 * outras que já estão entram no trabalho ligadas à da biblioteca. Devolve quantas entraram, quantas se ligaram e quantas
 * já estavam, ou nulo quando não deu.
 */
export type AoTrazer = (obras: Referencia[], tambem: ReadonlySet<number>, noTrabalho: boolean) => FeitoAoTrazer | null;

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


const volumeDe = (r: Referencia) => r.volume ?? r.publicacao?.volume ?? "";

/** O tamanho da janela: o mesmo para a lista e para o formulário de uma obra. */
const LARGURA = 640;

interface ListaProps {
  obras: readonly ObraDaLista[];
  marcadas: ReadonlySet<number>;
  repetidas: ReadonlyMap<number, OndeJaEsta>;
  /** As repetidas que a pessoa quer importar como obra nova (dentro de um trabalho; na Biblioteca, toda repetida marcada é obra nova). */
  comoNovas?: ReadonlySet<number>;
  /** Dentro de um trabalho, com a caixa marcada: a repetida da biblioteca pode entrar no trabalho ligada à que já está. */
  podeUsarAQueJaEsta?: boolean;
  aoMarcar: (indice: number, marcada: boolean) => void;
  aoTrocarComoNova?: (indice: number, comoNova: boolean) => void;
  aoConferir: (indice: number) => void;
  /** Todas já estão (a faixa do alto diz uma vez): as etiquetas de cada linha saem (polimento da R6m-2). */
  semEtiquetas?: boolean;
}

/**
 * A lista para conferir: uma linha por obra, com o círculo, o resumo (o volume ao lado do ano), a etiqueta de onde a repetida
 * já está e, na repetida da biblioteca que vem marcada dentro de um trabalho, o botão que troca entre usar a que já está e
 * importá-la como obra nova (A-10 = B-10). Sem frase de explicação (escolha do Francisco, 11/12/2026): não duplicar na
 * biblioteca é o que se espera do Apud.
 */
export function ListaParaConferir({ obras, marcadas, repetidas, comoNovas, podeUsarAQueJaEsta = false, aoMarcar, aoTrocarComoNova, aoConferir, semEtiquetas = false }: ListaProps) {
  return (
    <ul className="ob-imp__lista">
      {obras.map((o, i) => {
        const resumo = resumoDaReferencia(o.referencia);
        const onde = repetidas.get(i);
        const comoNova = !!comoNovas?.has(i);
        return (
          <li key={i} className="ob-imp__linha" data-ja-esta={onde && !marcadas.has(i) ? "" : undefined}>
            <Selecionar nome={`Importar ${resumo.autores} (${resumo.ano}) ${resumo.titulo}`} marcado={marcadas.has(i)} aoMudar={(m) => aoMarcar(i, m)} />
            <div className="ob-imp__obra">
              {/* Duas linhas (polimento da R6m-2): o nome, o ano e o volume com o tipo ao lado; embaixo, o título. */}
              <span className="ob-imp__nome">
                <b>
                  {resumo.autores} ({resumo.ano})
                  {/* O volume à vista (R6j, M-50): os volumes de uma obra não aparecem mais iguais. */}
                  {volumeDe(o.referencia) ? ` · v. ${volumeDe(o.referencia)}` : ""}
                </b>
                <span className="ob-imp__apoio">
                  {resumo.tipo}
                  {o.nota ? ` · ${o.nota}` : ""}
                </span>
              </span>
              <span className="ob-imp__titulo">{resumo.titulo}</span>
              {onde && !semEtiquetas ? (
                <span className="ob-imp__ja-esta">
                  {/* A repetida da biblioteca marcada diz o que o marcado faz (R9b, W22): usa a mesma obra, ou entra como nova. */}
                  <Etiqueta>{podeUsarAQueJaEsta && onde === "biblioteca" && marcadas.has(i) ? `${ETIQUETA.biblioteca}: ${comoNova ? "entra como nova" : "usa a mesma"}` : ETIQUETA[onde]}</Etiqueta>
                  {podeUsarAQueJaEsta && onde === "biblioteca" && marcadas.has(i) && aoTrocarComoNova ? (
                    <Botao variante="quieto" altura={24} onClick={() => aoTrocarComoNova(i, !comoNova)}>
                      {comoNova ? "Usar a que já está" : "Importar como obra nova"}
                    </Botao>
                  ) : null}
                </span>
              ) : null}
              {o.alerta ? <span className="ob-imp__alerta">{o.alerta}</span> : null}
              {o.perdas.length > 0 ? (
                <details className="ob-imp__perdas">
                  <summary>O que não coube</summary>
                  <ul>
                    {o.perdas.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
            {/* "Conferir ›": abre a obra na mesma janela (a seta diz que leva a outro lugar). */}
            <span className="ob-imp__conferir">
              <Botao variante="quieto" altura={28} onClick={() => aoConferir(i)} aria-label={`Conferir ${resumo.autores} (${resumo.ano})`}>
                Conferir
                <Icone nome="seta-direita" tamanho={15} />
              </Botao>
            </span>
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

interface ObrasParaTrazerProps {
  obras: ObraDaLista[];
  /** A linha do alto, sobre o que foi lido. */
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
  aoTrazer: AoTrazer;
  aoFechar: () => void;
}

/**
 * A janela "Importar obras" com a lista das obras lidas, para marcar as que vêm, conferir uma a uma e importar (a 5f-4b,
 * do arquivo; a 5f-5a, dos PDFs). Nada entra enquanto a pessoa não clicar em "Importar". Importadas, a janela fecha e um
 * aviso conta o que entrou.
 */
export function ObrasParaTrazer({ obras: lidas, introducao, arquivo, erros = [], semObra = [], aoBuscarPeloTitulo, existentes, outras, biblioteca, estilo, tambemNoTrabalho, doTrabalho, aoTrazer, aoFechar }: ObrasParaTrazerProps) {
  const [obras, setObras] = useState<ObraDaLista[]>(lidas);
  /** A caixa "Usar neste trabalho", já marcada (só dentro de um trabalho). */
  const [usar, setUsar] = useState(tambemNoTrabalho);
  // As obras novas já vêm marcadas. As repetidas: dentro de um trabalho, a que já está na biblioteca vem marcada para usar a
  // que já está; as outras (na Biblioteca, as que já estão; no trabalho, as que ele já tem e as que repetem uma de cima)
  // vêm desmarcadas.
  const [marcadas, setMarcadas] = useState<Set<number>>(() => {
    const jaTem = obrasQueJaEstao(
      biblioteca,
      lidas.map((o) => o.referencia),
      doTrabalho,
    );
    return new Set(lidas.map((_, i) => i).filter((i) => !jaTem.has(i) || (tambemNoTrabalho && jaTem.get(i) === "biblioteca")));
  });
  /** As repetidas da biblioteca que a pessoa quer importar como obra nova (dentro de um trabalho). */
  const [comoNovas, setComoNovas] = useState<Set<number>>(() => new Set());
  const [conferindo, setConferindo] = useState<number | null>(null);
  const idDoFormulario = useId();

  const repetidas = useMemo(
    () =>
      obrasQueJaEstao(
        biblioteca,
        obras.map((o) => o.referencia),
        doTrabalho,
      ),
    [biblioteca, obras, doTrabalho],
  );

  /** Desmarcar "Usar neste trabalho" tira as que só estavam marcadas para entrar no trabalho (as que já estão na biblioteca); marcar de novo as devolve. */
  const mudarUsar = (v: boolean) => {
    setUsar(v);
    setMarcadas((antes) => {
      const novas = new Set(antes);
      repetidas.forEach((onde, i) => {
        if (onde !== "biblioteca" || comoNovas.has(i)) return;
        if (v) novas.add(i);
        else novas.delete(i);
      });
      return novas;
    });
  };

  const trazer = () => {
    const indices = obras.map((_, i) => i).filter((i) => marcadas.has(i));
    const escolhidas = indices.map((i) => obras[i].referencia);
    const noTrabalho = tambemNoTrabalho && usar;
    // As repetidas entre as escolhidas, contadas só entre elas, entram como obra nova, menos (dentro de um trabalho, com a
    // caixa marcada) a que já está na biblioteca e que a pessoa deixou em "usar a que já está": essa entra no trabalho
    // ligada à de lá.
    const jaEstao = obrasQueJaEstao(biblioteca, escolhidas, doTrabalho);
    const tambem = new Set([...jaEstao].filter(([k, onde]) => !(noTrabalho && onde === "biblioteca" && !comoNovas.has(indices[k]))).map(([k]) => k));
    const feito = aoTrazer(escolhidas, tambem, noTrabalho);
    if (!feito) {
      avisar({ texto: "A biblioteca não está aberta, e nenhuma obra entrou. Tente de novo daqui a pouco.", erro: true });
      return;
    }
    aoFechar();
    avisar({ texto: fraseDoQueEntrou(feito, noTrabalho) });
  };

  if (conferindo !== null && obras[conferindo]) {
    const o = obras[conferindo];
    return (
      <Janela
        titulo="Conferir a obra"
        largura={LARGURA}
        aoFechar={() => setConferindo(null)}
        acoes={
          <>
            <Botao altura={36} onClick={() => setConferindo(null)}>
              Voltar à lista
            </Botao>
            <Botao altura={36} variante="principal" type="submit" form={idDoFormulario}>
              Salvar
            </Botao>
          </>
        }
      >
        <FormularioDeReferencia
          naJanela={{ id: idDoFormulario }}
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
      </Janela>
    );
  }

  const total = obras.length;
  const todasMarcadas = total > 0 && marcadas.size === total;
  // Todas já estão onde iriam (no trabalho, dentro dele; na biblioteca, na tela Biblioteca): a faixa diz uma vez, as linhas
  // ficam esmaecidas, e o pé só fecha, enquanto nenhuma estiver marcada (polimento da R6m-2).
  const ondeIriam: OndeJaEsta = tambemNoTrabalho ? "trabalho" : "biblioteca";
  const nadaNovo = total > 0 && repetidas.size === total && [...repetidas.values()].every((onde) => onde === ondeIriam);
  const soFechar = nadaNovo && marcadas.size === 0;
  return (
    <Janela
      titulo="Importar obras"
      largura={LARGURA}
      aoFechar={aoFechar}
      frase={
        tambemNoTrabalho && !soFechar ? (
          <label className="ob-imp__usar">
            <Selecionar nome="Usar neste trabalho" marcado={usar} aoMudar={mudarUsar} />
            Usar neste trabalho
          </label>
        ) : undefined
      }
      acoes={
        soFechar ? (
          <Botao altura={36} variante="principal" onClick={aoFechar}>
            Fechar
          </Botao>
        ) : (
          <>
            <Botao altura={36} onClick={aoFechar}>
              Cancelar
            </Botao>
            <Botao altura={36} variante="principal" disabled={marcadas.size === 0} onClick={trazer}>
              {marcadas.size === 0 ? "Importar" : `Importar ${plural(marcadas.size, "obra", "obras")}`}
            </Botao>
          </>
        )
      }
    >
      <div className="ob-imp">
        {nadaNovo ? (
          <p className="ob-imp__nada" role="status">
            {total === 1 ? "A obra já está" : `Todas as ${total} obras já estão`} {tambemNoTrabalho ? "neste trabalho" : "na biblioteca"}. Não há nada para importar.
          </p>
        ) : null}
        {total > 0 && !nadaNovo ? (
          // A caixa-mestra (polimento da R6m-2): o círculo marca ou desmarca todas, e a linha diz quantas vão, e de onde vieram.
          <div className="ob-imp__resumo">
            <Selecionar nome={todasMarcadas ? "Desmarcar todas" : "Marcar todas"} marcado={todasMarcadas} aoMudar={() => setMarcadas(todasMarcadas ? new Set() : new Set(obras.map((_, i) => i)))} />
            <b className="ob-imp__quantas">{`${marcadas.size} de ${total} ${total === 1 ? "selecionada" : "selecionadas"}`}</b>
            <p>{introducao}</p>
          </div>
        ) : total === 0 ? (
          <div className="ob-imp__resumo">
            <p>{introducao}</p>
          </div>
        ) : null}
        {erros.length > 0 ? (
          <details className="ob-imp__perdas ob-imp__erros">
            <summary>{plural(erros.length, "obra não deu para ler", "obras não deram para ler")}</summary>
            <ul>
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </details>
        ) : null}
        {total > 0 ? (
          <ListaParaConferir
            obras={obras}
            marcadas={marcadas}
            repetidas={repetidas}
            comoNovas={comoNovas}
            podeUsarAQueJaEsta={tambemNoTrabalho && usar}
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
            semEtiquetas={nadaNovo}
          />
        ) : null}
        {semObra.length > 0 ? (
          <section className="ob-imp__sem-obra" aria-label={`Não achei a obra (${semObra.length})`}>
            <h3 className="ob-imp__rotulo">{`Não achei a obra (${semObra.length})`}</h3>
            <ul className="ob-imp__lista">
              {semObra.map((p, i) => (
                <li key={`${p.nome}-${i}`} className="ob-imp__linha ob-imp__linha--pdf">
                  <div className="ob-imp__obra">
                    <span className="ob-imp__nome ob-imp__nome-do-pdf">{p.nome}</span>
                    <span className="ob-imp__apoio">{p.motivo}</span>
                  </div>
                  {aoBuscarPeloTitulo ? (
                    <Botao altura={28} onClick={() => aoBuscarPeloTitulo(p)}>
                      Buscar pelo título
                    </Botao>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </Janela>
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

  // Acabou de ler: a lista só entra depois que o mel acaba de pingar (se ele chegou a aparecer).
  if (leitura.tipo === "lendo" || espera.visivel) {
    return (
      <Janela titulo="Importar obras" largura={LARGURA} aoFechar={aoFechar} acoes={<Botao altura={36} onClick={aoFechar}>Cancelar</Botao>}>
        <div className="ob-imp__espera" role="status">
          {espera.visivel ? (
            <>
              <MelPingando altura={64} pronto={espera.pronto} aoTerminar={espera.terminou} />
              <p>Lendo o arquivo</p>
            </>
          ) : null}
        </div>
      </Janela>
    );
  }

  if (leitura.tipo === "erro") {
    return (
      <Janela titulo="Importar obras" largura={LARGURA} aoFechar={aoFechar} acoes={<Botao altura={36} variante="principal" onClick={aoFechar}>Fechar</Botao>}>
        <p className="ob-imp__erro" role="alert">
          {leitura.mensagem.charAt(0).toUpperCase() + leitura.mensagem.slice(1)}
        </p>
      </Janela>
    );
  }

  const total = leitura.obras.length;
  return (
    <ObrasParaTrazer
      obras={leitura.obras}
      arquivo={arquivo.arquivo}
      erros={leitura.erros}
      introducao={total === 0 ? `Não achei nenhuma obra em “${arquivo.arquivo}”.` : `· de “${arquivo.arquivo}”`}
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
