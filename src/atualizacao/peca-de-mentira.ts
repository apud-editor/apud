// Só no `npm run dev`: uma atualização de mentira, para ver e fotografar as telas no navegador. No console:
// localStorage.setItem("apud:atualizacao-de-mentira", "nova") (ou "em-dia", "sem-internet", "nao-confere") e recarregar.
// Com "recebe-testes" no nome ("nova recebe-testes"), a janela "Sobre" mostra o que mostra a quem as recebe.

import type { PecaDeAtualizacao } from "./atualizador";

export function pecaDeMentira(): PecaDeAtualizacao | null {
  const escrito = typeof localStorage === "undefined" ? null : localStorage.getItem("apud:atualizacao-de-mentira");
  if (!escrito) return null;
  const [caso, testes] = escrito.split(" ");
  const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
  return {
    async procurar() {
      await esperar(900);
      if (caso === "sem-internet") throw new Error("sem internet");
      return caso === "em-dia" ? null : "0.1.700";
    },
    recebeTestes: async () => testes === "recebe-testes",
    async baixar(_versao, aoAndar) {
      for (let p = 0; p <= 100; p += 4) {
        aoAndar(p);
        await esperar(200);
      }
      if (caso === "nao-confere") throw new Error("o arquivo que veio não passou na conferência de segurança");
    },
    async instalar() {
      throw new Error("esta é a prévia no navegador");
    },
  };
}
