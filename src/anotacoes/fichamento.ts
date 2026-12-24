// "Criar fichamento…" (R15f): um trabalho novo com o que já se anotou de uma obra, nas seções que o tipo Fichamento tem. Os trechos
// entram pelo caminho do "Usar no texto" (usar.ts e citacoes/trecho.ts), já citados na norma escolhida. "Ideia central" e "Resumo"
// ficam vazias: isso é a pessoa que escreve. As anotações não mudam, e o trabalho não fica ligado a elas.

import type { Trabalho } from "../arquivos/formato";
import { obraDaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import { citacaoDoTrecho, trechoNoTexto } from "../citacoes/trecho";
import { comTexto, textoDe } from "../documento/lista";
import { ehTexto, type Bloco, type ItemDeLista, type Localizador, type Trecho } from "../documento/modelo";
import { paraOTrabalhoDasTrazidas } from "../trazer/biblioteca";
import type { ConteudoDoBloco, ObraDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "./modelo";
import { semLetra } from "./mudancas";
import { comAno, letrasDe, nomesDasObras, paginaNaTela } from "./tela/lista";
import { textoNoTrabalho, trechoParaUsar } from "./usar";

const REFERENCIA = "Referência da obra";
const CITACOES = "Citações para guardar";
const COMENTARIOS = "Comentários";

/** Os parágrafos de um texto, cada um com as marcas que um trabalho tem. */
function paragrafos(t: TextoDaAnotacao): Trecho[][] {
  const saida: TextoDaAnotacao[] = [[]];
  for (const x of t)
    x.texto.split("\n").forEach((linha, i) => {
      if (i) saida.push([]);
      if (linha) saida[saida.length - 1].push({ ...x, texto: linha });
    });
  return saida.filter((p) => !semLetra(p)).map(textoNoTrabalho);
}
const numaLinha = (t: TextoDaAnotacao): Trecho[] => textoNoTrabalho(t.map((x) => ({ ...x, texto: x.texto.replace(/\s*\n\s*/g, " ") })));

/** "a p. 32", "as p. 31-32", "o cap. 3". */
function artigoDoLugar(l: Localizador): string {
  const lugar = paginaNaTela(l);
  if (l.tipo === "pagina") return `${/^\d+\s*[-–,]/.test(l.valor) ? "as" : "a"} ${lugar}`;
  const feminino = /^(f|fl|fls|folha|folhas|al|al[íi]nea|cl|cl[áa]usula|se[cç]|se[cç][ãa]o|l|ln|linha|linhas|posi[cç][ãa]o|nota|fig|figura|tab|tabela|estrofe|cena)\.?$/i.test(l.rotulo);
  return `${feminino ? "a" : "o"} ${lugar}`;
}

/** Longe do trecho, o comentário diz a que se refere: a página, a obra (se é de outra) e, sem a página, o começo do trecho. */
function sobreOQue(c: Extract<ConteudoDoBloco, { tipo: "citacao" }>, deOutra: string | null): string {
  const comeco = letrasDe(c.trecho).replace(/\s+/g, " ").trim();
  const palavras = comeco.split(" ");
  const sobre = c.localizador ? artigoDoLugar(c.localizador) : comeco ? `“${palavras.length > 6 ? `${palavras.slice(0, 6).join(" ").replace(/[.,;:]$/, "")}…` : comeco}”` : "";
  if (!sobre) return deOutra ? `Sobre ${deOutra}: ` : "";
  return `Sobre ${sobre}${deOutra ? `, de ${deOutra}` : ""}: `;
}

/** O que a página dá para cada seção, com os códigos das obras no trabalho. */
function secoesDaPagina(pagina: PaginaDeAnotacoes | null, obra: string, noTrabalho: (o: ObraDaAnotacao) => string | undefined, chamar: (o: ObraDaAnotacao) => string, trabalho: Trabalho): Record<string, Bloco[]> {
  const citacoes: Bloco[] = [];
  const comentarios: Bloco[] = [];
  /** A lista que ainda recebe itens. */
  let lista = null as Extract<Bloco, { tipo: "lista" }> | null;
  for (const b of pagina?.blocos ?? []) {
    if (b.tipo === "divisoria") {
      lista = null;
      continue;
    }
    const c: ConteudoDoBloco = b.tipo === "aparece" ? b.copia : b;
    if (c.tipo === "item" || c.tipo === "item-numerado") {
      const [trechos, ...mais] = paragrafos(c.texto);
      if (!trechos) continue;
      const item: ItemDeLista = { trechos, ...(mais.length ? { maisParagrafos: mais } : {}) };
      const sequencia = c.tipo === "item-numerado";
      if (lista?.sequencia === sequencia) lista.itens.push(item);
      else comentarios.push((lista = { tipo: "lista", sequencia, itens: [item] }));
      continue;
    }
    lista = null;
    if (c.tipo === "tarefa") continue;
    if (c.tipo === "titulo" || c.tipo === "subtitulo") {
      // Um nível abaixo da seção.
      if (!semLetra(c.texto)) comentarios.push({ tipo: "titulo", nivel: c.tipo === "titulo" ? 2 : 3, trechos: numaLinha(c.texto) });
      continue;
    }
    if (c.tipo !== "citacao") {
      comentarios.push(...paragrafos(c.texto).map((trechos): Bloco => ({ tipo: "paragrafo", trechos })));
      continue;
    }
    const deOutra = b.obra && noTrabalho(b.obra) !== obra ? b.obra : null;
    const daObra = deOutra ? noTrabalho(deOutra) : obra;
    const usado = trechoParaUsar(c, daObra ?? "", { noTrabalho: (codigo) => trabalho.documento.referencias.find((r) => r.id === noTrabalho({ codigo, nome: { autores: "", ano: "", titulo: "" } })) });
    const forma = trechoNoTexto(usado.texto, trabalho.modelo);
    if (forma) {
      // A obra que saiu da Biblioteca não tem como ser citada: o trecho entra com o nome guardado dela.
      const citacao: Trecho = daObra ? { citacao: citacaoDoTrecho(usado, usado.texto) } : { texto: `(${[chamar(deOutra!), paginaNaTela(c.localizador)].filter(Boolean).join(", ")})` };
      const comCitacao = forma.paragrafos.map((p, i): Trecho[] => (i === forma.paragrafos.length - 1 ? [...p, { texto: " " }, citacao] : p));
      // Na frase, o ponto vem depois da citação, e aqui ela é a frase inteira.
      citacoes.push(forma.longo ? { tipo: "citacaoLonga", paragrafos: comCitacao } : { tipo: "paragrafo", trechos: [...comCitacao[0], { texto: "." }] });
    }
    const [primeiro, ...outros] = paragrafos(c.comentario ?? []);
    if (!primeiro) continue;
    const sobre = sobreOQue(c, deOutra ? chamar(deOutra) : null);
    comentarios.push({ tipo: "paragrafo", trechos: [...(sobre ? [{ texto: sobre }] : []), ...primeiro] }, ...outros.map((trechos): Bloco => ({ tipo: "paragrafo", trechos })));
  }
  return { [REFERENCIA]: [{ tipo: "referenciaDaObra", obra }], [CITACOES]: citacoes, [COMENTARIOS]: comentarios };
}

const vazio = (b: Bloco | undefined) => b?.tipo === "paragrafo" && !b.trechos.some((t) => !ehTexto(t) || t.texto.trim());

/**
 * O trabalho novo com as anotações nas seções. Numa em que o tipo não tem a seção, ela entra no fim do texto (antes da lista de
 * referências, se ele a tem), com o nome dela.
 */
export function comAsAnotacoes(trabalho: Trabalho, codigo: string, pagina: PaginaDeAnotacoes | null, b: Biblioteca): Trabalho {
  const citadas = [codigo, ...(pagina?.blocos ?? []).flatMap((x) => (x.tipo !== "divisoria" && x.obra ? [x.obra.codigo] : []))];
  const daBiblioteca = [...new Set(citadas)].flatMap((c) => obraDaBiblioteca(b, c) ?? []);
  const referencias = [...trabalho.documento.referencias, ...paraOTrabalhoDasTrazidas(daBiblioteca, trabalho.documento.referencias)];
  const noTrabalho = (o: ObraDaAnotacao) => {
    const la = obraDaBiblioteca(b, o.codigo);
    return la && referencias.find((r) => r.biblioteca?.codigo === la.codigo)?.id;
  };
  const obra = noTrabalho({ codigo, nome: { autores: "", ano: "", titulo: "" } });
  if (!obra) return trabalho;
  const chamar = nomesDasObras(b);
  const comObras: Trabalho = { ...trabalho, documento: { ...trabalho.documento, referencias } };
  const texto = [...textoDe(comObras.documento)];
  for (const [nome, blocos] of Object.entries(secoesDaPagina(pagina, obra, noTrabalho, (o) => comAno(chamar(o)), comObras))) {
    if (!blocos.length) continue;
    const i = texto.findIndex((x) => x.tipo === "titulo" && !x.doTrabalho && x.trechos.map((t) => (ehTexto(t) ? t.texto : "")).join("") === nome);
    if (i >= 0) {
      texto.splice(i + 1, vazio(texto[i + 1]) ? 1 : 0, ...blocos);
      continue;
    }
    const lista = texto.findIndex((x) => x.tipo === "referencias");
    let fim = lista >= 0 ? lista : texto.length;
    // Uma linha em branco no fim, sem seção antes dela, dá o lugar.
    const antes = texto[fim - 1];
    const sobra = vazio(antes) && texto[fim - 2]?.tipo !== "titulo" ? 1 : 0;
    fim -= sobra;
    texto.splice(fim, sobra, { tipo: "titulo", nivel: 1, trechos: [{ texto: nome }] }, ...blocos);
  }
  if (texto.at(-1)?.tipo !== "paragrafo") texto.push({ tipo: "paragrafo", trechos: [] });
  return { ...comObras, documento: comTexto(comObras.documento, texto) };
}
