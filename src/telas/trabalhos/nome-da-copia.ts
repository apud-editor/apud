// O nome da cópia de um trabalho (R14c): "(cópia) X" no começo, para não sumir no corte; a segunda é "(cópia 2) X", e a
// cópia de uma cópia não acumula. As cópias antigas, com "(cópia)" no fim, ficam como estão.

const PREFIXO = /^\(cópia(?: (\d+))?\) /;

/** O nome sem o "(cópia)" do começo e o número da cópia (0: não é uma cópia). */
export function partesDaCopia(nome: string): { base: string; numero: number } {
  const achado = PREFIXO.exec(nome);
  return achado ? { base: nome.slice(achado[0].length), numero: Number(achado[1] ?? 1) } : { base: nome, numero: 0 };
}

/** O nome da próxima cópia de `nome`, sem repetir nenhum dos `existentes`. */
export function nomeDaCopiaDoTrabalho(nome: string, existentes: readonly string[]): string {
  const { base } = partesDaCopia(nome);
  const igual = (s: string) => s.trim().toLocaleLowerCase("pt-BR");
  const ocupados = new Set([nome, ...existentes].map(igual));
  if (!ocupados.has(igual(`(cópia) ${base}`))) return `(cópia) ${base}`;
  for (let n = 2; ; n++) if (!ocupados.has(igual(`(cópia ${n}) ${base}`))) return `(cópia ${n}) ${base}`;
}
