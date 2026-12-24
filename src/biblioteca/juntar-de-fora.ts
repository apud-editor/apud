// A biblioteca mudou nos dois lados (R17a): aqui, com o programa aberto, e no arquivo, que o OneDrive trouxe de outro
// computador. Gravar a daqui por cima perderia as obras cadastradas lá. Esta conta junta as duas, a partir de `base`, a
// última que era igual nos dois lados:
//   - o que só um lado mudou, cadastrou, apagou ou juntou vale;
//   - a mesma obra mudada nos dois fica com os dados de quem a mudou por último, e sobe a revisão (os trabalhos que já viram
//     uma das duas recebem a que ficou);
//   - a obra apagada de um lado e mudada do outro fica: apagar de novo é um clique, e a mudança não voltaria;
//   - a obra juntada a outra de um lado fica juntada, mesmo que o outro a tenha mudado.
// O arquivo de fora, inteiro, vai antes para as cópias de segurança (guardada.ts). Só conta: nada lê nem grava.

import { dadosDaObra, type Biblioteca, type ObraDaBiblioteca, type OrigemDaObra } from "./biblioteca";

const textoDaObra = (o: ObraDaBiblioteca): string => JSON.stringify([o.revisao, dadosDaObra(o.obra), (o.origens ?? []).map(textoDaOrigem).sort()]);
const textoDaOrigem = (o: OrigemDaObra): string => JSON.stringify([o.trabalho, o.obra, o.dados, o.revisao]);
const iguais = (a: ObraDaBiblioteca, b: ObraDaBiblioteca): boolean => a === b || textoDaObra(a) === textoDaObra(b);

function origensDasDuas(a: ObraDaBiblioteca, b: ObraDaBiblioteca): OrigemDaObra[] {
  const todas = new Map<string, OrigemDaObra>();
  for (const o of [...(a.origens ?? []), ...(b.origens ?? [])]) {
    const chave = JSON.stringify([o.trabalho, o.obra, o.dados]);
    const antes = todas.get(chave);
    if (!antes || antes.revisao < o.revisao) todas.set(chave, o);
  }
  return [...todas.values()];
}

/** A obra que os dois lados têm. */
function daObra(base: ObraDaBiblioteca | undefined, nossa: ObraDaBiblioteca, deles: ObraDaBiblioteca): ObraDaBiblioteca {
  if (iguais(nossa, deles)) return nossa;
  if (base && iguais(base, nossa)) return deles;
  if (base && iguais(base, deles)) return nossa;
  const [fica, outra] = deles.modificadaEm > nossa.modificadaEm ? [deles, nossa] : [nossa, deles];
  const { origens: _origens, ...resto } = fica;
  const origens = origensDasDuas(nossa, deles);
  const maior = Math.max(nossa.revisao, deles.revisao);
  return { ...resto, revisao: dadosDaObra(fica.obra) === dadosDaObra(outra.obra) ? maior : maior + 1, ...(origens.length ? { origens } : {}) };
}

export function juntarAsBibliotecas(base: Biblioteca | null, nossa: Biblioteca, deles: Biblioteca): Biblioteca {
  const mapa = (b: Biblioteca | null) => new Map((b?.obras ?? []).map((o) => [o.codigo, o]));
  const [naBase, nossas, asDeles] = [mapa(base), mapa(nossa), mapa(deles)];

  // As juntadas dos dois lados, sem cadeia e sem volta (um lado juntou A em B, e o outro, B em A: vale a daqui).
  const juntadas = new Map<string, string>();
  const destino = (c: string): string => (juntadas.has(c) ? destino(juntadas.get(c)!) : c);
  for (const lado of [nossa, deles]) {
    for (const [sai, fica] of Object.entries(lado.juntadas ?? {})) if (!juntadas.has(sai) && destino(fica) !== sai) juntadas.set(sai, fica);
  }
  for (const sai of juntadas.keys()) juntadas.set(sai, destino(sai));
  // "Pôr na biblioteca" de novo a obra de uma juntada de antes desfaz a juntada: vale se o outro lado não mexeu nela.
  for (const sai of [...juntadas.keys()]) {
    const antes = base?.juntadas?.[sai];
    if (antes === undefined) continue;
    if ((nossas.has(sai) && deles.juntadas?.[sai] === antes) || (asDeles.has(sai) && nossa.juntadas?.[sai] === antes)) juntadas.delete(sai);
  }

  // A obra que recebeu outra numa juntada nova fica, mesmo apagada do outro lado: a que entrou nela não está mais em lugar nenhum.
  const receberam = new Set([...juntadas].filter(([sai]) => base?.juntadas?.[sai] === undefined).map(([, fica]) => fica));

  const obras: ObraDaBiblioteca[] = [];
  for (const codigo of new Set([...nossas.keys(), ...asDeles.keys()])) {
    if (juntadas.has(codigo)) continue;
    const [antes, a, b] = [naBase.get(codigo), nossas.get(codigo), asDeles.get(codigo)];
    if (a && b) obras.push(daObra(antes, a, b));
    else {
      const unica = (a ?? b)!;
      // O outro lado não a tem: nova (não estava na base), ou apagada lá. Apagada, só fica se este lado a mudou depois.
      if (!antes || receberam.has(codigo) || !iguais(antes, unica)) obras.push(unica);
    }
  }

  const ficaram = new Set(obras.map((o) => o.codigo));
  const apagadas = [...new Set([...(nossa.apagadas ?? []), ...(deles.apagadas ?? [])])].filter((c) => !ficaram.has(c) && !juntadas.has(c));
  const origensApagadas = Object.fromEntries(Object.entries({ ...deles.origensApagadas, ...nossa.origensApagadas }).filter(([c]) => apagadas.includes(c)));
  return {
    obras,
    ...(nossa.trabalhosLidos || deles.trabalhosLidos ? { trabalhosLidos: true as const } : {}),
    ...(juntadas.size ? { juntadas: Object.fromEntries(juntadas) } : {}),
    ...(apagadas.length ? { apagadas } : {}),
    ...(Object.keys(origensApagadas).length ? { origensApagadas } : {}),
  };
}
