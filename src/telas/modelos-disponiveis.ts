// Os modelos que a pessoa pode usar (parte 4b-1): os que vêm no Apud e os da
// pasta Documentos\Apud\Modelos, conferidos juntos. Uma loja só para o Painel,
// a galeria, o assistente e o trabalho: quem muda a pasta (salvar como modelo,
// duplicar, renomear, apagar) passa por aqui, e todos veem a lista nova.

import { useEffect, useState } from "react";
import { pastaDeModelos, type PastaDeModelos } from "../arquivos/armazenamento";
import { escreverArquivoDeModelo, renomearModelo } from "../modelos/arquivo-de-modelo";
import { modelosDoApud, textosDosModelos } from "../modelos/embutidos";
import type { Arquivo } from "../modelos/conferir";
import { conferirModelosDaPessoa, lerPastaDeModelos, modeloDaPessoaPeloCodigo, type ModeloDaPessoa } from "../modelos/da-pessoa";
import { duplicarModelo, quemDependeDe } from "../modelos/galeria";
import { importarModelo, type PlanoDeImportacao } from "../modelos/importar";
import type { Modelo, ModeloResolvido } from "../modelos/tipos";

export interface ModelosDisponiveis {
  /** Os que vêm no Apud: o Em branco e as normas. */
  doApud: ModeloResolvido[];
  /** Os da pessoa, na ordem da pasta (o mais recente primeiro), com os erros de cada um. */
  daPessoa: ModeloDaPessoa[];
  /** Os arquivos que nem puderam ser lidos (a galeria mostra). */
  ilegiveis: Array<{ arquivo: string; erro: string }>;
  /** Os textos dos arquivos da pasta (para a importação conferir, 4b-3). */
  arquivos: Arquivo[];
}

export class LojaDeModelos {
  private atual: ModelosDisponiveis | null = null;
  private leituras = 0;
  private pendente: Promise<ModelosDisponiveis> | null = null;
  private ouvintes = new Set<(m: ModelosDisponiveis) => void>();

  constructor(
    private pasta: PastaDeModelos,
    private textosDoApud: () => Arquivo[],
    private prontosDoApud: () => ModeloResolvido[],
  ) {}

  /** O que já foi lido (ou null, antes da primeira leitura). */
  agora(): ModelosDisponiveis | null {
    return this.atual;
  }

  /** Lê a pasta uma vez; as chamadas seguintes usam o que foi lido. */
  carregar(): Promise<ModelosDisponiveis> {
    if (this.atual) return Promise.resolve(this.atual);
    if (!this.pendente) this.pendente = this.recarregar().finally(() => (this.pendente = null));
    return this.pendente;
  }

  /** Lê a pasta de novo (depois de mudar um arquivo) e avisa quem ouve. */
  recarregar(): Promise<ModelosDisponiveis> {
    const vez = ++this.leituras;
    return (async () => {
      const { arquivos, ilegiveis } = await lerPastaDeModelos(this.pasta);
      const disponiveis: ModelosDisponiveis = {
        doApud: this.prontosDoApud(),
        daPessoa: conferirModelosDaPessoa(this.textosDoApud(), arquivos),
        ilegiveis,
        arquivos,
      };
      // Uma leitura mais velha que chega depois não passa por cima da nova.
      if (this.leituras === vez) {
        this.atual = disponiveis;
        for (const o of this.ouvintes) o(disponiveis);
      }
      return disponiveis;
    })();
  }

  ouvir(o: (m: ModelosDisponiveis) => void): () => void {
    this.ouvintes.add(o);
    return () => this.ouvintes.delete(o);
  }

  private async depoisDeGravar(codigo: string, arquivo: string): Promise<ModeloDaPessoa> {
    const lidos = (await this.recarregar()).daPessoa;
    const m = modeloDaPessoaPeloCodigo(lidos, codigo);
    if (m?.resolvido) return m;
    const problema = (m ?? lidos.find((x) => x.arquivo === arquivo))?.mensagens.find((x) => x.gravidade === "erro")?.texto;
    throw new Error(`O modelo foi gravado em ${arquivo}, mas não pode ser usado${problema ? `: ${problema}` : ""}.`);
  }

  /**
   * Confere o texto de um modelo junto com os da pasta, antes de gravar: um
   * modelo que a leitura recusaria não chega a ser gravado (o motivo vai na mensagem).
   */
  private async conferirAntes(texto: string, trocar?: string): Promise<void> {
    const { arquivos } = await this.carregar();
    const outros = arquivos.filter((a) => a.nome !== trocar);
    const r = conferirModelosDaPessoa(this.textosDoApud(), [...outros, { nome: "modelo novo.apudmodelo", conteudo: texto }]).at(-1);
    if (r?.resolvido) return;
    const problema = r?.mensagens.find((x) => x.gravidade === "erro")?.texto ?? "o modelo não pôde ser conferido";
    throw new Error(`Não consegui fazer o modelo: ${problema}. Nada foi gravado.`);
  }

  /** Grava um modelo novo na pasta (salvar como modelo, um modelo a partir de outro) e devolve ele conferido. */
  async criar(modelo: Modelo): Promise<ModeloDaPessoa> {
    const texto = escreverArquivoDeModelo(modelo);
    await this.conferirAntes(texto);
    const arquivo = await this.pasta.criar(modelo.identificacao.nome, texto);
    return this.depoisDeGravar(modelo.identificacao.id, arquivo);
  }

  /** Uma cópia com outro código e outro nome. */
  async duplicar(m: ModeloDaPessoa, nome: string): Promise<ModeloDaPessoa> {
    if (!m.modelo) throw new Error("este modelo não pôde ser lido");
    return this.criar(duplicarModelo(m.modelo, nome));
  }

  /**
   * Outro nome: o texto primeiro (o código fica, e os trabalhos e os modelos
   * de baixo continuam achando o modelo por ele), depois o nome do arquivo.
   */
  async renomear(m: ModeloDaPessoa, nome: string): Promise<ModeloDaPessoa> {
    if (!m.modelo) throw new Error("este modelo não pôde ser lido");
    const novo = renomearModelo(m.modelo, nome);
    const texto = escreverArquivoDeModelo(novo);
    await this.conferirAntes(texto, m.arquivo);
    await this.pasta.salvar(m.arquivo, texto);
    const arquivo = await this.pasta.renomear(m.arquivo, nome);
    return this.depoisDeGravar(novo.identificacao.id, arquivo);
  }

  /**
   * Grava uma revisão nova de um modelo da pessoa (o Editor de modelo, 4b-6a)
   * no mesmo arquivo. O texto é conferido antes: um modelo que a leitura
   * recusaria não é gravado, e o arquivo continua como estava.
   */
  async salvarRevisao(m: ModeloDaPessoa, novo: Modelo): Promise<ModeloDaPessoa> {
    const texto = escreverArquivoDeModelo(novo);
    await this.conferirAntes(texto, m.arquivo);
    await this.pasta.salvar(m.arquivo, texto);
    return this.depoisDeGravar(novo.identificacao.id, m.arquivo);
  }

  /**
   * Grava o que a conferência da importação planejou (4b-3): os modelos novos, as
   * cópias e as atualizações, cada um no próprio arquivo. A lista é lida de novo
   * no fim, com ou sem erro no meio (o que já entrou continua na pasta).
   */
  async importar(plano: PlanoDeImportacao): Promise<string[]> {
    try {
      return await importarModelo(plano, this.pasta);
    } finally {
      await this.recarregar();
    }
  }

  /** Apaga o arquivo. Recusa, explicando, se outro modelo da pessoa vem dele. */
  async apagar(m: ModeloDaPessoa): Promise<void> {
    const codigo = m.modelo?.identificacao.id;
    const dependem = codigo ? quemDependeDe(codigo, this.atual?.daPessoa ?? []) : [];
    if (dependem.length) throw new Error(mensagemDeQuemDepende(m.modelo!.identificacao.nome, dependem));
    await this.pasta.apagar(m.arquivo);
    await this.recarregar();
  }
}

/** A explicação de por que um modelo não pode ser apagado: outros vêm dele. */
export function mensagemDeQuemDepende(nome: string, dependem: string[]): string {
  const lista = dependem.length === 1 ? `o modelo “${dependem[0]}” vem` : `os modelos ${dependem.map((d) => `“${d}”`).join(", ")} vêm`;
  const um = dependem.length === 1;
  return `Não dá para apagar “${nome}”: ${lista} dele e ${um ? "deixaria" : "deixariam"} de funcionar. Apague primeiro ${um ? "esse modelo" : "esses modelos"}.`;
}

let loja: LojaDeModelos | null = null;

/** A loja do programa (a pasta Documentos\Apud\Modelos, ou a memória do navegador na prévia). */
export function lojaDeModelos(): LojaDeModelos {
  if (!loja) loja = new LojaDeModelos(pastaDeModelos, textosDosModelos, modelosDoApud);
  return loja;
}

/** Os modelos disponíveis, lidos na primeira vez e de novo quando a pasta muda (null enquanto lê). */
export function useModelos(): ModelosDisponiveis | null {
  const [m, setM] = useState(() => lojaDeModelos().agora());
  useEffect(() => {
    const l = lojaDeModelos();
    const parar = l.ouvir(setM);
    l.carregar().then(setM, () => {});
    return () => {
      parar();
    };
  }, []);
  return m;
}
