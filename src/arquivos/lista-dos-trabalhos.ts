// A lista dos trabalhos da pasta, para o Painel e para a gaveta da biblioteca (R0c-12, B-M2).
//
// Antes, cada atualização do Painel (abrir, mover um trabalho, renomear uma pasta, voltar de um trabalho) pedia ao
// Rust o texto inteiro de todos os trabalhos, com as imagens, e lia (convertia) cada um, só para mostrar o nome, o
// modelo e a data. Agora o Rust lista só o nome, a data e o tamanho de cada arquivo; a tela abre os que são novos ou
// mudaram (outra data ou outro tamanho) e, dos outros, usa o que já leu. Do que lê, guarda só o que a lista usa
// (o resumo), e não o texto nem as imagens.
//
// O que fica guardado vale enquanto o Apud está aberto. Abrir um trabalho lê o arquivo de novo, sempre.

import { elementosDaAbertura } from "../forma/abertura";
import { armazenamento, type ArquivoListado, type Armazenamento } from "./armazenamento";
import { lerArquivo, lerArquivoSemDerrubar, type Leitura, type Trabalho } from "./formato";

/** O que a lista mostra de um trabalho, e o que o selo "Modelo novo" e a biblioteca usam: sem o texto. */
export interface ResumoDoTrabalho {
  nome: string;
  /** A cópia do modelo e as escolhas do trabalho: o selo "Modelo novo" (4b-3) compara a cópia com o modelo de agora. */
  modelo: Trabalho["modelo"];
  ajustes: Trabalho["ajustes"];
  criadoEm: string;
  modificadoEm: string;
  /** As obras do trabalho: a biblioteca as lê (a primeira abertura com a biblioteca e a gaveta, 5e). */
  referencias: Trabalho["documento"]["referencias"];
  /** O tipo do trabalho e se as obras estão travadas: a lista da tela Trabalhos os mostra (R6f). */
  tipo: Trabalho["documento"]["dados"]["tipo"];
  obrasTravadas: boolean;
  /** A primeira folha é uma capa montada pelo programa: a miniatura sobe mais (R21). Um PDF pronto no lugar dela não conta. */
  capa: boolean;
  /** O idioma do trabalho: a referência da Biblioteca segue a norma do trabalho mexido por último (R15g). */
  idioma?: string;
}

/** Um trabalho na lista: o resumo dele, ou o motivo de não abrir. */
export interface LinhaDoPainel {
  arquivo: string;
  modificado: number;
  trabalho?: ResumoDoTrabalho;
  erro?: string;
}

/** O resumo de um trabalho lido. */
export function resumoDoTrabalho(t: Trabalho): ResumoDoTrabalho {
  const primeiro = elementosDaAbertura(t.documento, t.modelo)[0];
  return {
    capa: primeiro?.tipo === "capa" && !primeiro.pdf,
    nome: t.nome,
    modelo: t.modelo,
    ajustes: t.ajustes,
    criadoEm: t.criadoEm,
    modificadoEm: t.modificadoEm,
    referencias: t.documento.referencias,
    idioma: t.documento.dados.idioma,
    tipo: t.documento.dados.tipo,
    obrasTravadas: !!t.documento.obrasTravadasEm,
  };
}

/** O que a lista precisa da pasta: a lista sem o texto e o texto de um arquivo. */
export type FonteDaLista = Pick<Armazenamento, "listar" | "ler">;

export class ListaDosTrabalhos {
  /** O que já foi lido, pelo nome do arquivo, com a data e o tamanho de quando foi lido. */
  private lidos = new Map<string, { modificado: number; tamanho: number; linha: LinhaDoPainel }>();

  constructor(
    private fonte: FonteDaLista,
    private ler: (texto: string) => Leitura = lerArquivo,
  ) {}

  /**
   * Os trabalhos da pasta, na ordem do Rust (o mais recente primeiro). Abre só o que é novo ou mudou desde a
   * última vez. Cada arquivo à parte: um que não abre fica na linha dele, com o motivo (R0c-4, B-D20). O arquivo
   * estragado não é aberto de novo enquanto não mudar; o que não deu para ler (preso por outro programa) é tentado
   * de novo na próxima vez. Sem a pasta, rejeita.
   */
  async linhas(): Promise<LinhaDoPainel[]> {
    const lista = await this.fonte.listar();
    const saida: LinhaDoPainel[] = [];
    for (const a of lista) {
      const ja = this.lidos.get(a.arquivo);
      if (ja && ja.modificado === a.modificado && ja.tamanho === a.tamanho) {
        saida.push(ja.linha);
        continue;
      }
      saida.push(await this.abrir(a));
    }
    const ficam = new Set(lista.map((a) => a.arquivo));
    for (const arquivo of [...this.lidos.keys()]) if (!ficam.has(arquivo)) this.lidos.delete(arquivo);
    return saida;
  }

  private async abrir(a: ArquivoListado): Promise<LinhaDoPainel> {
    let texto: string;
    try {
      texto = await this.fonte.ler(a.arquivo);
    } catch (e) {
      // Não fica guardado: na próxima lista, tenta de novo.
      this.lidos.delete(a.arquivo);
      return { arquivo: a.arquivo, modificado: a.modificado, erro: e instanceof Error ? e.message : String(e) };
    }
    const r = lerArquivoSemDerrubar(texto, this.ler);
    const linha: LinhaDoPainel = r.ok
      ? { arquivo: a.arquivo, modificado: a.modificado, trabalho: resumoDoTrabalho(r.trabalho) }
      : { arquivo: a.arquivo, modificado: a.modificado, erro: r.erro };
    this.lidos.set(a.arquivo, { modificado: a.modificado, tamanho: a.tamanho, linha });
    return linha;
  }
}

/** A lista dos trabalhos da pessoa, uma só enquanto o Apud está aberto: o Painel e a gaveta da biblioteca a usam. */
export const listaDosTrabalhos = new ListaDosTrabalhos(armazenamento);
