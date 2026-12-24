// Uma página de anotações aberta (R15c): a barra do alto, o nome, os dados em linhas de nome e valor, o texto e a barra de estado.
// O nome e o autor vêm do cadastro e não se editam aqui; só o título de uma página sem obra se escreve nela mesma.

import { EtiquetasDaObra } from "./EtiquetasDaObra";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { obraDaBiblioteca } from "../../biblioteca/biblioteca";
import { nomeDoTipo } from "../../documento/tipos-de-trabalho";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Vazio } from "../../pecas/Vazio";
import { trabalhoDaPagina } from "../contas";
import { temAlgoEscrito, type FormatoDaPagina } from "../exportar";
import type { DonoDaPagina, PaginaDeAnotacoes } from "../modelo";
import { BarraDeEstado } from "./BarraDeEstado";
import type { DadosDasAnotacoes } from "./dados";
import { EditorDeBlocos, type ControleDoTexto } from "./EditorDeBlocos";
import { autoresPorInteiro, contagem, nomeDaPagina, obrasAnotadasDoTrabalho } from "./lista";
import { itemDaObra, itensDeAdicionar, itensDeLigar } from "./menus";

export interface ControleDaPagina extends Pick<ControleDoTexto, "focar" | "irAoBloco" | "adotar"> {
  rolagem(): number;
}

interface Props {
  dados: DadosDasAnotacoes;
  dono: DonoDaPagina;
  /** Nula enquanto a página não nasceu. */
  pagina: PaginaDeAnotacoes | null;
  rolagemInicial?: number;
  aoNascer: (pagina: string) => void;
  aoAbrirPagina: (pagina: string, bloco?: string) => void;
  aoAbrirATrabalho: (arquivo: string) => void;
  aoVerNaBiblioteca: (obra: string) => void;
  aoIrAoTrabalho: (arquivo: string) => void;
  aoEditarAObra: (obra: string) => void;
  aoAdicionar: (obra: string, t: LinhaDoPainel) => void;
  aoLigar: (obra: string) => void;
  aoApagar: () => void;
  aoCriarFichamento?: (obra: string) => void;
  aoExportar: (formato: FormatoDaPagina) => void;
  /** Abre o pop-up que fica por cima do PDF, já nesta página (R15e). */
  aoAnotarLendo: () => void;
  ref?: Ref<ControleDaPagina>;
}

export function PaginaAberta({ dados, dono, pagina, rolagemInicial = 0, aoNascer, aoAbrirPagina, aoAbrirATrabalho, aoVerNaBiblioteca, aoIrAoTrabalho, aoEditarAObra, aoAdicionar, aoLigar, aoApagar, aoCriarFichamento, aoExportar, aoAnotarLendo, ref }: Props) {
  const rolo = useRef<HTMLDivElement>(null);
  const nomeNoTexto = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLTextAreaElement>(null);
  const mais = useRef<HTMLButtonElement>(null);
  const texto = useRef<ControleDoTexto>(null);
  const [soCitacoes, setSoCitacoes] = useState(false);
  const [menu, setMenu] = useState<"opcoes" | "adicionar" | "ligar" | null>(null);
  const [escondeu, setEscondeu] = useState(false);
  const [rolada, setRolada] = useState(false);

  const obra = dono.tipo === "obra" ? dados.chamar(dono.obra) : null;
  const daBiblioteca = obra && dados.biblioteca ? obraDaBiblioteca(dados.biblioteca, obra.codigo) : undefined;
  const trabalho = trabalhoDaPagina(dono, dados.trabalhos ?? []);
  const nome = nomeDaPagina(dono, dados);
  const blocos = pagina?.blocos ?? [];

  useLayoutEffect(() => {
    if (rolo.current && rolagemInicial) rolo.current.scrollTop = rolagemInicial;
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // O nome nunca está nos dois lugares: ele entra na barra quando o do texto some por inteiro.
  useLayoutEffect(() => {
    const el = rolo.current;
    if (!el) return;
    const conferir = () => {
      setRolada(el.scrollTop > 0);
      const r = nomeNoTexto.current?.getBoundingClientRect();
      setEscondeu(!!r && el.scrollTop > 0 && r.bottom <= el.getBoundingClientRect().top);
    };
    conferir();
    el.addEventListener("scroll", conferir, { passive: true });
    window.addEventListener("resize", conferir);
    return () => {
      el.removeEventListener("scroll", conferir);
      window.removeEventListener("resize", conferir);
    };
  }, []);

  const focar = () => {
    if (dono.tipo === "ninguem" && !dono.titulo.trim()) titulo.current?.focus();
    else texto.current?.focar();
  };
  useImperativeHandle(ref, () => ({ focar, irAoBloco: (c) => texto.current?.irAoBloco(c), adotar: (p) => texto.current?.adotar(p), rolagem: () => rolo.current?.scrollTop ?? 0 }));

  // ---- o título de uma página sem obra ---------------------------------------------------------------------------------

  const tituloGuardado = dono.tipo === "ninguem" ? dono.titulo : "";
  const [escrito, setEscrito] = useState(tituloGuardado);
  // O que veio de fora (um "Desfazer") vale; o que se está escrevendo é o que já foi guardado.
  useEffect(() => setEscrito((e) => (e.trim() === tituloGuardado.trim() ? e : tituloGuardado)), [tituloGuardado]);
  useLayoutEffect(() => {
    const el = titulo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [escrito]);
  const escreverOTitulo = (valor: string) => {
    const novo = valor.replace(/\s*\n\s*/g, " ");
    setEscrito(novo);
    if (!pagina) {
      if (!novo.trim()) return;
      const nasceu = dados.loja.criarPagina({ tipo: "ninguem", titulo: novo.trim() });
      if (!nasceu) return;
      texto.current?.adotar(nasceu.codigo);
      aoNascer(nasceu.codigo);
      return;
    }
    dados.loja.mudar((a, ao) => {
      const p = a.get(pagina.codigo);
      return { anotacoes: p?.dono.tipo === "ninguem" && p.dono.titulo !== novo.trim() ? new Map(a).set(p.codigo, { ...p, dono: { tipo: "ninguem", titulo: novo.trim() }, mudadaEm: ao.agora }) : a, valor: null };
    });
  };

  // ---- os menus --------------------------------------------------------------------------------------------------------

  const ligavel = dono.tipo === "ninguem" || (dono.tipo === "obra" && !!dados.biblioteca && !daBiblioteca);
  const semNada = temAlgoEscrito(blocos) ? {} : { desativado: true, dica: "Ainda não há nada escrito nesta página" };
  const opcoes: ItemDoMenu[] = [
    ...(daBiblioteca
      ? [
          { tipo: "item" as const, id: "editar", rotulo: "Editar a obra…", icone: "renomear" as const, aoEscolher: () => aoEditarAObra(daBiblioteca.codigo) },
          { tipo: "item" as const, id: "adicionar", rotulo: "Adicionar a um trabalho…", icone: "trabalho" as const, aoEscolher: () => setMenu("adicionar") },
          ...(aoCriarFichamento ? [{ tipo: "item" as const, id: "fichamento", rotulo: "Criar fichamento…", icone: "anotacoes" as const, aoEscolher: () => aoCriarFichamento(daBiblioteca.codigo) }] : []),
        ]
      : []),
    ...(ligavel ? [{ tipo: "item" as const, id: "ligar", rotulo: "Ligar a uma obra…", icone: "referencias" as const, desativado: !dados.biblioteca?.obras.length, aoEscolher: () => setMenu("ligar") }] : []),
    ...(daBiblioteca || ligavel ? [{ tipo: "separador" as const, id: "s1" }] : []),
    { tipo: "item", id: "word", rotulo: "Exportar em Word…", icone: "exportar", ...semNada, aoEscolher: () => aoExportar("word") },
    { tipo: "item", id: "markdown", rotulo: "Exportar em Markdown…", icone: "exportar", ...semNada, aoEscolher: () => aoExportar("markdown") },
    { tipo: "separador", id: "s2" },
    { tipo: "item", id: "apagar", rotulo: "Apagar a página", icone: "apagar", perigoso: true, desativado: !pagina, aoEscolher: aoApagar },
  ];

  const usos = daBiblioteca ? dados.uso?.get(daBiblioteca.codigo) : undefined;
  const anotadas = dono.tipo === "trabalho" ? obrasAnotadasDoTrabalho(dados, pagina ?? dono.arquivo) : [];
  const deQuem =
    dono.tipo === "obra"
      ? [(daBiblioteca && autoresPorInteiro(daBiblioteca.obra)) || (obra!.embaixo === "sem autor" ? "Sem autor" : obra!.nome), obra!.ano].filter(Boolean).join(", ")
      : dono.tipo === "trabalho"
        ? ["Anotações do trabalho", ...(trabalho?.trabalho ? [nomeDoTipo(trabalho.trabalho.tipo), trabalho.trabalho.modelo.identificacao.nome] : dados.trabalhos ? ["Não está na pasta"] : [])].join(" · ")
        : null;

  return (
    <section className="an-pagina" aria-label={`Anotações: ${nome}`}>
      <div className="an-pagina__barra" data-rolada={rolada ? "" : undefined}>
        <span className="an-pagina__nome" aria-hidden="true">
          {escondeu ? nome : ""}
        </span>
        <EscolhaEntrePoucas
          rotulo="O que mostrar"
          opcoes={[
            { valor: "tudo", rotulo: "Tudo" },
            { valor: "citacoes", rotulo: "Só citações" },
          ]}
          valor={soCitacoes ? "citacoes" : "tudo"}
          aoMudar={(v) => setSoCitacoes(v === "citacoes")}
        />
        <Botao altura={32} icone="anotar-lendo" onClick={aoAnotarLendo}>
          Anotar lendo
        </Botao>
        {daBiblioteca ? <BotaoDeIcone nome="Ver na Biblioteca" icone="referencias" altura={32} onClick={() => aoVerNaBiblioteca(daBiblioteca.codigo)} /> : null}
        {trabalho?.trabalho ? <BotaoDeIcone nome="Abrir o trabalho" icone="trabalho" altura={32} onClick={() => aoIrAoTrabalho(trabalho.arquivo)} /> : null}
        <BotaoDeIcone ref={mais} nome="Mais opções da página" icone="mais" altura={32} aria-haspopup="menu" aria-expanded={menu !== null} ligado={menu !== null} onClick={() => setMenu((m) => (m ? null : "opcoes"))} />
        {menu ? (
          <Menu
            key={menu}
            rotulo={menu === "opcoes" ? "Opções da página" : menu === "adicionar" ? "Adicionar a um trabalho" : "Ligar a uma obra"}
            itens={menu === "opcoes" ? opcoes : menu === "adicionar" ? itensDeAdicionar(dados, daBiblioteca?.codigo ?? "", (t) => aoAdicionar(daBiblioteca!.codigo, t)) : itensDeLigar(dados, aoLigar)}
            ancora={mais}
            {...(menu === "opcoes" ? {} : { largura: 308 })}
            {...(menu === "ligar" ? { busca: { rotulo: "Buscar obra" }, alturaMaxima: 420 } : {})}
            aoFechar={() => setMenu((m) => (m === menu ? null : m))}
          />
        ) : null}
      </div>
      <div
        ref={rolo}
        className="an-pagina__rolo"
        onMouseDown={(e) => {
          // Clicar no vazio embaixo do texto escreve no fim, como numa folha.
          const fim = rolo.current?.querySelector(".an-texto")?.getBoundingClientRect().bottom ?? Infinity;
          if (e.button !== 0 || soCitacoes || e.clientY < fim || (e.target as Element).closest("button, a, input, textarea, [role=menu], [role=dialog]")) return;
          e.preventDefault();
          texto.current?.focar();
        }}
      >
        <div className="an-pagina__miolo">
          {dono.tipo === "ninguem" ? (
            <textarea
              ref={(el) => {
                titulo.current = el;
                nomeNoTexto.current = el;
              }}
              className="an-titulo an-titulo--escrito"
              rows={1}
              aria-label="Título da página"
              placeholder="Título"
              value={escrito}
              onChange={(e) => escreverOTitulo(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                texto.current?.focar();
              }}
            />
          ) : (
            <h1 ref={nomeNoTexto as Ref<HTMLHeadingElement>} className="an-titulo">
              {obra ? obra.titulo : nome}
            </h1>
          )}
          {deQuem ? <p className="an-autor">{deQuem}</p> : null}
          {daBiblioteca || dono.tipo === "trabalho" ? (
            <dl className="an-dados">
              {daBiblioteca ? (
                <div className="an-dados__linha">
                  <dt>Etiquetas</dt>
                  <dd>
                    <EtiquetasDaObra obra={daBiblioteca.codigo} existe={(c) => !!obraDaBiblioteca(dados.biblioteca!, c)} loja={dados.loja} />
                  </dd>
                </div>
              ) : null}
              {daBiblioteca ? (
                <div className="an-dados__linha">
                  <dt>Usada em</dt>
                  <dd>
                    {!dados.uso ? null : usos?.length ? (
                      usos.map((u) => (
                        <button key={u.arquivo} type="button" className="an-ligacao" data-dica={`Anotações de “${u.nome}”`} onClick={() => aoAbrirATrabalho(u.arquivo)}>
                          {u.nome}
                        </button>
                      ))
                    ) : (
                      <AdicionarAUmTrabalho itens={() => itensDeAdicionar(dados, daBiblioteca.codigo, (t) => aoAdicionar(daBiblioteca.codigo, t))} />
                    )}
                  </dd>
                </div>
              ) : (
                <div className="an-dados__linha">
                  <dt>Obras</dt>
                  <dd>
                    {anotadas.length ? (
                      <BotaoDeMenu
                        texto={`${anotadas.length} com anotações`}
                        nome="Obras com anotações"
                        largura={308}
                        alturaMaxima={420}
                        busca={{ rotulo: "Buscar obra" }}
                        itens={() => anotadas.map((o) => ({ ...itemDaObra(o.pagina.codigo, o.obra, () => aoAbrirPagina(o.pagina.codigo)), atalho: String(o.anotacoes) }) as ItemDoMenu)}
                      />
                    ) : (
                      <span className="an-dados__nada">Nenhuma com anotações</span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          ) : null}
          <hr className="an-fio" />
          <EditorDeBlocos
            ref={texto}
            dados={dados}
            dono={dono}
            pagina={pagina?.codigo ?? null}
            soCitacoes={soCitacoes}
            rolo={rolo}
            aoNascer={aoNascer}
            aoAbrirPagina={aoAbrirPagina}
            aoSairDasCitacoes={() => setSoCitacoes(false)}
          />
          {soCitacoes && !contagem(blocos).citacoes ? <Vazio tamanho={64} titulo="Nenhuma citação ainda" /> : null}
        </div>
      </div>
      <BarraDeEstado loja={dados.loja} blocos={blocos} />
    </section>
  );
}

/** "+ Adicionar a um trabalho", na linha "Usada em" de uma obra que não está em nenhum. */
function AdicionarAUmTrabalho({ itens }: { itens: () => ItemDoMenu[] }) {
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Botao ref={botao} variante="quieto" altura={28} icone="novo" aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        Adicionar a um trabalho
      </Botao>
      {aberto ? <Menu rotulo="Adicionar a um trabalho" itens={itens()} ancora={botao} aoFechar={() => setAberto(false)} /> : null}
    </>
  );
}
