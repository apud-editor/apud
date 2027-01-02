// Os modelos da pessoa (parte 4a-2, decisão 4): os arquivos .apudmodelo da
// pasta Documentos\Apud\Arquivos do Apud\Modelos, conferidos junto com os modelos que vêm no
// Apud, em vários níveis (APA › revista › cópia da pessoa), cada um preso à
// revisão do modelo de cima.
//
// Este módulo é conta pura (sem tela e sem disco): recebe os textos dos
// arquivos e devolve os modelos conferidos e somados. Quem lê a pasta é
// lerPastaDeModelos, com a pasta do programa ou a da prévia
// (arquivos/armazenamento.ts, pastaDeModelos). As telas são da 4b.

import { ehPaginaDaAbertura, pecasDe } from "../documento/lista";
import type { ArquivoNaPasta } from "../arquivos/armazenamento";
import type { Documento } from "../documento/modelo";
import { estiloPronto } from "../citacoes/estilo-importado";
import { ehCodigoDaPessoa, comEstiloImportado, escreverArquivoParaMandar, modeloAPartirDe, REGRAS_DA_LISTA_DO_MODELO_DE_CIMA } from "./arquivo-de-modelo";
import { aplicarAjustes, camadaDosAjustes, estiloEscolhido } from "./ajustes";
import { conferirModelos, type Arquivo, type ResultadoDaConferencia } from "./conferir";
import { valorEfetivo } from "./herdar";
import { IMAGENS_DO_MODELO } from "./tipos";
import type { DadosDaInstituicao, Mensagem, Modelo, ModeloResolvido, ValoresPorElemento } from "./tipos";

/** Um modelo da pessoa conferido: o arquivo, o que ele escreve e, sem erros, ele somado aos de cima. */
export interface ModeloDaPessoa {
  /** O nome do arquivo na pasta ("APA – Revista X.apudmodelo"). */
  arquivo: string;
  mensagens: Mensagem[];
  /** Só quando o arquivo foi lido: o que o modelo escreve. */
  modelo?: Modelo;
  /** Só quando o modelo e todos os de cima não têm erros: o modelo pronto para um trabalho. */
  resolvido?: ModeloResolvido;
}

/**
 * Confere os modelos da pessoa junto com os que vêm no Apud (os textos de
 * modelos/*.txt: `doApud`). Um modelo da pessoa pode vir de outro da pessoa,
 * em quantos níveis for, e as citações podem vir de qualquer um ("citações
 * de", decisão 12). Devolve um resultado por arquivo da pessoa, na ordem.
 */
export function conferirModelosDaPessoa(doApud: Arquivo[], daPessoa: Arquivo[]): ModeloDaPessoa[] {
  return conferirModelos(doApud, daPessoa)
    .filter((r): r is ResultadoDaConferencia & { daPessoa: true } => !!r.daPessoa)
    .map((r) => ({ arquivo: r.arquivo, mensagens: r.mensagens, ...(r.modelo ? { modelo: r.modelo } : {}), ...(r.resolvido ? { resolvido: r.resolvido } : {}) }));
}

/** O modelo da pessoa pelo código (o que fica guardado nos trabalhos e nos modelos de baixo). */
export function modeloDaPessoaPeloCodigo(modelos: ModeloDaPessoa[], codigo: string): ModeloDaPessoa | undefined {
  return modelos.find((m) => m.modelo?.identificacao.id === codigo);
}

/**
 * Os arquivos da pasta dos modelos, prontos para conferir. Um arquivo que não
 * pôde ser lido entra com o erro, para a tela mostrar (nada some em silêncio).
 */
export async function lerPastaDeModelos(pasta: { listar(): Promise<ArquivoNaPasta[]> }): Promise<{ arquivos: Arquivo[]; ilegiveis: Array<{ arquivo: string; erro: string }> }> {
  const lista = await pasta.listar();
  return {
    arquivos: lista.filter((a) => a.conteudo !== undefined).map((a) => ({ nome: a.arquivo, conteudo: a.conteudo! })),
    ilegiveis: lista.filter((a) => a.conteudo === undefined).map((a) => ({ arquivo: a.arquivo, erro: a.erro ?? "não consegui ler o arquivo" })),
  };
}

/**
 * "Salvar como modelo" (4b) por dentro: as escolhas do trabalho viram um
 * modelo da pessoa, feito a partir do modelo do trabalho. Uma escolha que não
 * vale no trabalho não vai (as outras vão), e volta com o motivo (R27o-4).
 */
export function modeloDoTrabalho(
  base: ModeloResolvido,
  ajustes: Record<string, string>,
  nome: string,
  opcoes: { data?: string; codigo?: string; /** Os estilos que vêm no Apud, para o estilo pronto de "Como citar" (14b-2). */ estilos?: ReadonlyArray<{ nome: string; conteudo: string }> } = {},
): { modelo?: Modelo; mensagens: Mensagem[] } {
  const { camada, mensagens } = camadaDosAjustes(base, ajustes);
  const { estilos, ...paraOModelo } = opcoes;
  const doPronto = estiloEscolhido(ajustes);
  const trazOPronto = !!doPronto && !base.estilos?.some((e) => e.nome === doPronto);
  let modelo = modeloAPartirDe(base, nome, { diferencas: comAEscolhaNasOpcoes(comORecusado(base, ajustes, camada.diferencas, trazOPronto)), ...paraOModelo });
  // O estilo pronto que o trabalho escolheu em "Como citar" (14b-2) vai para o modelo novo, como num "ABNT com Vancouver".
  if (trazOPronto) {
    const pronto = estiloPronto(doPronto, [...(base.estilos ?? []), ...(estilos ?? [])]);
    if (typeof pronto === "string") return { mensagens: [...mensagens, { gravidade: "erro", texto: `“estilo csl”: ${pronto}.` }] };
    modelo = comEstiloImportado(modelo, pronto);
  } else if (base.estilos?.length && base.recusadas?.some((r) => "estilo" in r || ("elemento" in r && r.elemento === "citacoes" && r.propriedade === "estilo csl"))) modelo = { ...modelo, estilos: base.estilos };
  const imagens = imagensRecusadas(base);
  if (imagens) modelo = { ...modelo, dadosDaInstituicao: imagens };
  return { modelo, mensagens };
}

/**
 * O que a pessoa recusou quando o modelo mudou (mudou.ts) vai escrito no modelo novo, com o valor que vale no trabalho:
 * o modelo novo herda do de agora, e sem isso a mudança recusada voltaria (R17e). As escolhas do trabalho valem por cima.
 * Com um estilo pronto de "Como citar" (`comOPronto`), as regras da lista são as dele, e o que se recusou nelas não vale.
 */
function comORecusado(base: ModeloResolvido, ajustes: Record<string, string>, diferencas: ValoresPorElemento, comOPronto: boolean): ValoresPorElemento {
  if (!base.recusadas?.length) return diferencas;
  const noTrabalho = aplicarAjustes(base, ajustes).modelo;
  const saida: ValoresPorElemento = new Map([...diferencas].map(([el, props]) => [el, new Map(props)]));
  for (const r of base.recusadas) {
    if (!("elemento" in r) || saida.get(r.elemento)?.has(r.propriedade)) continue;
    const v = valorEfetivo(noTrabalho, r.elemento, r.propriedade);
    if (!v) continue;
    const doProprio = ehCodigoDaPessoa(base.identificacao.id) && v.de === base.identificacao.nome;
    if (comOPronto && !doProprio && r.elemento === "citacoes" && REGRAS_DA_LISTA_DO_MODELO_DE_CIMA.includes(r.propriedade)) continue;
    const { atalho: _atalho, arquivo: _arquivo, linha: _linha, ...valor } = v;
    if (!saida.has(r.elemento)) saida.set(r.elemento, new Map());
    saida.get(r.elemento)!.set(r.propriedade, valor);
  }
  return saida;
}

/** As imagens do modelo que o trabalho manteve, quando a pessoa recusou as novas do modelo. */
function imagensRecusadas(base: ModeloResolvido): DadosDaInstituicao | undefined {
  const imagens: DadosDaInstituicao = {};
  for (const qual of IMAGENS_DO_MODELO) {
    const imagem = base.dadosDaInstituicao?.[qual];
    if (imagem && base.recusadas?.some((r) => qual in r)) imagens[qual] = imagem;
  }
  return Object.keys(imagens).length ? imagens : undefined;
}

/**
 * Um valor de aparência ou de opção que o trabalho escolheu fora das opções
 * da norma (a APA dá ao título curto do cabeçalho "só no modo profissional" ou
 * "sempre", e o trabalho escolheu "não": vale, com o aviso) entra no modelo
 * novo como mais uma opção da escolha. O arquivo do modelo só aceita um valor
 * entre as opções (achado pelo Francisco no Windows, 4b-1: o modelo era
 * gravado e recusado na leitura).
 */
function comAEscolhaNasOpcoes(valores: ValoresPorElemento): ValoresPorElemento {
  return new Map(
    [...valores].map(([el, props]) => [
      el,
      new Map(
        [...props].map(([p, v]) =>
          v.situacao.tipo === "escolha" && !v.situacao.opcoes.includes(v.texto) ? [p, { ...v, situacao: { tipo: "escolha" as const, opcoes: [...v.situacao.opcoes, v.texto] } }] : [p, v],
        ),
      ),
    ]),
  );
}

/**
 * Os modelos da pessoa de onde um modelo vem (4a-4, decisão 6): o de cima, o
 * de cima dele... e os de onde vêm as citações, em qualquer nível, sem os que
 * vêm no Apud (quem recebe já os tem). Na ordem de cima para baixo, sem
 * repetir. Um modelo de cima que não está na pasta fica de fora (a
 * conferência de quem recebe avisa).
 */
export function modelosDeCima(modelo: Modelo, daPessoa: ModeloDaPessoa[]): Modelo[] {
  const saida: Modelo[] = [];
  const vistos = new Set<string>([modelo.identificacao.id]);
  const visitar = (m: Modelo) => {
    for (const ref of [m.identificacao.herdaDe, m.identificacao.citacoesDe]) {
      if (!ref?.id || !ehCodigoDaPessoa(ref.id) || vistos.has(ref.id)) continue;
      vistos.add(ref.id);
      const deCima = modeloDaPessoaPeloCodigo(daPessoa, ref.id)?.modelo;
      if (!deCima) continue;
      visitar(deCima);
      saida.push(deCima);
    }
  };
  visitar(modelo);
  return saida;
}

/**
 * O arquivo .apudmodelo para mandar a outra pessoa (decisão 6): o modelo, com
 * o estilo importado e os dados da instituição (a logo), e os modelos da
 * pessoa de onde ele vem. A tela de exportar é da 4b.
 */
export function arquivoParaMandar(modelo: Modelo, daPessoa: ModeloDaPessoa[]): string {
  return escreverArquivoParaMandar(modelo, modelosDeCima(modelo, daPessoa));
}

/**
 * Os dados da instituição de um trabalho, para o "Salvar como modelo" (4b)
 * levar ao modelo novo (decisão 5): o nome da instituição, o curso, a cidade
 * e a logo que está na capa (a primeira peça "logo" das folhas arrumadas), com a
 * que está ao lado dela (R27o-4).
 */
export function dadosDaInstituicaoDoTrabalho(doc: Documento): DadosDaInstituicao | undefined {
  const saida: DadosDaInstituicao = {};
  for (const campo of ["instituicao", "curso", "cidade"] as const) {
    const t = doc.dados[campo]?.trim();
    if (t) saida[campo] = t;
  }
  for (const b of pecasDe(doc)) {
    if (saida.logo || !ehPaginaDaAbertura(b) || !b.linhas) continue;
    const logos = b.linhas.flatMap((p) => (p.tipo === "logo" ? (doc.imagens.find((i) => i.id === p.imagem) ?? []) : []));
    if (!logos.length) continue;
    saida.logo = logos[0];
    const segunda = b.linhas.find((p, i) => i > 0 && p.tipo === "logo" && p.imagem !== logos[0].id && (p.aoLado || (b.linhas![i - 1] as { aoLado?: true }).aoLado));
    const daSegunda = segunda?.tipo === "logo" ? logos.find((i) => i.id === segunda.imagem) : undefined;
    if (daSegunda) saida.segundaLogo = daSegunda;
  }
  return Object.keys(saida).length ? saida : undefined;
}
