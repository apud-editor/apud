// Um grupo da forma resolvida lido na primeira vez em que é pedido (e guardado):
// quem converte lê só o que usa, e um valor que o trabalho não usa nunca é procurado.

export function preguicoso<T extends object>(alvo: T, nome: keyof T & string, ler: () => unknown): void {
  Object.defineProperty(alvo, nome, {
    enumerable: true,
    configurable: true,
    get() {
      const valor = ler();
      Object.defineProperty(alvo, nome, { value: valor, enumerable: true });
      return valor;
    },
  });
}
