// Onde o cartão do pop-up "Anotar lendo" fica dentro da janela dele (R15h). A janela não muda de tamanho, e o cartão cresce e encolhe
// a partir do canto que está parado. É só a conta, sem tela; a mesma, em pontos da tela, está em src-tauri/arquivos/src/janelas.rs.

export interface Area {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** O que o programa diz da janela, nas medidas do desenho e a partir do canto dela. */
export interface Posta {
  /** O canto parado é o da direita, e o de baixo. */
  direita: boolean;
  baixo: boolean;
  ancora: readonly [number, number];
  /** A parte livre do monitor. Nula no navegador, onde não há limite. */
  livre: Area | null;
  /** O maior cartão que cabe: passando disto, ele rola por dentro. */
  cabe: readonly [number, number] | null;
}

/** A área de um cartão deste tamanho, a partir do canto parado, inteira na parte livre do monitor. */
export function areaDoCartao({ direita, baixo, ancora, livre, cabe }: Posta, largura: number, altura: number): Area {
  const [l, a] = cabe ? [Math.min(largura, cabe[0]), Math.min(altura, cabe[1])] : [largura, altura];
  const comeco = (noFim: boolean, tamanho: number, de: number, espaco: number, canto: number) => {
    const c = noFim ? -tamanho : 0;
    return livre ? Math.max(de - canto, Math.min(c, de + espaco - tamanho - canto)) : c;
  };
  return {
    x: comeco(direita, l, livre?.x ?? 0, livre?.largura ?? 0, ancora[0]),
    y: comeco(baixo, a, livre?.y ?? 0, livre?.altura ?? 0, ancora[1]),
    largura: l,
    altura: a,
  };
}

export function juntas(a: Area, b: Area): Area {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return { x, y, largura: Math.max(a.x + a.largura, b.x + b.largura) - x, altura: Math.max(a.y + a.altura, b.y + b.altura) - y };
}

export const mesmaArea = (a: Area | null, b: Area | null) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.largura === b.largura && a.altura === b.altura);
export const mesmaPosta = (a: Posta, b: Posta) =>
  a.direita === b.direita && a.baixo === b.baixo && a.ancora.every((v, i) => v === b.ancora[i]) && mesmaArea(a.livre, b.livre) && (a.cabe === b.cabe || !!a.cabe?.every((v, i) => v === b.cabe?.[i]));
