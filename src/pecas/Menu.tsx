import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Botao, BotaoDeIcone } from "./Botao";
import { CampoDeBusca } from "./CampoDeBusca";
import { useEntrarESairDoMenu } from "./movimento-das-pecas";
import { EscolhaEntrePoucas } from "./Escolha";
import { Etiqueta } from "./Etiqueta";
import Icone from "./Icone";
import { Interruptor } from "./Interruptor";
import { paradasDoPainel } from "./paradas-do-painel";

export { paradasDoPainel };
import type { NomeDeIcone } from "./funcoes";
import { useCamadaLeve } from "./useCamadaLeve";
import { useFlutuar, type Ancora } from "./useFlutuar";
import { aoMudarDeTamanho } from "./zoom";

export type ItemDoMenu =
  | {
      tipo: "item";
      id: string;
      rotulo: string;
      /** O ícone da função (18 px na linha de menu). */
      icone?: NomeDeIcone;
      /** No lugar do ícone, a amostra de uma cor (um círculo cheio, W31): uma das cores das pastas ("mel", "verde"…). */
      amostra?: "mel" | "azul" | "verde" | "rosa" | "violeta" | "terra";
      /** O atalho, à direita, em `texto-2` ("Alt+T"). */
      atalho?: string;
      /** Uma linha embaixo do nome, em `texto-2` (o título da obra na lista do "@"; R6i). A linha passa a ter duas linhas de altura. */
      detalhe?: string;
      /** O nome ou o detalhe como a linha os mostra, quando não são só texto (a fórmula desenhada, R27a-2). O texto continua valendo para a busca. */
      desenho?: { rotulo?: ReactNode; detalhe?: ReactNode };
      /** O nome comprido, que termina em "…", aparece inteiro na dica; o que coube não ganha dica (R20a: a lista dos modelos). */
      dicaSeCortado?: boolean;
      /** Quantos passos a linha entra: a seção dentro do capítulo (R23). */
      recuo?: number;
      /** A parte do nome em negrito, antes do `rotulo` ("Silva" em "Silva (2019)"; R6i). */
      forte?: string;
      /** Um ícone pequeno à direita, em `texto-2` (a estante: a obra é da biblioteca; R6i). Com `marcaDica`, o que ele quer dizer. */
      marca?: NomeDeIcone;
      marcaDica?: string;
      /** O que a busca do menu procura nesta linha, no lugar do `rotulo` (o autor e o título da obra; R6i). */
      textoDeBusca?: string;
      /** "ir até", à direita, em `destaque`, no lugar do atalho: o que já existe e é único no trabalho. */
      irAte?: boolean;
      /** Uma etiqueta cinza curta depois do nome ("A ABNT não pede"; R6m-1, polimento): o aviso fica na mesma linha. */
      selo?: string;
      /** Como a coisa está, à direita, em `texto-2`, com um ícone (✓ "Na abertura", + para o que se pode pôr). Com `irAte`, o
       * mouse troca o estado por "Ir até" (R6m-1, polimento). */
      estado?: { icone: NomeDeIcone; texto?: string };
      /** O detalhe quebra em até três linhas, sem reticências (a descrição da página em branco). */
      detalheEmLinhas?: boolean;
      /** Uma escolha entre várias: `true` é a linha marcada (fundo `marcado`, letra em `destaque`, peso 600, com o ✓ à
       * direita); `false` é uma das outras. Sem isto, a linha é uma ação. */
      marcado?: boolean | "mixed";
      /** A escolha não fecha o menu (as etiquetas, R15g: um clique põe ou tira). */
      manterAberto?: boolean;
      /** R15g: o botão do fim da linha que troca o nome no lugar (e o F2). */
      renomear?: (nome: string) => void;
      /** R15g: o botão do fim da linha que apaga (e o Delete). */
      apagar?: () => void;
      /** R18a: o × no fim da linha, sempre à vista, que tira só a sugestão (um nome já usado). A lista fica aberta e o foco, no campo. */
      esquecer?: () => void;
      /** Nas listas que abrem no texto (o "@", o "#" e a "/"): a linha onde a seta do teclado está. Só pinta a linha; o ✓ é
       * do `marcado` ("é este", R14c). Com isto, é esta linha que o leitor de tela anuncia como escolhida. */
      naSeta?: boolean;
      /** Com `marcado`: a linha liga e desliga (o menu Exibir), e não é uma entre várias. O leitor de tela a lê como caixa
       * de marcar (R6a). */
      chave?: boolean;
      /** Só para o que apaga ou não tem volta: texto e ícone em `perigo`. */
      perigoso?: boolean;
      desativado?: boolean;
      /** O que se diz ao passar o mouse (por que a linha está apagada, por exemplo), como nos menus de antes (R6a). */
      dica?: string;
      /** Fica parada embaixo da lista, à vista, com qualquer busca ("Nova obra", em "Nova página"; R15c). */
      noPe?: boolean;
      /** Só aparece com algo escrito na busca, e o grupo dela vem depois dos outros (os trechos, no menu das páginas; R15d). */
      soNaBusca?: boolean;
      aoEscolher: () => void;
      /** Só para a galeria das peças: força um estado parado ("hover" ou "foco"). */
      forcar?: string;
    }
  /** O nome de um grupo, em maiúsculas pequenas (`letra-etiqueta`). */
  | { tipo: "grupo"; id: string; rotulo: string }
  /** Uma linha fina (`linha`) entre dois grupos. */
  | { tipo: "separador"; id: string };

/** R6k-4: o alcance no alto do menu de um campo da barra ("Só este · Iguais · Trabalho todo"), ou só o nome dele, sem escolha. */
export type AlcanceDoMenuDaPeca = { opcoes: Array<{ valor: string; rotulo: string }>; valor: string; aoMudar: (valor: string) => void } | { titulo: string };

/** Um valor da fileira (o tamanho 12, a entrelinha 1,5): o nome do modelo embaixo do que ele pede. */
export interface ValorDaFileira {
  id: string;
  rotulo: string;
  marcado: boolean;
  /** O nome do modelo, embaixo do valor que ele pede ("ABNT"). */
  nota?: string;
  desativado?: boolean;
  dica?: string;
  aoEscolher: () => void;
  /** Só para a galeria das peças. */
  forcar?: string;
}

/** A fileira de valores (R6k-4): uma lista, como no Word (uma linha por valor, o nome do modelo e o ✓ à direita) e, no
 * fim, o "Outro…", que vira um campo no lugar. */
export interface FileiraDoMenu {
  rotulo: string;
  valores: ValorDaFileira[];
  /** O "Outro": `valor` é o valor de agora fora da lista (10,5), que o botão mostra marcado. `aoConfirmar` devolve o erro
   * (a frase curta, que o menu mostra no lugar da frase) ou null. `inicial`: o menu já abre com o campo do "Outro" aberto, com
   * esse texto e esse erro (o valor que a pessoa escreveu no campo da barra e não valeu, R8g). */
  outro?: { valor?: string; aoConfirmar: (escrito: string) => string | null; dica?: string; inicial?: { texto: string; erro: string } };
}

/** O pé (R6k-4): o interruptor e uma ação, que valem na hora e não fecham o menu. */
export interface PeDoMenu {
  interruptor?: { rotulo: string; ligado: boolean; aoMudar: (ligado: boolean) => void };
  acao?: { rotulo: string; aoClicar: () => void };
}

export type PropsDoMenu = {
  /** O nome do menu para o leitor de tela. */
  rotulo: string;
  /** O id que o campo com lista aponta com aria-controls (só no `papel="lista"`). */
  id?: string;
  itens: ItemDoMenu[];
  /** O botão ou o campo de onde o menu abre, ou o ponto do cursor. */
  ancora: Ancora;
  /** Fechar o menu (quem usa o desmonta). O foco já voltou para onde estava quando isto é chamado. */
  aoFechar: () => void;
  /** A largura do cartão, em px. Sem isto o cartão tem a largura do maior item. */
  largura?: number;
  /** A altura máxima do cartão, em px (uma lista comprida rola por dentro; R8c). Sem isto, vai até onde a janela dá. */
  alturaMaxima?: number;
  /** A busca no alto (opcional), com o foco ao abrir. */
  busca?: {
    rotulo: string;
    dica?: string;
    /** Sem nenhuma linha com o que se escreveu; antes de escrever, nada é dito (R15e). */
    semNada?: string;
    /** A linha que depende do que se escreveu ("Criar “nome”"; R15g), depois das outras. Escolhê-la limpa a busca. */
    criar?: (texto: string) => ItemDoMenu | null;
  };
  /** `lista` é o menu do campo com lista: o foco fica no campo, e o ↓ do campo entra na lista (ver Campo.tsx). */
  papel?: "menu" | "lista";
  /** Quem recebe o foco ao fechar. Sem isto, o que tinha o foco quando o menu abriu. */
  devolverFoco?: RefObject<HTMLElement | null>;
  /**
   * A lista que abre no texto (o "@", o ";", a "/" e o "#"; R7u-1): o texto fica com o foco, e clicar numa linha vale o mesmo
   * que o Enter. A escolha corre antes de a lista fechar (o controle da lista ainda guarda o comando de inserir), e o foco
   * não precisa voltar, porque nunca saiu do texto.
   */
  escolhaNoTexto?: boolean;
  /** O que fica embaixo da lista, parado, fora das linhas (no "@": como a citação sai na norma e a dica das teclas; R6i). */
  rodape?: ReactNode;
  /** O nome que não cabe na linha quebra em mais linhas, em vez de terminar em "…" (R14f: a lista da coluna estreita do Editor de modelo). */
  quebra?: boolean;
  /**
   * R6k-4, o menu de um campo da barra: o alcance no alto, a frase (duas linhas de altura, o leitor de tela a ouve), a
   * fileira de valores e o pé. Com qualquer um deles o menu é um painel (role="dialog"): o Tab anda pelo alcance, pelos
   * valores, pelo interruptor e pela ação; as setas andam dentro do alcance e dos valores; o Esc fecha.
   */
  alcance?: AlcanceDoMenuDaPeca;
  frase?: string;
  fileira?: FileiraDoMenu;
  pe?: PeDoMenu;
  /** Só para a galeria das peças: o menu fica parado no palco, sem calcular a posição. */
  emPalco?: boolean;
  /** Só para a galeria das peças: força um estado parado ("hover" ou "foco"). */
  "data-forcar"?: string;
};

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Começa pelo digitado: o começo do texto ou de uma palavra dele ("sum" em "Sumário", não em "Resumo"; W32). */
const comecaPeloDigitado = (texto: string, q: string) => texto.startsWith(q) || texto.split(/[\s()…/,.:;-]+/).some((p) => p.startsWith(q));

/** Os itens que a busca deixa: o nome do grupo e as linhas finas só ficam se sobrar uma linha depois deles. W32: o que começa
 * pelo digitado vem antes do que só o contém, dentro do grupo, e o grupo que tem um desses vem antes dos outros (o Enter
 * escolhe a primeira linha). Fora isso, a ordem é a de sempre. */
export function filtrarItens(itens: ItemDoMenu[], busca: string): ItemDoMenu[] {
  const q = semAcento(busca.trim());
  if (!q) {
    if (!itens.some((i) => i.tipo === "item" && i.soNaBusca)) return itens;
    const ficam = itens.filter((i) => i.tipo !== "item" || !i.soNaBusca);
    // O nome de um grupo que ficou sem nada também sai.
    return ficam.filter((i, n) => i.tipo !== "grupo" || ficam[n + 1]?.tipo === "item");
  }
  // Os trechos: o que vem antes do primeiro grupo e cada grupo (ou linha fina) com as linhas dele.
  type Linha = Extract<ItemDoMenu, { tipo: "item" }>;
  const trechos: { cabecalho: ItemDoMenu | null; linhas: { it: Linha; nota: number }[] }[] = [{ cabecalho: null, linhas: [] }];
  for (const it of itens) {
    if (it.tipo === "grupo" || it.tipo === "separador") {
      trechos.push({ cabecalho: it, linhas: [] });
      continue;
    }
    const texto = semAcento(it.textoDeBusca ?? it.rotulo);
    if (!texto.includes(q)) continue;
    const nota = comecaPeloDigitado(semAcento(it.rotulo), q) || comecaPeloDigitado(texto, q) ? 0 : 1;
    trechos[trechos.length - 1].linhas.push({ it, nota });
  }
  const comLinhas = trechos.filter((t) => t.linhas.length > 0);
  const melhor = (t: (typeof comLinhas)[number]) => Math.min(...t.linhas.map((l) => l.nota));
  // `sort` é estável: os iguais ficam na ordem de sempre.
  const soNaBusca = (t: (typeof comLinhas)[number]) => Number(!!t.linhas[0].it.soNaBusca);
  comLinhas.sort((a, b) => soNaBusca(a) - soNaBusca(b) || melhor(a) - melhor(b));
  const sobra: ItemDoMenu[] = [];
  for (const t of comLinhas) {
    // A linha fina só entra entre dois grupos de linhas; o nome do grupo entra sempre.
    if (t.cabecalho && (t.cabecalho.tipo === "grupo" || sobra.length)) sobra.push(t.cabecalho);
    sobra.push(...[...t.linhas].sort((a, b) => a.nota - b.nota).map((l) => l.it));
  }
  return sobra;
}

/** O menu: um cartão que abre embaixo do botão (ou do cursor) e não sai da janela. As setas andam, Enter escolhe, Esc
 * fecha e devolve o foco, clicar fora fecha. Quem usa o monta quando abre e o desmonta no `aoFechar`. */
export function Menu({ rotulo, id, itens, ancora, aoFechar, largura, alturaMaxima, busca, papel = "menu", devolverFoco, escolhaNoTexto, rodape, quebra, alcance, frase, fileira, pe, emPalco, "data-forcar": forcar }: PropsDoMenu) {
  const painel = !!(alcance || frase !== undefined || fileira || pe);
  const [erroDoOutro, setErroDoOutro] = useState<string | null>(fileira?.outro?.inicial?.erro ?? null);
  const caixa = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const filtrados = useMemo(() => filtrarItens(itens.filter((i) => i.tipo !== "item" || !i.noPe), texto), [itens, texto]);
  const criar = texto.trim() ? (busca?.criar?.(texto) ?? null) : null;
  const visiveis = criar ? [...filtrados, criar] : filtrados;
  const [renomeando, setRenomeando] = useState<string | null>(null);
  const focarABusca = () => caixa.current?.querySelector<HTMLElement>(".ap-menu__busca input")?.focus();
  const noPe = itens.filter((i) => i.tipo === "item" && i.noPe);

  useFlutuar({ aberta: true, ancora, caixa, folga: 4, largura, igualarAoAncora: papel === "lista" && !alcance, alturaMaxima, ladoFixo: escolhaNoTexto, parada: emPalco });
  useEntrarESairDoMenu(caixa, emPalco);

  const linhas = () => Array.from(caixa.current?.querySelectorAll<HTMLElement>("[data-linha]:not([aria-disabled])") ?? []);
  const { origem, fechar } = useCamadaLeve({ ativa: !emPalco, caixa, ancora, aoFechar, devolverFoco });
  // O texto mudou de tamanho debaixo dele (R20b): fecha. O que está parado dentro de uma janelinha é dela, e fica.
  const fecharAgora = useRef(aoFechar);
  fecharAgora.current = aoFechar;
  useEffect(() => (emPalco ? undefined : aoMudarDeTamanho(() => fecharAgora.current())), [emPalco]);

  // O foco entra: na busca, ou na primeira linha. (O menu do campo com lista deixa o foco no campo.)
  useEffect(() => {
    if (papel === "lista" || emPalco) return;
    // O campo do "Outro" que já abre com um valor e um erro (o da barra, R8g) leva o foco: é nele que se corrige.
    if (painel && fileira?.outro?.inicial) return void caixa.current?.querySelector<HTMLInputElement>("[data-outro] input")?.focus();
    if (painel) return void (caixa.current && paradasDoPainel(caixa.current)[0]?.focus());
    if (busca) caixa.current?.querySelector<HTMLElement>("input")?.focus();
    else linhas()[0]?.focus();
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A lista de um campo (a "/") marca a linha pelas setas do campo: a linha marcada fica à vista.
  const marcadaAgora = visiveis.find((i) => i.tipo === "item" && (i.naSeta ?? i.marcado))?.id;
  useEffect(() => {
    if (papel !== "lista" || !marcadaAgora) return;
    caixa.current?.querySelector<HTMLElement>("[data-na-seta], [data-marcado]:not([data-fora-da-seta])")?.scrollIntoView?.({ block: "nearest" });
  }, [papel, marcadaAgora]);

  const andar = (de: number, passo: 1 | -1) => {
    const l = linhas();
    if (!l.length) return;
    l[(de + passo + l.length) % l.length]?.focus();
  };

  const aoApertar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (painel) return aoApertarNoPainel(e);
    const alvo = e.target as HTMLElement;
    const l = linhas();
    const nasLinhas = l.indexOf(alvo);
    const naBusca = alvo.tagName === "INPUT";
    if (nasLinhas >= 0 && (e.key === "F2" || e.key === "Delete")) {
      const item = visiveis.find((i) => i.id === alvo.dataset.item);
      if (item?.tipo === "item") {
        const acao = e.key === "F2" ? item.renomear : item.apagar;
        if (acao) {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === "F2") setRenomeando(item.id);
          else apagarLinha(item);
        }
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      fechar(true);
    } else if (e.key === "Tab") {
      // Tab sai do menu e o fecha.
      fechar(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (naBusca) l[0]?.focus();
      else andar(nasLinhas, 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (naBusca) return;
      if (nasLinhas === 0 && busca) caixa.current?.querySelector<HTMLElement>("input")?.focus();
      else if (nasLinhas === 0 && papel === "lista") (devolverFoco?.current ?? (origem as HTMLElement | null))?.focus();
      else andar(nasLinhas, -1);
    } else if (e.key === "Home" && !naBusca) {
      e.preventDefault();
      l[0]?.focus();
    } else if (e.key === "End" && !naBusca) {
      e.preventDefault();
      l[l.length - 1]?.focus();
    } else if (e.key === "Enter" && naBusca) {
      // Enter na busca escolhe a primeira linha que sobrou.
      e.preventDefault();
      l[0]?.click();
    }
  };

  /** O teclado no painel: o Tab anda pelas paradas (e volta ao começo), as setas andam dentro da linha e da lista. */
  const aoApertarNoPainel = (e: KeyboardEvent<HTMLDivElement>) => {
    const alvo = e.target as HTMLElement;
    if (e.key === "Escape") {
      if (alvo.closest("[data-outro]")) return; // o campo do "Outro" volta a ser botão (ele trata)
      e.preventDefault();
      e.stopPropagation();
      fechar(true);
      return;
    }
    if (e.key === "Tab") {
      const paradas = caixa.current ? paradasDoPainel(caixa.current) : [];
      if (!paradas.length) return;
      e.preventDefault();
      const agora = paradas.findIndex((p) => p === alvo || p.contains(alvo) || alvo.contains(p) || mesmaParada(p, alvo));
      const proxima = agora < 0 ? 0 : (agora + (e.shiftKey ? -1 : 1) + paradas.length) % paradas.length;
      paradas[proxima].focus();
      return;
    }
    if (alvo.closest("[data-alcance]")) return; // as setas da escolha entre poucas são dela
    // A lista de valores: as setas para cima e para baixo (e as dos lados, que fazem o mesmo).
    if (alvo.closest("[data-fileira]") && ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
      if (alvo.tagName === "INPUT") return;
      const botoes = Array.from(caixa.current?.querySelectorAll<HTMLElement>("[data-fileira] [data-valor]:not(:disabled)") ?? []);
      const i = botoes.indexOf(alvo);
      if (i < 0) return;
      e.preventDefault();
      const frente = e.key === "ArrowDown" || e.key === "ArrowRight";
      const j = e.key === "Home" ? 0 : e.key === "End" ? botoes.length - 1 : (i + (frente ? 1 : -1) + botoes.length) % botoes.length;
      botoes[j].focus();
      return;
    }
    const l = linhas();
    const nasLinhas = l.indexOf(alvo);
    if (nasLinhas >= 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      andar(nasLinhas, e.key === "ArrowDown" ? 1 : -1);
    }
  };

  /** A linha some: o foco vai antes para a busca (ou a primeira linha), para não se perder. */
  const apagarLinha = (it: Extract<ItemDoMenu, { tipo: "item" }>) => {
    if (busca) focarABusca();
    else linhas().find((l) => l.dataset.item !== it.id)?.focus();
    it.apagar?.();
  };

  const escolher = (it: Extract<ItemDoMenu, { tipo: "item" }>) => {
    if (it.desativado) return;
    if (it.manterAberto) {
      it.aoEscolher();
      if (criar && it.id === criar.id) {
        setTexto("");
        focarABusca();
      }
      return;
    }
    if (escolhaNoTexto) {
      it.aoEscolher();
      fechar(false);
      return;
    }
    fechar(true);
    it.aoEscolher();
  };

  const desenhar = (it: ItemDoMenu, _i: number, daParte: ItemDoMenu[]) => {
    const algumIcone = daParte.some((i) => i.tipo === "item" && i.icone);
    if (it.tipo === "separador")
      // Numa lista de escolher (listbox) só cabem opções: o traço fica só para quem vê (R8a, linha 22).
      return <div key={it.id} className="ap-menu__separador" role={papel === "lista" ? undefined : "separator"} aria-hidden={papel === "lista" ? true : undefined} />;
    if (it.tipo === "grupo")
      return (
        <div key={it.id} className="ap-menu__grupo" role="presentation">
          {it.rotulo}
        </div>
      );
    const papelDaLinha = painel ? undefined : papel === "lista" ? "option" : it.marcado !== undefined ? (it.chave ? "menuitemcheckbox" : "menuitemradio") : "menuitem";
    if (renomeando === it.id && it.renomear)
      return (
        <RenomearALinha
          key={it.id}
          rotulo={`Novo nome de ${it.rotulo}`}
          inicial={it.rotulo}
          aoSalvar={(nome) => {
            setRenomeando(null);
            focarABusca();
            it.renomear!(nome);
          }}
          aoCancelar={() => {
            setRenomeando(null);
            setTimeout(() => linhas().find((l) => l.dataset.item === it.id)?.focus());
          }}
        />
      );
    const temAcoes = !!(it.renomear || it.apagar || it.esquecer);
    const linhaEmSi = (
      <button
        key={it.id}
        type="button"
        data-linha
        data-item={it.id}
        id={id ? `${id}-${it.id}` : undefined}
        className="ap-menu__linha"
        data-recuo={it.recuo || undefined}
        role={papelDaLinha}
        aria-checked={!painel && papel !== "lista" && it.marcado !== undefined ? it.marcado : undefined}
        aria-pressed={painel && it.marcado !== undefined ? it.marcado : undefined}
        aria-selected={papel === "lista" ? !!(it.naSeta ?? it.marcado) : undefined}
        aria-disabled={it.desativado || undefined}
        aria-keyshortcuts={temAcoes ? [it.renomear ? "F2" : "", it.apagar || it.esquecer ? "Delete" : ""].filter(Boolean).join(" ") : it.atalho}
        data-dica={it.dica}
        data-marcado={it.marcado === true ? "" : undefined}
        data-na-seta={it.naSeta ? "" : undefined}
        data-fora-da-seta={it.naSeta === false ? "" : undefined}
        data-perigoso={it.perigoso ? "" : undefined}
        data-forcar={it.forcar}
        tabIndex={painel && linhaDeEntrada(visiveis) === it.id ? 0 : -1}
        // A lista de um campo não tira o foco dele (o texto continua com o cursor enquanto se escolhe).
        onMouseDown={papel === "lista" ? (e) => e.preventDefault() : undefined}
        onClick={() => escolher(it)}
      >
        {it.icone ? (
          <Icone nome={it.icone} tamanho={18} />
        ) : it.amostra ? (
          <span className="ap-menu__amostra" data-cor={it.amostra} aria-hidden="true" />
        ) : algumIcone ? (
          <span className="ap-menu__sem-icone" aria-hidden="true" />
        ) : null}
        {it.detalhe || it.forte ? (
          <span className="ap-menu__texto">
            <span className="ap-menu__rotulo">
              {it.forte ? <b className="ap-menu__forte">{it.forte}</b> : null}
              {it.forte ? " " : null}
              {it.desenho?.rotulo ?? it.rotulo}
            </span>
            {it.detalhe ? (
              <span className="ap-menu__detalhe" data-em-linhas={it.detalheEmLinhas ? "" : undefined}>
                {it.desenho?.detalhe ?? it.detalhe}
              </span>
            ) : null}
          </span>
        ) : (
          <span className="ap-menu__rotulo" data-dica={it.dicaSeCortado ? it.rotulo : undefined}>
            {it.desenho?.rotulo ?? it.rotulo}
          </span>
        )}
        {it.selo ? <Etiqueta tom="cinza">{it.selo}</Etiqueta> : null}
        {it.marca ? (
          <span className="ap-menu__marca-da-linha" data-dica={it.marcaDica}>
            <Icone nome={it.marca} tamanho={15} />
          </span>
        ) : null}
        {it.estado ? (
          <span className="ap-menu__estado">
            <Icone nome={it.estado.icone} tamanho={15} />
            {it.estado.texto}
          </span>
        ) : null}
        {it.irAte ? <span className="ap-menu__ir-ate">{it.estado ? "Ir até" : "ir até"}</span> : it.atalho ? <span className="ap-menu__atalho">{it.atalho}</span> : null}
        {it.marcado === "mixed" ? <span className="ap-menu__alguns" aria-hidden="true" /> : it.marcado ? <Icone nome="marcado" tamanho={18} className="ap-menu__marca" /> : null}
      </button>
    );
    if (!temAcoes) return linhaEmSi;
    return (
      <div key={it.id} className="ap-menu__com-acoes" data-esquecer={it.esquecer ? "" : undefined} role="none">
        {linhaEmSi}
        <span className="ap-menu__acoes-da-linha" role="none">
          {it.renomear ? <BotaoDeIcone nome={`Renomear ${it.rotulo}`} data-dica="Renomear (F2)" icone="renomear" altura={24} tabIndex={-1} onClick={() => setRenomeando(it.id)} /> : null}
          {it.apagar ? <BotaoDeIcone nome={`Apagar ${it.rotulo}`} data-dica="Apagar (Delete)" icone="apagar" altura={24} perigoso tabIndex={-1} onClick={() => apagarLinha(it)} /> : null}
          {it.esquecer ? <BotaoDeIcone nome={`Esquecer ${it.rotulo}`} data-dica="Não sugerir mais" icone="fechar" altura={24} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={it.esquecer} /> : null}
        </span>
      </div>
    );
  };

  const conteudo = (
    <div
      ref={caixa}
      className="ap-menu"
      // O menu que não é um painel fica dentro de uma área com nome, para o leitor de tela (R8a, linha 19); o painel já é um diálogo.
      role={painel ? "dialog" : "region"}
      aria-label={rotulo}
      id={painel ? id : undefined}
      data-painel={painel ? "" : undefined}
      data-quebra={quebra ? "" : undefined}
      data-em-palco={emPalco ? "" : undefined}
      data-forcar={forcar}
      onKeyDown={aoApertar}
      // O clique dentro do cartão não chega ao que está atrás dele na árvore (um cartão que abre ao ser clicado).
      onClick={(e) => e.stopPropagation()}
    >
      {alcance ? (
        "titulo" in alcance ? (
          <div className="ap-menu__escopo ap-menu__escopo--so" role="presentation">
            {alcance.titulo}
          </div>
        ) : (
          <div className="ap-menu__escopo" data-alcance>
            <EscolhaEntrePoucas rotulo="Vale para" opcoes={alcance.opcoes} valor={alcance.valor} aoMudar={alcance.aoMudar} />
          </div>
        )
      ) : null}
      {frase !== undefined ? (
        <div className="ap-menu__frase" data-erro={erroDoOutro ? "" : undefined} role="status" aria-live="polite">
          {erroDoOutro ?? frase}
        </div>
      ) : null}
      {fileira ? <Fileira fileira={fileira} aoErrar={setErroDoOutro} /> : null}
      {busca ? (
        <div className="ap-menu__busca">
          <CampoDeBusca type="text" rotulo={busca.rotulo} placeholder={busca.dica ?? busca.rotulo} value={texto} onChange={setTexto} autoComplete="off" />
        </div>
      ) : null}
      {painel && itens.length === 0 ? null : (
      <div className="ap-menu__lista" role={painel ? "group" : papel === "lista" ? "listbox" : "menu"} id={painel ? undefined : id} aria-label={rotulo}>
        {visiveis.length === 0 && (texto.trim() || !busca?.semNada) ? (
          <div className="ap-menu__nada" role="presentation">
            {busca?.semNada ?? "Nada encontrado"}
          </div>
        ) : null}
        {visiveis.map(desenhar)}
      </div>
      )}
      {noPe.length ? (
        <div className="ap-menu__fixas" role={papel === "lista" ? "listbox" : "menu"} aria-label={`${rotulo}: mais`}>
          {noPe.map(desenhar)}
        </div>
      ) : null}
      {pe && (pe.interruptor || pe.acao) ? (
        <div className="ap-menu__pe" data-pe>
          {pe.interruptor ? (
            <Interruptor ligado={pe.interruptor.ligado} aoMudar={pe.interruptor.aoMudar}>
              {pe.interruptor.rotulo}
            </Interruptor>
          ) : null}
          {pe.acao ? (
            <button type="button" className="ap-menu__acao" data-acao onClick={pe.acao.aoClicar}>
              {pe.acao.rotulo}
            </button>
          ) : null}
        </div>
      ) : null}
      {rodape ? <div className="ap-menu__rodape">{rodape}</div> : null}
    </div>
  );

  return emPalco || typeof document === "undefined" ? conteudo : createPortal(conteudo, document.body);
}

/** A linha que virou campo, para trocar o nome no lugar (R15g): Enter salva, Esc cancela, sair do campo cancela. */
function RenomearALinha({ rotulo, inicial, aoSalvar, aoCancelar }: { rotulo: string; inicial: string; aoSalvar: (nome: string) => void; aoCancelar: () => void }) {
  const [texto, setTexto] = useState(inicial);
  const campo = useRef<HTMLInputElement>(null);
  const feito = useRef(false);
  useEffect(() => {
    campo.current?.focus();
    campo.current?.select();
  }, []);
  return (
    <span className="ap-menu__renomear">
      <input
        ref={campo}
        className="ap-menu__outro-campo"
        aria-label={rotulo}
        value={texto}
        maxLength={40}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => {
          if (!feito.current) aoCancelar();
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            feito.current = true;
            aoSalvar(texto);
          } else if (e.key === "Escape") {
            e.preventDefault();
            feito.current = true;
            aoCancelar();
          }
        }}
      />
    </span>
  );
}

/** A linha da lista que entra no Tab do painel: a marcada, ou a primeira que se escolhe. */
function linhaDeEntrada(itens: ItemDoMenu[]): string | undefined {
  const linhas = itens.filter((i): i is Extract<ItemDoMenu, { tipo: "item" }> => i.tipo === "item" && !i.desativado);
  return (linhas.find((i) => i.marcado) ?? linhas[0])?.id;
}

/** Duas paradas são a mesma: o mesmo grupo de escolha (as setas andam dentro dele). */
const mesmaParada = (a: HTMLElement, b: HTMLElement) => {
  const grupo = (x: HTMLElement) => x.closest("[data-alcance], [data-fileira], .ap-menu__lista");
  return !!grupo(a) && grupo(a) === grupo(b);
};

/** A lista de valores do painel: uma linha por valor, o de agora marcado (com o ✓), o "Outro…" que vira campo. */
function Fileira({ fileira, aoErrar }: { fileira: FileiraDoMenu; aoErrar: (erro: string | null) => void }) {
  const outro = fileira.outro;
  const [escrevendo, setEscrevendo] = useState(!!outro?.inicial);
  const [texto, setTexto] = useState(outro?.inicial?.texto ?? "");
  const campo = useRef<HTMLInputElement>(null);
  const marcadoFora = !!outro?.valor;
  const habilitados = fileira.valores.filter((v) => !v.desativado);
  // O que entra no Tab: o marcado, ou o primeiro (o "Outro" marcado com o valor fora da lista conta como marcado).
  const entrada = marcadoFora ? "outro" : (habilitados.find((v) => v.marcado) ?? habilitados[0])?.id;
  useEffect(() => {
    if (escrevendo) campo.current?.focus();
  }, [escrevendo]);
  const confirmar = () => {
    const erro = outro?.aoConfirmar(texto) ?? null;
    aoErrar(erro);
  };
  return (
    <div className="ap-menu__fileira" data-fileira role="group" aria-label={fileira.rotulo}>
      {fileira.valores.map((v) => (
        <button
          key={v.id}
          type="button"
          className="ap-menu__valor"
          data-valor
          data-marcado={v.marcado ? "" : undefined}
          data-forcar={v.forcar}
          aria-pressed={v.marcado}
          data-dica={v.dica ?? (v.nota ? `${v.rotulo} · ${v.nota}` : undefined)}
          disabled={v.desativado}
          tabIndex={v.id === entrada && !escrevendo ? 0 : -1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={v.aoEscolher}
        >
          <span className="ap-menu__valor-numero">{v.rotulo}</span>
          {/* O nome lido é o texto da tela, na ordem dela ("12 ABNT"), e não "12, ABNT" (R8a, linha 21). */}
          {v.nota ? " " : null}
          {v.nota ? <span className="ap-menu__valor-nota">{v.nota}</span> : null}
          {v.marcado ? <Icone nome="marcado" tamanho={18} className="ap-menu__marca" /> : null}
        </button>
      ))}
      {outro ? (
        escrevendo ? (
          <span className="ap-menu__outro" data-outro>
            <input
              ref={campo}
              className="ap-menu__outro-campo"
              type="text"
              inputMode="decimal"
              aria-label={`${fileira.rotulo}: outro valor`}
              value={texto}
              tabIndex={0}
              onChange={(e) => {
                setTexto(e.target.value);
                aoErrar(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  confirmar();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  aoErrar(null);
                  setEscrevendo(false);
                }
              }}
            />
          </span>
        ) : (
          <button
            type="button"
            className="ap-menu__valor ap-menu__valor--outro"
            data-valor
            data-marcado={marcadoFora ? "" : undefined}
            aria-pressed={marcadoFora}
            data-dica={outro.dica}
            tabIndex={entrada === "outro" ? 0 : -1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setTexto(outro.valor ?? "");
              setEscrevendo(true);
            }}
          >
            <span className="ap-menu__valor-numero">{outro.valor ?? "Outro…"}</span>
            {marcadoFora ? <Icone nome="marcado" tamanho={18} className="ap-menu__marca" /> : null}
          </button>
        )
      ) : null}
    </div>
  );
}

type PropsDoBotaoDeMenu = Pick<PropsDoMenu, "largura" | "alturaMaxima" | "busca"> & {
  /** O texto do botão ("Inserir"): vem com a setinha. Sem texto, o botão é só o ícone e `nome` o descreve. */
  texto?: string;
  /** O nome do menu e do botão para o leitor de tela. */
  nome: string;
  /** O ícone do botão sem texto (o padrão é o ⋯); com texto, o ícone vai antes dele ("+ Inserir ▾", R6a). */
  icone?: NomeDeIcone;
  /** Os itens já prontos, ou uma função que os monta na hora de abrir (a lista pode mudar). */
  itens: ItemDoMenu[] | (() => ItemDoMenu[]);
};

/** O botão que abre um menu, com o menu: o botão fica aceso (fundo `marcado`, letra em `destaque`) enquanto o menu está
 * aberto; Enter, Espaço e ↓ abrem. É o jeito comum de pôr um menu numa barra ou num cartão. */
export function BotaoDeMenu({ texto, nome, icone, itens, ...menu }: PropsDoBotaoDeMenu) {
  const [lista, setLista] = useState<ItemDoMenu[] | null>(null);
  const ancora = useRef<HTMLButtonElement>(null);
  const aberto = lista !== null;
  const alternar = () => setLista(aberto ? null : typeof itens === "function" ? itens() : itens);
  const aoApertar = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!aberto && e.key === "ArrowDown") {
      e.preventDefault();
      setLista(typeof itens === "function" ? itens() : itens);
    }
  };
  const comum = { ref: ancora, onClick: alternar, onKeyDown: aoApertar, "aria-haspopup": "menu" as const, "aria-expanded": aberto, "data-aceso": aberto ? "" : undefined };
  return (
    <>
      {texto ? (
        <Botao variante="quieto" icone={icone} {...comum}>
          {texto}
          <Icone nome="abrir-lista" tamanho={18} />
        </Botao>
      ) : (
        <BotaoDeIcone nome={nome} icone={icone ?? "mais"} {...comum} />
      )}
      {lista ? <Menu {...menu} rotulo={nome} itens={lista} ancora={ancora} aoFechar={() => setLista(null)} /> : null}
    </>
  );
}
