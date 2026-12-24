// O Editor de modelo (4b-6, decisão 2) por dentro: a pessoa muda um valor no
// modelo dela, e o valor vira uma diferença em relação ao modelo de cima (ou
// deixa de ser, quando volta a ser igual ao de cima).
//
// É a mesma conta que o "Salvar como modelo" faz com as escolhas de um
// trabalho, mas direto no modelo: o que a pessoa não mexeu fica como estava
// (a situação, a origem e o comentário de cada valor), e só o valor mudado é
// escrito. A situação de um valor novo é a do modelo de cima: um valor que a
// APA fixa e a revista muda continua fixo, agora com o valor da revista.
//
// Diferente das escolhas do trabalho, o modelo pode mudar qualquer valor de
// aparência, montagem ou opções, mesmo um que a norma fixa: o aviso diz que o
// modelo sai da norma naquele ponto. Vale também para as regras de Citações e
// referências (4b-6b); o estilo CSL se troca à parte (comEstiloImportado,
// comEstiloDeCima).

import { listarComE, normalizar } from "../perfis/texto";
import { atalho as definicaoDoAtalho, caminho, propriedade as definicaoDaPropriedade } from "./elementos";
import { avisoDeEscolha, avisoDeNorma } from "./excecoes";
import { porCimaDe, valorEfetivo } from "./herdar";
import type { Modelo, ModeloResolvido, Situacao, ValorNoModelo, ValoresPorElemento } from "./tipos";
import { REGRAS_DA_LISTA_DO_MODELO_DE_CIMA } from "./arquivo-de-modelo";

export type MudancaNoModelo = { ok: true; modelo: Modelo; avisos: string[] } | { ok: false; erro: string };

/** De onde vem um valor que a pessoa escreveu no modelo dela (a linha "fonte" do arquivo). */
export const origemNoModelo = (nome: string) => `modelo ${nome}`;

const copiar = (v: ValoresPorElemento): ValoresPorElemento => new Map([...v].map(([el, props]) => [el, new Map(props)]));

function porNoMapa(mapa: ValoresPorElemento, elemento: string, propriedade: string, v: ValorNoModelo) {
  if (!mapa.has(elemento)) mapa.set(elemento, new Map());
  mapa.get(elemento)!.set(propriedade, v);
}

function tirarDoMapa(mapa: ValoresPorElemento, elemento: string, propriedade: string) {
  const props = mapa.get(elemento);
  if (!props) return;
  props.delete(propriedade);
  if (!props.size) mapa.delete(elemento);
}

/**
 * Um atalho que o próprio modelo escreve ("fonte e tamanho: Arial 11 pt") e
 * que expande a propriedade vira as propriedades soltas: assim, mudar só o
 * tamanho não deixa no arquivo um atalho e uma linha que se contradizem.
 */
function desfazerAtalhosQueEscrevem(m: Modelo, elemento: string, propriedade: string): Modelo {
  const doElemento = m.atalhos.get(elemento);
  if (!doElemento) return m;
  let diferencas = m.diferencas;
  let atalhos = m.atalhos;
  for (const [nome, v] of doElemento) {
    const def = definicaoDoAtalho(elemento, nome);
    if (!def?.expandir(v.valor, v.texto).some(([p]) => p === propriedade)) continue;
    diferencas = diferencas === m.diferencas ? copiar(diferencas) : diferencas;
    atalhos = atalhos === m.atalhos ? copiar(atalhos) : atalhos;
    tirarDoMapa(atalhos, elemento, nome);
    for (const [p, d] of diferencas.get(elemento) ?? []) {
      if (d.atalho !== nome) continue;
      const { atalho: _a, ...solto } = d;
      porNoMapa(diferencas, elemento, p, solto);
    }
  }
  return diferencas === m.diferencas ? m : { ...m, diferencas, atalhos };
}

/** O modelo sem o que ele mesmo escreve numa propriedade (ou num atalho e nas propriedades que ele escreve). */
function semOProprio(m: Modelo, elemento: string, nome: string, ehAtalho: boolean): Modelo {
  const diferencas = copiar(m.diferencas);
  const atalhos = copiar(m.atalhos);
  if (ehAtalho) {
    tirarDoMapa(atalhos, elemento, nome);
    for (const [p, d] of [...(diferencas.get(elemento) ?? [])]) if (d.atalho === nome) tirarDoMapa(diferencas, elemento, p);
  } else {
    tirarDoMapa(diferencas, elemento, nome);
  }
  return { ...m, diferencas, atalhos };
}

/** A situação do valor novo: a que o próprio modelo já dava, senão a do modelo de cima. Uma escolha ganha o valor novo entre as opções. */
function situacaoDoNovo(propria: Situacao | undefined, deCima: Situacao | undefined, texto: string): Situacao {
  const s = propria ?? deCima ?? { tipo: "ajustavel" };
  return s.tipo === "escolha" && !s.opcoes.some((o) => normalizar(o) === normalizar(texto)) ? { tipo: "escolha", opcoes: [...s.opcoes, texto] } : s;
}

/** O aviso de norma, dito para um modelo: "o modelo sai da norma neste ponto". */
const paraOModelo = (aviso: string | undefined) => aviso?.replace("o trabalho sai da norma", "o modelo sai da norma");

/**
 * Muda uma propriedade (ou um atalho, como "fonte e tamanho" da APA) do
 * modelo da pessoa. `deCima` é o modelo de onde ele vem, já somado. Um valor
 * igual ao que valeria sem ele deixa de ser escrito (o modelo volta a seguir o
 * de cima). Devolve o modelo novo e os avisos de norma, ou o erro de leitura.
 */
export function mudarUmValor(deCima: ModeloResolvido, modelo: Modelo, elemento: string, propriedade: string, escrito: string): MudancaNoModelo {
  const def = definicaoDaPropriedade(elemento, propriedade);
  const at = def ? undefined : definicaoDoAtalho(elemento, propriedade);
  if (!def && !at) return { ok: false, erro: `${caminho(elemento)} não tem “${propriedade}”.` };
  if (def && normalizar(def.nome) === "estilo csl") return { ok: false, erro: "O estilo das referências se troca em “Trocar o estilo…”." };
  const nome = (def ?? at)!.nome;
  const lido = (def ?? at)!.tipo.ler(escrito, nome);
  if (!lido.ok) return { ok: false, erro: lido.erro };
  const quem = modelo.identificacao.nome;

  const base = def ? desfazerAtalhosQueEscrevem(modelo, elemento, nome) : modelo;
  const sem = semOProprio(base, elemento, nome, !!at);
  const semResolvido = porCimaDe(deCima, sem);
  const deCimaV = def ? valorEfetivo(deCima, elemento, nome) : deCima.atalhos.get(elemento)?.get(nome);
  const aviso = paraOModelo(avisoDeNorma(deCima, deCimaV, lido.texto) ?? avisoDeEscolha(deCimaV, lido.texto));
  const avisos = aviso ? [aviso] : [];

  if (def) {
    // Igual ao que valeria sem ele: o modelo deixa de escrever o valor.
    const semEle = valorEfetivo(semResolvido, elemento, nome);
    if (semEle && normalizar(semEle.texto) === normalizar(lido.texto)) return { ok: true, modelo: sem, avisos: [] };
    const proprio = base.diferencas.get(elemento)?.get(nome);
    const novo: ValorNoModelo = {
      valor: lido.valor,
      texto: lido.texto,
      origem: proprio?.origem ?? origemNoModelo(quem),
      situacao: situacaoDoNovo(proprio?.situacao, semEle?.situacao, lido.texto),
      ...(proprio?.nota ? { nota: proprio.nota } : {}),
      de: quem,
    };
    const diferencas = copiar(base.diferencas);
    porNoMapa(diferencas, elemento, nome, novo);
    return { ok: true, modelo: { ...base, diferencas }, avisos };
  }

  // Um atalho: escreve as propriedades dele. Igual ao que valeria sem ele: sai inteiro.
  const expandidas = at!.expandir(lido.valor, lido.texto);
  const iguais = expandidas.every(([p, t]) => {
    const v = valorEfetivo(semResolvido, elemento, p);
    return !!v && normalizar(v.texto) === normalizar(t);
  });
  if (iguais) return { ok: true, modelo: sem, avisos: [] };
  const proprio = modelo.atalhos.get(elemento)?.get(nome);
  const doAtalho: ValorNoModelo = {
    valor: lido.valor,
    texto: lido.texto,
    origem: proprio?.origem ?? origemNoModelo(quem),
    situacao: situacaoDoNovo(proprio?.situacao, deCimaV?.situacao, lido.texto),
    ...(proprio?.nota ? { nota: proprio.nota } : {}),
    de: quem,
    atalho: nome,
  };
  const diferencas = copiar(sem.diferencas);
  const atalhos = copiar(sem.atalhos);
  porNoMapa(atalhos, elemento, nome, doAtalho);
  for (const [p, t] of expandidas) {
    const lidoProp = definicaoDaPropriedade(elemento, p)?.tipo.ler(t, p);
    if (!lidoProp?.ok) return { ok: false, erro: `“${nome}”: não consegui ler “${t}” em ${p}.` };
    porNoMapa(diferencas, elemento, p, { ...doAtalho, valor: lidoProp.valor, texto: lidoProp.texto, situacao: { tipo: "confirmada" } });
  }
  return { ok: true, modelo: { ...sem, diferencas, atalhos }, avisos };
}

/**
 * O modelo deixa de escrever a propriedade (volta a seguir o de cima). Um atalho que a escrevia vira as outras
 * propriedades soltas, com a origem, a situação e o comentário de antes (R6k-4).
 */
export function tirarUmValor(modelo: Modelo, elemento: string, propriedade: string, ehAtalho = false): Modelo {
  if (ehAtalho) return modelo.atalhos.get(elemento)?.has(propriedade) ? semOProprio(modelo, elemento, propriedade, true) : modelo;
  if (!modelo.diferencas.get(elemento)?.has(propriedade)) return modelo;
  return semOProprio(desfazerAtalhosQueEscrevem(modelo, elemento, propriedade), elemento, propriedade, false);
}

/** Várias propriedades de uma vez (a escrita da janelinha e do painel: "espaço antes" e "espaço depois" juntos). */
export function mudarNoModelo(deCima: ModeloResolvido, modelo: Modelo, elemento: string, escrita: ReadonlyArray<readonly [string, string]>): MudancaNoModelo {
  let atual = modelo;
  const avisos: string[] = [];
  for (const [propriedade, escrito] of escrita) {
    const r = mudarUmValor(deCima, atual, elemento, propriedade, escrito);
    if (!r.ok) return r;
    atual = r.modelo;
    avisos.push(...r.avisos);
  }
  return { ok: true, modelo: atual, avisos };
}

/** Uma mudança entre duas versões do modelo: o elemento, a propriedade (ou o atalho) e o texto antes e depois. */
export interface DiferencaEntreVersoes {
  elemento: string;
  propriedade: string;
  antes?: string;
  depois?: string;
}

/** O que mudou entre o modelo salvo e o que está na tela: o "N mudanças ainda não salvas" do Editor de modelo. */
export function mudancasNaoSalvas(salvo: Modelo, atual: Modelo): DiferencaEntreVersoes[] {
  const saida: DiferencaEntreVersoes[] = [];
  const comparar = (a: ValoresPorElemento, b: ValoresPorElemento, soPropriasDoAtalho: boolean) => {
    const elementos = new Set([...a.keys(), ...b.keys()]);
    for (const el of elementos) {
      const props = new Set([...(a.get(el)?.keys() ?? []), ...(b.get(el)?.keys() ?? [])]);
      for (const p of props) {
        const va = a.get(el)?.get(p);
        const vb = b.get(el)?.get(p);
        // As propriedades escritas por um atalho contam no atalho.
        if (soPropriasDoAtalho && (va?.atalho || vb?.atalho)) continue;
        if (va?.texto === vb?.texto) continue;
        saida.push({ elemento: el, propriedade: p, ...(va ? { antes: va.texto } : {}), ...(vb ? { depois: vb.texto } : {}) });
      }
    }
  };
  comparar(salvo.diferencas, atual.diferencas, true);
  comparar(salvo.atalhos, atual.atalhos, false);
  // O estilo importado trocado por outra versão dele: o nome é o mesmo, e só o arquivo muda (R17e).
  const estilos = (m: Modelo) => JSON.stringify((m.estilos ?? []).map((e) => [e.nome, e.conteudo]).sort());
  if (estilos(salvo) !== estilos(atual) && !saida.some((d) => d.elemento === "citacoes" && d.propriedade === "estilo csl")) {
    const nome = (m: Modelo) => m.diferencas.get("citacoes")?.get("estilo csl")?.texto ?? m.estilos?.[0]?.nome;
    const antes = nome(salvo);
    const depois = nome(atual);
    saida.push({ elemento: "citacoes", propriedade: "estilo csl", ...(antes ? { antes } : {}), ...(depois ? { depois } : {}) });
  }
  // Os dados da instituição (4b-6c): o nome, o curso, a cidade e a logo (pelo código da imagem).
  for (const campo of ["instituicao", "curso", "cidade"] as const) {
    const antes = salvo.dadosDaInstituicao?.[campo];
    const depois = atual.dadosDaInstituicao?.[campo];
    if (antes !== depois) saida.push({ elemento: "dadosDaInstituicao", propriedade: campo, ...(antes ? { antes } : {}), ...(depois ? { depois } : {}) });
  }
  const logoAntes = salvo.dadosDaInstituicao?.logo?.id;
  const logoDepois = atual.dadosDaInstituicao?.logo?.id;
  if (logoAntes !== logoDepois) saida.push({ elemento: "dadosDaInstituicao", propriedade: "logo", ...(logoAntes ? { antes: logoAntes } : {}), ...(logoDepois ? { depois: logoDepois } : {}) });
  // 3n-1a: a imagem de fundo, como a logo.
  const fundoAntes = salvo.dadosDaInstituicao?.imagemDeFundo?.id;
  const fundoDepois = atual.dadosDaInstituicao?.imagemDeFundo?.id;
  if (fundoAntes !== fundoDepois) saida.push({ elemento: "dadosDaInstituicao", propriedade: "imagemDeFundo", ...(fundoAntes ? { antes: fundoAntes } : {}), ...(fundoDepois ? { depois: fundoDepois } : {}) });
  return saida;
}

/** Os elementos em que o modelo escreve algum valor seu (os selos "Alterado" do índice). */
export function elementosComValorProprio(m: Modelo): Set<string> {
  return new Set([...[...m.diferencas].filter(([, p]) => p.size).map(([el]) => el), ...[...m.atalhos].filter(([, p]) => p.size).map(([el]) => el)]);
}

/** "Recuo à esquerda e espaço antes": as propriedades que o modelo escreve num elemento, em palavras. */
export function propriedadesProprias(m: Modelo, elemento: string): string {
  const nomes = new Set<string>();
  for (const [p, v] of m.diferencas.get(elemento) ?? []) nomes.add(v.atalho ?? p);
  return listarComE([...nomes]);
}

/**
 * O modelo volta a usar o estilo das referências do modelo de cima (4b-6b):
 * sai o estilo importado que ele escrevia, com o pai, e o recuo "como no
 * estilo" que a importação tinha posto (comEstiloImportado). O resto fica.
 */
export function comEstiloDeCima(m: Modelo): Modelo {
  const diferencas = copiar(m.diferencas);
  tirarDoMapa(diferencas, "citacoes", "estilo csl");
  const recuo = diferencas.get("referencias")?.get("recuo das linhas seguintes");
  if (recuo?.origem.startsWith("estilo importado")) tirarDoMapa(diferencas, "referencias", "recuo das linhas seguintes");
  // As escolhas da lista que a importação pôs em "como no estilo" saem: volta a valer o modelo de cima (5c).
  for (const nome of REGRAS_DA_LISTA_DO_MODELO_DE_CIMA) if (diferencas.get("citacoes")?.get(nome)?.origem.startsWith("estilo importado")) tirarDoMapa(diferencas, "citacoes", nome);
  const { estilos: _e, ...resto } = m;
  return { ...resto, diferencas };
}
