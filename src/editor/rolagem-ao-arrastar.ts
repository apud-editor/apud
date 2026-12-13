// A rolagem sozinha ao arrastar um bloco pela alça (a do texto e a da Abertura), R2d-2 (M-12).
//
// Antes, a folha rolava `distância / 4` px a cada quadro: 660 px/s na borda e sem limite com o mouse fora da folha (no Windows,
// vários parágrafos em menos de um segundo, sem dar tempo de soltar no lugar certo). Agora a velocidade cresce com a distância
// da borda (devagar no começo da faixa), tem um teto e é contada pelo relógio, e não pelos quadros.

/** A faixa, junto da borda da folha, em que ela rola sozinha (px). */
export const BORDA_DA_ROLAGEM = 48;
/** A velocidade na borda (e com o mouse fora da folha), em px por segundo: cerca de três parágrafos por segundo. */
export const VELOCIDADE_MAXIMA = 320;

/**
 * A velocidade da rolagem (px/s, com sinal: negativo é para cima) com o mouse em `y`, numa folha que vai de `topo` a `base`.
 * Zero fora das faixas; dentro delas, cresce com o quadrado da proximidade da borda, até o teto.
 */
export function velocidadeDaRolagem(y: number, topo: number, base: number): number {
  const proximidade = (dentro: number) => Math.min(1, Math.max(0, dentro / BORDA_DA_ROLAGEM));
  const emCima = proximidade(topo + BORDA_DA_ROLAGEM - y);
  const embaixo = proximidade(y - (base - BORDA_DA_ROLAGEM));
  if (emCima > 0) return -Math.round(VELOCIDADE_MAXIMA * emCima * emCima);
  if (embaixo > 0) return Math.round(VELOCIDADE_MAXIMA * embaixo * embaixo);
  return 0;
}

/** O mais que um quadro conta (ms): se a tela travou, a folha não dá um salto quando volta. */
const MAIOR_QUADRO = 50;

/**
 * Transforma a velocidade em passos inteiros de px a cada quadro, pelo relógio (o `agora` que o requestAnimationFrame dá), guardando o
 * resto que não deu um pixel inteiro: assim 60 e 144 quadros por segundo rolam o mesmo, e uma velocidade baixa também anda.
 */
export function medidorDaRolagem() {
  let ultimo: number | null = null;
  let resto = 0;
  return {
    passo(velocidade: number, agora: number): number {
      const ms = ultimo === null ? 0 : Math.min(Math.max(agora - ultimo, 0), MAIOR_QUADRO);
      ultimo = agora;
      if (!velocidade) {
        resto = 0;
        return 0;
      }
      resto += (velocidade * ms) / 1000;
      const inteiro = Math.trunc(resto);
      resto -= inteiro;
      return inteiro;
    },
  };
}
