// A aba só é entregue com a página dela já aberta. Antes, com o computador ocupado, o primeiro comando podia chegar à aba
// ainda vazia, e a página que abria em seguida o derrubava ("Execution context was destroyed", no PR 338).

import { expect, it } from "vitest";
import { abrirOChrome, CHROME } from "./chrome";

it.skipIf(!CHROME && !process.env.CI)("uma página que demora a chegar: a espera do teste não se perde", async () => {
  const { paginas, fechar } = await abrirOChrome({ "index.html": `<!doctype html><script>window.pronto = "sim"</script>` }, 1, 700);
  try {
    expect(await paginas[0].rodar(`new Promise((f) => { const v = () => (window.pronto ? f(window.pronto) : setTimeout(v, 20)); v(); })`)).toBe("sim");
  } finally {
    await fechar();
  }
}, 60_000);
