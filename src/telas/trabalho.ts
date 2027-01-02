// O trabalho novo e os dados do trabalho, em funções puras (testadas sem navegador).
//
// O assistente de "Novo trabalho" e as Configurações usam estas funções: elas
// decidem quais elementos ligam sozinhos para cada tipo e norma, limpam o que a
// pessoa digitou e montam o trabalho que vai para o arquivo. A forma de cada
// elemento na página não está aqui: vem do modelo da norma.

import { comOTitulo, comUmEspaco, temAparencia, trechosDoTitulo } from "../documento/titulo-com-forma";
import { textoDe } from "../documento/lista";
import { listaDaAbertura } from "../forma/abertura-na-lista";
import { comecandoPeloTitulo } from "../forma/titulo-do-comeco";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";
import type { Trabalho } from "../arquivos/formato";
import {
  aberturaVazia,
  adicionarAAbertura,
  documentoVazio,
  ordenarAbertura,
  reordenarAutores,
  reordenarCoorientadores,
  PARTES_DA_NOTA_DO_AUTOR,
  type Abertura,
  type Bloco,
  type BlocoDaAbertura,
  type DadosDoTrabalho,
  type Imagem,
  type MembroDaBanca,
  type NotaDoAutor,
  type Data,
  type Referencia,
  type Resumo,
  type TipoDeTrabalho,
} from "../documento/modelo";
import { pedidoNoModelo, type ElementoDaAbertura } from "../forma/abertura";
import { blocosDoTipo, nomeDoTipo, TIPOS_DE_TRABALHO_DESCRITOS, descricaoDoTipo } from "../documento/tipos-de-trabalho";
import type { ModeloResolvido } from "../modelos/tipos";

/** Os tipos, na ordem do Novo trabalho e das Configurações (R3g-4: a lista única, em documento/tipos-de-trabalho.ts). */
export const TIPOS = TIPOS_DE_TRABALHO_DESCRITOS;

export { nomeDoTipo };

/**
 * Quais elementos ligam sozinhos num trabalho novo: os que a linha do tipo diz
 * (documento/tipos-de-trabalho.ts), se a norma os pede. É só o ponto de
 * partida: a pessoa liga e desliga o que quiser na Abertura, no alto do texto.
 *   - ABNT: o trabalho de disciplina e os que se comportam como ele começam com
 *     capa e folha de rosto; o estágio e o TCC também com sumário. O artigo, a
 *     resenha e o fichamento começam com o título e a autoria no alto do texto
 *     (a página de título "só em artigo", que não ocupa uma página própria;
 *     R8f, NBR 6022).
 *   - APA: a página de título liga em todos os tipos.
 *   - "Sem tipo": nada liga, em nenhuma norma.
 * Só liga o que a norma pede (a APA não pede capa nem sumário). Qualquer
 * elemento entra depois, em qualquer norma.
 */
export function aberturaPadrao(tipo: TipoDeTrabalho, modelo: ModeloResolvido): Abertura {
  const tem = pedidoNoModelo(modelo, tipo);
  let a = aberturaVazia();
  for (const peca of descricaoDoTipo(tipo).abertura) if (tem(peca)) a = adicionarAAbertura(a, peca);
  return a;
}

/** Os elementos que a norma pede (o que ela põe de início). Não é um limite: tudo pode entrar em qualquer norma. */
export function elementosDaNorma(modelo: ModeloResolvido, tipo?: TipoDeTrabalho): Record<ElementoDaAbertura["tipo"], boolean> {
  const tem = pedidoNoModelo(modelo, tipo);
  return {
    capa: tem("capa"),
    folhaDeRosto: tem("folhaDeRosto"),
    fichaCatalografica: tem("fichaCatalografica"),
    paginaDeTitulo: tem("paginaDeTitulo"),
    errata: tem("errata"),
    folhaDeAprovacao: tem("folhaDeAprovacao"),
    dedicatoria: tem("dedicatoria"),
    agradecimentos: tem("agradecimentos"),
    epigrafe: tem("epigrafe"),
    resumo: tem("resumo"),
    listaDeIlustracoes: tem("listaDeIlustracoes"),
    listaDeTabelas: tem("listaDeTabelas"),
    listaDeSiglas: tem("listaDeSiglas"),
    listaDeSimbolos: tem("listaDeSimbolos"),
    sumario: tem("sumario"),
    paginaEmBranco: tem("paginaEmBranco"),
  };
}

/** Tira espaços sobrando; texto vazio vira undefined. */
const limpo = (s: string | undefined): string | undefined => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t ? t : undefined;
};

/**
 * Os dados como a pessoa digitou, arrumados: sem espaços sobrando, sem autor
 * em branco, campos vazios saem do objeto (o arquivo guarda só o que existe).
 * A natureza mantém as quebras e só perde os espaços das pontas.
 */
export function limparDados(d: DadosDoTrabalho): DadosDoTrabalho {
  // Os autores em branco saem; as afiliações acompanham a nova posição de cada autor (etapa 3k-1b).
  const ficam = d.autores.flatMap((a, i) => (limpo(a) ? [i] : []));
  // R27o-4: os coorientadores em branco também, com a banca acompanhando.
  const comAutores = reordenarCoorientadores(reordenarAutores(d, ficam), (d.coorientadores ?? []).flatMap((c, i) => (limpo(c) ? [i] : [])));
  const saida: DadosDoTrabalho = {
    tipo: d.tipo,
    idioma: d.idioma,
    titulo: limpo(d.titulo) ?? "",
    autores: comAutores.autores.map((a) => limpo(a)!),
  };
  const texto = {
    subtitulo: d.subtitulo,
    curso: d.curso,
    instituicao: d.instituicao,
    orientador: d.orientador,
    cidade: d.cidade,
    disciplina: d.disciplina,
    tituloCurto: d.tituloCurto,
    // 3n-1b: a área de concentração e a identificação e disponibilidade, numa linha.
    areaDeConcentracao: d.areaDeConcentracao,
    identificacaoEDisponibilidade: d.identificacaoEDisponibilidade,
  } as const;
  for (const [chave, valor] of Object.entries(texto)) {
    const v = limpo(valor);
    if (v) (saida as unknown as Record<string, unknown>)[chave] = v;
  }
  // R27e-3: a aparência do título e do subtítulo, com os mesmos espaços do texto.
  for (const campo of ["titulo", "subtitulo"] as const) {
    const trechos = comUmEspaco(trechosDoTitulo(d, campo));
    if (temAparencia(trechos)) Object.assign(saida, comOTitulo(saida, campo, trechos));
  }
  if (comAutores.coorientadores?.length) saida.coorientadores = comAutores.coorientadores.map((c) => limpo(c)!);
  if (d.ano !== undefined && Number.isInteger(d.ano)) saida.ano = d.ano;
  if (d.dataDeEntrega) saida.dataDeEntrega = d.dataDeEntrega;
  const natureza = d.natureza?.trim();
  if (natureza) saida.natureza = natureza;
  // 3n-1b: a frase da folha de aprovação mantém as quebras, como a natureza.
  const daAprovacao = d.textoDaFolhaDeAprovacao?.trim();
  if (daAprovacao) saida.textoDaFolhaDeAprovacao = daAprovacao;
  // Etapa 3h: a nota do autor, cada parte com as quebras que a pessoa pôs; partes vazias saem.
  const nota: NotaDoAutor = {};
  for (const parte of PARTES_DA_NOTA_DO_AUTOR) {
    const v = d.notaDoAutor?.[parte]?.trim();
    if (v) nota[parte] = v;
  }
  if (Object.keys(nota).length) saida.notaDoAutor = nota;
  // Etapa 3j: a data da aprovação e a banca. Um membro sem nada escrito sai; o orientador fica (o nome vem do campo Orientador).
  if (d.dataDeAprovacao) saida.dataDeAprovacao = d.dataDeAprovacao;
  if (d.dataDeSubmissao) saida.dataDeSubmissao = d.dataDeSubmissao;
  const banca = (comAutores.banca ?? []).flatMap((m): MembroDaBanca[] => {
    const membro: MembroDaBanca = {};
    if (m.orientador) membro.orientador = true;
    else if (m.coorientador) membro.coorientador = m.coorientador;
    else if (limpo(m.nome)) membro.nome = limpo(m.nome);
    for (const campo of ["titulacao", "instituicao", "funcao"] as const) {
      const v = limpo(m[campo]);
      if (v) membro[campo] = v;
    }
    return Object.keys(membro).length ? [membro] : [];
  });
  if (banca.length) saida.banca = banca;
  // Etapa 3k-1b: as afiliações sem texto saem (a ligação com os autores fica nas outras).
  const afiliacoes = (comAutores.afiliacoes ?? []).flatMap((a) => (limpo(a.texto) ? [{ texto: limpo(a.texto)!, autores: a.autores }] : []));
  if (afiliacoes.length) saida.afiliacoes = afiliacoes;
  return saida;
}

/** O que falta para o assistente seguir (nomes e frases em português simples). Vazio: pode seguir. */
export function problemasDosDados(d: DadosDoTrabalho): string[] {
  const problemas: string[] = [];
  if (!limpo(d.titulo)) problemas.push("Escreva o título do trabalho.");
  if (!d.autores.some((a) => limpo(a))) problemas.push("Escreva o nome de pelo menos um autor.");
  if (d.ano !== undefined && (!Number.isInteger(d.ano) || d.ano < 1900 || d.ano > 2200)) problemas.push("O ano parece errado. Escreva com quatro números, como 2026.");
  return problemas;
}

/** O ano de agora, para o trabalho novo já vir com ele. */
export const anoDeHoje = (agora = new Date()) => agora.getFullYear();

/** Lê o ano digitado: vazio vira undefined; texto que não é número vira NaN (e o problema aparece). */
export function lerAno(texto: string): number | undefined {
  const t = texto.trim();
  if (!t) return undefined;
  return /^\d{1,4}$/.test(t) ? Number(t) : Number.NaN;
}

/** Palavras-chave digitadas: separadas por ponto e vírgula, vírgula ou linha nova. */
export function palavrasChaveDoTexto(texto: string): string[] {
  return texto
    .split(/[;,\n]/)
    .map((p) => p.replace(/\s+/g, " ").trim().replace(/\.$/, ""))
    .filter(Boolean);
}

/** O resumo do assistente (um parágrafo, no idioma do trabalho), ou null se a pessoa pulou. */
export function resumoDoAssistente(idioma: string, texto: string, palavras: string): Resumo | null {
  const t = texto.replace(/\s+/g, " ").trim();
  const chaves = palavrasChaveDoTexto(palavras);
  if (!t && chaves.length === 0) return null;
  return { tipo: "resumo", idioma, paragrafos: t ? [[{ texto: t }]] : [], palavrasChave: chaves };
}

/** O texto de um resumo de volta para o campo (palavras separadas por ponto e vírgula). */
export const palavrasChaveParaTexto = (p: string[]) => p.join("; ");

export interface RespostasDoAssistente {
  dados: DadosDoTrabalho;
  resumo: Resumo | null;
  /** O texto trazido de um arquivo ("Novo trabalho a partir de um arquivo", 16a): entra no lugar das seções do tipo. */
  texto?: {
    blocos: Bloco[];
    imagens: Imagem[];
    /** As obras que as citações ligadas do arquivo usam (16c): o trabalho novo já as tem cadastradas. */
    referencias?: Referencia[];
    /** Os textos da Abertura que o arquivo trouxe (16c: o resumo, os agradecimentos…). */
    abertura?: BlocoDaAbertura[];
  };
}

/**
 * Os dados que um modelo de faculdade ou revista traz (decisão 5, 4a-4): o
 * nome da instituição, o curso e a cidade preenchem o que a pessoa deixou em
 * branco. Depois, os dados são do trabalho: o modelo não muda mais nada neles.
 * (A tela do assistente pode mostrá-los já preenchidos: 4b.)
 */
export function comDadosDoModelo(dados: DadosDoTrabalho, modelo: ModeloResolvido): DadosDoTrabalho {
  const doModelo = modelo.dadosDaInstituicao;
  if (!doModelo) return dados;
  const saida = { ...dados };
  for (const campo of ["instituicao", "curso", "cidade"] as const) if (!saida[campo]?.trim() && doModelo[campo]) saida[campo] = doModelo[campo];
  return saida;
}

/**
 * O trabalho novo, com o que o assistente coletou. O nome do arquivo é o título.
 * O texto começa com as seções do tipo, como títulos (R3g-4), ou com um parágrafo vazio ("Sem tipo"); num modelo
 * que o pede (APA), com o título do trabalho antes delas (R14h).
 */
export function trabalhoNovo(r: RespostasDoAssistente, modelo: ModeloResolvido, agora = new Date()): Trabalho {
  const dados = limparDados(comDadosDoModelo(r.dados, modelo));
  const iso = agora.toISOString();
  const documento = documentoVazio();
  documento.dados = dados;
  const doTipo = blocosDoTipo(dados.tipo);
  let texto = doTipo.length ? doTipo : textoDe(documento);
  let abertura = aberturaPadrao(dados.tipo, modelo);
  // O que o arquivo trouxe para a Abertura entra; um resumo que a pessoa escreveu no assistente, no idioma de um que o arquivo trouxe, vale mais.
  const doArquivo = (r.texto?.abertura ?? []).filter((b) => !(b.tipo === "resumo" && r.resumo?.idioma === b.idioma));
  if (doArquivo.length) abertura = { ...abertura, blocos: ordenarAbertura([...abertura.blocos, ...doArquivo]) };
  if (r.resumo) abertura = { ...abertura, blocos: ordenarAbertura([...abertura.blocos, r.resumo]) };
  if (r.texto?.blocos.length) {
    texto = r.texto.blocos;
    documento.imagens = r.texto.imagens;
    if (r.texto.referencias?.length) documento.referencias = [...r.texto.referencias];
  }
  // R3g-1: a Abertura entra na lista do trabalho, antes do texto, na ordem da norma e com as quebras do modelo.
  documento.blocos = [...listaDaAbertura(abertura.blocos, modelo, dados.tipo), ...texto];
  return {
    nome: nomeDoTrabalhoNovo(dados.titulo),
    modelo,
    ajustes: {},
    criadoEm: iso,
    modificadoEm: iso,
    documento: comecandoPeloTitulo(documento, modelo),
  };
}

/** O nome do arquivo cabe em tantas letras: o Windows aceita uns 255 no nome, e no caminho inteiro. */
const LETRAS_DO_NOME = 80;

/** O nome de um trabalho novo: o título, cortado entre palavras se não couber (R27o-1: saía "…utilizando o detector C"). */
export function nomeDoTrabalhoNovo(titulo: string): string {
  const letras = [...titulo];
  if (letras.length <= LETRAS_DO_NOME) return titulo || "Trabalho sem título";
  // Mais uma letra, para a palavra que acaba bem no limite ficar. Uma palavra só, maior do que o limite, é cortada nele.
  const cabe = letras.slice(0, LETRAS_DO_NOME + 1).join("");
  const espaco = cabe.search(/\s\S*$/);
  const cortado = espaco > 0 ? cabe.slice(0, espaco) : letras.slice(0, LETRAS_DO_NOME).join("");
  return cortado.replace(/[\s,;:.–—-]+$/, "") || "Trabalho sem título";
}

/** Uma data digitada no campo de data do navegador ("2026-11-22") e de volta. */
export function dataDoCampo(texto: string): Data | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  return m ? { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) } : undefined;
}

export function dataParaCampo(d: Data | undefined): string {
  if (!d?.mes || !d.dia) return "";
  return `${String(d.ano).padStart(4, "0")}-${String(d.mes).padStart(2, "0")}-${String(d.dia).padStart(2, "0")}`;
}

/** Os idiomas que o resumo pode ter (os que o conversor sabe rotular). */
export const IDIOMAS_DO_RESUMO: Array<{ codigo: string; nome: string }> = IDIOMAS_DO_APUD.map(({ codigo, nome }) => ({ codigo, nome }));

export const nomeDoIdioma = (codigo: string) => IDIOMAS_DO_RESUMO.find((i) => i.codigo === codigo)?.nome ?? codigo;

/** Um resumo novo, num idioma que o trabalho ainda não tem (ou o primeiro da lista, se todos já têm). */
export function idiomaDoProximoResumo(jaTem: string[]): string {
  return IDIOMAS_DO_RESUMO.find((i) => !jaTem.includes(i.codigo))?.codigo ?? IDIOMAS_DO_RESUMO[0].codigo;
}
