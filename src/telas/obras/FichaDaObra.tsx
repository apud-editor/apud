// A ficha de uma obra na Biblioteca (R15g): no painel à direita ou, na janela estreita, embaixo da própria linha. O tipo, o
// título, os autores e o ano; "Abrir anotações", "Editar" e o ⋯; depois as etiquetas, em que trabalhos ela é usada e a
// referência na norma da Biblioteca; e, no fim, as duas últimas anotações, só para ler.

import { useEffect, useRef, useState } from "react";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { PedacoDaLista } from "../../citacoes/lista";
import type { LojaDasAnotacoes } from "../../anotacoes/guardada";
import type { BlocoDaAnotacao, PaginaDeAnotacoes } from "../../anotacoes/modelo";
import { EtiquetasDaObra } from "../../anotacoes/tela/EtiquetasDaObra";
import { autoresPorInteiro, ehAnotacao, letrasDe, oQueDiz, paginaNaTela } from "../../anotacoes/tela/lista";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { NOME_DO_TIPO_NA_TELA } from "../../referencias/formulario";
import { anoDaObra } from "../../referencias/lista";
import type { DadoQueFalta } from "../../referencias/faltam";
import type { EstiloDoFormulario } from "../estilo-do-formulario";
import { PedacosDaLista } from "../ListaDeReferenciasNoTexto";
import type { UsoDaObra } from "./lista-da-biblioteca";
import { trechosDoTitulo } from "../../documento/titulo-com-forma";
import { TituloDesenhado } from "../../editor/TituloDesenhado";

export interface PropsDaFicha {
  obra: ObraDaBiblioteca;
  /** Nulo enquanto os trabalhos são lidos: a referência espera a norma. */
  estilo: EstiloDoFormulario;
  pagina: PaginaDeAnotacoes | undefined;
  /** Os trabalhos que usam a obra; nulo enquanto não se sabe. */
  usos: readonly UsoDaObra[] | null;
  faltam: readonly DadoQueFalta[] | undefined;
  /** Na janela estreita, embaixo da linha: sem o título, que já está nela, e sem as anotações. */
  estreita?: boolean;
  itensDoMais: () => ItemDoMenu[];
  itensDeAdicionar: () => ItemDoMenu[];
  existe: (obra: string) => boolean;
  anotacoes: LojaDasAnotacoes;
  aoEditar: () => void;
  aoAbrirTrabalho: (arquivo: string) => void;
  aoAbrirAnotacoes?: () => void;
  aoFechar: () => void;
  aoAbrirOMenuDeEtiquetas: (aberto: boolean) => void;
}

export function FichaDaObra({ obra, estilo, pagina, usos, faltam, estreita, itensDoMais, itensDeAdicionar, existe, anotacoes, aoEditar, aoAbrirTrabalho, aoAbrirAnotacoes, aoFechar, aoAbrirOMenuDeEtiquetas }: PropsDaFicha) {
  const r = obra.obra;
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  useEffect(() => {
    let viva = true;
    estilo.montar([r]).then(
      ([p]) => viva && setPronta(p?.length ? p : null),
      () => viva && setPronta(null),
    );
    return () => {
      viva = false;
    };
  }, [r, estilo]);
  const [menu, setMenu] = useState<"mais" | "adicionar" | null>(null);
  const mais = useRef<HTMLButtonElement>(null);
  const semTrabalho = useRef<HTMLButtonElement>(null);
  const [adicionando, setAdicionando] = useState(false);

  const ultimas = estreita ? [] : (pagina?.blocos ?? []).filter(ehAnotacao).slice(-2).reverse();
  const ano = anoDaObra(r);
  const dados = [autoresPorInteiro(r) || "Sem autor", ano ? String(ano) : (r.dataIncerta ?? "")].filter(Boolean).join(", ");

  return (
    <div className="ob-ficha">
      <p className="ob-ficha__tipo">{NOME_DO_TIPO_NA_TELA[r.tipo]}</p>
      {estreita ? null : (
        <>
          <div className="ob-ficha__alto">
            <h2 className="ob-ficha__titulo">
              <TituloDesenhado trechos={trechosDoTitulo(r)} />
            </h2>
            <BotaoDeIcone nome="Fechar o painel" data-dica="Fechar (Esc)" icone="fechar" altura={28} onClick={aoFechar} />
          </div>
          <p className="ob-ficha__dados-da-obra">{dados}</p>
        </>
      )}
      <div className="ob-ficha__acoes">
        {aoAbrirAnotacoes ? (
          <Botao altura={32} icone="anotacoes" onClick={aoAbrirAnotacoes}>
            {pagina ? "Abrir anotações" : "Anotar"}
          </Botao>
        ) : null}
        <Botao altura={32} icone="renomear" onClick={aoEditar}>
          Editar
        </Botao>
        <BotaoDeIcone ref={mais} nome="Mais opções da obra" icone="mais" aria-haspopup="menu" aria-expanded={menu !== null} ligado={menu !== null} onClick={() => setMenu((m) => (m ? null : "mais"))} />
        {menu ? (
          <Menu
            key={menu}
            rotulo={menu === "mais" ? "Mais opções da obra" : "Adicionar a um trabalho"}
            largura={264}
            ancora={mais}
            itens={
              menu === "mais"
                ? [{ tipo: "item", id: "adicionar", rotulo: "Adicionar a um trabalho…", icone: "trabalho", aoEscolher: () => setMenu("adicionar") }, ...itensDoMais()]
                : itensDeAdicionar()
            }
            aoFechar={() => setMenu((m) => (m === menu ? null : m))}
          />
        ) : null}
      </div>
      <dl className="ob-ficha__linhas">
        <dt>Etiquetas</dt>
        <dd>
          <EtiquetasDaObra obra={obra.codigo} existe={existe} loja={anotacoes} aoAbrirOMenu={aoAbrirOMenuDeEtiquetas} />
        </dd>
        <dt>Usada em</dt>
        <dd>
          {usos === null ? null : usos.length ? (
            usos.map((u) => (
              <button key={u.arquivo} type="button" className="ob-usada" data-dica={`Abrir “${u.nome}”`} onClick={() => aoAbrirTrabalho(u.arquivo)}>
                {u.nome}
              </button>
            ))
          ) : (
            <>
              <Botao ref={semTrabalho} variante="quieto" altura={28} icone="novo" aria-haspopup="menu" aria-expanded={adicionando} onClick={() => setAdicionando((a) => !a)}>
                Adicionar a um trabalho
              </Botao>
              {adicionando ? <Menu rotulo="Adicionar a um trabalho" largura={264} ancora={semTrabalho} itens={itensDeAdicionar()} aoFechar={() => setAdicionando(false)} /> : null}
            </>
          )}
        </dd>
        <dt>Referência</dt>
        <dd className="ob-ficha__referencia">
          <p>{pronta ? <PedacosDaLista pedacos={pronta} /> : r.titulo}</p>
          {faltam?.length ? (
            <span className="ob-ficha__falta">
              <span className="ob-ponto" aria-hidden="true" />
              Faltam dados
              <Botao variante="quieto" altura={28} onClick={aoEditar}>
                Completar
              </Botao>
            </span>
          ) : null}
        </dd>
      </dl>
      {ultimas.length ? (
        <section className="ob-ficha__ultimas" aria-label="Últimas anotações">
          <h3>Últimas anotações</h3>
          {ultimas.map((b) => (
            <Anotacao key={b.codigo} bloco={b} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

/** Uma anotação só para ler: a citação com a barra e a página; o resto, o texto. */
function Anotacao({ bloco }: { bloco: BlocoDaAnotacao }) {
  if (bloco.tipo === "citacao" && letrasDe(bloco.trecho).trim()) {
    const pagina = paginaNaTela(bloco.localizador);
    return (
      <div className="ob-ficha__citacao">
        <p>{letrasDe(bloco.trecho)}</p>
        {pagina ? <span>{pagina}</span> : null}
      </div>
    );
  }
  return <p className="ob-ficha__texto">{oQueDiz(bloco)}</p>;
}
