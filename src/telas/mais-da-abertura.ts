// O "+" entre os cartões da Abertura (R6c; reforma-decisoes-ux.md, seção 3.2): aparece ao passar o mouse entre dois
// cartões (e antes do primeiro e depois do último) e põe a coisa nova naquele lugar.
//
// A ordem da Abertura é da norma (R3g-1, já no código): um elemento só entra no lugar dele. Por isso o "+" de cada vão
// oferece só o que a norma põe ali (o mesmo que "+ Adicionar" faria, caindo naquele vão), mais a página em branco (o
// bloco solto, que fica onde a pessoa quer) e a quebra de página, quando o cartão de baixo pode ficar sem ela. Nada
// muda em como a Abertura é guardada.

import { adicionarAAbertura, ehBlocoSolto, type Abertura, type RotulosDoResumo, type TipoDaAbertura, type TipoDeTrabalho } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { linhasDePaginaNova, nomeDoBlocoDaAbertura, opcoesDeAdicionar, ordemDasListasDoModelo, temEscolhaDePaginaNova } from "./abertura";

export type OpcaoEntre =
  /** Um elemento da norma, que cai neste vão. */
  | { tipo: "elemento"; rotulo: string; elemento: TipoDaAbertura; idioma?: string; rotulos?: RotulosDoResumo; especie?: string; guardado: boolean }
  /** A página em branco, logo depois do cartão `depoisDe` (o índice dele na Abertura). */
  | { tipo: "branco"; rotulo: string; depoisDe: number }
  /** A quebra de página antes do cartão `antesDe`, que hoje está na mesma página do de cima. */
  | { tipo: "quebra"; rotulo: string; antesDe: number };

/** As escolhas de cada vão: o vão `k` fica antes do cartão `k` (o vão `n`, depois do último). */
export function opcoesEntreOsCartoes(abertura: Abertura, modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): OpcaoEntre[][] {
  const blocos = abertura.blocos;
  const vaos: OpcaoEntre[][] = Array.from({ length: blocos.length + 1 }, () => []);
  const ordem = ordemDasListasDoModelo(modelo);

  /** Põe o elemento de mentira e vê em que vão ele cai. */
  const vaoDe = (elemento: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, especie?: string) => {
    const nova = adicionarAAbertura(abertura, elemento, idioma, rotulos, especie, elemento === "listaDeIlustracoes" ? ordem : undefined);
    if (nova === abertura) return null;
    const k = nova.blocos.findIndex((b, i) => b !== blocos[i]);
    return k < 0 ? null : { k, nome: nomeDoBlocoDaAbertura(nova.blocos[k]) };
  };
  const por = (o: { elemento: TipoDaAbertura; idioma?: string; rotulos?: RotulosDoResumo; especie?: string; guardado: boolean }) => {
    const onde = vaoDe(o.elemento, o.idioma, o.rotulos, o.especie);
    if (onde) vaos[onde.k].push({ tipo: "elemento", rotulo: onde.nome, ...o });
  };

  for (const o of opcoesDeAdicionar(abertura, modelo, tipoDoTrabalho)) {
    if (o.tipo === "paginaEmBranco") continue;
    if (o.idiomas) {
      // "Outro idioma…" pede o título do resumo: fica no "+ Adicionar", que tem o lugar para escrever.
      for (const i of o.idiomas) if (!i.naAbertura && !i.pedeRotulos) por({ elemento: "resumo", idioma: i.idioma, ...(i.rotulos ? { rotulos: i.rotulos } : {}), guardado: i.guardado });
    } else if (o.listas) {
      // A lista de todas as ilustrações; as listas de uma espécie só (são muitas) ficam no "+ Adicionar".
      for (const l of o.listas) if (!l.naAbertura && !l.especie) por({ elemento: "listaDeIlustracoes", guardado: false });
    } else por({ elemento: o.tipo, guardado: o.guardado });
  }

  // A página em branco fica presa ao cartão de cima (um que não seja solto): não há vão antes do primeiro cartão.
  blocos.forEach((b, i) => {
    if (ehBlocoSolto(b)) return;
    // O vão logo depois do cartão i, passando pelas páginas em branco que já estão presas a ele.
    let k = i + 1;
    while (k < blocos.length && ehBlocoSolto(blocos[k])) k++;
    vaos[k].push({ tipo: "branco", rotulo: "Página em branco", depoisDe: i });
  });

  // A quebra de página antes de um cartão que pode ficar na mesma página do de cima e hoje fica.
  const linhas = linhasDePaginaNova(blocos, modelo, tipoDoTrabalho);
  blocos.forEach((b, i) => {
    if (i > 0 && !linhas[i] && temEscolhaDePaginaNova(b)) vaos[i].push({ tipo: "quebra", rotulo: "Quebra de página", antesDe: i });
  });
  return vaos;
}
