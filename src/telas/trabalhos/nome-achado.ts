// O pedaço do nome que a busca achou (R21), sem ligar para acento nem maiúsculas: as posições no nome como ele é escrito.

const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");

/** `[início, fim]` do primeiro pedaço do nome que casa com o termo, ou `null`. */
export function pedacoAchado(nome: string, termo: string): [number, number] | null {
  const procurado = simples(termo.trim());
  if (!procurado) return null;
  let limpo = "";
  // Para cada letra do nome limpo, onde ela começa e acaba no nome escrito.
  const origem: [number, number][] = [];
  let i = 0;
  for (const letra of nome) {
    const s = simples(letra);
    for (let k = 0; k < s.length; k++) origem.push([i, i + letra.length]);
    // O acento escrito à parte (nome decomposto) some na limpeza: fica junto da letra de antes.
    if (!s && origem.length) origem[origem.length - 1][1] = i + letra.length;
    limpo += s;
    i += letra.length;
  }
  const de = limpo.indexOf(procurado);
  return de < 0 ? null : [origem[de][0], origem[de + procurado.length - 1][1]];
}

/** Se o nome casa com o termo. */
export const casaComABusca = (nome: string, termo: string) => !termo.trim() || pedacoAchado(nome, termo) !== null;
