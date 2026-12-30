// O trabalho de teste do Apud: um TCC em ABNT com todos os elementos que o
// Apud tem, para testar cada etapa no programa (pedido do Francisco, 24/11/2026).
//
//   npm run trabalho-de-teste
//
// Grava testes/trabalho-de-teste/saida/Trabalho de teste do Apud.apud, que se
// abre no Apud (no Windows: copie para Documentos\Apud). O texto está em
// testes/trabalho-de-teste/trabalho.md; as obras são as do documento de prova.
// Quando o formato do .apud ou os modelos mudarem, rode de novo.
//
// Desde a 3c-2b, a capa tem a logo de uma universidade fictícia
// (logo-universidade.png, no alto do Topo); a folha de rosto não tem, para
// testar o "+ Logo" que usa a mesma imagem sem abrir a janela de arquivo.
//
// Desde a 3d, uma lista, a tabela curta e uma nota têm "só este".
//
// Desde a 3f, as duas tabelas juntam células, alinham os números à direita e
// têm fio embaixo de algumas linhas.
//
// Desde a 3g, referências cruzadas, a lista de ilustrações e a de tabelas, o
// glossário, dois apêndices e um anexo (o .apud está na versão 12).
//
// Desde a 3j, a errata (com a referência do trabalho e três correções), a
// folha de aprovação (com a data e a banca: a orientadora, uma coorientadora e
// um membro externo) e as listas de abreviaturas e siglas e de símbolos (o
// .apud está na versão 14).
//
// Desde a 3k-1a (.apud na versão 15), o trabalho tem as escolhas "figuras e
// tabelas por capítulo" e "romanos antes do texto, o texto recomeçando em 1".
//
// Desde a 3k-1b (.apud na versão 16), a autora tem duas afiliações (o curso e
// o CAPS do estágio). Na ABNT, a capa e a folha de rosto não têm a peça da
// afiliação, e nada muda; ao trocar para APA, a página de título mostra as
// duas, uma por linha, sem números (uma autora só).
//
// Desde a 3l-1 (.apud na versão 17), um Quadro feito como tabela (texto em
// duas colunas de 30% e 70% da largura do texto, com todos os fios), contado
// como Quadro junto com o quadro feito como imagem, e a tabela longa com a
// largura de cada coluna (a tabela fica com 85% da largura do texto).

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { escreverArquivo, lerArquivo, type Trabalho } from "../src/arquivos/formato";
import { FAIXAS, type Bloco, type Marca, type Referencia, type Trecho } from "../src/documento/modelo";
import { conferirExcecoes, ELEMENTO_DA_NOTA, elementoDoBloco } from "../src/modelos/excecoes";
import { carregarModelo, comoNaNorma, documentoDoTexto, imagemDoDisco, PASTA_PROVA, PASTA_TESTES } from "./prova-lib";

export const PASTA_DO_TRABALHO = join(PASTA_TESTES, "trabalho-de-teste");
export const NOME_DO_TRABALHO = "Trabalho de teste do Apud";

/** **negrito**, *itálico* e ^sobrescrito^ num trecho de texto viram trechos com marcas. */
function comMarcas(t: Trecho): Trecho[] {
  if (!("texto" in t)) return [t];
  const partes: Trecho[] = [];
  let resto = t.texto;
  const marca = /\*\*([^*]+)\*\*|\*([^*]+)\*|\^([^^\s]+)\^/;
  for (let m = resto.match(marca); m; m = resto.match(marca)) {
    if (m.index) partes.push({ ...t, texto: resto.slice(0, m.index) });
    const nova: Marca = m[1] ? "negrito" : m[2] ? "italico" : "sobrescrito";
    partes.push({ texto: m[1] ?? m[2] ?? m[3], marcas: [...new Set([...(t.marcas ?? []), nova])] });
    resto = resto.slice(m.index! + m[0].length);
  }
  if (resto) partes.push({ ...t, texto: resto });
  return partes;
}

/** "{só este: alinhamento = centralizado; entrelinha = simples}" no fim do texto vira exceções do bloco. */
function tirarExcecoes(b: Bloco): Bloco {
  if (b.tipo !== "paragrafo" && b.tipo !== "titulo" && b.tipo !== "citacaoLonga") return b;
  // Na citação longa (3m-1), o "{só este: ...}" fica no fim do último parágrafo.
  const trechosDoFim = b.tipo === "citacaoLonga" ? b.paragrafos[b.paragrafos.length - 1] : b.trechos;
  const ultimo = trechosDoFim[trechosDoFim.length - 1];
  const m = ultimo && "texto" in ultimo ? ultimo.texto.match(/\s*\{só este:([^}]*)\}\s*$/) : null;
  if (!m) return b;
  const pedidas = Object.fromEntries(m[1].split(";").map((p) => p.split("=").map((x) => x.trim()) as [string, string]));
  const elemento = elementoDoBloco(b)!;
  const c = conferirExcecoes(elemento, pedidas);
  if (!c.ok) throw new Error(`exceção errada em “${JSON.stringify(trechosDoFim[0])}”: ${c.erro}`);
  const texto = (ultimo as { texto: string }).texto.slice(0, m.index);
  const trechos = [...trechosDoFim.slice(0, -1), ...(texto ? [{ ...ultimo, texto }] : [])];
  const excecoes = c.excecoes ? { excecoes: c.excecoes } : {};
  if (b.tipo === "citacaoLonga") return { ...b, paragrafos: [...b.paragrafos.slice(0, -1), trechos], ...excecoes };
  return { ...b, trechos, ...excecoes };
}

/** As exceções escritas "a = b; c = d", conferidas para o elemento. */
function lerPedidas(escrito: string, elemento: string, onde: string) {
  const pedidas = Object.fromEntries(escrito.split(";").map((p) => p.split("=").map((x) => x.trim()) as [string, string]));
  const c = conferirExcecoes(elemento, pedidas);
  if (!c.ok) throw new Error(`exceção errada em ${onde}: ${c.erro}`);
  return c.excecoes;
}

/** "{só esta: tamanho = 9 pt}" no fim do texto de uma nota de rodapé (etapa 3d). */
function notasComExcecoes(trechos: Trecho[]): Trecho[] {
  return trechos.map((t) => {
    if (!("nota" in t)) return t;
    const ultimo = t.nota.trechos[t.nota.trechos.length - 1];
    // O "{só esta: …}" vem escrito no fim do texto da nota (uma nota que termina em citação não tem).
    if (!ultimo || !("texto" in ultimo)) return t;
    const m = ultimo.texto.match(/\s*\{só esta:([^}]*)\}\s*$/);
    if (!m) return t;
    const excecoes = lerPedidas(m[1], ELEMENTO_DA_NOTA, "nota de rodapé");
    const texto = ultimo.texto.slice(0, m.index);
    return { nota: { trechos: [...t.nota.trechos.slice(0, -1), ...(texto ? [{ ...ultimo, texto }] : [])], ...(excecoes ? { excecoes } : {}) } };
  });
}

/** Um parágrafo "{só este acima: ...}" dá exceções ao bloco de cima (lista, figura, tabela) e some (etapa 3d). */
const SO_ESTE_ACIMA = /^\{só este acima:([^}]*)\}$/;

/**
 * A tabela de várias páginas: uma linha por semana do estágio. Desde a 3f, o
 * cabeçalho tem dois andares ("Atendimentos" sobre as duas contas), a coluna
 * "Mês" junta as semanas de cada mês, os números ficam à direita e há um fio
 * embaixo da última semana de cada mês.
 */
function tabelaLonga(): Bloco {
  const t = (texto: string) => [{ texto }];
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const linhas = [
    [t("Mês"), t("Semana"), t("Período"), t("Atendimentos"), []],
    [[], [], [], t("Acolhimentos"), t("Encaminhamentos")],
  ];
  const juncoes = [
    { linha: 0, coluna: 0, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 1, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 2, linhas: 2, colunas: 1 },
    { linha: 0, coluna: 3, linhas: 1, colunas: 2 },
  ];
  const alinhamentos: { linha: number; coluna: number; alinhamento: "à direita" }[] = [];
  const fios: number[] = [];
  let mesAnterior = -1;
  for (let s = 1; s <= 40; s++) {
    const inicio = new Date(Date.UTC(2026, 2, 2 + (s - 1) * 7));
    const fim = new Date(inicio.getTime() + 4 * 86400000);
    const data = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const mes = inicio.getUTCMonth();
    const l = linhas.length;
    if (mes !== mesAnterior) {
      if (mesAnterior >= 0) fios.push(l - 1);
      juncoes.push({ linha: l, coluna: 0, linhas: 1, colunas: 1 });
      mesAnterior = mes;
    } else juncoes[juncoes.length - 1].linhas++;
    // O nome do mês só na primeira semana dele; as outras ficam vazias, cobertas pela junção.
    const comecaOMes = juncoes[juncoes.length - 1].linha === l;
    linhas.push([comecaOMes ? t(MESES[mes]) : [], t(String(s)), t(`${data(inicio)} a ${data(fim)}`), t(String(6 + ((s * 7) % 9))), t(String(1 + ((s * 5) % 4)))]);
    alinhamentos.push({ linha: l, coluna: 3, alinhamento: "à direita" }, { linha: l, coluna: 4, alinhamento: "à direita" });
  }
  return {
    tipo: "tabela",
    id: "semanas",
    linhas,
    cabecalho: 2,
    // Um mês com uma semana só não junta nada.
    juncoes: juncoes.filter((j) => j.linhas * j.colunas > 1),
    alinhamentos,
    fios,
    // Desde a 3l-1: a largura de cada coluna, em % da largura do texto (a tabela fica com 85%).
    larguras: [15, 9, 21, 18, 22],
    titulo: t("Acolhimentos e encaminhamentos por semana de estágio"),
    fonte: t("Registro do serviço (2026)"),
  };
}

/** O documento do trabalho de teste. */
export function documentoDeTeste(): DocumentoDeAntes {
  const referencias = JSON.parse(readFileSync(join(PASTA_PROVA, "referencias.json"), "utf8")) as Referencia[];
  const { documento } = documentoDoTexto(readFileSync(join(PASTA_DO_TRABALHO, "trabalho.md"), "utf8"), referencias, PASTA_DO_TRABALHO);
  const { dados, abertura } = JSON.parse(readFileSync(join(PASTA_DO_TRABALHO, "abertura.json"), "utf8")) as Pick<DocumentoDeAntes, "dados" | "abertura">;
  const blocos: Bloco[] = [];
  for (const b of documento.blocos) {
    const sozinho = b.tipo === "paragrafo" && b.trechos.length === 1 && "texto" in b.trechos[0] ? b.trechos[0].texto.trim() : undefined;
    if (sozinho === "[[tabela longa]]") {
      blocos.push(tabelaLonga());
      continue;
    }
    const acima = sozinho?.match(SO_ESTE_ACIMA);
    if (acima) {
      const anterior = blocos[blocos.length - 1];
      const elemento = anterior && elementoDoBloco(anterior);
      if (!elemento || anterior.tipo === "quebra" || anterior.tipo === "paginaEmBranco" || anterior.tipo === "espaco" || anterior.tipo === "referencias" || anterior.tipo === "referenciaDaObra" || anterior.tipo === "equacao" || anterior.tipo === "enunciado") throw new Error("“só este acima” depois de um bloco que não aceita exceções");
      const excecoes = lerPedidas(acima[1], elemento, `“${anterior.tipo}”`);
      if (excecoes) anterior.excecoes = excecoes;
      continue;
    }
    const sem = tirarExcecoes(b);
    if (sem.tipo === "paragrafo" || sem.tipo === "titulo") blocos.push({ ...sem, trechos: notasComExcecoes(sem.trechos.flatMap(comMarcas)) });
    else if (sem.tipo === "lista") blocos.push({ ...sem, itens: sem.itens.map((i) => ({ ...i, trechos: i.trechos.flatMap(comMarcas) })) });
    else blocos.push(sem);
  }
  // A logo da capa (3c-2b) e a ficha catalográfica (3h): no abertura.json vem o nome do arquivo da imagem, que vira o código dela.
  const imagens = [...documento.imagens];
  const daPasta = (nome: string) => {
    const imagem = imagemDoDisco(join(PASTA_DO_TRABALHO, nome), nome);
    if (!imagens.some((i) => i.id === imagem.id)) imagens.push(imagem);
    return imagem.id;
  };
  for (const b of abertura.blocos) {
    if (b.tipo === "fichaCatalografica" && b.imagem) b.imagem = daPasta(b.imagem);
    if (!("faixas" in b) || !b.faixas) continue;
    for (const f of FAIXAS)
      for (const p of b.faixas[f]) {
        if (p.tipo !== "logo") continue;
        p.imagem = daPasta(p.imagem);
      }
  }
  return { ...documento, dados, abertura, blocos, imagens };
}

/**
 * O trabalho inteiro, com a cópia do modelo ABNT que vem no Apud. A Abertura
 * fica com o que a ABNT pede, como num TCC começado em ABNT: desde a paridade
 * entre as normas, a página de título (que o abertura.json também tem, para os
 * casos em APA) sairia no PDF. Ao trocar para APA, o Apud oferece pô-la.
 */
export function trabalhoDeTeste(): Trabalho {
  const modelo = carregarModelo("abnt.txt");
  return {
    nome: NOME_DO_TRABALHO,
    modelo,
    // Desde a 3k-1a: as figuras e tabelas numeradas por capítulo (Figura 2.1; A.1 nos apêndices) e a numeração em
    // partes (romanos antes do texto, que aparecem no sumário e nas listas; o texto recomeça em 1).
    ajustes: {
      ABNT: {
        "Ilustrações › numeração": "por capítulo",
        "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos",
        "Página › Número da página › No texto › contagem": "recomeça em 1",
      },
    },
    criadoEm: "2026-11-24T12:00:00.000Z",
    modificadoEm: "2026-11-24T12:00:00.000Z",
    documento: comoNaNorma(documentoDeTeste(), modelo),
  };
}

if (process.argv[1]?.endsWith("trabalho-de-teste.ts")) {
  const texto = escreverArquivo(trabalhoDeTeste());
  // Confere que o Apud abre o arquivo antes de gravar.
  const lido = lerArquivo(texto);
  if (!lido.ok) throw new Error(`o Apud não abriria o trabalho de teste: ${lido.erro}`);
  const saida = join(PASTA_DO_TRABALHO, "saida");
  mkdirSync(saida, { recursive: true });
  const arquivo = join(saida, `${NOME_DO_TRABALHO}.apud`);
  writeFileSync(arquivo, texto);
  const blocos = lido.trabalho.documento.blocos;
  console.log(`✓ ${arquivo}`);
  console.log(`  ${blocos.length} blocos, ${lido.trabalho.documento.referencias.length} obras, ${lido.trabalho.documento.imagens.length} imagens.`);
}
