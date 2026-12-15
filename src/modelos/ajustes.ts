// As escolhas de um trabalho: as regras "ajustáveis" e as "escolhas" podem ser
// trocadas nas Configurações de cada trabalho, sem mexer no modelo. Elas são
// mais uma camada por cima do modelo (Em branco › ABNT › este trabalho).
//
// Etapa 2: o "Todos os iguais" da janelinha do ⚙ também grava aqui. Ele pode
// mudar a aparência e as opções de um elemento mesmo quando a norma fixa o
// valor (decisão do Francisco, 24/11/2026): a escolha vale, com um aviso de
// que o trabalho sai da norma. As regras de citação fixas continuam fixas.
//
// No .apud, cada escolha tem o caminho do elemento e o nome da propriedade:
//   "Texto › fonte": "Arial", "Títulos › Nível 2 › destaque": "negrito".
// As de Citações e referências (as Escolhas do autor) vão só com o nome da
// regra: "referências, prenomes": "abreviados".

import { ESTILOS_PRONTOS } from "../citacoes/estilo-importado";
import { listarComE, normalizar } from "../perfis/texto";
import { atalho, elementoPeloCaminho, propriedade } from "./elementos";
import { avisoDeEscolha, avisoDeNorma } from "./excecoes";
import { deOndeVem, somar, valorEfetivo } from "./herdar";
import type { Mensagem, ModeloResolvido, ValorNoModelo, ValoresPorElemento } from "./tipos";

interface Destino {
  elemento: string;
  propriedade: string;
}

/** "Títulos › Nível 2 › destaque" → Títulos › Nível 2, destaque; "referências, prenomes" → Citações e referências. */
export function destinoDaEscolha(chave: string): Destino | undefined {
  const partes = chave.split(/\s*›\s*/);
  if (partes.length === 1) return { elemento: "citacoes", propriedade: normalizar(chave) };
  const nome = partes.pop()!;
  const el = elementoPeloCaminho(partes.join(" › "));
  return el ? { elemento: el.id, propriedade: normalizar(nome) } : undefined;
}

/**
 * A escolha do estilo pronto no "Como citar" (14b-2): o trabalho guarda o nome
 * do arquivo do estilo (Vancouver, IEEE) em ajustes[modelo]["estilo csl"]. Não é
 * uma regra que o trabalho troque como as outras (o "estilo csl" é fixo no
 * modelo): quem aplica é `normaDoTrabalho`, que põe o estilo pronto na cópia do
 * modelo do trabalho, do mesmo jeito que um modelo "ABNT com Vancouver" o leva
 * (`modeloComEstiloEscolhido`). Fora do modelo, o PDF da volta fica igual: sem a
 * escolha, nada mudou.
 */
export const AJUSTE_DO_ESTILO = normalizar("estilo csl");

/** O estilo pronto que o trabalho escolheu em "Como citar", se escolheu. */
export function estiloEscolhido(ajustes: Record<string, string>): string | undefined {
  for (const [chave, valor] of Object.entries(ajustes)) if (normalizar(chave) === AJUSTE_DO_ESTILO) return valor;
  return undefined;
}

/** De onde vem o valor que o trabalho escolheu. */
export const ORIGEM_DO_AJUSTE = "configurações do trabalho";

/**
 * O valor que o modelo dá ao destino: o do atalho, como escrito, ou o que vale
 * para a propriedade (o do elemento ou o de um elemento de cima: o Parágrafo
 * segue a entrelinha do Texto).
 */
function atual(modelo: ModeloResolvido, d: Destino): ValorNoModelo | undefined {
  if (!propriedade(d.elemento, d.propriedade) && atalho(d.elemento, d.propriedade)) return modelo.atalhos.get(d.elemento)?.get(d.propriedade);
  return valorEfetivo(modelo, d.elemento, d.propriedade);
}

/** As escolhas de um trabalho como uma camada de valores, como a de um modelo (as diferenças e os atalhos). */
export interface CamadaDosAjustes {
  diferencas: ValoresPorElemento;
  atalhos: ValoresPorElemento;
}

/**
 * Aplica as escolhas de um trabalho sobre o modelo. Devolve o modelo com as
 * escolhas, ou só as mensagens de erro, se alguma não for aceita (aí nada se
 * aplica: o trabalho continua com os valores do modelo). As mensagens de aviso
 * (valor que sai da norma) não impedem: o modelo volta junto com elas.
 */
export function aplicarAjustes(modelo: ModeloResolvido, ajustes: Record<string, string>): { modelo?: ModeloResolvido; mensagens: Mensagem[] } {
  const { camada, mensagens } = camadaDosAjustes(modelo, ajustes);
  return camada ? { modelo: somar(modelo, camada), mensagens } : { mensagens };
}

/**
 * O modelo do trabalho com as escolhas que ele guarda para esse modelo (como a
 * norma do trabalho, sem o estilo escolhido e o idioma). Escolhas que não se
 * aplicam deixam o modelo como está. É com ele que a Abertura da lista vira a
 * das telas de hoje e volta (R3g-1), também na conversão dos arquivos antigos.
 */
export function modeloComAjustes(modelo: ModeloResolvido, ajustes: Record<string, Record<string, string>>): ModeloResolvido {
  const doModelo = ajustes[modelo.identificacao.nome];
  return doModelo && Object.keys(doModelo).length ? (aplicarAjustes(modelo, doModelo).modelo ?? modelo) : modelo;
}

/**
 * As escolhas de um trabalho como uma camada por cima do modelo, conferidas
 * como em aplicarAjustes. É também o que vira um modelo da pessoa no "Salvar
 * como modelo" (4a-2: modeloDoTrabalho, em modelos/da-pessoa.ts).
 */
export function camadaDosAjustes(modelo: ModeloResolvido, ajustes: Record<string, string>): { camada?: CamadaDosAjustes; mensagens: Mensagem[] } {
  const mensagens: Mensagem[] = [];
  const diferencas: ValoresPorElemento = new Map();
  const atalhos: ValoresPorElemento = new Map();
  const por = (mapa: ValoresPorElemento, elemento: string) => {
    if (!mapa.has(elemento)) mapa.set(elemento, new Map());
    return mapa.get(elemento)!;
  };

  for (const [nome, escrito] of Object.entries(ajustes)) {
    const erro = (texto: string) => mensagens.push({ gravidade: "erro", texto: `“${nome}”: ${texto}` });
    // O estilo pronto do "Como citar" não é uma camada de valores: confere-se só o nome (normaDoTrabalho aplica).
    if (normalizar(nome) === AJUSTE_DO_ESTILO) {
      if (!ESTILOS_PRONTOS.some((e) => e.nome === escrito)) erro(`escolha um dos estilos prontos: ${listarComE(ESTILOS_PRONTOS.map((e) => e.nome))}.`);
      continue;
    }
    const d = destinoDaEscolha(nome);
    const def = d && propriedade(d.elemento, d.propriedade);
    const at = d && !def ? atalho(d.elemento, d.propriedade) : undefined;
    const v = d && (def || at) ? atual(modelo, { elemento: d.elemento, propriedade: (def?.nome ?? at?.nome)! }) : undefined;
    if (!d || !v) {
      erro("essa regra não existe no modelo.");
      continue;
    }
    // Fixa na norma: só a aparência e as opções de um elemento podem sair dela (com aviso).
    // Um valor escrito por um atalho no próprio elemento (a fonte do Texto na APA, que se
    // escolhe junto com o tamanho) continua fixo: muda-se pelo par. Mas um elemento que só
    // herda esse valor (a Citação longa, a Tabela, a Fonte e nota, os Títulos e o número da
    // página herdam o tamanho do Texto) pode escrever o dele, com aviso (3j-1; antes, o
    // atalho do Texto travava o tamanho de todos eles na APA).
    const travadoPeloAtalho = !!v.atalho && !!def && deOndeVem(modelo, d.elemento, def.nome) === d.elemento;
    const foraDaNorma = v.situacao.tipo === "confirmada" && !travadoPeloAtalho && !!def && (def.grupo === "aparência" || def.grupo === "opções");
    if (v.situacao.tipo !== "ajustavel" && v.situacao.tipo !== "escolha" && !foraDaNorma) {
      erro("essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.");
      continue;
    }
    const lido = (def?.tipo ?? at!.tipo).ler(escrito, nome);
    if (!lido.ok) {
      erro(lido.erro);
      continue;
    }
    // Fora das opções da norma: nas regras de citação, não vale; na aparência (a fonte e o
    // tamanho da APA, escolhidos em par), vale com aviso, como um valor fixo (etapa 3b).
    const daAparencia = def ? def.grupo === "aparência" || def.grupo === "opções" : !!at;
    const opcoes = v.situacao.tipo === "escolha" ? v.situacao.opcoes : null;
    const foraDasOpcoes = !!opcoes && !opcoes.includes(lido.texto);
    if (opcoes && foraDasOpcoes && !daAparencia) {
      erro(`escolha uma das opções: ${listarComE(opcoes)}.`);
      continue;
    }
    const aviso = foraDaNorma ? avisoDeNorma(modelo, v, lido.texto) : foraDasOpcoes ? avisoDeEscolha(v, lido.texto) : undefined;
    if (aviso) mensagens.push({ gravidade: "aviso", texto: `“${nome}”: ${aviso}` });
    const novo: ValorNoModelo = { valor: lido.valor, texto: lido.texto, origem: ORIGEM_DO_AJUSTE, situacao: v.situacao, de: "este trabalho" };
    if (def) {
      por(diferencas, d.elemento).set(def.nome, novo);
      continue;
    }
    // Um atalho (a fonte e o tamanho da APA): escreve as propriedades dele.
    por(atalhos, d.elemento).set(at!.nome, { ...novo, atalho: at!.nome });
    for (const [prop, t] of at!.expandir(lido.valor, lido.texto)) {
      const lidoProp = propriedade(d.elemento, prop)!.tipo.ler(t, prop);
      if (lidoProp.ok) por(diferencas, d.elemento).set(prop, { ...novo, valor: lidoProp.valor, texto: lidoProp.texto, situacao: { tipo: "confirmada" }, atalho: at!.nome });
    }
  }

  if (mensagens.some((m) => m.gravidade === "erro")) return { mensagens: mensagens.filter((m) => m.gravidade === "erro") };
  return { camada: { diferencas, atalhos }, mensagens };
}
