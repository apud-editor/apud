// Onde a janelinha do ⚙ abre (17e-B, item 4 da revisão de usabilidade): embaixo do bloco que ela ajusta e, se não
// couber, em cima dele; sem cobrir a linha onde está o cursor. Só a conta, sem tela: todas as medidas são da folha que
// rola (a mesma conta de `medirBloco`), em pixels.

export interface MedidasDoLugar {
  /** O alto e o pé do bloco da janelinha. */
  blocoTopo: number;
  blocoBase: number;
  /** A linha onde está o cursor, se o cursor está dentro desse bloco; senão, nulo. */
  linha: { topo: number; base: number } | null;
  /** A altura da janelinha. */
  altura: number;
  /** O que se vê da folha agora: de onde até onde. */
  visivelDe: number;
  visivelAte: number;
  /** O respiro entre a janelinha e as bordas da folha que se vê. */
  margem: number;
}

/** O vazio entre o bloco (ou a linha do cursor) e a janelinha. */
export const RESPIRO_DA_JANELINHA = 8;
/** O ⚙ fica no começo do bloco: sem linha do cursor, a janelinha abre embaixo dele (a altura do botão e um respiro). */
const ALTURA_DO_ENGRENAGEM = 32;

/** Menos que isto não adianta: uma janelinha encolhida abaixo disso mostra pouco e rola demais. */
export const ALTURA_MINIMA_UTIL = 260;

export interface LugarDaJanelinha {
  /** O alto da janelinha, na folha. */
  topo: number;
  /** Quanto a folha precisa rolar para a janelinha caber (zero quando já cabe). */
  rolar: number;
  /** Se a janelinha não cabe inteira onde abriu, a altura a que ela encolhe (o meio rola por dentro; o pé fica à vista). */
  alturaMaxima?: number;
}

/**
 * Tenta, nesta ordem, um lugar onde a janelinha caiba inteira: embaixo do bloco; em cima do bloco; embaixo da linha do
 * cursor; em cima dela. Se em nenhum cabe (a janelinha do parágrafo tem perto de 30 controles), ela encolhe e rola por
 * dentro no maior vão que sobra junto do bloco (e, se o bloco é mais alto que a tela, junto da linha do cursor). Só se
 * nem isso houver, abre embaixo da linha do cursor (ou do ⚙) e a folha rola o mínimo.
 */
export function lugarDaJanelinha(m: MedidasDoLugar): LugarDaJanelinha {
  const g = RESPIRO_DA_JANELINHA;
  const de = m.visivelDe + m.margem;
  const ate = m.visivelAte - m.margem;
  type Vao = { embaixoDe: number } | { emCimaDe: number };
  const vaos: Vao[] = [{ embaixoDe: m.blocoBase }, { emCimaDe: m.blocoTopo }];
  if (m.linha) vaos.push({ embaixoDe: m.linha.base }, { emCimaDe: m.linha.topo });
  const espaco = (v: Vao) => ("embaixoDe" in v ? ate - (v.embaixoDe + g) : v.emCimaDe - g - de);
  const topoCom = (v: Vao, altura: number) => ("embaixoDe" in v ? v.embaixoDe + g : v.emCimaDe - g - altura);
  const cabe = (v: Vao) => espaco(v) >= m.altura;
  const inteiro = vaos.find(cabe);
  if (inteiro) return { topo: topoCom(inteiro, m.altura), rolar: 0 };
  // Nenhum vão tem a altura toda: o maior, entre os do bloco e depois entre os da linha, desde que dê para usar.
  for (const grupo of [vaos.slice(0, 2), vaos.slice(2)]) {
    const melhor = grupo.reduce<Vao | null>((a, v) => (!a || espaco(v) > espaco(a) ? v : a), null);
    if (melhor && espaco(melhor) >= ALTURA_MINIMA_UTIL) {
      const altura = Math.floor(espaco(melhor));
      return { topo: topoCom(melhor, altura), rolar: 0, alturaMaxima: altura };
    }
  }
  const topo = m.linha ? m.linha.base + g : m.blocoTopo + ALTURA_DO_ENGRENAGEM;
  return { topo, rolar: Math.max(0, topo + m.altura - ate) };
}
