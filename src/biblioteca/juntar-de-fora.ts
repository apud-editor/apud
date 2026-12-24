// A biblioteca mudou nos dois lados (R17a): aqui, com o programa aberto, e no arquivo, que o OneDrive trouxe de outro
// computador. Gravar a daqui por cima perderia as obras cadastradas lá. Esta conta junta as duas.
//
// O outro computador pode ter gravado sem ver o que este já tinha gravado: uma obra que falta lá não foi apagada lá, e uma
// que está lá pode ser a que este apagou ontem. O que se sabe daqui: `base`, o que este programa leu ou gravou por último, e
// `vistas`, como cada obra estava na última vez em que ele a teve. Com isso:
//   - falta lá: só saiu se o outro a lembra em "apagadas", e se este não a mudou nem a pôs de novo;
//   - falta aqui: só saiu se está lá como este programa a conhecia; mudada, posta de novo ou desconhecida, fica;
//   - a mesma obra diferente nos dois fica com os dados de quem a mudou por último, numa revisão acima da outra (os trabalhos
//     que já viram uma das duas recebem a que ficou);
//   - a obra juntada a outra de um lado fica juntada, e a que a recebeu fica. As juntadas que se contradizem se resolvem pelo
//     código, para os dois computadores chegarem ao mesmo.
// Na dúvida, a obra fica: apagar de novo é um clique, e ela não voltaria. As duas bibliotecas, inteiras, vão antes para as
// cópias de segurança (ArquivoDaBiblioteca, em src-tauri/arquivos). Só conta: nada lê nem grava.

import { dadosDaObra, type Biblioteca, type ObraDaBiblioteca, type OrigemDaObra } from "./biblioteca";

const textoDaObra = (o: ObraDaBiblioteca): string => JSON.stringify([o.revisao, o.cadastradaEm, dadosDaObra(o.obra), (o.origens ?? []).map(textoDaOrigem).sort()]);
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
  // O empate se resolve igual nos dois computadores, ou cada um poria a sua de volta para sempre.
  const ordem = (o: ObraDaBiblioteca) => [o.modificadaEm, String(o.revisao).padStart(12, "0"), dadosDaObra(o.obra)];
  const [x, y] = [ordem(nossa), ordem(deles)];
  const i = x.findIndex((v, n) => v !== y[n]);
  const [fica, outra] = i >= 0 && y[i] > x[i] ? [deles, nossa] : [nossa, deles];
  const { origens: _origens, ...resto } = fica;
  const origens = origensDasDuas(nossa, deles);
  const mesmosDados = dadosDaObra(fica.obra) === dadosDaObra(outra.obra);
  return { ...resto, revisao: Math.max(fica.revisao, mesmosDados ? outra.revisao : outra.revisao + 1), ...(origens.length ? { origens } : {}) };
}

/** `vistas`: as obras que este programa já teve, como estavam (inclui as que ele tirou depois). Sem ela, valem as da base. */
export function juntarAsBibliotecas(base: Biblioteca | null, nossa: Biblioteca, deles: Biblioteca, vistas?: ReadonlyMap<string, ObraDaBiblioteca>): Biblioteca {
  const mapa = (b: Biblioteca | null) => new Map((b?.obras ?? []).map((o) => [o.codigo, o]));
  const [naBase, nossas, asDeles] = [mapa(base), mapa(nossa), mapa(deles)];

  const conhecida = (codigo: string) => naBase.get(codigo) ?? vistas?.get(codigo);
  const [daqui, deLa] = [nossa.juntadas ?? {}, deles.juntadas ?? {}];
  /** "Pôr na biblioteca" de novo a obra de uma juntada a desfaz: aqui, a base ainda a tinha; lá, a obra foi cadastrada outra vez. */
  const desfeita = (sai: string): boolean => {
    if (base?.juntadas?.[sai] === undefined) return false;
    if (nossas.has(sai)) return true;
    const la = asDeles.get(sai);
    // Se ela recebeu outra lá, está lá por isso, e não por ter sido posta de novo.
    return !!la && conhecida(sai)?.cadastradaEm !== la.cadastradaEm && !Object.values(deLa).includes(sai);
  };

  // As juntadas dos dois lados, sem cadeia e sem volta, na mesma ordem nos dois computadores.
  const juntadas = new Map<string, string>();
  const destino = (c: string): string => (juntadas.has(c) ? destino(juntadas.get(c)!) : c);
  for (const sai of [...new Set([...Object.keys(daqui), ...Object.keys(deLa)])].sort()) {
    if (desfeita(sai)) continue;
    const ficam = [daqui[sai], deLa[sai]].filter((c) => c !== undefined).sort();
    const fica = ficam.find((c) => destino(c) !== sai);
    if (fica !== undefined) juntadas.set(sai, fica);
  }
  for (const sai of juntadas.keys()) juntadas.set(sai, destino(sai));
  // A que recebeu outra numa juntada que um dos lados não viu fica, mesmo apagada nele: a que entrou nela não está mais em lugar nenhum.
  const receberam = new Set([...juntadas].filter(([sai, fica]) => daqui[sai] !== fica || deLa[sai] !== fica).map(([, fica]) => fica));

  const apagadasLa = new Set(deles.apagadas);
  const obras: ObraDaBiblioteca[] = [];
  for (const codigo of new Set([...nossas.keys(), ...asDeles.keys()])) {
    if (juntadas.has(codigo)) continue;
    const [antes, a, b] = [naBase.get(codigo), nossas.get(codigo), asDeles.get(codigo)];
    if (a && b) obras.push(daObra(antes, a, b));
    else if (receberam.has(codigo)) obras.push((a ?? b)!);
    else if (a) {
      if (!apagadasLa.has(codigo) || !antes || !iguais(antes, a)) obras.push(a);
    } else {
      const como = conhecida(codigo);
      if (!como || !iguais(como, b!)) obras.push(b!);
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
