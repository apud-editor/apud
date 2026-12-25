import { useEffect, useMemo, useRef, useState } from "react";
import { novoIdDeReferencia, type Bloco, type Referencia } from "../documento/modelo";
import { trazerParaOTrabalho } from "../biblioteca/biblioteca";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { BotaoDeMenu, type ItemDoMenu } from "../pecas/Menu";
import { Vazio } from "../pecas/Vazio";
import ObrasDaGaveta from "./ObrasDaGaveta";
import type { MarcasDasObras } from "../referencias/marcas";
import type { DadoQueFalta } from "../referencias/faltam";
import type { ObraSemCitacao } from "../documento/modelo";
import { buscarReferencias, contarBlocosDaObra, contarCitacoes, NOME_DA_ORDEM_DA_GAVETA, NOME_NO_BOTAO_DA_ORDEM, ORDENS_DA_GAVETA, ordenarParaGaveta, type OrdemDaGaveta } from "../referencias/lista";
import { capituloDoLivro, type Formulario } from "../referencias/formulario";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "./ordem-da-gaveta";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import type { Consultador } from "../referencias/buscaDoi";
import { oQueFoiColado } from "../referencias/buscaIsbn";
import type { PedidoDeEndereco } from "../referencias/rede";
import BuscaDeObra, { type OrigemDaBuscaNaTela } from "./BuscaDeObra";
import FormularioDeReferencia from "./FormularioDeReferencia";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import { useBibliotecaDaPessoa } from "./use-biblioteca-da-pessoa";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import type { ArquivoEscolhido } from "../arquivos/armazenamento";
import { arquivosDeObras } from "../arquivos/armazenamento";
import { trazerParaALoja } from "../trazer/biblioteca";
import { escolhaDeArquivos, type EscolhaDeObras } from "../trazer/arquivos-soltos";
import type { PdfParaLer } from "../pdf/obra-do-pdf";
import TrazerObras, { type AoTrazer } from "./TrazerObras";
import TrazerPdfs from "./TrazerPdfs";
import { useBuscaInicial } from "./busca-inicial";
import { JanelaExportarObras } from "./LevarObras";
import { MARCA_DO_ESC } from "./foco-dos-paineis";
import { MARCA_DO_FECHAR, MARCA_DO_FOCO_DA_PECA } from "./foco-na-peca";
import { primeiraParada } from "../pecas/foco";
import { chaveDoRascunho, descartarORascunho, guardarORascunho, rascunhoDaObra, type RascunhoDaObra } from "./obras/rascunho-da-obra";
import { AVISO_DA_OBRA_NAO_SALVA } from "./obra-pela-metade";
import { avisar } from "../pecas/Aviso";

interface Props {
  referencias: Referencia[];
  /** As regras de escolha da norma atual (a gaveta só diz se há; quem mostra é a Configuração). */
  escolhas: EscolhaDoAutor[];
  nomeDaNorma: string;
  /** Lê o texto de agora, para contar quantas vezes cada fonte é citada. */
  lerBlocos: () => Bloco[];
  /**
   * O ano com a letra das obras que a têm ("2020a"; 5e-4), lido de novo com a contagem das citações.
   * Sem isto, a gaveta mostra só o ano.
   */
  lerAnosComLetra?: () => Record<string, string>;
  /** Avisa quando o texto muda (a contagem espera uma pausa). */
  mudancas: EventTarget;
  /** Fonte nova, ou a editada (o código é o mesmo). */
  aoSalvar: (r: Referencia) => void;
  aoApagar: (id: string) => void;
  /** As obras que entram na lista sem citação no texto (5d-2): "nas referências" e "consultada". */
  marcas?: MarcasDasObras;
  /** Marca a obra (ou tira a marca, com `null`). Sem isto, a gaveta não mostra as marcas. */
  aoMarcar?: (id: string, marca: ObraSemCitacao | null) => void;
  /** As obras citadas que ficam fora da lista de referências (5f-1a, tela na 5f-4b). */
  foraDaLista?: string[];
  /** Põe a obra citada fora da lista, ou de volta nela. Sem isto, a gaveta não mostra a marca. */
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** As escolhas do autor ficam nas Configurações: o botão leva até lá. */
  aoAbrirEscolhas: () => void;
  aoFechar: () => void;
  /** Quem consulta o Crossref. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** Quem pede o ISBN e o título. Só os testes trocam. */
  pedir?: PedidoDeEndereco;
  /**
   * O formulário que o "@" pede (5f-4c, "Conferir no formulário" de um DOI ou ISBN colado): abre preenchido, e
   * `aoSalvar` roda se a pessoa salvar (a citação entra no texto). Cancelar não faz nada.
   */
  pedidoDeFormulario?: PedidoDeFormulario | null;
  /** O pedido foi atendido: quem o fez o esquece. */
  aoAtenderOPedido?: () => void;
  /** "Citar" numa obra da lista (ou em várias, com "Selecionar"): a citação entra no texto, onde está o cursor (R6i, M-27). */
  aoCitar?: (obras: Referencia[]) => void;
  /** O estilo do trabalho para o formulário de fonte (5e-3): a referência pronta no pé e a faixa nos campos vazios. */
  estilo?: EstiloDoFormulario;
  /**
   * A biblioteca da pessoa (5e-2): a aba "Biblioteca", ao lado de "Neste trabalho". Sem isto
   * (o documento de exemplo do Editor de modelo), a gaveta não tem a aba.
   */
  biblioteca?: {
    loja: LojaDaBiblioteca;
    /** O arquivo do trabalho aberto, o nome dele e a data de criação (para o "usada em" e para saber quais obras ele já tem). */
    arquivo: string;
    nome: string;
    criadoEm: string;
    lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
    /** A obra da biblioteca entra neste trabalho. */
    aoTrazer: (obra: Referencia) => void;
    /** As obras trazidas de um arquivo (5f-4b) entram neste trabalho, todas de uma vez. */
    aoTrazerVarias: (obras: Referencia[]) => void;
    /** "Abrir a Biblioteca" (R3c, R6j): a tela Biblioteca, com "Voltar a “<o trabalho>”" no alto. Sem isto, abre a aba. */
    aoAbrirABiblioteca?: () => void;
  };
  /**
   * O rascunho da obra pela metade (R8b; pendência 43a): o formulário com algo escrito fica guardado em `lugar` (o
   * trabalho aberto) a cada mudança, e `aoMudar` diz qual é (a chave do rascunho, ou nada). `retomar` reabre o formulário
   * de um rascunho ("Continuar" do aviso "Obra não salva"). "Nova obra" e "Editar" também voltam com o rascunho. Sem
   * isto, fechar a coluna perde o que foi escrito, como antes.
   */
  rascunhos?: { lugar: string; aoMudar: (chave: string | null) => void; retomar?: { chave: string; n: number } | null };
  /**
   * Travar as obras (R3g-2; tela na R6j): o cadeado do alto da coluna trava ou destrava o trabalho inteiro, e o da obra
   * aberta, só ela. "Pôr na biblioteca" devolve a obra "só neste trabalho". Sem isto, não há cadeados.
   */
  /** Só as obras com "faltam dados" (R8f: o "Ver" da janela Exportar), até `aoMostrarTodas`. */
  soAsQueFaltam?: { aoMostrarTodas: () => void };
  /** "Ignorar os dados que faltam" no ⋯ da obra (R11b): grava a obra marcada, como o Salvar do formulário, e avisa. */
  aoIgnorarOQueFalta?: (obra: Referencia, faltam: DadoQueFalta[]) => void;
  /** "Anotações", no ⋯ da obra (R15d): abre a página dela na coluna Anotações. */
  aoAbrirAnotacoes?: (id: string) => void;
  trava?: {
    travado: boolean;
    aoTravarTudo: () => void;
    aoDestravarTudo: () => void;
    aoTravarObra: (id: string, travar: boolean) => void;
    aoPorNaBiblioteca: (id: string) => void;
  };
}

/**
 * O que o "@" pede à gaveta: o formulário de uma obra de fora preenchida (`base`, 5f-4c), ou de uma obra nova (`novo`,
 * 17e-B), com a busca pelo DOI no alto e o que foi digitado depois do "@" no campo do sobrenome. `aoSalvar` roda se a
 * pessoa salvar (a citação entra no texto); `aoCancelar`, se cancelar (o cursor volta ao texto).
 */
export type PedidoDeFormulario = { chave: number; aoSalvar: (obra: Referencia) => void; aoCancelar?: () => void } & (
  | { base: Referencia; origem?: OrigemDaBuscaNaTela; novo?: undefined }
  | { novo: { sobrenome: string; titulo?: string; ano?: string }; base?: undefined; origem?: undefined }
);

type AbaDaGaveta = "trabalho" | "biblioteca";

/** A gaveta lateral "Referências": as fontes do trabalho e as escolhas do autor. */
/** A lista deste trabalho é o painel da aba "Neste trabalho" quando a gaveta tem abas (M-77); sem abas, não há painel. */
function PainelDaAba({ comAbas, children }: { comAbas: boolean; children: React.ReactNode }) {
  // Sem as abas (sem a biblioteca), o mesmo lugar, sem o papel de aba: o estilo da R6i vale igual (R6j, pendência 34c).
  if (!comAbas) return <div id="painel-da-gaveta-trabalho" data-painel-da-gaveta="">{children}</div>;
  return (
    <div id="painel-da-gaveta-trabalho" data-painel-da-gaveta="" role="tabpanel" aria-labelledby="aba-da-gaveta-trabalho">
      {children}
    </div>
  );
}

/** O formulário aberto na coluna: a obra (editada, ou achada pela busca), o que ele trazia ao abrir e o rascunho retomado. */
type FormularioNaColuna = {
  base?: Referencia;
  origemDaBusca?: OrigemDaBuscaNaTela;
  rascunho?: { formulario: Formulario; titulo: string };
  novo?: { sobrenome: string; titulo?: string; ano?: string };
  /** O que a pessoa tinha escrito (R8b): o formulário volta como estava. */
  retomado?: Formulario;
  /** A obra nova que começou preenchida, com o rascunho de "Nova obra" ainda guardado: o rascunho dela é outro (R17d). */
  aParte?: true;
};

/** O formulário que um rascunho reabre (R8b): a obra editada, ou a nova, com a faixa de onde vieram os dados (43b). */
function formularioDoRascunho(r: RascunhoDaObra, referencias: readonly Referencia[]): FormularioNaColuna | null {
  if (r.codigo) {
    const base = referencias.find((x) => x.id === r.codigo);
    return base ? { base, retomado: r.formulario } : null;
  }
  return {
    ...(r.achada ? { base: r.achada.referencia, origemDaBusca: r.achada.origem } : {}),
    ...(r.titulo ? { rascunho: { formulario: r.formulario, titulo: r.titulo } } : {}),
    ...(r.aParte ? { aParte: true as const } : {}),
    retomado: r.formulario,
  };
}

export default function Gaveta({ referencias, escolhas, nomeDaNorma, lerBlocos, lerAnosComLetra, mudancas, aoSalvar, aoApagar, marcas = {}, aoMarcar, foraDaLista = [], aoForaDaLista, aoAbrirEscolhas, aoFechar, consultar, pedir, estilo, pedidoDeFormulario, aoAtenderOPedido, aoCitar, biblioteca: daBiblioteca, trava, rascunhos, soAsQueFaltam, aoIgnorarOQueFalta, aoAbrirAnotacoes }: Props) {
  const [aba, setAba] = useState<AbaDaGaveta>("trabalho");
  const naBiblioteca = useBibliotecaDaPessoa(daBiblioteca?.loja);
  const [busca, setBusca] = useState("");
  /** A lista de obras da busca por título está aberta: ela ocupa o lugar das fontes cadastradas (5f-4c). */
  const [listaAberta, setListaAberta] = useState(false);
  /** `novo`: o formulário de obra nova que o "@" pediu (17e-B): com a busca pelo DOI no alto e o sobrenome escrito. */
  const [formulario, setFormulario] = useState<FormularioNaColuna | null>(null);
  // O rascunho da obra pela metade (R8b). A obra editada é a que já está neste trabalho; a achada pela busca é nova.
  const editada = (f: FormularioNaColuna) => (f.base && referencias.some((r) => r.id === f.base!.id) ? f.base.id : undefined);
  const chaveDe = (f: FormularioNaColuna) => (rascunhos ? chaveDoRascunho(rascunhos.lugar, editada(f), f.aParte) : null);
  /** O que se guarda de um formulário com algo escrito: o que estava escrito e o que ele precisa para voltar igual. */
  const rascunhoDe = (f: FormularioNaColuna, escrito: Formulario): RascunhoDaObra => {
    const codigo = editada(f);
    if (codigo) return { formulario: escrito, codigo };
    return { formulario: escrito, ...(f.base ? { achada: { referencia: f.base, origem: f.origemDaBusca } } : {}), ...(f.rascunho ? { titulo: f.rascunho.titulo } : {}), ...(f.aParte ? { aParte: true as const } : {}) };
  };
  /** A obra achada na busca, a pedida pelo "@" e o capítulo de um livro começam preenchidos: não tocam no rascunho de "Nova obra" (R17d). */
  const semTocarNoRascunho = (f: FormularioNaColuna): FormularioNaColuna => {
    const chave = chaveDe(f);
    return chave && !editada(f) && rascunhoDaObra(chave) ? { ...f, aParte: true } : f;
  };
  const aoMudarRascunhos = useRef(rascunhos?.aoMudar);
  aoMudarRascunhos.current = rascunhos?.aoMudar;
  /** "Nova obra" e "Editar" (R8b): o formulário volta com o rascunho, se há um. */
  const abrirFormulario = (f: FormularioNaColuna) => {
    if (!editada(f) && (f.base || f.rascunho || f.novo)) return setFormulario(semTocarNoRascunho(f));
    const chave = chaveDe(f);
    const aParte = editada(f) ? null : chaveDe({ aParte: true });
    const r = (chave && rascunhoDaObra(chave)) || (aParte && rascunhoDaObra(aParte)) || undefined;
    setFormulario((r && formularioDoRascunho(r, referencias)) || f);
  };
  /** Cancelar ou salvar: o rascunho sai. */
  const descartarORascunhoDe = (f: FormularioNaColuna) => {
    const chave = chaveDe(f);
    if (chave) descartarORascunho(chave);
    escritoAgora.current = null;
    aoMudarRascunhos.current?.(null);
  };
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
    const [citacoes, setCitacoes] = useState(() => contarCitacoes(lerBlocos()));
  const [nosBlocos, setNosBlocos] = useState(() => contarBlocosDaObra(lerBlocos()));
  /** O arquivo de obras escolhido para trazer (5f-4b), ou nada. */
  const [trazendo, setTrazendo] = useState<ArquivoEscolhido | null>(null);
  /** Os PDFs escolhidos ou soltos para o Apud achar a obra de cada um (5f-5a), ou nada. */
  const [pdfs, setPdfs] = useState<PdfParaLer[] | null>(null);
  /** A busca que um PDF deixou pronta no campo de buscar (5f-5a). */
  const { deixarPronta, paraABusca } = useBuscaInicial();
  /** A última frase de "levei" ou do que deu errado ao escolher o arquivo (5f-4b). */
  const [avisoDeObras, setAvisoDeObras] = useState<{ tipo: "feito" | "erro"; texto: string } | null>(null);
  const [anos, setAnos] = useState<Record<string, string>>(() => lerAnosComLetra?.() ?? {});

  /** Para onde o foco volta quando o formulário fecha (R8a, linha 13): o "Editar" da obra (o código dela) ou o "Nova obra". */
  const voltarA = useRef<{ obra: string } | "nova" | null>(null);
  /** A obra que acabou de ser salva: a lista rola até ela, e ela abre (R14c). */
  const [recemSalva, setRecemSalva] = useState<string | null>(null);
  /** Abre o formulário e lembra de onde veio, para o foco voltar lá quando ele fechar. */
  const abrirOFormulario = (f: NonNullable<typeof formulario>, volta: { obra: string } | "nova" | null) => {
    voltarA.current = volta;
    setRecemSalva(null);
    abrirFormulario(f);
  };
  /** O formulário aberto tem algo escrito (a chave do rascunho), ou nada (R8b, via `aoMudarFormulario`). */
  const escritoAgora = useRef<string | null>(null);
  /**
   * "Cancelar": fecha o formulário e descarta o rascunho. O foco volta para onde estava: o "Editar" da obra, ou o
   * "Nova obra" (ver o efeito mais abaixo).
   */
  const fecharOFormulario = () => {
    if (formulario) descartarORascunhoDe(formulario);
    escritoAgora.current = null;
    aoSalvarDoPedido.current = null;
    const aoCancelar = aoCancelarDoPedido.current;
    aoCancelarDoPedido.current = null;
    setFormulario(null);
    aoCancelar?.();
  };

  // O "@" pediu o formulário de uma obra de fora: abre na aba do trabalho, preenchido (5f-4c).
  const aoSalvarDoPedido = useRef<((obra: Referencia) => void) | null>(null);
  const aoCancelarDoPedido = useRef<(() => void) | null>(null);
  const ultimoPedido = useRef<number | null>(null);
  const aoAtender = useRef(aoAtenderOPedido);
  aoAtender.current = aoAtenderOPedido;
  useEffect(() => {
    if (!pedidoDeFormulario || ultimoPedido.current === pedidoDeFormulario.chave) return;
    ultimoPedido.current = pedidoDeFormulario.chave;
    // Atendido, o pedido sai: a coluna fechada e aberta de novo abriria outra vez nesta obra (R17d).
    aoAtender.current?.();
    aoSalvarDoPedido.current = pedidoDeFormulario.aoSalvar;
    aoCancelarDoPedido.current = pedidoDeFormulario.aoCancelar ?? null;
    setAba("trabalho");
    setTrazendo(null);
    setPdfs(null);
    voltarA.current = null;
    setFormulario(semTocarNoRascunho(pedidoDeFormulario.novo ? { novo: pedidoDeFormulario.novo } : { base: pedidoDeFormulario.base, origemDaBusca: pedidoDeFormulario.origem }));
  }, [pedidoDeFormulario]);

  // "Continuar", no aviso "Obra não salva" (R8b): a coluna abre no formulário do rascunho, como estava.
  const ultimoRetomar = useRef<number | null>(null);
  useEffect(() => {
    const pedido = rascunhos?.retomar;
    if (!pedido || ultimoRetomar.current === pedido.n) return;
    ultimoRetomar.current = pedido.n;
    const r = rascunhoDaObra(pedido.chave);
    const f = r && formularioDoRascunho(r, referencias);
    if (!f) return;
    aoSalvarDoPedido.current = null;
    aoCancelarDoPedido.current = null;
    setAba("trabalho");
    setTrazendo(null);
    setPdfs(null);
    setFormulario(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rascunhos?.retomar]);

  // A contagem de citações (e as letras do ano, que dependem delas) acompanha o texto, depois de uma pausa.
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => {
        setCitacoes(contarCitacoes(lerBlocos()));
        setNosBlocos(contarBlocosDaObra(lerBlocos()));
        if (lerAnosComLetra) setAnos(lerAnosComLetra());
      }, 400);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, lerAnosComLetra, mudancas]);

  // Uma obra salva, apagada ou trazida da biblioteca pode mudar as letras (uma segunda obra de Silva, 2020).
  useEffect(() => {
    if (lerAnosComLetra) setAnos(lerAnosComLetra());
  }, [referencias, lerAnosComLetra]);

  // O formulário (novo, editar, "+ Capítulo") abre do começo, e não na altura em que a lista estava rolada.
  const gaveta = useRef<HTMLElement>(null);
  const comFormulario = !!formulario;
  useEffect(() => {
    if (gaveta.current) gaveta.current.scrollTop = 0;
  }, [comFormulario]);

  // O foco (R8a, linha 13): o formulário abre com o foco no primeiro campo (o do "@" já se leva ao sobrenome ou aos prenomes); ao fechar,
  // o foco volta ao "Editar" da obra (que abre de novo) ou ao "Nova obra". Antes, o foco caía no corpo da página.
  useEffect(() => {
    if (formulario) {
      if (!formulario.novo) primeiraParada(gaveta.current?.querySelector<HTMLElement>(".form-ref"))?.focus();
      return;
    }
    const volta = voltarA.current;
    voltarA.current = null;
    if (!volta) return;
    const alvo = volta === "nova" ? gaveta.current?.querySelector<HTMLElement>("[data-nova-obra]") : gaveta.current?.querySelector<HTMLElement>("[data-editar-da-obra]");
    (alvo ?? gaveta.current?.querySelector<HTMLElement>(`[${MARCA_DO_FOCO_DA_PECA}]`))?.focus();
  }, [formulario]);
  // O Esc fecha o formulário (e não a coluna, que só fecha com o Esc na lista) e devolve o foco. Quem já tratou o Esc (um menu, uma janela) o marca.
  // Com algo escrito, o Esc segue a regra da janela da Biblioteca e do ✕ da coluna (R8b): fecha o formulário, guarda o rascunho
  // e avisa "Obra não salva", com "Continuar" (que reabre o formulário como estava). Sem nada escrito, é o "Cancelar".
  const fecharComEsc = () => {
    const chave = escritoAgora.current;
    if (!formulario || !chave || !rascunhoDaObra(chave)) {
      fecharOFormulario();
      return;
    }
    escritoAgora.current = null;
    // A coluna continua aberta: o aviso de fechar a coluna não deve repetir este.
    aoMudarRascunhos.current?.(null);
    aoSalvarDoPedido.current = null;
    const aoCancelar = aoCancelarDoPedido.current;
    aoCancelarDoPedido.current = null;
    setFormulario(null);
    avisar({
      texto: AVISO_DA_OBRA_NAO_SALVA,
      acoes: [
        {
          rotulo: "Continuar",
          aoClicar: () => {
            const r = rascunhoDaObra(chave);
            const f = r && formularioDoRascunho(r, referencias);
            if (f) setFormulario(f);
          },
        },
      ],
    });
    aoCancelar?.();
  };
  const fecharOFormularioRef = useRef(fecharComEsc);
  fecharOFormularioRef.current = fecharComEsc;
  useEffect(() => {
    if (!formulario) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented || !gaveta.current?.contains(ev.target as Node)) return;
      ev.preventDefault();
      fecharOFormularioRef.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [formulario]);

  /** O que a pessoa trouxe (a janela "Abrir" ou o arrastar): um arquivo de obras ou PDFs (5f-5a). */
  const abrirEscolha = (escolha: EscolhaDeObras) => {
    if (escolha.tipo === "arquivo") setTrazendo(escolha.arquivo);
    else setPdfs(escolha.pdfs);
  };

  /** A janela "Exportar obras", aberta pelo "⋯" ao lado de "Nova obra" (R8g, linha 74). */
  const [exportando, setExportando] = useState(false);

  /** "Importar…": a janela "Abrir" e, escolhido o arquivo (ou os PDFs), a janela "Importar obras". */
  const escolherObras = async () => {
    setAvisoDeObras(null);
    try {
      const escolha = await arquivosDeObras.escolher();
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };

  /** Soltar um arquivo de obras ou PDFs na gaveta (5f-4b, 5f-5a): vale o mesmo que escolhê-los. */
  const soltarObras = async (arquivos: File[]) => {
    if (formulario || trazendo || pdfs) return; // com o formulário ou a lista aberta, o arquivo não vale
    setAvisoDeObras(null);
    try {
      const escolha = await escolhaDeArquivos(arquivos);
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };

  const vistas = useMemo(() => ordenarParaGaveta(buscarReferencias(referencias, busca), ordem), [referencias, busca, ordem]);

  // "Selecionar" (R19c): o botão fica ao lado da busca, e o estado aqui; a lista só o obedece.
  const [selecionando, setSelecionando] = useState(false);
  // Se a lista tem o que escolher (o filtro "só as que faltam" é dela, e pode deixá-la vazia).
  const [haObras, setHaObras] = useState(true);

  // Como antes, "Selecionar" acaba quando a lista sai da tela: outra aba, o formulário, a busca sem resultado.
  const semLista = !!formulario || (!!daBiblioteca && aba === "biblioteca") || listaAberta || vistas.length === 0 || !haObras;
  useEffect(() => {
    if (semLista) setSelecionando(false);
  }, [semLista]);

  const buscaDeObra = (
    <BuscaDeObra
      {...paraABusca}
      referencias={referencias}
      consultar={consultar}
      pedir={pedir}
      biblioteca={
        daBiblioteca
          ? {
              biblioteca: naBiblioteca.biblioteca ?? null,
              aoUsar: (o) => daBiblioteca.aoTrazer(trazerParaOTrabalho(o, referencias, (existentes) => novoIdDeReferencia(existentes)).obra),
            }
          : undefined
      }
      aoAchar={(referencia, origemDaBusca) => abrirOFormulario({ base: referencia, origemDaBusca }, null)}
      aoEditarRepetida={(existente) => abrirOFormulario({ base: existente }, null)}
      aoMostrarLista={setListaAberta}
    />
  );
  /** O campo único da lista (polimento da R6m-2): filtra as obras deste trabalho e busca na internet. */
  const buscaDaLista = (
    <BuscaDeObra
      {...paraABusca}
      referencias={referencias}
      consultar={consultar}
      pedir={pedir}
      biblioteca={
        daBiblioteca
          ? {
              biblioteca: naBiblioteca.biblioteca ?? null,
              aoUsar: (o) => daBiblioteca.aoTrazer(trazerParaOTrabalho(o, referencias, (existentes) => novoIdDeReferencia(existentes)).obra),
            }
          : undefined
      }
      aoAchar={(referencia, origemDaBusca) => abrirOFormulario({ base: referencia, origemDaBusca }, null)}
      aoEditarRepetida={(existente) => abrirOFormulario({ base: existente }, null)}
      aoMostrarLista={setListaAberta}
      aoFiltrar={setBusca}
      textoInicial={busca}
      aoLado={
        aoCitar && vistas.length > 0 && haObras && !listaAberta ? (
          <BotaoDeIcone nome="Selecionar obras" data-dica="Selecionar" icone="selecionar" ligado={selecionando} onClick={() => setSelecionando((s) => !s)} />
        ) : null
      }
    />
  );
  const menuDaOrdem =
    referencias.length > 1 ? (
      <BotaoDeMenu
        texto={NOME_NO_BOTAO_DA_ORDEM[ordem]}
        nome="Ordem das obras"
        itens={() =>
          ORDENS_DA_GAVETA.map(
            (o): ItemDoMenu => ({
              tipo: "item",
              id: o,
              rotulo: NOME_DA_ORDEM_DA_GAVETA[o],
              marcado: o === ordem,
              aoEscolher: () => {
                setOrdem(o);
                gravarOrdemDaGaveta(o);
              },
            }),
          )
        }
      />
    ) : null;

  /** Os códigos que já existem (no trabalho e na biblioteca): o código de uma obra importada não repete nenhum. */
  const existentesDaImportacao = [...referencias.map((r) => r.id), ...(naBiblioteca.biblioteca?.obras.map((o) => o.codigo) ?? [])];
  /** Importar: a biblioteca sempre; o trabalho, quando a caixa "Usar neste trabalho" da janela está marcada. */
  const aoTrazer: AoTrazer = (obras, tambem, noTrabalho) => {
    if (!daBiblioteca) return null;
    const r = trazerParaALoja(daBiblioteca.loja, obras, tambem, noTrabalho ? referencias : undefined);
    if (!r) return null;
    if (r.noTrabalho.length) daBiblioteca.aoTrazerVarias(r.noTrabalho);
    return { entraram: r.entraram, ligadas: r.ligadas, jaEstavam: r.jaEstavam };
  };

  /** As escolhas do autor e o caminho para a Biblioteca: rolam com a lista. */
  const depoisDaLista = (
    <>
      <section className="ob-g-escolhas" aria-label="Escolhas do autor">
        {escolhas.length > 0 ? (
          <Botao altura={28} onClick={aoAbrirEscolhas} data-dica={`A ${nomeDaNorma} aceita mais de uma forma em alguns pontos das citações e da lista (prenomes, grifo, et al.).`}>
            Escolhas do autor…
          </Botao>
        ) : (
          <p className="ob-g-apoio">A {nomeDaNorma} não tem escolhas para o autor.</p>
        )}
      </section>

      {daBiblioteca && (
        <div className="ob-g-rodape">
          <Botao variante="quieto" altura={28} icone="biblioteca" onClick={() => (daBiblioteca.aoAbrirABiblioteca ? daBiblioteca.aoAbrirABiblioteca() : setAba("biblioteca"))}>
            Abrir a Biblioteca
          </Botao>
        </div>
      )}
    </>
  );

  return (
    <aside
      className="gaveta gaveta-referencias"
      // Com a lista, as abas, a busca e a ordem ficam paradas e só a lista rola (R14c); o formulário rola inteiro.
      data-lista={formulario ? undefined : ""}
      aria-label="Referências do trabalho"
      ref={gaveta}
      // O Esc fecha a gaveta enquanto ela mostra a lista; com um formulário ou uma importação aberta, o Esc não perde o que se escreveu (M-39).
      {...(!formulario && !trazendo && !pdfs ? { [MARCA_DO_ESC]: "" } : {})}
      {...(daBiblioteca
        ? {
            onDragOver: (ev: React.DragEvent) => ev.dataTransfer.types.includes("Files") && ev.preventDefault(),
            onDrop: (ev: React.DragEvent) => {
              const arquivos = Array.from(ev.dataTransfer.files);
              if (arquivos.length === 0) return;
              ev.preventDefault();
              void soltarObras(arquivos);
            },
          }
        : {})}
    >
      <div className="gaveta-topo">
        <span className="gaveta-titulo">Referências</span>
        <span className="ob-g-quantas">{referencias.length === 1 ? "1 obra" : `${referencias.length} obras`}</span>
        <span className="ob-g-resto" />
        {trava && referencias.some((r) => r.biblioteca && !r.biblioteca.soNesteTrabalho) ? (
          <BotaoDeIcone
            nome={trava.travado ? "Destravar as obras deste trabalho…" : "Travar as obras deste trabalho"}
            icone={trava.travado ? "travado" : "destravado"}
            altura={28}
            ligado={trava.travado}
            onClick={trava.travado ? trava.aoDestravarTudo : trava.aoTravarTudo}
          />
        ) : null}
        <BotaoDeIcone nome="Fechar as Referências" icone="fechar" altura={28} {...{ [MARCA_DO_FECHAR]: "" }} onClick={aoFechar} />
      </div>

      {daBiblioteca && !formulario && (
        <div className="ob-abas" role="tablist" aria-label="Onde procurar as obras">
          {(
            [
              ["trabalho", "Neste trabalho"],
              ["biblioteca", "Biblioteca"],
            ] as const
          ).map(([id, rotulo], i, todas) => (
            <button
              key={id}
              id={`aba-da-gaveta-${id}`}
              type="button"
              role="tab"
              aria-selected={aba === id}
              // Só a aba escolhida aponta para o painel: o da outra não existe na página (M-77, R6a).
              aria-controls={aba === id ? `painel-da-gaveta-${id}` : undefined}
              tabIndex={aba === id ? 0 : -1}
              className="ob-aba"
              data-aberta={aba === id ? "" : undefined}
              onClick={() => setAba(id)}
              onKeyDown={(ev) => {
                // As setas passam de uma aba para a outra, como nas Configurações.
                if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
                ev.preventDefault();
                const [proxima] = todas[(i + (ev.key === "ArrowRight" ? 1 : todas.length - 1)) % todas.length];
                setAba(proxima);
                document.getElementById(`aba-da-gaveta-${proxima}`)?.focus();
              }}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}
      {naBiblioteca.erroAoGravar && !formulario && (
        <p className="erro-doi" role="status">
          {naBiblioteca.erroAoGravar.charAt(0).toUpperCase() + naBiblioteca.erroAoGravar.slice(1)}. O programa tenta de novo na próxima mudança.
        </p>
      )}

      {daBiblioteca && aba === "biblioteca" && !formulario ? (
        <div id="painel-da-gaveta-biblioteca" data-painel-da-gaveta="" role="tabpanel" aria-labelledby="aba-da-gaveta-biblioteca">
          <BibliotecaNaGaveta
            loja={daBiblioteca.loja}
            estado={naBiblioteca.estado}
            biblioteca={naBiblioteca.biblioteca}
            aberto={{ arquivo: daBiblioteca.arquivo, nome: daBiblioteca.nome, criadoEm: daBiblioteca.criadoEm, referencias }}
            lerTrabalhos={daBiblioteca.lerTrabalhos}
            aoTrazer={daBiblioteca.aoTrazerVarias}
          />
        </div>
      ) : formulario ? (
        <>
        {/* O formulário que o "@" pediu (17e-B): a busca pelo DOI no alto, e o formulário de obra nova embaixo. */}
        {formulario.novo && buscaDeObra}
        {!(formulario.novo && listaAberta) && (
        <FormularioDeReferencia
          key={`${formulario.base ? `base-${formulario.base.id}` : formulario.novo ? "novo-do-arroba" : "novo"}${formulario.retomado ? "-retomado" : ""}`}
          comecarCom={formulario.novo}
          base={formulario.base}
          origemDaBusca={formulario.origemDaBusca}
          rascunho={formulario.rascunho}
          retomado={formulario.retomado}
          aoMudarFormulario={(escrito, mudou) => {
            const chave = chaveDe(formulario);
            if (!chave) return;
            escritoAgora.current = mudou ? chave : null;
            if (mudou) {
              guardarORascunho(chave, rascunhoDe(formulario, escrito));
              aoMudarRascunhos.current?.(chave);
              return;
            }
            // Desfeito tudo o que se escreveu: o rascunho retomado sai; o de outro formulário fica onde estava.
            if (formulario.retomado) descartarORascunho(chave);
            aoMudarRascunhos.current?.(null);
          }}
          existentes={referencias.map((r) => r.id)}
          outras={referencias}
          estilo={estilo}
          travada={!!formulario.base?.biblioteca && !formulario.base.biblioteca.soNesteTrabalho && (!!formulario.base.biblioteca.travada || !!trava?.travado)}
          {...(aoMarcar && formulario.base && (citacoes.get(formulario.base.id) ?? 0) === 0 ? { marca: marcas[formulario.base.id] ?? null, aoMarcar: (m: ObraSemCitacao | null) => aoMarcar(formulario.base!.id, m) } : {})}
          {...(aoForaDaLista && formulario.base && (citacoes.get(formulario.base.id) ?? 0) > 0 ? { foraDaLista: foraDaLista.includes(formulario.base.id), aoForaDaLista: (f: boolean) => aoForaDaLista(formulario.base!.id, f) } : {})}
          aoSalvar={(r) => {
            descartarORascunhoDe(formulario);
            aoSalvar(r);
            // Uma busca ou o filtro "só as que faltam" esconderiam a obra salva: eles se limpam.
            if (!buscarReferencias([r], busca).length) setBusca("");
            soAsQueFaltam?.aoMostrarTodas();
            setRecemSalva(r.id);
            // A obra do "@" foi salva: a citação entra no texto (5f-4c).
            const depois = aoSalvarDoPedido.current;
            aoSalvarDoPedido.current = null;
            aoCancelarDoPedido.current = null;
            setFormulario(null);
            depois?.(r);
          }}
          aoCancelar={fecharOFormulario}
        />
        )}
        </>
      ) : (
        // Com as abas, a lista deste trabalho é o painel da aba "Neste trabalho" (M-77).
        <PainelDaAba comAbas={!!daBiblioteca}>
          {buscaDaLista}

          {!listaAberta && (
          <>
          {/* Uma ação principal ("Nova obra") e as duas do arquivo, discretas, numa linha só (polimento da R6m-2). */}
          <div className="ob-g-acoes">
            <Botao altura={28} icone="novo" data-nova-obra="" onClick={() => abrirOFormulario({}, "nova")}>
              Nova obra
            </Botao>
            {/* "Importar…" e "Exportar…" vão para o "⋯" ao lado: a coluna fica com uma fileira de controles a menos (R8g, linha 74). */}
            {daBiblioteca && (
              <BotaoDeMenu
                nome="Importar e exportar obras"
                icone="mais"
                itens={[
                  { tipo: "item", id: "importar", rotulo: "Importar…", icone: "importar", dica: "Importar obras do Zotero, do Mendeley ou de outro programa", aoEscolher: () => void escolherObras() },
                  {
                    tipo: "item",
                    id: "exportar",
                    rotulo: "Exportar…",
                    icone: "exportar",
                    dica: referencias.length === 0 ? "Ainda não há obras para exportar" : "Exportar as obras para o Zotero, o Mendeley ou outro programa",
                    ...(referencias.length === 0 ? { desativado: true } : {}),
                    aoEscolher: () => setExportando(true),
                  },
                ]}
              />
            )}
            {vistas.length > 0 && menuDaOrdem ? <span className="ob-g-ordem">{menuDaOrdem}</span> : null}
          </div>
          {exportando && daBiblioteca ? (
            <JanelaExportarObras grupos={[{ id: "todas", rotulo: "", obras: referencias }]} nomeDoArquivo={daBiblioteca.nome || "Obras do trabalho"} levar={arquivosDeObras.levar} aoFechar={() => setExportando(false)} />
          ) : null}
          {avisoDeObras && (
            <p className={avisoDeObras.tipo === "erro" ? "erro-doi" : "ob-g-apoio"} role="status">
              {avisoDeObras.texto}
            </p>
          )}

          {referencias.length === 0 || vistas.length === 0 ? (
            <div className="ob-g-rolagem">
              {referencias.length === 0 ? (
                <Vazio titulo="Nenhuma obra ainda" tamanho={64} nivel={3}>
                  Use “Nova obra” para cadastrar a primeira.
                </Vazio>
              ) : (
                // Um DOI, ISBN ou endereço não é para filtrar: a linha de buscar na internet já diz o que fazer com ele.
                oQueFoiColado(busca).tipo === "texto" && <p className="ob-g-apoio">Nenhuma obra deste trabalho tem esse texto.</p>
              )}
              {depoisDaLista}
            </div>
          ) : (
            <ObrasDaGaveta
              obras={vistas}
              selecionando={selecionando}
              aoMudarSelecao={setSelecionando}
              aoSaberSeHaObras={setHaObras}
              anos={anos}
              citacoes={citacoes}
              nosBlocos={nosBlocos}
              marcas={marcas}
              foraDaLista={foraDaLista}
              estilo={estilo}
              {...(aoCitar ? { aoCitar } : {})}
              aoEditar={(r) => abrirOFormulario({ base: r }, { obra: r.id })}
              depois={depoisDaLista}
              abertaInicial={recemSalva ?? (typeof voltarA.current === "object" && voltarA.current ? voltarA.current.obra : null)}
              aoNovoCapitulo={(r) => abrirOFormulario({ rascunho: { formulario: capituloDoLivro(r), titulo: "Novo capítulo deste livro" } }, { obra: r.id })}
              {...(aoMarcar ? { aoMarcar } : {})}
              {...(aoForaDaLista ? { aoForaDaLista } : {})}
              aoApagar={aoApagar}
              {...(soAsQueFaltam ? { soAsQueFaltam } : {})}
              {...(aoIgnorarOQueFalta ? { aoIgnorarOQueFalta } : {})}
              {...(aoAbrirAnotacoes ? { aoAbrirAnotacoes } : {})}
              {...(trava ? { aoTravar: trava.aoTravarObra, trabalhoTravado: trava.travado, aoPorNaBiblioteca: trava.aoPorNaBiblioteca } : {})}
            />
          )}

          </>
          )}
        </PainelDaAba>
      )}
      {daBiblioteca && pdfs ? (
        <TrazerPdfs
          pdfs={pdfs}
          existentes={existentesDaImportacao}
          outras={referencias}
          biblioteca={naBiblioteca.biblioteca}
          estilo={estilo}
          tambemNoTrabalho
          doTrabalho={referencias}
          aoTrazer={aoTrazer}
          aoBuscar={(busca) => {
            // A busca (pelo título, ou pelo DOI achado) é do trabalho: a gaveta volta para essa aba.
            setAba("trabalho");
            setPdfs(null);
            deixarPronta(busca);
          }}
          aoFechar={() => setPdfs(null)}
          consultar={consultar}
          pedir={pedir}
        />
      ) : null}
      {daBiblioteca && trazendo ? (
        <TrazerObras
          arquivo={trazendo}
          existentes={existentesDaImportacao}
          outras={referencias}
          biblioteca={naBiblioteca.biblioteca}
          estilo={estilo}
          tambemNoTrabalho
          doTrabalho={referencias}
          aoTrazer={aoTrazer}
          aoFechar={() => setTrazendo(null)}
        />
      ) : null}
    </aside>
  );
}
