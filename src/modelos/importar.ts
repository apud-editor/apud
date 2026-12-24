// Importar um modelo que alguém mandou (parte 4a-4, decisão 6). A tela é da 4b.
//
// O arquivo .apudmodelo que se manda leva o modelo e os modelos da pessoa de
// onde ele vem ("deCima"), com o estilo importado e a logo. Ao importar:
//
// 1. O Apud confere o arquivo (lerArquivoDeModelo) e recusa, explicando, um
//    arquivo estragado ou de um Apud mais novo.
// 2. Para cada modelo que veio, olha a pasta da pessoa pelo código (escolha do
//    Francisco, 01/12/2026: "comparar"):
//      - não tem: o modelo entra;
//      - tem, igual: nada a fazer;
//      - tem, e o recebido é uma revisão mais nova: o Apud oferece atualizar
//        o dela (os trabalhos feitos com ele vão mostrar "o modelo mudou");
//        se ela não quiser, o recebido entra como cópia;
//      - tem, e o recebido é mais velho, ou diferente na mesma revisão: o
//        recebido entra como cópia, com outro código e "(recebido)" no nome,
//        sem tocar no dela. Os modelos que vieram junto e apontavam para ele
//        passam a apontar para a cópia.
// 3. Confere o modelo com os que vêm no Apud e os da pasta, como ficariam. Um
//    modelo de cima que falta é recusado, explicando (decisão do Claude contada
//    ao Francisco); um feito sobre uma revisão de um modelo do Apud mais nova
//    que a deste Apud entra com um aviso.
// 4. Grava na pasta (importarModelo): os novos e as cópias com criar, a
//    atualização com salvar, cada um no próprio arquivo.

import type { PastaDeModelos } from "../arquivos/armazenamento";
import { EXTENSAO_DO_MODELO, escreverArquivoDeModelo, ehCodigoDaPessoa, lerArquivoDeModelo, novoCodigoDeModelo, renomearModelo } from "./arquivo-de-modelo";
import type { Arquivo } from "./conferir";
import { conferirModelos } from "./conferir";
import { conferirModelosDaPessoa } from "./da-pessoa";
import { normalizar } from "../perfis/texto";
import type { Modelo, ReferenciaAModelo } from "./tipos";

/** O que acontece com um modelo que veio no arquivo. */
export type AcaoNaImportacao =
  | { tipo: "novo" }
  | { tipo: "jaTem"; arquivo: string }
  | { tipo: "atualizar"; arquivo: string; revisaoNaPasta: number }
  | { tipo: "copia"; arquivo: string; revisaoNaPasta: number; motivo: "mais velho" | "diferente" | "a pessoa não quis atualizar" };

export interface ModeloRecebido {
  /** O modelo como veio no arquivo. */
  recebido: Modelo;
  acao: AcaoNaImportacao;
  /** Como ele fica na pasta: igual ao recebido, ou a cópia (outro código e nome), com as referências ajustadas. */
  final: Modelo;
}

export interface PlanoDeImportacao {
  /** O modelo que a pessoa importou. */
  principal: ModeloRecebido;
  /** Os modelos de cima que vieram junto, de cima para baixo. */
  deCima: ModeloRecebido[];
  /** O que a tela mostra antes de gravar (a revisão do modelo do Apud, um modelo dela que vai mudar...). */
  avisos: string[];
  /** Algum modelo da pessoa seria atualizado: a tela pergunta (com `atualizar: false`, eles viram cópias). */
  atualiza: boolean;
}

export type ResultadoDoPlano = { ok: true; plano: PlanoDeImportacao } | { ok: false; erro: string };

/** O sufixo das cópias de um modelo recebido. */
export const SUFIXO_DA_COPIA = "recebido";

/**
 * Confere um arquivo .apudmodelo recebido e diz o que a importação vai fazer.
 * `doApud` são os modelos que vêm no Apud (os textos de modelos/*.txt); `pasta`,
 * os arquivos da pasta dos modelos da pessoa. Com `atualizar: false`, um
 * modelo recebido mais novo que o da pessoa entra como cópia, em vez de
 * substituir o dela. Nada é gravado.
 */
export function planejarImportacao(texto: string, doApud: Arquivo[], pasta: Arquivo[], opcoes: { atualizar?: boolean } = {}): ResultadoDoPlano {
  const lido = lerArquivoDeModelo(texto);
  if (!lido.ok) return { ok: false, erro: `não deu para importar o modelo: ${lido.erro}.` };
  const atualizar = opcoes.atualizar ?? true;

  // Os modelos da pasta, pelo código (os que não podem ser lidos ficam de fora: a galeria os mostra).
  const naPasta = new Map<string, { arquivo: string; modelo: Modelo }>();
  for (const a of pasta) {
    const l = lerArquivoDeModelo(a.conteudo);
    if (l.ok) naPasta.set(l.modelo.identificacao.id, { arquivo: a.nome, modelo: l.modelo });
  }
  const nomesUsados = new Set([...naPasta.values()].map((m) => normalizar(m.modelo.identificacao.nome)));
  /** Outro modelo já tem este nome: o recebido entra com "(recebido)" no nome, para não haver dois iguais na lista (R17e). */
  const comNomeSo = (m: Modelo): Modelo => {
    const nome = nomesUsados.has(normalizar(m.identificacao.nome)) ? nomeDaCopia(m.identificacao.nome, nomesUsados) : m.identificacao.nome;
    nomesUsados.add(normalizar(nome));
    return nome === m.identificacao.nome ? m : renomearModelo(m, nome);
  };

  /** O modelo de cima pode ter entrado antes com outro nome: as referências a ele, com o nome que ele tem na pasta (R17e). */
  const comOsNomesDaPasta = (m: Modelo): Modelo => {
    const { herdaDe, citacoesDe, ...resto } = m.identificacao;
    const com = (r: ReferenciaAModelo) => ({ ...r, nome: (r.id && naPasta.get(r.id)?.modelo.identificacao.nome) || r.nome });
    return { ...m, identificacao: { ...resto, ...(herdaDe ? { herdaDe: com(herdaDe) } : {}), ...(citacoesDe ? { citacoesDe: com(citacoesDe) } : {}) } };
  };

  // O que fazer com cada um, sem ainda ajustar as referências.
  const recebidos = [...lido.deCima, lido.modelo];
  const decidir = (m: Modelo): { acao: AcaoNaImportacao; final: Modelo } => {
    const meu = naPasta.get(m.identificacao.id);
    if (!meu) return { acao: { tipo: "novo" }, final: comNomeSo(m) };
    const revisaoNaPasta = meu.modelo.identificacao.revisao;
    // O que entrou antes com "(recebido)" no nome continua com ele: o mesmo arquivo, trazido de novo, é igual.
    const nomeRecebido = m.identificacao.nome;
    const meuNome = meu.modelo.identificacao.nome;
    if (meuNome.startsWith(`${m.identificacao.nome} (${SUFIXO_DA_COPIA}`)) m = renomearModelo(m, meuNome);
    if ([m, comOsNomesDaPasta(m)].some((x) => escreverArquivoDeModelo(meu.modelo) === escreverArquivoDeModelo(x))) return { acao: { tipo: "jaTem", arquivo: meu.arquivo }, final: meu.modelo };
    if (m.identificacao.revisao > revisaoNaPasta && atualizar) return { acao: { tipo: "atualizar", arquivo: meu.arquivo, revisaoNaPasta }, final: normalizar(m.identificacao.nome) === normalizar(meuNome) ? m : comNomeSo(m) };
    const motivo = m.identificacao.revisao > revisaoNaPasta ? "a pessoa não quis atualizar" : m.identificacao.revisao < revisaoNaPasta ? "mais velho" : "diferente";
    const nome = nomeDaCopia(nomeRecebido, nomesUsados);
    nomesUsados.add(normalizar(nome));
    const copia = renomearModelo({ ...m, identificacao: { ...m.identificacao, id: novoCodigoDeModelo() } }, nome);
    return { acao: { tipo: "copia", arquivo: meu.arquivo, revisaoNaPasta, motivo }, final: copia };
  };
  const decididos = recebidos.map((m) => ({ recebido: m, ...decidir(m) }));

  // As referências dos que vieram junto passam a apontar para as cópias.
  const trocas = new Map(decididos.filter((d) => d.acao.tipo !== "jaTem" && d.final.identificacao.nome !== d.recebido.identificacao.nome).map((d) => [d.recebido.identificacao.id, d.final.identificacao]));
  const apontar = (r: ReferenciaAModelo | undefined): ReferenciaAModelo | undefined => {
    const nova = r?.id ? trocas.get(r.id) : undefined;
    return nova && r ? { ...r, id: nova.id, nome: nova.nome } : r;
  };
  for (const d of decididos) {
    if (d.acao.tipo === "jaTem") continue;
    const { herdaDe, citacoesDe, ...resto } = d.final.identificacao;
    const h = apontar(herdaDe);
    const c = apontar(citacoesDe);
    d.final = { ...d.final, identificacao: { ...resto, ...(h ? { herdaDe: h } : {}), ...(c ? { citacoesDe: c } : {}) } };
  }
  const principal = decididos[decididos.length - 1];
  const deCima = decididos.slice(0, -1);

  // A conferência, com a pasta como ficaria.
  const ficaria: Arquivo[] = pasta.filter((a) => !decididos.some((d) => d.acao.tipo === "atualizar" && d.acao.arquivo === a.nome));
  // Cada recebido com um nome de arquivo próprio, para achar a conferência dele mesmo quando ela não lê o modelo.
  const nomeNaConferencia = (d: { final: Modelo }) => `(recebido) ${d.final.identificacao.id}${EXTENSAO_DO_MODELO}`;
  for (const d of decididos) if (d.acao.tipo !== "jaTem") ficaria.push({ nome: nomeNaConferencia(d), conteudo: escreverArquivoDeModelo(d.final) });
  const conferidos = conferirModelosDaPessoa(doApud, ficaria);
  const doPrincipal =
    principal.acao.tipo === "jaTem" ? conferidos.find((c) => c.modelo?.identificacao.id === principal.final.identificacao.id) : conferidos.find((c) => c.arquivo === nomeNaConferencia(principal));
  const erro = doPrincipal?.mensagens.find((m) => m.gravidade === "erro");
  if (!doPrincipal?.resolvido) {
    const falta = modeloQueFalta(principal.final, [...deCima.map((d) => d.final), ...[...naPasta.values()].map((m) => m.modelo)], doApud);
    if (falta) return { ok: false, erro: `falta o modelo “${falta.nome}”${falta.revisao ? ` (revisão ${falta.revisao})` : ""}, de onde este vem. Peça a quem mandou o arquivo de novo.` };
    return { ok: false, erro: `não deu para importar o modelo: ${erro?.texto ?? "ele tem erros"}` };
  }

  const avisos: string[] = [];
  avisos.push(...revisoesMaisNovasQueAsDoApud([...deCima, principal].map((d) => d.final), doApud));
  for (const d of [...deCima, principal]) {
    const { id, nome } = d.recebido.identificacao;
    /** O nome que ele tem na pasta: o que entrou antes com "(recebido)" continua assim. */
    const meuNome = naPasta.get(id)?.modelo.identificacao.nome ?? nome;
    if (d.acao.tipo === "jaTem" && d === principal) avisos.push(`Você já tem o modelo “${meuNome}”, igual a este: nada muda na sua pasta.`);
    if (d.acao.tipo === "atualizar") avisos.push(`O seu modelo “${meuNome}” passa da revisão ${d.acao.revisaoNaPasta} para a ${d.recebido.identificacao.revisao}. Os trabalhos feitos com ele vão mostrar o que mudou.`);
    if (d.acao.tipo !== "copia" && d.acao.tipo !== "jaTem" && ![nome, meuNome].some((n) => normalizar(n) === normalizar(d.final.identificacao.nome))) avisos.push(`Você já tem outro modelo chamado “${nome}”: o recebido entra como “${d.final.identificacao.nome}”.`);
    if (d.acao.tipo === "copia") {
      const porque =
        d.acao.motivo === "mais velho"
          ? `o seu está numa revisão mais nova (${d.acao.revisaoNaPasta})`
          : d.acao.motivo === "diferente"
            ? "o seu, na mesma revisão, está diferente"
            : "você preferiu não atualizar o seu";
      avisos.push(`Você já tem o modelo “${meuNome}”, e ${porque}: o recebido entra como “${d.final.identificacao.nome}”, sem mexer no seu.`);
    }
  }
  return { ok: true, plano: { principal, deCima, avisos, atualiza: decididos.some((d) => d.acao.tipo === "atualizar") } };
}

/** "Revista X (recebido)", ou "(recebido 2)" se esse nome já existe. */
function nomeDaCopia(nome: string, usados: Set<string>): string {
  for (let i = 1; ; i++) {
    const candidato = `${nome} (${SUFIXO_DA_COPIA}${i > 1 ? ` ${i}` : ""})`;
    if (!usados.has(normalizar(candidato))) return candidato;
  }
}

/** O primeiro modelo de cima (ou de onde vêm as citações) que não está em lugar nenhum. */
function modeloQueFalta(m: Modelo, outros: Modelo[], doApud: Arquivo[]): ReferenciaAModelo | undefined {
  const doApudPeloNome = new Set(conferirModelos(doApud).flatMap((r) => (r.modelo ? [normalizar(r.modelo.identificacao.nome)] : [])));
  const visto = new Set<string>();
  const procurar = (atual: Modelo): ReferenciaAModelo | undefined => {
    for (const ref of [atual.identificacao.herdaDe, atual.identificacao.citacoesDe]) {
      if (!ref) continue;
      if (ref.id && ehCodigoDaPessoa(ref.id)) {
        if (visto.has(ref.id)) continue;
        visto.add(ref.id);
        const achado = outros.find((o) => o.identificacao.id === ref.id);
        if (!achado) return ref;
        const mais = procurar(achado);
        if (mais) return mais;
      } else if (!doApudPeloNome.has(normalizar(ref.nome))) return ref;
    }
    return undefined;
  };
  return procurar(m);
}

/**
 * Os avisos dos modelos que foram feitos sobre uma revisão de um modelo do
 * Apud mais nova que a deste Apud (quem mandou tem um Apud mais novo): o
 * modelo entra, mas pode sair um pouco diferente até a pessoa atualizar.
 */
function revisoesMaisNovasQueAsDoApud(modelos: Modelo[], doApud: Arquivo[]): string[] {
  const revisoes = new Map(conferirModelos(doApud).flatMap((r) => (r.modelo ? [[normalizar(r.modelo.identificacao.nome), r.modelo.identificacao] as const] : [])));
  const avisos: string[] = [];
  for (const m of modelos) {
    for (const ref of [m.identificacao.herdaDe, m.identificacao.citacoesDe]) {
      if (!ref || (ref.id && ehCodigoDaPessoa(ref.id))) continue;
      const aqui = revisoes.get(normalizar(ref.nome));
      if (aqui && ref.revisao > aqui.revisao) {
        avisos.push(
          `O modelo “${m.identificacao.nome}” foi feito sobre a revisão ${ref.revisao} de ${aqui.nome}, mais nova que a deste programa (revisão ${aqui.revisao}). Atualize o programa; até lá, ele pode sair um pouco diferente.`,
        );
      }
    }
  }
  return avisos;
}

/**
 * Grava na pasta o que o plano diz: os modelos novos e as cópias (cada um no
 * próprio arquivo) e as atualizações (por cima do arquivo do modelo da
 * pessoa). Devolve os arquivos gravados, na ordem, com o do modelo principal
 * por último.
 */
export async function importarModelo(plano: PlanoDeImportacao, pasta: Pick<PastaDeModelos, "criar" | "salvar">): Promise<string[]> {
  const gravados: string[] = [];
  for (const d of [...plano.deCima, plano.principal]) {
    const conteudo = escreverArquivoDeModelo(d.final);
    if (d.acao.tipo === "jaTem") gravados.push(d.acao.arquivo);
    else if (d.acao.tipo === "atualizar") {
      await pasta.salvar(d.acao.arquivo, conteudo);
      gravados.push(d.acao.arquivo);
    } else gravados.push(await pasta.criar(d.final.identificacao.nome, conteudo));
  }
  return gravados;
}
