// Onde os trabalhos ficam guardados.
//
// - No programa de computador: arquivos .apud na pasta Documentos\Apud, pelos
//   comandos da parte "de dentro" (src-tauri), que gravam de forma segura.
// - Na prévia no navegador (npm run dev): na memória do próprio navegador,
//   só para testar a interface. Nada disso vai para o computador.

import { invoke } from "@tauri-apps/api/core";

export interface ArquivoNaPasta {
  arquivo: string;
  /** Última modificação do arquivo, em milissegundos. */
  modificado: number;
  conteudo?: string;
  erro?: string;
}

export interface Armazenamento {
  /** Onde ficam os trabalhos, para mostrar à pessoa. */
  pasta(): Promise<string>;
  listar(): Promise<ArquivoNaPasta[]>;
  ler(arquivo: string): Promise<string>;
  /** Cria um arquivo novo; devolve o nome do arquivo (pode ganhar "(2)"). */
  criar(nome: string, conteudo: string): Promise<string>;
  salvar(arquivo: string, conteudo: string): Promise<void>;
  /** Troca o nome do arquivo; devolve o nome novo. */
  renomear(arquivo: string, nome: string): Promise<string>;
  mostrarPasta(): Promise<void>;
  /** A Times New Roman e a Arial instaladas no computador, para o PDF usar as fontes de verdade. */
  fontesDoComputador(): Promise<Array<{ nome: string; dados: Uint8Array }>>;
  /** Pergunta onde salvar e grava o PDF. Devolve onde ficou, ou null se a pessoa cancelou. */
  exportarPdf(nomeSugerido: string, pdf: Uint8Array): Promise<string | null>;
  /** Abre o último PDF exportado no leitor de PDF do computador. */
  abrirPdfExportado(): Promise<void>;
}

/**
 * A pasta dos modelos da pessoa (parte 4a-2): no programa, os arquivos
 * .apudmodelo em Documentos\Apud\Modelos (escolha do Francisco, 01/12/2026);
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

const noPrograma: Armazenamento = {
  pasta: () => chamar("pasta_dos_trabalhos"),
  listar: () =>
    chamar<Array<{ arquivo: string; modificado: number; conteudo: string | null; erro: string | null }>>(
      "listar_trabalhos",
    ).then((l) => l.map((a) => ({ arquivo: a.arquivo, modificado: a.modificado, conteudo: a.conteudo ?? undefined, erro: a.erro ?? undefined }))),
  ler: (arquivo) => chamar("ler_trabalho", { arquivo }),
  criar: (nome, conteudo) => chamar("criar_trabalho", { nome, conteudo }),
  salvar: (arquivo, conteudo) => chamar("salvar_trabalho", { arquivo, conteudo }),
  renomear: (arquivo, nome) => chamar("renomear_trabalho", { arquivo, nome }),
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
  exportarPdf: async (nomeSugerido, pdf) => {
    try {
      return await invoke<string | null>("exportar_pdf", pdf, { headers: { nome: encodeURIComponent(nomeSugerido) } });
    } catch (e) {
      throw erro(e);
    }
  },
  abrirPdfExportado: () => chamar("abrir_pdf_exportado"),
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
};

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

/**
 * Uma pasta na memória do navegador (a prévia), com o mesmo jeito de escolher
 * nomes do programa, simplificado: a dos trabalhos (.apud) e, desde a 4a-2, a
 * dos modelos (.apudmodelo).
 */
function pastaNoNavegador(chave: string, extensao: string, semNome: string): PastaDeModelos {
  const nomeDeArquivo = (nome: string) => `${nomeSemCaracteresProibidos(nome) || semNome}${extensao}`;
  const nomeLivre = (desejado: string, ignorar?: string): string => {
    const ocupado = (n: string) => n !== ignorar && localStorage.getItem(chave + n) !== null;
    if (!ocupado(desejado)) return desejado;
    const base = desejado.slice(0, -extensao.length);
    for (let i = 2; ; i++) if (!ocupado(`${base} (${i})${extensao}`)) return `${base} (${i})${extensao}`;
  };
  const ler = (arquivo: string) => {
    const s = localStorage.getItem(chave + arquivo);
    if (s === null) throw new Error(`o arquivo ${arquivo} não está mais na pasta`);
    return JSON.parse(s) as { conteudo: string; modificado: number };
  };
  const gravar = (arquivo: string, conteudo: string) =>
    localStorage.setItem(chave + arquivo, JSON.stringify({ conteudo, modificado: Date.now() }));
  return {
    pasta: async () => "memória do navegador (prévia)",
    listar: async () =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith(chave))
        .map((k) => {
          const a = k.slice(chave.length);
          const { conteudo, modificado } = ler(a);
          return { arquivo: a, modificado, conteudo };
        })
        .sort((a, b) => b.modificado - a.modificado),
    ler: async (arquivo) => ler(arquivo).conteudo,
    criar: async (nome, conteudo) => {
      const a = nomeLivre(nomeDeArquivo(nome));
      gravar(a, conteudo);
      return a;
    },
    salvar: async (arquivo, conteudo) => {
      ler(arquivo);
      gravar(arquivo, conteudo);
    },
    renomear: async (arquivo, nome) => {
      const desejado = nomeDeArquivo(nome);
      if (desejado === arquivo) return arquivo;
      const novo = nomeLivre(desejado, arquivo);
      const { conteudo } = ler(arquivo);
      gravar(novo, conteudo);
      if (novo !== arquivo) localStorage.removeItem(chave + arquivo);
      return novo;
    },
    apagar: async (arquivo) => {
      ler(arquivo);
      localStorage.removeItem(chave + arquivo);
    },
  };
}

/** A pasta dos modelos da pessoa na prévia do navegador. */
export function modelosDoNavegador(): PastaDeModelos {
  return pastaNoNavegador(CHAVE_DOS_MODELOS, ".apudmodelo", "Modelo sem nome");
}

export function armazenamentoDoNavegador(): Armazenamento {
  return {
    ...pastaNoNavegador(CHAVE, ".apud", "Trabalho sem título"),
    mostrarPasta: async () => {},
    fontesDoComputador: async () => [],
    exportarPdf: async (nomeSugerido, pdf) => {
      // Na prévia no navegador, o PDF vai para os downloads.
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeSugerido;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return `Downloads/${nomeSugerido}`;
    },
    abrirPdfExportado: async () => {},
  };
}

export const armazenamento: Armazenamento = rodandoNoPrograma ? noPrograma : armazenamentoDoNavegador();

/** Os modelos da pessoa (4a-2): Documentos\Apud\Modelos no programa, a memória do navegador na prévia. */
export const pastaDeModelos: PastaDeModelos = rodandoNoPrograma ? modelosNoPrograma : modelosDoNavegador();
