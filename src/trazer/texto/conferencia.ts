// As frases da conferência do que veio de fora (16a): o aviso curto do colar e os números da janela de
// "Novo trabalho a partir de um arquivo". Funções puras, testadas sem tela.

import type { Conferencia, LinhaDaConferencia, Reconhecido } from "./tradutor";
import type { SugestaoDaConferencia } from "./reconhecer";
import { resumoDaReferencia } from "../../referencias/lista";

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
const total = (linhas: LinhaDaConferencia[]) => linhas.reduce((n, l) => n + l.ocorrencias.length, 0);

const NOMES: Array<[keyof Reconhecido, string, string]> = [
  ["titulos", "título", "títulos"],
  ["paragrafos", "parágrafo", "parágrafos"],
  ["citacoesLongas", "citação longa", "citações longas"],
  ["listas", "lista", "listas"],
  ["notas", "nota", "notas"],
  ["tabelas", "tabela", "tabelas"],
  ["figuras", "figura", "figuras"],
  ["codigos", "código", "códigos"],
  ["algoritmos", "algoritmo", "algoritmos"],
  ["equacoes", "equação", "equações"],
  ["enunciados", "teorema ou definição", "teoremas e definições"],
  ["citacoes", "citação ligada a uma obra", "citações ligadas às obras"],
  ["listasDeReferencias", "lista de referências", "listas de referências"],
  ["textosDaAbertura", "texto da Abertura", "textos da Abertura"],
];

/** O que foi reconhecido, só o que apareceu: a chave (para o ícone), o número e o nome ("titulos", 3, "títulos"). */
export function itensDoReconhecido(r: Reconhecido): { chave: keyof Reconhecido; numero: number; nome: string }[] {
  return NOMES.filter(([k]) => (r[k] ?? 0) > 0).map(([k, um, varios]) => ({ chave: k, numero: r[k] ?? 0, nome: (r[k] ?? 0) === 1 ? um : varios }));
}

/** O que foi reconhecido, em números ("3 títulos", "12 parágrafos"), só o que apareceu. */
export function numerosDoReconhecido(r: Reconhecido): string[] {
  return itensDoReconhecido(r).map((i) => `${i.numero} ${i.nome}`);
}

/** A frase do aviso do colar; nula quando tudo veio e não há sugestão (aí não há aviso). */
export function fraseDoColar(c: Conferencia): string | null {
  const naoVeio = total(c.naoVeio);
  const simples = total(c.simples);
  const sugestoes = c.sugestoes.length;
  if (!naoVeio && !simples && !sugestoes) return null;
  const partes = [
    naoVeio ? plural(naoVeio, "coisa não veio", "coisas não vieram") : "",
    simples ? plural(simples, "coisa ficou como texto simples", "coisas ficaram como texto simples") : "",
    // 16f-2: o que o reconhecimento achou e a pessoa confirma.
    sugestoes ? plural(sugestoes, "sugestão para conferir", "sugestões para conferir") : "",
  ].filter(Boolean);
  const juntas = partes.length > 2 ? `${partes.slice(0, -1).join(", ")}, e ${partes[partes.length - 1]}` : partes.join(", e ");
  return `Colado. ${juntas}.`;
}

/** O botão do aviso do colar: "Ver o que não veio" ou, quando só há sugestões, "Ver as sugestões" (16f-2). */
export function botaoDoColar(c: Conferencia): string {
  return total(c.naoVeio) || total(c.simples) ? "Ver o que não veio" : "Ver as sugestões";
}

/** Onde estava: "em “começo do parágrafo…”" ou, quando o leitor já disse, "depois de “…”". */
export function ondeEstava(perto: string): string {
  return /^depois de /.test(perto) ? perto : `em “${perto}”`;
}

/** Uma ocorrência da conferência numa linha: o detalhe e onde estava. */
export function textoDaOcorrencia(o: { detalhe?: string; perto?: string }): string {
  const onde = o.perto ? ondeEstava(o.perto) : "";
  if (o.detalhe && onde) return `“${o.detalhe}”, ${onde}`;
  return o.detalhe ? `“${o.detalhe}”` : onde;
}

/** Uma sugestão como a lista de conferência a mostra (16f): o que muda, o texto e, nas citações, como estavam escritas. */
export interface SugestaoNaTela {
  rotulo: string;
  texto?: string;
  detalhes?: string[];
}

const NOME_DA_ILUSTRACAO = (s: Extract<SugestaoDaConferencia, { tipo: "legenda" }>) => {
  if (s.ilustracao === "codigo") return "do código";
  if (s.ilustracao === "tabela") return s.especie === "quadro" ? "do quadro" : "da tabela";
  return s.especie ? `de ${s.especie.toLocaleLowerCase("pt-BR")}` : "da figura";
};

const NOME_NA_ABERTURA: Partial<Record<string, string>> = {
  agradecimentos: "Agradecimentos (vão para a Abertura)",
  dedicatoria: "Dedicatória (vai para a Abertura)",
  epigrafe: "Epígrafe (vai para a Abertura)",
};

/** O que a linha de uma sugestão diz. */
export function sugestaoNaTela(s: SugestaoDaConferencia): SugestaoNaTela {
  switch (s.tipo) {
    case "titulo":
      return { rotulo: `Título de nível ${s.nivel}`, texto: s.texto };
    case "legenda":
      // O rótulo sozinho ("Tabela 1", sem título): sai do texto, porque o Apud numera sozinho (R0d-3, item 12).
      if (s.parte === "titulo" && !s.texto) return { rotulo: `Rótulo ${NOME_DA_ILUSTRACAO(s)} (a numeração é automática; sai do texto)` };
      return { rotulo: `${s.parte === "titulo" ? "Título" : "Fonte"} ${NOME_DA_ILUSTRACAO(s)}`, texto: s.texto };
    case "tituloDoTrabalho":
      return { rotulo: "Título do trabalho (vai para os Dados e sai do texto)", texto: s.texto };
    case "abertura":
      return { rotulo: NOME_NA_ABERTURA[s.bloco.tipo] ?? "Texto da Abertura (vai para a Abertura)", texto: s.texto };
    case "tirar":
      return { rotulo: `${s.rotulo} (saem do texto)`, texto: s.texto };
    case "ignorar":
      return { rotulo: "Ignorar o começo do arquivo (a capa e as primeiras páginas) até" };
    case "citacoes": {
      const obras = s.referencias.map((r) => {
        const resumo = resumoDaReferencia(r);
        return `${resumo.autores} (${resumo.ano}), ${resumo.titulo}`;
      });
      const escritos = [...new Set(s.ocorrencias.map((o) => o.escrito))];
      const n = s.ocorrencias.length;
      return {
        rotulo: `${n === 1 ? "Citação ligada" : `${n} citações ligadas`} a ${obras.join("; ")}${s.daBiblioteca ? " (da biblioteca)" : ""}`,
        detalhes: escritos.map((e) => `“${e}”`),
      };
    }
  }
}
