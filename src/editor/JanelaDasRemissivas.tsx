import { useEffect, useRef, useState } from "react";
import type { Remissiva } from "../documento/modelo";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Janela } from "../pecas/Janela";

interface Props {
  remissivas: Remissiva[];
  /** Os termos que o texto já marca: sugestões para os dois lados. */
  sugestoes: string[];
  aoConfirmar: (r: Remissiva[]) => void;
  aoCancelar: () => void;
}

interface Linha {
  chave: number;
  de: string;
  para: string;
  tambem: boolean;
}

/**
 * As remissivas do índice (NBR 6034:2004; 3n-4c-2): "ver" leva de um termo que não se usa ao que se usa, e "ver
 * também" liga dois termos que têm páginas. Cada linha é "de → para"; os dois lados são a forma da entrada, como no
 * índice. No campo da última linha, Enter abre outra; Esc sai sem mudar nada.
 */
export default function JanelaDasRemissivas({ remissivas, sugestoes, aoConfirmar, aoCancelar }: Props) {
  // Sem nenhuma, a janela já abre com uma linha em branco para escrever.
  const proxima = useRef(Math.max(remissivas.length, 1));
  const [linhas, setLinhas] = useState<Linha[]>(() => (remissivas.length ? remissivas.map((r, chave) => ({ chave, de: r.de, para: r.para, tambem: !!r.tambem })) : [{ chave: 0, de: "", para: "", tambem: false }]));
  const [erro, setErro] = useState<string | null>(null);
  const [foco, setFoco] = useState<number | null>(null);
  const formulario = useRef<HTMLFormElement>(null);

  // Uma linha nova recebe o foco no termo.
  useEffect(() => {
    if (foco === null) return;
    const i = linhas.findIndex((l) => l.chave === foco);
    if (i >= 0) formulario.current?.querySelector<HTMLInputElement>(`input[aria-label="Remissiva ${i + 1}, de"]`)?.focus();
    setFoco(null);
  }, [foco, linhas]);

  const mudar = (chave: number, parcial: Partial<Omit<Linha, "chave">>) => {
    setErro(null);
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...parcial } : l)));
  };
  const acrescentar = () => {
    const chave = proxima.current++;
    setLinhas((ls) => [...ls, { chave, de: "", para: "", tambem: false }]);
    setFoco(chave);
  };

  const confirmar = () => {
    const saida: Remissiva[] = [];
    for (const [i, l] of linhas.entries()) {
      const de = l.de.trim();
      const para = l.para.trim();
      // Uma linha em branco (a que sobrou do "+ Remissiva") não conta.
      if (!de && !para) continue;
      if (!de || !para) return setErro(`Remissiva ${i + 1}: escreva os dois lados, de onde e para onde.`);
      if (de.toLocaleLowerCase("pt-BR") === para.toLocaleLowerCase("pt-BR")) return setErro(`Remissiva ${i + 1}: os dois lados são o mesmo termo.`);
      saida.push({ de, para, ...(l.tambem ? { tambem: true as const } : {}) });
    }
    aoConfirmar(saida);
  };

  return (
    <Janela
      titulo="Remissivas do índice"
      aoFechar={aoCancelar}
      largura={680}
      focoInicial='input[aria-label$=", de"]'
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" onClick={confirmar}>
            Guardar
          </Botao>
        </>
      }
    >
      <form
        ref={formulario}
        className="je-form"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <datalist id="termos-do-indice">
          {sugestoes.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <fieldset className="je-grupo">
          <legend className="ap-so-leitor">Remissivas</legend>
          {linhas.length === 0 && <p className="je-dica">Nenhuma ainda. “Ver” leva de um termo que não se usa ao que se usa; “ver também” liga dois termos que têm páginas.</p>}
          {linhas.length > 0 && (
            <div className="je-cabeca je-cabeca--remissiva" aria-hidden="true">
              <span className="je-rotulo">Tipo</span>
              <span className="je-rotulo">Termo</span>
              <span />
              <span className="je-rotulo">Remete a</span>
              <span />
            </div>
          )}
          {linhas.map((l, i) => (
            <div key={l.chave} className="je-remissiva">
              <EscolhaEntrePoucas
                rotulo={`Remissiva ${i + 1}, tipo`}
                opcoes={[
                  { valor: "ver", rotulo: "ver" },
                  { valor: "tambem", rotulo: "ver também" },
                ]}
                valor={l.tambem ? "tambem" : "ver"}
                aoMudar={(v) => mudar(l.chave, { tambem: v === "tambem" })}
              />
              <CampoDeTexto rotulo={`Remissiva ${i + 1}, de`} placeholder="Termo" list="termos-do-indice" value={l.de} autoComplete="off" maxLength={200} onChange={(v) => mudar(l.chave, { de: v })} />
              <span className="je-a" aria-hidden="true">
                →
              </span>
              <CampoDeTexto
                rotulo={`Remissiva ${i + 1}, para`}
                placeholder="Outro termo"
                list="termos-do-indice"
                value={l.para}
                autoComplete="off"
                maxLength={200}
                onChange={(v) => mudar(l.chave, { para: v })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && i === linhas.length - 1 && l.de.trim() && l.para.trim()) {
                    e.preventDefault();
                    acrescentar();
                  }
                }}
              />
              <BotaoDeIcone
                nome={`Tirar a remissiva ${i + 1}`}
                icone="fechar"
                altura={28}
                onClick={() => {
                  setErro(null);
                  setLinhas((ls) => ls.filter((x) => x.chave !== l.chave));
                }}
              />
            </div>
          ))}
          <div>
            <Botao variante="quieto" altura={28} icone="novo" onClick={acrescentar}>
              Remissiva
            </Botao>
          </div>
        </fieldset>
        {erro && (
          <p className="je-erro" role="alert">
            {erro}
          </p>
        )}
      </form>
    </Janela>
  );
}
