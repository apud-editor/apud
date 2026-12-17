// A escolha do estilo das referências de uma revista (partes 4b-1 e 4b-4): a busca no catálogo do Zotero que vai dentro
// do Apud (pelo nome, pela sigla ou pelo ISSN, sem internet) ou um arquivo .csl que a revista mandou. Morava na janela
// "Novo modelo…", que saiu na R6h ("Novo modelo" abre o Editor de modelo direto, R3e); fica aqui para o Editor de modelo
// ("Trocar o estilo das referências"), que é refeito na R6l.

import { useEffect, useMemo, useRef, useState } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { CatalogoDoZotero, EstiloAchado } from "../citacoes/catalogo";
import { AVISO_DO_ESTILO_DA_REVISTA, descricaoDoAchado, estiloDeArquivo, resumoDoEstilo, type EstiloEscolhido } from "./estilo-da-revista";

type Catalogo = { estado: "abrindo" } | { estado: "pronto"; catalogo: CatalogoDoZotero } | { estado: "erro"; erro: string };

/** A busca no catálogo, o botão de importar um .csl e o estilo escolhido. */
export function EscolhaDoEstilo({
  escolhido,
  aoEscolher,
  abrirCatalogo,
}: {
  escolhido: EstiloEscolhido | null;
  aoEscolher: (e: EstiloEscolhido | null) => void;
  abrirCatalogo: () => Promise<CatalogoDoZotero>;
}) {
  const [catalogo, setCatalogo] = useState<Catalogo>({ estado: "abrindo" });
  const [busca, setBusca] = useState("");
  const [soPortugues, setSoPortugues] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const [trabalhando, setTrabalhando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const aguardando = useRef(0);
  // Espera pequena (0d-6): a abelha das palavrinhas, só se passar de 0,3 s.
  const esperaDoCatalogo = useEspera(catalogo.estado === "abrindo");

  useEffect(() => {
    let vivo = true;
    abrirCatalogo().then(
      (c) => vivo && setCatalogo({ estado: "pronto", catalogo: c }),
      (e: Error) => vivo && setCatalogo({ estado: "erro", erro: e.message }),
    );
    return () => {
      vivo = false;
    };
  }, [abrirCatalogo]);

  const achados = useMemo(
    () => (catalogo.estado === "pronto" ? catalogo.catalogo.buscar(busca, { soPortugues }) : { achados: [], total: 0 }),
    [catalogo, busca, soPortugues],
  );

  const escolher = async (a: EstiloAchado) => {
    if (catalogo.estado !== "pronto") return;
    const vez = ++aguardando.current;
    setProblema(null);
    setTrabalhando(true);
    try {
      const r = await catalogo.catalogo.paraImportar(a.estilo);
      if (vez !== aguardando.current) return;
      if (r.ok) aoEscolher({ estilo: r.estilo, origem: "catálogo do Zotero" });
      else setProblema(r.erro);
    } catch (e) {
      if (vez === aguardando.current) setProblema((e as Error).message);
    } finally {
      if (vez === aguardando.current) setTrabalhando(false);
    }
  };

  const doArquivo = async (f: File) => {
    const vez = ++aguardando.current;
    setProblema(null);
    setTrabalhando(true);
    try {
      const r = await estiloDeArquivo(f.name, await f.text(), catalogo.estado === "pronto" ? catalogo.catalogo : null);
      if (vez !== aguardando.current) return;
      if (r.ok) aoEscolher(r.escolhido);
      else setProblema(r.erro);
    } catch (e) {
      if (vez === aguardando.current) setProblema((e as Error).message);
    } finally {
      if (vez === aguardando.current) setTrabalhando(false);
    }
  };

  return (
    <div className="gl-estilo-revista">
      {escolhido && (
        <div className="gl-estilo-escolhido" role="status">
          <b>{resumoDoEstilo(escolhido.estilo)}</b>
          <span className="gl-estilo-origem">de {escolhido.origem}</span>
          <span className="aviso-form">{AVISO_DO_ESTILO_DA_REVISTA}</span>
          <button type="button" className="btn" onClick={() => aoEscolher(null)}>
            Tirar
          </button>
        </div>
      )}
      <label className="campo-form">
        <span>Procurar a revista ou o estilo</span>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Nome da revista, sigla ou ISSN"
          autoComplete="off"
          spellCheck={false}
          disabled={catalogo.estado !== "pronto"}
        />
      </label>
      <label className="opcao-escolha">
        <input type="checkbox" checked={soPortugues} onChange={(e) => setSoPortugues(e.target.checked)} />
        <span>Só estilos em português</span>
      </label>
      {(catalogo.estado === "abrindo" || esperaDoCatalogo.visivel) && (
        <p className="dica-form">
          {esperaDoCatalogo.visivel && <AbelhaDaEspera pronto={esperaDoCatalogo.pronto} aoTerminar={esperaDoCatalogo.terminou} />}
          Abrindo o catálogo de estilos{esperaDoCatalogo.visivel ? "" : "…"}
        </p>
      )}
      {catalogo.estado === "erro" && (
        <p className="erro-form" role="alert">
          {catalogo.erro}. Você ainda pode importar o arquivo .csl da revista.
        </p>
      )}
      {catalogo.estado === "pronto" && busca.trim() !== "" && (
        <>
          <ul className="gl-achados" aria-label="Estilos encontrados">
            {achados.achados.map((a) => (
              <li key={a.estilo.a}>
                <button
                  type="button"
                  className={`gl-achado ${escolhido?.estilo.ficha.titulo === a.estilo.t && escolhido.origem === "catálogo do Zotero" ? "on" : ""}`}
                  disabled={trabalhando}
                  onClick={() => void escolher(a)}
                >
                  <span className="gl-achado-nome">{a.estilo.t}</span>
                  <span className="gl-achado-info">{descricaoDoAchado(a.estilo)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="dica-form" aria-live="polite">
            {achados.total === 0
              ? "Nenhum estilo com esse nome. Tente só uma parte do nome, a sigla ou o ISSN."
              : achados.total > achados.achados.length
                ? `Mostrando ${achados.achados.length} de ${achados.total}: escreva mais para achar o seu.`
                : `${achados.total} ${achados.total === 1 ? "estilo" : "estilos"}.`}
          </p>
        </>
      )}
      {problema && (
        <p className="erro-form" role="alert">
          {problema}
        </p>
      )}
      <div className="gl-importar-csl">
        <button type="button" className="btn" onClick={() => arquivo.current?.click()} disabled={trabalhando}>
          Importar um arquivo .csl…
        </button>
        <input
          ref={arquivo}
          type="file"
          accept=".csl,.xml,text/xml,application/xml"
          hidden
          aria-label="Arquivo .csl da revista"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void doArquivo(f);
          }}
        />
      </div>
    </div>
  );
}
