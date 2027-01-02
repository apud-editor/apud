// O modelo dentro do arquivo .apud (decisão 4 da v2): cada trabalho leva uma
// cópia inteira do modelo, já somada (Em branco + ABNT + ...). Assim o trabalho
// abre igual mesmo que um dia o Em branco ou a ABNT mudem; a etapa 4 vai usar
// a cópia para avisar "o modelo mudou".
//
// A cópia é JSON legível: cada valor vai como texto ("1,25 cm"), com a origem,
// a situação, o comentário e o modelo de onde veio. Ao abrir, cada valor é
// lido de novo pelo tipo da propriedade: um valor estragado recusa o arquivo.
//
//   "modelo": {
//     "nome": "ABNT", "versao": "2025", "revisao": 10, ...,
//     "cadeia": [{ "nome": "Em branco", "revisao": 1, ... }, { "nome": "ABNT", ... }],
//     "valores": { "titulos.nivel1": { "destaque": { "valor": "maiúsculas, negrito",
//                  "origem": "NBR 6024:2012 ...", "situacao": "ajustável", "de": "ABNT" } } },
//     "atalhos": { "pagina": { "margens": { ... } } },
//     "estilos": [{ "nome": "revista-x.csl", "conteudo": "<?xml ..." }]
//   }
//
// "estilos" (desde a versão 22 do .apud, 4a-3) só aparece com um estilo CSL
// importado: o estilo da revista e, se ele for dependente, o pai, como vieram.
// O trabalho leva a cópia deles para abrir igual mesmo sem o modelo.
//
// "dadosDaInstituicao" (desde a versão 24, 4a-4) só aparece num modelo com os
// dados da instituição (decisão 5): a logo, inteira, e o nome, o curso e a
// cidade. O trabalho leva a logo para a capa sair igual mesmo sem o modelo:
//   "dadosDaInstituicao": { "instituicao": "Universidade X", "cidade": "Itajaí",
//                           "logo": { "id": "…", "formato": "png", "dados": "iVBOR…" } }
//
// "recusadas" (desde a versão 23, 4a-4) só aparece quando a pessoa recusou
// alguma mudança do modelo ("o modelo mudou", modelos/mudou.ts):
//   "recusadas": [ { "elemento": "referencias", "propriedade": "página nova",
//                    "valor": "menos em artigo", "situacao": "ajustável" },
//                  { "estilo": "revista-x.csl", "impressao": "c-1f3a9b0e7d2c4" },
//                  { "logo": "3f9a2c1d7b40e5a1" } ]   (desde a versão 24)

import { IDIOMAS_DO_APUD, PALAVRAS_DOS_IDIOMAS, PROPRIEDADES_DAS_DATAS } from "./palavras-dos-idiomas";
import type { Situacao } from "../perfis/tipos";
import { FORMATOS_DE_IMAGEM, type Imagem } from "../documento/modelo";
import { lerEstilosDoArquivo } from "../citacoes/estilo-importado";
import { REGRA_DA_FORMA } from "../citacoes/forma-da-lista";
import { MESMO_SOBRENOME, ORDEM_DAS_LETRAS, regraDeCitacao } from "./citacoes";
import { ELEMENTOS, NIVEIS_DO_SUMARIO, TABELAS_CURTAS, atalho, propriedade } from "./elementos";
import { deOndeVem, valorEfetivo } from "./herdar";
import { semEscolhaEmPar } from "./letra-e-tamanho";
import { COMO_NO_ESTILO } from "./valores";
import { IMAGENS_DO_MODELO } from "./tipos";
import type { DadosDaInstituicao, IdentificacaoDoModelo, ModeloResolvido, Recusada, ReferenciaAModelo, ValorNoModelo, ValoresPorElemento } from "./tipos";

type Json = Record<string, unknown>;

const objeto = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown): v is string => typeof v === "string";

export function situacaoParaArquivo(s: Situacao): unknown {
  if (s.tipo === "confirmada") return undefined;
  if (s.tipo === "ajustavel") return "ajustável";
  if (s.tipo === "desligada") return "desligada";
  return { escolha: s.opcoes };
}

export function situacaoDoArquivo(v: unknown): Situacao | null {
  if (v === undefined) return { tipo: "confirmada" };
  if (v === "ajustável") return { tipo: "ajustavel" };
  if (v === "desligada") return { tipo: "desligada" };
  if (objeto(v) && Array.isArray(v.escolha) && v.escolha.length >= 2 && v.escolha.every(texto)) return { tipo: "escolha", opcoes: [...v.escolha] };
  return null;
}

/** A referência a outro modelo (herda de, citações de), como vai para o arquivo: o código só quando há. */
function referenciaParaArquivo(r: ReferenciaAModelo): Json {
  return { ...(r.id ? { id: r.id } : {}), nome: r.nome, ...(r.versao ? { versao: r.versao } : {}), revisao: r.revisao };
}

function referenciaDoArquivo(h: unknown): ReferenciaAModelo | null {
  if (!objeto(h) || !texto(h.nome) || typeof h.revisao !== "number" || (h.versao !== undefined && !texto(h.versao)) || (h.id !== undefined && !texto(h.id))) return null;
  return { ...(h.id ? { id: h.id as string } : {}), nome: h.nome, ...(h.versao ? { versao: h.versao as string } : {}), revisao: h.revisao };
}

export function identificacaoParaArquivo(id: IdentificacaoDoModelo): Json {
  return {
    id: id.id,
    nome: id.nome,
    ...(id.versao ? { versao: id.versao } : {}),
    revisao: id.revisao,
    dataDaRevisao: id.dataDaRevisao,
    notaDaRevisao: id.notaDaRevisao,
    ...(id.herdaDe ? { herdaDe: referenciaParaArquivo(id.herdaDe) } : {}),
    ...(id.citacoesDe ? { citacoesDe: referenciaParaArquivo(id.citacoesDe) } : {}),
  };
}

export function identificacaoDoArquivo(v: unknown): IdentificacaoDoModelo | null {
  if (!objeto(v) || !texto(v.id) || !texto(v.nome) || typeof v.revisao !== "number" || !texto(v.dataDaRevisao) || !texto(v.notaDaRevisao)) return null;
  if (v.versao !== undefined && !texto(v.versao)) return null;
  const herdaDe = v.herdaDe === undefined ? undefined : referenciaDoArquivo(v.herdaDe);
  const citacoesDe = v.citacoesDe === undefined ? undefined : referenciaDoArquivo(v.citacoesDe);
  if (herdaDe === null || citacoesDe === null) return null;
  return {
    id: v.id,
    nome: v.nome,
    ...(v.versao ? { versao: v.versao as string } : {}),
    revisao: v.revisao,
    dataDaRevisao: v.dataDaRevisao,
    notaDaRevisao: v.notaDaRevisao,
    ...(herdaDe ? { herdaDe } : {}),
    ...(citacoesDe ? { citacoesDe } : {}),
  };
}

/**
 * Os valores como vão para o arquivo. `comDe: false` não escreve de que
 * modelo veio cada valor: no arquivo de um modelo da pessoa (4a-2), as
 * diferenças são todas dele, e o nome pode mudar.
 */
export function valoresParaArquivo(valores: ValoresPorElemento, comDe = true): Json {
  const saida: Json = {};
  for (const [elemento, props] of valores) {
    const doElemento: Json = {};
    for (const [nome, v] of props) {
      doElemento[nome] = {
        valor: v.texto,
        origem: v.origem,
        ...(situacaoParaArquivo(v.situacao) !== undefined ? { situacao: situacaoParaArquivo(v.situacao) } : {}),
        ...(comDe ? { de: v.de } : {}),
        ...(v.nota ? { nota: v.nota } : {}),
        ...(v.atalho ? { atalho: v.atalho } : {}),
      };
    }
    saida[elemento] = doElemento;
  }
  return saida;
}

/**
 * Os valores conferidos, ou o motivo do erro. `atalhos` diz se são os
 * registros dos atalhos. Com `de`, o arquivo não diz de que modelo veio cada
 * valor: todos são desse (o modelo da pessoa, 4a-2).
 */
export function valoresDoArquivo(v: unknown, atalhos: boolean, de?: string): ValoresPorElemento | string {
  if (!objeto(v)) return "faltam os valores";
  const saida: ValoresPorElemento = new Map();
  for (const [elemento, props] of Object.entries(v)) {
    if (!objeto(props)) return `os valores de “${elemento}” estão estragados`;
    const doElemento = new Map<string, ValorNoModelo>();
    for (const [nome, bruto] of Object.entries(props)) {
      let tipo;
      try {
        tipo = atalhos ? atalho(elemento, nome)?.tipo : propriedade(elemento, nome)?.tipo;
      } catch {
        return `o elemento “${elemento}” não existe nesta versão do programa`;
      }
      if (!tipo) return `“${nome}” não existe em “${elemento}” nesta versão do programa`;
      if (!objeto(bruto) || !texto(bruto.valor) || !texto(bruto.origem) || (de === undefined && !texto(bruto.de))) return `o valor de “${nome}” em “${elemento}” está estragado`;
      const lido = tipo.ler(bruto.valor, nome);
      if (!lido.ok) return `o valor de “${nome}” em “${elemento}” está estragado: ${lido.erro}`;
      const situacao = situacaoDoArquivo(bruto.situacao);
      if (!situacao) return `a situação de “${nome}” em “${elemento}” está estragada`;
      if (bruto.nota !== undefined && !texto(bruto.nota)) return `o comentário de “${nome}” em “${elemento}” está estragado`;
      if (bruto.atalho !== undefined && !texto(bruto.atalho)) return `o atalho de “${nome}” em “${elemento}” está estragado`;
      doElemento.set(nome, {
        valor: lido.valor,
        texto: lido.texto,
        origem: bruto.origem,
        situacao,
        de: de ?? (bruto.de as string),
        ...(bruto.nota ? { nota: bruto.nota as string } : {}),
        ...(bruto.atalho ? { atalho: bruto.atalho as string } : {}),
      });
    }
    saida.set(elemento, doElemento);
  }
  return saida;
}

/** A cópia do modelo, como vai para o .apud. */
export function modeloParaArquivo(m: ModeloResolvido): Json {
  return {
    ...identificacaoParaArquivo(m.identificacao),
    cadeia: m.cadeia.map(identificacaoParaArquivo),
    valores: valoresParaArquivo(m.valores),
    atalhos: valoresParaArquivo(m.atalhos),
    ...(m.estilos?.length ? { estilos: m.estilos.map(({ nome, conteudo }) => ({ nome, conteudo })) } : {}),
    ...(m.dadosDaInstituicao ? { dadosDaInstituicao: dadosDaInstituicaoParaArquivo(m.dadosDaInstituicao) } : {}),
    ...(m.recusadas?.length ? { recusadas: m.recusadas.map(recusadaParaArquivo) } : {}),
  };
}

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const inteiroPositivo = (v: unknown) => v === undefined || (typeof v === "number" && Number.isInteger(v) && v > 0);

/** Uma imagem (a logo) lida do arquivo do modelo ou da cópia, conferida como as do trabalho, ou null. */
export function imagemDoArquivo(v: unknown): Imagem | null {
  if (!objeto(v) || !texto(v.id) || !v.id) return null;
  if (!(FORMATOS_DE_IMAGEM as readonly unknown[]).includes(v.formato)) return null;
  if (!texto(v.dados) || !v.dados || v.dados.length % 4 !== 0 || !BASE64.test(v.dados)) return null;
  if (!inteiroPositivo(v.largura) || !inteiroPositivo(v.altura) || (v.nome !== undefined && !texto(v.nome))) return null;
  const { id, formato, dados, largura, altura, nome } = v as unknown as Imagem;
  return { id, formato, dados, ...(largura ? { largura } : {}), ...(altura ? { altura } : {}), ...(nome ? { nome } : {}) };
}

/** Os dados da instituição como vão para o arquivo (só os campos que há). */
export function dadosDaInstituicaoParaArquivo(d: DadosDaInstituicao): Json {
  return {
    ...(d.instituicao !== undefined ? { instituicao: d.instituicao } : {}),
    ...(d.curso !== undefined ? { curso: d.curso } : {}),
    ...(d.cidade !== undefined ? { cidade: d.cidade } : {}),
    ...Object.fromEntries(IMAGENS_DO_MODELO.flatMap((qual) => (d[qual] ? [[qual, { ...d[qual] }]] : []))),
  };
}

/** Os dados da instituição lidos e conferidos, ou o motivo do erro. */
export function dadosDaInstituicaoDoArquivo(v: unknown): DadosDaInstituicao | string {
  if (!objeto(v)) return "os dados da instituição estão estragados";
  const saida: DadosDaInstituicao = {};
  for (const campo of ["instituicao", "curso", "cidade"] as const) {
    if (v[campo] === undefined) continue;
    if (!texto(v[campo])) return "os dados da instituição estão estragados";
    saida[campo] = v[campo] as string;
  }
  if (v.logo !== undefined) {
    const logo = imagemDoArquivo(v.logo);
    if (!logo) return "a logo da instituição está estragada";
    saida.logo = logo;
  }
  // 3n-1a: a imagem de fundo (o papel timbrado, a moldura), conferida como a logo.
  if (v.imagemDeFundo !== undefined) {
    const fundo = imagemDoArquivo(v.imagemDeFundo);
    if (!fundo) return "a imagem de fundo do modelo está estragada";
    saida.imagemDeFundo = fundo;
  }
  if (v.segundaLogo !== undefined) {
    const segunda = imagemDoArquivo(v.segundaLogo);
    if (!segunda) return "a segunda logo da instituição está estragada";
    saida.segundaLogo = segunda;
  }
  return saida;
}

function recusadaParaArquivo(r: Recusada): Json {
  if ("logo" in r) return { logo: r.logo };
  if ("imagemDeFundo" in r) return { imagemDeFundo: r.imagemDeFundo };
  if ("segundaLogo" in r) return { segundaLogo: r.segundaLogo };
  if ("estilo" in r) return { estilo: r.estilo, impressao: r.impressao };
  const situacao = situacaoParaArquivo(r.situacao);
  return { elemento: r.elemento, propriedade: r.propriedade, valor: r.valor, ...(situacao !== undefined ? { situacao } : {}) };
}

/** As mudanças recusadas da cópia (4a-4), conferidas, ou o motivo do erro. */
function recusadasDoArquivo(v: unknown): Recusada[] | string {
  if (!Array.isArray(v)) return "as mudanças recusadas estão estragadas";
  const saida: Recusada[] = [];
  for (const r of v) {
    if (objeto(r) && texto(r.logo)) {
      saida.push({ logo: r.logo });
      continue;
    }
    if (objeto(r) && texto(r.imagemDeFundo)) {
      saida.push({ imagemDeFundo: r.imagemDeFundo });
      continue;
    }
    if (objeto(r) && texto(r.segundaLogo)) {
      saida.push({ segundaLogo: r.segundaLogo });
      continue;
    }
    if (objeto(r) && texto(r.estilo) && texto(r.impressao)) {
      saida.push({ estilo: r.estilo, impressao: r.impressao });
      continue;
    }
    if (!objeto(r) || !texto(r.elemento) || !texto(r.propriedade) || !texto(r.valor)) return "uma das mudanças recusadas está estragada";
    const situacao = situacaoDoArquivo(r.situacao);
    if (!situacao) return "uma das mudanças recusadas está estragada";
    saida.push({ elemento: r.elemento, propriedade: r.propriedade, valor: r.valor, situacao });
  }
  return saida;
}

/** A cópia do modelo lida do .apud e conferida, ou o motivo do erro. A letra e o tamanho de um par de antes da R22b ficam soltos. */
export function modeloDoArquivo(v: unknown): ModeloResolvido | string {
  const identificacao = identificacaoDoArquivo(v);
  if (!identificacao || !objeto(v)) return "a cópia do modelo está estragada";
  if (!Array.isArray(v.cadeia) || !v.cadeia.length) return "a cópia do modelo está estragada (falta de onde ele vem)";
  const cadeia: IdentificacaoDoModelo[] = [];
  for (const c of v.cadeia) {
    const id = identificacaoDoArquivo(c);
    if (!id) return "a cópia do modelo está estragada (de onde ele vem)";
    cadeia.push(id);
  }
  const valores = valoresDoArquivo(v.valores, false);
  if (typeof valores === "string") return `a cópia do modelo está estragada: ${valores}`;
  const atalhos = valoresDoArquivo(v.atalhos, true);
  if (typeof atalhos === "string") return `a cópia do modelo está estragada: ${atalhos}`;
  // Os estilos importados (4a-3, versão 22).
  const estilos = v.estilos === undefined ? [] : lerEstilosDoArquivo(v.estilos);
  if (typeof estilos === "string") return `a cópia do modelo está estragada: ${estilos}`;
  // As mudanças do modelo que a pessoa recusou (4a-4, versão 23).
  const recusadas = v.recusadas === undefined ? [] : recusadasDoArquivo(v.recusadas);
  if (typeof recusadas === "string") return `a cópia do modelo está estragada: ${recusadas}`;
  // Os dados da instituição (4a-4, versão 24).
  const dados = v.dadosDaInstituicao === undefined ? undefined : dadosDaInstituicaoDoArquivo(v.dadosDaInstituicao);
  if (typeof dados === "string") return `a cópia do modelo está estragada: ${dados}`;
  return semEscolhaEmPar({
    identificacao,
    cadeia,
    valores,
    atalhos,
    ...(estilos.length ? { estilos } : {}),
    ...(dados && Object.keys(dados).length ? { dadosDaInstituicao: dados } : {}),
    ...(recusadas.length ? { recusadas } : {}),
  });
}

// ---------------------------------------------------------------------------
// A cópia do modelo de um arquivo das versões 5 a 8 (antes da etapa 3c)

/**
 * Até a versão 8, a capa e a folha de rosto tinham "campos" (quais dados
 * saem) e "destaque do título", e a natureza era o elemento
 * "abertura.folhaDeRosto.natureza". Na etapa 3c, as peças viraram elementos
 * (Abertura › Peças) e as folhas ganharam as faixas Topo, Meio e Pé. Esta
 * conversão leva a cópia antiga para a forma nova sem mudar o que sai no PDF:
 *   - as faixas são as de sempre, só com os dados que os "campos" pediam
 *     (sem "campos", saem todos, como antes);
 *   - o destaque do título vai para Abertura › Peças › Título;
 *   - o que a natureza tinha (entrelinha, tamanho...) vai para Abertura ›
 *     Peças › Natureza, e também para o orientador, que saía junto dela;
 *   - a forma das outras peças é a que o PDF tinha (centralizadas; o autor
 *     afastado na capa; a natureza e o orientador do meio para a direita).
 * Recebe e devolve o JSON da cópia, antes de ser conferido. Nada que já
 * esteja na forma nova é trocado.
 */
export function copiaDaVersao8(v: unknown): unknown {
  // Um elemento que não é um grupo (um arquivo mexido à mão) fica como está, e a conferência diz que a cópia está
  // estragada: escrever nele lançava um erro, que derrubava a lista do Painel (R0c-4, B-D20).
  if (!objeto(v) || !objeto(v.valores) || !Object.values(v.valores).every(objeto)) return v;
  const copia = structuredClone(v) as Json & { valores: Record<string, Record<string, Json>> };
  const valores = copia.valores;
  const capa = valores["abertura.capa"] ?? {};
  const folha = valores["abertura.folhaDeRosto"] ?? {};
  const natureza = valores["abertura.folhaDeRosto.natureza"] ?? {};
  const doCodigo = (valor: string): Json => ({ valor, origem: "valor do código da versão 1", de: "Em branco" });
  const por = (el: string, nome: string, valor: Json) => {
    valores[el] ??= {};
    if (valores[el][nome] === undefined) valores[el][nome] = valor;
  };

  // As faixas, com os dados que os "campos" pediam.
  const camposDe = (el: Record<string, Json>) => {
    const c = el.campos;
    const texto = objeto(c) && typeof c.valor === "string" ? c.valor : "";
    const lista = texto.split(",").map((x) => x.trim().replace(/\s*\(opcional\)$/i, "")).filter(Boolean);
    return (nome: string) => lista.length === 0 || lista.includes(nome);
  };
  const faixa = (nomes: string[]) => (nomes.length ? nomes.join(", ") : "nenhuma");
  const naCapa = camposDe(capa);
  por("abertura.capa", "peças do topo", doCodigo(faixa([...(naCapa("instituição") ? ["instituição", "curso"] : []), ...(naCapa("autor") ? ["autor"] : [])])));
  por("abertura.capa", "peças do meio", doCodigo(faixa(naCapa("título") ? ["título", "subtítulo"] : [])));
  por("abertura.capa", "peças do pé", doCodigo(faixa([...(naCapa("cidade") ? ["cidade"] : []), ...(naCapa("ano") ? ["ano"] : [])])));
  por("abertura.capa", "posição do meio", doCodigo("mais para cima"));
  const naFolha = camposDe(folha);
  por("abertura.folhaDeRosto", "peças do topo", doCodigo(faixa(naFolha("autor") ? ["autor"] : [])));
  por(
    "abertura.folhaDeRosto",
    "peças do meio",
    doCodigo(faixa([...(naFolha("título") ? ["título", "subtítulo"] : []), ...(naFolha("natureza") ? ["natureza"] : []), ...(naFolha("orientador") ? ["orientador"] : [])])),
  );
  por("abertura.folhaDeRosto", "peças do pé", doCodigo(faixa([...(naFolha("cidade") ? ["cidade"] : []), ...(naFolha("ano") ? ["ano"] : [])])));
  por("abertura.folhaDeRosto", "posição do meio", doCodigo("no meio"));

  // A forma das peças, como o PDF já saía.
  const titulo = capa["destaque do título"] ?? folha["destaque do título"];
  if (titulo !== undefined) por("abertura.pecas.titulo", "destaque", titulo);
  por("abertura.pecas", "posição", doCodigo("centralizada"));
  por("abertura.pecas", "afastar", doCodigo("não"));
  por("abertura.pecas", "espaço antes", doCodigo("nenhuma"));
  por("abertura.pecas.logo", "largura", { valor: "3 cm", origem: "Em branco", de: "Em branco" });
  por("abertura.pecas.autor", "afastar", doCodigo("sim"));
  por("abertura.pecas.titulo", "destaque", { valor: "negrito", origem: "Em branco", de: "Em branco" });
  for (const [nome, valor] of Object.entries(natureza)) {
    por("abertura.pecas.natureza", nome, valor);
    if (nome !== "folha de rosto, posição da natureza") por("abertura.pecas.orientador", nome, valor);
  }
  por("abertura.pecas.natureza", "posição", doCodigo("do meio para a direita"));
  por("abertura.pecas.natureza", "espaço antes", doCodigo("2 linhas"));
  por("abertura.pecas.orientador", "posição", doCodigo("do meio para a direita"));
  por("abertura.pecas.orientador", "espaço antes", doCodigo("1 linha"));

  for (const el of [capa, folha]) {
    delete el.campos;
    delete el["destaque do título"];
  }
  delete valores["abertura.folhaDeRosto.natureza"];
  if (objeto(copia.atalhos)) delete (copia.atalhos as Record<string, unknown>)["abertura.folhaDeRosto.natureza"];
  return copia;
}

/**
 * As escolhas do trabalho que apontavam para o que mudou de lugar na etapa 3c:
 * o destaque do título da capa e da folha de rosto e a natureza.
 */
export function ajustesDaVersao8(regras: Record<string, string>): Record<string, string> {
  const saida: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(regras)) {
    const nova =
      chave === "Abertura › Capa › destaque do título" || chave === "Abertura › Folha de rosto › destaque do título"
        ? "Abertura › Peças › Título › destaque"
        : chave.startsWith("Abertura › Folha de rosto › Natureza › ")
          ? chave.replace("Abertura › Folha de rosto › Natureza › ", "Abertura › Peças › Natureza › ")
          : chave;
    if (chave.endsWith("› campos")) continue;
    if (saida[nova] === undefined || nova === chave) saida[nova] = valor;
  }
  return saida;
}

// ---------------------------------------------------------------------------
// A cópia do modelo de um arquivo das versões 5 a 12 (antes da etapa 3h)

/**
 * Na etapa 3h, a página de título da APA passou a ter peças em faixas, como a
 * capa, e a forma das peças foi para Abertura › Página de título › Peças. A
 * cópia do modelo de um arquivo das versões 5 a 12 ainda tem, na Página de
 * título, o "destaque do título" e as "linhas antes do título" e "depois do
 * título": eles vão para as peças Título (e Subtítulo, que tinha o mesmo
 * destaque), e Autor (as linhas depois do título eram o espaço antes dos
 * nomes). As peças da página de título ficam centralizadas e sem espaço
 * antes, como a página saía. Recebe e devolve o JSON da cópia, antes de ser
 * conferido. O resto das propriedades novas vem de completarCopia.
 */
export function copiaDaVersao12(v: unknown): unknown {
  // Como na copiaDaVersao8: um elemento que não é um grupo fica para a conferência recusar (R0c-4, B-D20).
  if (!objeto(v) || !objeto(v.valores) || !Object.values(v.valores).every(objeto)) return v;
  const copia = structuredClone(v) as Json & { valores: Record<string, Record<string, Json>> };
  const valores = copia.valores;
  const pagina = valores["abertura.paginaDeTitulo"];
  const comoSaia = (valor: string): Json => ({ valor, origem: "como a página de título saía até a etapa 3g", de: "Em branco" });
  const por = (el: string, nome: string, valor: Json) => {
    valores[el] ??= {};
    if (valores[el][nome] === undefined) valores[el][nome] = valor;
  };
  const destaque = pagina?.["destaque do título"] ?? comoSaia("negrito");
  por("abertura.paginaDeTitulo.pecas.titulo", "destaque", destaque);
  por("abertura.paginaDeTitulo.pecas.subtitulo", "destaque", destaque);
  por("abertura.paginaDeTitulo.pecas.titulo", "espaço antes", pagina?.["linhas antes do título"] ?? comoSaia("3 linhas"));
  por("abertura.paginaDeTitulo.pecas.autor", "espaço antes", pagina?.["linhas depois do título"] ?? comoSaia("1 linha"));
  por("abertura.paginaDeTitulo.pecas", "posição", comoSaia("centralizada"));
  por("abertura.paginaDeTitulo.pecas", "afastar", comoSaia("não"));
  por("abertura.paginaDeTitulo.pecas", "espaço antes", comoSaia("nenhuma"));
  if (pagina) for (const nome of ["destaque do título", "linhas antes do título", "linhas depois do título"]) delete pagina[nome];
  return copia;
}

/**
 * Na etapa 5a-3, as regras de citação viraram uma lista só, lida pelo valor.
 * A cópia do modelo de um arquivo das versões 5 a 18 tem duas regras no jeito
 * antigo, que mudam aqui, com o mesmo resultado:
 *   - "citação, mesmo sobrenome e ano: acrescentar iniciais" (ABNT) vira
 *     "citação, mesmo sobrenome: acrescentar iniciais no mesmo ano", e a
 *     "citação, mesmo sobrenome: iniciais antes do sobrenome, em qualquer ano"
 *     (APA) vira "acrescentar iniciais em qualquer ano". O lugar das iniciais
 *     (antes ou depois do sobrenome) vem escrito junto, como saía;
 *   - "citação, mesmo autor e ano, ordem das letras: pela data completa, depois
 *     pelo título" (APA) vira "pela data".
 * Recebe e devolve o JSON da cópia, antes de ser conferido. Uma regra de
 * citação com efeito que estava "desligada" fica para neutroNasDesligadas. As outras regras
 * novas (o ano, o que vem depois do autor, o DOI da APA...) vêm de
 * completarCopia, com o valor que reproduz o que o trabalho fazia.
 */
export function copiaDaVersao18(v: unknown): unknown {
  if (!objeto(v) || !objeto(v.valores)) return v;
  const copia = structuredClone(v) as Json & { valores: Record<string, Record<string, Json>> };
  const citacoes = copia.valores.citacoes;
  if (!citacoes) return copia;
  const lugar = (de: Json, valor: string): Json => ({ ...de, valor });
  const antigaDaAbnt = citacoes["citação, mesmo sobrenome e ano"];
  const antigaDaApa = citacoes["citação, mesmo sobrenome"];
  if (objeto(antigaDaAbnt) && antigaDaAbnt.situacao !== "desligada") {
    citacoes["citação, mesmo sobrenome"] = { ...antigaDaAbnt, valor: MESMO_SOBRENOME.noMesmoAno };
    citacoes["citação, lugar das iniciais"] ??= lugar(antigaDaAbnt, "depois do sobrenome");
    citacoes["citação narrativa, lugar das iniciais"] ??= lugar(antigaDaAbnt, "depois do sobrenome");
  } else if (objeto(antigaDaApa) && antigaDaApa.valor === "iniciais antes do sobrenome, em qualquer ano" && antigaDaApa.situacao !== "desligada") {
    citacoes["citação, mesmo sobrenome"] = { ...antigaDaApa, valor: MESMO_SOBRENOME.emQualquerAno };
    citacoes["citação, lugar das iniciais"] ??= lugar(antigaDaApa, "antes do sobrenome");
    citacoes["citação narrativa, lugar das iniciais"] ??= lugar(antigaDaApa, "antes do sobrenome");
  }
  delete citacoes["citação, mesmo sobrenome e ano"];
  const ordem = citacoes["citação, mesmo autor e ano, ordem das letras"];
  if (objeto(ordem) && ordem.valor === "pela data completa, depois pelo título") citacoes["citação, mesmo autor e ano, ordem das letras"] = { ...ordem, valor: ORDEM_DAS_LETRAS.pelaData };
  return copia;
}

/**
 * As regras de citação que entraram na 5c (versão 25). A cópia de um trabalho
 * da versão 24 ou anterior não as tem, e ganha ao abrir:
 *   - as que podem mudar o PDF de um trabalho antigo (as iniciais iguais):
 *     o valor do Em branco (o neutro, que faz o que o Apud fazia antes), para
 *     o PDF continuar igual. Quando o modelo do trabalho tem outro valor, "o
 *     modelo mudou" pergunta;
 *   - as que dependem de dados que um trabalho antigo não tem (as partes da
 *     instituição, o nome curto da revista): o valor do modelo da mesma norma,
 *     como as outras propriedades que a cópia não tem (completarCopia). O PDF
 *     continua igual, e não há nada a perguntar.
 */
export const REGRAS_NOVAS_DA_5C: readonly string[] = ["citação, mesmo sobrenome e iniciais", "citação, sigla da instituição", "referências, jurisdição do órgão", "estilo, nome da revista"];
const NOVAS_DA_5C_NO_NEUTRO = new Set(["citação, mesmo sobrenome e iniciais"]);

/**
 * As regras da lista que viraram uma só na 5c (escolha do Francisco,
 * 02/12/2026): a antiga, que só valia nos estilos do Apud, pela marca no
 * arquivo do estilo, e a mudança por cima, que vale em qualquer estilo. Para
 * cada antiga: a nova, os estilos em que a antiga mudava alguma coisa e a
 * troca dos valores.
 */
export const REGRAS_QUE_VIRARAM_UMA: ReadonlyArray<{ antiga: string; nova: string; estilos: readonly string[]; valores?: Readonly<Record<string, string>> }> = [
  { antiga: "referências, prenomes", nova: "estilo, prenomes", estilos: ["abnt.csl", "apa.csl"], valores: { abreviados: "iniciais" } },
  { antiga: "referências, sobrenome", nova: "estilo, sobrenome", estilos: ["abnt.csl"], valores: { "maiúsculas e minúsculas": "como escrito" } },
  { antiga: "referências, rótulo do endereço", nova: "estilo, rótulo do endereço", estilos: ["abnt.csl"] },
  { antiga: "referências, rótulo do acesso", nova: "estilo, rótulo do acesso", estilos: ["abnt.csl"] },
  { antiga: "meses", nova: "estilo, meses", estilos: ["abnt.csl"] },
];

/** O valor de uma regra antiga na regra nova ("abreviados" vira "iniciais"). */
const valorNaNova = (troca: (typeof REGRAS_QUE_VIRARAM_UMA)[number], valor: string) => troca.valores?.[valor] ?? valor;

/**
 * Até a 24 (no .apud) e a 3 (no .apudmodelo), os valores de Citações e
 * referências em JSON com as regras antigas da lista. Cada antiga vira a nova,
 * com a mesma origem, o comentário e a situação (as opções da escolha
 * trocadas), quando a nova ainda está "como no estilo" e quando a antiga
 * mudava alguma coisa no estilo de quem lê (`estilo`). Senão, a antiga só sai:
 * num estilo importado, ela não mudava nada. Sem saber o estilo (um modelo da
 * pessoa que o herda), vale o da ABNT, de onde vem a maior parte dos modelos.
 * O PDF sai igual: a mudança por cima faz no estilo o que a marca fazia.
 */
export function regrasDaVersao24(citacoes: Record<string, unknown> | undefined, estilo: string | undefined): void {
  if (!citacoes) return;
  const doEstilo = (v: unknown) => (objeto(v) && typeof v.valor === "string" ? v.valor : undefined);
  const qual = doEstilo(citacoes["estilo csl"]) ?? estilo ?? "abnt.csl";
  for (const troca of REGRAS_QUE_VIRARAM_UMA) {
    const antiga = citacoes[troca.antiga];
    delete citacoes[troca.antiga];
    if (!objeto(antiga) || typeof antiga.valor !== "string" || antiga.situacao === "desligada" || !troca.estilos.includes(qual)) continue;
    const nova = citacoes[troca.nova];
    if (objeto(nova) && typeof nova.valor === "string" && nova.valor !== COMO_NO_ESTILO) continue;
    const situacao = objeto(antiga.situacao) && Array.isArray(antiga.situacao.escolha) ? { escolha: antiga.situacao.escolha.map((o) => (typeof o === "string" ? valorNaNova(troca, o) : o)) } : antiga.situacao;
    citacoes[troca.nova] = { ...antiga, valor: valorNaNova(troca, antiga.valor), ...(situacao === undefined ? {} : { situacao }) };
  }
}

/** As escolhas do trabalho (de um modelo) com as regras antigas da lista: a mesma conta de regrasDaVersao24. */
export function ajustesDaVersao24(regras: Record<string, string>, estilo: string): Record<string, string> {
  const saida: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(regras)) {
    const troca = REGRAS_QUE_VIRARAM_UMA.find((t) => t.antiga === chave);
    if (!troca) saida[chave] = valor;
    else if (troca.estilos.includes(estilo) && saida[troca.nova] === undefined && regras[troca.nova] === undefined) saida[troca.nova] = valorNaNova(troca, valor);
  }
  return saida;
}

/** A cópia de um trabalho até a versão 24, com as regras novas da 5c (ver REGRAS_NOVAS_DA_5C). */
export function copiaDaVersao24(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined, daNorma: ModeloResolvido | undefined = emBranco): ModeloResolvido {
  const citacoes = copia.valores.get("citacoes");
  const faltam = REGRAS_NOVAS_DA_5C.filter((nome) => !citacoes?.has(nome));
  if (!faltam.length) return copia;
  const novas = new Map(citacoes);
  for (const nome of faltam) {
    const de = NOVAS_DA_5C_NO_NEUTRO.has(nome) ? emBranco : daNorma;
    const valor = (de && valorEfetivo(de, "citacoes", nome)) || emBranco?.valores.get("citacoes")?.get(nome);
    if (!valor) continue;
    const { arquivo: _arquivo, linha: _linha, ...semLugar } = valor;
    novas.set(nome, semLugar);
  }
  return { ...copia, valores: new Map([...copia.valores, ["citacoes", novas]]) };
}

/**
 * As regras de citação que ganharam efeito na 5d (versão 26 do .apud): a cópia
 * do modelo de um trabalho da versão 25 ou anterior que não as tem ganha o
 * valor do Em branco (o neutro, que faz o que o Apud fazia antes: só a obra
 * consultada na lista). O PDF continua igual.
 */
export const REGRAS_NOVAS_DA_5D: readonly string[] = ["citação de citação, nas referências"];

/** A cópia de um trabalho até a versão 25, com as regras novas da 5d no valor neutro (ver REGRAS_NOVAS_DA_5D). */
export function copiaDaVersao25(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  const citacoes = copia.valores.get("citacoes");
  const faltam = REGRAS_NOVAS_DA_5D.filter((nome) => !citacoes?.has(nome));
  if (!faltam.length || !emBranco) return copia;
  const novas = new Map(citacoes);
  for (const nome of faltam) {
    const valor = emBranco.valores.get("citacoes")?.get(nome);
    if (!valor) continue;
    const { arquivo: _arquivo, linha: _linha, ...semLugar } = valor;
    novas.set(nome, semLugar);
  }
  return { ...copia, valores: new Map([...copia.valores, ["citacoes", novas]]) };
}

/**
 * As propriedades que entraram na 5d-1b (versão 27 do .apud), pelo elemento:
 * a lista de referências no fim do trabalho ou ao fim de cada capítulo, o
 * título da lista das obras consultadas e onde elas saem. A cópia do modelo de
 * um trabalho da versão 26 ou anterior que não as tem ganha o valor do Em
 * branco (o de hoje). O PDF continua igual: o trabalho antigo não tem obra
 * consultada.
 */
export const PROPRIEDADES_NOVAS_DA_5D_1B: ReadonlyArray<readonly [string, string]> = [
  ["citacoes", "referências, obras consultadas"],
  ["referencias", "listas"],
  ["referencias", "título das obras consultadas"],
];

/** A cópia com as propriedades que faltam no valor do Em branco (o de hoje). */
function comAsDoEmBranco(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined, propriedades: ReadonlyArray<readonly [string, string]>): ModeloResolvido {
  if (!emBranco) return copia;
  let valores: ValoresPorElemento | undefined;
  for (const [elemento, nome] of propriedades) {
    if (valorEfetivo(copia, elemento, nome)) continue;
    const valor = emBranco.valores.get(elemento)?.get(nome);
    if (!valor) continue;
    valores ??= new Map([...copia.valores].map(([el, props]) => [el, new Map(props)]));
    if (!valores.has(elemento)) valores.set(elemento, new Map());
    const { arquivo: _arquivo, linha: _linha, ...semLugar } = valor;
    valores.get(elemento)!.set(nome, semLugar);
  }
  return valores ? { ...copia, valores } : copia;
}

/**
 * A cópia de um trabalho até a versão 15, antes da 3k-1b: a página de título
 * sempre ocupava uma página própria. A propriedade entra com o valor do Em
 * branco ("sim"), e não com o do modelo da mesma norma, porque a ABNT passou a
 * dizer "não" na R8f (o artigo com o título no alto do texto): completada pela
 * ABNT de hoje, a página de título de um trabalho antigo deixaria de ocupar a
 * página dela, e o PDF mudaria. A hifenização, que a cópia até a 14 não tem,
 * vai pelo mesmo caminho: a ABNT passou a dizer "sim" na R23, só para os
 * trabalhos novos.
 */
export function copiaDaVersao15(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, [
    ["abertura.paginaDeTitulo", "ocupa uma página própria"],
    ["texto", "hifenização"],
  ]);
}

/** A cópia de um trabalho até a versão 26, com as propriedades da 5d-1b no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_5D_1B). */
export function copiaDaVersao26(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_5D_1B);
}

/**
 * A propriedade que entrou na 5d-3 (versão 28 do .apud): a ordem das
 * referências na lista. A cópia de um trabalho da versão 27 ou anterior ganha
 * o valor do Em branco, "como o estilo manda" (a ordem de antes): o PDF
 * continua igual.
 */
export const PROPRIEDADES_NOVAS_DA_5D_3: ReadonlyArray<readonly [string, string]> = [["referencias", "ordem"]];

/** A cópia de um trabalho até a versão 27, com a ordem das referências no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_5D_3). */
export function copiaDaVersao27(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_5D_3);
}

/**
 * A regra que entrou na 5f-1a (versão 30 do .apud): a data da obra original na
 * chamada. A cópia de um trabalho da versão 29 ou anterior ganha o valor do Em
 * branco, "não mostrar": o PDF continua igual (nenhuma obra de antes tem a data
 * original).
 */
export const PROPRIEDADES_NOVAS_DA_5F_1A: ReadonlyArray<readonly [string, string]> = [["citacoes", "citação, data da obra original"]];

/** A cópia de um trabalho até a versão 29, com a regra da 5f-1a no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_5F_1A). */
export function copiaDaVersao29(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_5F_1A);
}

/**
 * As regras que entraram (ou ganharam efeito) na 14a (versão 35 do .apud): o
 * sistema de chamada, a forma do número na chamada e na lista, e o aviso do
 * sistema numérico com notas de rodapé. A cópia de um trabalho da versão 34 ou
 * anterior ganha o valor do Em branco (autor-data, entre parênteses, "1.",
 * "pode"): o PDF continua igual. A cópia da ABNT já tinha "sistema de chamada:
 * autor-data", que fica, e "sistema numérico, com notas explicativas: não
 * pode", desligada: ela fica com o valor e deixa de estar desligada (uma regra
 * com efeito não pode estar), como na ABNT de agora. O aviso só aparece num
 * trabalho numérico, e os de antes são todos em autor e data.
 */
export const PROPRIEDADES_NOVAS_DA_14A: ReadonlyArray<readonly [string, string]> = [
  ["citacoes", "sistema de chamada"],
  ["citacoes", "citação, forma do número"],
  ["citacoes", "referências, forma do número"],
  ["citacoes", "sistema numérico, com notas explicativas"],
];

/** A cópia de um trabalho até a versão 34, com as regras da 14a no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_14A). */
export function copiaDaVersao34(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_14A);
}

/**
 * As regras que entraram na 14d-1 (versão 38 do .apud): a forma das notas
 * seguintes e o autor na forma curta, do sistema de notas. A cópia de um
 * trabalho da versão 37 ou anterior ganha o valor do Em branco ("forma curta",
 * "maiúsculas"); como os trabalhos de antes não estão no sistema de notas (o
 * valor "notas" não existia), o PDF continua igual. "Sistema de chamada" e
 * "citação de citação, nas referências" já estavam na cópia: só ganharam um
 * valor possível.
 */
export const PROPRIEDADES_NOVAS_DA_14D_1: ReadonlyArray<readonly [string, string]> = [
  ["citacoes", "notas, forma das seguintes"],
  ["citacoes", "notas, autor na forma curta"],
];

/** A cópia de um trabalho até a versão 37, com as regras da 14d-1 no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_14D_1). */
export function copiaDaVersao37(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_14D_1);
}

/**
 * As propriedades da Nota de rodapé que entraram na 14d-2 (versão 39 do .apud):
 * a numeração das notas (que a ABNT já tinha, sem efeito), o lugar das notas e
 * o título das notas de fim. A cópia de um trabalho da versão 38 ou anterior
 * ganha o valor do Em branco onde não tem ("contínua no trabalho todo", "no pé
 * da página", "Notas"): o PDF continua igual.
 */
export const PROPRIEDADES_NOVAS_DA_14D_2: ReadonlyArray<readonly [string, string]> = [
  ["nota", "numeração das notas"],
  ["nota", "lugar das notas"],
  ["nota", "título das notas de fim"],
];

/**
 * As propriedades da página por dentro (3n-1a, versão 41 do .apud): a numeração
 * das linhas, as colunas, a imagem de fundo e o título da seção no cabeçalho.
 */
export const PROPRIEDADES_NOVAS_DA_3N_1A: ReadonlyArray<readonly [string, string]> = [
  ["pagina", "numeração das linhas"],
  ["pagina", "numeração das linhas, contagem"],
  ["pagina", "numeração das linhas, lado"],
  ["pagina", "colunas"],
  ["pagina", "espaço entre as colunas"],
  ["pagina", "imagem de fundo"],
  ["pagina", "imagem de fundo, tamanho"],
  ["pagina.cabecalho", "título da seção"],
];

/**
 * A cópia do modelo de um arquivo até a versão 40 ganha as propriedades da 3n-1a
 * no valor do Em branco (sem numeração das linhas, uma coluna, sem imagem de
 * fundo, sem o título da seção): o PDF sai igual.
 */
export function copiaDaVersao40(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_3N_1A);
}

/** As regras das peças que a 3n-1b trouxe, nos dois grupos de peças (a folha e a página de título). */
const PECAS_DA_3N_1B: ReadonlyArray<readonly [string, string]> = [
  ["titulo", "subtítulo"],
  ["dataDeAprovacao", "cidade antes da data"],
  ["banca", "função"],
  ["banca", "instituição"],
  ["areaDeConcentracao", "rótulo"],
  ["datasDeSubmissaoEAprovacao", "rótulo da submissão"],
  ["datasDeSubmissaoEAprovacao", "rótulo da aprovação"],
];

/**
 * As propriedades da Abertura por dentro (3n-1b, versão 42 do .apud): a posição
 * da dedicatória e da epígrafe, a página em branco da Abertura, "texto em página
 * nova", a folha que separa os apêndices e os anexos e as regras das peças da
 * folha de aprovação da faculdade e do artigo em ABNT.
 */
export const PROPRIEDADES_NOVAS_DA_3N_1B: ReadonlyArray<readonly [string, string]> = [
  ["abertura", "texto em página nova"],
  ["abertura.dedicatoria", "posição"],
  ["abertura.epigrafe", "posição"],
  ["abertura.paginaEmBranco", "existe"],
  ...["depois.apendice", "depois.anexo"].flatMap((el) =>
    ["folha que separa", "folha que separa, texto", "folha que separa, número"].map((p) => [el, p] as const),
  ),
  ...["abertura.pecas", "abertura.paginaDeTitulo.pecas"].flatMap((grupo) => PECAS_DA_3N_1B.map(([peca, p]) => [`${grupo}.${peca}`, p] as const)),
];

/**
 * A cópia do modelo de um arquivo até a versão 41 ganha as propriedades da 3n-1b
 * no valor do Em branco (a dedicatória e a epígrafe embaixo e recuadas, sem a
 * página em branco, o texto em página nova, sem a folha que separa, o subtítulo
 * na mesma linha, a banca como antes): o PDF sai igual.
 */
export function copiaDaVersao41(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_3N_1B);
}

/**
 * As propriedades das ilustrações por dentro (3n-2a, versão 43 do .apud): o
 * lugar da identificação, o alinhamento dela e o da fonte, e as listas por
 * espécie na Lista de ilustrações.
 */
export const PROPRIEDADES_NOVAS_DA_3N_2A: ReadonlyArray<readonly [string, string]> = [
  ["ilustracoes", "lugar da identificação"],
  ["ilustracoes", "alinhamento da identificação"],
  ["ilustracoes", "alinhamento da fonte"],
  ["abertura.listas.ilustracoes", "listas"],
];

/**
 * A cópia do modelo de um arquivo até a versão 42 ganha as propriedades da 3n-2a
 * no valor do Em branco (a identificação em cima, à esquerda, a fonte à
 * esquerda, uma lista só): o PDF sai igual.
 */
export function copiaDaVersao42(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_3N_2A);
}

/**
 * As propriedades novas da 3n-2b: as maiúsculas do apêndice e do anexo, o
 * destaque de cada nível e as entradas do sumário, e as regras do índice
 * remissivo (que deixou de ser guardado).
 */
export const PROPRIEDADES_NOVAS_DA_3N_2B: ReadonlyArray<readonly [string, string]> = [
  ["depois.apendice", "maiúsculas"],
  ["depois.anexo", "maiúsculas"],
  ...NIVEIS_DO_SUMARIO.map((n) => ["abertura.sumario", `destaque, nível ${n}`] as const),
  ["abertura.sumario", "entradas"],
  ["abertura.sumario", "recuo de cada nível"],
  ...[
    "existe",
    "título dos assuntos",
    "título dos nomes",
    "título do índice geral",
    "subtítulo dos assuntos",
    "subtítulo dos nomes",
    "recuo do subcabeçalho",
    "destaque das remissivas",
    "páginas seguidas",
  ].map((p) => ["depois.indice", p] as const),
];

/**
 * A cópia do modelo de um arquivo até a versão 43 ganha as propriedades da 3n-2b
 * no valor do Em branco (o título todo em maiúsculas, o sumário como no título e
 * alinhado, o índice do Em branco): o PDF sai igual, porque o arquivo não tem índice.
 */
export function copiaDaVersao43(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_3N_2B);
}

/**
 * As tabelas de Idiomas da 3n-3a: cada palavra e as datas de cada idioma (o
 * português não tem tabela). Uma cópia até a versão 45 do .apud as ganha no
 * valor do Em branco.
 */
export const PROPRIEDADES_NOVAS_DA_3N_3A: ReadonlyArray<readonly [string, string]> = IDIOMAS_DO_APUD.flatMap((i) =>
  i.elemento ? [...PALAVRAS_DOS_IDIOMAS, ...PROPRIEDADES_DAS_DATAS].map((p) => [i.elemento!, p] as const) : [],
);

/** A cópia de um trabalho até a versão 45, com as tabelas de Idiomas no valor do Em branco (ver PROPRIEDADES_NOVAS_DA_3N_3A). */
export function copiaDaVersao45(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_3N_3A);
}

/** As opções da figura com partes (R26b, versão 59 do .apud): a letra das partes e o lugar dela e da legenda. */
export const PROPRIEDADES_NOVAS_DA_R26B: ReadonlyArray<readonly [string, string]> = [
  ["ilustracoes.figura", "letra das partes"],
  ["ilustracoes.figura", "lugar da letra e da legenda"],
];

/** A cópia de um trabalho até a versão 58, com as opções da figura com partes no valor do Em branco: nada nele as usa, e as saídas são as mesmas. */
export function copiaDaVersao58(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R26B);
}

/** As opções das equações em linha própria (R27a-1, versão 60 do .apud). */
export const PROPRIEDADES_NOVAS_DA_R27A: ReadonlyArray<readonly [string, string]> = [
  "equação nova", "numeração", "forma do número", "lado do número", "alinhamento da equação", "na referência",
].map((p) => ["equacoes", p] as const);

/** O recuo do parágrafo depois de uma equação (R27a-2, versão 61 do .apud). */
export const PROPRIEDADES_NOVAS_DA_R27A_2: ReadonlyArray<readonly [string, string]> = [["equacoes", "parágrafo depois da equação"]];

/** As opções dos teoremas e das definições (R27c, versão 62 do .apud). */
export const PROPRIEDADES_NOVAS_DA_R27C: ReadonlyArray<readonly [string, string]> = [
  "contagem", "numeração", "tipos sem número", "texto do teorema", "depois do número", "fim da demonstração",
].map((p) => ["enunciados", p] as const);

/** O código de programação (R27d-1, versão 63 do .apud): o elemento dele e as palavras em cada idioma. */
export const PROPRIEDADES_NOVAS_DA_R27D: ReadonlyArray<readonly [string, string]> = [
  ["ilustracoes.codigo", "rótulo"],
  ["ilustracoes.codigo", "destaque do código"],
  ...IDIOMAS_DO_APUD.flatMap((i) => (i.elemento ? ["Código", "Lista de códigos"].map((p) => [i.elemento!, p] as const) : [])),
];

/** O algoritmo (R27d-2, versão 64 do .apud): o elemento dele e as palavras em cada idioma. */
export const PROPRIEDADES_NOVAS_DA_R27D_2: ReadonlyArray<readonly [string, string]> = [
  ["ilustracoes.algoritmo", "rótulo"],
  ["ilustracoes.algoritmo", "fim dos blocos"],
  ...IDIOMAS_DO_APUD.flatMap((i) => (i.elemento ? ["Algoritmo", "Lista de algoritmos"].map((p) => [i.elemento!, p] as const) : [])),
];

/** As opções da R27o-3 (versão 69 do .apud): as referências, as equações, as legendas, o sumário, o cabeçalho das tabelas e as seções dos apêndices. */
export const PROPRIEDADES_NOVAS_DA_R27O_3: ReadonlyArray<readonly [string, string]> = [
  ["titulos", "na referência"],
  ["equacoes", "espaço em volta"],
  ["ilustracoes.figura", "na referência"],
  ["ilustracoes.tabela", "na referência"],
  ["ilustracoes.tabela", "destaque do cabeçalho"],
  ["ilustracoes.identificacao", "linhas seguintes"],
  ["abertura.sumario", "espaço antes do nível 1"],
  ["depois.apendice", "numerar as seções"],
  ["depois.anexo", "numerar as seções"],
];

/** As opções da R27o-4 (versão 70 do .apud): as logos, o coorientador, a banca, a autoria da epígrafe e o lugar da figura na página. */
export const PROPRIEDADES_NOVAS_DA_R27O_4: ReadonlyArray<readonly [string, string]> = [
  ...["abertura.pecas", "abertura.paginaDeTitulo.pecas"].flatMap((g) => [
    ...["largura da segunda logo", "lugar das logos", "distância da beira"].map((p) => [`${g}.logo`, p] as const),
    ...["função do coorientador", "destaque do nome"].map((p) => [`${g}.banca`, p] as const),
  ]),
  ["abertura.folhaDeRosto", "rótulo do coorientador"],
  ["abertura.epigrafe", "alinhamento da autoria"],
  ["ilustracoes.figura", "lugar na página"],
  ...IDIOMAS_DO_APUD.flatMap((i) => (i.elemento ? [[i.elemento, "Coorientador(a)"] as const] : [])),
];

/**
 * As opções da forma das referências que entraram na R27o-5 (versão 71 do .apud), todas "como no estilo" no Em branco: a
 * lista de um trabalho da 70 ou anterior sai igual.
 */
export const PROPRIEDADES_NOVAS_DA_R27O_5: ReadonlyArray<readonly [string, string]> = Object.values(REGRA_DA_FORMA).map((regra) => ["citacoes", regra]);

/** A cópia de um trabalho até a versão 70, com essas opções no valor do Em branco. */
export function copiaDaVersao70(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27O_5);
}

/** As opções da R27o-7 (versão 72 do .apud): a tabela curta, as figuras e as tabelas no fim, a nota na linha do título e a forma do número. */
export const PROPRIEDADES_NOVAS_DA_R27O_7: ReadonlyArray<readonly [string, string]> = [
  ["ilustracoes.tabela", "tabela curta"],
  ["ilustracoes.figura", "lugar no trabalho"],
  ["ilustracoes.tabela", "lugar no trabalho"],
  ["ilustracoes.figura", "forma do número"],
  ["ilustracoes.tabela", "forma do número"],
  ["ilustracoes.fonte", "lugar da nota"],
];

/**
 * A cópia de um trabalho até a versão 71, com essas opções no valor do Em branco, menos a tabela curta: o trabalho novo a
 * deixa inteira numa página, e o que já existe continua a se partir onde a página acaba.
 */
export function copiaDaVersao71(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  const [el, curta] = PROPRIEDADES_NOVAS_DA_R27O_7[0];
  const jaTinha = valorEfetivo(copia, el, curta);
  const com = comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27O_7);
  const valor = com.valores.get(el)?.get(curta);
  if (jaTinha || !valor) return com;
  const valores = new Map(com.valores);
  valores.set(el, new Map(valores.get(el)).set(curta, { ...valor, valor: { tipo: "opcao", valor: TABELAS_CURTAS[1] }, texto: TABELAS_CURTAS[1] }));
  return { ...com, valores };
}

/** As opções da R27o-8 (versão 73 do .apud): as linhas desde a primeira página e a obra citada só numa tabela ou figura. */
export const PROPRIEDADES_NOVAS_DA_R27O_8: ReadonlyArray<readonly [string, string]> = [
  ["pagina", "numeração das linhas, começa"],
  ["referencias", "obras só em tabelas e figuras"],
];
/** A regra que a APA e o Em branco deixavam fixa, e que desde a R27o-8 cada trabalho pode mudar. */
export const REGRA_AJUSTAVEL_NA_R27O_8 = "citação, data da obra original";

/** A cópia de um trabalho até a versão 72: as opções novas com o valor de como ele saía, e a data da obra original ajustável. */
export function copiaDaVersao72(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  const com = comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27O_8);
  const data = com.valores.get("citacoes")?.get(REGRA_AJUSTAVEL_NA_R27O_8);
  // Um modelo da pessoa que a fixou continua mandando.
  if (!data || data.situacao.tipo !== "confirmada" || !["ABNT", "APA", "Em branco"].includes(data.de)) return com;
  const valores = new Map(com.valores);
  valores.set("citacoes", new Map(valores.get("citacoes")).set(REGRA_AJUSTAVEL_NA_R27O_8, { ...data, situacao: { tipo: "ajustavel" } }));
  return { ...com, valores };
}

/** O destaque do título, que até a R27o-4 era uma regra só e mudava o título da obra e o nome da revista, só no estilo da ABNT do Apud. */
export const DESTAQUE_ATE_A_70 = "referências, destaque do título";
/** O fim da origem de um valor que veio dele: o destaque antigo só mudava a lista no estilo da ABNT do Apud. */
export const SO_NO_ESTILO_DA_ABNT = "(só no estilo da ABNT)";
/** As duas que ficaram no lugar dele (R27o-5: uma opção por assunto). */
export const NO_LUGAR_DO_DESTAQUE = [REGRA_DA_FORMA.tituloDoLivro, REGRA_DA_FORMA.destaqueDaRevista];

/**
 * Até a 70 (no .apud) e a 28 (no .apudmodelo), os valores de Citações e referências em JSON com o destaque do título: as duas
 * opções novas levam o valor dele. No estilo que não o lia (`estilo`, quando o próprio JSON não o diz), ele só sai; e como ele
 * nunca valeu fora do estilo da ABNT, a origem o diz, e com outro estilo ele continua sem valer (norma.ts). `copia`: o
 * modelo inteiro de um trabalho, em que o negrito é o do próprio estilo ("como no estilo"); num modelo da pessoa, que pode
 * herdar outro destaque, o negrito fica escrito. Na cópia, sem local e sem editora, que a ABNT
 * deixava fixas, passam a ajustáveis: o trabalho pode tirá-las da lista.
 */
export function regrasDaVersao70(citacoes: Record<string, unknown> | undefined, estilo: string | undefined, copia: boolean): void {
  if (!citacoes) return;
  const doEstilo = citacoes["estilo csl"];
  const qual = (objeto(doEstilo) && typeof doEstilo.valor === "string" ? doEstilo.valor : undefined) ?? estilo ?? "abnt.csl";
  const antiga = citacoes[DESTAQUE_ATE_A_70];
  delete citacoes[DESTAQUE_ATE_A_70];
  if (objeto(antiga) && typeof antiga.valor === "string" && antiga.situacao !== "desligada" && qual === "abnt.csl" && !(copia && antiga.valor === "negrito")) {
    // A escolha entre três valores vira ajustável: as opções agora são mais. O que o modelo fixou continua fixo.
    const nova = { ...antiga, origem: `${typeof antiga.origem === "string" ? antiga.origem : ""} ${SO_NO_ESTILO_DA_ABNT}`.trim(), ...(objeto(antiga.situacao) ? { situacao: "ajustável" } : {}) };
    for (const regra of NO_LUGAR_DO_DESTAQUE) citacoes[regra] ??= { ...nova };
  }
  if (!copia) return;
  for (const regra of ["referências, sem local", "referências, sem editora"]) {
    const v = citacoes[regra];
    // Um modelo da pessoa que as fixou continua mandando.
    if (objeto(v) && v.situacao === undefined && ["ABNT", "APA", "Em branco"].includes(v.de as string)) citacoes[regra] = { ...v, situacao: "ajustável" };
  }
}

/** As escolhas do trabalho (de um modelo com esse estilo) com o destaque do título: a mesma conta de regrasDaVersao70. */
export function ajustesDaVersao70(regras: Record<string, string>, estilo: string): Record<string, string> {
  const { [DESTAQUE_ATE_A_70]: destaque, ...resto } = regras;
  // Com um estilo pronto escolhido em "Como citar", o destaque não mudava nada.
  if (destaque === undefined || (regras["estilo csl"] ?? estilo) !== "abnt.csl") return resto;
  return { ...resto, ...Object.fromEntries(NO_LUGAR_DO_DESTAQUE.map((regra) => [regra, resto[regra] ?? destaque])) };
}

/** A cópia de um trabalho até a versão 69, com essas opções no valor do Em branco: o de como o trabalho já saía. */
export function copiaDaVersao69(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27O_4);
}

/** A cópia de um trabalho até a versão 68, com essas opções no valor do Em branco: o de como o trabalho já saía. */
export function copiaDaVersao68(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27O_3);
}

/** A cópia de um trabalho até a versão 63, com o algoritmo no valor do Em branco: nada nele o usa, e as saídas são as mesmas. */
export function copiaDaVersao63(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27D_2);
}

/** A cópia de um trabalho até a versão 62, com o código de programação no valor do Em branco: nada nele o usa, e as saídas são as mesmas. */
export function copiaDaVersao62(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27D);
}

/** A cópia de um trabalho até a versão 61, com as opções dos teoremas no valor do Em branco: nada nele as usa, e as saídas são as mesmas. */
export function copiaDaVersao61(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27C);
}

/** A cópia de um trabalho até a versão 60, com o recuo do parágrafo depois da equação no valor do Em branco. */
export function copiaDaVersao60(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27A_2);
}

/** A cópia de um trabalho até a versão 59, com as opções das equações no valor do Em branco: nada nele as usa, e as saídas são as mesmas. */
export function copiaDaVersao59(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_R27A);
}

/**
 * O espaço antes e depois do Texto (3n-2c, ideia 15). Até a 3n-2c, ele não
 * valia nos parágrafos do texto e chegava, por herança, à citação longa (no Em
 * branco e na APA) e às palavras-chave. Agora vale nos parágrafos (o Parágrafo
 * o herda do Texto), e o Em branco escreve o espaço da citação longa e das
 * palavras-chave, para o do Texto não vazar para elas.
 */
export const ESPACOS_QUE_VINHAM_DO_TEXTO: ReadonlyArray<readonly [string, string]> = [
  ["citacaoLonga", "espaço antes"],
  ["citacaoLonga", "espaço depois"],
  ["abertura.resumo.palavrasChave", "espaço antes"],
];
export const ESPACOS_DO_PARAGRAFO: readonly string[] = ["espaço antes", "espaço depois"];
const NENHUM_ESPACO = "nenhuma";

/**
 * A cópia do modelo de um arquivo até a versão 44, para o PDF sair igual:
 * - onde a citação longa e as palavras-chave herdavam o espaço do Texto, ele
 *   fica escrito nelas, com o mesmo valor;
 * - se o espaço do Texto não era "nenhuma", o Parágrafo fica com "nenhuma",
 *   porque os parágrafos não tinham espaço.
 * Nos modelos do Apud, o espaço do Texto é "nenhuma": só a primeira parte
 * acontece, e com o valor de hoje.
 */
export function copiaDaVersao44(copia: ModeloResolvido): ModeloResolvido {
  let valores: ValoresPorElemento | undefined;
  const escrever = (elemento: string, nome: string, valor: ValorNoModelo) => {
    valores ??= new Map([...copia.valores].map(([el, props]) => [el, new Map(props)]));
    if (!valores.has(elemento)) valores.set(elemento, new Map());
    valores.get(elemento)!.set(nome, valor);
  };
  for (const [elemento, nome] of ESPACOS_QUE_VINHAM_DO_TEXTO) {
    const valor = deOndeVem(copia, elemento, nome) === "texto" ? valorEfetivo(copia, elemento, nome) : undefined;
    if (valor) escrever(elemento, nome, valor);
  }
  for (const nome of ESPACOS_DO_PARAGRAFO) {
    const valor = valorEfetivo(copia, "paragrafo", nome);
    if (valor && valor.texto !== NENHUM_ESPACO) escrever("paragrafo", nome, { ...valor, valor: { tipo: "opcao", valor: NENHUM_ESPACO }, texto: NENHUM_ESPACO });
  }
  return valores ? { ...copia, valores } : copia;
}

/**
 * Um modelo da pessoa em JSON, de um .apudmodelo até a versão 16 (ver
 * copiaDaVersao44): se ele mesmo escreve o espaço do Texto, o Parágrafo fica
 * com "nenhuma". A citação longa e as palavras-chave recebem o valor do Texto
 * quando o modelo vem do Em branco ou da APA, onde elas o herdavam; a ABNT
 * escreve o espaço delas. Quando o modelo vem de outro modelo da pessoa que não
 * veio junto, não se sabe: ficam como estão, e o modelo de cima é convertido
 * quando ele mesmo é lido. Muda o objeto, como separadoresDaVersao43.
 */
export function espacosDaVersao16(m: unknown, deCima: readonly unknown[]): void {
  const obj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
  if (!obj(m) || !obj(m.valores) || !obj(m.valores.texto)) return;
  const valores = m.valores;
  const texto = m.valores.texto as Record<string, unknown>;
  const escritos = ESPACOS_DO_PARAGRAFO.filter((n) => obj(texto[n]));
  if (escritos.length === 0) return;
  const regras = (el: string) => (obj(valores[el]) ? (valores[el] as Record<string, unknown>) : (valores[el] = {} as Record<string, unknown>));
  for (const nome of escritos) {
    const v = texto[nome] as { valor?: unknown };
    if (v.valor !== NENHUM_ESPACO) regras("paragrafo")[nome] ??= { valor: NENHUM_ESPACO, origem: "como antes da 3n-2c: os parágrafos não tinham espaço" };
  }
  // O modelo do Apud de onde vem a cadeia.
  let de: unknown = m.herdaDe;
  for (let i = 0; i <= deCima.length && obj(de); i++) {
    const id = de.id;
    const pai = deCima.find((d) => obj(d) && d.id === id);
    if (!pai) break;
    de = (pai as Record<string, unknown>).herdaDe;
  }
  const raiz = obj(de) ? de.id : undefined;
  if (raiz !== "em-branco" && raiz !== "apa") return;
  for (const [elemento, nome] of ESPACOS_QUE_VINHAM_DO_TEXTO) {
    if (escritos.includes(nome)) regras(elemento)[nome] ??= structuredClone(texto[nome]);
  }
}

/**
 * As regras de separador (3n-2b, decisão A do Francisco, 08/12/2026): a
 * identificação das ilustrações, o apêndice e o anexo ("separador"), a função
 * na banca ("separador da função") e o termo do glossário ("separador do
 * termo"). Até a versão 43 do .apud e a 15 do .apudmodelo, o valor "travessão"
 * escrevia a meia-risca (–); agora escreve o travessão (—), e a meia-risca tem
 * o nome dela (SINAIS_DOS_SEPARADORES, modelos/elementos.ts).
 */
export const REGRAS_DE_SEPARADOR: readonly string[] = ["separador", "separador da função", "separador do termo"];

/**
 * Os valores de um modelo como estão no arquivo ({ elemento: { regra: { valor } } },
 * a cópia do .apud ou um modelo do .apudmodelo), de antes da 3n-2b: onde uma
 * regra de separador diz "travessão", passa a "meia-risca", e o PDF sai igual
 * (o "–" de antes). Muda o objeto, como copiaAntesDa5c. O modelo da ABNT que
 * vem no Apud continua com o travessão no apêndice e no anexo (NBR 14724:2024,
 * 4.2.3.3): a pessoa o recebe pelo aviso "o modelo mudou".
 */
export function separadoresDaVersao43(valores: unknown): void {
  if (typeof valores !== "object" || valores === null) return;
  for (const regras of Object.values(valores)) {
    if (typeof regras !== "object" || regras === null) continue;
    for (const nome of REGRAS_DE_SEPARADOR) {
      const v = (regras as Record<string, unknown>)[nome];
      if (typeof v === "object" && v !== null && (v as { valor?: unknown }).valor === "travessão") (v as { valor: string }).valor = "meia-risca";
    }
  }
}

/** Os ajustes de um trabalho de antes da 3n-2b: "… › separador": "travessão" passa a "meia-risca" (separadoresDaVersao43). */
export function ajustesDaVersao43(regras: Record<string, string>): Record<string, string> {
  const separador = (chave: string) => REGRAS_DE_SEPARADOR.includes(chave.split(" › ").at(-1) ?? "");
  return Object.fromEntries(Object.entries(regras).map(([chave, valor]) => [chave, valor === "travessão" && separador(chave) ? "meia-risca" : valor]));
}

/**
 * As regras das expressões latinas, que ganharam efeito na 14d-2. A cópia da
 * ABNT até a versão 38 as tinha desligadas ("só em notas de referência", sem
 * efeito): passam ao valor do Em branco, "não usar" e "itálico", porque uma
 * regra com efeito não pode estar desligada e os trabalhos de antes não usavam
 * as latinas. Ligar é escolha da pessoa, nas Escolhas do autor.
 */
export const REGRAS_LATINAS_DA_14D_2: readonly string[] = ["expressões latinas", "expressões latinas, destaque"];

/** A cópia de um trabalho até a versão 38: as propriedades da 14d-2 e as latinas no valor do Em branco (ver acima). */
export function copiaDaVersao38(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  const comAsNovas = comAsDoEmBranco(copia, emBranco, PROPRIEDADES_NOVAS_DA_14D_2);
  if (!emBranco) return comAsNovas;
  const citacoes = new Map(comAsNovas.valores.get("citacoes"));
  let mudou = false;
  for (const nome of REGRAS_LATINAS_DA_14D_2) {
    const atual = citacoes.get(nome);
    const neutro = emBranco.valores.get("citacoes")?.get(nome);
    if (!neutro || (atual && atual.situacao.tipo !== "desligada")) continue;
    const { arquivo: _arquivo, linha: _linha, ...semLugar } = neutro;
    citacoes.set(nome, semLugar);
    mudou = true;
  }
  return mudou ? { ...comAsNovas, valores: new Map([...comAsNovas.valores, ["citacoes", citacoes]]) } : comAsNovas;
}

/**
 * A cópia de um trabalho até a versão 34 com a regra que ganhou efeito na 14a
 * ligada, com o valor que tinha (ver REGRA_LIGADA_NA_14A). Vem antes das outras
 * conversões, para a das versões 5 a 18 (neutroNasDesligadas) não a trocar
 * pelo valor do Em branco.
 */
export const comARegraLigadaDa14a = (copia: ModeloResolvido): ModeloResolvido => ligadaNaCopia(copia, "citacoes", REGRA_LIGADA_NA_14A);

/** A regra que estava desligada na ABNT e ganhou efeito na 14a: na cópia, fica com o valor dela, ligada. */
export const REGRA_LIGADA_NA_14A = "sistema numérico, com notas explicativas";

/** A cópia com uma regra que estava desligada passando a valer, com o mesmo valor. */
function ligadaNaCopia(copia: ModeloResolvido, elemento: string, nome: string): ModeloResolvido {
  const v = copia.valores.get(elemento)?.get(nome);
  if (!v || v.situacao.tipo !== "desligada") return copia;
  const props = new Map(copia.valores.get(elemento));
  props.set(nome, { ...v, situacao: { tipo: "confirmada" } });
  return { ...copia, valores: new Map([...copia.valores, [elemento, props]]) };
}

/**
 * As regras da instituição com subordinação, que a cópia da APA das versões 5
 * a 18 não tem (a norma dela não as tinha). A falta delas valia o nome
 * inteiro, que é o valor do Em branco; desde a 5g-2, a APA escreve o órgão
 * mais específico (9.11). A cópia antiga ganha o valor do Em branco, e não o da
 * APA de hoje (completarCopia), para o PDF continuar igual: a mudança da APA
 * chega pelo "o modelo mudou", como numa cópia das versões de depois.
 */
export const REGRAS_DA_SUBORDINACAO: ReadonlyArray<readonly [string, string]> = [
  ["citacoes", "citação, entidade subordinada"],
  ["citacoes", "referências, entidade subordinada"],
];

/** A cópia de um trabalho das versões 5 a 18, com as regras da subordinação que faltam no valor do Em branco (ver REGRAS_DA_SUBORDINACAO). */
export function copiaDaVersao18ComASubordinacao(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  return comAsDoEmBranco(copia, emBranco, REGRAS_DA_SUBORDINACAO);
}

/**
 * Até a 5a-2, uma regra de citação "desligada" valia como se não existisse, e
 * a falta dela é hoje o valor neutro, o do Em branco. Numa cópia das versões 5
 * a 18, a regra com efeito que estava desligada passa a ter o valor do Em
 * branco que vem no Apud (com a origem de lá). Sem o Em branco, ela sai, e
 * completarCopia a traz do modelo de referência.
 */
export function neutroNasDesligadas(copia: ModeloResolvido, emBranco: ModeloResolvido | undefined): ModeloResolvido {
  const citacoes = copia.valores.get("citacoes");
  const desligadas = [...(citacoes ?? [])].filter(([nome, v]) => v.situacao.tipo === "desligada" && regraDeCitacao(nome)?.aplicada);
  if (!desligadas.length) return copia;
  const novas = new Map(citacoes);
  for (const [nome] of desligadas) {
    const neutro = emBranco?.valores.get("citacoes")?.get(nome);
    if (neutro) {
      const { arquivo: _arquivo, linha: _linha, ...semLugar } = neutro;
      novas.set(nome, semLugar);
    } else novas.delete(nome);
  }
  return { ...copia, valores: new Map([...copia.valores, ["citacoes", novas]]) };
}

/** As escolhas do trabalho que apontavam para o que mudou de lugar na etapa 3h (a forma do título da página de título). */
export function ajustesDaVersao12(regras: Record<string, string>): Record<string, string> {
  const pagina = "Abertura › Página de título › ";
  const pecas = `${pagina}Peças › `;
  const destinos: Record<string, string[]> = {
    [`${pagina}destaque do título`]: [`${pecas}Título › destaque`, `${pecas}Subtítulo › destaque`],
    [`${pagina}linhas antes do título`]: [`${pecas}Título › espaço antes`],
    [`${pagina}linhas depois do título`]: [`${pecas}Autor › espaço antes`],
  };
  const saida: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(regras)) for (const nova of destinos[chave] ?? [chave]) if (saida[nova] === undefined || nova === chave) saida[nova] = valor;
  return saida;
}

// ---------------------------------------------------------------------------
// A cópia do modelo de um arquivo das versões 5 a 11 (antes da etapa 3g)

/**
 * Na etapa 3g, a árvore ganhou propriedades novas (as listas de ilustrações e
 * de tabelas, o glossário, o apêndice e o anexo). A cópia do modelo de um
 * arquivo antigo não as tem, e nenhuma chave antiga mudou: basta completar a
 * cópia. Cada propriedade de aparência, montagem ou opções que a cópia não
 * resolve (nem no elemento nem nos de cima) vem do modelo de referência, o da
 * mesma norma que vem no Apud (ABNT, APA, ou o Em branco), com a origem e a
 * situação de lá. Nada do que a cópia já tem é trocado, então o PDF de um
 * trabalho antigo continua igual. Sem modelo de referência, a cópia fica como
 * está.
 *
 * Desde a 5a-3, entram também as regras de citação com efeito (a lista única,
 * modelos/citacoes.ts): uma cópia das versões 5 a 18 não tem as que a norma
 * dela não tinha (na APA, a "entidade subordinada"; na ABNT, a "lei"), e o
 * modelo da mesma norma dá o valor que faz o mesmo que a falta da regra fazia.
 */
export function completarCopia(copia: ModeloResolvido, referencia: ModeloResolvido | undefined): ModeloResolvido {
  if (!referencia) return copia;
  let valores: ValoresPorElemento | undefined;
  for (const e of ELEMENTOS) {
    if (e.reservado) continue;
    for (const p of e.propriedades) {
      // Das regras de citação, só as que têm efeito (desde a 5a-3, todo modelo tem um valor para elas).
      if (p.grupo === "norma" || p.reservada || (p.grupo === "citações" && !regraDeCitacao(p.nome)?.aplicada)) continue;
      if (valorEfetivo(copia, e.id, p.nome)) continue;
      const v = valorEfetivo(referencia, e.id, p.nome);
      if (!v) continue;
      valores ??= new Map([...copia.valores].map(([el, props]) => [el, new Map(props)]));
      if (!valores.has(e.id)) valores.set(e.id, new Map());
      // Como uma cópia lida do arquivo: sem a linha e o arquivo .txt de onde o valor veio.
      const { arquivo: _arquivo, linha: _linha, ...semLugar } = v;
      valores.get(e.id)!.set(p.nome, semLugar);
    }
  }
  // Um elemento novo que só muda o que herda (o Quadro da 3l-1 muda os fios da
  // Tabela) não declara propriedades: a conta de cima não o vê, porque a cópia
  // já resolve os valores dele pelo elemento de cima. Se a cópia não tem nada
  // dele, ele vem inteiro da referência (o quadro não existia, e nenhum PDF muda).
  for (const id of ELEMENTOS_QUE_SO_MUDAM_O_QUE_HERDAM) {
    const proprios = referencia.valores.get(id);
    if (copia.valores.has(id) || !proprios?.size) continue;
    valores ??= new Map([...copia.valores].map(([el, props]) => [el, new Map(props)]));
    valores.set(id, new Map([...proprios].map(([nome, v]) => [nome, (({ arquivo: _a, linha: _l, ...semLugar }) => semLugar)(v)])));
  }
  return valores ? { ...copia, valores } : copia;
}

/**
 * Os elementos que entraram depois na árvore sem propriedades próprias, só
 * mudando as de cima (completarCopia os traz inteiros para a cópia antiga).
 */
export const ELEMENTOS_QUE_SO_MUDAM_O_QUE_HERDAM = ["ilustracoes.tabela.quadro"] as const;

/** O modelo que vem no Apud para completar a cópia: o de mesmo nome, ou um da cadeia dela (o mais perto), ou o Em branco. */
export function referenciaDaCopia(copia: ModeloResolvido, embutido: (nome: string) => ModeloResolvido | undefined): ModeloResolvido | undefined {
  const nomes = [copia.identificacao.nome, ...[...copia.cadeia].reverse().map((c) => c.nome), "Em branco"];
  for (const n of nomes) {
    const m = embutido(n);
    if (m) return m;
  }
  return undefined;
}
