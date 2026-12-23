// A lista à esquerda da aba Anotações (R15c): a busca, "Nova página", "Filtrar" e os grupos. Cada obra aparece uma vez só, e nunca
// dentro de um trabalho.

import { useRef, useState, type KeyboardEvent } from "react";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { CampoDeBusca } from "../../pecas/CampoDeBusca";
import Icone from "../../pecas/Icone";
import { Menu } from "../../pecas/Menu";
import type { DonoDaPagina } from "../modelo";
import type { DadosDasAnotacoes } from "./dados";
import { gruposDaLista, linhasDosGrupos, trabalhosDoFiltro, type Alvo, type LinhaDaLista } from "./lista";
import { itensDeNovaPagina, itensDoFiltro } from "./menus";

interface Props {
  dados: DadosDasAnotacoes;
  /** A chave do que está aberto. */
  aberta: string | null;
  /** A página aberta que ainda não nasceu. */
  nova: DonoDaPagina | null;
  busca: string;
  aoBuscar: (busca: string) => void;
  filtro: string | null;
  aoFiltrar: (arquivo: string | null) => void;
  aoAbrir: (alvo: Alvo) => void;
  aoNovaPagina: (dono: DonoDaPagina) => void;
  aoNovaObra: () => void;
}

export function ListaDePaginas({ dados, aberta, nova, busca, aoBuscar, filtro, aoFiltrar, aoAbrir, aoNovaPagina, aoNovaObra }: Props) {
  const [vez, setVez] = useState<string | null>(null);
  const [filtrando, setFiltrando] = useState(false);
  const botaoDoFiltro = useRef<HTMLButtonElement>(null);
  const grupos = gruposDaLista(dados, { busca, filtro, nova });
  const linhas = linhasDosGrupos(grupos);
  const filtrado = filtro === null ? undefined : dados.trabalhos?.find((t) => t.arquivo === filtro);
  // A lista é uma parada do Tab: a linha da vez, a aberta ou a primeira.
  const naVez = [vez, aberta].find((c) => c && linhas.some((l) => l.chave === c)) ?? linhas[0]?.chave;

  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    const itens = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-item]"));
    const i = itens.indexOf(document.activeElement as HTMLElement);
    const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: itens.length - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    itens[Math.max(0, Math.min(itens.length - 1, j))]?.focus();
  };
  const linha = (l: LinhaDaLista) => (
    <li key={l.chave}>
      <button type="button" className="an-item" data-item={l.chave} data-marcado={l.chave === aberta ? "" : undefined} aria-current={l.chave === aberta ? "page" : undefined} tabIndex={l.chave === naVez ? 0 : -1} onFocus={() => setVez(l.chave)} onClick={() => aoAbrir(l.alvo)}>
        <span className="an-item__nome">
          <b>{l.nome}</b>
          {l.ano ? ` (${l.ano})` : ""}
        </span>
        {l.embaixo ? <span className="an-item__embaixo">{l.embaixo}</span> : null}
      </button>
    </li>
  );
  const grupo = (nome: string, ls: LinhaDaLista[]) =>
    ls.length ? (
      <section aria-label={nome}>
        <h2 className="an-lista__grupo">{nome}</h2>
        <ul>{ls.map(linha)}</ul>
      </section>
    ) : null;

  return (
    <nav className="an-lista" aria-label="Páginas de anotações">
      <div className="an-lista__alto">
        <CampoDeBusca rotulo="Buscar anotação" placeholder="Buscar anotação" value={busca} onChange={aoBuscar} />
        <div className="an-lista__botoes">
          <NovaPagina dados={dados} aoAbrir={aoNovaPagina} aoNovaObra={aoNovaObra} />
          <span className="an-lista__resto" />
          {dados.anotacoes.size && trabalhosDoFiltro(dados).length ? (
            <BotaoDeIcone ref={botaoDoFiltro} nome="Filtrar" icone="filtrar" aria-haspopup="menu" aria-expanded={filtrando} ligado={filtrando || filtro !== null} onClick={() => setFiltrando((f) => !f)} />
          ) : null}
          {filtrando ? <Menu rotulo="Filtrar" itens={itensDoFiltro(dados, filtro, aoFiltrar)} ancora={botaoDoFiltro} largura={280} alturaMaxima={420} aoFechar={() => setFiltrando(false)} /> : null}
        </div>
        {filtro !== null ? (
          <button type="button" className="an-lista__filtro" data-dica="Tirar o filtro" aria-label={`Tirar o filtro ${filtrado?.trabalho?.nome ?? ""}`} onClick={() => aoFiltrar(null)}>
            <span>{filtrado?.trabalho?.nome ?? "Trabalho"}</span>
            <Icone nome="fechar" tamanho={18} />
          </button>
        ) : null}
      </div>
      <div className="an-lista__rolo" onKeyDown={teclar}>
        {grupo("Obras", grupos.obras)}
        {grupo("Trabalhos", grupos.trabalhos)}
        {grupo("Sem obra", grupos.semObra)}
        {grupos.problemas.length ? <ul className="an-lista__problemas">{grupos.problemas.map(linha)}</ul> : null}
        {linhas.length ? null : <p className="an-lista__nada">{busca.trim() ? "Nenhuma página com essa busca" : filtro !== null ? "Nenhuma página neste filtro" : ""}</p>}
      </div>
    </nav>
  );
}

/** "+ Nova página" e o menu dele: as obras e os trabalhos sem página, "Nova obra" e "Página sem obra". */
export function NovaPagina({ dados, aoAbrir, aoNovaObra, principal }: { dados: DadosDasAnotacoes; aoAbrir: (dono: DonoDaPagina) => void; aoNovaObra: () => void; principal?: boolean }) {
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Botao ref={botao} altura={principal ? 36 : 28} {...(principal ? { variante: "principal" as const } : {})} icone="novo" aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        Nova página
      </Botao>
      {aberto ? (
        <Menu rotulo="Nova página" itens={itensDeNovaPagina(dados, aoAbrir, aoNovaObra)} busca={{ rotulo: "Buscar obra ou trabalho" }} ancora={botao} largura={308} alturaMaxima={480} aoFechar={() => setAberto(false)} />
      ) : null}
    </>
  );
}
