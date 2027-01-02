import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { TrechoDeTexto } from "../documento/modelo";
import CampoDeParagrafos from "../editor/CampoDeParagrafos";
import { Botao } from "../pecas/Botao";
import { pedirParaAvancar } from "./campos-em-ordem";
import { letraDoClique } from "./lugar-do-clique";

/**
 * Uma tabelinha da Abertura (etapa 3j-2): a errata (folha, linha, onde se lê,
 * leia-se) e os pares das listas de siglas e de símbolos. É a mesma tela das
 * duas, como o glossário do texto é a mesma para qualquer termo: uma linha por
 * item, "+" no fim para pôr mais, "Tirar" para apagar a linha.
 *
 * Cada célula é um campo de uma linha só. As que aceitam negrito, itálico, sublinhado, sobrescrito
 * e subscrito (Ctrl+N ou Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+., Ctrl+Shift+.) só viram campo de verdade quando a
 * pessoa chega nelas: antes disso são o texto, parado, para uma lista de
 * cinquenta siglas não abrir cem campos de uma vez.
 *
 * Teclado: Tab anda de célula em célula; Enter também, e no fim da última
 * linha cria a linha seguinte (se a última já tem algo escrito; se não, sai da tabela).
 */

export interface Coluna {
  chave: string;
  rotulo: string;
  /** Texto simples (o número da folha, da linha); falso: texto com negrito, itálico, sublinhado, sobrescrito e subscrito. */
  simples: boolean;
  /** Um exemplo, escrito em cinza no campo vazio. */
  dica?: string;
  /** Uma coluna estreita (folha e linha). */
  estreita?: boolean;
  /** Uma coluna curta, para uma palavra só (a sigla, o símbolo): cabe "RAPS" numa linha e o nome "Símbolo" (M-32). */
  curta?: boolean;
}

export type ValorDaCelula = string | TrechoDeTexto[];

interface Props {
  /** O nome da tabela, para quem usa leitor de tela ("Correções da errata"). */
  rotulo: string;
  /** Como a tabela funciona, na dica do mouse (M-33: nenhuma frase de explicação à vista). */
  dica?: string;
  colunas: Coluna[];
  /** As linhas como estão agora (a tela só as lê ao abrir e quando uma linha entra ou sai). */
  linhas: Array<Record<string, ValorDaCelula>>;
  /** Escreve uma célula (a tela não se desenha de novo). */
  aoEscrever: (indice: number, coluna: string, valor: ValorDaCelula) => void;
  /** Põe uma linha em branco no fim (a tela se desenha de novo). */
  aoAcrescentar: () => void;
  /** Tira a linha (a tela se desenha de novo). */
  aoTirar: (indice: number) => void;
  /** "Correção", "Sigla", "Símbolo": o botão diz "+ Correção". */
  nomeDoItem: string;
  /** O que dizer quando não há nenhuma linha. */
  vazia: string;
}

let proximaChave = 1;

const celulaVazia = (v: ValorDaCelula | undefined) => (typeof v === "string" ? !v.trim() : !(v ?? []).some((t) => t.texto.trim()));
const linhaVazia = (l: Record<string, ValorDaCelula>) => Object.values(l).every(celulaVazia);

export default function TabelaDaAbertura(p: Props) {
  const base = useId();
  const tabela = useRef<HTMLTableElement>(null);
  const caixaDaTabela = useRef<HTMLDivElement>(null);
  // O que está escrito agora, célula por célula: a tela de cima não se desenha de novo a cada letra, então a tabela guarda o que sabe.
  const atuais = useRef<Array<Record<string, ValorDaCelula>>>([]);
  // Uma chave para cada linha, que acompanha a linha quando outra sai: o campo de cada célula é da pessoa depois de aberto.
  const chaves = useRef<number[]>([]);
  if (chaves.current.length !== p.linhas.length || atuais.current.length !== p.linhas.length) {
    chaves.current = p.linhas.map(() => proximaChave++);
    atuais.current = p.linhas.map((l) => ({ ...l }));
  }
  const emBranco = (): Record<string, ValorDaCelula> => Object.fromEntries(p.colunas.map((c) => [c.chave, c.simples ? "" : []]));
  // A linha que acabou de entrar: o cursor vai para a primeira célula dela.
  const [nova, setNova] = useState<number | null>(null);
  useEffect(() => {
    if (nova !== null) setNova(null);
  }, [nova]);

  const acrescentar = () => {
    const chave = proximaChave++;
    chaves.current = [...chaves.current, chave];
    atuais.current = [...atuais.current, emBranco()];
    setNova(chave);
    p.aoAcrescentar();
  };
  const tirar = (indice: number) => {
    chaves.current = chaves.current.filter((_, i) => i !== indice);
    atuais.current = atuais.current.filter((_, i) => i !== indice);
    p.aoTirar(indice);
  };
  const escrever = (chave: number, coluna: string, valor: ValorDaCelula) => {
    const k = chaves.current.indexOf(chave);
    if (k < 0) return;
    atuais.current[k] = { ...atuais.current[k], [coluna]: valor };
    p.aoEscrever(k, coluna, valor);
  };
  /** Enter: o cursor vai para a próxima célula; depois da última, nasce a linha seguinte. */
  const proxima = (de: HTMLElement | null) => {
    const celulas = Array.from(tabela.current?.querySelectorAll<HTMLElement>("td.ab-celula") ?? []);
    const i = de ? celulas.findIndex((c) => c.contains(de)) : -1;
    const ultima = atuais.current[atuais.current.length - 1];
    // Enter numa linha vazia, a última: a lista acabou, e o cursor segue para o próximo campo (R27o-6).
    if (ultima && linhaVazia(ultima) && i >= celulas.length - p.colunas.length && caixaDaTabela.current) return void pedirParaAvancar(caixaDaTabela.current);
    if (i >= 0 && i < celulas.length - 1) return celulas[i + 1].querySelector<HTMLElement>("input, .campo-da-abertura, .ab-celula-estatica")?.focus();
    acrescentar();
  };

  return (
    <div className="ab-tabela-caixa" ref={caixaDaTabela}>
      {p.linhas.length === 0 ? (
        <p className="ab-montado" data-dica={p.dica}>{p.vazia}</p>
      ) : (
        <table className="ab-tabela" ref={tabela} aria-label={p.rotulo} data-dica={p.dica}>
          <thead>
            <tr>
              {p.colunas.map((c) => (
                <th key={c.chave} scope="col" className={c.estreita ? "estreita" : c.curta ? "curta" : undefined}>
                  {c.rotulo}
                </th>
              ))}
              <td className="ab-tabela-acao" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {p.linhas.map((linha, i) => {
              const chave = chaves.current[i];
              return (
                <tr key={chave}>
                  {p.colunas.map((c, j) => {
                    const id = `${base}-${chave}-${c.chave}`;
                    const rotuloDaCelula = `${c.rotulo}, ${p.nomeDoItem.toLowerCase()} ${i + 1}`;
                    const primeira = j === 0 && nova === chave;
                    return (
                      <td key={c.chave} className={`ab-celula ${c.estreita ? "estreita" : c.curta ? "curta" : ""}`}>
                        {c.simples ? (
                          <input
                            id={id}
                            defaultValue={(atuais.current[i]?.[c.chave] ?? linha[c.chave]) as string}
                            autoComplete="off"
                            autoFocus={primeira}
                            aria-label={rotuloDaCelula}
                            placeholder={c.dica}
                            onChange={(ev) => escrever(chave, c.chave, ev.target.value)}
                            onKeyDown={(ev) => {
                              if (ev.key !== "Enter") return;
                              ev.preventDefault();
                              proxima(ev.currentTarget);
                            }}
                          />
                        ) : (
                          <CelulaRica
                            id={id}
                            rotulo={rotuloDaCelula}
                            dica={c.dica}
                            inicial={(atuais.current[i]?.[c.chave] ?? linha[c.chave]) as TrechoDeTexto[]}
                            autoFocar={primeira}
                            aoMudar={(trechos) => escrever(chave, c.chave, trechos)}
                            aoEnter={(de) => proxima(de)}
                          />
                        )}
                      </td>
                    );
                  })}
                  <td className="ab-tabela-acao">
                    <Botao variante="quieto" altura={24} aria-label={`Tirar ${p.nomeDoItem.toLowerCase()} ${i + 1}`} onClick={() => tirar(i)}>
                      Tirar
                    </Botao>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <span className="ab-mais-linha">
        <Botao variante="quieto" altura={28} icone="novo" data-parada="" onClick={acrescentar}>
          {p.nomeDoItem}
        </Botao>
      </span>
    </div>
  );
}

/** O texto como está, com as marcas, sem campo (a célula ainda não foi tocada). */
export function TrechosParados({ trechos }: { trechos: TrechoDeTexto[] }) {
  return (
    <>
      {trechos.map((t, i) => {
        let no = <>{t.texto}</>;
        if (t.marcas?.includes("negrito")) no = <strong>{no}</strong>;
        if (t.marcas?.includes("italico")) no = <em>{no}</em>;
        if (t.marcas?.includes("sobrescrito")) no = <sup>{no}</sup>;
        if (t.marcas?.includes("subscrito")) no = <sub>{no}</sub>;
        if (t.marcas?.includes("codigo")) no = <code className="codigo-na-frase">{no}</code>;
        if (t.marcas?.includes("sublinhado")) no = <u>{no}</u>;
        return <Fragment key={i}>{no}</Fragment>;
      })}
    </>
  );
}

/**
 * A célula de texto com marcas. Parada, mostra o texto; ao receber o foco (um
 * clique, o Tab ou o Enter da célula de cima), vira o campo, com o cursor na
 * letra clicada ou no fim, e continua campo.
 */
function CelulaRica({
  id,
  rotulo,
  dica,
  inicial,
  autoFocar,
  aoMudar,
  aoEnter,
}: {
  id: string;
  rotulo: string;
  dica?: string;
  inicial: TrechoDeTexto[];
  autoFocar: boolean;
  aoMudar: (trechos: TrechoDeTexto[]) => void;
  aoEnter: (de: HTMLElement | null) => void;
}) {
  const [aberta, setAberta] = useState(autoFocar);
  const [comFoco, setComFoco] = useState(autoFocar);
  const caixa = useRef<HTMLDivElement>(null);
  const clicada = useRef<number | null>(null);
  if (!aberta) {
    const vazio = !inicial.some((t) => t.texto);
    return (
      <div
        className={`ab-celula-estatica ${vazio ? "vazia" : ""}`}
        tabIndex={0}
        role="textbox"
        aria-label={rotulo}
        onMouseDown={(ev) => {
          if (!vazio) clicada.current = letraDoClique(ev.currentTarget, ev.clientX, ev.clientY, inicial.reduce((n, t) => n + t.texto.length, 0));
        }}
        onFocus={() => {
          setComFoco(true);
          setAberta(true);
        }}
      >
        {vazio ? dica : <TrechosParados trechos={inicial} />}
      </div>
    );
  }
  return (
    <div ref={caixa} className="ab-celula-campo">
      <CampoDeParagrafos id={id} rotulo={rotulo} inicial={[inicial]} unico convite={dica ?? ""} autoFocar={comFoco && clicada.current !== null ? clicada.current + 1 : comFoco} aoMudar={(ps) => aoMudar(ps[0] ?? [])} aoEnter={() => aoEnter(caixa.current)} />
    </div>
  );
}
