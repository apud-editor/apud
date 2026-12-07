// Apagar um modelo que serve de base para outro (pedido do Francisco,
// 02/12/2026: "Acho péssimo não poder apagar um modelo personalizado porque
// criei outro modelo em cima dele").
//
// A decisão dele: apagar e deixar o de baixo independente. Antes de o arquivo
// do modelo de cima sair da pasta, cada modelo da pessoa que vem dele (herda
// dele, ou tira dele as citações) é "solto": passa a vir do modelo de onde o
// apagado vinha e escreve ele mesmo tudo o que herdava do apagado. O de baixo
// continua dando o mesmo modelo somado (os mesmos valores, os mesmos atalhos,
// o mesmo estilo, os mesmos dados da instituição), e por isso o mesmo PDF.
// Só muda o que diz de onde veio cada valor: o que vinha do apagado passa a
// ser do próprio modelo de baixo.
//
// Como se solta (soltarDoModelo):
//   - "herda de": se era o apagado, vira o "herda de" dele;
//   - "citações de" (a peça trocável, decisão 12): se era o apagado, vira o
//     lugar de onde o apagado tirava as citações (o "citações de" dele, ou, sem
//     ele, o "herda de"); se o de baixo herdava do apagado sem "citações de" e
//     o apagado tinha um, o de baixo fica com o do apagado. Quando a peça
//     viria do mesmo modelo de onde o de baixo herda, ela não é escrita (dá o
//     mesmo);
//   - os valores e os atalhos: o de baixo escreve tudo o que, no modelo
//     somado de antes, é diferente do que a base nova já dá. É a conta pelo
//     resultado, e não pela soma das camadas: assim os atalhos desfeitos e a
//     peça das citações saem certos sem repetir a regra de cada um;
//   - os estilos importados e os dados da instituição: os que a base nova não
//     dá iguais;
//   - os comentários das seções: os do apagado entram onde o de baixo não tem.
//
// A revisão do modelo de baixo não sobe: nada muda no PDF, e os trabalhos e os
// modelos de mais abaixo não precisam perguntar nada (os trabalhos recebem
// sozinhos a cadeia nova e o "de onde vem", como em "o modelo mudou").
//
// O plano inteiro (planoDeApagar) é conferido antes de qualquer arquivo mudar:
// a pasta sem o apagado e com os de baixo soltos é lida de novo, e cada modelo
// que fica precisa dar o mesmo modelo somado de antes. Se um não der, nada é
// feito. Conta pura: quem grava é a LojaDeModelos (telas/modelos-disponiveis.ts).

import type { EstiloDoModelo } from "../citacoes/estilo-importado";
import { escreverArquivoDeModelo } from "./arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "./conferir";
import { porCimaDe } from "./herdar";
import type { DadosDaInstituicao, Modelo, ModeloResolvido, ReferenciaAModelo, ValorNoModelo, ValoresPorElemento } from "./tipos";

/** Os modelos da pessoa que vêm de um modelo: herdam dele ou tiram dele as citações. */
export function vemDe(m: Modelo, codigo: string): boolean {
  return m.identificacao.id !== codigo && (m.identificacao.herdaDe?.id === codigo || m.identificacao.citacoesDe?.id === codigo);
}

/** Um valor sem o lugar no arquivo e sem o modelo que o deu (o que este módulo compara). */
function chaveDoValor(v: ValorNoModelo, comDe: boolean): string {
  return JSON.stringify([v.texto, v.origem, v.situacao, v.nota ?? "", v.atalho ?? "", comDe ? v.de : ""]);
}

/** Os valores de `depois` que `antes` não tem iguais, com o nome do modelo que passa a dá-los. */
function oQueFalta(depois: ValoresPorElemento, antes: ValoresPorElemento, de: string): ValoresPorElemento {
  const saida: ValoresPorElemento = new Map();
  for (const [el, props] of depois) {
    for (const [p, v] of props) {
      const ja = antes.get(el)?.get(p);
      if (ja && chaveDoValor(ja, true) === chaveDoValor(v, true)) continue;
      const { arquivo: _arquivo, linha: _linha, ...resto } = v;
      if (!saida.has(el)) saida.set(el, new Map());
      saida.get(el)!.set(p, { ...resto, de });
    }
  }
  return saida;
}

/** Os valores que `depois` perdeu: os de `antes` que ele não tem. A conta pelo resultado não sabe tirar um valor. */
function algumSumiu(antes: ValoresPorElemento, depois: ValoresPorElemento): string | undefined {
  for (const [el, props] of antes) for (const p of props.keys()) if (!depois.get(el)?.has(p)) return `${el} › ${p}`;
  return undefined;
}

const mesmaReferencia = (a: ReferenciaAModelo | undefined, b: ReferenciaAModelo | undefined) => !!a && !!b && (a.id ?? a.nome) === (b.id ?? b.nome);

/**
 * O modelo de baixo, solto do modelo que vai ser apagado: vem do modelo de
 * onde o apagado vinha e escreve o que herdava dele. `antes` é o de baixo
 * somado agora (com o apagado); `achar` dá os modelos somados que ficam (os do
 * Apud, o Em branco entre eles, e os da pessoa). Um texto é o motivo de não dar.
 */
export function soltarDoModelo(
  baixo: Modelo,
  antes: ModeloResolvido,
  apagado: Modelo,
  achar: (ref: ReferenciaAModelo) => ModeloResolvido | undefined,
): Modelo | string {
  const codigo = apagado.identificacao.id;
  const id = baixo.identificacao;
  if (!vemDe(baixo, codigo)) return baixo;
  const herdavaDele = id.herdaDe?.id === codigo;
  const herdaDe = herdavaDele ? apagado.identificacao.herdaDe : id.herdaDe;
  if (!herdaDe) return `o modelo “${apagado.identificacao.nome}” não diz de onde vem`;

  // De onde vêm as citações agora.
  let citacoesDe: ReferenciaAModelo | undefined = id.citacoesDe;
  if (id.citacoesDe?.id === codigo) citacoesDe = apagado.identificacao.citacoesDe ?? apagado.identificacao.herdaDe;
  else if (herdavaDele && !id.citacoesDe) citacoesDe = apagado.identificacao.citacoesDe;
  if (mesmaReferencia(citacoesDe, herdaDe)) citacoesDe = undefined;

  const deCima = achar(herdaDe);
  if (!deCima) return `não achei o modelo “${herdaDe.nome}”, de onde “${id.nome}” passaria a vir`;
  const peca = citacoesDe ? achar(citacoesDe) : undefined;
  if (citacoesDe && !peca) return `não achei o modelo “${citacoesDe.nome}”, de onde viriam as citações de “${id.nome}”`;

  const { citacoesDe: _antiga, ...semPeca } = id;
  const identificacao = { ...semPeca, herdaDe, ...(citacoesDe ? { citacoesDe } : {}) };
  const vazio: Modelo = { identificacao, diferencas: new Map(), atalhos: new Map(), notasDosElementos: new Map(), ...(peca ? { pecaDasCitacoes: peca } : {}) };
  const base = porCimaDe(deCima, vazio);

  const sumiu = algumSumiu(base.valores, antes.valores);
  if (sumiu) return `“${id.nome}” perderia o valor ${sumiu}`;

  const diferencas = oQueFalta(antes.valores, base.valores, id.nome);
  const atalhos = oQueFalta(antes.atalhos, base.atalhos, id.nome);

  // Os comentários das seções: os do de baixo e, onde ele não tem, os do apagado (de quem ele herdava).
  const notasDosElementos = new Map(baixo.notasDosElementos);
  if (herdavaDele) for (const [el, nota] of apagado.notasDosElementos) if (!notasDosElementos.has(el)) notasDosElementos.set(el, nota);

  // Os estilos importados de que o modelo precisa e que a base nova não dá iguais.
  const daBase = new Map((base.estilos ?? []).map((e) => [e.nome, e.conteudo]));
  const estilos = new Map<string, EstiloDoModelo>();
  for (const e of [...(baixo.estilos ?? []), ...(antes.estilos ?? [])]) {
    if (daBase.get(e.nome) === e.conteudo && !(baixo.estilos ?? []).some((x) => x.nome === e.nome)) continue;
    estilos.set(e.nome, { nome: e.nome, conteudo: e.conteudo });
  }

  // Os dados da instituição, campo a campo: os que a base nova não dá iguais.
  const dados: DadosDaInstituicao = {};
  for (const campo of ["instituicao", "curso", "cidade"] as const) {
    const v = antes.dadosDaInstituicao?.[campo];
    if (v !== undefined && v !== base.dadosDaInstituicao?.[campo]) dados[campo] = v;
  }
  const logo = antes.dadosDaInstituicao?.logo;
  if (logo && JSON.stringify(logo) !== JSON.stringify(base.dadosDaInstituicao?.logo)) dados.logo = logo;
  const fundo = antes.dadosDaInstituicao?.imagemDeFundo;
  if (fundo && JSON.stringify(fundo) !== JSON.stringify(base.dadosDaInstituicao?.imagemDeFundo)) dados.imagemDeFundo = fundo;

  return {
    identificacao,
    diferencas,
    atalhos,
    notasDosElementos,
    ...(estilos.size ? { estilos: [...estilos.values()] } : {}),
    ...(Object.keys(dados).length ? { dadosDaInstituicao: dados } : {}),
  };
}

/**
 * Dois modelos somados dão o mesmo resultado: os mesmos valores e atalhos
 * (sem olhar de que modelo vem cada um), os mesmos estilos usados e os mesmos
 * dados da instituição. Devolve onde está a primeira diferença, ou undefined.
 */
export function diferencaNoResultado(a: ModeloResolvido, b: ModeloResolvido): string | undefined {
  for (const [nome, x, y] of [
    ["valores", a.valores, b.valores],
    ["atalhos", a.atalhos, b.atalhos],
  ] as const) {
    const chaves = new Set([...x.keys(), ...y.keys()]);
    for (const el of chaves) {
      const px = x.get(el) ?? new Map();
      const py = y.get(el) ?? new Map();
      for (const p of new Set([...px.keys(), ...py.keys()])) {
        const vx = px.get(p);
        const vy = py.get(p);
        if (!vx || !vy || chaveDoValor(vx, false) !== chaveDoValor(vy, false)) return `${nome}: ${el} › ${p}`;
      }
    }
  }
  const estilos = (m: ModeloResolvido) => JSON.stringify((m.estilos ?? []).map((e) => [e.nome, e.conteudo]).sort());
  if (estilos(a) !== estilos(b)) return "os estilos importados";
  if (JSON.stringify(a.dadosDaInstituicao ?? {}) !== JSON.stringify(b.dadosDaInstituicao ?? {})) return "os dados da instituição";
  return undefined;
}

/** O que apagar um modelo da pessoa faz na pasta. */
export interface PlanoDeApagar {
  /** O arquivo que sai. */
  apagar: string;
  /** Os modelos que vinham dele, soltos: o arquivo, o nome e o texto novo. Gravados antes de apagar. */
  soltar: Array<{ arquivo: string; nome: string; texto: string }>;
}

/**
 * O plano para apagar o modelo do arquivo `arquivo`: os modelos que vêm dele
 * soltos, e a conferência de que a pasta sem ele dá o mesmo de antes em cada
 * modelo que fica. `doApud` são os textos dos modelos que vêm no Apud (com o
 * Em branco); `daPessoa`, os arquivos da pasta. Um texto é o motivo de não dar
 * (e nada é feito).
 */
export function planoDeApagar(doApud: Arquivo[], daPessoa: Arquivo[], arquivo: string): PlanoDeApagar | string {
  const conferidos = conferirModelos(doApud, daPessoa);
  const apagado = conferidos.find((r) => r.daPessoa && r.arquivo === arquivo);
  if (!apagado) return "o modelo não está mais na pasta";
  // Um modelo que nem abre não tem quem venha dele (a conferência não acha nada por um código que não leu).
  if (!apagado.modelo) return { apagar: arquivo, soltar: [] };
  const codigo = apagado.modelo.identificacao.id;
  const deBaixo = conferidos.filter((r) => r.daPessoa && r.modelo && vemDe(r.modelo, codigo));
  if (!deBaixo.length) return { apagar: arquivo, soltar: [] };

  const nome = apagado.modelo.identificacao.nome;
  const porId = new Map<string, ModeloResolvido>();
  const porNome = new Map<string, ModeloResolvido>();
  for (const r of conferidos) {
    if (!r.resolvido || r === apagado) continue;
    porId.set(r.resolvido.identificacao.id, r.resolvido);
    if (!r.daPessoa) porNome.set(r.resolvido.identificacao.nome, r.resolvido);
  }
  const achar = (ref: ReferenciaAModelo) => (ref.id ? porId.get(ref.id) : undefined) ?? porNome.get(ref.nome);

  const soltar: PlanoDeApagar["soltar"] = [];
  for (const r of deBaixo) {
    const qual = r.modelo!.identificacao.nome;
    if (!r.resolvido) return `o modelo “${qual}”, que vem dele, tem um problema e não pode passar a valer sozinho. Resolva o problema de “${qual}” ou apague-o antes`;
    const solto = soltarDoModelo(r.modelo!, r.resolvido, apagado.modelo, achar);
    if (typeof solto === "string") return solto;
    soltar.push({ arquivo: r.arquivo, nome: qual, texto: escreverArquivoDeModelo(solto) });
  }

  // A conferência: a pasta sem o apagado e com os de baixo soltos dá o mesmo em cada modelo que fica.
  const novos = new Map(soltar.map((s) => [s.arquivo, s.texto]));
  const depois = conferirModelos(
    doApud,
    daPessoa.filter((a) => a.nome !== arquivo).map((a) => ({ nome: a.nome, conteudo: novos.get(a.nome) ?? a.conteudo })),
  );
  for (const r of conferidos) {
    if (!r.daPessoa || !r.resolvido || r === apagado) continue;
    const agora = depois.find((x) => x.daPessoa && x.arquivo === r.arquivo);
    const qual = r.resolvido.identificacao.nome;
    if (!agora?.resolvido) {
      const problema = agora?.mensagens.find((m) => m.gravidade === "erro")?.texto;
      return `o modelo “${qual}” deixaria de funcionar sem “${nome}”${problema ? ` (${problema})` : ""}`;
    }
    const diferenca = diferencaNoResultado(r.resolvido, agora.resolvido);
    if (diferenca) return `o modelo “${qual}” ficaria diferente sem “${nome}” (${diferenca})`;
  }
  return { apagar: arquivo, soltar };
}
