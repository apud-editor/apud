// O que uma atualização do programa não pode cortar no meio (R12c): uma exportação (com o "Salvar como" aberto) ou uma
// troca da pasta dos trabalhos. Quem começa uma delas a passa por `emAndamento`; a atualização espera por todas.

const andando = new Set<Promise<unknown>>();

/** Diz que isto está andando até terminar (bem ou mal). Devolve a mesma promessa. */
export function emAndamento<T>(p: Promise<T>): Promise<T> {
  andando.add(p);
  const tirar = () => void andando.delete(p);
  p.then(tirar, tirar);
  return p;
}

export async function esperarOQueAnda(): Promise<void> {
  while (andando.size) await Promise.allSettled([...andando]);
}
