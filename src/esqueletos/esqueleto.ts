// Os esqueletos de texto (etapa 16d, ideia 11 da decisão 37): as seções de um tipo de trabalho, cada uma com
// uma linha de orientação. É separado do modelo de formatação: não muda o PDF nem o Word, e serve em
// qualquer modelo (ABNT, APA, Vancouver, os da pessoa).
//
// Um esqueleto é um arquivo de texto, que abre no Bloco de Notas. Os que vêm no Apud ficam em
// modelos/esqueletos/*.txt; os da pessoa, na pasta dos modelos dela, como .apudesqueleto. O jeito de escrever
// é o mesmo nos dois:
//
//   esqueleto: Estudo de caso
//   descrição: Para contar e analisar um caso, do jeito da Psicologia e da Saúde.
//   ordem: 1
//
//   # Introdução
//   > Apresente o caso, por que ele merece ser estudado e o que o texto vai mostrar.
//
//   ## Objetivos
//   > Diga o que você quer mostrar com o caso, em uma ou duas frases.
//
//   @referências
//
// - "# " a "##### " (de um a cinco): o título da seção, com o nível;
// - "> ": a orientação da seção de cima, uma frase só;
// - "@referências": a lista de referências do trabalho (entra só se o trabalho ainda não tem uma);
// - "//": comentário de quem escreveu o arquivo (o Apud ignora a linha);
// - "versão do arquivo": só nos arquivos da pessoa; o Apud avisa quando o arquivo vem de uma versão mais nova.

import type { Bloco, NivelDeTitulo, Titulo } from "../documento/modelo";

/** A versão do arquivo de esqueleto da pessoa (.apudesqueleto). */
export const VERSAO_DO_ARQUIVO_DE_ESQUELETO = 1;

/** A extensão do arquivo de esqueleto da pessoa. */
export const EXTENSAO_DO_ESQUELETO = ".apudesqueleto";

export interface SecaoDoEsqueleto {
  tipo: "secao";
  nivel: NivelDeTitulo;
  titulo: string;
  /** A orientação da seção: uma frase curta, que o editor mostra em cinza enquanto a seção está vazia. */
  dica?: string;
}

/** A lista de referências do trabalho (um bloco do texto). */
export interface ReferenciasDoEsqueleto {
  tipo: "referencias";
}

export type ItemDoEsqueleto = SecaoDoEsqueleto | ReferenciasDoEsqueleto;

export interface Esqueleto {
  nome: string;
  /** Uma frase que diz para que serve (aparece na escolha). */
  descricao?: string;
  /** Só nos que vêm no Apud: a posição na lista. */
  ordem?: number;
  itens: ItemDoEsqueleto[];
}

/** Um esqueleto que a pessoa pode escolher, do Apud ou dela. */
export interface EsqueletoDisponivel {
  /** "apud:artigo" (o arquivo do Apud) ou "pessoa:Meu artigo.apudesqueleto" (o arquivo da pessoa). */
  id: string;
  esqueleto: Esqueleto;
  daPessoa: boolean;
  /** O nome do arquivo na pasta, só nos da pessoa (é por ele que se apaga). */
  arquivo?: string;
}

export type ResultadoDaLeitura = { ok: true; esqueleto: Esqueleto } | { ok: false; erros: string[] };

const um = (texto: string) => texto.replace(/\s+/g, " ").trim();

/**
 * Lê o texto de um esqueleto. Cada problema volta com o número da linha, em português; nada é aceito pela
 * metade (um arquivo com erro não vira um esqueleto torto).
 */
export function lerEsqueleto(texto: string): ResultadoDaLeitura {
  const erros: string[] = [];
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/);
  let nome = "";
  let descricao: string | undefined;
  let ordem: number | undefined;
  const itens: ItemDoEsqueleto[] = [];
  const erro = (n: number, frase: string) => erros.push(`Linha ${n}: ${frase}`);

  linhas.forEach((bruta, i) => {
    const n = i + 1;
    const linha = bruta.trim();
    if (!linha || linha.startsWith("//")) return;
    const titulo = /^(#+)(?:\s+(.*))?$/.exec(linha);
    if (titulo) {
      if (titulo[1].length > 5) return erro(n, "os títulos vão do nível 1 ao 5 (de “#” a “#####”).");
      const t = um(titulo[2] ?? "");
      if (!t) return erro(n, "o título da seção está vazio.");
      itens.push({ tipo: "secao", nivel: titulo[1].length as NivelDeTitulo, titulo: t });
      return;
    }
    if (linha.startsWith(">")) {
      const d = um(linha.slice(1));
      const ultimo = itens.at(-1);
      if (!d) return erro(n, "a orientação está vazia.");
      if (ultimo?.tipo !== "secao") return erro(n, "a orientação (“> …”) vem logo depois do título da seção.");
      if (ultimo.dica) return erro(n, "cada seção tem uma orientação só.");
      ultimo.dica = d;
      return;
    }
    if (/^@refer[êe]ncias\s*$/i.test(linha)) {
      if (!itens.some((x) => x.tipo === "referencias")) itens.push({ tipo: "referencias" });
      return;
    }
    const campo = /^([^:]+):\s*(.*)$/.exec(linha);
    if (campo) {
      const chave = um(campo[1]).toLowerCase();
      const valor = um(campo[2]);
      if (itens.length) return erro(n, `“${um(campo[1])}:” vem antes das seções, no alto do arquivo.`);
      if (chave === "esqueleto") nome = valor;
      else if (chave === "descrição" || chave === "descricao") descricao = valor || undefined;
      else if (chave === "ordem") {
        if (!/^\d+$/.test(valor)) return erro(n, "“ordem” é um número, como 1.");
        ordem = Number(valor);
      } else if (chave === "versão do arquivo" || chave === "versao do arquivo") {
        if (!/^\d+$/.test(valor)) return erro(n, "“versão do arquivo” é um número, como 1.");
        if (Number(valor) > VERSAO_DO_ARQUIVO_DE_ESQUELETO) erros.push(`Este esqueleto vem de uma versão mais nova do Apud (versão ${valor} do arquivo; este Apud lê até a ${VERSAO_DO_ARQUIVO_DE_ESQUELETO}).`);
      } else erro(n, `não conheço “${um(campo[1])}:”. Os campos são esqueleto, descrição e ordem.`);
      return;
    }
    erro(n, "não entendi. Um título começa com “#”, uma orientação com “>” e a lista de referências é “@referências”.");
  });

  if (!nome) erros.push("Falta o nome do esqueleto (a linha “esqueleto: …” no alto do arquivo).");
  if (!itens.some((x) => x.tipo === "secao")) erros.push("O esqueleto não tem nenhuma seção (uma linha “# Título”).");
  if (erros.length) return { ok: false, erros };
  return { ok: true, esqueleto: { nome, ...(descricao ? { descricao } : {}), ...(ordem !== undefined ? { ordem } : {}), itens } };
}

/** O texto de um esqueleto, no jeito que a leitura entende (o arquivo da pessoa leva a versão do arquivo). */
export function escreverEsqueleto(e: Esqueleto, opcoes: { daPessoa?: boolean } = {}): string {
  const linhas = [`esqueleto: ${um(e.nome)}`];
  if (e.descricao) linhas.push(`descrição: ${um(e.descricao)}`);
  if (e.ordem !== undefined) linhas.push(`ordem: ${e.ordem}`);
  if (opcoes.daPessoa) linhas.push(`versão do arquivo: ${VERSAO_DO_ARQUIVO_DE_ESQUELETO}`);
  for (const item of e.itens) {
    linhas.push("");
    if (item.tipo === "referencias") linhas.push("@referências");
    else {
      linhas.push(`${"#".repeat(item.nivel)} ${um(item.titulo)}`);
      if (item.dica) linhas.push(`> ${um(item.dica)}`);
    }
  }
  return `${linhas.join("\n")}\n`;
}

/**
 * Os blocos que o esqueleto põe no texto: cada seção é um título de verdade (a pessoa muda ou apaga) e um
 * parágrafo vazio embaixo, onde a orientação aparece. Com `semReferencias`, a lista de referências não
 * entra (o trabalho já tem uma: o trabalho tem uma lista só). O último bloco é sempre um parágrafo.
 */
export function blocosDoEsqueleto(e: Esqueleto, opcoes: { semReferencias?: boolean } = {}): Bloco[] {
  const blocos: Bloco[] = [];
  for (const item of e.itens) {
    if (item.tipo === "referencias") {
      if (!opcoes.semReferencias) blocos.push({ tipo: "referencias" });
      continue;
    }
    blocos.push({ tipo: "titulo", nivel: item.nivel, trechos: [{ texto: item.titulo }], ...(item.dica ? { dica: item.dica } : {}) });
    blocos.push({ tipo: "paragrafo", trechos: [] });
  }
  // O texto não termina na lista de referências: sobra um parágrafo para a pessoa escrever.
  if (blocos.length && blocos[blocos.length - 1].tipo !== "paragrafo") blocos.push({ tipo: "paragrafo", trechos: [] });
  return blocos;
}

/** O texto simples de um título (sem as marcas, as notas e as citações dentro dele). */
export function textoDoTitulo(t: Titulo): string {
  return um(t.trechos.map((x) => ("texto" in x ? x.texto : "")).join(""));
}

/** Os blocos que fecham uma seção: o próximo título, a lista de referências e as partes depois do texto. */
const FECHAM_A_SECAO = new Set<Bloco["tipo"]>(["titulo", "referencias", "apendice", "anexo", "glossario", "indice"]);

/** Um parágrafo sem nada escrito: é o que a seção vazia tem embaixo do título. */
const paragrafoVazio = (b: Bloco) => b.tipo === "paragrafo" && b.trechos.every((t) => "texto" in t && !t.texto.trim());

/**
 * "Salvar como esqueleto": os títulos do trabalho, com o nível, e a orientação das seções que ainda estão
 * vazias (um título seguido só de parágrafos vazios, até o próximo título). O texto não vai. A lista de
 * referências, se o trabalho tem uma, vai como “@referências”. Um título sem texto fica de fora.
 */
export function esqueletoDoTrabalho(blocos: Bloco[], nome: string): { esqueleto: Esqueleto } | { erro: string } {
  const itens: ItemDoEsqueleto[] = [];
  blocos.forEach((b, i) => {
    if (b.tipo === "referencias") {
      if (!itens.some((x) => x.tipo === "referencias")) itens.push({ tipo: "referencias" });
      return;
    }
    if (b.tipo !== "titulo") return;
    const titulo = textoDoTitulo(b);
    if (!titulo) return;
    let vazia = true;
    for (let j = i + 1; j < blocos.length && !FECHAM_A_SECAO.has(blocos[j].tipo); j++) if (!paragrafoVazio(blocos[j])) vazia = false;
    itens.push({ tipo: "secao", nivel: b.nivel, titulo, ...(vazia && b.dica ? { dica: b.dica } : {}) });
  });
  if (!itens.some((x) => x.tipo === "secao")) return { erro: "O trabalho ainda não tem nenhum título. Escreva os títulos das seções e salve de novo." };
  return { esqueleto: { nome: um(nome), itens } };
}
