// Onde os trabalhos ficam guardados.
//
// - No programa de computador: arquivos .apud na pasta Documentos\Apud, pelos
//   comandos da parte "de dentro" (src-tauri), que gravam de forma segura.
// - Na prévia no navegador (npm run dev): na memória do próprio navegador,
//   só para testar a interface. Nada disso vai para o computador.

import { zipSync } from "fflate";
import type { PacoteDoMarkdown } from "../markdown/pacote";
import { empacotarArquivos } from "../markdown/empacotar";
import { invoke } from "@tauri-apps/api/core";
import { emAndamento } from "../atualizacao/em-andamento";
import { desempacotarArquivos, desempacotarEscolha, escolhaDeArquivos, EXTENSOES_DA_ESCOLHA, type EscolhaDeObras } from "../trazer/arquivos-soltos";
import { EXTENSOES_DA_ESCOLHA as EXTENSOES_DA_ESCOLHA_DE_TEXTO, FILTRO_DA_ESCOLHA_DE_TEXTO, TITULO_DA_JANELA_DE_ABRIR } from "../trazer/texto/abrir";
import { DADOS_DO_FORMATO, EXTENSOES_PARA_TRAZER, FILTRO_DA_ESCOLHA_DE_OBRAS, formatoDoArquivo } from "../trazer/arquivo";

export interface ArquivoNaPasta {
  arquivo: string;
  /** Última modificação do arquivo, em milissegundos. */
  modificado: number;
  conteudo?: string;
  erro?: string;
}

/** Um trabalho da pasta, sem o texto (R0c-12, B-M2): a lista do Painel abre só os que mudaram (`ListaDosTrabalhos`). */
export interface ArquivoListado {
  arquivo: string;
  /** Última modificação do arquivo, em milissegundos. */
  modificado: number;
  /** O tamanho do arquivo (no programa, em bytes). */
  tamanho: number;
}

export interface Armazenamento {
  /** Onde ficam os trabalhos, para mostrar à pessoa. */
  pasta(): Promise<string>;
  /** Os trabalhos da pasta e das pastas de dentro, do mais recente para o mais antigo, sem abrir nenhum (R0c-12). */
  listar(): Promise<ArquivoListado[]>;
  /** `abrindo`: a leitura de onde a próxima gravação deste trabalho parte, aberto na tela ou não (R17a; ver `salvar`). */
  ler(arquivo: string, abrindo?: true): Promise<string>;
  /**
   * Cria um arquivo novo; devolve o nome do arquivo (pode ganhar "(2)").
   * Com `pasta`, o arquivo nasce dentro dela e o nome vem como "Pasta/Trabalho.apud".
   */
  criar(nome: string, conteudo: string, pasta?: string): Promise<string>;
  /**
   * Grava o trabalho. Se o arquivo mudou por fora desde que foi aberto (o OneDrive trouxe o de outro computador; R17a), o
   * de fora vai antes para as cópias de segurança, e a resposta diz onde ele ficou, a partir da pasta dos trabalhos.
   */
  salvar(arquivo: string, conteudo: string): Promise<string | null | void>;
  /**
   * Guarda uma cópia do arquivo como ele está, antes da primeira gravação por cima de um trabalho de uma versão
   * antiga (R0c-4, B-M4). No programa, em Documentos\Apud\Arquivos do Apud\Cópias de segurança (até a R3g-3, em
   * Documentos\Apud\.cópias de segurança), com a versão no nome; uma vez por versão, sem passar por cima de nada.
   * Devolve onde ela ficou.
   */
  guardarCopia(arquivo: string, versao: number): Promise<string>;
  /**
   * "Salvar uma cópia em…" (R8b): quando o trabalho não está sendo salvo, grava o .apud inteiro onde a pessoa escolher
   * (no programa, a janela "Salvar como" do Windows; na prévia no navegador, os downloads). Devolve onde ficou, ou null se
   * a pessoa cancelou. Sem isto, o aviso não oferece a cópia.
   */
  salvarCopiaEm?(nomeSugerido: string, conteudo: string): Promise<string | null>;
  /** Troca o nome do arquivo (ele fica na pasta em que está); devolve o nome novo. */
  renomear(arquivo: string, nome: string): Promise<string>;
  /**
   * Apaga um trabalho (R0c-12, percepção 11; a tela confirma antes). No programa, o arquivo vai para a Lixeira do
   * Windows, de onde volta; na prévia no navegador, sai da memória.
   */
  apagar(arquivo: string): Promise<void>;
  /** As pastas dos trabalhos (4b-2), as vazias também: pastas de verdade, de um nível só. */
  pastas(): Promise<string[]>;
  /** Cria uma pasta; devolve o nome dela (pode ganhar "(2)"). */
  criarPasta(nome: string): Promise<string>;
  /** Troca o nome de uma pasta; devolve o nome novo. */
  renomearPasta(pasta: string, nome: string): Promise<string>;
  /** Apaga uma pasta vazia (a tela tira os trabalhos de lá antes). */
  apagarPasta(pasta: string): Promise<void>;
  /** Leva um trabalho para uma pasta, ou, com `null`, para fora de todas. Devolve o nome novo. */
  mover(arquivo: string, pasta: string | null): Promise<string>;
  mostrarPasta(): Promise<void>;
  /** A Times New Roman e a Arial instaladas no computador, para o PDF usar as fontes de verdade. */
  fontesDoComputador(): Promise<Array<{ nome: string; dados: Uint8Array }>>;
  /**
   * A imagem que o Word deixou num arquivo temporário ao copiar (16b): o colar traz só o caminho. Só o
   * programa instalado a lê (e só dentro da pasta temporária do sistema); na prévia no navegador, não existe.
   */
  lerImagemColada?(caminho: string): Promise<Uint8Array>;
  /**
   * Pergunta onde salvar e grava o PDF. Devolve onde ficou, ou null se a pessoa cancelou. `pasta`: onde a janela "Salvar
   * como" começa (a pasta da última exportação deste trabalho, R6g); sem ela ou se não existe mais, o Apud escolhe.
   */
  exportarPdf(nomeSugerido: string, pdf: Uint8Array, pasta?: string): Promise<string | null>;
  /** Pergunta onde salvar e grava o documento do Word (6a-2). Devolve onde ficou, ou null se a pessoa cancelou. */
  exportarDocx(nomeSugerido: string, docx: Uint8Array, pasta?: string): Promise<string | null>;
  /**
   * Pergunta onde salvar e grava o Markdown (6d): o .md sozinho, um .zip com tudo, ou o .md e os arquivos dele
   * lado a lado. `nomeSugerido` termina em .md (o .md e a pasta) ou em .zip. Devolve onde ficou, ou null se a
   * pessoa cancelou.
   */
  exportarMarkdown(nomeSugerido: string, pacote: PacoteDoMarkdown, pasta?: string): Promise<string | null>;
  /** Abre o último arquivo exportado (o PDF, o Word ou o Markdown) no programa do computador. */
  abrirExportado(): Promise<void>;
  /** Mostra um arquivo exportado no Explorador de Arquivos, já escolhido; se ele não está mais lá, abre a pasta dele (R6g). */
  mostrarArquivo(caminho: string): Promise<void>;
}

/**
 * A pasta dos modelos da pessoa (parte 4a-2): no programa, os arquivos
 * .apudmodelo em Documentos\Apud\Arquivos do Apud\Modelos (escolha do Francisco, 01/12/2026);
 * na prévia no navegador, a memória do navegador. Os mesmos cuidados dos
 * trabalhos: salvar sem deixar o arquivo pela metade e nunca passar por cima
 * de outro.
 */
export interface PastaDeModelos {
  pasta(): Promise<string>;
  listar(): Promise<ArquivoNaPasta[]>;
  ler(arquivo: string): Promise<string>;
  /** Cria um arquivo novo; devolve o nome do arquivo (pode ganhar "(2)"). */
  criar(nome: string, conteudo: string): Promise<string>;
  salvar(arquivo: string, conteudo: string): Promise<void>;
  /** Troca o nome do arquivo; devolve o nome novo. */
  renomear(arquivo: string, nome: string): Promise<string>;
  /** Apaga o arquivo (4b-1; a tela confirma antes). */
  apagar(arquivo: string): Promise<void>;
  /**
   * Manda o modelo a outra pessoa (4b-3): abre a janela "Salvar como" do Windows
   * e grava o arquivo onde a pessoa escolher. Devolve onde ficou, ou nulo se ela cancelou.
   */
  mandar(nomeSugerido: string, texto: string): Promise<string | null>;
  /**
   * Abre a janela "Abrir" do Windows para a pessoa escolher o arquivo de um
   * modelo que recebeu (4b-3). Nulo se ela cancelou; erro se o arquivo não serve.
   */
  escolherArquivo(): Promise<ArquivoEscolhido | null>;
}

/**
 * O arquivo da biblioteca de referências da pessoa (etapa 5e): no programa,
 * Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca (escolha do Francisco, 02/12/2026:
 * um arquivo só); na prévia no navegador, a memória do navegador. Gravado como
 * os trabalhos: sem risco de ficar pela metade.
 */
export interface GuardaDaBiblioteca {
  /** O texto do arquivo, ou nulo quando ele ainda não existe (a biblioteca começa vazia). */
  ler(): Promise<string | null>;
  /**
   * Grava o arquivo inteiro (cria na primeira vez). Se ele mudou por fora desde a última leitura ou gravação (R17a), **não
   * grava**: guarda uma cópia dele (`dia`: a data no relógio da pessoa, para o nome) e devolve o texto, para quem chamou
   * juntar as duas e gravar de novo.
   */
  salvar(conteudo: string, dia: string): Promise<string | null | void>;
  /**
   * Guarda o arquivo de agora com outro nome, antes de a pessoa refazer a
   * biblioteca (5e-2). Devolve onde a cópia ficou (para dizer à pessoa).
   */
  guardarEstragada(): Promise<string>;
  /**
   * A biblioteca está no lugar de antes da R3g-3 (Documentos\Apud), porque a mudança para a subpasta
   * "Arquivos do Apud" não terminou nesta abertura (R3g-2: a conversão dela nunca grava ali).
   * Sem a função (a prévia no navegador), nunca.
   */
  noLugarDeAntes?(): Promise<boolean>;
  /**
   * Uma cópia do arquivo como está, nas cópias de segurança, antes de uma importação das anotações pôr obras nele (R15f).
   * `dia`: a data no relógio da pessoa, para o nome. Sem a função (a prévia no navegador), não há onde guardar.
   */
  copiar?(dia: string): Promise<void>;
}

/**
 * Levar e trazer obras de outros programas (5f-4b): CSL-JSON, BibTeX e RIS. No programa, as janelas
 * "Salvar como" e "Abrir" do Windows; na prévia no navegador, os downloads e a janela do navegador.
 */
export interface ArquivosDeObras {
  /**
   * Abre a janela "Salvar como" e grava o texto onde a pessoa escolher. O nome sugerido já leva a
   * extensão do formato (.json, .bib ou .ris). Devolve onde ficou, ou nulo se ela cancelou.
   */
  levar(nomeSugerido: string, texto: string): Promise<string | null>;
  /**
   * Abre a janela "Abrir" para escolher o que trazer: um arquivo de obras ou, desde a 5f-5a, PDFs (vários de
   * uma vez). Nulo se ela cancelou; erro se a escolha não serve.
   */
  escolher(): Promise<EscolhaDeObras | null>;
}

/** O arquivo de modelo que a pessoa escolheu para importar: o nome e o texto. */
export interface ArquivoEscolhido {
  arquivo: string;
  conteudo: string;
}

/** Arquivos das fontes do Windows que o Apud procura. */
export const FONTES_DO_WINDOWS = [
  "times.ttf",
  "timesbd.ttf",
  "timesi.ttf",
  "timesbi.ttf",
  "arial.ttf",
  "arialbd.ttf",
  "ariali.ttf",
  "arialbi.ttf",
  "calibri.ttf",
  "calibrib.ttf",
  "calibrii.ttf",
  "calibriz.ttf",
  "georgia.ttf",
  "georgiab.ttf",
  "georgiai.ttf",
  "georgiaz.ttf",
];

export const rodandoNoPrograma = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Erro dos comandos em português, já pronto para mostrar. */
function erro(e: unknown): Error {
  return new Error(typeof e === "string" ? e : e instanceof Error ? e.message : String(e));
}

const chamar = async <T>(comando: string, args?: Record<string, unknown>): Promise<T> => {
  try {
    return await invoke<T>(comando, args);
  } catch (e) {
    throw erro(e);
  }
};

/** Os cabeçalhos de uma exportação: o nome sugerido e, quando há, a pasta onde a janela "Salvar como" começa (R6g). */
export function cabecalhosDaExportacao(nomeSugerido: string, pasta?: string): Record<string, string> {
  return { nome: encodeURIComponent(nomeSugerido), ...(pasta ? { pasta: encodeURIComponent(pasta) } : {}) };
}

const noPrograma: Armazenamento = {
  pasta: () => chamar("pasta_dos_trabalhos"),
  listar: () => chamar<ArquivoListado[]>("listar_trabalhos"),
  // O texto do trabalho atravessa em bytes, nos dois sentidos (R0c-12): sem virar JSON de novo, o que levava uns
  // 100 ms (60 deles com a janela parada) a cada gravação de um trabalho de 40 fotos.
  ler: async (arquivo, abrindo) => new TextDecoder().decode(await chamar<ArrayBuffer>("ler_trabalho", { arquivo, abrindo: abrindo ?? false })),
  criar: (nome, conteudo, pasta) => chamar("criar_trabalho", { nome, conteudo, pasta: pasta ?? null }),
  salvar: async (arquivo, conteudo) => {
    try {
      return await invoke<string | null>("salvar_trabalho", new TextEncoder().encode(conteudo), { headers: { arquivo: encodeURIComponent(arquivo) } });
    } catch (e) {
      throw erro(e);
    }
  },
  apagar: (arquivo) => chamar("apagar_trabalho", { arquivo }),
  guardarCopia: (arquivo, versao) => chamar("guardar_copia_do_trabalho", { arquivo, versao }),
  // O texto atravessa em bytes, como ao salvar; o nome sugerido vai no cabeçalho.
  salvarCopiaEm: async (nomeSugerido, conteudo) => {
    try {
      return await emAndamento(invoke<string | null>("salvar_copia_do_trabalho", new TextEncoder().encode(conteudo), { headers: { nome: encodeURIComponent(nomeSugerido) } }));
    } catch (e) {
      throw erro(e);
    }
  },
  renomear: (arquivo, nome) => chamar("renomear_trabalho", { arquivo, nome }),
  pastas: () => chamar("listar_pastas"),
  criarPasta: (nome) => chamar("criar_pasta", { nome }),
  renomearPasta: (pasta, nome) => chamar("renomear_pasta", { pasta, nome }),
  apagarPasta: (pasta) => chamar("apagar_pasta", { pasta }),
  mover: (arquivo, pasta) => chamar("mover_trabalho", { arquivo, pasta }),
  mostrarPasta: () => chamar("mostrar_pasta"),
  fontesDoComputador: async () => {
    const lidas = await Promise.all(
      FONTES_DO_WINDOWS.map(async (nome) => {
        try {
          const dados = await invoke<ArrayBuffer>("ler_fonte", { nome });
          return { nome, dados: new Uint8Array(dados) };
        } catch {
          return null; // essa fonte não está instalada: o Apud usa a de reserva
        }
      }),
    );
    return lidas.filter((f): f is { nome: string; dados: Uint8Array } => f !== null);
  },
  lerImagemColada: async (caminho) => new Uint8Array(await chamar<ArrayBuffer>("ler_imagem_colada", { caminho })),
  exportarPdf: async (nomeSugerido, pdf, pasta) => {
    try {
      return await invoke<string | null>("exportar_pdf", pdf, { headers: cabecalhosDaExportacao(nomeSugerido, pasta) });
    } catch (e) {
      throw erro(e);
    }
  },
  exportarDocx: async (nomeSugerido, docx, pasta) => {
    try {
      return await invoke<string | null>("exportar_docx", docx, { headers: cabecalhosDaExportacao(nomeSugerido, pasta) });
    } catch (e) {
      throw erro(e);
    }
  },
  exportarMarkdown: async (nomeSugerido, pacote, pasta) => {
    const [comando, bytes] = pacote.tipo === "md" ? (["exportar_markdown", pacote.bytes] as const) : pacote.tipo === "zip" ? (["exportar_markdown_zip", pacote.bytes] as const) : (["exportar_markdown_pasta", empacotarArquivos(pacote.arquivos)] as const);
    try {
      return await invoke<string | null>(comando, bytes, { headers: cabecalhosDaExportacao(nomeSugerido, pasta) });
    } catch (e) {
      throw erro(e);
    }
  },
  abrirExportado: () => chamar("abrir_exportado"),
  mostrarArquivo: (caminho) => chamar("mostrar_arquivo", { caminho }),
};

const modelosNoPrograma: PastaDeModelos = {
  pasta: () => chamar("pasta_dos_modelos"),
  listar: () =>
    chamar<Array<{ arquivo: string; modificado: number; conteudo: string | null; erro: string | null }>>("listar_modelos").then((l) =>
      l.map((a) => ({ arquivo: a.arquivo, modificado: a.modificado, conteudo: a.conteudo ?? undefined, erro: a.erro ?? undefined })),
    ),
  ler: (arquivo) => chamar("ler_modelo", { arquivo }),
  criar: (nome, conteudo) => chamar("criar_modelo", { nome, conteudo }),
  salvar: (arquivo, conteudo) => chamar("salvar_modelo", { arquivo, conteudo }),
  renomear: (arquivo, nome) => chamar("renomear_modelo", { arquivo, nome }),
  apagar: (arquivo) => chamar("apagar_modelo", { arquivo }),
  mandar: async (nomeSugerido, texto) => {
    try {
      return await emAndamento(invoke<string | null>("mandar_modelo", new TextEncoder().encode(texto), { headers: { nome: encodeURIComponent(nomeSugerido) } }));
    } catch (e) {
      throw erro(e);
    }
  },
  escolherArquivo: () => chamar<ArquivoEscolhido | null>("escolher_modelo"),
};

const obrasNoPrograma: ArquivosDeObras = {
  levar: async (nomeSugerido, texto) => {
    try {
      // O Rust não sabe os formatos: o nome do filtro e as extensões saem da lista de `trazer/arquivo.ts` (A-M10).
      const formato = DADOS_DO_FORMATO[formatoDoArquivo(nomeSugerido) ?? "csl-json"];
      const cabecalhos = { nome: encodeURIComponent(nomeSugerido), filtro: encodeURIComponent(formato.nome), extensoes: formato.extensoes.map((e) => e.replace(/^\./, "")).join(",") };
      return await emAndamento(invoke<string | null>("mandar_obras", new TextEncoder().encode(texto), { headers: cabecalhos }));
    } catch (e) {
      throw erro(e);
    }
  },
  escolher: async () => desempacotarEscolha(await chamar<ArrayBuffer>("escolher_obras", { filtro: FILTRO_DA_ESCOLHA_DE_OBRAS, extensoes: EXTENSOES_PARA_TRAZER.map((e) => e.replace(/^\./, "")) })),
};

const bibliotecaNoPrograma: GuardaDaBiblioteca = {
  ler: () => chamar<string | null>("ler_biblioteca"),
  salvar: (conteudo, dia) => chamar<string | null>("salvar_biblioteca", { conteudo, dia }),
  guardarEstragada: () => chamar<string>("guardar_biblioteca_estragada"),
  noLugarDeAntes: () => chamar<boolean>("biblioteca_no_lugar_de_antes"),
  copiar: (dia) => chamar("copiar_biblioteca", { dia }),
};

/** A biblioteca na prévia do navegador (5e): uma chave que não começa com a dos trabalhos nem a dos modelos. */
const CHAVE_DA_BIBLIOTECA = "apud:biblioteca-da-previa";

export function bibliotecaDoNavegador(): GuardaDaBiblioteca {
  return {
    ler: async () => localStorage.getItem(CHAVE_DA_BIBLIOTECA),
    salvar: async (conteudo) => localStorage.setItem(CHAVE_DA_BIBLIOTECA, conteudo),
    guardarEstragada: async () => {
      const texto = localStorage.getItem(CHAVE_DA_BIBLIOTECA);
      if (texto === null) throw new Error("não há biblioteca para guardar");
      localStorage.setItem(`${CHAVE_DA_BIBLIOTECA}-estragada`, texto);
      return "Biblioteca (estragada).apudbiblioteca";
    },
  };
}

// ---------------------------------------------------------------------------
// Prévia no navegador

const CHAVE = "apud:previa:";
/** Os modelos da pessoa na prévia do navegador (4a-2). */
const CHAVE_DOS_MODELOS = "apud:modelo:";

/** O nome sem os caracteres que o Windows não aceita (< > : " / \ | ? *), espaços repetidos nem pontos e espaços nas pontas. */
export function nomeSemCaracteresProibidos(nome: string): string {
  return nome.replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ").replace(/\s+/g, " ").replace(/^[. ]+|[. ]+$/g, "");
}

/**
 * O nome sugerido para o PDF na janela "Salvar como". No Windows, "?" e "*"
 * nessa janela viram filtro de busca: o botão Salvar só filtrava a lista e
 * nada era gravado (achado pelo Francisco em 25/11/2026). O nome do trabalho
 * dentro do Apud continua como está.
 */
export function nomeDoPdf(nome: string): string {
  return `${nomeSemCaracteresProibidos(nome) || "Trabalho sem título"}.pdf`;
}

/** O nome sugerido para o PDF/A (6e): o do PDF com "(PDF-A)", para um não passar por cima do outro. */
export function nomeDoPdfa(nome: string): string {
  return nomeDoPdf(nome).replace(/\.pdf$/, " (PDF-A).pdf");
}

/** O nome sugerido para o documento do Word (6a-2), com os mesmos cuidados do PDF. */
export function nomeDoDocx(nome: string): string {
  return `${nomeSemCaracteresProibidos(nome) || "Trabalho sem título"}.docx`;
}

/** O nome sugerido para o Markdown (6d), com os mesmos cuidados do PDF. */
export function nomeDoMarkdown(nome: string): string {
  return `${nomeSemCaracteresProibidos(nome) || "Trabalho sem título"}.md`;
}

/** O nome sugerido para o .zip do Markdown (6d). */
export function nomeDoZipDoMarkdown(nome: string): string {
  return nomeDoMarkdown(nome).replace(/\.md$/, ".zip");
}

/** A lista das pastas dos trabalhos na prévia (4b-2). Não começa com a chave dos trabalhos, para não ser lida como um. */
const CHAVE_DAS_PASTAS = "apud:pastas-da-previa";
/** Os nomes que o Apud reserva: o da pasta dos modelos e, desde a R3g-3, o da pasta do Apud (src/telas/pastas.ts). */
const PASTA_DOS_MODELOS = "Modelos";
const PASTA_DO_APUD = "Arquivos do Apud";

/** "Pasta/Trabalho.apud" vira a pasta e o nome; sem barra, a pasta é nenhuma. */
export function partesDoArquivo(arquivo: string): { pasta: string | null; nome: string } {
  const i = arquivo.indexOf("/");
  return i < 0 ? { pasta: null, nome: arquivo } : { pasta: arquivo.slice(0, i), nome: arquivo.slice(i + 1) };
}

/**
 * O caminho inteiro de um trabalho no computador, para "Mostrar na pasta" (R6h): a pasta dos trabalhos (como o programa
 * a diz) e o arquivo como a lista o conhece ("Pasta/Trabalho.apud"), com a barra do sistema (a do Windows, se a pasta
 * dos trabalhos usa a dela).
 */
export function caminhoNaPasta(raiz: string, arquivo: string): string {
  const barra = raiz.includes("\\") ? "\\" : "/";
  const base = raiz.endsWith(barra) ? raiz.slice(0, -1) : raiz;
  return `${base}${barra}${arquivo.split("/").join(barra)}`;
}

/** "Pasta/Trabalho.apud", ou só "Trabalho.apud" fora de todas as pastas. */
export function arquivoNaPasta(pasta: string | null, nome: string): string {
  return pasta === null ? nome : `${pasta}/${nome}`;
}

type PastaNoNavegador = Omit<PastaDeModelos, "criar" | "mandar" | "escolherArquivo"> & Pick<Armazenamento, "pastas" | "criarPasta" | "renomearPasta" | "apagarPasta" | "mover"> & {
  criar(nome: string, conteudo: string, pasta?: string): Promise<string>;
};

/**
 * Uma pasta na memória do navegador (a prévia), com o mesmo jeito de escolher
 * nomes do programa, simplificado: a dos trabalhos (.apud, com pastas desde a
 * 4b-2) e, desde a 4a-2, a dos modelos (.apudmodelo, sem pastas).
 */
function pastaNoNavegador(chave: string, extensao: string, semNome: string, comPastas: boolean): PastaNoNavegador {
  const nomeDeArquivo = (nome: string) => `${nomeSemCaracteresProibidos(nome) || semNome}${extensao}`;
  const semPastas = () => {
    if (!comPastas) throw new Error("esta pasta não tem pastas dentro");
  };
  const lerPastas = (): string[] => {
    try {
      const l = JSON.parse(localStorage.getItem(CHAVE_DAS_PASTAS) ?? "[]");
      return Array.isArray(l) ? l.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  };
  const gravarPastas = (l: string[]) => localStorage.setItem(CHAVE_DAS_PASTAS, JSON.stringify(l));
  const existePasta = (p: string) => lerPastas().includes(p);
  /** A pasta tem de existir (ou ser nenhuma). */
  const conferirPasta = (p: string | null) => {
    if (p === null) return;
    semPastas();
    if (!existePasta(p)) throw new Error(`a pasta ${p} não existe`);
  };
  const nomeLivre = (pasta: string | null, desejado: string, ignorar?: string): string => {
    const ocupado = (n: string) => n !== ignorar && localStorage.getItem(chave + arquivoNaPasta(pasta, n)) !== null;
    if (!ocupado(desejado)) return desejado;
    const base = desejado.slice(0, -extensao.length);
    for (let i = 2; ; i++) if (!ocupado(`${base} (${i})${extensao}`)) return `${base} (${i})${extensao}`;
  };
  const nomeDePasta = (nome: string) => {
    const n = nomeSemCaracteresProibidos(nome) || "Pasta sem nome";
    if (n.toLowerCase() === PASTA_DOS_MODELOS.toLowerCase()) throw new Error(`o nome “${PASTA_DOS_MODELOS}” é da pasta dos modelos; escolha outro`);
    if (n.toLowerCase() === PASTA_DO_APUD.toLowerCase()) throw new Error(`o nome “${PASTA_DO_APUD}” é da pasta dos arquivos do programa; escolha outro`);
    return n;
  };
  const pastaLivre = (desejado: string, ignorar?: string) => {
    const usadas = lerPastas().filter((p) => p !== ignorar).map((p) => p.toLowerCase());
    if (!usadas.includes(desejado.toLowerCase())) return desejado;
    for (let i = 2; ; i++) if (!usadas.includes(`${desejado} (${i})`.toLowerCase())) return `${desejado} (${i})`;
  };
  const ler = (arquivo: string) => {
    const s = localStorage.getItem(chave + arquivo);
    if (s === null) throw new Error(`o arquivo ${arquivo} não está mais na pasta`);
    return JSON.parse(s) as { conteudo: string; modificado: number };
  };
  const gravar = (arquivo: string, conteudo: string) =>
    localStorage.setItem(chave + arquivo, JSON.stringify({ conteudo, modificado: Date.now() }));
  const doArquivo = (arquivo: string) => (arquivo.startsWith(chave) ? arquivo.slice(chave.length) : arquivo);
  return {
    pasta: async () => "memória do navegador (prévia)",
    listar: async () =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith(chave))
        .map((k) => {
          const a = doArquivo(k);
          const { conteudo, modificado } = ler(a);
          return { arquivo: a, modificado, conteudo };
        })
        .sort((a, b) => b.modificado - a.modificado),
    ler: async (arquivo) => ler(arquivo).conteudo,
    criar: async (nome, conteudo, pasta) => {
      conferirPasta(pasta ?? null);
      const a = nomeLivre(pasta ?? null, nomeDeArquivo(nome));
      gravar(arquivoNaPasta(pasta ?? null, a), conteudo);
      return arquivoNaPasta(pasta ?? null, a);
    },
    salvar: async (arquivo, conteudo) => {
      ler(arquivo);
      gravar(arquivo, conteudo);
    },
    renomear: async (arquivo, nome) => {
      const { pasta, nome: atual } = partesDoArquivo(arquivo);
      const desejado = nomeDeArquivo(nome);
      if (desejado === atual) return arquivo;
      const novo = nomeLivre(pasta, desejado, atual);
      const { conteudo } = ler(arquivo);
      gravar(arquivoNaPasta(pasta, novo), conteudo);
      if (novo !== atual) localStorage.removeItem(chave + arquivo);
      return arquivoNaPasta(pasta, novo);
    },
    apagar: async (arquivo) => {
      ler(arquivo);
      localStorage.removeItem(chave + arquivo);
    },
    pastas: async () => (comPastas ? [...lerPastas()].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())) : []),
    criarPasta: async (nome) => {
      semPastas();
      const livre = pastaLivre(nomeDePasta(nome));
      gravarPastas([...lerPastas(), livre]);
      return livre;
    },
    renomearPasta: async (pasta, nome) => {
      semPastas();
      if (!existePasta(pasta)) throw new Error(`a pasta ${pasta} não está mais lá`);
      const novo = pastaLivre(nomeDePasta(nome), pasta);
      if (novo === pasta) return pasta;
      gravarPastas(lerPastas().map((p) => (p === pasta ? novo : p)));
      for (const k of Object.keys(localStorage).filter((k) => k.startsWith(`${chave}${pasta}/`))) {
        const v = localStorage.getItem(k)!;
        localStorage.setItem(`${chave}${novo}/${k.slice(chave.length + pasta.length + 1)}`, v);
        localStorage.removeItem(k);
      }
      return novo;
    },
    apagarPasta: async (pasta) => {
      semPastas();
      if (!existePasta(pasta)) throw new Error(`a pasta ${pasta} não está mais lá`);
      if (Object.keys(localStorage).some((k) => k.startsWith(`${chave}${pasta}/`))) {
        throw new Error(`a pasta ${pasta} ainda tem arquivos; tire-os de lá antes de apagar`);
      }
      gravarPastas(lerPastas().filter((p) => p !== pasta));
    },
    mover: async (arquivo, pasta) => {
      const { pasta: atual, nome } = partesDoArquivo(arquivo);
      const { conteudo } = ler(arquivo);
      conferirPasta(pasta);
      if (atual === pasta) return arquivo;
      const novo = nomeLivre(pasta, nome);
      gravar(arquivoNaPasta(pasta, novo), conteudo);
      localStorage.removeItem(chave + arquivo);
      return arquivoNaPasta(pasta, novo);
    },
  };
}

/** A pasta dos modelos da pessoa na prévia do navegador. */
export function modelosDoNavegador(): PastaDeModelos {
  return {
    ...pastaNoNavegador(CHAVE_DOS_MODELOS, ".apudmodelo", "Modelo sem nome", false),
    // Na prévia no navegador, o arquivo vai para os downloads e é escolhido numa janela do próprio navegador.
    mandar: async (nomeSugerido, texto) => {
      const url = URL.createObjectURL(new Blob([texto], { type: "application/octet-stream" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeSugerido;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return `Downloads/${nomeSugerido}`;
    },
    escolherArquivo: () =>
      new Promise<ArquivoEscolhido | null>((resolve, reject) => {
        const entrada = document.createElement("input");
        entrada.type = "file";
        entrada.accept = ".apudmodelo";
        entrada.addEventListener("cancel", () => resolve(null));
        entrada.addEventListener("change", () => {
          const arquivo = entrada.files?.[0];
          if (!arquivo) return resolve(null);
          arquivo.text().then((conteudo) => resolve({ arquivo: arquivo.name, conteudo }), reject);
        });
        entrada.click();
      }),
  };
}

/** Levar e trazer obras na prévia do navegador: o arquivo vai para os downloads e é escolhido numa janela do próprio navegador. */
export function obrasDoNavegador(): ArquivosDeObras {
  return {
    levar: async (nomeSugerido, texto) => {
      const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeSugerido;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return `Downloads/${nomeSugerido}`;
    },
    escolher: () =>
      new Promise<EscolhaDeObras | null>((resolve, reject) => {
        const entrada = document.createElement("input");
        entrada.type = "file";
        entrada.accept = EXTENSOES_DA_ESCOLHA.join(",");
        entrada.multiple = true; // vários PDFs de uma vez (5f-5a)
        entrada.addEventListener("cancel", () => resolve(null));
        entrada.addEventListener("change", () => escolhaDeArquivos(Array.from(entrada.files ?? [])).then(resolve, reject));
        entrada.click();
      }),
  };
}

/** O tipo de um .docx, para o navegador. */
const TIPO_DO_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Na prévia no navegador: o arquivo vai para os downloads. */
function baixar(nomeSugerido: string, bytes: Uint8Array, tipo: string): string {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeSugerido;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return `Downloads/${nomeSugerido}`;
}

/** As cópias dos trabalhos convertidos na prévia (R0c-4): uma chave que não começa com a dos trabalhos. */
const CHAVE_DAS_COPIAS = "apud:copia-de-seguranca:";

export function armazenamentoDoNavegador(): Armazenamento {
  const pasta = pastaNoNavegador(CHAVE, ".apud", "Trabalho sem título", true);
  return {
    ...pasta,
    // Como no programa, a lista não leva o texto (o tamanho, aqui, é o número de letras).
    listar: async () => (await pasta.listar()).map((a) => ({ arquivo: a.arquivo, modificado: a.modificado, tamanho: a.conteudo?.length ?? 0 })),
    // A cópia é o texto do arquivo, sem a data que a prévia guarda junto.
    guardarCopia: async (arquivo, versao) => {
      const conteudo = await pasta.ler(arquivo);
      const copia = `${arquivo.replace(/\.apud$/, "")} (versão ${versao}).apud`;
      if (localStorage.getItem(CHAVE_DAS_COPIAS + copia) === null) localStorage.setItem(CHAVE_DAS_COPIAS + copia, conteudo);
      return copia;
    },
    // Na prévia no navegador, a cópia vai para os downloads.
    salvarCopiaEm: async (nomeSugerido, conteudo) => baixar(nomeSugerido, new TextEncoder().encode(conteudo), "application/octet-stream"),
    mostrarPasta: async () => {},
    fontesDoComputador: async () => [],
    // Na prévia no navegador, o arquivo exportado vai para os downloads.
    exportarPdf: async (nomeSugerido, pdf) => baixar(nomeSugerido, pdf, "application/pdf"),
    exportarDocx: async (nomeSugerido, docx) => baixar(nomeSugerido, docx, TIPO_DO_DOCX),
    exportarMarkdown: async (nomeSugerido, pacote) => {
      if (pacote.tipo === "md") return baixar(nomeSugerido, pacote.bytes, "text/markdown");
      if (pacote.tipo === "zip") return baixar(nomeSugerido, pacote.bytes, "application/zip");
      // O navegador não grava uma pasta: os arquivos vão num .zip, como no outro jeito.
      const base = nomeSugerido.replace(/\.md$/i, "");
      const zip = zipSync(Object.fromEntries(pacote.arquivos.map((a) => [`${base}/${a.caminho}`, a.dados])));
      return baixar(`${base}.zip`, zip, "application/zip");
    },
    abrirExportado: async () => {},
    mostrarArquivo: async () => {},
  };
}

export const armazenamento: Armazenamento = rodandoNoPrograma ? noPrograma : armazenamentoDoNavegador();

/** Os modelos da pessoa (4a-2): Documentos\Apud\Arquivos do Apud\Modelos no programa, a memória do navegador na prévia. */
export const pastaDeModelos: PastaDeModelos = rodandoNoPrograma ? modelosNoPrograma : modelosDoNavegador();

/** A biblioteca de referências da pessoa (5e): Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca no programa, a memória do navegador na prévia. */
export const guardaDaBiblioteca: GuardaDaBiblioteca = rodandoNoPrograma ? bibliotecaNoPrograma : bibliotecaDoNavegador();

/**
 * O que a tela Trabalhos guarda na subpasta do Apud (R6f): as prévias da primeira página e os dados das pastas (a cor
 * de cada uma). No programa, em Documentos\Apud\Arquivos do Apud (as prévias em "Prévias", com o caminho do trabalho;
 * os dados em "Pastas.json"); na prévia no navegador, na memória da página (as prévias) e do navegador (os dados).
 */
export interface GuardaDaTelaTrabalhos {
  /** As prévias guardadas, com quando cada uma foi feita (em ms): a tela refaz as que faltam ou ficaram velhas. */
  previasFeitas(): Promise<Array<{ arquivo: string; feitaEm: number }>>;
  /** A imagem PNG da prévia de um trabalho, ou nulo quando ele ainda não tem uma. */
  lerPrevia(arquivo: string): Promise<Uint8Array | null>;
  guardarPrevia(arquivo: string, png: Uint8Array): Promise<void>;
  /** O trabalho mudou de nome ou de pasta no Apud: a prévia vai junto. */
  moverPrevia(de: string, para: string): Promise<void>;
  /** A pasta mudou de nome no Apud: as prévias dela vão junto. */
  moverPreviasDaPasta(de: string, para: string): Promise<void>;
  /** O trabalho foi para a Lixeira: a prévia sai junto (R9a, W10). */
  apagarPrevia(arquivo: string): Promise<void>;
  /** A pasta foi apagada no Apud: a pasta das prévias dela sai junto (R9a, W10). */
  apagarPreviasDaPasta(pasta: string): Promise<void>;
  /** O texto dos dados das pastas, ou nulo quando ainda não existe. */
  lerDadosDasPastas(): Promise<string | null>;
  salvarDadosDasPastas(conteudo: string): Promise<void>;
}

const telaTrabalhosNoPrograma: GuardaDaTelaTrabalhos = {
  previasFeitas: () => chamar("listar_previas"),
  lerPrevia: async (arquivo) => {
    const bytes = new Uint8Array(await chamar<ArrayBuffer>("ler_previa", { arquivo }));
    return bytes.length ? bytes : null;
  },
  guardarPrevia: async (arquivo, png) => {
    try {
      await invoke("guardar_previa", png, { headers: { arquivo: encodeURIComponent(arquivo) } });
    } catch (e) {
      throw erro(e);
    }
  },
  moverPrevia: (de, para) => chamar("mover_previa", { de, para }),
  moverPreviasDaPasta: (de, para) => chamar("mover_previas_da_pasta", { de, para }),
  apagarPrevia: (arquivo) => chamar("apagar_previa", { arquivo }),
  apagarPreviasDaPasta: (pasta) => chamar("apagar_previas_da_pasta", { pasta }),
  lerDadosDasPastas: () => chamar<string | null>("ler_dados_das_pastas"),
  salvarDadosDasPastas: (conteudo) => chamar("salvar_dados_das_pastas", { conteudo }),
};

/** Os dados das pastas na prévia do navegador: uma chave que não começa com a dos trabalhos. */
const CHAVE_DOS_DADOS_DAS_PASTAS = "apud:dados-das-pastas-da-previa";

/** Na prévia no navegador: as prévias ficam na memória da página (somem ao recarregar), e os dados das pastas, no navegador. */
export function telaTrabalhosDoNavegador(): GuardaDaTelaTrabalhos {
  const previas = new Map<string, { png: Uint8Array; feitaEm: number }>();
  return {
    previasFeitas: async () => [...previas].map(([arquivo, p]) => ({ arquivo, feitaEm: p.feitaEm })),
    lerPrevia: async (arquivo) => previas.get(arquivo)?.png ?? null,
    guardarPrevia: async (arquivo, png) => {
      previas.set(arquivo, { png, feitaEm: Date.now() });
    },
    moverPrevia: async (de, para) => {
      const p = previas.get(de);
      if (!p || de === para) return;
      previas.set(para, p);
      previas.delete(de);
    },
    moverPreviasDaPasta: async (de, para) => {
      if (de === para || [...previas.keys()].some((a) => a.startsWith(`${para}/`))) return;
      for (const [a, p] of [...previas]) {
        if (!a.startsWith(`${de}/`)) continue;
        previas.set(`${para}/${a.slice(de.length + 1)}`, p);
        previas.delete(a);
      }
    },
    apagarPrevia: async (arquivo) => void previas.delete(arquivo),
    apagarPreviasDaPasta: async (pasta) => {
      for (const a of [...previas.keys()]) if (a.startsWith(`${pasta}/`)) previas.delete(a);
    },
    lerDadosDasPastas: async () => localStorage.getItem(CHAVE_DOS_DADOS_DAS_PASTAS),
    salvarDadosDasPastas: async (conteudo) => localStorage.setItem(CHAVE_DOS_DADOS_DAS_PASTAS, conteudo),
  };
}

export const guardaDaTelaTrabalhos: GuardaDaTelaTrabalhos = rodandoNoPrograma ? telaTrabalhosNoPrograma : telaTrabalhosDoNavegador();

// ---------------------------------------------------------------------------------------------------------------------
// As anotações e as etiquetas das obras (R15b): src/anotacoes. No programa, em Documentos\Apud\Arquivos do Apud\Anotações, com
// as cópias em Cópias de segurança\Anotações (src-tauri/arquivos/src/anotacoes.rs); na prévia, na memória do navegador.

/** Um arquivo da pasta das anotações: o texto, ou o motivo de não ter aberto. */
export interface ArquivoDeAnotacoes {
  arquivo: string;
  conteudo?: string;
  erro?: string;
}

/** O que muda junto: ou tudo, ou nada. */
export interface LoteDeAnotacoes {
  /** O dia de hoje no relógio da pessoa ("2026-12-23"): na primeira mudança do dia, o arquivo como estava ganha uma cópia. */
  dia: string;
  /** `versaoDeAntes`: a versão em que o arquivo está no disco, quando esta gravação o converte (uma cópia fica para sempre). */
  gravar: Array<{ arquivo: string; conteudo: string; versaoDeAntes?: number }>;
  /** As páginas que saem da pasta, com uma cópia. */
  tirar: string[];
  /** Uma importação (R15f): antes de mudar, cada arquivo ganha uma cópia de como está, mesmo se hoje já houver uma. */
  copiar?: boolean;
}

export interface GuardaDasAnotacoes {
  /** Todos os arquivos, cada um à parte. Quem nunca anotou não tem nenhum. */
  ler(): Promise<ArquivoDeAnotacoes[]>;
  gravar(lote: LoteDeAnotacoes): Promise<void>;
  /** Manda uma página para a Lixeira do Windows, com uma cópia de segurança antes. */
  mandarParaALixeira(arquivo: string, dia: string): Promise<void>;
}

const anotacoesNoPrograma: GuardaDasAnotacoes = {
  ler: () =>
    chamar<Array<{ arquivo: string; conteudo: string | null; erro: string | null }>>("ler_anotacoes").then((l) =>
      l.map((a) => ({ arquivo: a.arquivo, ...(a.conteudo !== null ? { conteudo: a.conteudo } : {}), ...(a.erro !== null ? { erro: a.erro } : {}) })),
    ),
  gravar: ({ dia, gravar, tirar, copiar = false }) => chamar("gravar_anotacoes", { dia, gravar, tirar, copiar }),
  mandarParaALixeira: (arquivo, dia) => chamar("apagar_anotacoes", { arquivo, dia }),
};

/** As anotações na prévia do navegador: uma chave que não começa com a dos trabalhos. */
const CHAVE_DAS_ANOTACOES = "apud:anotacoes-da-previa:";

export function anotacoesDoNavegador(): GuardaDasAnotacoes {
  return {
    ler: async () =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith(CHAVE_DAS_ANOTACOES))
        .map((k) => ({ arquivo: k.slice(CHAVE_DAS_ANOTACOES.length), conteudo: localStorage.getItem(k) ?? "" })),
    gravar: async ({ gravar, tirar }) => {
      for (const g of gravar) localStorage.setItem(CHAVE_DAS_ANOTACOES + g.arquivo, g.conteudo);
      for (const a of tirar) localStorage.removeItem(CHAVE_DAS_ANOTACOES + a);
    },
    mandarParaALixeira: async (arquivo) => localStorage.removeItem(CHAVE_DAS_ANOTACOES + arquivo),
  };
}

export const guardaDasAnotacoes: GuardaDasAnotacoes = rodandoNoPrograma ? anotacoesNoPrograma : anotacoesDoNavegador();

/**
 * "A partir de um arquivo…" (R2d-2, M-6): a janela de escolher o texto (e o que vai com ele: as imagens e o .bib). No programa,
 * a janela do sistema, com o título e o filtro que dizem o que ela faz; na prévia no navegador, a janela do navegador.
 */
export interface ArquivosDeFora {
  /** Os arquivos escolhidos, ou nulo se a pessoa cancelou. Lança o motivo se um não pôde ser lido. */
  escolher(): Promise<File[] | null>;
}

const deForaNoPrograma: ArquivosDeFora = {
  escolher: async () =>
    desempacotarArquivos(
      await chamar<ArrayBuffer>("escolher_arquivos_para_abrir", {
        titulo: TITULO_DA_JANELA_DE_ABRIR,
        filtro: FILTRO_DA_ESCOLHA_DE_TEXTO,
        // A lista dos formatos é só desta interface (trazer/texto/abrir.ts): o Rust recebe as extensões, sem o ponto.
        extensoes: EXTENSOES_DA_ESCOLHA_DE_TEXTO.split(",").map((e) => e.replace(/^\./, "")),
      }),
    ),
};

const escolherNoNavegador = (extensoes: string) =>
  new Promise<File[] | null>((resolve) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = extensoes;
    campo.multiple = true;
    campo.onchange = () => resolve(campo.files?.length ? Array.from(campo.files) : null);
    campo.oncancel = () => resolve(null);
    campo.click();
  });

const deForaNoNavegador: ArquivosDeFora = { escolher: () => escolherNoNavegador(EXTENSOES_DA_ESCOLHA_DE_TEXTO) };

export const arquivosDeFora: ArquivosDeFora = rodandoNoPrograma ? deForaNoPrograma : deForaNoNavegador;

/** As anotações que chegam de fora e as que saem todas num arquivo só (R15f). */
export interface ArquivosDeAnotacoes {
  /** Os arquivos escolhidos, ou nulo se a pessoa cancelou. Lança o motivo se um não pôde ser lido. `extensoes`: com o ponto. */
  escolher(extensoes: readonly string[]): Promise<File[] | null>;
  /** Pergunta onde salvar e grava. Devolve onde ficou, ou nulo se a pessoa cancelou. */
  exportarTudo(nomeSugerido: string, texto: string): Promise<string | null>;
}

const anotacoesDeForaNoPrograma: ArquivosDeAnotacoes = {
  escolher: async (extensoes) =>
    desempacotarArquivos(
      await chamar<ArrayBuffer>("escolher_arquivos_para_abrir", { titulo: "Importar anotações", filtro: "Anotações, Markdown e .zip", extensoes: extensoes.map((e) => e.replace(/^\./, "")) }),
    ),
  exportarTudo: async (nomeSugerido, texto) => {
    try {
      return await emAndamento(invoke<string | null>("exportar_todas_as_anotacoes", new TextEncoder().encode(texto), { headers: cabecalhosDaExportacao(nomeSugerido) }));
    } catch (e) {
      throw erro(e);
    }
  },
};

const anotacoesDeForaNoNavegador: ArquivosDeAnotacoes = {
  escolher: (extensoes) => escolherNoNavegador(extensoes.join(",")),
  exportarTudo: async (nomeSugerido, texto) => baixar(nomeSugerido, new TextEncoder().encode(texto), "application/json"),
};

export const arquivosDeAnotacoes: ArquivosDeAnotacoes = rodandoNoPrograma ? anotacoesDeForaNoPrograma : anotacoesDeForaNoNavegador;

/** Os arquivos de obras (5f-4b): as janelas do Windows no programa, o navegador na prévia. */
export const arquivosDeObras: ArquivosDeObras = rodandoNoPrograma ? obrasNoPrograma : obrasDoNavegador();

// ---------------------------------------------------------------------------------------------------------------------
// Trocar a pasta dos trabalhos (R6h, pendência 11): o "Trocar…" das Preferências. O programa leva tudo para a pasta nova
// (os trabalhos, as pastas e a subpasta "Arquivos do Apud"), conferindo cada cópia antes de tirar da antiga
// (src-tauri/arquivos/src/troca.rs). Só existe no programa instalado: na prévia do navegador não há pasta.

/** O que a troca vai fazer, para a janela dizer antes de começar. */
export interface TrocaDaPasta {
  antiga: string;
  nova: string;
  trabalhos: number;
  pastas: number;
  /** A subpasta "Arquivos do Apud" (a biblioteca e os modelos) vai junto. */
  arquivosDoApud: boolean;
  /** Os arquivos soltos que não são trabalhos (um PDF exportado): ficam na pasta antiga. */
  ficam: string[];
  /** Os nomes que já existem na pasta nova: com eles, a troca não começa. */
  conflitos: string[];
  /** Por que a pasta escolhida não serve. */
  recusa: string | null;
}

/** O arquivo da vez, para o carregando. */
export interface AndamentoDaTroca {
  /** Copiando e conferindo (false) ou tirando da pasta antiga (true). */
  tirando: boolean;
  arquivo: string;
  feitos: number;
  total: number;
}

export interface TrocaDaPastaDosTrabalhos {
  /** A janela do Windows para escolher a pasta; null se a pessoa cancelou. */
  escolher(): Promise<string | null>;
  /** O que a troca vai fazer (só lê). */
  conferir(nova: string): Promise<TrocaDaPasta>;
  /** Leva tudo e passa a usar a pasta nova. Devolve o que não saiu da antiga (a nova tem tudo). */
  trocar(nova: string, aoAndar: (a: AndamentoDaTroca) => void): Promise<string[]>;
}

/** O nome do aviso que o programa manda a cada arquivo (src-tauri/src/lib.rs, AVISO_DA_TROCA). */
export const AVISO_DA_TROCA = "apud://troca-da-pasta";

const trocaNoPrograma: TrocaDaPastaDosTrabalhos = {
  escolher: () => chamar("escolher_pasta_nova"),
  conferir: (nova) => chamar("conferir_pasta_nova", { nova }),
  trocar: async (nova, aoAndar) => {
    const { listen } = await import("@tauri-apps/api/event");
    const parar = await listen<AndamentoDaTroca>(AVISO_DA_TROCA, (e) => aoAndar(e.payload));
    try {
      return await emAndamento(chamar<string[]>("trocar_pasta_dos_trabalhos", { nova }));
    } finally {
      parar();
    }
  },
};

/** A troca da pasta, ou null na prévia do navegador (lá o "Trocar…" não aparece). */
export const trocaDaPasta: TrocaDaPastaDosTrabalhos | null = rodandoNoPrograma ? trocaNoPrograma : null;
