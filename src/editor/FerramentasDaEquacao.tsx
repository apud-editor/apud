import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import type { NumeracaoDaEquacao } from "../documento/modelo";
import { equacaoDosAtributos } from "../documento/tiptap";
import type { CampoDaFormula } from "../equacoes/campo";
import { codigoInteiro, lerFormula } from "../equacoes/ler";
import { MODELOS, type OQueFazer } from "../equacoes/procurar";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import type { NomeDeIcone } from "../pecas/funcoes";
import Icone from "../pecas/Icone";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import type { Retangulo } from "../pecas/posicao";
import { zoomDe } from "../pecas/zoom";
import { beiraDeCima, useFlutuar, type AncoraNoTexto } from "../pecas/useFlutuar";
import { BuscaDeFormulas } from "./BuscaDeFormulas";
import { comValeDaqui, daParaMudarOsAtalhos } from "./atalhos-no-texto";
import { DesenhoDaFormula } from "./DesenhoDaFormula";
import { ALTURA_DE_UM_MENU, formulasDaqui, type MenuDaEquacao, type SessaoDaEquacao, type VistaDaFormula } from "./equacao-aberta";
import { comoFicaria } from "./numeros-das-equacoes";
import { cabeEmLinhaPropria, trocarDeLugar } from "./por-equacao";

/** Monta a linha de ferramentas: embaixo da fórmula, dentro da moldura; na frase, num cartão solto. Devolve como tirar. */
export function montarAsFerramentas(vista: VistaDaFormula, sessao: SessaoDaEquacao): () => void {
  const lugar = document.createElement("div");
  lugar.className = "eq-ferramentas-lugar";
  if (vista.naFrase) {
    lugar.setAttribute("data-da-equacao", "");
    lugar.addEventListener("keydown", sessao.aoTeclar);
    document.body.append(lugar);
  } else vista.dom.append(lugar);
  const raiz = createRoot(lugar);
  raiz.render(<Ferramentas vista={vista} sessao={sessao} />);
  return () => {
    lugar.remove();
    // A equação pode fechar no meio de um desenho do React: ele não aceita que se desmonte ali.
    queueMicrotask(() => raiz.unmount());
  };
}

const LETRAS: readonly [comando: string, nome: string, amostra: string, tecla?: string][] = [
  ["\\mathbf", "Negrito", "\\mathbf{v}", "Ctrl+N"],
  ["\\vec", "Seta", "\\vec{v}"],
  ["\\bar", "Barra", "\\bar{v}"],
  ["\\hat", "Chapéu", "\\hat{x}"],
  ["\\dot", "Ponto", "\\dot{x}"],
  ["\\tilde", "Til", "\\tilde{S}"],
];

const BORDAS: readonly [ambiente: string, nome: string, sinais: string][] = [
  ["pmatrix", "Parênteses", "( )"],
  ["bmatrix", "Colchetes", "[ ]"],
  ["vmatrix", "Barras, determinante", "| |"],
  ["Vmatrix", "Barras duplas", "‖ ‖"],
  ["Bmatrix", "Chaves", "{ }"],
  ["matrix", "Sem borda", ""],
];

/** As ferramentas da equação aberta: uma linha só, o grupo que muda com o cursor, os menus, a busca e o código. */
function Ferramentas({ vista, sessao }: { vista: VistaDaFormula; sessao: SessaoDaEquacao }) {
  const e = useSyncExternalStore(sessao.ouvir, sessao.ler);
  const caixa = useRef<HTMLDivElement>(null);
  const linha = useRef<HTMLDivElement>(null);
  const [parada, setParada] = useState(0);
  const { naFrase } = vista;
  const { onde, ambiente, linhas, colunas, letras } = e.lugar;
  const grupo = e.soPeloCodigo ? null : letras ? "letras" : onde;
  const parado = !e.pronta || e.soPeloCodigo;

  // A fórmula na frase é parte da linha do texto, e o navegador não avisa quando ela cresce: quem tem tamanho é o campo, dentro dela.
  const aFormula = useMemo(() => () => vista.dom.querySelector("math-field") ?? vista.dom, [vista, e.pronta]);
  const ancoraDoCartao = useMemo<AncoraNoTexto>(() => ({ medir: () => comALinhaSeguinte(vista.dom), dentroDe: () => vista.dom }), [vista]);
  useFlutuar({ aberta: naFrase, ancora: ancoraDoCartao, caixa, folga: 6, parada: !naFrase, seguir: aFormula, abaixoDe: ".md-cabecalho, .md-barra", acimaDe: ".md-estado" });
  useEsconderComAFormula(naFrase, caixa, vista);

  const f = (fazer: (campo: CampoDaFormula) => void) => () => sessao.fazer(fazer);
  const por = (modelo: string) => f((campo) => campo.inserir(modelo));

  const botoes: ReactNode[] = [
    <Ferramenta key="fracao" nome="Fração" digite="/" resto="  ·  // para a barra simples" amostra="\frac{a}{b}" aoClicar={por("\\frac{#?}{#?}")} />,
    <Ferramenta key="expoente" nome="Expoente" digite="^" amostra="x^n" aoClicar={por("^{#?}")} />,
    <Ferramenta key="indice" nome="Índice" digite="_" amostra="x_i" aoClicar={por("_{#?}")} />,
    <Ferramenta key="raiz" nome="Raiz quadrada" digite="raiz" amostra="\sqrt{x}" aoClicar={por("\\sqrt{#?}")} />,
    <Ferramenta key="soma" nome="Soma" digite="soma" amostra="\sum" aoClicar={por(MODELOS["\\sum"])} />,
    <Ferramenta key="integral" nome="Integral" digite="integral" amostra="\int" aoClicar={por(MODELOS["\\int"])} />,
    <Ferramenta key="parenteses" nome="Parênteses" digite="(" amostra="(x)" menu="parenteses" sessao={sessao} aberto={e.menu === "parenteses"} />,
    <Ferramenta key="matriz" nome="Matriz e contas em linhas" icone="matriz" menu="matriz" sessao={sessao} aberto={e.menu === "matriz"} />,
    <Ferramenta key="busca" nome="Símbolos" digite="\" icone="buscar" texto={grupo ? undefined : "Símbolos"} menu="busca" sessao={sessao} aberto={e.menu === "busca"} />,
  ];
  const doLugar: ReactNode[] =
    grupo === "letras"
      ? LETRAS.map(([comando, nome, amostra, tecla]) => <Ferramenta key={comando} nome={nome} digite={tecla} amostra={amostra} aoClicar={f((c) => c.comAEfeito(comando))} />)
      : grupo
        ? [
            <Ferramenta key="linha" nome={grupo === "matriz" ? "Linha abaixo" : "Linha nova"} digite="Enter" icone="linha-abaixo" aoClicar={f((c) => c.linhaNova())} />,
            ...(grupo === "conta" ? [<Ferramenta key="repetir" nome="Repetir a linha" digite="Ctrl+D" icone="repetir-a-linha" aoClicar={f((c) => c.repetirALinha())} />] : []),
            <Ferramenta key="tirar" nome="Tirar a linha" icone="tirar-a-linha" desativado={linhas < 2} aoClicar={f((c) => c.tirarALinha())} />,
            ...(grupo === "matriz" && ambiente !== "array"
              ? [
                  <Ferramenta key="coluna" nome="Coluna à direita" icone="coluna-a-direita" aoClicar={f((c) => c.coluna("nova"))} />,
                  <Ferramenta key="tirar-coluna" nome="Tirar a coluna" icone="tirar-a-coluna" desativado={colunas < 2} aoClicar={f((c) => c.coluna("tirar"))} />,
                ]
              : []),
            ...(grupo === "matriz" && BORDAS.some(([a]) => a === ambiente)
              ? [<Ferramenta key="borda" nome="Borda da matriz" sinais={BORDAS.find(([a]) => a === ambiente)?.[2] || "   "} menu="borda" sessao={sessao} aberto={e.menu === "borda"} />]
              : []),
          ]
        : [];

  // Uma parada só no Tab: as setas andam pelos botões. A que tinha o foco pode ter saído (o grupo mudou).
  useLayoutEffect(() => {
    const todos = [...(linha.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const vale = Math.min(parada, todos.length - 1);
    todos.forEach((b, i) => (b.tabIndex = i === vale ? 0 : -1));
  });
  const aoTeclar = (ev: KeyboardEvent) => {
    const passo = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    const todos = [...(linha.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const agora = todos.indexOf(ev.target as HTMLElement);
    if (agora < 0 || ev.altKey || ev.ctrlKey) return;
    const abre = ev.key === "ArrowDown" ? (ev.target as HTMLElement).dataset.menu : undefined;
    if (abre) {
      ev.preventDefault();
      return sessao.abrirMenu(abre as MenuDaEquacao);
    }
    if (!passo && ev.key !== "Home" && ev.key !== "End") return;
    ev.preventDefault();
    const novo = ev.key === "Home" ? 0 : ev.key === "End" ? todos.length - 1 : (agora + passo + todos.length) % todos.length;
    setParada(novo);
    todos[novo].focus();
  };

  return (
    <div ref={caixa} className={naFrase ? "eq-cartao" : "eq-pe"}>
      <div ref={linha} className="eq-ferramentas" role="toolbar" aria-label="Ferramentas da fórmula" data-parado={parado ? "" : undefined} onKeyDown={aoTeclar} onMouseDown={(ev) => ev.preventDefault()}>
        {botoes}
        {doLugar.length ? <span className="eq-divisoria" aria-hidden="true" /> : null}
        {doLugar}
        <span className="eq-fim">
          <Ferramenta nome="Mais" icone="mais" menu="mais" sessao={sessao} aberto={e.menu === "mais"} sempre />
        </span>
      </div>
      {e.aviso ? (
        <div className="eq-aviso" role="status">
          {e.aviso}
        </div>
      ) : null}
      {e.reacao ? <LinhaDaReacao key={e.reacao.qual} vista={vista} sessao={sessao} {...e.reacao} /> : null}
      {e.atalhoNovo ? <LinhaDoAtalho sessao={sessao} {...e.atalhoNovo} /> : null}
      {e.codigoAVista ? <Codigo sessao={sessao} escrito={e.escrito} erro={e.erro} semAPeca={e.soPeloCodigo && !e.erro} /> : null}
      <MenusDaEquacao vista={vista} sessao={sessao} menu={e.menu} linha={linha} comBarra={e.buscaComBarra} vez={e.vezDaBusca} codigoAVista={e.codigoAVista} soPeloCodigo={e.soPeloCodigo} ambiente={ambiente} />
    </div>
  );
}

/** A fórmula na frase e a linha de baixo dela: o cartão não cobre nem uma nem a outra, e sem lugar embaixo vai para cima (R27o-6). */
function comALinhaSeguinte(dom: HTMLElement): Retangulo {
  const r = dom.getBoundingClientRect();
  const alturaDaLinha = (el: Element) => parseFloat(getComputedStyle(el).lineHeight) * zoomDe(el) || 0;
  const bloco = dom.parentElement;
  let bottom = r.bottom + (bloco ? alturaDaLinha(bloco) : 0);
  // Na última linha do bloco, a de baixo é a primeira do bloco seguinte, que tem espaço antes e pode ter letra maior (um título).
  const seguinte = bloco?.nextElementSibling;
  if (bloco && seguinte && bottom > bloco.getBoundingClientRect().bottom) {
    const s = seguinte.getBoundingClientRect();
    if (s.height) bottom = Math.max(bottom, s.top + Math.min(s.height, alturaDaLinha(seguinte) || s.height));
  }
  return { left: r.left, right: r.right, top: r.top, bottom };
}

/** O cartão da fórmula na frase some quando ela sai da vista, e volta com ela. */
function useEsconderComAFormula(naFrase: boolean, caixa: RefObject<HTMLElement | null>, vista: VistaDaFormula) {
  useEffect(() => {
    if (!naFrase) return;
    const olhar = () => {
      const el = caixa.current;
      if (!el) return;
      const r = vista.dom.getBoundingClientRect();
      const pe = document.querySelector(".md-estado")?.getBoundingClientRect().top ?? window.innerHeight;
      el.toggleAttribute("data-fora", r.bottom < beiraDeCima(".md-cabecalho, .md-barra") || r.top > pe);
    };
    window.addEventListener("scroll", olhar, true);
    return () => window.removeEventListener("scroll", olhar, true);
  }, [naFrase, caixa, vista]);
}

type PropsDaFerramenta = {
  nome: string;
  /** O que digitar para fazer o mesmo: vai na dica, depois do nome. */
  digite?: string;
  /** O resto da dica. */
  resto?: string;
  /** O desenho: a própria fórmula, um ícone ou os sinais da borda. */
  amostra?: string;
  icone?: NomeDeIcone;
  sinais?: string;
  texto?: string;
  desativado?: boolean;
  /** Vale também enquanto a fórmula só se muda pelo código. */
  sempre?: boolean;
} & ({ aoClicar: () => void; menu?: undefined; sessao?: undefined; aberto?: undefined } | { menu: "parenteses" | "matriz" | "borda" | "mais" | "busca"; sessao: SessaoDaEquacao; aberto: boolean; aoClicar?: undefined });

/** Um botão da linha: 32 px, com a própria fórmula desenhada. */
function Ferramenta({ nome, digite, resto = "", amostra, icone, sinais, texto, desativado, sempre, menu, sessao, aberto, aoClicar }: PropsDaFerramenta) {
  // O aperto do mouse já fecha o menu aberto (ele fecha com o clique fora): o clique não o abre de novo.
  const estavaAberto = useRef(false);
  const dica = (digite ? `${nome}  ${digite}` : nome) + resto;
  const clicar = () => {
    const estava = estavaAberto.current;
    estavaAberto.current = false;
    if (menu) sessao.abrirMenu(estava ? null : menu);
    else aoClicar();
  };
  if (menu === "mais")
    return <BotaoDeIcone nome={nome} icone="mais" data-menu={menu} data-sempre="" aria-haspopup="menu" aria-expanded={aberto} data-aceso={aberto ? "" : undefined} onMouseDown={() => void (estavaAberto.current = aberto)} onClick={clicar} />;
  return (
    <button
      type="button"
      className="eq-ferramenta"
      aria-label={nome}
      aria-disabled={desativado || undefined}
      aria-haspopup={menu ? (menu === "busca" ? "dialog" : "menu") : undefined}
      aria-expanded={menu ? aberto : undefined}
      data-dica={dica}
      data-menu={menu}
      data-aceso={aberto ? "" : undefined}
      data-menor={amostra && /^\\(sum|int)$/.test(amostra) ? "" : undefined}
      data-com-seta={menu && menu !== "busca" ? "" : undefined}
      data-sempre={sempre ? "" : undefined}
      onMouseDown={() => void (estavaAberto.current = !!aberto)}
      onClick={desativado ? undefined : clicar}
    >
      {amostra ? <DesenhoDaFormula codigo={amostra} /> : icone ? <Icone nome={icone} tamanho={20} /> : <span className="eq-sinais">{sinais}</span>}
      {texto ? <span>{texto}</span> : null}
      {menu && menu !== "busca" ? <Icone nome="abrir-lista" tamanho={15} /> : null}
    </button>
  );
}

/** O Ctrl+Z numa caixa de texto da equação é o do trabalho: ele muda a fórmula, e a caixa acompanha. */
function desfazerNaCaixa(ev: KeyboardEvent, sessao: SessaoDaEquacao): boolean {
  if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return false;
  const para = ev.code === "KeyZ" && !ev.shiftKey ? "desfazer" : ev.code === "KeyY" || (ev.code === "KeyZ" && ev.shiftKey) ? "refazer" : null;
  if (!para) return false;
  ev.preventDefault();
  ev.stopPropagation();
  sessao.andar(para);
  return true;
}

/** A reação química, embaixo das ferramentas: só o de dentro do `\\ce{…}`. O desenho muda enquanto se escreve. */
function LinhaDaReacao({ vista, sessao, escrito, erro }: { vista: VistaDaFormula; sessao: SessaoDaEquacao; escrito: string; erro: string | null }) {
  return (
    <div className="eq-linha-de-texto">
      <input
        type="text"
        aria-label="Reação química"
        aria-invalid={!!erro}
        value={escrito}
        placeholder="2H2 + O2 -> 2H2O"
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        onChange={(ev) => sessao.escreverAReacao(ev.target.value)}
        onBlur={(ev) => {
          // O cursor voltou para a fórmula: a linha é só da reação.
          if (ev.relatedTarget instanceof Node && vista.lugar.contains(ev.relatedTarget)) sessao.fecharAReacao(false);
        }}
        onKeyDown={(ev) => {
          if (desfazerNaCaixa(ev, sessao) || ev.key !== "Enter" || ev.nativeEvent.isComposing) return;
          ev.preventDefault();
          ev.stopPropagation();
          sessao.acabarAReacao();
        }}
      />
      {erro ? (
        <div className="eq-aviso" role="status">
          {erro}
        </div>
      ) : null}
    </div>
  );
}

/** "Criar um atalho…": o nome que o pedaço escolhido passa a ter. */
function LinhaDoAtalho({ sessao, nome, valor, erro }: { sessao: SessaoDaEquacao; nome: string; valor: string; erro: string | null }) {
  return (
    <div className="eq-linha-de-texto">
      <div className="eq-atalho-novo">
        <span className="eq-atalho-novo__barra" aria-hidden="true">
          \
        </span>
        <input
          type="text"
          aria-label="Nome do atalho"
          aria-invalid={!!erro}
          value={nome}
          placeholder="nome do atalho"
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          onChange={(ev) => sessao.escreverONomeDoAtalho(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key !== "Enter" || ev.nativeEvent.isComposing) return;
            ev.preventDefault();
            ev.stopPropagation();
            sessao.criarOAtalho();
          }}
        />
        <DesenhoDaFormula codigo={codigoInteiro(comValeDaqui({ formula: valor }))} />
        <Botao altura={28} onClick={() => sessao.desistirDoAtalho(true)}>
          Cancelar
        </Botao>
        <Botao altura={28} variante="principal" onClick={() => sessao.criarOAtalho()}>
          Criar
        </Botao>
      </div>
      {erro ? (
        <div className="eq-aviso" role="status">
          {erro}
        </div>
      ) : null}
    </div>
  );
}

/** O código LaTeX, embaixo das ferramentas: ele muda a fórmula, e a fórmula o muda. */
function Codigo({ sessao, escrito, erro, semAPeca }: { sessao: SessaoDaEquacao; escrito: string; erro: string | null; semAPeca: boolean }) {
  return (
    <div className="eq-codigo">
      <textarea
        aria-label="Código LaTeX"
        aria-invalid={!!erro}
        value={escrito}
        rows={Math.min(12, Math.max(1, escrito.split("\n").length))}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        placeholder="\frac{a}{b}"
        onChange={(ev) => sessao.escreverOCodigo(ev.target.value)}
        onKeyDown={(ev) => void desfazerNaCaixa(ev, sessao)}
      />
      {erro || semAPeca ? (
        <div className="eq-aviso" role="status">
          {erro ?? "Esta fórmula se muda pelo código, para nada dela se perder."}
        </div>
      ) : null}
    </div>
  );
}

type PropsDosMenus = { vista: VistaDaFormula; sessao: SessaoDaEquacao; menu: MenuDaEquacao; linha: RefObject<HTMLElement | null>; comBarra: boolean; vez: number; codigoAVista: boolean; soPeloCodigo: boolean; ambiente: string | null };

function MenusDaEquacao({ vista, sessao, menu, linha, comBarra, vez, codigoAVista, soPeloCodigo, ambiente }: PropsDosMenus) {
  const ancora = useMemo<AncoraNoTexto>(() => ({ medir: () => ondeAbre(vista, sessao, menu, comBarra, linha.current), dentroDe: () => vista.dom }), [vista, sessao, menu, comBarra, linha]);
  if (!menu) return null;
  const aoFechar = () => sessao.ler().menu === menu && sessao.abrirMenu(null);
  const comum = { ancora, aoFechar, devolverFoco: sessao.voltarA as RefObject<HTMLElement | null> };
  const { view } = vista;

  if (menu === "busca") {
    const fazer = (o: OQueFazer) =>
      sessao.fazer((campo) => {
        if (o.faz === "comando") campo.comando(o.comando, o.modelo, o.depois);
        else if (o.faz === "inserir") campo.inserir(o.modelo);
        else if (o.faz === "colar") campo.colar(o.codigo);
        else if (o.faz === "unidade") campo.digitar(o.sinais);
        else if (o.faz === "abrir") campo.abrirNoLatex(o.abre, o.fecha, o.depois);
        else if (o.faz === "comoEsta") campo.comoFoiDigitado(o.texto);
        else if (o.faz === "fechar") campo.fecharNoLatex(o.texto, o.depois);
        else campo.linhaNoLatex();
      });
    return <BuscaDeFormulas key={vez} {...comum} comBarra={comBarra} formulas={() => formulasDaqui(view)} naUnidade={sessao.ler().lugar.medida} aoFazer={fazer} aoSair={() => sessao.sair("depois")} />;
  }
  const item = (id: string, rotulo: string, fazer: (campo: CampoDaFormula) => void, resto: Partial<Extract<ItemDoMenu, { tipo: "item" }>> = {}): ItemDoMenu => ({ tipo: "item", id, rotulo, aoEscolher: () => sessao.fazer(fazer), ...resto });
  const par = (id: string, rotulo: string, abre: string, fecha: string, digite: string) => item(id, rotulo, (c) => c.inserir(`\\left${abre} #?\\right${fecha}`), { atalho: digite });

  if (menu === "parenteses")
    return (
      <Menu
        {...comum}
        rotulo="Parênteses"
        itens={[par("parenteses", "Parênteses", "(", ")", "("), par("colchetes", "Colchetes", "[", "]", "["), par("chaves", "Chaves", "\\{", "\\}", "{"), par("modulo", "Módulo", "|", "|", "|"), par("angulos", "Ângulos", "\\langle", "\\rangle", "\\langle")]}
      />
    );
  if (menu === "matriz")
    return (
      <Menu
        {...comum}
        rotulo="Matriz e contas em linhas"
        itens={[
          item("conta", "Conta em várias linhas", (c) => (c.codigo().trim() ? c.linhaNova() : c.inserir("\\begin{aligned}#?&=#?\\\\&=#?\\end{aligned}"))),
          item("sistema", "Sistema de equações", (c) => c.inserir("\\begin{cases}#?\\\\#?\\end{cases}")),
          item("partes", "Função por partes", (c) => c.inserir("\\begin{cases}#?&\\text{se }#?\\\\#?&\\text{se }#?\\end{cases}")),
        ]}
        rodape={
          <GradeDaMatriz
            aoEscolher={(l, c) => {
              sessao.abrirMenu(null);
              sessao.fazer((campo) => campo.inserir(`\\begin{pmatrix}${Array(l).fill(Array(c).fill("#?").join("&")).join("\\\\")}\\end{pmatrix}`));
            }}
          />
        }
      />
    );
  if (menu === "borda") return <Menu {...comum} rotulo="Borda da matriz" itens={BORDAS.map(([a, nome, sinais]) => item(a, nome, (c) => c.borda(a), { atalho: sinais, marcado: a === ambiente }))} />;
  if (menu === "mais") {
    const pos = vista.pos();
    const cabe = !vista.naFrase || (pos !== undefined && cabeEmLinhaPropria(view.state, pos));
    return (
      <Menu
        {...comum}
        rotulo="Mais"
        itens={[
          { tipo: "item", id: "codigo", icone: "codigo-latex", rotulo: codigoAVista ? "Esconder o código" : "Ver o código LaTeX", desativado: codigoAVista && soPeloCodigo, aoEscolher: () => sessao.mostrarOCodigo(!codigoAVista) },
          ...(sessao.temReacao() ? [{ tipo: "item", id: "reacao", icone: "renomear", rotulo: "Mudar a reação química", aoEscolher: () => sessao.mudarAReacao() } as const] : []),
          ...(daParaMudarOsAtalhos() && sessao.escolhido() ? [{ tipo: "item", id: "atalho", icone: "novo", rotulo: "Criar um atalho…", aoEscolher: () => sessao.comecarOAtalho() } as const] : []),
          { tipo: "item", id: "copiar", icone: "copiar", rotulo: "Copiar em LaTeX", desativado: !sessao.codigo().trim(), aoEscolher: () => sessao.copiar() },
          vista.naFrase
            ? { tipo: "item", id: "linha", icone: "por-em-linha-propria", rotulo: "Pôr em linha própria", desativado: !cabe, dica: cabe ? undefined : "Só no texto corrido", aoEscolher: () => pos !== undefined && trocarDeLugar(view, pos, false) }
            : { tipo: "item", id: "frase", icone: "por-na-frase", rotulo: "Pôr na frase", aoEscolher: () => pos !== undefined && trocarDeLugar(view, pos, true) },
          { tipo: "separador", id: "s" },
          { tipo: "item", id: "apagar", icone: "apagar", rotulo: "Apagar a equação", perigoso: true, aoEscolher: () => sessao.apagar() },
        ]}
      />
    );
  }
  return <MenuDoNumero {...comum} vista={vista} sessao={sessao} linha={menu.numeroDaLinha} />;
}

/** O menu do número: um para o conjunto, um em cada linha, com letras ou sem número. */
function MenuDoNumero({ vista, sessao, linha, ...comum }: { vista: VistaDaFormula; sessao: SessaoDaEquacao; linha: number | null; ancora: AncoraNoTexto; aoFechar: () => void; devolverFoco: RefObject<HTMLElement | null> }) {
  const b = equacaoDosAtributos(vista.no().attrs);
  const pos = vista.pos() ?? 0;
  const varias = (lerFormula(b).formula?.linhas.length ?? 1) > 1;
  const agora = b.numeracao;
  const escolha = (rotulo: string, numeracao: NumeracaoDaEquacao | undefined): ItemDoMenu => ({
    tipo: "item",
    id: numeracao ?? "conjunto",
    rotulo,
    marcado: agora === numeracao || (!varias && agora !== "nenhuma" && numeracao !== "nenhuma"),
    aoEscolher: () =>
      sessao.mudarAEquacao(({ numeracao: _, ...resto }) => ({ ...resto, ...(numeracao ? { numeracao } : {}) })),
  });
  const letras = varias ? (comoFicaria(vista.view, pos, "letras").linhas ?? []).filter(Boolean).slice(0, 2).join(", ") : "";
  const itens: ItemDoMenu[] = varias
    ? [escolha("Um para o conjunto", undefined), escolha("Um em cada linha", "linhas"), escolha(letras ? `Com letras: ${letras}` : "Com letras", "letras"), escolha("Sem número", "nenhuma")]
    : [escolha("Com número", undefined), escolha("Sem número", "nenhuma")];
  if (varias && linha !== null) itens.push({ tipo: "separador", id: "s" }, { tipo: "item", id: "tirar", rotulo: "Tirar o número desta linha", aoEscolher: () => sessao.numeroNaLinha(linha, false) });
  return <Menu {...comum} rotulo="Número da equação" itens={itens} />;
}

/** Quantas linhas e colunas a grade oferece; mais que isso, pelos botões da matriz. */
const MAIOR = 6;

/** A grade para escolher o tamanho da matriz: o mouse passa e clica; no teclado, as setas e Enter. */
function GradeDaMatriz({ aoEscolher }: { aoEscolher: (linhas: number, colunas: number) => void }) {
  const [[l, c], setTamanho] = useState<[number, number]>([2, 2]);
  const aoTeclar = (ev: KeyboardEvent) => {
    const anda = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[ev.key];
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      return aoEscolher(l, c);
    }
    // Da primeira linha para cima, volta à lista.
    if (!anda || (anda[0] < 0 && l === 1)) return;
    ev.preventDefault();
    ev.stopPropagation();
    setTamanho([Math.min(MAIOR, Math.max(1, l + anda[0])), Math.min(MAIOR, Math.max(1, c + anda[1]))]);
  };
  return (
    <div className="eq-grade" data-linha role="menuitem" tabIndex={-1} aria-label={`Matriz de ${l} ${l === 1 ? "linha" : "linhas"} e ${c} ${c === 1 ? "coluna" : "colunas"}`} onKeyDown={aoTeclar}>
      <span className="eq-grade__nome">
        Matriz <b>{`${l} × ${c}`}</b>
      </span>
      <span className="eq-grade__casas">
        {Array.from({ length: MAIOR * MAIOR }, (_, i) => {
          const [linha, coluna] = [Math.floor(i / MAIOR) + 1, (i % MAIOR) + 1];
          return <span key={i} className="eq-grade__casa" data-cheia={linha <= l && coluna <= c ? "" : undefined} data-casa={`${linha}x${coluna}`} onMouseEnter={() => setTamanho([linha, coluna])} onMouseDown={(ev) => ev.preventDefault()} onClick={() => aoEscolher(linha, coluna)} />;
        })}
      </span>
    </div>
  );
}

/**
 * De onde o menu abre: do botão para baixo ou, se não couber, da moldura para cima. Assim ele nunca cobre a fórmula aberta. A busca do
 * `\` abre junto do cursor, embaixo da fórmula.
 */
function ondeAbre(vista: VistaDaFormula, sessao: SessaoDaEquacao, menu: MenuDaEquacao, comBarra: boolean, linha: HTMLElement | null): Retangulo | null {
  const moldura = vista.dom.getBoundingClientRect();
  const formula = (vista.naFrase ? vista.dom : (vista.dom.querySelector(".eq-linha") ?? vista.dom)).getBoundingClientRect();
  const doNumero = !!menu && typeof menu === "object";
  if (menu === "busca" && comBarra) {
    const cursor = sessao.campo?.lugarDoCursor() ?? formula;
    const x = Math.min(Math.max(cursor.left, moldura.left), moldura.right);
    return { left: x, right: x, top: moldura.top, bottom: formula.bottom };
  }
  const botao = doNumero ? vista.dom.querySelector<HTMLElement>(menu.numeroDaLinha === null ? ".eq-numero" : `.eq-numero[data-linha="${menu.numeroDaLinha}"]`) : linha?.querySelector<HTMLElement>(`[data-menu="${String(menu)}"]`);
  if (!botao) return null;
  const b = botao.getBoundingClientRect();
  // O número fica ao lado da fórmula: só abre logo embaixo dele se a fórmula não chega ali.
  const desenho = (vista.dom.querySelector("math-field, .eq-desenho") ?? vista.dom).getBoundingClientRect();
  const bottom = doNumero ? (desenho.right > b.right - 220 || desenho.left < b.left + 220 && b.left < desenho.left ? formula.bottom : b.bottom) : vista.naFrase ? Math.max(b.bottom, formula.bottom) : b.bottom;
  const top = Math.min(moldura.top, b.top);
  // Uma fórmula mais alta que a tela: sem lugar embaixo nem em cima, o menu abre do botão mesmo.
  if (window.innerHeight - bottom < ALTURA_DE_UM_MENU && top < ALTURA_DE_UM_MENU) return { left: b.left, right: b.right, top: b.top, bottom: b.bottom };
  return { left: b.left, right: b.right, top, bottom };
}
