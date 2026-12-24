// Pôr nas anotações da pessoa o que veio de fora, tudo ou nada (R15f): as obras, as páginas e as etiquetas entram juntas, ou
// nada entra e o motivo é dito. As contas estão em somar.ts; aqui, a ordem: conferir que tudo abriu, guardar a cópia, mudar na
// memória, esperar o disco e, se ele não aceitar, voltar.

import type { Biblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { TodasAsAnotacoes } from "./arquivo-de-tudo";
import { paginaDoTrabalho, type TrabalhoNaLista } from "./contas";
import { diaDe, type LojaDasAnotacoes, type OQueHa } from "./guardada";
import { obrasPeloTitulo } from "./markdown/de-quem";
import { blocosPara, type PaginaLida } from "./markdown/ler";
import { novoCodigo, type Anotacoes, type BlocoDaAnotacao, type DonoDaPagina, type Etiquetas } from "./modelo";
import { blocoQueAparece, comBlocos, comPaginaNova, obrasDasAnotacoes, paginaDaObra, type AoMudar } from "./mudancas";
import type { Destino } from "./trazer";
import { chaveDoBloco, entrarNoFim, oQueEntrou, semAsEtiquetasQueEntraram, semAsObrasQueEntraram, semOQueEntrou, somarObras, somarTudo, type OQueEntrou } from "./somar";

export interface Lojas {
  biblioteca: LojaDaBiblioteca;
  anotacoes: LojaDasAnotacoes;
}

export type Importacao =
  | {
      ok: true;
      entrou: OQueEntrou;
      /** Tira o que entrou, e só isso. Nulo se não havia nada novo. Devolve o motivo, se o disco não aceitou. */
      desfazer: (() => Promise<string | null>) | null;
      /** As páginas que receberam alguma coisa, na ordem em que chegaram (só de "Importar…" com Markdown). */
      paginas: string[];
    }
  | { ok: false; erro: string };

/** As obras que as páginas e as etiquetas citam agora. */
const obrasEmUso = (anotacoes: LojaDasAnotacoes): Set<string> => {
  const e = anotacoes.etiquetas();
  return new Set([...obrasDasAnotacoes(anotacoes.atual() ?? new Map()), ...(e?.tipo === "pronta" ? Object.keys(e.etiquetas.obras) : [])]);
};

const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Por que nada pode entrar agora, ou nulo. O que não abriu, ou não está gravando, não recebe mais nada. */
export async function porQueNaoImportar({ biblioteca, anotacoes }: Lojas): Promise<string | null> {
  const b = await biblioteca.carregar();
  if (b.tipo !== "pronta") return `A Biblioteca não abriu: ${b.erro}.`;
  const a = await anotacoes.carregar();
  if (a.tipo !== "pronta") return `As anotações não abriram: ${a.erro}.`;
  const e = anotacoes.etiquetas();
  if (e?.tipo !== "pronta") return `As etiquetas não abriram${e ? `: ${e.erro}` : ""}.`;
  await Promise.all([biblioteca.gravando(), anotacoes.gravando()]);
  const semGravar = biblioteca.erroAoGravar() ?? anotacoes.erroAoGravar();
  return semGravar === null ? null : `O que você já tem não está sendo salvo: ${semGravar}.`;
}

/** `nasObras`: a Biblioteca com o que falta nela. `nasPaginas`: a conta das páginas e das etiquetas, já com ela. */
async function entrar<T>(
  lojas: Lojas,
  nasObras: (b: Biblioteca) => { biblioteca: Biblioteca; valor: T },
  nasPaginas: (ha: OQueHa, ao: Required<AoMudar>, b: Biblioteca, valor: T) => { anotacoes: Anotacoes; etiquetas: Etiquetas; deFora: string[]; receberam?: string[] },
): Promise<Importacao> {
  const { biblioteca, anotacoes } = lojas;
  const porQue = await porQueNaoImportar(lojas);
  if (porQue !== null) return { ok: false, erro: porQue };
  try {
    // A Biblioteca não tem a cópia do dia que as anotações têm: antes de receber obras, ela ganha uma.
    if (nasObras(biblioteca.atual()!).biblioteca !== biblioteca.atual()) await biblioteca.guardarCopia(diaDe(new Date()));
  } catch (e) {
    return { ok: false, erro: `Não consegui guardar a cópia de segurança da Biblioteca: ${mensagem(e)}.` };
  }

  // Daqui até o fim da mudança, nada espera: o que a pessoa escreveu até agora já está na conta.
  const obrasAntes = biblioteca.atual()!;
  const jaEmUso = obrasEmUso(anotacoes);
  const { valor } = biblioteca.mudar(nasObras)!;
  const obrasDepois = biblioteca.atual()!;
  anotacoes.acertarComABiblioteca(obrasDepois);
  const paginas = anotacoes.somar(
    (ha, ao) => {
      const depois = nasPaginas(ha, ao, obrasDepois, valor);
      return { ...depois, valor: { antes: ha, depois } };
    },
    { comCopia: true },
  )!.valor;
  const antes = { ...paginas.antes, biblioteca: obrasAntes };
  const depois = { ...paginas.depois, biblioteca: obrasDepois };
  const mudou = antes.anotacoes !== depois.anotacoes || antes.etiquetas !== depois.etiquetas || obrasAntes !== obrasDepois;

  const gravou = async () => {
    await biblioteca.gravando();
    await anotacoes.gravando();
    return biblioteca.erroAoGravar() ?? anotacoes.erroAoGravar();
  };
  const desfazer = async () => {
    anotacoes.somar((ha, ao) => ({
      anotacoes: semOQueEntrou(antes.anotacoes, depois.anotacoes, ha.anotacoes, ao.agora),
      etiquetas: semAsEtiquetasQueEntraram(antes.etiquetas, depois.etiquetas, ha.etiquetas),
      valor: undefined,
    }));
    // Uma obra apagada que voltou com a importação, e que as anotações daqui já citavam, sai de novo.
    const emUso = new Set([...obrasEmUso(anotacoes)].filter((c) => !jaEmUso.has(c)));
    biblioteca.mudar((b) => ({ biblioteca: semAsObrasQueEntraram(obrasAntes, obrasDepois, b, emUso), valor: undefined }));
    anotacoes.acertarComABiblioteca(biblioteca.atual()!);
    return gravou();
  };

  const erro = mudou ? await gravou() : null;
  if (erro !== null) {
    await desfazer();
    return { ok: false, erro: `Nada entrou: ${erro}.` };
  }
  return { ok: true, entrou: { ...oQueEntrou(antes, depois), deFora: paginas.depois.deFora }, paginas: paginas.depois.receberam ?? [], desfazer: mudou ? desfazer : null };
}

/** O "Exportar tudo…" de outro computador. `trabalhos`: os da pasta daqui. */
export const importarTudo = (lojas: Lojas, tudo: TodasAsAnotacoes, trabalhos: readonly TrabalhoNaLista[]): Promise<Importacao> =>
  entrar(
    lojas,
    (b) => {
      const { biblioteca, daqui } = somarObras(b, tudo.obras);
      return { biblioteca, valor: daqui };
    },
    (ha, ao, b, daqui) => somarTudo(ha, tudo, b, daqui, trabalhos, ao),
  );

/** As páginas de arquivos de Markdown, cada uma para onde a pessoa disse. O que chega entra no fim, e nada é trocado. */
export const importarPaginas = (lojas: Lojas, escolhidas: ReadonlyArray<{ pagina: PaginaLida; destino: Destino }>, trabalhos: readonly TrabalhoNaLista[]): Promise<Importacao> =>
  entrar(
    lojas,
    (biblioteca) => ({ biblioteca, valor: undefined }),
    (ha, ao, b) => {
      const obras = obrasPeloTitulo(b);
      const codigo = () => novoCodigo("a");
      const deFora: string[] = [];
      const receberam = new Set<string>();
      let anotacoes = ha.anotacoes;
      for (const { pagina, destino } of escolhidas) {
        const daObra = destino.tipo === "obra" ? destino.obra : null;
        if (daObra && ao.semAbrir(daObra.codigo)) {
          deFora.push(daObra.nome.titulo);
          continue;
        }
        const existe = daObra ? paginaDaObra(anotacoes, daObra.codigo, ao.deHoje) : destino.tipo === "trabalho" ? paginaDoTrabalho(anotacoes, destino.dono.arquivo, trabalhos) : undefined;
        const novos = blocosPara(pagina, obras, daObra).map((bloco): BlocoDaAnotacao => {
          // Na página de um trabalho, o trecho que já está na da obra dele é o mesmo, e aparece aqui.
          if (destino.tipo === "trabalho" && bloco.tipo === "citacao" && bloco.obra) {
            const { obra, ...dito } = bloco;
            const chave = chaveDoBloco({ ...dito, codigo: "" });
            const la = paginaDaObra(anotacoes, obra.codigo, ao.deHoje)?.blocos.find((x) => x.tipo === "citacao" && chaveDoBloco(x) === chave);
            const aparece = la && blocoQueAparece(anotacoes, la.codigo);
            if (aparece) return aparece;
          }
          return { ...bloco, codigo: codigo() };
        });
        const dono: DonoDaPagina = destino.tipo === "ninguem" ? { tipo: "ninguem", titulo: pagina.titulo } : destino.tipo === "obra" ? { tipo: "obra", obra: destino.obra } : destino.dono;
        if (existe) {
          anotacoes = comBlocos(anotacoes, existe.codigo, entrarNoFim(existe.blocos, novos, codigo), ao);
          receberam.add(existe.codigo);
        } else {
          const nova = comPaginaNova(anotacoes, dono, novos, ao);
          anotacoes = nova.anotacoes;
          receberam.add(nova.pagina.codigo);
        }
      }
      return { anotacoes, etiquetas: ha.etiquetas, deFora, receberam: [...receberam] };
    },
  );
