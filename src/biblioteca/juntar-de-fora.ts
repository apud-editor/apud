// A biblioteca mudou nos dois lados (R17a): aqui, com o programa aberto, e no arquivo, que o OneDrive trouxe de outro
// computador. Gravar a daqui por cima perderia as obras cadastradas lá. Esta conta junta as duas.
//
// `base` é o que este programa leu ou gravou por último: diz o que mudou AQUI desde então, e só isso. O outro computador pode
// nunca ter visto o que ela tem (gravou antes de o OneDrive levar): uma obra que falta lá não foi apagada lá. Por isso:
//   - falta de um lado só quer dizer apagada se ele a lembra em "apagadas", ou se foi este programa que a tirou agora;
//   - a mesma obra diferente nos dois fica com os dados de quem a mudou por último, numa revisão acima da outra (os trabalhos
//     que já viram uma das duas recebem a que ficou);
//   - a obra apagada lá e mudada aqui agora fica, e a apagada agora aqui e mudada lá também: apagar de novo é um clique, e a
//     mudança não voltaria;
//   - a obra juntada a outra de um lado fica juntada.
// As duas, inteiras, vão antes para as cópias de segurança (ArquivoDaBiblioteca, em src-tauri/arquivos). Só conta: nada lê nem
// grava.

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
  // O arquivo tem a de antes: só este programa mexeu nela.
  if (base && iguais(base, deles)) return nossa;
  const [fica, outra] = deles.modificadaEm > nossa.modificadaEm ? [deles, nossa] : [nossa, deles];
  const { origens: _origens, ...resto } = fica;
  const origens = origensDasDuas(nossa, deles);
  const mesmosDados = dadosDaObra(fica.obra) === dadosDaObra(outra.obra);
  return { ...resto, revisao: Math.max(fica.revisao, mesmosDados ? outra.revisao : outra.revisao + 1), ...(origens.length ? { origens } : {}) };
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
  // "Pôr na biblioteca" de novo, aqui e agora, a obra de uma juntada de antes desfaz a juntada.
  for (const sai of [...juntadas.keys()]) {
    const antes = base?.juntadas?.[sai];
    if (antes !== undefined && nossas.has(sai) && deles.juntadas?.[sai] === antes) juntadas.delete(sai);
  }

  // A obra que recebeu outra numa juntada nova fica, mesmo apagada do outro lado: a que entrou nela não está mais em lugar nenhum.
  const receberam = new Set([...juntadas].filter(([sai]) => base?.juntadas?.[sai] === undefined).map(([, fica]) => fica));

  const [apagadasAqui, apagadasLa] = [new Set(nossa.apagadas), new Set(deles.apagadas)];
  const obras: ObraDaBiblioteca[] = [];
  for (const codigo of new Set([...nossas.keys(), ...asDeles.keys()])) {
    if (juntadas.has(codigo)) continue;
    const [antes, a, b] = [naBase.get(codigo), nossas.get(codigo), asDeles.get(codigo)];
    if (a && b) obras.push(daObra(antes, a, b));
    else if (receberam.has(codigo)) obras.push((a ?? b)!);
    else if (a) {
      // Sem ela lá: apagada lá, a não ser que este programa a tenha mudado ou posto de novo agora.
      if (!apagadasLa.has(codigo) || !antes || !iguais(antes, a)) obras.push(a);
    } else if (antes ? !iguais(antes, b!) : !apagadasAqui.has(codigo)) obras.push(b!);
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
