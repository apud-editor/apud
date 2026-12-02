// A janela completa de citar, com só a obra e a página à vista (parte 3i): o
// resto fica em seções fechadas, que se abrem com um clique. Esta parte diz
// quais são as seções, o que cada uma guarda e quais já começam abertas.
// Função pura, sem tela, para testar sem navegador.
//
// Nada daqui depende da norma ou do sistema de citação: as seções são as mesmas
// na ABNT, na APA e num modelo da pessoa, e valem também quando a chamada for
// um número ou uma nota (sistemas que vêm depois).
//
// "Escrever à mão" (parte 5d-2, decisão 6): a última seção, depois de "Fala sem
// referência". A pessoa escreve o texto da citação, que vale no lugar do montado.

import type { FormularioDeCitacao } from "./janela";

export type IdDaSecao = "varias" | "forma" | "onde" | "marcas" | "apud" | "fala" | "amao";

export interface SecaoDaJanela {
  id: IdDaSecao;
  /** O que a linha fechada diz. */
  titulo: string;
  /** A pessoa já usa algo desta seção nesta citação? Então ela começa aberta. */
  emUso: (f: FormularioDeCitacao) => boolean;
  /** Um resumo curto, para a linha fechada mostrar o que está valendo ("2 obras", "grifo meu"). */
  resumo: (f: FormularioDeCitacao) => string;
}

const algumaObra = (f: FormularioDeCitacao, quando: (o: FormularioDeCitacao["obras"][number]) => boolean) => f.obras.some(quando);

export const SECOES: SecaoDaJanela[] = [
  {
    id: "varias",
    titulo: "Várias obras",
    emUso: (f) => f.oQue === "obra" && f.obras.length > 1,
    resumo: (f) => (f.oQue === "obra" && f.obras.length > 1 ? `${f.obras.length} obras` : ""),
  },
  {
    id: "forma",
    titulo: "Citação direta e autor no texto",
    emUso: (f) => f.direta || (f.oQue === "obra" && f.autorNoTexto),
    // Desde a 5c-2, com a forma do nome: "nome completo", "só o ano".
    resumo: (f) => [f.direta ? "direta" : "", f.oQue === "obra" && f.autorNoTexto ? (f.autor ?? "autor no texto") : ""].filter(Boolean).join(", "),
  },
  {
    id: "onde",
    titulo: "Tempo do vídeo ou áudio e outros localizadores",
    emUso: (f) => f.oQue !== "fala" && algumaObra(f, (o) => o.onde !== "pagina"),
    resumo: (f) =>
      f.oQue === "fala"
        ? ""
        : f.obras
            .filter((o) => o.onde !== "pagina")
            .map((o) => (o.onde === "tempo" ? "tempo" : o.rotulo.trim() || "outro"))
            .join(", "),
  },
  {
    id: "marcas",
    titulo: "Grifo e tradução",
    emUso: (f) => f.oQue !== "fala" && algumaObra(f, (o) => o.grifo || o.traducao),
    resumo: (f) =>
      f.oQue === "fala"
        ? ""
        : [algumaObra(f, (o) => o.grifo) ? "grifo meu" : "", algumaObra(f, (o) => o.traducao) ? "tradução minha" : ""].filter(Boolean).join(", "),
  },
  {
    id: "apud",
    titulo: "Citação de citação (apud)",
    emUso: (f) => f.oQue === "apud",
    resumo: (f) => (f.oQue === "apud" ? f.original.trim() : ""),
  },
  {
    id: "fala",
    titulo: "Fala sem referência",
    emUso: (f) => f.oQue === "fala",
    resumo: (f) => (f.oQue === "fala" ? f.fala.trim() : ""),
  },
  {
    id: "amao",
    titulo: "Escrever à mão",
    emUso: (f) => !!f.aMao,
    resumo: (f) => (f.aMao ? f.aMao.texto.map((t) => t.texto).join("").trim() : ""),
  },
];

/** As seções que já começam abertas: as que a citação (nova ou a que se edita) já usa. */
export function secoesEmUso(f: FormularioDeCitacao): IdDaSecao[] {
  return SECOES.filter((s) => s.emUso(f)).map((s) => s.id);
}
