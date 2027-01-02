// "O modelo mudou" por dentro (parte 4a-4, decisão 4 da v2). A tela é da 4b.
//
// Cada trabalho leva uma cópia inteira do modelo, já somada (modelos/arquivo.ts).
// Quando o modelo de onde ela veio muda (uma revisão nova da ABNT, de um modelo
// da pessoa ou de um modelo de cima dele, ou do modelo de onde vêm as
// citações), o Apud compara a cópia com o modelo de agora e diz o que mudou,
// valor a valor, com o antes e o depois. A pessoa aceita ou recusa cada
// mudança, e o Apud aplica só o que ela aceitou.
//
// Como a comparação é feita:
//   - nos valores já somados (a cópia contra o modelo de agora, com todos os
//     níveis e a peça das citações): a mudança aparece uma vez, no elemento em
//     que o modelo a escreveu ("Texto › fonte"), e não em cada elemento que só
//     herda dele. O antes e o depois são o valor que vale ali (o do elemento ou
//     o herdado), com a situação (fixo, ajustável, escolha);
//   - o estilo importado (4a-3): quando o arquivo do estilo (ou do pai) mudou;
//   - a logo da instituição (decisão 5): quando o modelo trocou, pôs ou tirou
//     a logo. O nome da instituição, o curso e a cidade do modelo só
//     preenchem um trabalho novo (o trabalho é dono dos dados dele): na cópia,
//     entram sozinhos;
//   - os atalhos ("margens: 2,54 cm") não são mudanças à parte: cada valor que
//     um atalho escreveu diz o nome dele, para a tela juntar as linhas, e o
//     atalho continua valendo quando todos os valores dele ficam como ele diz.
//
// O que não muda o PDF entra sozinho, sem pergunta (decisão do Claude contada
// ao Francisco, 01/12/2026):
//   - a fonte da regra, o comentário e de qual modelo o valor vem;
//   - as anotações da norma (o grupo "norma", as propriedades reservadas e os
//     elementos guardados para depois), que o Apud ainda não aplica;
//   - a situação sozinha (fixo, ajustável, escolha), a não ser que o trabalho
//     tenha uma escolha própria naquele valor: aí a escolha pode deixar de
//     valer, e a pessoa decide.
//
// O que não muda este trabalho também entra sozinho (R8f: "nenhum trabalho abre perguntando por uma mudança que não o
// afeta"):
//   - o "existe" das peças da Abertura: só diz o que liga num trabalho novo (forma/abertura.ts, pedidoNoModelo);
//   - a página nova entre os blocos da Abertura: ela fica no trabalho, nas quebras da lista (R3g-1), e o modelo só a
//     decide quando a pessoa põe um bloco;
//   - a página de título e as peças dela, num trabalho que não tem página de título (menos o modo do artigo, que
//     também decide o cabeçalho da APA). Se a pessoa puser uma depois, ela sai como num trabalho novo.
//
// A hifenização (R23) é o contrário disso: a ABNT passou a nascer com ela, e os trabalhos que já existem ficam sem, sem
// pergunta e sem aviso (Francisco, 25/12/2026). O valor da cópia é que fica, também quando a pessoa aceita outras
// mudanças. Num modelo da pessoa, quem mudou o valor foi ela: aí o Apud pergunta, como em qualquer regra.
//
// O espaço depois das palavras-chave (R27o-2) segue a mesma regra. E os títulos que a ABNT deixou de guardar em
// maiúsculas ("RESUMO" virou "Resumo"): num trabalho com as maiúsculas ligadas, eles entram sozinhos, porque ele sai
// igual; num trabalho com elas desligadas, fica o título de antes.
//
// O que a pessoa recusou fica guardado na cópia ("recusadas", .apud versão 23),
// com o valor recusado: o Apud não pergunta de novo, a não ser que o modelo
// mude aquele valor outra vez (decisão do Claude contada ao Francisco).
//
// Este módulo é conta pura: recebe a cópia e o modelo de agora (achado por
// modeloAtualDaCopia) e devolve a lista e o modelo novo.

import type { Situacao } from "../perfis/tipos";
import { estilosNecessarios, fichaDoEstilo, type EstiloDoModelo } from "../citacoes/estilo-importado";
import type { Trabalho } from "../arquivos/formato";
import { aplicarAjustes, camadaDosAjustes, destinoDaEscolha, nomeDasParadas } from "./ajustes";
import { atalho as definicaoDoAtalho, elementoPeloId, propriedade as definicaoDaPropriedade, linhagem } from "./elementos";
import { ehCodigoDaPessoa } from "./arquivo-de-modelo";
import { valorEfetivo } from "./herdar";
import { emMaiusculas, maiusculasNosSemNumero } from "./titulos";
import { IMAGENS_DO_MODELO } from "./tipos";
import type { ImagemDoModelo, DadosDaInstituicao, IdentificacaoDoModelo, ModeloResolvido, Recusada, ValorNoModelo, ValoresPorElemento } from "./tipos";

/** Um lado da mudança: o valor que vale ali (o do próprio elemento, ou o herdado de um elemento de cima). */
export interface LadoDaMudanca {
  texto: string;
  situacao: Situacao;
  /** De onde vem na norma ("NBR 14724:2024 (UFV 2026)"). */
  origem: string;
  /** O modelo que dá o valor ("ABNT", "Em branco"). */
  de: string;
  /** O comentário do modelo sobre o valor (a decisão por trás dele), quando há. */
  nota?: string;
  /** O valor vem de um elemento de cima (o Nível 2 seguindo os Títulos): o id dele. */
  herdadoDe?: string;
}

/** Uma mudança num valor de um elemento. */
export interface MudancaNoValor {
  tipo: "valor";
  /** "titulos.nivel1 › destaque": o que se passa em `aceitas`. */
  chave: string;
  elemento: string;
  propriedade: string;
  /** Sem `antes`: o valor não existia (uma regra nova). */
  antes?: LadoDaMudanca;
  /** Sem `depois`: o modelo tirou o valor, e nada mais vale ali. */
  depois?: LadoDaMudanca;
  /** O modelo que fez a mudança: o que dá o valor novo (ou o que dava o valor que saiu). */
  quem: string;
  /** O atalho do modelo de agora que escreveu o valor novo ("margens"): a tela junta as linhas dele. */
  atalho?: string;
  /** O trabalho tem uma escolha própria aqui (o valor dela): ela continua valendo por cima. */
  escolhaDoTrabalho?: string;
}

/** O arquivo de um estilo importado (ou do pai) que mudou. */
export interface MudancaNoEstilo {
  tipo: "estilo";
  /** "estilo › revista-x.csl". */
  chave: string;
  /** O nome do arquivo ("revista-x.csl"). */
  nome: string;
  /** O nome do estilo para a pessoa, antes e depois (o `<title>`). */
  antes: string;
  depois: string;
  quem: string;
}

/**
 * A logo da instituição que o modelo trocou, pôs ou tirou (os dados da
 * instituição, 4a-4). Desde a 3n-1a, também a imagem de fundo e, desde a R27o-4, a segunda logo: a chave diz qual.
 */
export interface MudancaNaLogo {
  tipo: "logo";
  chave: ImagemDoModelo;
  /** O código e o nome do arquivo da logo de antes e da de agora. Sem um deles: o modelo pôs ou tirou a logo. */
  antes?: { id: string; nome?: string };
  depois?: { id: string; nome?: string };
  quem: string;
}

export type Mudanca = MudancaNoValor | MudancaNoEstilo | MudancaNaLogo;

/** A chave da mudança na logo, para `aceitas`. */
export const CHAVE_DA_LOGO = "logo";

/** A recusa de uma imagem do modelo: o código da imagem nova (vazio: a pessoa recusou tirar a imagem). */
function recusaDaImagem(qual: ImagemDoModelo, id: string): Recusada {
  return qual === "logo" ? { logo: id } : qual === "segundaLogo" ? { segundaLogo: id } : { imagemDeFundo: id };
}

/** A revisão de um modelo da cadeia: a da cópia e a de agora. */
export interface RevisaoNaCadeia {
  id: string;
  nome: string;
  /** O nome que a cópia tinha, quando o modelo foi renomeado. */
  nomeAntes?: string;
  /** Sem `antes`: o modelo entrou na cadeia agora. */
  antes?: number;
  /** Sem `agora`: o modelo saiu da cadeia. */
  agora?: number;
  /** Quando a revisão mudou: a nota da revisão de agora (o que o autor do modelo diz que mudou). */
  nota?: string;
}

export interface ModeloMudou {
  /** A cadeia, da raiz até o modelo do trabalho, com as revisões de antes e de agora. */
  cadeia: RevisaoNaCadeia[];
  /** O que a pessoa precisa decidir, na ordem dos elementos. Vazia: tudo entra sozinho. */
  perguntar: Mudanca[];
  /** Quantas mudanças entram sozinhas (não mudam o PDF). */
  sozinhas: number;
  /** Quantas mudanças a pessoa já tinha recusado e continuam iguais: não são perguntadas de novo. */
  jaRecusadas: number;
}

const SEP = " › ";
export const chaveDoValor = (elemento: string, propriedade: string) => `${elemento}${SEP}${propriedade}`;
export const chaveDoEstilo = (nome: string) => `estilo${SEP}${nome}`;

/** Um valor sem o lugar no arquivo .txt de onde veio (como fica na cópia). */
function semLugar(v: ValorNoModelo): ValorNoModelo {
  const { arquivo: _arquivo, linha: _linha, ...resto } = v;
  return resto;
}

const mesmaSituacao = (a: Situacao, b: Situacao) => JSON.stringify(a) === JSON.stringify(b);

/** Os dois valores são iguais em tudo o que a cópia guarda. */
function mesmoValor(a: ValorNoModelo | undefined, b: ValorNoModelo | undefined): boolean {
  if (!a || !b) return a === b;
  return a.texto === b.texto && a.origem === b.origem && a.de === b.de && (a.nota ?? "") === (b.nota ?? "") && (a.atalho ?? "") === (b.atalho ?? "") && mesmaSituacao(a.situacao, b.situacao);
}

function lado(m: ModeloResolvido, elemento: string, propriedade: string): LadoDaMudanca | undefined {
  const v = valorEfetivo(m, elemento, propriedade);
  if (!v) return undefined;
  const herdadoDe = linhagem(elemento).find((e) => m.valores.get(e.id)?.has(propriedade))?.id;
  return { texto: v.texto, situacao: v.situacao, origem: v.origem, de: v.de, ...(v.nota ? { nota: v.nota } : {}), ...(herdadoDe && herdadoDe !== elemento ? { herdadoDe } : {}) };
}

/** A impressão digital de um texto (cyrb53), para lembrar um estilo recusado sem guardar o arquivo inteiro. */
export function impressaoDigital(texto: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `c-${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)}`;
}

/** O valor recusado de uma mudança num valor: o texto que valeria (vazio, se nada) e a situação. */
function recusaDoValor(m: MudancaNoValor): Recusada {
  return { elemento: m.elemento, propriedade: m.propriedade, valor: m.depois?.texto ?? "", situacao: m.depois?.situacao ?? { tipo: "confirmada" } };
}

function mesmaRecusa(a: Recusada, b: Recusada): boolean {
  if ("logo" in a || "logo" in b) return "logo" in a && "logo" in b && a.logo === b.logo;
  if ("imagemDeFundo" in a || "imagemDeFundo" in b) return "imagemDeFundo" in a && "imagemDeFundo" in b && a.imagemDeFundo === b.imagemDeFundo;
  if ("segundaLogo" in a || "segundaLogo" in b) return "segundaLogo" in a && "segundaLogo" in b && a.segundaLogo === b.segundaLogo;
  if ("estilo" in a || "estilo" in b) return "estilo" in a && "estilo" in b && a.estilo === b.estilo && a.impressao === b.impressao;
  return a.elemento === b.elemento && a.propriedade === b.propriedade && a.valor === b.valor && mesmaSituacao(a.situacao, b.situacao);
}

/** A escolha do trabalho que vale neste valor (pelo caminho do elemento ou, nas citações, pelo nome da regra), se houver. */
function escolhaDoTrabalho(ajustes: Record<string, string>, elemento: string, propriedade: string): string | undefined {
  for (const [chave, valor] of Object.entries(ajustes)) {
    const d = destinoDaEscolha(chave);
    if (!d || d.elemento !== elemento) continue;
    if (definicaoDaPropriedade(d.elemento, d.propriedade)?.nome === propriedade) return valor;
    const at = definicaoDoAtalho(d.elemento, d.propriedade);
    if (at && !definicaoDaPropriedade(d.elemento, d.propriedade)) {
      const lido = at.tipo.ler(valor, at.nome);
      if (lido.ok && at.expandir(lido.valor, lido.texto).some(([p]) => p === propriedade)) return valor;
    }
  }
  return undefined;
}

/** A mudança não muda o PDF: a anotação da norma, uma regra guardada para depois. */
function soAnotacao(elemento: string, propriedade: string): boolean {
  if (elementoPeloId(elemento)?.reservado) return true;
  const def = definicaoDaPropriedade(elemento, propriedade);
  return !def || def.grupo === "norma" || !!def.reservada;
}

/**
 * O que o trabalho tem, para não perguntar por uma mudança que não o afeta (R8f). Sem isto (a conta sem o trabalho), só o
 * "existe" entra sozinho.
 */
export interface OQueOTrabalhoTem {
  paginaDeTitulo: boolean;
}

/** O que o trabalho tem, lido do documento dele. */
export function oQueOTrabalhoTem(t: Partial<Pick<Trabalho, "documento">>): OQueOTrabalhoTem | undefined {
  // Sem o documento (uma conta só com o modelo), não se sabe: tudo o que muda o PDF é perguntado.
  return t.documento && { paginaDeTitulo: t.documento.blocos.some((b) => b.tipo === "paginaDeTitulo") };
}

const DA_PAGINA_DE_TITULO = "abertura.paginaDeTitulo";
/** O modo do artigo também decide o cabeçalho com o título curto (a APA), mesmo sem a página de título. */
const MODO_DO_ARTIGO = "modo quando o trabalho é artigo";

/** A mudança não muda este trabalho (R8f): entra sozinha. */
function naoAfetaOTrabalho(elemento: string, propriedade: string, tem: OQueOTrabalhoTem | undefined): boolean {
  if (propriedade === "existe" && elemento.startsWith("abertura.")) return true;
  // R14h: se o trabalho novo começa pelo título. O bloco de um trabalho que já existe é da pessoa.
  if (elemento === "titulos.repetido") return true;
  // A página nova entre os blocos da Abertura fica na lista do trabalho, como as quebras (R3g-1): o modelo só a decide
  // quando a pessoa põe um bloco.
  if (propriedade === "página nova" && (elemento === "abertura" || elemento.startsWith("abertura."))) return true;
  if (!tem || tem.paginaDeTitulo) return false;
  const daPagina = elemento === DA_PAGINA_DE_TITULO || elemento.startsWith(`${DA_PAGINA_DE_TITULO}.`);
  return daPagina && propriedade !== MODO_DO_ARTIGO;
}

/** O que um modelo do Apud passou a dizer só para os trabalhos novos (R23): na cópia de um trabalho, fica o valor de antes. */
const SO_NOS_TRABALHOS_NOVOS: ReadonlySet<string> = new Set([chaveDoValor("texto", "hifenização"), chaveDoValor("abertura.resumo.palavrasChave", "espaço depois"), chaveDoValor("ilustracoes.tabela", "tabela curta")]);

/**
 * A ABNT deixou de guardar os títulos sem número em maiúsculas ("RESUMO" virou "Resumo", R27o-2): quem as põe é a opção.
 * É o mesmo título, com outras letras.
 */
const soAsMaiusculas = (elemento: string, propriedade: string, antes: LadoDaMudanca | undefined, depois: LadoDaMudanca | undefined): boolean =>
  (elemento === "referencias" || elemento.startsWith("abertura.") || elemento.startsWith("depois.")) &&
  propriedade.startsWith("título") &&
  !!antes &&
  !!depois &&
  antes.texto !== depois.texto &&
  antes.texto === emMaiusculas(depois.texto);

/** O valor vem de um modelo da pessoa, e não de um que vem no Apud. */
const daPessoa = (m: ModeloResolvido, l: LadoDaMudanca | undefined): boolean => !!l && [m.identificacao, ...m.cadeia].some((c) => c.nome === l.de && ehCodigoDaPessoa(c.id));

/** A cadeia de agora com as revisões da cópia (e os modelos que saíram dela, no fim). */
function revisoes(copia: ModeloResolvido, atual: ModeloResolvido): RevisaoNaCadeia[] {
  const antes = new Map(copia.cadeia.map((c) => [c.id, c]));
  const saida: RevisaoNaCadeia[] = atual.cadeia.map((c) => {
    const a = antes.get(c.id);
    return {
      id: c.id,
      nome: c.nome,
      ...(a && a.nome !== c.nome ? { nomeAntes: a.nome } : {}),
      ...(a ? { antes: a.revisao } : {}),
      agora: c.revisao,
      ...(a?.revisao !== c.revisao ? { nota: c.notaDaRevisao } : {}),
    };
  });
  const agora = new Set(atual.cadeia.map((c) => c.id));
  for (const c of copia.cadeia) if (!agora.has(c.id)) saida.push({ id: c.id, nome: c.nome, antes: c.revisao });
  return saida;
}

/**
 * As normas e o dia da conferência (17b) são só do cartão e não vão para o .apud
 * nem para o .apudmodelo: a cópia do trabalho nunca os tem, e eles não contam
 * como mudança da ficha.
 */
const semAsNormas = ({ normas: _normas, conferidoEm: _conferidoEm, ...resto }: IdentificacaoDoModelo) => resto;
const mesmaFicha = (a: IdentificacaoDoModelo, b: IdentificacaoDoModelo) => JSON.stringify(semAsNormas(a)) === JSON.stringify(semAsNormas(b));

/** Os estilos que o modelo usa, por nome. */
function estilosUsados(m: ModeloResolvido): Map<string, EstiloDoModelo> {
  const nome = m.valores.get("citacoes")?.get("estilo csl")?.texto;
  return new Map(estilosNecessarios(m.estilos ?? [], nome).map((e) => [e.nome, e]));
}

const tituloDoEstilo = (e: EstiloDoModelo) => {
  const f = fichaDoEstilo(e.conteudo);
  return typeof f === "string" ? e.nome : f.titulo;
};

interface Comparacao {
  mudou: ModeloMudou;
  /** Os valores que ficam como na cópia: os que a pessoa já tinha recusado e os que só valem nos trabalhos novos. */
  manter: Set<string>;
  /** As recusas que continuam valendo. */
  recusasQueFicam: Recusada[];
  /** Algo muda no modelo do trabalho (mesmo que nada seja perguntado). */
  algumaCoisa: boolean;
}

function comparar(copia: ModeloResolvido, atual: ModeloResolvido, ajustes: Record<string, string>, tem?: OQueOTrabalhoTem): Comparacao {
  const recusadas = copia.recusadas ?? [];
  const perguntar: Mudanca[] = [];
  const manter = new Set<string>();
  const recusasQueFicam: Recusada[] = [];
  let sozinhas = 0;
  let jaRecusadas = 0;

  // Os valores, na ordem dos elementos de agora e depois os que só a cópia tem.
  const maiusculasLigadas = maiusculasNosSemNumero(aplicarAjustes(copia, ajustes).modelo);
  const chaves: Array<[string, string]> = [];
  const vistas = new Set<string>();
  for (const m of [atual, copia]) {
    for (const [el, props] of m.valores) {
      for (const p of props.keys()) {
        const k = chaveDoValor(el, p);
        if (vistas.has(k)) continue;
        vistas.add(k);
        chaves.push([el, p]);
      }
    }
  }
  for (const [elemento, propriedade] of chaves) {
    const proprioAntes = copia.valores.get(elemento)?.get(propriedade);
    const proprioDepois = atual.valores.get(elemento)?.get(propriedade);
    if (mesmoValor(proprioAntes, proprioDepois && semLugar(proprioDepois))) continue;
    const antes = lado(copia, elemento, propriedade);
    const depois = lado(atual, elemento, propriedade);
    const escolha = escolhaDoTrabalho(ajustes, elemento, propriedade);
    const mesmoTexto = (antes?.texto ?? null) === (depois?.texto ?? null);
    const situacaoIgual = !antes || !depois || mesmaSituacao(antes.situacao, depois.situacao);
    // Com as maiúsculas ligadas, o trabalho sai igual com os dois: entra sozinho. Com elas desligadas, ele fica como está.
    const outrasLetras = soAsMaiusculas(elemento, propriedade, antes, depois) && !daPessoa(copia, antes) && !daPessoa(atual, depois);
    if (outrasLetras && situacaoIgual && maiusculasLigadas) {
      sozinhas++;
      continue;
    }
    if (outrasLetras || (SO_NOS_TRABALHOS_NOVOS.has(chaveDoValor(elemento, propriedade)) && !mesmoTexto && !daPessoa(copia, antes) && !daPessoa(atual, depois))) {
      manter.add(chaveDoValor(elemento, propriedade));
      // Fica na cópia como uma recusa, sem pergunta: assim o "Salvar como modelo" escreve o valor de antes no modelo novo.
      recusasQueFicam.push({ elemento, propriedade, valor: depois?.texto ?? "", situacao: depois?.situacao ?? { tipo: "confirmada" } });
      continue;
    }
    if (soAnotacao(elemento, propriedade) || naoAfetaOTrabalho(elemento, propriedade, tem) || (mesmoTexto && (situacaoIgual || escolha === undefined))) {
      sozinhas++;
      continue;
    }
    const mudanca: MudancaNoValor = {
      tipo: "valor",
      chave: chaveDoValor(elemento, propriedade),
      elemento,
      propriedade,
      ...(antes ? { antes } : {}),
      ...(depois ? { depois } : {}),
      quem: (depois ?? antes)!.de,
      ...(proprioDepois?.atalho ? { atalho: proprioDepois.atalho } : {}),
      ...(escolha !== undefined ? { escolhaDoTrabalho: escolha } : {}),
    };
    const recusa = recusaDoValor(mudanca);
    const jaRecusada = recusadas.find((r) => mesmaRecusa(r, recusa));
    if (jaRecusada) {
      jaRecusadas++;
      manter.add(mudanca.chave);
      recusasQueFicam.push(jaRecusada);
      continue;
    }
    perguntar.push(mudanca);
  }

  // O estilo importado: o arquivo (ou o do pai) com o mesmo nome e outro conteúdo.
  const usadosAntes = estilosUsados(copia);
  for (const [nome, depois] of estilosUsados(atual)) {
    const antes = usadosAntes.get(nome);
    if (!antes || antes.conteudo === depois.conteudo) continue;
    const recusa: Recusada = { estilo: nome, impressao: impressaoDigital(depois.conteudo) };
    const jaRecusada = recusadas.find((r) => mesmaRecusa(r, recusa));
    if (jaRecusada) {
      jaRecusadas++;
      manter.add(chaveDoEstilo(nome));
      recusasQueFicam.push(jaRecusada);
      continue;
    }
    const quem = atual.valores.get("citacoes")?.get("estilo csl")?.de ?? atual.identificacao.nome;
    perguntar.push({ tipo: "estilo", chave: chaveDoEstilo(nome), nome, antes: tituloDoEstilo(antes), depois: tituloDoEstilo(depois), quem });
  }

  // A logo da instituição e a imagem de fundo (3n-1a): o código da imagem é tirado do conteúdo, então outro código é
  // outra imagem.
  for (const qual of IMAGENS_DO_MODELO) {
    const imagemAntes = copia.dadosDaInstituicao?.[qual];
    const imagemDepois = atual.dadosDaInstituicao?.[qual];
    if ((imagemAntes?.id ?? "") === (imagemDepois?.id ?? "")) continue;
    const recusa = recusaDaImagem(qual, imagemDepois?.id ?? "");
    const jaRecusada = recusadas.find((r) => mesmaRecusa(r, recusa));
    if (jaRecusada) {
      jaRecusadas++;
      manter.add(qual);
      recusasQueFicam.push(jaRecusada);
    } else {
      const ficha = (l: { id: string; nome?: string }) => ({ id: l.id, ...(l.nome ? { nome: l.nome } : {}) });
      perguntar.push({ tipo: "logo", chave: qual, ...(imagemAntes ? { antes: ficha(imagemAntes) } : {}), ...(imagemDepois ? { depois: ficha(imagemDepois) } : {}), quem: atual.identificacao.nome });
    }
  }
  // O nome da instituição, o curso e a cidade só preenchem um trabalho novo: entram sozinhos.
  const textos = (m: ModeloResolvido) => JSON.stringify(["instituicao", "curso", "cidade"].map((c) => m.dadosDaInstituicao?.[c as "curso"] ?? null));
  if (textos(copia) !== textos(atual)) sozinhas++;

  const cadeia = revisoes(copia, atual);
  const outraFicha = !mesmaFicha(copia.identificacao, atual.identificacao) || copia.cadeia.length !== atual.cadeia.length || copia.cadeia.some((c, i) => !mesmaFicha(c, atual.cadeia[i]));
  const nomesDosAtalhos = (m: ModeloResolvido) => [...m.atalhos].flatMap(([e, p]) => [...p.keys()].map((n) => chaveDoValor(e, n))).sort().join("\n");
  const outrosAtalhos = nomesDosAtalhos(copia) !== nomesDosAtalhos(atual);
  const recusasMudaram = recusasQueFicam.length !== recusadas.length;
  const algumaCoisa = perguntar.length > 0 || sozinhas > 0 || outraFicha || outrosAtalhos || recusasMudaram;
  return { mudou: { cadeia, perguntar, sozinhas, jaRecusadas }, manter, recusasQueFicam, algumaCoisa };
}

/**
 * O que mudou no modelo de um trabalho: a cópia (do .apud) contra o modelo de
 * agora (o mesmo modelo, achado por modeloAtualDaCopia). Sem nada que mude o
 * trabalho, devolve undefined: não há o que avisar nem o que gravar.
 * `ajustes` são as escolhas do trabalho nesse modelo (para avisar quando
 * uma delas cai num valor que mudou).
 *
 * Quando há mudanças, mas nenhuma para perguntar (só o que não muda o PDF,
 * uma revisão nova sem diferença, um modelo renomeado), `perguntar` vem
 * vazia: o Apud aplica sozinho, com aplicarMudancas(copia, atual, []).
 */
export function oQueMudou(copia: ModeloResolvido, atual: ModeloResolvido, ajustes: Record<string, string> = {}, tem?: OQueOTrabalhoTem): ModeloMudou | undefined {
  const c = comparar(copia, atual, ajustes, tem);
  return c.algumaCoisa ? c.mudou : undefined;
}

/**
 * A cópia nova do modelo do trabalho: o modelo de agora, com as mudanças que
 * a pessoa não aceitou voltando ao que eram na cópia. `aceitas` são as chaves
 * das mudanças aceitas (MudancaNoValor.chave, MudancaNoEstilo.chave); as que
 * foram perguntadas e não estão nela ficam recusadas e guardadas na cópia,
 * com o valor recusado. As que a pessoa já tinha recusado e continuam iguais
 * ficam como estavam, sem pergunta.
 *
 * A ficha e a cadeia passam a ser as de agora: na próxima vez, só uma
 * revisão nova (ou um valor recusado que mudou de novo) faz o Apud perguntar.
 */
export function aplicarMudancas(
  copia: ModeloResolvido,
  atual: ModeloResolvido,
  aceitas: Iterable<string>,
  ajustes: Record<string, string> = {},
  tem?: OQueOTrabalhoTem,
): ModeloResolvido {
  const { mudou, manter, recusasQueFicam } = comparar(copia, atual, ajustes, tem);
  const sim = new Set(aceitas);
  const recusadasAgora: Recusada[] = [...recusasQueFicam];
  const deVolta = new Set(manter);
  for (const m of mudou.perguntar) {
    if (sim.has(m.chave)) continue;
    deVolta.add(m.chave);
    recusadasAgora.push(
      m.tipo === "valor" ? recusaDoValor(m) : m.tipo === "logo" ? recusaDaImagem(m.chave, m.depois?.id ?? "") : { estilo: m.nome, impressao: impressaoDigital(estilosUsados(atual).get(m.nome)!.conteudo) },
    );
  }

  // Os valores: os de agora, e os recusados de volta como estavam na cópia (ou sem valor, se a cópia não tinha).
  const valores: ValoresPorElemento = new Map([...atual.valores].map(([el, props]) => [el, new Map([...props].map(([p, v]) => [p, semLugar(v)]))]));
  for (const chave of deVolta) {
    if (chave.startsWith(chaveDoEstilo("")) || (IMAGENS_DO_MODELO as readonly string[]).includes(chave)) continue;
    const [elemento, propriedade] = chave.split(SEP);
    const antes = copia.valores.get(elemento)?.get(propriedade);
    if (antes) {
      if (!valores.has(elemento)) valores.set(elemento, new Map());
      valores.get(elemento)!.set(propriedade, antes);
    } else valores.get(elemento)?.delete(propriedade);
  }
  for (const [el, props] of [...valores]) if (!props.size) valores.delete(el);

  // Os atalhos que continuam valendo: os de agora (ou, se não, os da cópia) cujos valores ficaram como o atalho diz.
  const atalhos: ValoresPorElemento = new Map();
  for (const fonte of [atual.atalhos, copia.atalhos]) {
    for (const [el, props] of fonte) {
      for (const [nome, v] of props) {
        if (atalhos.get(el)?.has(nome) || !atalhoValeEm(valores, el, nome, v)) continue;
        if (!atalhos.has(el)) atalhos.set(el, new Map());
        atalhos.get(el)!.set(nome, semLugar(v));
      }
    }
  }

  // Os estilos: os de agora, menos os recusados, que voltam como estavam.
  const recusados = new Set([...deVolta].filter((k) => k.startsWith(chaveDoEstilo(""))).map((k) => k.slice(chaveDoEstilo("").length)));
  const porNome = new Map<string, EstiloDoModelo>();
  for (const e of copia.estilos ?? []) porNome.set(e.nome, e);
  for (const e of atual.estilos ?? []) if (!recusados.has(e.nome)) porNome.set(e.nome, e);
  const estilos = estilosNecessarios([...porNome.values()], valores.get("citacoes")?.get("estilo csl")?.texto).map(({ nome, conteudo }) => ({ nome, conteudo }));

  // Os dados da instituição: os de agora; a logo e a imagem de fundo recusadas voltam como estavam.
  const { logo: _logo, imagemDeFundo: _fundo, segundaLogo: _segunda, ...textosAgora } = atual.dadosDaInstituicao ?? {};
  const dadosDaInstituicao: DadosDaInstituicao = { ...textosAgora };
  for (const qual of IMAGENS_DO_MODELO) {
    const imagem = deVolta.has(qual) ? copia.dadosDaInstituicao?.[qual] : atual.dadosDaInstituicao?.[qual];
    if (imagem) dadosDaInstituicao[qual] = imagem;
  }

  return {
    identificacao: atual.identificacao,
    cadeia: atual.cadeia,
    valores,
    atalhos,
    ...(estilos.length ? { estilos } : {}),
    ...(Object.keys(dadosDaInstituicao).length ? { dadosDaInstituicao } : {}),
    ...(recusadasAgora.length ? { recusadas: recusadasAgora } : {}),
  };
}

/** O atalho escrito com o valor `v` ainda vale: cada propriedade dele tem, no próprio elemento, o valor que ele escreve. */
function atalhoValeEm(valores: ValoresPorElemento, elemento: string, nome: string, v: ValorNoModelo): boolean {
  const def = definicaoDoAtalho(elemento, nome);
  if (!def) return false;
  return def.expandir(v.valor, v.texto).every(([p, texto]) => {
    const tipo = definicaoDaPropriedade(elemento, p)?.tipo;
    const lido = tipo?.ler(texto, p);
    return !!lido?.ok && valores.get(elemento)?.get(p)?.texto === lido.texto;
  });
}

/**
 * O modelo de agora de onde a cópia de um trabalho veio: um modelo da pessoa,
 * pelo código (que não muda quando ele é renomeado), ou um que vem no Apud,
 * pelo nome. Sem ele (o modelo foi apagado, o trabalho veio de outra pessoa,
 * o modelo tem erros), o trabalho fica com a cópia, e não há o que comparar.
 */
export function modeloAtualDaCopia(
  copia: ModeloResolvido,
  embutido: (nome: string) => ModeloResolvido | undefined,
  daPessoa: ReadonlyArray<{ modelo?: { identificacao: { id: string } }; resolvido?: ModeloResolvido }> = [],
): ModeloResolvido | undefined {
  const { id, nome } = copia.identificacao;
  if (ehCodigoDaPessoa(id)) return daPessoa.find((m) => m.modelo?.identificacao.id === id)?.resolvido;
  const achado = embutido(nome);
  return achado && achado.identificacao.id === id ? achado : undefined;
}

/**
 * O que mudou no modelo de um trabalho, com as escolhas dele (oQueMudou). Com o documento, o que não o afeta entra
 * sozinho (R8f).
 */
export function oQueMudouNoTrabalho(t: Pick<Trabalho, "modelo" | "ajustes"> & Partial<Pick<Trabalho, "documento">>, atual: ModeloResolvido): ModeloMudou | undefined {
  return oQueMudou(t.modelo, atual, t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento ? oQueOTrabalhoTem({ documento: t.documento }) : undefined);
}

/**
 * O trabalho com a cópia nova do modelo (aplicarMudancas). Duas arrumações
 * nas escolhas do trabalho, que são guardadas pelo nome do modelo:
 *   - um modelo da pessoa renomeado leva as escolhas para o nome novo (antes,
 *     elas ficavam no nome velho e deixavam de valer);
 *   - uma escolha que o modelo novo não aceita mais (a pessoa aceitou que o
 *     valor ficasse fixo na norma) sai, e volta em `escolhasQueSairam`, para
 *     a tela contar. As outras continuam.
 */
export function trabalhoComModeloNovo(t: Trabalho, atual: ModeloResolvido, aceitas: Iterable<string>): { trabalho: Trabalho; escolhasQueSairam: string[] } {
  const nomeAntes = t.modelo.identificacao.nome;
  const nomeAgora = atual.identificacao.nome;
  const doModelo = t.ajustes[nomeAntes] ?? {};
  const modelo = aplicarMudancas(t.modelo, atual, aceitas, doModelo, oQueOTrabalhoTem(t));
  const ficam: Record<string, string> = {};
  const escolhasQueSairam: string[] = [];
  for (const [chave, valor] of Object.entries(doModelo)) {
    if (!camadaDosAjustes(modelo, { [chave]: valor }).recusadas.length) ficam[chave] = valor;
    else escolhasQueSairam.push(chave);
  }
  const ajustes = { ...t.ajustes };
  delete ajustes[nomeAntes];
  if (Object.keys(ficam).length) ajustes[nomeAgora] = ficam;
  // As que não valiam antes da R27o-4 acompanham o nome do modelo.
  const paradas = ajustes[nomeDasParadas(nomeAntes)];
  if (paradas && nomeAgora !== nomeAntes) {
    delete ajustes[nomeDasParadas(nomeAntes)];
    ajustes[nomeDasParadas(nomeAgora)] = paradas;
  }
  return { trabalho: { ...t, modelo, ajustes }, escolhasQueSairam };
}
