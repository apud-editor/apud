// O "+ Adicionar" da Abertura (R6m-1), na peça `Menu`: uma lista dos blocos que dá para pôr, e, no Resumo e na Lista de
// ilustrações, uma segunda lista ao lado (escolha do Francisco, 18/12/2026): os idiomas do resumo ou as listas de
// ilustrações, com "já na abertura" (ir até) e "texto guardado". "Outro idioma…" abre uma janelinha com os dois campos.
// As duas listas dividem uma caixa que flutua embaixo do botão (a regra "uma peça leve por vez" não deixa ter dois menus).

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { IDIOMA_OUTRO, type RotulosDoResumo, type TipoDaAbertura } from "../documento/modelo";
import { quemPedeCurto } from "../perfis/texto";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import IconeDaPeca from "../pecas/Icone";
import { Janelinha } from "../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { useCamadaLeve } from "../pecas/useCamadaLeve";
import { useFlutuar } from "../pecas/useFlutuar";
import { opcoesDeAdicionar } from "./abertura";

type Opcoes = ReturnType<typeof opcoesDeAdicionar>;

interface Props {
  aberto: boolean;
  aoAlternar: (aberto: boolean) => void;
  opcoes: Opcoes;
  nomeDaNorma: string;
  aoEscolher: (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, especie?: string) => void;
  /** Um resumo que já está na abertura foi escolhido: o cursor vai até ele. */
  aoIrA: (indice: number) => void;
  /** O que falta para pôr um resumo em "Outro idioma…" (null: pode). */
  problemaDoOutro: (rotulos: RotulosDoResumo) => string | null;
  /** O menu abre já com a segunda lista (os idiomas do resumo ou as listas de ilustrações), a pedido da lista de inserir (R8c). */
  segundaAoAbrir?: "idiomas" | "listas" | null;
  /** Sobe a cada pedido da janelinha do resumo em outro idioma (a lista de inserir; R8c). */
  pedidoDoOutro?: number;
  /** O lugar do botão no Tab: 0 quando é a parada da linha "Abertura", -1 quando se chega a ele pelas setas (R8a, linha 16). */
  tabIndex?: number;
}

const LARGURA_DA_PRIMEIRA = 300;
const LARGURA_DA_SEGUNDA = 260;
const VAO = 8;

export default function MenuDeAdicionar({ aberto, aoAlternar, opcoes, nomeDaNorma, aoEscolher, aoIrA, problemaDoOutro, tabIndex, segundaAoAbrir = null, pedidoDoOutro = 0 }: Props) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const [outroAberto, setOutroAberto] = useState(false);
  useEffect(() => {
    if (pedidoDoOutro) setOutroAberto(true);
  }, [pedidoDoOutro]);
  return (
    <div className="ab-menu">
      <button
        ref={botao}
        type="button"
        className="ab-adicionar"
        aria-label="Adicionar à abertura"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        tabIndex={tabIndex}
        onClick={() => aoAlternar(!aberto)}
      >
        <IconeDaPeca nome="novo" tamanho={15} /> Adicionar
      </button>
      {aberto && (
        <ListasDoAdicionar
          id={id}
          ancora={botao}
          opcoes={opcoes}
          nomeDaNorma={nomeDaNorma}
          aoFechar={() => aoAlternar(false)}
          aoEscolher={aoEscolher}
          aoIrA={aoIrA}
          segundaInicial={segundaAoAbrir}
          aoPedirOutro={() => {
            aoAlternar(false);
            setOutroAberto(true);
          }}
        />
      )}
      {outroAberto && (
        <JanelinhaDoOutroIdioma
          ancora={botao}
          problema={problemaDoOutro}
          aoFechar={() => setOutroAberto(false)}
          aoPor={(rotulos) => {
            setOutroAberto(false);
            aoEscolher("resumo", IDIOMA_OUTRO, rotulos);
          }}
        />
      )}
    </div>
  );
}

type Segunda = "idiomas" | "listas" | null;

function ListasDoAdicionar({
  id,
  ancora,
  opcoes,
  nomeDaNorma,
  aoFechar,
  aoEscolher,
  aoIrA,
  aoPedirOutro,
  segundaInicial,
}: {
  id: string;
  ancora: React.RefObject<HTMLButtonElement | null>;
  opcoes: Opcoes;
  nomeDaNorma: string;
  aoFechar: () => void;
  aoEscolher: Props["aoEscolher"];
  aoIrA: Props["aoIrA"];
  aoPedirOutro: () => void;
  segundaInicial: Segunda;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [segunda, setSegunda] = useState<Segunda>(segundaInicial);
  // Escolher uma linha fecha o menu da peça antes de a escolha chegar aqui: um clique numa linha não é um "voltar" (o Esc e o Tab são).
  const clicou = useRef(false);
  // A linha que abriu a segunda lista: o foco volta a ela.
  const abriuPor = useRef<HTMLElement | null>(null);

  const mostrarSegunda = segunda !== null;
  useFlutuar({ aberta: true, ancora, caixa, folga: 4, largura: LARGURA_DA_PRIMEIRA + (mostrarSegunda ? VAO + LARGURA_DA_SEGUNDA : 0) });
  useCamadaLeve({ ativa: true, caixa, ancora, aoFechar, devolverFoco: ancora });

  const fecharSegunda = () => {
    setSegunda(null);
    abriuPor.current?.focus();
  };

  // As listas não pegam o foco sozinhas (são "paradas" na caixa): a primeira, ao abrir, na busca (escrever filtra, como na "/";
  // R8c, linha 30); a segunda, quando aparece. Ao voltar da segunda, quem devolve o foco é `fecharSegunda`.
  // R8h, linha 79: o guarda é "a segunda acabou de fechar" (a rodada anterior tinha segunda), e não "já abri": no navegador de
  // desenvolvimento o React roda o efeito duas vezes, e um guarda de "já abri" deixava a busca sem o cursor.
  const tinhaSegunda = useRef(false);
  useEffect(() => {
    const fechouASegunda = !segunda && tinhaSegunda.current;
    tinhaSegunda.current = !!segunda;
    if (fechouASegunda) return;
    const t = setTimeout(() => caixa.current?.querySelector<HTMLElement>(segunda ? ".ab-listas__b [data-linha]" : ".ab-listas__a input, .ab-listas__a [data-linha]")?.focus());
    return () => clearTimeout(t);
  }, [segunda]);

  // R6m-1, polimento: o aviso é um selo na mesma linha do nome; a descrição (só a página em branco, a ficha e a folha de aprovação
  // têm) fica embaixo, em até três linhas. Nada disto impede de adicionar: a peça entra e sai no PDF do mesmo jeito.
  // R11c: o aviso "não pede" não é mais etiqueta de cada linha (o nome do modelo é livre e empurrava o nome da linha para zero):
  // vira o título de um grupo, dito uma vez, embaixo. Só "texto guardado" fica na linha, porque é daquela linha.
  const oSelo = (o: Opcoes[number]) => (o.guardado ? "texto guardado" : "");
  const comMaiuscula = (t: string) => t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);

  const primeira = useMemo<ItemDoMenu[]>(() => {
    const linhaDe = (o: Opcoes[number]): ItemDoMenu => {
        const abre = o.idiomas ? "idiomas" : o.listas ? "listas" : null;
        const selo = oSelo(o);
        return {
          tipo: "item" as const,
          id: o.tipo,
          rotulo: o.rotulo,
          ...(selo ? { selo } : {}),
          ...(o.dica ? { detalhe: comMaiuscula(o.dica), detalheEmLinhas: true } : {}),
          ...(abre ? { marca: "seta-direita" as const } : {}),
          // A linha da segunda lista aberta fica com o fundo de quem está em cima (o mesmo do mouse).
          ...(abre && abre === segunda ? { forcar: "hover" } : {}),
          aoEscolher: () => {
            if (abre) setSegunda((agora) => (agora === abre ? null : abre));
            else {
              aoEscolher(o.tipo);
              aoFechar();
            }
          },
        };
    };
    // Em cima, sem título: o que o modelo pede e a página em branco; embaixo, com o título: o que ele não pede (a ordem de cada parte é a da lista).
    const pedidas = opcoes.filter((o) => !o.naoPedido).map(linhaDe);
    const fora = opcoes.filter((o) => o.naoPedido).map(linhaDe);
    if (!fora.length) return pedidas;
    return [...pedidas, { tipo: "grupo" as const, id: "g-nao-pedido", rotulo: `${quemPedeCurto(nomeDaNorma)} não pede` }, ...fora];
    // `aoEscolher` e `aoFechar` mudam a cada desenho, mas só importam na hora do clique
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opcoes, segunda, nomeDaNorma]);

  const doResumo = opcoes.find((o) => o.idiomas)?.idiomas ?? [];
  const daLista = opcoes.find((o) => o.listas)?.listas ?? [];
  const tipoDaLista = opcoes.find((o) => o.listas)?.tipo;
  const itensDaSegunda = useMemo<ItemDoMenu[]>(() => {
    if (segunda === "idiomas") {
      const linhas = doResumo.filter((i) => !i.pedeRotulos);
      const outro = doResumo.find((i) => i.pedeRotulos);
      // "Resumo (Inglês)" vira "Inglês": o título da lista já diz "Resumo em…". O que já está na abertura mostra "✓ Na abertura"
      // (o mouse troca por "Ir até"); o que falta mostra "+".
      const itens: ItemDoMenu[] = [{ tipo: "grupo", id: "g-idiomas", rotulo: "Resumo em…" }];
      itens.push(...linhas.map((i): ItemDoMenu => ({
        tipo: "item" as const,
        id: `${i.idioma}-${i.rotulo}`,
        rotulo: i.rotulo.replace(/^Resumo \((.*)\)$/, "$1"),
        ...(i.naAbertura ? { irAte: true, estado: { icone: "marcado" as const, texto: "Na abertura" } } : { estado: { icone: "novo" as const } }),
        ...(!i.naAbertura && i.guardado ? { selo: "texto guardado" } : {}),
        aoEscolher: () => {
          if (i.naAbertura && i.indice !== undefined) aoIrA(i.indice);
          else aoEscolher("resumo", i.idioma, i.rotulos);
          aoFechar();
        },
      })));
      if (outro) itens.push({ tipo: "separador", id: "s-outro" }, { tipo: "item", id: "outro", rotulo: outro.rotulo, marca: "seta-direita", aoEscolher: () => aoPedirOutro() });
      return itens;
    }
    if (segunda === "listas" && tipoDaLista)
      return daLista.map((x) => ({
        tipo: "item" as const,
        id: x.especie ?? "todas",
        rotulo: x.rotulo,
        ...(x.naAbertura ? { irAte: true, estado: { icone: "marcado" as const, texto: "Na abertura" } } : { estado: { icone: "novo" as const } }),
        aoEscolher: () => {
          if (x.naAbertura && x.indice !== undefined) aoIrA(x.indice);
          else aoEscolher(tipoDaLista, undefined, undefined, x.especie);
          aoFechar();
        },
      }));
    return [];
    // idem: só importam na hora do clique
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segunda, doResumo, daLista]);

  const aoApertar = (ev: KeyboardEvent) => {
    const alvo = ev.target as HTMLElement;
    const naSegunda = !!alvo.closest(".ab-listas__b");
    if (naSegunda && ev.key === "ArrowLeft") {
      ev.preventDefault();
      fecharSegunda();
    } else if (!naSegunda && ev.key === "ArrowRight" && alvo.matches("[data-linha]") && alvo.querySelector(".ap-menu__marca-da-linha")) {
      ev.preventDefault();
      alvo.click();
    }
  };

  return (
    <div
      ref={caixa}
      id={id}
      className="ab-listas"
      role="presentation"
      onKeyDown={aoApertar}
      // O clique numa linha lembra qual foi (a segunda lista devolve o foco a ela) e vale como escolha, não como "voltar".
      onClickCapture={(ev) => {
        clicou.current = true;
        setTimeout(() => (clicou.current = false));
        const linha = (ev.target as HTMLElement).closest<HTMLElement>("[data-linha]");
        if (linha && linha.closest(".ab-listas__a")) abriuPor.current = linha;
      }}
    >
      <div className="ab-listas__a">
        {opcoes.length === 0 ? (
          <p className="ab-listas__vazio">Tudo o que o modelo {nomeDaNorma} tem já está na abertura.</p>
        ) : (
          <Menu rotulo="Adicionar à abertura" itens={primeira} ancora={ancora} aoFechar={() => !clicou.current && aoFechar()} busca={{ rotulo: "Buscar o que adicionar", dica: "Buscar o que adicionar" }} emPalco />
        )}
      </div>
      {mostrarSegunda && (
        <div className="ab-listas__b">
          <Menu rotulo={segunda === "idiomas" ? "Idioma do resumo" : "Qual lista de ilustrações"} itens={itensDaSegunda} ancora={ancora} aoFechar={() => !clicou.current && fecharSegunda()} emPalco />
        </div>
      )}
    </div>
  );
}

/** "Outro idioma…": o título do resumo e o rótulo das palavras-chave, que o Apud não sabe dizer nesse idioma. */
function JanelinhaDoOutroIdioma({
  ancora,
  problema,
  aoFechar,
  aoPor,
}: {
  ancora: React.RefObject<HTMLButtonElement | null>;
  problema: (rotulos: RotulosDoResumo) => string | null;
  aoFechar: () => void;
  aoPor: (rotulos: RotulosDoResumo) => void;
}) {
  const [titulo, setTitulo] = useState("");
  const [palavras, setPalavras] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const ids = useId();
  const pôr = () => {
    const rotulos: RotulosDoResumo = { rotulo: titulo.trim(), ...(palavras.trim() ? { rotuloDasPalavrasChave: palavras.trim() } : {}) };
    const falta = problema(rotulos);
    if (falta) return setErro(falta);
    aoPor(rotulos);
  };
  return (
    <Janelinha nome="Resumo em outro idioma" titulo="Resumo em outro idioma" aoRolar="ficar" ancora={ancora} largura={340} devolverFoco={ancora} aoFechar={aoFechar}>
      <form
        className="jx-corpo"
        onSubmit={(ev) => {
          ev.preventDefault();
          pôr();
        }}
      >
        <label className="jx-campo" htmlFor={`${ids}-titulo`}>
          <span className="jx-rotulo">Título do resumo</span>
          <CampoDeTexto
            id={`${ids}-titulo`}
            rotulo="Título do resumo"
            data-foco-inicial=""
            autoComplete="off"
            value={titulo}
            placeholder="Por exemplo, Резюме"
            onChange={(v) => {
              setTitulo(v);
              setErro(null);
            }}
          />
        </label>
        <label className="jx-campo" htmlFor={`${ids}-palavras`}>
          <span className="jx-rotulo">Rótulo das palavras-chave</span>
          <CampoDeTexto id={`${ids}-palavras`} rotulo="Rótulo das palavras-chave" autoComplete="off" value={palavras} placeholder="Por exemplo, Ключевые слова:" onChange={setPalavras} />
        </label>
        {erro && (
          <p className="jx-erro" role="alert">
            {erro}
          </p>
        )}
        <div className="jx-acoes">
          <span />
          <Botao type="submit" altura={28} variante="principal">
            Pôr na abertura
          </Botao>
        </div>
      </form>
    </Janelinha>
  );
}
