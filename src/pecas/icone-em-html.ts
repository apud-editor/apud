// O mesmo ícone da peça Icone, em HTML, para o que o editor desenha dentro do texto (R15c): ali não há React.

import { FUNCOES, type NomeDeIcone } from "./funcoes";
import { TRACOS } from "./tracos";

const emAtributo = (nome: string) => nome.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);

export function iconeEmHtml(nome: NomeDeIcone, tamanho: 15 | 18 | 20 = 18): string {
  const tracos = TRACOS[FUNCOES[nome].traco].map(({ t, ...atributos }) => `<${t} ${Object.entries(atributos).map(([a, v]) => `${emAtributo(a)}="${v}"`).join(" ")}/>`);
  return `<svg class="ap-icone" width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" data-icone="${nome}" aria-hidden="true" focusable="false">${tracos.join("")}</svg>`;
}
