// "O que mudou" (R18c): toda configuração do trabalho diferente do modelo, fora da norma ou só ajustada, uma vez cada. A conta é
// uma só: a da lista de "O que mudou" e a dos números ao lado dos assuntos. Sai das linhas da janela (na ordem da tela, para
// "Ir à configuração" levar à primeira) e das Escolhas do autor; o que o trabalho guarda e a janela não mostra (uma folha da
// Abertura que não está mais ligada) entra também. Funções puras, sem tela.

import { linhasNaTela } from "../editor/painel-controles";
import { elementoPeloId, propriedade } from "../modelos/elementos";
import { destinoDaEscolha } from "../modelos/ajustes";
import { soANorma } from "../modelos/excecoes";
import { foraDaNormaNasEscolhas } from "../modelos/fora-da-norma";
import { valorEfetivo } from "../modelos/herdar";
import type { LinhaDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { textoNaTela } from "../modelos/valores";
import { normalizar } from "../perfis/texto";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import { CHAVE_DO_COMO_CITAR } from "../referencias/como-citar";
import {
  ASSUNTOS_COM_LINHAS,
  assuntoDaEscolha,
  assuntoDoElemento,
  escolhaMudou,
  escolhasComuns,
  escolhasDeReferencias,
  escolhasDoResto,
  linhaMudou,
  type AssuntoComLinhas,
  type AssuntoDasConfiguracoes,
  type ConteudoDoResto,
  type FolhaDaLista,
  type GrupoLido,
} from "./configuracoes-assuntos";
import { comInicialMaiuscula } from "../referencias/escolhas";

/** O que "Voltar ao modelo" faz numa mudança do trabalho todo. */
export type VoltaDaMudanca = { tipo: "linha"; elemento: string; propriedade: string; valorDoModelo: string } | { tipo: "escolha"; escolha: EscolhaDoAutor };

export interface Mudanca {
  /** "elemento/propriedade" ou "escolha/chave": é por ela que a página acha a linha. */
  chave: string;
  assunto: AssuntoComLinhas;
  /** A página em que "Ir à configuração" abre (uma folha da Abertura tem a dela). */
  pagina: AssuntoDasConfiguracoes;
  /** A linha está em "Todas as configurações de…", que precisa abrir. */
  noResto: boolean;
  /** As folhas da Abertura em que a linha aparece. */
  folhas: FolhaDaLista[];
  /** Parte do título do cartão ("número da página"), quando a mudança é dela. */
  parte?: string;
  rotulo: string;
  /** O valor do modelo e o do trabalho, como a pessoa os lê. */
  pedido: string;
  valor: string;
  /** A norma, ou "ajustável" quando ela não fixa o valor. */
  origem: string;
  volta: VoltaDaMudanca;
}

/** A chave de uma linha do painel: onde o valor está guardado, e a propriedade (ou o par, quando é pelo atalho). */
export const chaveDaLinha = (l: LinhaDoPainel, elemento: string) => `${l.onde ?? elemento}/${normalizar(l.atalho ?? l.propriedade)}`;
export const chaveDaEscolhaDoAutor = (e: EscolhaDoAutor) => `escolha/${e.chave}`;

interface Achada {
  chave: string;
  assunto: AssuntoComLinhas;
  pagina: AssuntoDasConfiguracoes;
  noResto: boolean;
  linha?: { l: LinhaDoPainel; grupo: GrupoLido; rotulo: string };
  escolha?: EscolhaDoAutor;
}

/** O valor de um elemento e propriedade (ou par, "fonte e tamanho") no modelo. */
function textoNoModelo(m: ModeloResolvido, elemento: string, nome: string): string | undefined {
  return m.atalhos.get(elemento)?.get(nome)?.texto ?? valorEfetivo(m, elemento, nome)?.texto;
}

/** As linhas e as escolhas da janela, na ordem da tela: o que está à vista antes do que está recolhido. */
function naOrdemDaTela(lido: Record<AssuntoComLinhas, GrupoLido[]>, escolhas: readonly EscolhaDoAutor[], doResto: ConteudoDoResto | undefined): Achada[] {
  const saida: Achada[] = [];
  const linhas = (grupos: readonly GrupoLido[], assunto: AssuntoComLinhas, pagina: AssuntoDasConfiguracoes, noResto: boolean) => {
    for (const grupo of grupos) {
      for (const t of linhasNaTela(grupo.linhas)) {
        if (linhaMudou(t.linha)) saida.push({ chave: chaveDaLinha(t.linha, grupo.secao.elemento), assunto, pagina, noResto, linha: { l: t.linha, grupo, rotulo: t.rotulo } });
      }
    }
  };
  const daEscolha = (lista: readonly EscolhaDoAutor[], assunto: AssuntoComLinhas, noResto: boolean) => {
    for (const e of lista) if (escolhaMudou(e) && assuntoDaEscolha(e) === assunto) saida.push({ chave: chaveDaEscolhaDoAutor(e), assunto, pagina: assunto, noResto, escolha: e });
  };
  for (const assunto of ASSUNTOS_COM_LINHAS) {
    daEscolha([...escolhasComuns(escolhas), ...escolhasDeReferencias(escolhas)], assunto, false);
    linhas(lido[assunto], assunto, assunto, false);
    if (assunto === "abertura") for (const folha of doResto?.folhas ?? []) linhas(folha.grupos, assunto, folha.id, false);
    daEscolha(escolhasDoResto(escolhas), assunto, true);
    linhas(doResto?.resto[assunto] ?? [], assunto, assunto, true);
  }
  return saida;
}

const NUMERO_DA_PAGINA = "pagina.numero";

/** Os algarismos mostrados como se escrevem, o desenho aprovado: "1, 2, 3 → i, ii, iii". */
const EXEMPLO_DOS_ALGARISMOS: Record<string, string> = { "arábicos": "1, 2, 3", "romanos minúsculos": "i, ii, iii", "romanos maiúsculos": "I, II, III" };
const comoSeLe = (nome: string, valor: string) => (nome === "algarismos" ? (EXEMPLO_DOS_ALGARISMOS[valor] ?? textoNaTela(nome, valor)) : textoNaTela(nome, valor));

/** Toda configuração do trabalho diferente do modelo, uma vez cada, na ordem da tela. */
export function mudancasDoTrabalho(
  base: ModeloResolvido,
  modelo: ModeloResolvido,
  ajustes: Readonly<Record<string, string>>,
  lido: Record<AssuntoComLinhas, GrupoLido[]>,
  escolhas: readonly EscolhaDoAutor[],
  doResto?: ConteudoDoResto,
): Mudanca[] {
  const fora = foraDaNormaNasEscolhas(base, modelo);
  const origemDe = (elemento: string, nome: string) => {
    const f = fora.find((x) => x.elemento === elemento && normalizar(x.propriedade) === normalizar(nome));
    return f ? soANorma(f.origem) : "ajustável";
  };
  const folhasDe = (chave: string): FolhaDaLista[] => (doResto?.folhas ?? []).filter((f) => f.grupos.some((g) => g.linhas.some((l) => chaveDaLinha(l, g.secao.elemento) === chave))).map((f) => f.id);
  const vistas = new Set<string>();
  const saida: Mudanca[] = [];
  // O que o trabalho escreve. Uma linha que só segue outra (o texto da APA em "Fonte e tamanho", as palavras-chave no recuo do
  // Texto) difere do modelo sem ter nada escrito nela: a mudança é a do lugar em que está escrita.
  const escritas = new Set(
    Object.keys(ajustes).flatMap((chave) => {
      const d = destinoDaEscolha(chave);
      return d ? [`${d.elemento}/${normalizar(d.propriedade)}`] : [];
    }),
  );

  /** A mudança de um elemento e propriedade; nada quando o valor é o do modelo (o "Iguais" com o de cima mudado, R17e). */
  const deValor = (chave: string, elemento: string, nome: string, assunto: AssuntoComLinhas, pagina: AssuntoDasConfiguracoes, noResto: boolean, rotulo: string, parte?: string) => {
    const antes = textoNoModelo(base, elemento, nome);
    const agora = textoNoModelo(modelo, elemento, nome);
    if (antes === undefined || agora === undefined || normalizar(antes) === normalizar(agora)) return;
    saida.push({
      chave,
      assunto,
      pagina,
      noResto,
      folhas: folhasDe(chave),
      ...(parte ? { parte } : {}),
      rotulo,
      pedido: comoSeLe(nome, antes),
      valor: comoSeLe(nome, agora),
      origem: origemDe(elemento, nome),
      volta: { tipo: "linha", elemento, propriedade: nome, valorDoModelo: antes },
    });
  };

  for (const a of naOrdemDaTela(lido, escolhas, doResto)) {
    if (vistas.has(a.chave) || (a.linha && !escritas.has(a.chave))) continue;
    vistas.add(a.chave);
    if (a.escolha) {
      const e = a.escolha;
      const texto = (v: string) => e.rotulos?.[v] ?? comInicialMaiuscula(v);
      saida.push({ chave: a.chave, assunto: a.assunto, pagina: a.pagina, noResto: a.noResto, folhas: [], rotulo: e.nome, pedido: texto(e.padrao), valor: texto(e.atual), origem: "ajustável", volta: { tipo: "escolha", escolha: e } });
      continue;
    }
    const { l, grupo, rotulo } = a.linha!;
    const elemento = l.onde ?? grupo.secao.elemento;
    // Os algarismos e a contagem são de "Antes do texto" e "No texto": o nome da parte diz mais.
    const daParte = elemento.startsWith(`${NUMERO_DA_PAGINA}.`) ? grupo.secao.nome : "";
    deValor(a.chave, elemento, l.atalho ?? l.propriedade, a.assunto, a.pagina, a.noResto, daParte || rotulo, elemento.startsWith(NUMERO_DA_PAGINA) ? "número da página" : undefined);
    // O nome do nível ou da folha, onde a mesma propriedade existe em vários.
    const nova = saida.at(-1);
    if (nova?.chave === a.chave && (a.assunto === "titulos" || a.assunto === "abertura")) {
      const dono = elemento === grupo.secao.elemento ? (grupo.titulo ?? "") : (elementoPeloId(elemento)?.nome ?? "");
      if (dono) nova.rotulo = `${dono} · ${nova.rotulo}`;
    }
  }

  // O que o trabalho guarda e a janela não mostra (as Escolhas do autor já contaram as delas).
  const dasEscolhas = new Set(escolhas.map((e) => normalizar(e.chave)));
  if (escolhas.some((e) => e.chave === CHAVE_DO_COMO_CITAR)) {
    dasEscolhas.add(normalizar("estilo csl"));
    dasEscolhas.add(normalizar("sistema de chamada"));
  }
  for (const chave of Object.keys(ajustes)) {
    const d = !dasEscolhas.has(normalizar(chave)) ? destinoDaEscolha(chave) : undefined;
    if (!d || d.elemento === "citacoes") continue;
    const k = `${d.elemento}/${d.propriedade}`;
    if (vistas.has(k)) continue;
    vistas.add(k);
    const nome = propriedade(d.elemento, d.propriedade)?.nome ?? d.propriedade;
    const assunto = assuntoDoElemento(d.elemento);
    deValor(k, d.elemento, nome, assunto, assunto, false, `${elementoPeloId(d.elemento)?.nome ?? d.elemento} · ${comInicialMaiuscula(nome)}`);
  }
  return saida;
}

/** Quantas mudanças cada assunto (e cada folha da Abertura) tem: o número em cinza ao lado dele. */
export function mudancasPorAssunto(mudancas: readonly Mudanca[]): Map<AssuntoDasConfiguracoes, number> {
  const saida = new Map<AssuntoDasConfiguracoes, number>();
  const somar = (a: AssuntoDasConfiguracoes) => saida.set(a, (saida.get(a) ?? 0) + 1);
  for (const m of mudancas) {
    somar(m.assunto);
    for (const f of m.folhas) somar(f);
  }
  return saida;
}
