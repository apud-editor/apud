// "Importar anotações" (R15f): as páginas lidas dos .md e dos .zip, cada uma com a obra sugerida, para a pessoa confirmar ou trocar
// antes de qualquer coisa entrar. É irmã da janela "Importar obras" (telas/TrazerObras.tsx) e usa o estilo dela.

import { useEffect, useMemo, useRef, useState } from "react";
import { MelPingando } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import { Botao } from "../../pecas/Botao";
import { Etiqueta } from "../../pecas/Etiqueta";
import Icone from "../../pecas/Icone";
import { Janela } from "../../pecas/Janela";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Selecionar } from "../../pecas/Selecionar";
import { importarPaginas, type Importacao, type Lojas } from "../importar";
import type { PaginaLida } from "../markdown/ler";
import { fraseDoQueNaoVeio, jaEstaNasAnotacoes, lerParaImportar, obraSugerida, type Destino, type PaginasLidas } from "../trazer";
import { donoDoTrabalho, type DadosDasAnotacoes } from "./dados";
import { comAno, obraDaAnotacao, TITULO_PROVISORIO } from "./lista";
import { itemDaObra } from "./menus";

const LARGURA = 640;

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lida"; lidas: PaginasLidas };

interface Props {
  arquivos: readonly File[];
  dados: DadosDasAnotacoes;
  lojas: Lojas;
  /** Entrou (ou não havia nada novo): a janela já fechou, e quem a abriu diz o que foi. */
  aoImportar: (feita: Importacao) => void;
  aoFechar: () => void;
}

const quantas = (n: number, uma: string, varias: string) => (n === 1 ? `1 ${uma}` : `${n} ${varias}`);

/** "2 citações · 1 anotação": o que há na página. */
function oQueTem(p: PaginaLida): string {
  const citacoes = p.blocos.filter((b) => b.tipo === "citacao" || b.tipo === "citacao-lida").length;
  const outras = p.blocos.filter((b) => b.tipo !== "divisoria" && b.tipo !== "titulo" && b.tipo !== "subtitulo").length - citacoes;
  return [...(citacoes ? [quantas(citacoes, "citação", "citações")] : []), ...(outras ? [quantas(outras, "anotação", "anotações")] : [])].join(" · ");
}

/** Para onde a página pode ir: uma obra, um trabalho ou nenhum dos dois. */
function itensDoDestino(dados: DadosDasAnotacoes, destino: Destino, aoEscolher: (d: Destino) => void): ItemDoMenu[] {
  const { biblioteca, trabalhos, chamar } = dados;
  const obras = (biblioteca?.obras ?? []).map((o) => ({ obra: obraDaAnotacao(o), n: chamar(obraDaAnotacao(o)) })).sort((x, y) => x.n.nome.localeCompare(y.n.nome, "pt-BR") || x.n.ano.localeCompare(y.n.ano));
  const donos = (trabalhos ?? []).flatMap((t) => {
    const dono = donoDoTrabalho(t);
    return dono?.tipo === "trabalho" ? [dono] : [];
  });
  donos.sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  return [
    ...(obras.length ? [{ tipo: "grupo" as const, id: "g-obras", rotulo: "Obras" }] : []),
    ...obras.map(({ obra, n }): ItemDoMenu => ({ ...(itemDaObra(`o-${obra.codigo}`, n, () => aoEscolher({ tipo: "obra", obra })) as ItemDoMenu & { tipo: "item" }), marcado: destino.tipo === "obra" && destino.obra.codigo === obra.codigo })),
    ...(donos.length ? [{ tipo: "grupo" as const, id: "g-trabalhos", rotulo: "Trabalhos" }] : []),
    ...donos.map((dono): ItemDoMenu => ({ tipo: "item", id: `t-${dono.arquivo}`, rotulo: dono.nome, marcado: destino.tipo === "trabalho" && destino.dono.arquivo === dono.arquivo, aoEscolher: () => aoEscolher({ tipo: "trabalho", dono }) })),
    { tipo: "item", id: "sem-obra", rotulo: "Sem obra", noPe: true, marcado: destino.tipo === "ninguem", aoEscolher: () => aoEscolher({ tipo: "ninguem" }) },
  ];
}

export function JanelaDeImportarAnotacoes({ arquivos, dados, lojas, aoImportar, aoFechar }: Props) {
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const espera = useEspera(leitura.tipo === "lendo");

  useEffect(() => {
    let vivo = true;
    Promise.all(arquivos.map(async (a) => ({ nome: a.name, bytes: new Uint8Array(await a.arrayBuffer()) })))
      .then(lerParaImportar)
      .then(
        (r) => vivo && setLeitura("erro" in r ? { tipo: "erro", mensagem: r.erro } : { tipo: "lida", lidas: r }),
        () => vivo && setLeitura({ tipo: "erro", mensagem: arquivos.length === 1 ? `Não consegui ler “${arquivos[0].name}”.` : "Não consegui ler os arquivos." }),
      );
    return () => {
      vivo = false;
    };
  }, [arquivos]);

  if (leitura.tipo === "lendo" || espera.visivel)
    return (
      <Janela
        titulo="Importar anotações"
        largura={LARGURA}
        aoFechar={aoFechar}
        acoes={
          <Botao altura={36} onClick={aoFechar}>
            Cancelar
          </Botao>
        }
      >
        <div className="ob-imp__espera" role="status">
          {espera.visivel ? (
            <>
              <MelPingando altura={64} pronto={espera.pronto} aoTerminar={espera.terminou} />
              <p>{arquivos.length === 1 ? "Lendo o arquivo" : "Lendo os arquivos"}</p>
            </>
          ) : null}
        </div>
      </Janela>
    );
  if (leitura.tipo === "erro")
    return (
      <Janela
        titulo="Importar anotações"
        largura={LARGURA}
        aoFechar={aoFechar}
        acoes={
          <Botao altura={36} variante="principal" onClick={aoFechar}>
            Fechar
          </Botao>
        }
      >
        <p className="ob-imp__erro" role="alert">
          {leitura.mensagem.charAt(0).toUpperCase() + leitura.mensagem.slice(1)}
        </p>
      </Janela>
    );
  return <PaginasParaImportar lidas={leitura.lidas} arquivos={arquivos} dados={dados} lojas={lojas} aoImportar={aoImportar} aoFechar={aoFechar} />;
}

/** A obra (ou o trabalho) para onde a página vai: o botão a diz e abre a lista para trocar. */
function DestinoDaPagina({ nome, pagina, itens }: { nome: string; pagina: string; itens: () => ItemDoMenu[] }) {
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Botao ref={botao} variante="quieto" altura={28} data-dica={nome} aria-label={`${pagina} vai para ${nome}`} aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        <span className="ob-imp__destino-nome">{nome}</span>
        <Icone nome="abrir-lista" tamanho={18} />
      </Botao>
      {aberto ? <Menu rotulo="Para onde a página vai" itens={itens()} ancora={botao} largura={340} alturaMaxima={420} busca={{ rotulo: "Buscar obra ou trabalho", semNada: "Nada com essa busca" }} aoFechar={() => setAberto(false)} /> : null}
    </>
  );
}

interface PropsDaLista extends Props {
  lidas: PaginasLidas;
}

function PaginasParaImportar({ lidas, arquivos, dados, lojas, aoImportar, aoFechar }: PropsDaLista) {
  const { paginas, naoVeio } = lidas;
  const { anotacoes, trabalhos, deHoje, biblioteca, problemas, chamar } = dados;
  // O que a pessoa escolheu, por página; o resto é o que se sugere.
  const [destinos, setDestinos] = useState<ReadonlyMap<number, Destino>>(new Map());
  const [marcas, setMarcas] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [importando, setImportando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const sugeridos = useMemo(
    () =>
      paginas.map((p): Destino => {
        const obra = biblioteca && obraSugerida(p, biblioteca);
        return obra ? { tipo: "obra", obra } : { tipo: "ninguem" };
      }),
    [paginas, biblioteca],
  );
  const linhas = useMemo(
    () =>
      paginas.map((pagina, i) => {
        const destino = destinos.get(i) ?? sugeridos[i];
        const problema = destino.tipo === "obra" ? problemas.find((p) => p.obra !== undefined && deHoje(p.obra) === deHoje(destino.obra.codigo)) : undefined;
        const jaEsta = !problema && jaEstaNasAnotacoes(pagina, destino, anotacoes, trabalhos ?? [], deHoje);
        return { pagina, destino, problema, jaEsta, marcada: !problema && (marcas.get(i) ?? !jaEsta) };
      }),
    [paginas, destinos, sugeridos, marcas, problemas, anotacoes, trabalhos, deHoje],
  );
  const total = linhas.length;
  const podem = linhas.filter((l) => !l.problema).length;
  const marcadas = linhas.filter((l) => l.marcada).length;
  const todasMarcadas = podem > 0 && marcadas === podem;
  const nadaNovo = linhas.every((l) => l.jaEsta);
  const soFechar = nadaNovo && marcadas === 0;

  const marcar = (i: number, m: boolean) => setMarcas((antes) => new Map(antes).set(i, m));
  const trocar = (i: number, d: Destino) => {
    setDestinos((antes) => new Map(antes).set(i, d));
    // Para outro lugar, a página pode já estar ou não: a marca volta a ser a que se sugere.
    setMarcas((antes) => {
      const novas = new Map(antes);
      novas.delete(i);
      return novas;
    });
  };
  const importar = async () => {
    if (importando) return;
    setImportando(true);
    setErro(null);
    const feita = await importarPaginas(
      lojas,
      linhas.filter((l) => l.marcada),
      trabalhos ?? [],
    ).catch((e: unknown): Importacao => ({ ok: false, erro: `${e instanceof Error ? e.message : String(e)}.` }));
    setImportando(false);
    // Nada entrou: as escolhas ficam, para tentar de novo.
    if (!feita.ok) return setErro(feita.erro);
    aoFechar();
    aoImportar(feita);
  };

  const nomeDoDestino = (d: Destino) => {
    if (d.tipo === "ninguem") return "Sem obra";
    if (d.tipo === "trabalho") return d.dono.nome;
    const n = chamar(d.obra);
    return n.embaixo === "sem autor" ? comAno(n) : `${comAno(n)} · ${n.titulo}`;
  };
  const naoVem = fraseDoQueNaoVeio(naoVeio);

  return (
    <Janela
      titulo="Importar anotações"
      largura={LARGURA}
      aoFechar={aoFechar}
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
            <Botao altura={36} variante="principal" disabled={!marcadas || importando} onClick={() => void importar()}>
              {marcadas ? `Importar ${quantas(marcadas, "página", "páginas")}` : "Importar"}
            </Botao>
          </>
        )
      }
    >
      <div className="ob-imp">
        {nadaNovo ? (
          <p className="ob-imp__nada" role="status">
            {total === 1 ? "A página já está" : `Todas as ${total} páginas já estão`} nas anotações. Não há nada novo para importar.
          </p>
        ) : total > 1 ? (
          <div className="ob-imp__resumo">
            <Selecionar nome={todasMarcadas ? "Desmarcar todas" : "Marcar todas"} marcado={todasMarcadas} disabled={!podem} aoMudar={() => setMarcas(new Map(linhas.map((_, i) => [i, !todasMarcadas])))} />
            <b className="ob-imp__quantas">{`${marcadas} de ${total} selecionadas`}</b>
            {arquivos.length === 1 ? <p>{`· de “${arquivos[0].name}”`}</p> : null}
          </div>
        ) : null}
        {naoVem ? <p className="ob-imp__nao-vem">{naoVem}</p> : null}
        <ul className="ob-imp__lista">
          {linhas.map(({ pagina, destino, problema, jaEsta, marcada }, i) => {
            const titulo = pagina.titulo || TITULO_PROVISORIO;
            const nome = nomeDoDestino(destino);
            return (
              <li key={i} className="ob-imp__linha" data-ja-esta={!marcada ? "" : undefined}>
                <Selecionar nome={`Importar ${titulo}`} marcado={marcada} disabled={!!problema} aoMudar={(m) => marcar(i, m)} />
                <div className="ob-imp__obra">
                  <span className="ob-imp__nome">
                    <b>{titulo}</b>
                    <span className="ob-imp__apoio">{oQueTem(pagina)}</span>
                  </span>
                  <span className="ob-imp__destino">
                    <span className="ob-imp__apoio">Vai para</span>
                    <DestinoDaPagina nome={nome} pagina={titulo} itens={() => itensDoDestino(dados, destino, (d) => trocar(i, d))} />
                    {jaEsta && !nadaNovo ? <Etiqueta>Já está nas anotações</Etiqueta> : null}
                  </span>
                  {problema ? <span className="ob-imp__alerta">{`A página desta obra não abriu, e por isso não recebe mais nada: ${problema.erro}.`}</span> : null}
                </div>
              </li>
            );
          })}
        </ul>
        {erro ? (
          <p className="ob-imp__erro" role="alert">
            Nada foi importado. {erro}
          </p>
        ) : null}
      </div>
    </Janela>
  );
}
