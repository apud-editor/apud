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
import { somar, valorEfetivo } from "./herdar";
import type { Mensagem, ModeloResolvido, ValoresPorElemento } from "./tipos";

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

/** As escolhas de um trabalho como uma camada de valores, como as diferenças de um modelo. */
export interface CamadaDosAjustes {
  diferencas: ValoresPorElemento;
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

  for (const [nome, escrito] of Object.entries(ajustes)) {
    const erro = (texto: string) => mensagens.push({ gravidade: "erro", texto: `“${nome}”: ${texto}` });
    // O estilo pronto do "Como citar" não é uma camada de valores: confere-se só o nome (normaDoTrabalho aplica).
    if (normalizar(nome) === AJUSTE_DO_ESTILO) {
      if (!ESTILOS_PRONTOS.some((e) => e.nome === escrito)) erro(`escolha um dos estilos prontos: ${listarComE(ESTILOS_PRONTOS.map((e) => e.nome))}.`);
      continue;
    }
    const d = destinoDaEscolha(nome);
    if (!d) {
      erro("essa regra não existe no modelo.");
      continue;
    }
    // Um atalho ("espaço antes e depois: 1 linha") é só um jeito de escrever: vira os valores dele, cada um por si.
    const at = !propriedade(d.elemento, d.propriedade) ? atalho(d.elemento, d.propriedade) : undefined;
    let escritos: ReadonlyArray<readonly [string, string]> = [[d.propriedade, escrito]];
    if (at) {
      const lido = at.tipo.ler(escrito, nome);
      if (!lido.ok) {
        erro(lido.erro);
        continue;
      }
      escritos = at.expandir(lido.valor, lido.texto);
    }
    for (const [prop, texto] of escritos) {
      const def = propriedade(d.elemento, prop);
      const v = def && valorEfetivo(modelo, d.elemento, def.nome);
      if (!v) {
        erro("essa regra não existe no modelo.");
        break;
      }
      // Fixa na norma: só a aparência e as opções de um elemento podem sair dela (com aviso).
      const daAparencia = def.grupo === "aparência" || def.grupo === "opções";
      const foraDaNorma = v.situacao.tipo === "confirmada" && daAparencia;
      if (v.situacao.tipo !== "ajustavel" && v.situacao.tipo !== "escolha" && !foraDaNorma) {
        erro("essa regra é fixa na norma e não pode ser trocada nas configurações do trabalho.");
        break;
      }
      const lido = def.tipo.ler(texto, nome);
      if (!lido.ok) {
        erro(lido.erro);
        break;
      }
      // Fora das opções da norma: nas regras de citação, não vale; na aparência, vale com aviso, como um valor fixo (etapa 3b).
      const opcoes = v.situacao.tipo === "escolha" ? v.situacao.opcoes : null;
      const foraDasOpcoes = !!opcoes && !opcoes.includes(lido.texto);
      if (opcoes && foraDasOpcoes && !daAparencia) {
        erro(`escolha uma das opções: ${listarComE(opcoes)}.`);
        break;
      }
      const aviso = foraDaNorma ? avisoDeNorma(modelo, v, lido.texto) : foraDasOpcoes ? avisoDeEscolha(v, lido.texto) : undefined;
      if (aviso) mensagens.push({ gravidade: "aviso", texto: `“${nome}”: ${aviso}` });
      if (!diferencas.has(d.elemento)) diferencas.set(d.elemento, new Map());
      diferencas.get(d.elemento)!.set(def.nome, { valor: lido.valor, texto: lido.texto, origem: ORIGEM_DO_AJUSTE, situacao: v.situacao, de: "este trabalho" });
    }
  }

  if (mensagens.some((m) => m.gravidade === "erro")) return { mensagens: mensagens.filter((m) => m.gravidade === "erro") };
  return { camada: { diferencas }, mensagens };
}
