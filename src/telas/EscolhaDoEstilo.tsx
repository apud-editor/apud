// A escolha do estilo das referências de uma revista (partes 4b-1 e 4b-4): a busca no catálogo do Zotero que vai dentro
// do Apud (pelo nome, pela sigla ou pelo ISSN, sem internet) ou um arquivo .csl que a revista mandou. Morava na janela
// "Novo modelo…", que saiu na R6h e voltou na R11a (decisão do Francisco, 21/12/2026: modelos/JanelaDoNovoModelo.tsx, que usa
// esta busca como está); serve também ao Editor de modelo
// ("Trocar o estilo das referências"), refeito na R6l com as peças comuns (CampoDeTexto, Interruptor, Botao).

import { useEffect, useMemo, useRef, useState } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Interruptor } from "../pecas/Interruptor";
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
    <div className="em-estilo-revista">
      {escolhido && (
        <div className="em-estilo-escolhido" role="status">
          <b>{resumoDoEstilo(escolhido.estilo)}</b>
          <span className="em-estilo-origem">de {escolhido.origem}</span>
          <span className="em-apoio">{AVISO_DO_ESTILO_DA_REVISTA}</span>
          <Botao altura={28} onClick={() => aoEscolher(null)}>
            Tirar
          </Botao>
        </div>
      )}
      <CampoDeTexto
        type="search"
        rotulo="Procurar a revista ou o estilo"
        value={busca}
        onChange={setBusca}
        placeholder="Nome da revista, sigla ou ISSN"
        autoComplete="off"
        spellCheck={false}
        disabled={catalogo.estado !== "pronto"}
      />
      <Interruptor ligado={soPortugues} aoMudar={setSoPortugues}>
        Só estilos em português
      </Interruptor>
      {(catalogo.estado === "abrindo" || esperaDoCatalogo.visivel) && (
        <p className="em-apoio">
          {esperaDoCatalogo.visivel && <AbelhaDaEspera pronto={esperaDoCatalogo.pronto} aoTerminar={esperaDoCatalogo.terminou} />}
          Abrindo o catálogo de estilos{esperaDoCatalogo.visivel ? "" : "…"}
        </p>
      )}
      {catalogo.estado === "erro" && (
        <p className="em-erro" role="alert">
          {catalogo.erro}. Você ainda pode importar o arquivo .csl da revista.
        </p>
      )}
      {catalogo.estado === "pronto" && busca.trim() !== "" && (
        <>
          <ul className="em-estilo-achados" aria-label="Estilos encontrados">
            {achados.achados.map((a) => (
              <li key={a.estilo.a}>
                <button
                  type="button"
                  className="em-item em-estilo-achado"
                  data-marcado={escolhido?.estilo.ficha.titulo === a.estilo.t && escolhido.origem === "catálogo do Zotero" ? "" : undefined}
                  disabled={trabalhando}
                  onClick={() => void escolher(a)}
                >
                  <span>{a.estilo.t}</span>
                  <span className="em-onde">{descricaoDoAchado(a.estilo)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="em-apoio" aria-live="polite">
            {achados.total === 0
              ? "Nenhum estilo com esse nome. Tente só uma parte do nome, a sigla ou o ISSN."
              : achados.total > achados.achados.length
                ? `Mostrando ${achados.achados.length} de ${achados.total}: escreva mais para achar o seu.`
                : `${achados.total} ${achados.total === 1 ? "estilo" : "estilos"}.`}
          </p>
        </>
      )}
      {problema && (
        <p className="em-erro" role="alert">
          {problema}
        </p>
      )}
      <div className="em-estilo-importar">
        <Botao altura={28} onClick={() => arquivo.current?.click()} disabled={trabalhando}>
          Importar um arquivo .csl…
        </Botao>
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
