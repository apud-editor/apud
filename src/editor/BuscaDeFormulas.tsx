import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { aoSairDaBusca, achadosDosAtalhos, comandoCompleto, gruposDaBusca, procurar, usados, type Achado, type GrupoDaBusca, type OQueFazer } from "../equacoes/procurar";
import { CampoDeTexto } from "../pecas/Campo";
import { useCamadaLeve } from "../pecas/useCamadaLeve";
import { useFlutuar, type AncoraNoTexto } from "../pecas/useFlutuar";
import { useEntrarESairDoMenu } from "../pecas/movimento-das-pecas";
import { atalhosDaqui } from "./atalhos-no-texto";
import { DesenhoDaFormula } from "./DesenhoDaFormula";

/** Na grade, o que não cabe na largura de um símbolo ocupa a de dois. */
const LARGAS = new Set(["\\limsup", "\\liminf", "\\begin{aligned}", "\\begin{gathered}", "\\begin{cases}", "\\begin{dcases}", "\\begin{rcases}", "\\begin{pmatrix}", "\\begin{bmatrix}", "\\begin{Bmatrix}", "\\begin{vmatrix}", "\\begin{Vmatrix}", "\\begin{matrix}", "\\begin{array}", "\\pmod", "\\mod", "\\bmod"]);

type Props = {
  /** Aberta pelo `\` que a pessoa digitou: começa com ele. */
  comBarra: boolean;
  ancora: AncoraNoTexto;
  /** As fórmulas do trabalho, para o grupo "Usados neste trabalho". */
  formulas: () => string[];
  /** O cursor está na caixa de uma unidade: ali `\\kilo` é o prefixo. */
  naUnidade?: boolean;
  aoFazer: (o: OQueFazer) => void;
  aoFechar: () => void;
  /** O Esc com um comando escrito: ele entra, e a fórmula se fecha. */
  aoSair: () => void;
  devolverFoco: { readonly current: HTMLElement | null };
};

/** A busca das fórmulas: uma só, pelo botão Símbolos ou pelo `\`. O foco fica na caixa, e as setas andam no que se achou. */
export function BuscaDeFormulas({ comBarra, ancora, formulas, naUnidade = false, aoFazer, aoFechar, aoSair, devolverFoco }: Props) {
  const [texto, setTexto] = useState(comBarra ? "\\" : "");
  const [na, setNa] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const id = useId();
  const compondo = useRef(false);
  const escrito = !!texto.trim();

  useFlutuar({ aberta: true, ancora, caixa, folga: 4, largura: 296, alturaMaxima: escrito ? 320 : 420, ladoFixo: true });
  useEntrarESairDoMenu(caixa);
  const acabou = useRef(false);
  const { fechar: fecharACamada } = useCamadaLeve({
    ativa: true,
    caixa,
    ancora,
    // Um clique fora com um comando escrito ("E=\psi" e fim): ele entra na fórmula, e não se perde.
    aoFechar: () => {
      const o = acabou.current ? null : aoSairDaBusca(texto, atalhosDaqui(), naUnidade);
      acabou.current = true;
      aoFechar();
      if (o) aoFazer(o);
    },
    devolverFoco: devolverFoco as React.RefObject<HTMLElement | null>,
  });
  const fechar = (devolver: boolean) => {
    acabou.current = true;
    fecharACamada(devolver);
  };

  const grupos = useMemo<GrupoDaBusca[]>(() => {
    if (escrito) return [];
    const doTrabalho = usados(formulas());
    const dela = achadosDosAtalhos(atalhosDaqui());
    return [...(dela.length ? [{ nome: "Seus atalhos", itens: dela }] : []), ...(doTrabalho.length ? [{ nome: "Usados neste trabalho", itens: doTrabalho }] : []), ...gruposDaBusca()];
    // As fórmulas do trabalho não mudam com a busca aberta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escrito]);
  const achados = useMemo(() => (escrito ? procurar(texto, undefined, atalhosDaqui()) : []), [texto, escrito]);
  const todos = useMemo(() => (escrito ? achados : grupos.flatMap((g) => g.itens)), [escrito, achados, grupos]);

  useLayoutEffect(() => {
    const campo = caixa.current?.querySelector("input");
    campo?.focus({ preventScroll: true });
    campo?.setSelectionRange(campo.value.length, campo.value.length);
  }, []);
  useLayoutEffect(() => {
    caixa.current?.querySelector("[data-na-seta]")?.scrollIntoView?.({ block: "nearest" });
  }, [na, texto]);

  const fazer = (o: OQueFazer) => {
    fechar(false);
    aoFazer(o);
  };
  const por = (a: Achado) => fazer({ faz: "inserir", modelo: a.modelo });

  const mudou = (novo: string) => {
    setTexto(novo);
    setNa(0);
    if (compondo.current) return;
    const o = comandoCompleto(novo, atalhosDaqui(), naUnidade);
    if (o) fazer(o);
  };

  /** Na grade, a seta para baixo vai para o símbolo que está embaixo dele na tela, também no grupo seguinte. */
  const naGrade = (para: 1 | -1): number => {
    const pecas = [...(caixa.current?.querySelectorAll<HTMLElement>("[data-achado]") ?? [])];
    const de = pecas[na]?.getBoundingClientRect();
    if (!de) return na;
    let melhor = na;
    let menor = Infinity;
    pecas.forEach((p, i) => {
      const r = p.getBoundingClientRect();
      const altura = para > 0 ? r.top - de.bottom : de.top - r.bottom;
      if (altura < -1) return;
      const nota = altura * 1000 + Math.abs(r.left + r.width / 2 - de.left - de.width / 2);
      if (nota < menor) [melhor, menor] = [i, nota];
    });
    return melhor;
  };

  const aoTeclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const n = todos.length;
    const ir = (i: number) => {
      e.preventDefault();
      if (n) setNa((i + n) % n);
    };
    if (e.key === "ArrowDown") ir(escrito ? na + 1 : naGrade(1));
    else if (e.key === "ArrowUp") ir(escrito ? na - 1 : naGrade(-1));
    else if (!escrito && e.key === "ArrowRight") ir(na + 1);
    else if (!escrito && e.key === "ArrowLeft") ir(na - 1);
    else if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey && escrito)) {
      e.preventDefault();
      e.stopPropagation();
      if (todos[na]) por(todos[na]);
      else if (e.key === "Tab") fechar(true);
    } else if (e.key === "Escape" && aoSairDaBusca(texto, atalhosDaqui(), naUnidade)) {
      // `\lambda` e Esc: o λ entra, e o mesmo Esc sai da fórmula, como sairia sem a busca (R27o-6).
      e.preventDefault();
      e.stopPropagation();
      fazer(aoSairDaBusca(texto, atalhosDaqui(), naUnidade)!);
      aoSair();
    } else if (e.key === "Tab" || e.key === "Escape" || (e.key === "Backspace" && texto === "\\")) {
      // Apagar o `\` desiste dele, e o cursor volta para a fórmula.
      e.preventDefault();
      e.stopPropagation();
      fechar(true);
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyZ" && !texto) {
      e.preventDefault();
      fechar(true);
    }
  };

  const peca = (a: Achado, i: number, naLista: boolean) => (
    <button
      key={`${a.comando}${i}`}
      id={`${id}-${i}`}
      type="button"
      role="option"
      aria-selected={i === na}
      aria-label={`${a.nome}, ${a.comando}`}
      data-achado
      data-na-seta={i === na ? "" : undefined}
      className={naLista ? "eq-busca__linha" : "eq-busca__peca"}
      data-larga={!naLista && LARGAS.has(a.comando) ? "" : undefined}
      data-dica={naLista ? undefined : `${a.nome}  ${a.comando}`}
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onMouseMove={() => naLista && i !== na && setNa(i)}
      onClick={() => por(a)}
    >
      <DesenhoDaFormula codigo={a.amostra} />
      {naLista ? (
        <>
          <span className="eq-busca__nome">{a.nome.split(", ")[0]}</span>
          <span className="eq-busca__comando">{a.comando}</span>
        </>
      ) : null}
    </button>
  );

  let n = 0;
  return createPortal(
    <div ref={caixa} className="ap-menu eq-busca" role="dialog" aria-label="Símbolos" data-da-equacao="">
      <div className="eq-busca__campo">
        <CampoDeTexto
          rotulo="Buscar um símbolo"
          placeholder="infinito, vetor, \alpha…"
          value={texto}
          onChange={mudou}
          onKeyDown={aoTeclar}
          onCompositionStart={() => void (compondo.current = true)}
          onCompositionEnd={(e) => {
            compondo.current = false;
            mudou(e.currentTarget.value);
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-achados`}
          aria-activedescendant={todos.length ? `${id}-${na}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      <div id={`${id}-achados`} className="eq-busca__achados" role="listbox" aria-label="Símbolos">
        {escrito
          ? achados.map((a, i) => peca(a, i, true))
          : grupos.map((g) => (
              <div key={g.nome} role="group" aria-label={g.nome}>
                <div className="ap-menu__grupo" role="presentation">
                  {g.nome}
                </div>
                <div className="eq-busca__grade" data-largo={g.largo ? "" : undefined}>
                  {g.itens.map((a) => peca(a, n++, false))}
                </div>
              </div>
            ))}
        {escrito && !achados.length ? <div className="ap-menu__nada">Nada encontrado</div> : null}
      </div>
    </div>,
    document.body,
  );
}

