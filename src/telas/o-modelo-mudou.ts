// A tela "o modelo mudou" (parte 4b-3, decisão 4): o texto de cada mudança.
// A conta do que mudou é da 4a-4 (modelos/mudou.ts); aqui ficam só as frases
// que a janela mostra: uma linha por mudança (as linhas do mesmo atalho
// juntas), com o antes, o depois, de qual modelo e a escolha do trabalho.

import { caminho, elementoPeloId } from "../modelos/elementos";
import type { LadoDaMudanca, Mudanca, ModeloMudou, MudancaNoValor, RevisaoNaCadeia } from "../modelos/mudou";

/** Um valor de uma linha da janela: o rótulo (só quando a linha junta vários), o antes e o depois. */
export interface ValorDaLinha {
  rotulo?: string;
  antes: string;
  depois: string;
}

/** Uma linha da janela, com uma caixa de marcar. */
export interface LinhaDoModeloMudou {
  /** As chaves que a caixa liga e desliga (as de `aceitas` em `trabalhoComModeloNovo`). */
  chaves: string[];
  titulo: string;
  tipo: Mudanca["tipo"];
  valores: ValorDaLinha[];
  /** O modelo que fez a mudança: "ABNT", "Revista X". */
  quem: string;
  /** Frases sobre as escolhas do trabalho que continuam valendo por cima. */
  escolhas: string[];
}

/** Uma linha do alto da janela: o que mudou em cada modelo da cadeia, com a nota da revisão. */
export interface RevisaoParaMostrar {
  texto: string;
  nota?: string;
  /** As notas das revisões do meio, da mais nova para a mais velha: "Ver as anteriores" (17b). Sem elas quando o trabalho não pulou revisões. */
  anteriores?: NotaDeRevisao[];
}

/** A nota de uma revisão que o trabalho pulou. */
export interface NotaDeRevisao {
  revisao: number;
  nota: string;
}

const SEM_VALOR = "sem valor";

/** O valor como a janela o mostra. Uma regra que o modelo guarda sem efeito ainda não muda o PDF. */
function textoDoLado(lado: LadoDaMudanca | undefined): string {
  if (!lado) return SEM_VALOR;
  const texto = lado.texto.trim() || SEM_VALOR;
  return lado.situacao.tipo === "desligada" ? `${texto} (sem efeito ainda)` : texto;
}

/** "Texto › tamanho": onde está o valor, como o modelo escreve. */
function lugarDoValor(m: MudancaNoValor): string {
  const el = elementoPeloId(m.elemento) ? caminho(m.elemento) : m.elemento;
  return `${el} › ${m.propriedade}`;
}

function escolhaDoTrabalho(m: MudancaNoValor): string | undefined {
  return m.escolhaDoTrabalho === undefined ? undefined : `Neste trabalho você escolheu “${m.escolhaDoTrabalho}”; a sua escolha continua valendo por cima.`;
}

/**
 * As linhas da janela, na ordem dos elementos. As mudanças que o mesmo atalho
 * do modelo escreveu ("margens: 3 cm 2 cm") entram numa linha só, com uma
 * caixa só: aceitar metade de um atalho deixaria o modelo contando uma coisa
 * e valendo outra.
 */
export function linhasDoModeloMudou(mudou: ModeloMudou): LinhaDoModeloMudou[] {
  const linhas: LinhaDoModeloMudou[] = [];
  const dosAtalhos = new Map<string, LinhaDoModeloMudou>();
  for (const m of mudou.perguntar) {
    if (m.tipo === "estilo") {
      linhas.push({ chaves: [m.chave], titulo: "Estilo das referências", tipo: "estilo", valores: [{ antes: `“${m.antes}”`, depois: `“${m.depois}”` }], quem: m.quem, escolhas: [] });
      continue;
    }
    if (m.tipo === "logo") {
      // 3n-1a: a imagem de fundo é uma imagem do modelo, como a logo.
      const [uma, sem, titulo] = m.chave === "logo" ? ["uma logo", "sem logo", "Logo da instituição"] : m.chave === "segundaLogo" ? ["uma logo", "sem a segunda logo", "Segunda logo"] : ["uma imagem", "sem imagem de fundo", "Imagem de fundo"];
      const antes = m.antes ? (m.antes.nome ?? uma) : sem;
      const depois = m.depois ? (m.depois.nome ?? uma) : sem;
      linhas.push({ chaves: [m.chave], titulo, tipo: "logo", valores: [{ antes, depois }], quem: m.quem, escolhas: [] });
      continue;
    }
    const valor: ValorDaLinha = { rotulo: m.propriedade, antes: textoDoLado(m.antes), depois: textoDoLado(m.depois) };
    const escolha = escolhaDoTrabalho(m);
    const chaveDoAtalho = m.atalho ? `${m.elemento}\u0000${m.atalho}` : undefined;
    const junto = chaveDoAtalho ? dosAtalhos.get(chaveDoAtalho) : undefined;
    if (junto) {
      junto.chaves.push(m.chave);
      junto.valores.push(valor);
      if (escolha) junto.escolhas.push(escolha);
      continue;
    }
    const linha: LinhaDoModeloMudou = {
      chaves: [m.chave],
      titulo: m.atalho && elementoPeloId(m.elemento) ? `${caminho(m.elemento)} › ${m.atalho}` : lugarDoValor(m),
      tipo: "valor",
      valores: [valor],
      quem: m.quem,
      escolhas: escolha ? [escolha] : [],
    };
    // Uma linha com um valor só mostra o valor sem rótulo (o título já diz qual é).
    linhas.push(linha);
    if (chaveDoAtalho) dosAtalhos.set(chaveDoAtalho, linha);
  }
  // Com um valor só, o título já é "elemento › propriedade": o rótulo repetiria.
  for (const l of linhas) if (l.valores.length === 1 && l.titulo.endsWith(` › ${l.valores[0].rotulo}`)) l.valores[0] = { antes: l.valores[0].antes, depois: l.valores[0].depois };
  return linhas;
}

/** O que mudou em cada modelo da cadeia, para o alto da janela (só os que mudaram). */
export function revisoesParaMostrar(mudou: ModeloMudou): RevisaoParaMostrar[] {
  const saida: RevisaoParaMostrar[] = [];
  for (const r of mudou.cadeia) {
    const texto = fraseDaRevisao(r);
    const nota = r.nota ? notaDaUltimaRevisao(r.nota) : "";
    const anteriores = r.nota && r.antes !== undefined && r.agora !== undefined ? notasDasRevisoesDoMeio(r.nota, r.antes, r.agora) : [];
    if (texto) saida.push({ texto, ...(nota ? { nota } : {}), ...(anteriores.length ? { anteriores } : {}) });
  }
  return saida;
}

/**
 * Só a nota da revisão nova. Os modelos do Apud escrevem a nota de cada revisão
 * na frente das de antes ("… Revisão 21: … Revisão 20: …"): a janela mostra só
 * a primeira, e não o histórico inteiro, que passava da altura da janela (5c).
 */
export function notaDaUltimaRevisao(nota: string): string {
  return nota.split(/\s(?=Revisão \d+(?: \([^)]*\))?:)/)[0].trim();
}

/**
 * As notas das revisões que o trabalho pulou: as que ficam entre a da cópia
 * (que a pessoa já conhece) e a de agora (que a janela mostra em cima). Os
 * modelos do Apud guardam a nota de cada revisão na frente das de antes
 * ("… Revisão 21: … Revisão 20: …"; a primeira frase é a da revisão de agora),
 * e é dali que elas saem. Um modelo que só diz a nota da última revisão não
 * tem o que mostrar.
 */
export function notasDasRevisoesDoMeio(nota: string, antes: number, agora: number): NotaDeRevisao[] {
  return nota
    .split(/\s(?=Revisão \d+(?: \([^)]*\))?:)/)
    .slice(1)
    .flatMap((parte) => {
      const m = parte.match(/^Revisão (\d+)(?: \([^)]*\))?:\s*([\s\S]*)$/);
      const revisao = m ? Number(m[1]) : 0;
      return m && revisao > antes && revisao < agora ? [{ revisao, nota: m[2].trim() }] : [];
    });
}

function fraseDaRevisao(r: RevisaoNaCadeia): string | undefined {
  if (r.antes === undefined && r.agora !== undefined) return `“${r.nome}” entrou no modelo (revisão ${r.agora}).`;
  if (r.agora === undefined) return `“${r.nomeAntes ?? r.nome}” saiu do modelo.`;
  const renomeado = r.nomeAntes && r.nomeAntes !== r.nome ? ` O modelo agora se chama “${r.nome}”, e se chamava “${r.nomeAntes}”.` : "";
  if (r.antes !== r.agora) return `“${r.nome}” passou da revisão ${r.antes} para a ${r.agora}.${renomeado}`;
  return renomeado ? renomeado.trim() : undefined;
}

/** Quantas coisas o modelo mudou, para a faixa do editor ("3 mudanças"). */
export function quantasMudancas(mudou: ModeloMudou): number {
  return linhasDoModeloMudou(mudou).length;
}

/** "1 mudança" ou "3 mudanças". */
export function frasePorQuantidade(n: number): string {
  return n === 1 ? "1 mudança" : `${n} mudanças`;
}

/** O que a pessoa escolheu em cada linha da janelinha (pelo número da linha). */
export type DecisoesDoModeloMudou = Readonly<Record<number, "manter" | "atualizar">>;

/** As chaves que entram: as das linhas em "Atualizar". As outras (decididas ou não) ficam como estavam. */
export function chavesAtualizadas(linhas: readonly LinhaDoModeloMudou[], decisoes: DecisoesDoModeloMudou): string[] {
  return linhas.flatMap((l, i) => (decisoes[i] === "atualizar" ? l.chaves : []));
}

/** Toda linha já tem a decisão dela: a pergunta acaba, e a marca do cabeçalho some. */
export function todasDecididas(linhas: readonly LinhaDoModeloMudou[], decisoes: DecisoesDoModeloMudou): boolean {
  return linhas.every((_, i) => !!decisoes[i]);
}
