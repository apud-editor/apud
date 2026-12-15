// Os esqueletos que a pessoa pode escolher (etapa 16d): os sete que vêm no Apud e os dela, da pasta dos
// modelos (.apudesqueleto). Uma loja só para o "Novo trabalho" e para o "Esqueleto…" do editor: quem grava ou
// apaga um esqueleto passa por aqui, e os dois veem a lista nova (o mesmo jeito de telas/modelos-disponiveis.ts).

import { useEffect, useMemo, useState } from "react";
import { pastaDeEsqueletos, type PastaDeEsqueletos } from "../arquivos/armazenamento";
import { esqueletosDaPessoa, esqueletosDoApud } from "../esqueletos/disponiveis";
import { escreverEsqueleto, lerEsqueleto, type Esqueleto, type EsqueletoDisponivel } from "../esqueletos/esqueleto";

export interface EsqueletosDisponiveis {
  /** Os que vêm no Apud, na ordem. */
  doApud: EsqueletoDisponivel[];
  /** Os da pessoa, na ordem da pasta (o mais recente primeiro). */
  daPessoa: EsqueletoDisponivel[];
  /** Os arquivos da pasta que não deu para ler, com o motivo (a janela mostra: nada some em silêncio). */
  ilegiveis: Array<{ arquivo: string; erro: string }>;
}

/** O nome de um esqueleto repete o de outro? (sem diferença entre maiúsculas e minúsculas) Devolve o motivo, ou undefined. */
export function problemaDoNomeDoEsqueleto(nome: string, existentes: EsqueletosDisponiveis | null): string | undefined {
  const limpo = nome.replace(/\s+/g, " ").trim();
  if (!limpo) return "Escreva o nome do esqueleto.";
  const igual = [...(existentes?.doApud ?? []), ...(existentes?.daPessoa ?? [])].some((e) => e.esqueleto.nome.toLowerCase() === limpo.toLowerCase());
  return igual ? "Já existe um esqueleto com esse nome. Escolha outro." : undefined;
}

export class LojaDeEsqueletos {
  private atual: EsqueletosDisponiveis | null = null;
  private leituras = 0;
  private pendente: Promise<EsqueletosDisponiveis> | null = null;
  private ouvintes = new Set<(e: EsqueletosDisponiveis) => void>();

  constructor(
    private pasta: PastaDeEsqueletos,
    private prontosDoApud: () => EsqueletoDisponivel[],
  ) {}

  /** O que já foi lido (ou null, antes da primeira leitura). */
  agora(): EsqueletosDisponiveis | null {
    return this.atual;
  }

  /** Lê a pasta uma vez; as chamadas seguintes usam o que foi lido. */
  carregar(): Promise<EsqueletosDisponiveis> {
    if (this.atual) return Promise.resolve(this.atual);
    if (!this.pendente) this.pendente = this.recarregar().finally(() => (this.pendente = null));
    return this.pendente;
  }

  /** Lê a pasta de novo (depois de gravar ou apagar) e avisa quem ouve. */
  recarregar(): Promise<EsqueletosDisponiveis> {
    const vez = ++this.leituras;
    return (async () => {
      const { esqueletos, ilegiveis } = esqueletosDaPessoa(await this.pasta.listar());
      const disponiveis: EsqueletosDisponiveis = { doApud: this.prontosDoApud(), daPessoa: esqueletos, ilegiveis };
      // Uma leitura mais velha que chega depois não passa por cima da nova.
      if (this.leituras === vez) {
        this.atual = disponiveis;
        for (const o of this.ouvintes) o(disponiveis);
      }
      return disponiveis;
    })();
  }

  ouvir(o: (e: EsqueletosDisponiveis) => void): () => void {
    this.ouvintes.add(o);
    return () => this.ouvintes.delete(o);
  }

  /**
   * Grava um esqueleto novo na pasta ("Salvar como esqueleto"). O texto é lido de volta antes de gravar: um
   * esqueleto que a leitura recusaria não é gravado. Devolve o esqueleto como a pasta o guardou.
   */
  async criar(esqueleto: Esqueleto): Promise<EsqueletoDisponivel> {
    const texto = escreverEsqueleto(esqueleto, { daPessoa: true });
    const conferido = lerEsqueleto(texto);
    if (!conferido.ok) throw new Error(`Não consegui fazer o esqueleto: ${conferido.erros[0]} Nada foi gravado.`);
    const arquivo = await this.pasta.criar(esqueleto.nome, texto);
    const lidos = await this.recarregar();
    const guardado = lidos.daPessoa.find((e) => e.arquivo === arquivo);
    if (!guardado) throw new Error(`O esqueleto foi gravado em ${arquivo}, mas não pôde ser lido de volta.`);
    return guardado;
  }

  /** Apaga o arquivo de um esqueleto da pessoa (a tela confirma antes). */
  async apagar(e: EsqueletoDisponivel): Promise<void> {
    if (!e.daPessoa || !e.arquivo) throw new Error("Só dá para apagar os esqueletos que são seus.");
    try {
      await this.pasta.apagar(e.arquivo);
    } finally {
      await this.recarregar();
    }
  }
}

let loja: LojaDeEsqueletos | null = null;

/** A loja do programa (a pasta Documentos\Apud\Arquivos do Apud\Modelos, ou a memória do navegador na prévia). */
export function lojaDeEsqueletos(): LojaDeEsqueletos {
  if (!loja) loja = new LojaDeEsqueletos(pastaDeEsqueletos, esqueletosDoApud);
  return loja;
}

/** Os esqueletos disponíveis, lidos na primeira vez e de novo quando a pasta muda. Antes da leitura, só os do Apud. */
export function useEsqueletos(): EsqueletosDisponiveis {
  const [e, setE] = useState<EsqueletosDisponiveis | null>(() => lojaDeEsqueletos().agora());
  useEffect(() => {
    const l = lojaDeEsqueletos();
    const parar = l.ouvir(setE);
    l.carregar().then(setE, () => {});
    return () => {
      parar();
    };
  }, []);
  const soDoApud = useMemo(() => ({ doApud: esqueletosDoApud(), daPessoa: [], ilegiveis: [] }), []);
  return e ?? soDoApud;
}
