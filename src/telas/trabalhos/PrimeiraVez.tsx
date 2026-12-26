// A primeira vez (R21): sem nenhum trabalho e sem nenhuma pasta, no lugar da lista. Cinco cartões com uma folha
// desenhada, que abrem "Novo trabalho" já com o tipo; embaixo, os outros tipos e o "Importar…". As folhas são fixas,
// em SVG, e brancas nos dois temas (`.tt-tipo__folha` está na lista das folhas do tema.css).

import type { ReactNode } from "react";
import type { TipoDeTrabalho } from "../../documento/modelo";
import { Botao } from "../../pecas/Botao";
import { Vazio } from "../../pecas/Vazio";

/** Uma linha de texto de mentira: começa em `x`, na altura `y`, com a largura `l`. */
const linha = (x: number, y: number, l: number, classe = "tt-d-linha") => <rect key={`${x}-${y}`} className={classe} x={x} y={y} width={l} height={1.3} rx={0.6} />;
const centrada = (y: number, l: number, classe?: string) => linha(50 - l / 2, y, l, classe);
const paragrafo = (y: number, larguras: number[]) => larguras.map((l, i) => linha(14, y + i * 4, l));
const escrito = (x: number, y: number, texto: string, classe = "tt-d-forte", tamanho = 4, meio = false) => (
  <text className={classe} x={x} y={y} fontSize={tamanho} textAnchor={meio ? "middle" : undefined}>
    {texto}
  </text>
);

const capa = (
  <>
    {centrada(9, 30)}
    {centrada(13, 20)}
    {centrada(42, 26)}
    {centrada(62, 50, "tt-d-forte")}
    {centrada(66, 40, "tt-d-forte")}
    {centrada(92, 18)}
    {centrada(96, 10)}
  </>
);

const artigo = (
  <>
    {centrada(9, 66, "tt-d-forte")}
    {centrada(13, 48, "tt-d-forte")}
    {centrada(19, 24)}
    {escrito(50, 31, "Resumo", undefined, 4.2, true)}
    {paragrafo(35, [72, 72, 72, 72, 44])}
    {escrito(14, 61, "Introdução", undefined, 4.2)}
    {paragrafo(65, [72, 72, 72])}
    {linha(14, 77, 30)}
    {escrito(46, 79, "(Silva, 2019)", "tt-d-citacao", 4)}
    {paragrafo(85, [72, 72, 50])}
  </>
);

const SUMARIO: [string, number, number, boolean?][] = [
  ["1 Introdução", 5, 14],
  ["2 O local do estágio", 7, 14],
  ["2.1 A equipe", 8, 18, true],
  ["2.2 A rotina", 9, 18, true],
  ["3 Atividades", 11, 14],
  ["3.1 Escuta inicial", 12, 18, true],
  ["3.2 Supervisão", 14, 18, true],
  ["4 Discussão", 17, 14],
  ["Referências", 21, 14],
];
const estagio = (
  <>
    {escrito(50, 15, "SUMÁRIO", undefined, 4.6, true)}
    {SUMARIO.map(([nome, pagina, x, sub], i) => {
      const y = 27 + i * 8;
      return (
        <g key={nome}>
          {escrito(x, y, nome, sub ? "tt-d-texto" : "tt-d-forte", 3.8)}
          <line className="tt-d-pontos" x1={x + nome.length * 2 + 3} y1={y - 0.4} x2={79} y2={y - 0.4} />
          {escrito(82, y, String(pagina), "tt-d-texto", 3.8)}
        </g>
      );
    })}
  </>
);

const disciplina = (
  <>
    {escrito(14, 13, "1 Introdução", undefined, 4.6)}
    {paragrafo(20, [72, 72, 68, 72, 46])}
    {linha(14, 42, 26)}
    {escrito(42, 44, "(Silva, 2019)", "tt-d-citacao", 4)}
    {paragrafo(50, [72, 56])}
    {escrito(14, 67, "2 Desenvolvimento", undefined, 4.6)}
    {paragrafo(73, [72, 72, 72, 68, 72, 50])}
  </>
);

const branco = <rect className="tt-d-forte" x={14} y={10} width={0.9} height={8} />;

const TIPOS: { tipo: TipoDeTrabalho; rotulo: string; desenho: ReactNode }[] = [
  { tipo: "tcc", rotulo: "TCC", desenho: capa },
  { tipo: "artigo", rotulo: "Artigo", desenho: artigo },
  { tipo: "estagio", rotulo: "Relatório de estágio", desenho: estagio },
  { tipo: "disciplina", rotulo: "Trabalho de disciplina", desenho: disciplina },
  { tipo: "semTipo", rotulo: "Página em branco", desenho: branco },
];

interface Props {
  aoEscolher: (tipo: TipoDeTrabalho) => void;
  aoVerOsTipos: () => void;
  aoImportar: () => void;
}

export function PrimeiraVez({ aoEscolher, aoVerOsTipos, aoImportar }: Props) {
  return (
    <div className="tt-primeira">
      <Vazio titulo="O que você vai escrever?" nivel={1} />
      <ul className="tt-primeira__tipos">
        {TIPOS.map((t) => (
          <li key={t.tipo}>
            <button type="button" className="tt-tipo" onClick={() => aoEscolher(t.tipo)}>
              <span className="tt-tipo__folha" aria-hidden="true">
                <svg viewBox="0 0 100 107">{t.desenho}</svg>
              </span>
              <span className="tt-tipo__nome">{t.rotulo}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="tt-primeira__pe">
        <Botao variante="quieto" onClick={aoVerOsTipos}>
          Outros tipos
        </Botao>
        <span className="tt-primeira__risco" aria-hidden="true" />
        <span className="tt-primeira__frase">Já começou em outro programa?</span>
        <Botao variante="quieto" icone="importar" onClick={aoImportar}>
          Importar…
        </Botao>
      </div>
    </div>
  );
}
