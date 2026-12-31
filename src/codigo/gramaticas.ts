// As gramáticas das linguagens (R27d-1): a lowlight 3.3 (licença MIT) sobre a highlight.js (BSD de três cláusulas), com o Portugol,
// que é nosso. É um arquivo pesado e à parte: só se carrega quando há código no trabalho (`carregarOsDestaques`, em destaque.ts).
// Os testes e os scripts, que rodam no Node, o importam direto.

import { all, createLowlight } from "lowlight";
import { usarAsGramaticas } from "./destaque";
import { portugol } from "./portugol";

const { plaintext: _semLinguagem, ...linguagens } = all;
const lowlight = createLowlight({ ...linguagens, portugol });

usarAsGramaticas((linguagem, codigo) => (lowlight.registered(linguagem) ? lowlight.highlight(linguagem, codigo) : undefined));

export const linguagensDaPeca = (): string[] => lowlight.listLanguages();
