// As anotações e as etiquetas da pessoa na memória do programa, e a gravação delas (R15b), no molde da loja da Biblioteca
// (src/biblioteca/guardada.ts): cada mudança vale na hora, na memória, e é gravada em seguida, uma gravação por vez.
//
// O que é diferente aqui:
//
// - **São muitos arquivos, e o que muda junto é gravado junto.** Cada mudança diz quais páginas mudaram; elas vão ao disco num
//   lote só, tudo ou nada. Páginas que não têm a ver uma com a outra vão em lotes diferentes: um arquivo preso segura só o
//   dele. Uma mudança que toca numa página à espera entra no mesmo lote dela.
// - **O arquivo com problema fica fora:** o estragado ou o de um programa mais novo não entra na memória, e por isso nunca é
//   gravado por cima. A tela sabe quais são e por quê (`problemas`).
// - **Escrever não grava a cada tecla** (R15c): uma citação que está na obra e num trabalho são três gravações inteiras no disco.
//   A loja espera uma pausa curta, e nunca mais de dois segundos. Qualquer outra mudança, trocar de página e fechar o programa
//   gravam na hora.
// - **A loja segue a Biblioteca** (`acertarComABiblioteca`, chamada a cada mudança dela e ao abrir): obras juntadas, apagadas
//   ou corrigidas. Se a Biblioteca voltar atrás (um "Desfazer"), as anotações e as etiquetas voltam também. O que muda por
//   causa dela só é gravado depois dela.

import { guardaDasAnotacoes, type GuardaDasAnotacoes } from "../arquivos/armazenamento";
import { destinoDoCodigo, type Biblioteca } from "../biblioteca/biblioteca";
import { bibliotecaDaPessoa } from "../biblioteca/guardada";
import { ApagarDepois } from "../telas/trabalhos/apagar-depois";
import { ARQUIVO_DAS_ETIQUETAS, arquivoDaPagina, escreverEtiquetas, escreverPagina, EXTENSAO_DAS_ANOTACOES, lerEtiquetas, lerPagina, obraProvavel, VERSAO_DAS_ANOTACOES, VERSAO_DAS_ETIQUETAS, type MotivoDeNaoAbrir } from "./arquivo";
import { codigoDeHoje } from "./contas";
import { comAsObrasJuntadas, semAObra } from "./etiquetas";
import { SEM_ETIQUETAS, type Anotacoes, type BlocoDaAnotacao, type DonoDaPagina, type Etiquetas, type PaginaDeAnotacoes } from "./modelo";
import {
  comAPastaRenomeada,
  comAsCopiasCertas,
  comAsQueVoltaram,
  comBlocos,
  comObrasJuntadas,
  comOsNomesDaBiblioteca,
  comOsNomesDosTrabalhos,
  comOTrabalhoMovido,
  criarPagina,
  juntarPaginas,
  nomeDaObra,
  obrasDasAnotacoes,
  type AoMudar,
  type TrabalhoMovido,
  type Volta,
} from "./mudancas";

export type EstadoDasAnotacoes = { tipo: "pronta" } | { tipo: "indisponivel"; erro: string };
export type EstadoDasEtiquetas = { tipo: "pronta"; etiquetas: Etiquetas } | { tipo: "indisponivel"; motivo: MotivoDeNaoAbrir; erro: string };

/** Um arquivo de anotações que não abriu. Ele fica como está, no lugar dele. */
export interface PaginaComProblema {
  arquivo: string;
  motivo: MotivoDeNaoAbrir;
  erro: string;
  /** A obra de que ele parece ser, se deu para ler. */
  obra?: string;
}

/** Uma página que saiu da vista e espera o aviso sair para ir para a Lixeira, como um trabalho apagado. */
export interface PaginaApagada {
  /** A página volta, e as anotações dela que apareciam em trabalhos se ligam de novo. Falso se ela já foi. */
  desfazer(): boolean;
  /** O aviso saiu. Devolve o motivo, se a Lixeira não a aceitou (e ela voltou à vista). */
  mandar(): Promise<string | null>;
}

/** O que a tela sabe da mudança, e os blocos sozinhos não dizem (R15c). */
export interface ComoMudou {
  /** As anotações recortadas da página de uma obra e coladas aqui: voltam para lá com o mesmo código. */
  recortadas?: ReadonlySet<string>;
  /** Foi um Ctrl+Z: a citação que nasceu aqui e saiu agora sai da obra também. */
  desfazendo?: boolean;
}

/** O que uma importação soma ao que já está aqui (R15f). */
export interface OQueHa {
  anotacoes: Anotacoes;
  etiquetas: Etiquetas;
  /** Os códigos de páginas e de blocos que uma página nova não pode ter: também os das apagadas há pouco e dos arquivos que não abriram. */
  ocupados: ReadonlySet<string>;
  /** Os códigos das páginas que não abriram. */
  semAbrir: ReadonlySet<string>;
}

export interface LojaDasAnotacoes {
  /** Carrega tudo (uma vez só). Se a pasta não abriu, a chamada seguinte tenta de novo. */
  carregar(): Promise<EstadoDasAnotacoes>;
  estado(): EstadoDasAnotacoes | null;
  /** As páginas à vista, ou nulo se elas ainda não carregaram. */
  atual(): Anotacoes | null;
  /** As etiquetas, ou por que não abriram. Nulo antes de carregar. */
  etiquetas(): EstadoDasEtiquetas | null;
  problemas(): readonly PaginaComProblema[];
  /** Muda as páginas na memória agora e grava em seguida, juntas, as que mudaram. Nulo se elas não carregaram. */
  mudar<T>(f: (a: Anotacoes, ao: Required<AoMudar>) => { anotacoes: Anotacoes; valor: T }): { valor: T } | null;
  /** Os blocos de uma página, nesta ordem. As outras páginas em que eles aparecem acompanham (`comBlocos`). */
  mudarBlocos(pagina: string, blocos: readonly BlocoDaAnotacao[], como?: ComoMudou): void;
  /** Falso se as etiquetas não abriram: nada muda. */
  mudarEtiquetas(f: (e: Etiquetas) => Etiquetas): boolean;
  /**
   * Uma importação, ou o "Desfazer" dela (R15f): as páginas e as etiquetas mudam juntas, num lote só, depois da Biblioteca. Com
   * `comCopia`, cada arquivo que muda ganha antes uma cópia de como está. Nulo se as páginas ou as etiquetas não abriram.
   */
  somar<T>(f: (de: OQueHa, ao: Required<AoMudar>) => { anotacoes: Anotacoes; etiquetas: Etiquetas; valor: T }, opcoes?: { comCopia?: boolean }): { valor: T } | null;
  /** Com `blocos`, a página nasce já com o que se escreveu nela, numa mudança só (R15c). */
  criarPagina(dono: DonoDaPagina, blocos?: readonly BlocoDaAnotacao[]): PaginaDeAnotacoes | null;
  apagarPagina(pagina: string): PaginaApagada | null;
  /** Trabalhos que mudaram de nome ou de pasta no programa, na ordem em que mudaram. */
  levarOsTrabalhos(movidos: readonly TrabalhoMovido[]): Promise<void>;
  levarAPasta(de: string, para: string): Promise<void>;
  /** A lista dos trabalhos foi lida: os nomes guardados acompanham. */
  acertarComOsTrabalhos(trabalhos: readonly { arquivo: string; criadoEm: string; nome: string }[]): void;
  acertarComABiblioteca(b: Biblioteca): void;
  /** Grava agora o que espera uma pausa, e termina quando tudo foi (ou falhou). */
  gravando(): Promise<void>;
  /** Ao fechar: manda para a Lixeira o que esperava, grava o que falta (tentando de novo o que falhou) e devolve o erro, ou nulo. */
  gravarAoSair(): Promise<string | null>;
  erroAoGravar(): string | null;
  /** Há algo na memória que ainda não está no disco. */
  salvando(): boolean;
  ouvir(f: () => void): () => void;
  /** Só a gravação: quando algo passa a esperar por ela, e quando ela termina. */
  ouvirAGravacao(f: () => void): () => void;
}

export interface OpcoesDaLoja {
  /** Espera a Biblioteca ir para o disco. Devolve o motivo, se ela não foi. */
  depoisDaBiblioteca?: () => Promise<string | null>;
  agora?: () => Date;
  /** Quanto esperar por uma pausa de quem escreve, em milésimos de segundo. Zero: grava na hora. */
  pausa?: number;
  /** Só para os testes da conversão. */
  versaoDeHoje?: number;
}

/** O que vai ao disco junto: os códigos das páginas e, com elas ou sozinhas, as etiquetas. */
interface Grupo {
  chaves: Set<string>;
  /** Mudou por causa da Biblioteca: espera por ela. */
  daBiblioteca: boolean;
  /** Uma importação (R15f): cada arquivo ganha uma cópia de como está antes de mudar. */
  comCopia: boolean;
  /** Já falhou nesta rodada: fica para a próxima. */
  falhou: string | null;
}

const ETIQUETAS = "etiquetas";
/** Escrevendo sem parar, grava pelo menos a cada dois segundos. */
const MAIOR_ESPERA = 2000;
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** A data no relógio da pessoa, e não a de Greenwich: a cópia é "do dia" dela. */
export const diaDe = (d: Date) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function criarLojaDasAnotacoes(guarda: GuardaDasAnotacoes, { depoisDaBiblioteca = async () => null, agora = () => new Date(), pausa = 0, versaoDeHoje = VERSAO_DAS_ANOTACOES }: OpcoesDaLoja = {}): LojaDasAnotacoes {
  let carregando: Promise<EstadoDasAnotacoes> | null = null;
  let estado: EstadoDasAnotacoes | null = null;
  let paginas: Anotacoes = new Map();
  /** As apagadas que esperam o aviso sair. */
  let escondidas: Anotacoes = new Map();
  let etiquetas: EstadoDasEtiquetas | null = null;
  let problemas: PaginaComProblema[] = [];
  /** O que há no disco, e em que versão. */
  const noDisco = new Map<string, number>();
  let biblioteca: Biblioteca | null = null;
  /** O que a Biblioteca fez nesta sessão, para desfazer se ela voltar atrás: pelo código da obra que saiu. */
  const juntadas = new Map<string, { paginas: Volta; etiquetas: (e: Etiquetas) => Etiquetas }>();
  const semEtiquetas = new Map<string, (e: Etiquetas) => Etiquetas>();

  /** As citações que saíram da página da obra por causa da página de um trabalho (vazias ou desfeitas): refazer as traz de volta. */
  const sairam = new Set<string>();
  /** As que nasceram na página de um trabalho nesta sessão, e em que bloco dela. */
  const nasceramEm = new Map<string, string>();

  const ouvintes = new Set<() => void>();
  const avisar = () => {
    for (const o of [...ouvintes]) o();
  };

  const ouvintesDaGravacao = new Set<() => void>();
  let haviaASalvar = false;
  const acertarOSalvando = () => {
    const ha = pendentes.length > 0 || agendada;
    if (ha === haviaASalvar) return;
    haviaASalvar = ha;
    for (const o of [...ouvintesDaGravacao]) o();
  };

  // ---- gravar --------------------------------------------------------------------------------------------------------

  let pendentes: Grupo[] = [];
  let fila: Promise<void> = Promise.resolve();
  let agendada = false;
  let erro: string | null = null;

  /** Junta ao que espera o que mudou agora: grupos com uma página em comum viram um só. */
  const esperar = (chaves: Set<string>, daBiblioteca: boolean, comCopia = false) => {
    if (!chaves.size) return;
    const grupo: Grupo = { chaves: new Set(chaves), daBiblioteca, comCopia, falhou: null };
    pendentes = pendentes.filter((g) => {
      if (![...g.chaves].some((c) => grupo.chaves.has(c))) return true;
      for (const c of g.chaves) grupo.chaves.add(c);
      grupo.daBiblioteca ||= g.daBiblioteca;
      grupo.comCopia ||= g.comCopia;
      return false;
    });
    pendentes.push(grupo);
    acertarOSalvando();
  };

  const gravarGrupo = async (g: Grupo) => {
    if (g.daBiblioteca) {
      const dela = await depoisDaBiblioteca();
      // Enquanto esperava, outra mudança pode ter posto mais páginas junto destas: o grupo novo vai no lugar deste.
      if (!pendentes.includes(g)) return;
      if (dela !== null) throw new Error(dela);
    }
    // Daqui até a chamada, nada espera: o texto é o de agora, de todas as páginas do grupo ao mesmo tempo. O que mudar depois
    // forma outro grupo.
    pendentes = pendentes.filter((x) => x !== g);
    try {
      const gravar: Parameters<GuardaDasAnotacoes["gravar"]>[0]["gravar"] = [];
      const tirar: string[] = [];
      for (const chave of g.chaves) {
        const antes = noDisco.get(chave);
        const pagina = paginas.get(chave) ?? escondidas.get(chave);
        const [arquivo, versao, conteudo] =
          chave === ETIQUETAS
            ? ([ARQUIVO_DAS_ETIQUETAS, VERSAO_DAS_ETIQUETAS, etiquetas?.tipo === "pronta" ? escreverEtiquetas(etiquetas.etiquetas) : null] as const)
            : ([arquivoDaPagina(chave), versaoDeHoje, pagina ? escreverPagina(pagina, versaoDeHoje) : null] as const);
        if (conteudo !== null) gravar.push({ arquivo, conteudo, ...(antes !== undefined && antes < versao ? { versaoDeAntes: antes } : {}) });
        else if (chave !== ETIQUETAS && antes !== undefined) tirar.push(arquivo);
      }
      if (!gravar.length && !tirar.length) return;
      const tirados = [...g.chaves].filter((c) => tirar.includes(arquivoDaPagina(c)));
      await guarda.gravar({ dia: diaDe(agora()), gravar, tirar, ...(g.comCopia ? { copiar: true } : {}) });
      for (const c of g.chaves) if (!tirados.includes(c)) noDisco.set(c, c === ETIQUETAS ? VERSAO_DAS_ETIQUETAS : versaoDeHoje);
      for (const c of tirados) noDisco.delete(c);
    } catch (e) {
      // Continua à espera, com o que tiver mudado nele nesse meio-tempo.
      esperar(g.chaves, g.daBiblioteca, g.comCopia);
      throw e;
    }
  };

  const acertarOErro = (antes: string | null) => {
    erro = pendentes.find((g) => g.falhou)?.falhou ?? null;
    if (erro !== antes) avisar();
  };

  /** Quem escreve ainda está escrevendo: a gravação espera a pausa. */
  let relogio: ReturnType<typeof setTimeout> | null = null;
  let desde = 0;
  const gravarNaPausa = () => {
    if (!pausa) return gravar();
    const hora = Date.now();
    if (relogio === null) desde = hora;
    else clearTimeout(relogio);
    relogio = setTimeout(gravar, Math.min(pausa, Math.max(0, desde + MAIOR_ESPERA - hora)));
  };

  const gravar = () => {
    if (relogio !== null) clearTimeout(relogio);
    relogio = null;
    if (agendada || !pendentes.length) return;
    agendada = true;
    fila = fila.then(async () => {
      agendada = false;
      const antes = erro;
      for (const g of pendentes) g.falhou = null;
      for (let g = pendentes[0]; g; g = pendentes.find((x) => x.falhou === null)!) {
        try {
          await gravarGrupo(g);
        } catch (e) {
          const chaves = g.chaves;
          for (const x of pendentes) if ([...x.chaves].some((c) => chaves.has(c))) x.falhou = mensagem(e);
        }
      }
      acertarOErro(antes);
      acertarOSalvando();
    });
  };

  // ---- mudar ---------------------------------------------------------------------------------------------------------

  const mudaram = (antes: Anotacoes, depois: Anotacoes) => new Set([...antes.keys(), ...depois.keys()].filter((c) => antes.get(c) !== depois.get(c)));

  interface Novidade {
    paginas?: Anotacoes;
    escondidas?: Anotacoes;
    etiquetas?: Etiquetas;
  }
  /** `separadas`: as páginas mudaram cada uma por si, e cada uma é gravada sozinha. Devolve se algo mudou. */
  const aplicar = (n: Novidade, { daBiblioteca = false, separadas = false, naPausa = false, comCopia = false } = {}): boolean => {
    const chaves = new Set([...(n.paginas ? mudaram(paginas, n.paginas) : []), ...(n.escondidas ? mudaram(escondidas, n.escondidas) : [])]);
    if (n.paginas) paginas = n.paginas;
    if (n.escondidas) escondidas = n.escondidas;
    if (n.etiquetas && etiquetas?.tipo === "pronta" && n.etiquetas !== etiquetas.etiquetas) {
      etiquetas = { tipo: "pronta", etiquetas: n.etiquetas };
      chaves.add(ETIQUETAS);
    }
    if (!chaves.size) return false;
    if (separadas) for (const c of chaves) esperar(new Set([c]), daBiblioteca);
    else esperar(chaves, daBiblioteca, comCopia);
    if (naPausa) gravarNaPausa();
    else gravar();
    return true;
  };

  const ao = (como?: ComoMudou): Required<AoMudar> => {
    const deHoje = codigoDeHoje(biblioteca);
    return {
      agora: agora().toISOString(),
      deHoje,
      semAbrir: (obra) => problemas.some((p) => p.obra !== undefined && deHoje(p.obra) === deHoje(obra)),
      voltam: (c) => sairam.has(c) || !!como?.recortadas?.has(c),
      desfeita: (b) => !!como?.desfazendo && nasceramEm.get(b.anotacao) === b.codigo,
    };
  };
  const pronta = () => estado?.tipo === "pronta";

  /** `base`: as páginas de agora, ou já com uma página nova. Devolve se algo mudou. */
  const escreverNaPagina = (base: Anotacoes, pagina: string, blocos: readonly BlocoDaAnotacao[], como?: ComoMudou): boolean => {
    const antes = paginas;
    if (!aplicar({ paginas: comBlocos(base, pagina, blocos, ao(como)) }, { naPausa: true })) return false;
    const desta = paginas.get(pagina);
    if (desta?.dono.tipo === "trabalho") {
      const nasObras = (a: Anotacoes, outra: Anotacoes) => new Set([...a.values()].flatMap((p) => (p.dono.tipo !== "trabalho" && outra.get(p.codigo) !== p ? p.blocos.map((b) => b.codigo) : [])));
      const [tinha, tem] = [nasObras(antes, paginas), nasObras(paginas, antes)];
      for (const c of tinha) if (!tem.has(c)) sairam.add(c);
      for (const b of desta.blocos) if (b.tipo === "aparece" && tem.has(b.anotacao) && !tinha.has(b.anotacao)) nasceramEm.set(b.anotacao, b.codigo);
    }
    return true;
  };

  // ---- seguir a Biblioteca -------------------------------------------------------------------------------------------

  const acertar = (b: Biblioteca) => {
    const { agora: quando, semAbrir } = ao();
    const deEtiquetas = () => (etiquetas?.tipo === "pronta" ? etiquetas.etiquetas : SEM_ETIQUETAS);
    let mudou = false;
    const daBiblioteca = { daBiblioteca: true };
    const codigos = new Set(b.obras.map((o) => o.codigo));

    // A Biblioteca voltou atrás.
    for (const [sai, volta] of [...juntadas].reverse()) {
      if (!codigos.has(sai)) continue;
      juntadas.delete(sai);
      mudou = aplicar({ paginas: volta.paginas(paginas, quando), etiquetas: volta.etiquetas(deEtiquetas()) }, daBiblioteca) || mudou;
    }
    for (const [obra, volta] of semEtiquetas) {
      if (!codigos.has(obra)) continue;
      semEtiquetas.delete(obra);
      mudou = aplicar({ etiquetas: volta(deEtiquetas()) }, daBiblioteca) || mudou;
    }

    // As juntadas e as apagadas. Uma obra que a Biblioteca não conhece (ela foi refeita) fica como está, à espera.
    for (const codigo of new Set([...obrasDasAnotacoes(paginas), ...Object.keys(deEtiquetas().obras)])) {
      if (codigos.has(codigo)) continue;
      const destino = destinoDoCodigo(b, codigo);
      if (destino.tipo === "obra") {
        const fica = { codigo: destino.obra.codigo, nome: nomeDaObra(destino.obra.obra) };
        const p = comObrasJuntadas(paginas, codigo, fica, quando, semAbrir(fica.codigo));
        const e = comAsObrasJuntadas(deEtiquetas(), codigo, fica.codigo);
        // A segunda vez da mesma obra (a página da que ficou não abria): as duas voltas valem, a última primeiro.
        const antes = juntadas.get(codigo);
        juntadas.set(codigo, {
          paginas: (x, q) => (antes ? antes.paginas(p.volta(x, q), q) : p.volta(x, q)),
          etiquetas: (x) => (antes ? antes.etiquetas(e.volta(x)) : e.volta(x)),
        });
        mudou = aplicar({ paginas: p.anotacoes, etiquetas: e.etiquetas }, daBiblioteca) || mudou;
      } else if (destino.tipo === "apagada" && deEtiquetas().obras[codigo]) {
        const e = semAObra(deEtiquetas(), codigo);
        semEtiquetas.set(codigo, e.volta);
        mudou = aplicar({ etiquetas: e.etiquetas }, daBiblioteca) || mudou;
      }
    }
    return aplicar({ paginas: comOsNomesDaBiblioteca(paginas, b) }, { daBiblioteca: true, separadas: true }) || mudou;
  };

  // ---- apagar --------------------------------------------------------------------------------------------------------

  /** Uma página volta à vista. Se nesse meio-tempo a obra (ou o trabalho) ganhou outra, a nova vai para o fim dela. */
  const mostrarDeNovo = (codigo: string) => {
    const pagina = escondidas.get(codigo);
    if (!pagina) return;
    const { agora: quando, deHoje } = ao();
    const semEla = new Map(escondidas);
    semEla.delete(codigo);
    escondidas = semEla;
    // Para o disco nada mudou: ela só esteve fora da vista.
    const antes = paginas;
    paginas = new Map(paginas).set(codigo, pagina);
    aplicar({ paginas: comAsQueVoltaram(antes, paginas) }, { separadas: true });
    const dona = (d: DonoDaPagina) => (d.tipo === "obra" ? `obra ${deHoje(d.obra.codigo)}` : d.tipo === "trabalho" ? `trabalho ${d.criadoEm} ${d.arquivo}` : null);
    const dela = dona(pagina.dono);
    for (const p of [...paginas.values()]) if (dela && p.codigo !== codigo && dona(p.dono) === dela) aplicar({ paginas: juntarPaginas(paginas, p.codigo, codigo, quando).anotacoes });
    aplicar({ paginas: comAsCopiasCertas(paginas) }, { separadas: true });
    if (biblioteca) acertar(biblioteca);
    avisar();
  };

  const apagando = new ApagarDepois(
    async (codigo) => {
      // O que ainda não foi para o disco vai antes: é a página de agora que fica na Lixeira.
      const vez = fila.then(async () => {
        for (let falta; (falta = pendentes.find((g) => g.chaves.has(codigo))); ) await gravarGrupo(falta);
        acertarOErro(erro);
        if (noDisco.has(codigo)) await guarda.mandarParaALixeira(arquivoDaPagina(codigo), diaDe(agora()));
        noDisco.delete(codigo);
        const semEla = new Map(escondidas);
        semEla.delete(codigo);
        escondidas = semEla;
      });
      fila = vez.catch(() => {});
      await vez;
    },
    async () => {},
  );

  // --------------------------------------------------------------------------------------------------------------------

  const loja: LojaDasAnotacoes = {
    carregar() {
      carregando ??= (async (): Promise<EstadoDasAnotacoes> => {
        try {
          const lidas = new Map<string, PaginaDeAnotacoes>();
          const comProblema: PaginaComProblema[] = [];
          let dasEtiquetas: EstadoDasEtiquetas = { tipo: "pronta", etiquetas: SEM_ETIQUETAS };
          for (const { arquivo, conteudo, erro: aoLer } of await guarda.ler()) {
            const naoLeu = { ok: false as const, motivo: "nao-leu" as const, erro: aoLer ?? "o arquivo não foi lido" };
            if (arquivo === ARQUIVO_DAS_ETIQUETAS) {
              const l = conteudo === undefined ? naoLeu : lerEtiquetas(conteudo);
              dasEtiquetas = l.ok ? { tipo: "pronta", etiquetas: l.valor } : { tipo: "indisponivel", motivo: l.motivo, erro: l.erro };
              if (l.ok) noDisco.set(ETIQUETAS, l.versaoDoArquivo);
              continue;
            }
            const codigo = arquivo.slice(0, -EXTENSAO_DAS_ANOTACOES.length);
            const l = conteudo === undefined ? naoLeu : lerPagina(conteudo, codigo, versaoDeHoje);
            if (l.ok) {
              lidas.set(codigo, l.valor);
              noDisco.set(codigo, l.versaoDoArquivo);
            } else {
              const obra = obraProvavel(conteudo);
              comProblema.push({ arquivo, motivo: l.motivo, erro: l.erro, ...(obra ? { obra } : {}) });
            }
          }
          paginas = lidas;
          problemas = comProblema;
          etiquetas = dasEtiquetas;
          estado = { tipo: "pronta" };
          aplicar({ paginas: comAsCopiasCertas(paginas) }, { separadas: true });
          if (biblioteca) acertar(biblioteca);
          avisar();
          return estado;
        } catch (e) {
          carregando = null;
          return (estado = { tipo: "indisponivel", erro: mensagem(e) });
        }
      })();
      return carregando;
    },
    estado: () => estado,
    atual: () => (pronta() ? paginas : null),
    etiquetas: () => etiquetas,
    problemas: () => problemas,
    mudar(f) {
      if (!pronta()) return null;
      const { anotacoes, valor } = f(paginas, ao());
      if (aplicar({ paginas: anotacoes })) avisar();
      return { valor };
    },
    mudarBlocos(pagina, blocos, como) {
      if (pronta() && escreverNaPagina(paginas, pagina, blocos, como)) avisar();
    },
    mudarEtiquetas(f) {
      if (etiquetas?.tipo !== "pronta") return false;
      if (aplicar({ etiquetas: f(etiquetas.etiquetas) })) avisar();
      return true;
    },
    somar(f, { comCopia = false } = {}) {
      if (!pronta() || etiquetas?.tipo !== "pronta") return null;
      const semAbrir = new Set(problemas.map((p) => p.arquivo.slice(0, -EXTENSAO_DAS_ANOTACOES.length)));
      const ocupados = new Set([...semAbrir, ...[...paginas.values(), ...escondidas.values()].flatMap((p) => [p.codigo, ...p.blocos.map((b) => b.codigo)])]);
      const { anotacoes, etiquetas: novas, valor } = f({ anotacoes: paginas, etiquetas: etiquetas.etiquetas, ocupados, semAbrir }, ao());
      if (aplicar({ paginas: anotacoes, etiquetas: novas }, { daBiblioteca: true, comCopia })) avisar();
      // O que a Biblioteca acabou de mudar aqui, por causa das obras que chegaram, é da mesma importação.
      if (comCopia) for (const g of pendentes) g.comCopia = true;
      return { valor };
    },
    criarPagina(dono, blocos = []) {
      if (!pronta()) return null;
      const { anotacoes, pagina } = criarPagina(paginas, dono, agora().toISOString());
      if (blocos.length) escreverNaPagina(anotacoes, pagina.codigo, blocos);
      else aplicar({ paginas: anotacoes });
      avisar();
      return paginas.get(pagina.codigo)!;
    },
    apagarPagina(codigo) {
      const pagina = pronta() ? paginas.get(codigo) : undefined;
      if (!pagina) return null;
      escondidas = new Map(escondidas).set(codigo, pagina);
      const semEla = new Map(paginas);
      semEla.delete(codigo);
      paginas = semEla;
      const leva = apagando.esconder([codigo], async (c) => mostrarDeNovo(c));
      avisar();
      return {
        desfazer: () => {
          if (!apagando.desfazer(leva)) return false;
          mostrarDeNovo(codigo);
          return true;
        },
        mandar: async () => (await apagando.mandar(leva))[0]?.erro ?? null,
      };
    },
    async levarOsTrabalhos(movidos) {
      if ((await loja.carregar()).tipo !== "pronta") return;
      let mudou = false;
      // Um de cada vez, na ordem: numa troca, o lugar que um deixa é o que o outro ocupa.
      for (const m of movidos) mudou = aplicar({ paginas: comOTrabalhoMovido(paginas, m), escondidas: comOTrabalhoMovido(escondidas, m) }, { separadas: true }) || mudou;
      if (mudou) avisar();
    },
    async levarAPasta(de, para) {
      if ((await loja.carregar()).tipo !== "pronta") return;
      if (aplicar({ paginas: comAPastaRenomeada(paginas, de, para), escondidas: comAPastaRenomeada(escondidas, de, para) }, { separadas: true })) avisar();
    },
    acertarComOsTrabalhos(trabalhos) {
      if (pronta() && aplicar({ paginas: comOsNomesDosTrabalhos(paginas, trabalhos) }, { separadas: true })) avisar();
    },
    acertarComABiblioteca(b) {
      biblioteca = b;
      if (!pronta()) return;
      if (acertar(b)) avisar();
      // O que esperava por ela (a gravação dela tinha falhado) tenta de novo.
      gravar();
    },
    gravando() {
      if (relogio !== null) gravar();
      return fila;
    },
    async gravarAoSair() {
      if (!pronta()) return null;
      // Uma página que não foi para a Lixeira continua na pasta: não segura o fechar.
      await apagando.mandarTudo().catch(() => {});
      await fila;
      gravar();
      await fila;
      return erro;
    },
    erroAoGravar: () => erro,
    salvando: () => haviaASalvar,
    ouvir(f) {
      ouvintes.add(f);
      return () => void ouvintes.delete(f);
    },
    ouvirAGravacao(f) {
      ouvintesDaGravacao.add(f);
      return () => void ouvintesDaGravacao.delete(f);
    },
  };
  return loja;
}

/** As anotações da pessoa (no programa, Documentos\Apud\Arquivos do Apud\Anotações). */
export const anotacoesDaPessoa: LojaDasAnotacoes = criarLojaDasAnotacoes(guardaDasAnotacoes, {
  pausa: 400,
  depoisDaBiblioteca: async () => {
    await bibliotecaDaPessoa.gravando();
    return bibliotecaDaPessoa.erroAoGravar();
  },
});

/** Ao abrir o programa: carrega as anotações e passa a seguir a Biblioteca. Devolve como parar. */
export function ligarAsAnotacoes(loja = anotacoesDaPessoa, biblioteca: Pick<typeof bibliotecaDaPessoa, "carregar" | "atual" | "ouvir"> = bibliotecaDaPessoa): () => void {
  const parar = biblioteca.ouvir((b) => loja.acertarComABiblioteca(b));
  void Promise.all([loja.carregar(), biblioteca.carregar()]).then(() => {
    const b = biblioteca.atual();
    if (b) loja.acertarComABiblioteca(b);
  });
  return parar;
}
