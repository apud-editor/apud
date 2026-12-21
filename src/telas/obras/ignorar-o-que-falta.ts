// "Ignorar os dados que faltam" no ⋯ da obra (R11b), o mesmo na coluna Referências do trabalho e na tela Biblioteca: a
// obra ganha a marca em tudo o que falta agora, é gravada pelo caminho de cada tela (o mesmo do Salvar do formulário), e
// o aviso diz o que foi ignorado, com "Desfazer", que tira só essas marcas.

import type { Referencia } from "../../documento/modelo";
import { avisar } from "../../pecas/Aviso";
import { comOQueFaltaIgnorado, fraseDoIgnorado, semAsMarcas, type DadoQueFalta } from "../../referencias/faltam";

/**
 * `gravar` recebe o que fazer com a obra como ela está na hora (a do aviso pode ter mudado até o "Desfazer") e diz se
 * gravou. Sem nada que falte, ou sem gravar, não há aviso.
 */
export function ignorarOQueFaltaComAviso(obra: Referencia, faltam: readonly DadoQueFalta[], gravar: (mudar: (r: Referencia) => Referencia) => boolean): void {
  if (faltam.length === 0 || !gravar((r) => comOQueFaltaIgnorado(r, faltam))) return;
  const chaves = faltam.map((d) => d.chave);
  avisar({ texto: fraseDoIgnorado(obra, faltam), acoes: [{ rotulo: "Desfazer", aoClicar: () => void gravar((r) => semAsMarcas(r, chaves)) }] });
}
