import { useId, useRef, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject, type TextareaHTMLAttributes } from "react";
import { BotaoDeIcone } from "./Botao";
import { paradasDoPainel } from "./paradas-do-painel";

type EntradaBase = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "style" | "size" | "value" | "onChange" | "defaultValue">;

export type PropsDoCampo = EntradaBase & {
  /** O nome do campo para o leitor de tela (e a pessoa vê o nome na linha ao lado, como a tela decidir). */
  rotulo: string;
  value: string;
  onChange: (valor: string) => void;
  /** O campo que falta numa obra: o leitor de tela ouve "Falta preencher"; à vista, o `PontoQueFalta` vai no nome do campo
   * (R6j, escolha do Francisco: a caixa fica igual às outras). */
  falta?: boolean;
  /** O texto que não cabe quebra em mais linhas, e a caixa cresce, em vez de terminar em "…" (R14f: a coluna estreita do Editor
   * de modelo). Continua um campo de um valor só: o Enter confirma, e uma quebra de linha colada vira espaço. */
  quebra?: boolean;
  /** Só para a galeria das peças: força um estado parado ("foco"). */
  "data-forcar"?: string;
};

/** A entrada do campo: a de uma linha ou, com `quebra`, a que cresce com o texto. */
function Entrada({ quebra, value, onChange, onKeyDown, ...resto }: EntradaBase & { quebra?: boolean; value: string; onChange: (valor: string) => void }) {
  if (!quebra) return <input {...resto} className="ap-campo__entrada" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />;
  const { type: _tipo, ...daArea } = resto;
  return (
    <textarea
      {...(daArea as unknown as TextareaHTMLAttributes<HTMLTextAreaElement>)}
      className="ap-campo__entrada"
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, " "))}
      onKeyDown={(e) => {
        onKeyDown?.(e as unknown as KeyboardEvent<HTMLInputElement>);
        if (e.key === "Enter") e.preventDefault();
      }}
    />
  );
}

const TEXTO_DO_QUE_FALTA = "Falta preencher";

/** O ponto amarelo depois do nome de um campo que falta numa obra (R6j). Só à vista: quem diz ao leitor de tela é o campo. */
export function PontoQueFalta() {
  return <span className="ap-ponto-que-falta" aria-hidden="true" />;
}

/** O campo de texto: caixa com borda `borda`, canto de 8 px e fundo `campo`; com o foco, borda e mais 1 px em `destaque`. */
export function CampoDeTexto({ rotulo, value, onChange, falta, quebra, "data-forcar": forcar, ...resto }: PropsDoCampo) {
  const idDoAviso = useId();
  return (
    <span className="ap-campo" data-quebra={quebra ? "" : undefined} data-falta={falta ? "" : undefined} data-desabilitado={resto.disabled ? "" : undefined} data-forcar={forcar}>
      <Entrada {...resto} quebra={quebra} type={resto.type ?? "text"} aria-label={rotulo} aria-describedby={falta ? idDoAviso : resto["aria-describedby"]} value={value} onChange={onChange} />
      {/* O ponto amarelo fica no nome do campo (PontoQueFalta); aqui, só o leitor de tela ouve que falta. */}
      {falta ? (
        <span id={idDoAviso} className="ap-so-leitor">
          {TEXTO_DO_QUE_FALTA}
        </span>
      ) : null}
    </span>
  );
}

export type PropsDoCampoComLista = EntradaBase & {
  rotulo: string;
  value: string;
  onChange: (valor: string) => void;
  /** Enter: a pessoa escreveu o valor e confirmou. (Escolher na lista é da lista, que chama `onChange` e fecha.) */
  aoConfirmar?: (valor: string) => void;
  /** A lista está aberta? Quem usa o campo decide (a lista em si é o Menu, da R5e-2). */
  aberta: boolean;
  aoAlternar: (aberta: boolean) => void;
  /** Na janela de configurações a lista fica sem caixa: só o valor e a setinha. */
  semCaixa?: boolean;
  falta?: boolean;
  /** Como no campo de texto: o valor que não cabe quebra em mais linhas (R14f). */
  quebra?: boolean;
  /** O lugar da lista: recebe o id que o campo aponta com aria-controls e o campo, de onde a lista abre; só é desenhado
   * com a lista aberta. É o Menu (`papel="lista"`, `id`, `ancora`): ver Menu.tsx. */
  lista?: (idDaLista: string, ancora: RefObject<HTMLElement | null>) => ReactNode;
  /** O que abre: a lista (o padrão) , um menu que se marca (R27c) ou um painel (R6k-4: o menu de um campo da barra, com o alcance, os valores e o pé).
   * Com o painel aberto, o Tab e a ↓ entram nele. */
  tipoDaLista?: "listbox" | "dialog" | "menu";
  /** Só para a galeria das peças: força um estado parado ("hover" ou "foco"). */
  "data-forcar"?: string;
};

/** O campo com lista: escreve-se o valor e Enter, ou escolhe-se. Seta para baixo ou o clique na setinha abre; Esc fecha. */
export function CampoComLista({ rotulo, value, onChange, aoConfirmar, aberta, aoAlternar, semCaixa, falta, quebra, lista, tipoDaLista = "listbox", "data-forcar": forcar, ...resto }: PropsDoCampoComLista) {
  const idDaLista = useId();
  const idDoAviso = useId();
  const caixa = useRef<HTMLSpanElement>(null);

  const aoTeclar = (e: KeyboardEvent<HTMLInputElement>) => {
    resto.onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "Enter") {
      e.preventDefault();
      aoConfirmar?.(value);
    } else if (e.key === "ArrowDown" && !aberta) {
      e.preventDefault();
      aoAlternar(true);
    } else if (tipoDaLista === "dialog" && aberta && ((e.key === "Tab" && !e.shiftKey) || e.key === "ArrowDown")) {
      // O painel aberto: o Tab (e a ↓) entram nele, pela primeira parada (o alcance escolhido).
      const painel = document.getElementById(idDaLista);
      const primeira = painel ? paradasDoPainel(painel)[0] : undefined;
      if (primeira) {
        e.preventDefault();
        primeira.focus();
      }
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && aberta) {
      // Com a lista aberta, as setas entram nela (o foco passa para a linha); a ↑ na primeira linha volta para o campo.
      const linhas = document.getElementById(idDaLista)?.querySelectorAll<HTMLElement>("[data-linha]:not([aria-disabled])");
      if (linhas?.length) {
        e.preventDefault();
        linhas[e.key === "ArrowDown" ? 0 : linhas.length - 1].focus();
      }
    } else if (e.key === "Escape" && aberta) {
      // Esc fecha a peça da frente: aqui, a lista; o que está atrás só fecha no Esc seguinte.
      e.preventDefault();
      e.stopPropagation();
      aoAlternar(false);
    }
  };

  /** O teclado vai para o campo, que é quem anda na lista e a fecha com o Esc. O painel e o menu levam o foco para dentro deles. */
  const alternarPelaSetinha = () => {
    if (!aberta && tipoDaLista === "listbox") caixa.current?.querySelector<HTMLElement>(".ap-campo__entrada")?.focus();
    aoAlternar(!aberta);
  };

  return (
    <span ref={caixa} className="ap-campo ap-campo--lista" data-quebra={quebra ? "" : undefined} data-sem-caixa={semCaixa ? "" : undefined} data-falta={falta ? "" : undefined} data-desabilitado={resto.disabled ? "" : undefined} data-forcar={forcar}>
      <Entrada
        {...resto}
        quebra={quebra}
        type="text"
        role="combobox"
        aria-label={rotulo}
        aria-expanded={aberta}
        aria-haspopup={tipoDaLista}
        aria-controls={aberta ? idDaLista : undefined}
        aria-autocomplete="none"
        aria-describedby={falta ? idDoAviso : resto["aria-describedby"]}
        value={value}
        onChange={onChange}
        onKeyDown={aoTeclar}
      />
      {falta ? (
        <span id={idDoAviso} className="ap-so-leitor">
          {TEXTO_DO_QUE_FALTA}
        </span>
      ) : null}
      {/* A setinha é para o mouse; o teclado abre pela seta para baixo, por isso fica fora da ordem do Tab. */}
      <BotaoDeIcone nome={aberta ? "Fechar a lista" : "Abrir a lista"} icone="abrir-lista" altura={24} tabIndex={-1} disabled={resto.disabled} ligado={aberta} onClick={() => alternarPelaSetinha()} />
      {aberta && lista ? <span className="ap-campo__lugar-da-lista">{lista(idDaLista, caixa)}</span> : null}
    </span>
  );
}
