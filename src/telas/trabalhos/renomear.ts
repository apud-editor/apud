// Renomear um trabalho, também com o nome de outro (R14d; decisão do Francisco, 22/12/2026). Um lugar só, para "Renomear…"
// na tela Trabalhos e para o nome do alto do trabalho aberto.
//
// O que nunca acontece aqui: um arquivo gravado por cima de outro. Para "Substituir", o outro sai primeiro do nome (ganha um
// livre), este toma o nome, e só então o outro fica escondido, à espera de o aviso sair para ir à Lixeira (a regra de
// "Apagar", apagar-depois.ts). Cada passo que falha desfaz os de antes: os dois trabalhos ficam inteiros, com os nomes de antes.
// As trocas andam em fila, uma de cada vez, e quem fecha o programa espera por elas.

import { anotacoesDaPessoa, type LojaDasAnotacoes } from "../../anotacoes/guardada";
import { armazenamento, guardaDaTelaTrabalhos, partesDoArquivo, type Armazenamento, type GuardaDaTelaTrabalhos } from "../../arquivos/armazenamento";
import { escreverConferido, lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO, type Trabalho } from "../../arquivos/formato";
import { listaDosTrabalhos, type LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { avisar } from "../../pecas/Aviso";
import { nomeEntreAspas } from "../../percurso/aspas";
import { lugarDoTrabalho, moverOsRascunhos } from "../obras/rascunho-da-obra";
import { apagarDepois, type ApagarDepois } from "./apagar-depois";
import { lembrancaMovida, nomeDaLinha } from "./lembrancas";
import { arquivoDoNome, mesmoNome, nomeLivre, semOFim } from "./nomes-dos-trabalhos";
import { abertoCom, semNadaAbrindo, type DatasDaTroca, type QuemRenomeia } from "./trabalho-aberto";

/** O que se usa de fora (os testes trocam). */
export interface PecasDeRenomear {
  armazenamento: Pick<Armazenamento, "ler" | "salvar" | "renomear" | "guardarCopia">;
  guarda: Pick<GuardaDaTelaTrabalhos, "moverPrevia" | "apagarPrevia">;
  apagar: ApagarDepois;
  linhas: () => Promise<LinhaDoPainel[]>;
  anotacoes: Pick<LojaDasAnotacoes, "levarOsTrabalhos">;
}

const PECAS: PecasDeRenomear = { armazenamento, guarda: guardaDaTelaTrabalhos, apagar: apagarDepois, linhas: () => listaDosTrabalhos.linhas(), anotacoes: anotacoesDaPessoa };

const mensagem = (e: unknown): string => (e instanceof Error ? e.message : String(e));
/** O nome do arquivo sem a pasta e sem ".apud": pedido ao disco, devolve o mesmo arquivo. */
const base = (arquivo: string): string => semOFim(partesDoArquivo(arquivo).nome);

// ---- a fila ----------------------------------------------------------------------------------------------------------

let fila: Promise<unknown> = Promise.resolve();
let naFila = 0;
let trocas = 0;
/** Quantas trocas de nome já foram pedidas: quem leu um arquivo antes de outra não sabe mais de quem ele é. */
export const trocasPedidas = (): number => trocas;

function emFila<T>(p: PecasDeRenomear, f: () => Promise<T>): Promise<T> {
  naFila++;
  trocas++;
  const vez = fila.then(async () => {
    await semNadaAbrindo();
    return f();
  });
  fila = vez.then(
    () => void naFila--,
    () => void naFila--,
  );
  p.apagar.segurar(fila);
  return vez;
}

/** Espera as trocas de nome em andamento: abrir ou deixar um trabalho no meio de uma levaria o nome de antes. */
export async function semTrocaDeNome(): Promise<void> {
  while (naFila) await fila;
}

// ---- quem quer saber que um nome mudou -------------------------------------------------------------------------------

/** Um arquivo que mudou de nome, com o nome do trabalho quando ele também mudou. */
export interface MudancaDeNome {
  de: string;
  para: string;
  nome?: string;
}

const ouvintes = new Set<(mudancas: readonly MudancaDeNome[]) => void>();

/** Avisa no fim de cada troca de nome, também da que falhou. Devolve como parar de ouvir. */
export function ouvirOsNomes(f: (mudancas: readonly MudancaDeNome[]) => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

/** O arquivo de agora de quem tinha este (uma troca de lugar entre dois trabalhos traz duas mudanças: vale uma por trabalho). */
export const mudancaDe = (arquivo: string, mudancas: readonly MudancaDeNome[]): MudancaDeNome | undefined => mudancas.find((m) => m.de === arquivo);

const contar = (mudancas: readonly MudancaDeNome[]) => {
  for (const o of [...ouvintes]) o(mudancas);
};

/** O que o programa lembra do trabalho vai com o nome novo: a última abertura, o Exportar, as obras pela metade, a página de anotações e a prévia. */
async function levarOQueSeLembra(p: PecasDeRenomear, de: string, para: string, criadoEm: string | undefined): Promise<void> {
  if (de === para) return;
  lembrancaMovida(de, para);
  if (criadoEm !== undefined) moverOsRascunhos(lugarDoTrabalho(criadoEm, de), lugarDoTrabalho(criadoEm, para));
  // A página das anotações confere o `criadoEm` (R15b): numa troca, este `para` era o arquivo do outro.
  await p.anotacoes.levarOsTrabalhos([{ de, para, criadoEm }]);
  try {
    await p.guarda.moverPrevia(de, para);
  } catch {
    // Sem levar, as duas saem: a tela as faz de novo, e nenhuma fica no trabalho errado.
    await p.guarda.apagarPrevia(de).catch(() => {});
    await p.guarda.apagarPrevia(para).catch(() => {});
  }
}

// ---- quem troca o nome -----------------------------------------------------------------------------------------------

/** Um trabalho fechado: a troca é direto no disco. */
function noDisco(arquivo: string, p: PecasDeRenomear): QuemRenomeia {
  let atual = arquivo;
  let preparado = false;
  const ler = async (): Promise<Trabalho> => {
    const r = lerArquivoSemDerrubar(await p.armazenamento.ler(atual, true));
    if (!r.ok) throw new Error(r.erro);
    if (r.versaoDoArquivo < VERSAO_DO_ARQUIVO && !preparado) await p.armazenamento.guardarCopia(atual, r.versaoDoArquivo);
    preparado = true;
    return r.trabalho;
  };
  return {
    get arquivo() {
      return atual;
    },
    preparar: async () => void (await ler()),
    renomearArquivo: async (nome) => (atual = await p.armazenamento.renomear(atual, nome)),
    gravarNome: async (nome, voltar) => {
      const t = await ler();
      const modificadoEm = voltar && t.modificadoEm === voltar.depois ? voltar.antes : t.modificadoEm;
      await p.armazenamento.salvar(atual, escreverConferido({ ...t, nome, modificadoEm }));
      return { antes: t.modificadoEm, depois: modificadoEm };
    },
  };
}

const quem = (arquivo: string, p: PecasDeRenomear): QuemRenomeia => abertoCom(arquivo) ?? noDisco(arquivo, p);

/** Troca o arquivo e o nome de dentro. Se o de dentro não gravar, o arquivo volta ao nome de antes. */
async function trocar(q: QuemRenomeia, nome: string, arquivo: string, voltar?: DatasDaTroca): Promise<DatasDaTroca> {
  const de = base(q.arquivo);
  await q.preparar();
  await q.renomearArquivo(arquivo);
  try {
    return await q.gravarNome(nome, voltar);
  } catch (e) {
    await q.renomearArquivo(de, true).catch(() => {});
    throw e;
  }
}

// ---- conferir --------------------------------------------------------------------------------------------------------

/** O trabalho a renomear: o arquivo, o nome de agora e quando foi criado (o lugar das obras pela metade). */
export interface ARenomear {
  arquivo: string;
  nome: string;
  criadoEm?: string;
}

export interface NomeConferido {
  /** Os trabalhos da mesma pasta que já têm o nome. Nenhum: é só renomear. */
  outros: LinhaDoPainel[];
  /** O nome com o primeiro número livre ("Manter os dois"). */
  livre: string;
}

const daMesmaPasta = async (arquivo: string, p: PecasDeRenomear) => {
  const { pasta } = partesDoArquivo(arquivo);
  return (await p.linhas()).filter((l) => l.arquivo !== arquivo && partesDoArquivo(l.arquivo).pasta === pasta);
};

const livrePara = (nome: string, vizinhos: LinhaDoPainel[]) => nomeLivre(nome, vizinhos.map(nomeDaLinha), vizinhos.map((l) => partesDoArquivo(l.arquivo).nome));

/**
 * O nome já é de outro trabalho da mesma pasta? Um apagado que ainda espera a Lixeira não conta: se ele está no caminho, vai
 * para lá agora, e o "Desfazer" dele sai. Se a Lixeira não o aceitar, ele volta para a lista e passa a contar.
 */
export async function conferirONome(t: ARenomear, nome: string, p: PecasDeRenomear = PECAS): Promise<NomeConferido> {
  await semTrocaDeNome();
  if (mesmoNome(nome, t.nome)) return { outros: [], livre: nome };
  const conferir = async () => {
    const vizinhos = await daMesmaPasta(t.arquivo, p);
    const escondidos = p.apagar.escondidos();
    const comONome = vizinhos.filter((l) => mesmoNome(nomeDaLinha(l), nome));
    return {
      outros: comONome.filter((l) => !escondidos.has(l.arquivo)),
      apagados: vizinhos.filter((l) => escondidos.has(l.arquivo) && (comONome.includes(l) || mesmoNome(partesDoArquivo(l.arquivo).nome, arquivoDoNome(nome)))),
      livre: livrePara(nome, vizinhos),
    };
  };
  let c = await conferir();
  if (!c.outros.length && c.apagados.length) {
    for (const l of c.apagados) {
      const falhas = await p.apagar.mandarJa(l.arquivo);
      if (falhas.length) avisar({ texto: `Não consegui mandar para a Lixeira do Windows: ${falhas.map((f) => f.erro).join("; ")}.`, erro: true });
    }
    c = await conferir();
  }
  return { outros: c.outros, livre: c.livre };
}

// ---- renomear e substituir -------------------------------------------------------------------------------------------

export interface Renomeado {
  arquivo: string;
  desfazer: () => Promise<void>;
}

/** Renomeia (o nome está livre, ou já traz o número). */
export async function renomearOTrabalho(t: ARenomear, nome: string, p: PecasDeRenomear = PECAS): Promise<Renomeado> {
  const umaTroca = (arquivo: string, para: string, noArquivo: string, voltar?: DatasDaTroca) =>
    emFila(p, async () => {
      const q = quem(arquivo, p);
      try {
        const datas = await trocar(q, para, noArquivo, voltar);
        return { arquivo: q.arquivo, datas };
      } finally {
        await levarOQueSeLembra(p, arquivo, q.arquivo, t.criadoEm);
        contar([{ de: arquivo, para: q.arquivo, nome: para }]);
      }
    });
  const feito = await umaTroca(t.arquivo, nome, nome);
  return { arquivo: feito.arquivo, desfazer: async () => void (await umaTroca(feito.arquivo, t.nome, base(t.arquivo), feito.datas)) };
}

export interface Substituido extends Renomeado {
  /** A leva do substituído em apagar-depois.ts: espera o aviso sair para ir à Lixeira. */
  leva: number;
  /** O nome com que o outro ficou na lista, se a Lixeira não o aceitou. */
  nomeDoQueFicou: () => string;
}

/**
 * Este trabalho toma o nome, e o outro fica escondido, à espera da Lixeira. Quem chama mostra o aviso e decide o fim da leva
 * (`avisarQueSubstituiu`).
 */
export function substituirOTrabalho(t: ARenomear, nome: string, outro: LinhaDoPainel, p: PecasDeRenomear = PECAS): Promise<Substituido> {
  return emFila(p, async () => {
    const mudancas: MudancaDeNome[] = [];
    const levar = async (de: string, para: string, criadoEm: string | undefined, novoNome?: string) => {
      await levarOQueSeLembra(p, de, para, criadoEm);
      if (de !== para) mudancas.push({ de, para, ...(novoNome ? { nome: novoNome } : {}) });
    };
    try {
      const vizinhos = await daMesmaPasta(t.arquivo, p);
      const agora = vizinhos.find((l) => l.arquivo === outro.arquivo);
      // Entre a pergunta e a resposta, a pasta pode ter mudado por fora.
      if (!agora || !mesmoNome(nomeDaLinha(agora), nome) || p.apagar.escondidos().has(agora.arquivo)) throw new Error("o outro trabalho não está mais na pasta com esse nome; tente de novo");
      const livre = livrePara(nome, [...vizinhos.filter((l) => l !== agora), { arquivo: t.arquivo, modificado: 0 }]);
      const criadoEmDoOutro = agora.trabalho?.criadoEm;

      const este = quem(t.arquivo, p);
      const outroQuem = quem(outro.arquivo, p);
      await este.preparar();
      // 1. O outro sai do nome. O texto dele não é tocado: vale também para um que o programa não abre.
      if (mesmoNome(partesDoArquivo(outro.arquivo).nome, arquivoDoNome(nome))) await outroQuem.renomearArquivo(livre);
      const outroFora = outroQuem.arquivo;
      // 2. Este toma o nome.
      let datas: DatasDaTroca;
      try {
        datas = await trocar(este, nome, nome);
      } catch (e) {
        if (outroFora !== outro.arquivo) await outroQuem.renomearArquivo(base(outro.arquivo), true).catch(() => {});
        await levar(outro.arquivo, outroQuem.arquivo, criadoEmDoOutro);
        await levar(t.arquivo, este.arquivo, t.criadoEm);
        throw e;
      }
      const daqui = este.arquivo;
      await levar(outro.arquivo, outroFora, criadoEmDoOutro);
      await levar(t.arquivo, daqui, t.criadoEm, nome);

      // 3. O outro espera a Lixeira. Se ela não o aceitar, ele volta para a lista com um nome que se distingue.
      let ficou = base(outroFora);
      const darONomeLivre = async () => {
        try {
          const q = quem(outroFora, p);
          await q.preparar();
          await q.gravarNome(livre);
          ficou = livre;
        } catch {
          // Não abre, ou não grava: ele fica como está, inteiro.
          ficou = agora.trabalho?.nome ?? base(outroFora);
        }
      };
      const leva = p.apagar.esconder([outroFora], darONomeLivre);

      const desfazer = () => {
        if (!p.apagar.desfazer(leva)) return Promise.reject(new Error("o outro trabalho já foi para a Lixeira do Windows; dá para restaurá-lo de lá"));
        return emFila(p, async () => {
          const voltas: MudancaDeNome[] = [];
          const voltar = async (de: string, para: string, criadoEm: string | undefined, nomeDeAntes?: string) => {
            await levarOQueSeLembra(p, de, para, criadoEm);
            if (de !== para) voltas.push({ de, para, ...(nomeDeAntes ? { nome: nomeDeAntes } : {}) });
          };
          try {
            const q = quem(daqui, p);
            try {
              await trocar(q, t.nome, base(t.arquivo), datas);
            } catch (e) {
              await voltar(daqui, q.arquivo, t.criadoEm);
              await darONomeLivre();
              throw new Error(`${mensagem(e)}. O outro trabalho continua na lista, como ${nomeEntreAspas(ficou)}`);
            }
            await voltar(daqui, q.arquivo, t.criadoEm, t.nome);
            const o = quem(outroFora, p);
            if (outroFora !== outro.arquivo) await o.renomearArquivo(base(outro.arquivo));
            await voltar(outroFora, o.arquivo, criadoEmDoOutro);
          } finally {
            contar(voltas);
          }
        });
      };
      return { arquivo: daqui, leva, nomeDoQueFicou: () => ficou, desfazer };
    } finally {
      contar(mudancas);
    }
  });
}

/** "Renomeado para “TCC”. O outro foi para a Lixeira do Windows.", com "Desfazer". O outro vai quando o aviso sai. */
export function avisarQueSubstituiu(s: Substituido, nome: string, apagar: ApagarDepois = apagarDepois): void {
  let desfeito = false;
  const tirar = avisar({
    texto: `Renomeado para ${nomeEntreAspas(nome)}. O outro foi para a Lixeira do Windows.`,
    ficaAoSair: true,
    acoes: [
      {
        rotulo: "Desfazer",
        aoClicar: () => {
          desfeito = true;
          s.desfazer().catch((e: unknown) => avisar({ texto: `Não consegui desfazer: ${mensagem(e)}.`, erro: true }));
        },
      },
    ],
    aoSumir: () => {
      if (desfeito) return;
      void apagar.mandar(s.leva).then((falhas) => {
        if (falhas.length) avisar({ texto: `Não consegui mandar o outro trabalho para a Lixeira do Windows: ${falhas.map((f) => f.erro).join("; ")}. Ele continua na lista, como ${nomeEntreAspas(s.nomeDoQueFicou())}.`, erro: true });
      });
    },
  });
  apagar.comAviso(s.leva, tirar);
}

