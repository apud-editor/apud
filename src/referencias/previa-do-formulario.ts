// O que o formulário de fonte mostra além dos campos (5e-3): a referência pronta no pé, no estilo
// do trabalho, e quais campos o modelo usa (para marcar os vazios que ele usaria).
//
// Só conta, sem tela e sem worker: quem monta as obras é de fora (o worker no programa, o citeproc
// direto nos testes). Assim a conta se testa sem navegador.

import type { Referencia, TipoDeReferencia } from "../documento/modelo";
import type { ItemCsl } from "../citacoes/csl-json";
import type { ListaPronta, PedacoDaLista } from "../citacoes/lista";
import { prepararReferencias } from "../citacoes/preparar";
import type { PerfilResolvido } from "../perfis";
import {
  CAMPOS_DA_OBRA_ORIGINAL,
  CAMPOS_DE_TEXTO,
  camposDoTipo,
  casosDoTipo,
  DESCRICAO_DOS_TIPOS,
  formularioParaReferencia,
  formularioVazio,
  papeisDoTipo,
  primeiroCaso,
  temObraOriginal,
  type ChaveDoCampo,
  type ErroDoFormulario,
  type Formulario,
} from "./formulario";

/** Quem monta uma lista de obras no estilo do trabalho (o worker, ou o citeproc direto nos testes). */
export type MontarItens = (itens: ItemCsl[]) => Promise<ListaPronta>;

/** O texto de uma referência pronta, sem as marcas. */
export const textoDosPedacos = (pedacos: PedacoDaLista[]): string => pedacos.map((p) => p.texto).join("");

// ---------------------------------------------------------------------------
// O esboço: a referência que o formulário já permite montar, mesmo incompleto

/** Tira do formulário o que o erro reclama, para o esboço sair com o resto (sem o dado que ainda não está certo). */
function semOErro(f: Formulario, e: ErroDoFormulario): Formulario | null {
  const campo = e.campo;
  if (campo === "titulo") return null;
  // A chave repetida ou com letra que não serve: o esboço sai sem ela (o Apud escolheria uma).
  if (campo === "chave") return { ...f, texto: { ...f.texto, chave: "" } };
  // O DOI ainda pela metade (R0c-2): o esboço sai sem ele.
  if (campo === "doi") return { ...f, texto: { ...f.texto, doi: "" } };
  const texto = { ...f.texto };
  const limparGrupo = (g: "publicacao" | "evento") => {
    for (const k of CAMPOS_DE_TEXTO) if (k.startsWith(`${g}.`)) texto[k] = "";
  };
  if (campo === "publicacao.titulo" || campo === "evento.nome") {
    limparGrupo(campo.startsWith("publicacao") ? "publicacao" : "evento");
    return { ...f, texto };
  }
  if (campo.startsWith("autores.") || campo.startsWith("organizadores.") || campo.startsWith("autoresDoLivro.")) {
    const [lista, i] = campo.split(".");
    const chave = lista === "autores" ? "autores" : lista === "organizadores" ? "organizadores" : "autoresDoLivro";
    return { ...f, [chave]: f[chave].filter((_, j) => j !== Number(i)) };
  }
  // Uma pessoa de um papel (tradutor, diretor…) sem sobrenome: a linha sai, as outras ficam.
  const doPapel = /^papeis\.([^.]+)\.(\d+)\./.exec(campo);
  if (doPapel) {
    const [, papel, i] = doPapel;
    const linhas = f.papeis[papel as keyof Formulario["papeis"]];
    if (!linhas) return null;
    return { ...f, papeis: { ...f.papeis, [papel]: linhas.filter((_, j) => j !== Number(i)) } };
  }
  const vazia = { ano: "", mes: "", dia: "" };
  if (campo.startsWith("data.") || campo === "dataIncerta") return { ...f, data: vazia, dataIncerta: "" };
  if (campo.startsWith("acesso.")) return { ...f, acesso: vazia };
  if (campo.startsWith("dataDoJulgamento.")) return { ...f, dataDoJulgamento: vazia };
  if (campo.startsWith("dataDoDeposito.")) return { ...f, dataDoDeposito: vazia };
  if (campo.startsWith("dataOriginal.")) return { ...f, dataOriginal: vazia };
  return null;
}

/**
 * A referência do formulário como ela está agora. Com o título escrito, o esboço sai mesmo que falte
 * ou esteja errado o resto: o que não está certo fica de fora. Sem título, não há o que mostrar (`null`).
 */
export function esbocoDaReferencia(f: Formulario, opcoes: { existentes: string[]; base?: Referencia; outras?: readonly Referencia[] }): Referencia | null {
  let atual = f;
  for (let volta = 0; volta < 8; volta++) {
    const r = formularioParaReferencia(atual, opcoes);
    if (r.ok) return r.referencia;
    const primeiro = r.erros[0];
    const proximo = primeiro ? semOErro(atual, primeiro) : null;
    if (!proximo) return null;
    atual = proximo;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Os campos que o modelo usa

/** Complementos que a maioria das obras não tem: vazios, não são falta (ficam sem a faixa). */
const COMPLEMENTOS: ReadonlySet<ChaveDoCampo> = new Set<ChaveDoCampo>([
  "subtitulo",
  "publicacao.subtitulo",
  "edicao",
  "numeroEletronico",
  "notas",
  // O DOI (R0c-2): muitas obras não têm.
  "doi",
  // Os dados de descrição (5f-4a): ficam no "+ Mais dados" e a maioria das obras não os tem.
  "isbn",
  "issn",
  "idioma",
  "resumo",
  "chave",
  "volume",
  "numeroDeVolumes",
  "numeroDePaginas",
  "serie",
  "numeroNaSerie",
]);
/** Os tipos de obra que se leem na internet: nestes, o endereço faz falta. */
const TIPOS_DA_INTERNET: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["site", "noticia", "rede-social"]);

/**
 * O campo vazio faz falta numa obra deste tipo? Os complementos (subtítulo, edição, notas, número
 * eletrônico) e o endereço de uma obra que não é da internet não fazem: a faixa de campo vazio
 * (5e-3) não os marca, para não acender o formulário inteiro.
 */
export const fazFalta = (tipo: TipoDeReferencia, chave: ChaveDoCampo): boolean => !COMPLEMENTOS.has(chave) && (chave !== "url" || TIPOS_DA_INTERNET.has(tipo));

/**
 * O que o formulário tem além dos campos de texto, e o modelo pode mostrar ou não (5f-4c): cada papel do tipo
 * ("papel:tradutor"), a obra original (o título, a cidade, a editora e a data juntos), as datas do julgamento e do
 * depósito, e o caso do tipo (filme ou vídeo).
 */
export type ChaveDoElemento = `papel:${string}` | "original" | "data:dataDoJulgamento" | "data:dataDoDeposito" | "caso";
/** Tudo o que a sondagem do estilo diz se o modelo mostra. */
export type ChaveMostrada = ChaveDoCampo | ChaveDoElemento;

const NOME_DO_GRUPO: Record<"publicacao" | "evento", ChaveDoCampo> = { publicacao: "publicacao.titulo", evento: "evento.nome" };

/**
 * O formulário de amostra com só alguns campos de texto preenchidos (o título, o autor e o ano
 * vão sempre). Um grupo (publicação, evento) só vale com o nome dele.
 */
function amostraCom(tipo: TipoDeReferencia, ligados: ReadonlySet<ChaveMostrada>, caso?: string): Formulario {
  const f = formularioVazio(tipo);
  if (caso !== undefined && caso !== "") f.subtipo = caso;
  const campos = camposDoTipo(tipo, f.subtipo || undefined);
  for (const c of campos) if (ligados.has(c.chave)) f.texto[c.chave] = c.exemplo ?? `Amostra ${c.chave}`;
  // Os papéis (cada um com um nome só dele), a obra original e as datas do tipo.
  for (const p of papeisDoTipo(tipo, f.subtipo)) {
    if (ligados.has(`papel:${p.papel}`)) f.papeis[p.papel] = [p.instituicao ? { tipo: "instituicao", nome: `Instituição ${p.papel}` } : { tipo: "pessoa", sobrenome: `Pessoa${p.papel}`, prenomes: "Maria" }];
  }
  if (ligados.has("original")) {
    for (const c of CAMPOS_DA_OBRA_ORIGINAL) f.texto[c.chave] = c.exemplo ?? `Amostra ${c.chave}`;
    f.dataOriginal = { ano: "1950", mes: "", dia: "" };
  }
  for (const extra of DESCRICAO_DOS_TIPOS[tipo].datasExtras ?? []) if (ligados.has(`data:${extra.campo}`)) f[extra.campo] = { ano: "2018", mes: "3", dia: "4" };
  // Sem o nome do grupo, o formulário recusa o resto dele: o campo some junto.
  for (const g of ["publicacao", "evento"] as const) {
    if (!f.texto[NOME_DO_GRUPO[g]]) for (const k of CAMPOS_DE_TEXTO) if (k.startsWith(`${g}.`)) f.texto[k] = "";
  }
  f.texto.titulo = "Título de amostra";
  f.autores = [{ tipo: "pessoa", sobrenome: "Autor", prenomes: "Antônio" }];
  f.data = { ano: "2019", mes: "5", dia: "12" };
  f.acesso = ligados.has("url") ? { ano: "2024", mes: "3", dia: "9" } : f.acesso;
  return f;
}

/** O nome do título na obra de exemplo de cada tipo (R14c, 24). */
export const TITULO_DE_EXEMPLO: Record<TipoDeReferencia, string> = {
  livro: "Título do livro",
  capitulo: "Título do capítulo",
  artigo: "Título do artigo",
  site: "Título da página",
  lei: "Título da lei",
  tese: "Título da tese",
  relatorio: "Título do relatório",
  evento: "Título do trabalho",
  noticia: "Título da notícia",
  "rede-social": "Texto da postagem",
  jurisprudencia: "Tipo e número do processo",
  "norma-tecnica": "Título da norma",
  patente: "Título da invenção",
  verbete: "Título do verbete",
  "documento-de-arquivo": "Título do documento",
  generica: "Título da obra",
  "filme-e-video": "Título do filme ou do vídeo",
  "documento-sonoro": "Título da gravação",
  "entrevista-e-correspondencia": "Título da entrevista ou da carta",
  "software-e-dados": "Título do programa ou dos dados",
  "pre-impressao": "Título do artigo",
  imagem: "Título da imagem",
  mapa: "Título do mapa",
  apresentacao: "Título da apresentação",
};

/** Os tipos cujo exemplo leva o endereço (e o acesso): o que se costuma ler na internet. */
const EXEMPLO_COM_ENDERECO: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["artigo", "site", "noticia", "rede-social", "pre-impressao", "lei"]);
/** E os que levam o DOI. */
const EXEMPLO_COM_DOI: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["artigo", "pre-impressao"]);

/** O que o exemplo escreve de outro jeito que o campo do formulário (que sugere, não preenche). */
const EXEMPLO_PROPRIO: Partial<Record<TipoDeReferencia, Partial<Record<ChaveDoCampo, string>>>> = {
  capitulo: { "publicacao.titulo": "Título do livro" },
  // Sem isto a lei sai "[s. n.]": a sondagem do modelo usa um autor pessoa, e a lei é outra coisa.
  lei: { editora: "Presidência da República" },
  tese: { tipoDoTrabalho: "Tese", editora: "Universidade Estadual de Londrina" },
};

/** O dado é comum no tipo? O que é complemento, raro ou de grupo que abre por pergunta fica fora do exemplo. */
function comumNoExemplo(tipo: TipoDeReferencia, c: { chave: ChaveDoCampo; raro?: boolean; grupo?: unknown }): boolean {
  if (c.chave === "url") return EXEMPLO_COM_ENDERECO.has(tipo);
  if (c.chave === "doi") return EXEMPLO_COM_DOI.has(tipo);
  return !c.raro && !c.grupo && !COMPLEMENTOS.has(c.chave);
}

/**
 * Uma obra de exemplo do tipo (R8g, linha 73; R14c, 24): é o que a coluna "Como fica na lista" da janela "Nova obra" mostra
 * enquanto a pessoa ainda não escreveu o título. Leva só os dados comuns do tipo que o modelo mostra (`mostrados`, se já se
 * sabe) e que têm exemplo escrito, para não juntar o que não sai junto nem trazer "Amostra …" no meio da frase.
 */
export function obraDeExemploDoTipo(tipo: TipoDeReferencia, caso: string | undefined, mostrados: ReadonlySet<ChaveMostrada> | null): Referencia | null {
  const campos = camposDoTipo(tipo, caso || undefined);
  const proprio = EXEMPLO_PROPRIO[tipo] ?? {};
  const ligados = new Set<ChaveMostrada>(
    campos.filter((c) => proprio[c.chave] !== undefined || (c.exemplo !== undefined && comumNoExemplo(tipo, c) && (!mostrados || mostrados.has(c.chave)))).map((c) => c.chave),
  );
  const f = amostraCom(tipo, ligados, caso);
  f.texto.titulo = TITULO_DE_EXEMPLO[tipo];
  for (const [chave, texto] of Object.entries(proprio)) if (ligados.has(chave as ChaveDoCampo)) f.texto[chave as ChaveDoCampo] = texto;
  // A lei, a decisão e a norma saem pela jurisdição ou por quem publica, como se escrevem, e não por uma pessoa.
  const instituicao = DESCRICAO_DOS_TIPOS[tipo].exemploDosAutores;
  if (instituicao) f.autores = [{ tipo: "instituicao", nome: instituicao }];
  const r = formularioParaReferencia(f, { existentes: [] });
  return r.ok ? r.referencia : null;
}

/**
 * O que o formulário do tipo tem que o modelo mostra na referência: os campos de texto e, desde a 5f-4c, os
 * papéis, a obra original, as datas do julgamento e do depósito e o caso do tipo (`ChaveDoElemento`).
 *
 * Descobre-se montando a obra de amostra de dois jeitos: tirando o campo de uma obra completa e
 * pondo o campo numa obra mínima. Os dois, porque um estilo escolhe entre campos que se repetem
 * (num artigo, as páginas só saem quando não há número eletrônico) e porque um campo só aparece
 * com outro (o volume, com a revista). Basta mudar a referência em um deles. O caso do tipo é
 * mostrado quando trocar de caso (com a obra mínima) muda a referência.
 */
export async function camposQueOModeloMostra(tipo: TipoDeReferencia, perfil: PerfilResolvido, montar: MontarItens, caso?: string): Promise<Set<ChaveMostrada>> {
  const casoDaConta = caso || primeiroCaso(tipo);
  const campos = camposDoTipo(tipo, caso || undefined)
    .map((c) => c.chave)
    .filter((k): k is Exclude<ChaveDoCampo, "titulo"> => k !== "titulo");
  const elementos: ChaveDoElemento[] = [
    ...papeisDoTipo(tipo, casoDaConta).map((p) => `papel:${p.papel}` as const),
    ...(temObraOriginal(tipo) ? (["original"] as const) : []),
    ...(DESCRICAO_DOS_TIPOS[tipo].datasExtras ?? []).map((e) => `data:${e.campo}` as const),
  ];
  const sondados: ChaveMostrada[] = [...campos, ...elementos];
  const todos = new Set<ChaveMostrada>(sondados);
  const nomes = new Set<ChaveMostrada>(Object.values(NOME_DO_GRUPO).filter((n) => todos.has(n)));
  const ehNome = (k: ChaveMostrada) => nomes.has(k);

  // O nome de cada variante muda de uma para outra, e a comparação é entre pares.
  const pedidos = new Map<string, Set<ChaveMostrada>>();
  const casoDe = new Map<string, string>();
  const pedir = (nome: string, ligados: Iterable<ChaveMostrada>) => pedidos.set(nome, new Set(ligados));
  pedir("completa", todos);
  pedir("minima", []);
  // Um campo costuma depender do nome da publicação ou do evento (as páginas saem dentro da revista):
  // a obra mínima de comparação já traz esses nomes.
  pedir("com-nomes", nomes);
  for (const k of sondados) {
    const sem = new Set(todos);
    sem.delete(k);
    pedir(`sem:${k}`, sem);
    pedir(`so:${k}`, ehNome(k) ? [k] : [...nomes, k]);
    // A lei que não veio de uma publicação (R14f): "Quem publicou" só sai sem o Diário Oficial, que as outras amostras têm.
    if (tipo === "lei" && !ehNome(k)) pedir(`solta:${k}`, [k]);
  }
  // O caso do tipo: a obra mínima de cada um dos outros casos.
  const outrosCasos = casosDoTipo(tipo).filter((c) => c !== casoDaConta);
  for (const c of outrosCasos) {
    pedir(`caso:${c}`, []);
    casoDe.set(`caso:${c}`, c);
  }

  const referencias = new Map<string, Referencia>();
  let n = 0;
  for (const [nome, ligados] of pedidos) {
    const r = formularioParaReferencia(amostraCom(tipo, ligados, casoDe.get(nome) ?? caso), { existentes: [] });
    // Cada variante tem o seu autor: a lista não junta as obras (letras do ano, traço do mesmo autor).
    if (r.ok) referencias.set(nome, { ...r.referencia, id: `v${n}`, autores: [{ sobrenome: `Zz${String.fromCharCode(97 + (n % 26))}${String.fromCharCode(97 + Math.floor(n / 26))}x`, prenomes: "Antônio" }] });
    n++;
  }
  if (!referencias.has("completa")) return new Set();
  const itens = [...referencias.values()].flatMap((r) => Object.values(prepararReferencias([r], perfil)));
  const lista = await montar(itens);
  const textos = new Map(lista.referencias.map((r) => [r.id, textoDosPedacos(r.pedacos)]));
  const texto = (nome: string): string | undefined => {
    const r = referencias.get(nome);
    // O sobrenome de cada variante tira-se antes de comparar.
    return r && (textos.get(r.id) ?? "").replace(/zz[a-z]{2}x/gi, "").replace(/\s+/g, " ").trim();
  };

  // O título sai em toda referência.
  const mostrados = new Set<ChaveMostrada>(["titulo"]);
  for (const k of sondados) {
    const semOCampo = texto(`sem:${k}`);
    const soOCampo = texto(`so:${k}`);
    const referencia = texto(ehNome(k) ? "minima" : "com-nomes");
    const solta = texto(`solta:${k}`);
    if ((solta !== undefined && solta !== texto("minima")) || (semOCampo !== undefined && semOCampo !== texto("completa")) || (soOCampo !== undefined && referencia !== undefined && soOCampo !== referencia)) mostrados.add(k);
  }
  const minima = texto("minima");
  if (minima !== undefined && outrosCasos.some((c) => texto(`caso:${c}`) !== undefined && texto(`caso:${c}`) !== minima)) mostrados.add("caso");
  return mostrados;
}

// ---------------------------------------------------------------------------
// A referência pronta de uma obra solta

/** As obras no estilo do trabalho, uma a uma, na ordem dada (sem juntar autores nem pôr letras no ano). */
export async function obrasNoEstilo(referencias: Referencia[], perfil: PerfilResolvido, montar: MontarItens): Promise<PedacoDaLista[][]> {
  if (!referencias.length) return [];
  // Cada obra é preparada sozinha e ganha um código só dela: a lista não as junta.
  const comCodigo = referencias.map((r, i) => ({ ...r, id: `o${i}` }));
  const itens = comCodigo.flatMap((r) => Object.values(prepararReferencias([r], perfil)));
  const lista = await montar(itens);
  const porId = new Map(lista.referencias.map((r) => [r.id, r.pedacos]));
  return comCodigo.map((r) => porId.get(r.id) ?? []);
}
