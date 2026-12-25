// A tela Trabalhos (R6f): a primeira coisa que a pessoa vê. As pastas no alto, em cartões pequenos com a cor delas; os
// trabalhos embaixo, todos, de todas as pastas, com a prévia da primeira página (ou em lista); o botão de ordenar; o ⋯ de
// cada trabalho e de cada pasta; Selecionar e mover vários; arrastar para uma pasta; apagar com "Desfazer"; o vazio.
//
// De onde vem: a estrutura, documentos/consulta/reforma-decisoes-ux.md, seção 3.5 (M-59, M-61, M-62, M-63, M-64, M-68 e
// M-73); o visual, reforma-decisoes-visual.md, seções 6 a 8, e a ficha sistema-de-design.md. O estilo está em
// src/estilo/trabalhos.css.

import { CampoDeBusca } from "../../pecas/CampoDeBusca";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as EventoDoMouse } from "react";
import { anotacoesDaPessoa } from "../../anotacoes/guardada";
import { armazenamento, guardaDaTelaTrabalhos, partesDoArquivo, rodandoNoPrograma, type GuardaDaTelaTrabalhos } from "../../arquivos/armazenamento";
import type { Trabalho } from "../../arquivos/formato";
import { listaDosTrabalhos, type LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { bibliotecaDaPessoa, trazerOsTrabalhosUmaVez } from "../../biblioteca/guardada";
import { nomeDoTipo } from "../../documento/tipos-de-trabalho";
import { AbelhaDaEspera } from "../../marca/Marca";
import { PRIORIDADE_COMUM, useEspera } from "../../marca/espera";
import { modeloEmbutidoSeHouver } from "../../modelos/embutidos";
import { avisar } from "../../pecas/Aviso";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { Etiqueta, type TomDaEtiqueta } from "../../pecas/Etiqueta";
import Icone from "../../pecas/Icone";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Selecionar } from "../../pecas/Selecionar";
import { Vazio } from "../../pecas/Vazio";
import { nomeEntreAspas } from "../../percurso/aspas";
import { useModelos } from "../modelos-disponiveis";
import { trabalhosComModeloNovo, type TrabalhoAoAbrir } from "../modelo-ao-abrir";
import { contagemDasPastas, lembrarPasta, nomeLimpoDaPasta, pastaLembrada, problemaDoNomeDaPasta, quantosTrabalhos, trabalhosDaPasta } from "../pastas";
import { colunasDaGrade, proximoIndice } from "./andar";
import { abrirOTrabalho } from "./abrir-o-trabalho";
import { fazerACopia, mostrarNaPasta as mostrarONaPasta } from "./duplicar";
import { ehAtalhoDeNovoTrabalho } from "../atalhos";
import { apagarDepois } from "./apagar-depois";
import { ExportarSemAbrir } from "./ExportarSemAbrir";
import { comCor, corDaPasta, CORES_DAS_PASTAS, escreverDadosDasPastas, lerDadosDasPastas, NOME_DA_COR, pastaApagada, pastaRenomeada, type CorDaPasta, type DadosDasPastas } from "./dados-das-pastas";
import { JanelaDeApagarPasta, JanelaDoNome } from "./JanelasDaTela";
import { dataDaOrdem, gravarOrdem, gravarVista, lembrancaMovida, lerAbertos, lerOrdem, lerVista, nomeDaLinha, nomeLidoDoTrabalho, ORDENS, ordenar, quando, type Ordem, type Vista } from "./lembrancas";
import { nomeArrumado } from "./nomes-dos-trabalhos";
import { usePerguntaDoNome } from "./PerguntaDoNome";
import { avisarQueSubstituiu, conferirONome, ouvirOsNomes, renomearOTrabalho, substituirOTrabalho, type ARenomear, type PecasDeRenomear } from "./renomear";
import { enquadramentoDoTrabalho } from "./enquadramento";
import { usePrevias, type PecasDasPrevias } from "./usePrevias";
import { useArrastarTrabalhos } from "./useArrastarTrabalhos";
import { JanelaDestravar } from "../obras/JanelaDestravar";
import { destravarSemAbrir, prepararODestravar, travarSemAbrir, type DestravarSemAbrir } from "./travar-sem-abrir";
import type { EscolhaAoDestravar } from "../../biblioteca/trava";

type Linha = LinhaDoPainel;

export interface PropsDaTelaTrabalhos {
  /** Abre o trabalho (lido de novo do disco, com o modelo de agora e as obras ligadas à biblioteca). */
  aoAbrir: (arquivo: string, trabalho: Trabalho, novo: boolean, atualizado?: boolean, aPerguntar?: TrabalhoAoAbrir["aPerguntar"], convertidoDaVersao?: number) => void;
  aoNovoTrabalho: () => void;
  aoImportar: () => void;
  /** Abre a página de anotações de um trabalho (R15c). */
  aoAbrirAnotacoes?: (arquivo: string) => void;
  /** O trabalho de onde se acabou de sair: o Tab entra na lista por ele, sem marca nem foco (R10f). */
  trabalhoDeOndeVeio?: string;
  /** Só para os testes: as peças das prévias e da guarda. */
  pecasDasPrevias?: Partial<PecasDasPrevias>;
  guarda?: GuardaDaTelaTrabalhos;
  /** No programa instalado ("Mostrar na pasta" no ⋯). Os testes ligam. */
  noPrograma?: boolean;
  /** Só para os testes: o "Exportar…" do ⋯ sem ler nem montar de verdade. */
  pecasDoExportar?: Pick<React.ComponentProps<typeof ExportarSemAbrir>, "carregar" | "montar">;
}

/** As janelas da tela. */
type JanelaAberta =
  | { tipo: "nova-pasta"; depois?: string[] }
  | { tipo: "renomear-pasta"; pasta: string }
  | { tipo: "apagar-pasta"; pasta: string }
  | { tipo: "renomear-trabalho"; linha: Linha; nome?: string };

/** O menu aberto: o ⋯ de um trabalho ou de uma pasta, ou a lista de "Mover para…". */
type MenuAberto =
  | { tipo: "trabalho"; linha: Linha; ancora: HTMLElement }
  | { tipo: "pasta"; pasta: string; ancora: HTMLElement }
  | { tipo: "mover"; arquivos: string[]; ancora: HTMLElement };

/** "Procurando os trabalhos…" só aparece se a leitura demorar mais do que isto, em ms. */
const ATRASO_DE_PROCURAR = 400;

const umInstante = () => new Promise((r) => setTimeout(r));

const tomDaPasta = (cor: CorDaPasta): TomDaEtiqueta => `pasta-${cor}`;

export default function TelaTrabalhos({ aoAbrir, aoNovoTrabalho, aoImportar, aoAbrirAnotacoes, trabalhoDeOndeVeio, pecasDasPrevias, guarda = guardaDaTelaTrabalhos, noPrograma = rodandoNoPrograma, pecasDoExportar }: PropsDaTelaTrabalhos) {
  // O "Exportar…" do ⋯ (R6h): o arquivo do trabalho, enquanto a janela está aberta.
  const [exportarDe, setExportarDe] = useState<string | null>(null);
  const [destravando, setDestravando] = useState<(DestravarSemAbrir & { arquivo: string }) | null>(null);
  const [linhasLidas, setLinhas] = useState<Linha[] | null>(null);
  // A lista de agora, para o "Desfazer" de um aviso, que é de um desenho anterior da tela.
  const linhasRef = useRef(linhasLidas);
  linhasRef.current = linhasLidas;
  const esperaDosTrabalhos = useEspera(linhasLidas === null, PRIORIDADE_COMUM, ATRASO_DE_PROCURAR);
  // As pastas e a lista entram juntas, uma vez só (R18b): antes, a lista chegava num lugar e as pastas a empurravam.
  const lidos = linhasLidas !== null && !esperaDosTrabalhos.visivel;
  const [pastas, setPastas] = useState<string[]>([]);
  const [dados, setDados] = useState<DadosDasPastas>({ cores: {} });
  const [pastaAberta, setPastaAberta] = useState<string | null>(pastaLembrada());
  const [vista, setVista] = useState<Vista>(lerVista);
  const [ordem, setOrdem] = useState<Ordem>(lerOrdem);
  const [abertos, setAbertos] = useState<Record<string, number>>(lerAbertos);
  const [busca, setBusca] = useState("");
  const lugarDaBusca = useRef<HTMLSpanElement>(null);
  /** "Limpar a busca" (R18c): o botão some junto, e o foco volta ao campo. */
  const limparABusca = () => {
    setBusca("");
    lugarDaBusca.current?.querySelector("input")?.focus();
  };
  const [escolhidos, setEscolhidos] = useState<Set<string>>(() => new Set());
  const [selecionando, setSelecionando] = useState(false);
  const ancoraDoShift = useRef<string | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const [menu, setMenu] = useState<MenuAberto | null>(null);
  // O item com a vez do Tab em cada lista (a parada só do Tab; as setas andam dentro).
  const [vezDaPasta, setVezDaPasta] = useState<string | null>(null);
  const [vezDoTrabalho, setVezDoTrabalho] = useState<string | null>(trabalhoDeOndeVeio ?? null);
  const [, setEscondidosMudaram] = useState(0);
  const vivo = useRef(true);
  const listaDasPastas = useRef<HTMLUListElement>(null);
  const listaDosCartoes = useRef<HTMLUListElement>(null);

  const irParaPasta = useCallback((p: string | null) => {
    lembrarPasta(p);
    setPastaAberta(p);
    setEscolhidos(new Set());
    setSelecionando(false);
    setBusca("");
  }, []);

  // ---- ler a pasta -----------------------------------------------------------------------------------------------

  const lerUmaVez = useCallback(async () => {
    try {
      // Só os arquivos novos ou que mudaram são abertos (R0c-12, B-M2); um que não abre não derruba a lista (R0c-4).
      const [lidas, dasPastas, textoDosDados] = await Promise.all([listaDosTrabalhos.linhas(), armazenamento.pastas(), guarda.lerDadosDasPastas().catch(() => null)]);
      if (!vivo.current) return;
      setPastas(dasPastas);
      setDados(lerDadosDasPastas(textoDosDados));
      // Uma pasta que sumiu (apagada fora do Apud) não deixa a tela presa nela.
      setPastaAberta((atual) => {
        const ficou = atual === null || dasPastas.includes(atual) ? atual : null;
        lembrarPasta(ficou);
        return ficou;
      });
      setLinhas(lidas);
      anotacoesDaPessoa.acertarComOsTrabalhos(lidas.flatMap((l) => (l.trabalho ? [{ arquivo: l.arquivo, criadoEm: l.trabalho.criadoEm, nome: l.trabalho.nome }] : [])));
      // A primeira abertura do Apud com a biblioteca (5e): as obras dos trabalhos que já existem entram nela, uma vez só.
      void trazerOsTrabalhosUmaVez(
        bibliotecaDaPessoa,
        lidas.flatMap((l) => (l.trabalho ? [l.trabalho] : [])),
      );
    } catch (e) {
      if (!vivo.current) return;
      avisar({ texto: `Não consegui ler a pasta dos trabalhos: ${(e as Error).message}.`, erro: true });
      setLinhas((atual) => atual ?? []);
    }
  }, [guarda]);

  // Uma leitura por vez; um pedido que chega com outra em andamento faz uma nova quando ela acaba.
  const lendo = useRef<Promise<void> | null>(null);
  const denovo = useRef(false);
  const carregar = useCallback((): Promise<void> => {
    if (lendo.current) {
      denovo.current = true;
      return lendo.current;
    }
    const leitura = (async () => {
      try {
        do {
          denovo.current = false;
          await lerUmaVez();
        } while (denovo.current && vivo.current);
      } finally {
        lendo.current = null;
      }
    })();
    lendo.current = leitura;
    return leitura;
  }, [lerUmaVez]);

  useEffect(() => {
    vivo.current = true;
    void carregar();
    return () => {
      vivo.current = false;
    };
  }, [carregar]);

  // Ctrl+N: "Novo trabalho" (R3e), de qualquer lugar da tela, salvo com uma janela aberta.
  const novoRef = useRef(aoNovoTrabalho);
  novoRef.current = aoNovoTrabalho;
  useEffect(() => {
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (ehAtalhoDeNovoTrabalho(e) && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        novoRef.current();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  // Entrar numa pasta (ou voltar a Trabalhos) lê a pasta de novo: um arquivo posto nela por fora aparece (R0d-4).
  const primeiraPasta = useRef(true);
  useEffect(() => {
    if (primeiraPasta.current) {
      primeiraPasta.current = false;
      return;
    }
    void carregar();
  }, [pastaAberta, carregar]);

  // Um trabalho posto na pasta por fora (o Explorador, o OneDrive): a lista é lida de novo quando a janela volta (R0d-4).
  useEffect(() => {
    const voltou = () => {
      if (document.visibilityState !== "hidden") void carregar();
    };
    window.addEventListener("focus", voltou);
    document.addEventListener("visibilitychange", voltou);
    return () => {
      window.removeEventListener("focus", voltou);
      document.removeEventListener("visibilitychange", voltou);
    };
  }, [carregar]);

  // Os trabalhos que esperam a Lixeira saem da lista; quando vão (ou voltam), ela é lida de novo.
  useEffect(
    () =>
      apagarDepois.ouvir(() => {
        setEscondidosMudaram((n) => n + 1);
        void carregar();
      }),
    [carregar],
  );

  // Um trabalho mudou de nome (aqui, ou pelo "Desfazer" de um aviso que veio do trabalho aberto; R14d): a lista e as lembranças.
  useEffect(
    () =>
      ouvirOsNomes(() => {
        setAbertos(lerAbertos());
        void carregar();
      }),
    [carregar],
  );

  // ---- o que a tela mostra ---------------------------------------------------------------------------------------

  const escondidos = apagarDepois.escondidos();
  const linhas = useMemo(() => (linhasLidas ?? []).filter((l) => !escondidos.has(l.arquivo)), [linhasLidas, escondidos, escondidos.size]); // eslint-disable-line react-hooks/exhaustive-deps
  const modelosDeAgora = useModelos();
  const comModeloNovo = useMemo(() => (linhasLidas && modelosDeAgora ? trabalhosComModeloNovo(linhas, modeloEmbutidoSeHouver, modelosDeAgora.daPessoa) : new Set<string>()), [linhas, linhasLidas, modelosDeAgora]);
  const previas = usePrevias(linhasLidas === null ? null : linhas, pecasDasPrevias);

  const daVista = useMemo(() => {
    const daPasta = pastaAberta === null ? linhas : trabalhosDaPasta(linhas, pastaAberta);
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const filtradas = termo ? daPasta.filter((l) => semAcento(nomeDaLinha(l).toLocaleLowerCase("pt-BR")).includes(semAcento(termo))) : daPasta;
    return ordenar(filtradas, ordem, abertos);
  }, [linhas, pastaAberta, busca, ordem, abertos]);

  const contagem = useMemo(() => contagemDasPastas(linhas, pastas), [linhas, pastas]);
  const vazioDeTudo = linhasLidas !== null && linhas.length === 0 && pastas.length === 0;

  // ---- abrir -----------------------------------------------------------------------------------------------------

  const abrir = async (l: Linha) => {
    if (l.erro) {
      avisar({ texto: `Não consegui abrir ${l.arquivo}: ${l.erro}. O arquivo não foi alterado.`, erro: true });
      return;
    }
    await abrirOTrabalho(l.arquivo, aoAbrir);
  };

  // ---- as ações --------------------------------------------------------------------------------------------------

  /** "Mostrar na pasta" (R6h): o Explorador de Arquivos, com o trabalho já escolhido. */
  const mostrarNaPasta = async (arquivo: string) => {
    try {
      await mostrarONaPasta(arquivo);
    } catch (e) {
      avisar({ texto: `Não consegui mostrar ${arquivo} na pasta: ${(e as Error).message}.`, erro: true });
    }
  };

  /** Um erro de uma ação vira aviso de erro (só some pelo ✕), e a lista é lida de novo. */
  const fazer = async (f: () => Promise<unknown>, quandoFalha: string) => {
    try {
      await f();
    } catch (e) {
      avisar({ texto: `${quandoFalha}: ${(e as Error).message}.`, erro: true });
    }
    await carregar();
  };

  // R6j (pendência 12): travar e destravar as obras sem abrir o trabalho.
  // R8f (linha 52): o aviso traz "Desfazer", como o cadeado do trabalho aberto: destrava do mesmo jeito (sem escolhas).
  const travarAsObras = (l: Linha) =>
    void fazer(async () => {
      await travarSemAbrir(armazenamento, l.arquivo);
      avisar({
        texto: `As obras de ${nomeEntreAspas(nomeDaLinha(l))} ficaram travadas.`,
        ateAbrir: [l.arquivo],
        acoes: [
          {
            rotulo: "Desfazer",
            aoClicar: () =>
              void fazer(async () => {
                const d = await prepararODestravar(armazenamento, bibliotecaDaPessoa, l.arquivo);
                await destravarSemAbrir(armazenamento, bibliotecaDaPessoa, l.arquivo, d, {});
              }, "Não consegui desfazer"),
          },
        ],
      });
    }, "Não consegui travar as obras");

  const terminarODestravar = async (arquivo: string, nome: string, d: DestravarSemAbrir, escolhas: Record<string, EscolhaAoDestravar>) => {
    setDestravando(null);
    await fazer(async () => {
      const juntadas = await destravarSemAbrir(armazenamento, bibliotecaDaPessoa, arquivo, d, escolhas);
      const mais = juntadas ? (juntadas === 1 ? " Uma obra juntada na Biblioteca virou uma só também nele." : ` ${juntadas} obras juntadas na Biblioteca viraram uma só também nele.`) : "";
      avisar({ texto: `As obras de ${nomeEntreAspas(nome)} foram destravadas.${mais}` });
    }, "Não consegui destravar as obras");
  };

  const pedirODestravar = async (l: Linha) => {
    try {
      const d = await prepararODestravar(armazenamento, bibliotecaDaPessoa, l.arquivo);
      // Nada mudou na Biblioteca desde o travar: destrava direto (o aviso diz), sem janela de escolhas vazia.
      if (!d.linhas.length) await terminarODestravar(l.arquivo, nomeDaLinha(l), d, {});
      else setDestravando({ ...d, arquivo: l.arquivo });
    } catch (e) {
      avisar({ texto: `Não consegui destravar as obras: ${(e as Error).message}.`, erro: true });
    }
  };

  const gravarDados = async (novos: DadosDasPastas) => {
    setDados(novos);
    if (novos.soLeitura) return;
    await guarda.salvarDadosDasPastas(escreverDadosDasPastas(novos));
  };

  /** Leva um trabalho (o arquivo, a prévia, a lembrança de quando foi aberto e a página de anotações). Devolve o nome novo. */
  const moverUm = async (arquivo: string, pasta: string | null): Promise<string> => {
    const novo = await armazenamento.mover(arquivo, pasta);
    if (novo !== arquivo) {
      await guarda.moverPrevia(arquivo, novo).catch(() => {});
      lembrancaMovida(arquivo, novo);
      const criadoEm = linhasRef.current?.find((l) => l.arquivo === arquivo)?.trabalho?.criadoEm;
      await anotacoesDaPessoa.levarOsTrabalhos([{ de: arquivo, para: novo, criadoEm }]);
    }
    return novo;
  };


  /** Mover um ou vários para uma pasta (ou, com nulo, para fora de todas), com o aviso e "Desfazer". */
  const moverPara = async (arquivos: string[], pasta: string | null) => {
    const vao = arquivos.filter((a) => partesDoArquivo(a).pasta !== pasta);
    if (!vao.length) return;
    const feitos: { de: string; para: string }[] = [];
    try {
      for (const a of vao) feitos.push({ de: a, para: await moverUm(a, pasta) });
    } catch (e) {
      avisar({ texto: `Não consegui mover o trabalho: ${(e as Error).message}.`, erro: true });
    }
    setEscolhidos(new Set());
    setSelecionando(false);
    await carregar();
    if (!feitos.length) return;
    const nome = linhas.find((l) => l.arquivo === feitos[0].de);
    const texto =
      feitos.length === 1
        ? pasta === null
          ? `${nomeEntreAspas(nome ? nomeDaLinha(nome) : partesDoArquivo(feitos[0].de).nome)} saiu da pasta.`
          : `${nomeEntreAspas(nome ? nomeDaLinha(nome) : partesDoArquivo(feitos[0].de).nome)} foi para ${nomeEntreAspas(pasta)}.`
        : pasta === null
          ? `${feitos.length} trabalhos saíram das pastas.`
          : `${feitos.length} trabalhos foram para ${nomeEntreAspas(pasta)}.`;
    avisar({
      texto,
      ateAbrir: feitos.map((f) => f.para),
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () =>
            void fazer(async () => {
              for (const f of feitos) await moverUm(f.para, partesDoArquivo(f.de).pasta);
            }, "Não consegui desfazer"),
        },
      ],
    });
  };

  /** Apagar um ou vários (R3e, M-68): sem perguntar; o aviso traz "Desfazer", e o trabalho só vai para a Lixeira quando o aviso sai. */
  const apagar = (arquivos: string[]) => {
    if (!arquivos.length) return;
    // O foco estava num trabalho que sai: ele passa ao vizinho (o seguinte, ou o anterior no fim), e não se perde.
    const comFoco = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-cartao]")?.dataset.arquivo;
    if (comFoco && arquivos.includes(comFoco)) {
      const i = daVista.findIndex((l) => l.arquivo === comFoco);
      const vizinho = [...daVista.slice(i + 1), ...daVista.slice(0, i).reverse()].find((l) => !arquivos.includes(l.arquivo));
      if (vizinho) {
        setVezDoTrabalho(vizinho.arquivo);
        focarDepois.current = vizinho.arquivo;
      }
    }
    const leva = apagarDepois.esconder(arquivos);
    setEscolhidos(new Set());
    setSelecionando(false);
    const primeiro = linhas.find((l) => l.arquivo === arquivos[0]);
    let desfeito = false;
    const tirar = avisar({
      texto: arquivos.length === 1 ? `${nomeEntreAspas(primeiro ? nomeDaLinha(primeiro) : partesDoArquivo(arquivos[0]).nome)} foi para a Lixeira do Windows.` : `${arquivos.length} trabalhos foram para a Lixeira do Windows.`,
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            desfeito = true;
            apagarDepois.desfazer(leva);
          },
        },
      ],
      aoSumir: () => {
        if (desfeito) return;
        void apagarDepois.mandar(leva).then((falhas) => {
          if (falhas.length) avisar({ texto: `Não consegui mandar para a Lixeira do Windows: ${falhas.map((f) => f.erro).join("; ")}.`, erro: true });
        });
      },
    });
    apagarDepois.comAviso(leva, tirar);
  };

  const { perguntar, janela: perguntaDoNome } = usePerguntaDoNome();

  /** Renomear (F2). Com o nome de outro da mesma pasta, pergunta (R14d); a pergunta toma o lugar da janela do nome, e "Cancelar" a traz de volta,
   *  com o que a pessoa escreveu. */
  const renomearTrabalho = async (l: Linha, nome: string): Promise<void> => {
    const limpo = nomeArrumado(nome);
    const este = { arquivo: l.arquivo, nome: l.trabalho?.nome ?? "", criadoEm: l.trabalho?.criadoEm };
    if (!limpo || limpo === este.nome) {
      setJanela(null);
      return;
    }
    const pecas: PecasDeRenomear = { armazenamento, guarda, apagar: apagarDepois, linhas: () => listaDosTrabalhos.linhas(), anotacoes: anotacoesDaPessoa };
    const { outros, livre } = await conferirONome(este, limpo, pecas);
    if (outros.length) {
      // Uma janela fecha antes de a outra abrir: o foco volta para o trabalho, e é para ele que a segunda o devolve.
      setJanela(null);
      await umInstante();
      const resposta = await perguntar({ nome: limpo, livre, quantos: outros.length });
      if (resposta === "cancelar") {
        await umInstante();
        if (vivo.current) setJanela({ tipo: "renomear-trabalho", linha: l, nome });
        return;
      }
      // A janela do nome não está mais na tela: o erro vai para um aviso.
      await fazer(() => (resposta === "substituir" ? substituir(este, limpo, outros[0], pecas) : darONome(este, livre, pecas)), "Não consegui renomear o trabalho");
      return;
    }
    await darONome(este, limpo, pecas);
  };

  const substituir = async (este: ARenomear, limpo: string, outro: Linha, pecas: PecasDeRenomear) => {
    const feito = await substituirOTrabalho(este, limpo, outro, pecas);
    setVezDoTrabalho(feito.arquivo);
    await carregar();
    avisarQueSubstituiu(feito, limpo);
  };

  const darONome = async (este: ARenomear, para: string, pecas: PecasDeRenomear) => {
    if (para === este.nome) {
      setJanela(null);
      return;
    }
    const feito = await renomearOTrabalho(este, para, pecas);
    setJanela(null);
    setVezDoTrabalho(feito.arquivo);
    await carregar();
    avisar({
      texto: `Renomeado para ${nomeEntreAspas(para)}.`,
      acoes: [{ rotulo: "Desfazer", aoClicar: () => void fazer(feito.desfazer, "Não consegui desfazer") }],
    });
  };

  const duplicar = async (l: Linha) => {
    try {
      const copia = await fazerACopia(l.arquivo);
      await carregar();
      setVezDoTrabalho(copia.arquivo);
      avisar({
        texto: `${nomeEntreAspas(copia.nome)} foi criado.`,
        ateAbrir: [copia.arquivo],
        acoes: [{ rotulo: "Desfazer", aoClicar: () => void fazer(() => armazenamento.apagar(copia.arquivo), "Não consegui desfazer") }],
      });
    } catch (e) {
      avisar({ texto: `Não consegui duplicar o trabalho: ${(e as Error).message}.`, erro: true });
    }
  };

  const criarPasta = async (nome: string, depois?: string[]) => {
    const criada = await armazenamento.criarPasta(nomeLimpoDaPasta(nome));
    setJanela(null);
    await carregar();
    if (depois?.length) await moverPara(depois, criada);
  };

  /** Os trabalhos da pasta que esperam o aviso sair para ir à Lixeira vão agora (R17a): depois, o caminho deles seria outro. */
  const mandarOsApagadosDaPasta = async (pasta: string) => {
    const naoForam: { arquivo: string; erro: string }[] = [];
    for (const a of [...apagarDepois.escondidos()]) if (partesDoArquivo(a).pasta === pasta) naoForam.push(...(await apagarDepois.mandarJa(a)));
    if (naoForam.length) avisar({ texto: `Não consegui mandar ${naoForam[0].arquivo} para a Lixeira: ${naoForam[0].erro}.`, erro: true });
  };

  const renomearPasta = async (pasta: string, nome: string) => {
    await mandarOsApagadosDaPasta(pasta);
    const nova = await armazenamento.renomearPasta(pasta, nomeLimpoDaPasta(nome));
    if (nova !== pasta) {
      await guarda.moverPreviasDaPasta(pasta, nova).catch(() => {});
      for (const l of trabalhosDaPasta(linhas, pasta)) lembrancaMovida(l.arquivo, `${nova}/${partesDoArquivo(l.arquivo).nome}`);
      await anotacoesDaPessoa.levarAPasta(pasta, nova);
      await gravarDados(pastaRenomeada(dados, pasta, nova)).catch(() => {});
    }
    if (pastaAberta === pasta) irParaPasta(nova);
    setJanela(null);
    await carregar();
  };

  /** Apagar a pasta (M-60): os trabalhos saem dela e ficam em Trabalhos; só a pasta sai. Nenhum trabalho é apagado. */
  const apagarAPasta = async (pasta: string) => {
    setJanela(null);
    await fazer(async () => {
      await mandarOsApagadosDaPasta(pasta);
      const dela = (await armazenamento.listar()).filter((a) => partesDoArquivo(a.arquivo).pasta === pasta);
      for (const a of dela) await moverUm(a.arquivo, null);
      await armazenamento.apagarPasta(pasta);
      // As prévias já saíram com os trabalhos; a pasta delas sai também (R9a, W10).
      await guarda.apagarPreviasDaPasta(pasta).catch(() => {});
      await gravarDados(pastaApagada(dados, pasta)).catch(() => {});
    }, "Não consegui apagar a pasta");
    if (pastaAberta === pasta) irParaPasta(null);
  };

  const mudarCor = (pasta: string, cor: CorDaPasta) => {
    void gravarDados(comCor(dados, pasta, cor)).catch((e: unknown) => avisar({ texto: `Não consegui guardar a cor da pasta: ${(e as Error).message}.`, erro: true }));
  };

  // ---- Selecionar ------------------------------------------------------------------------------------------------

  const alternarEscolha = (arquivo: string, comShift = false) => {
    setEscolhidos((atual) => {
      const novo = new Set(atual);
      if (comShift && ancoraDoShift.current) {
        const ordem = daVista.map((l) => l.arquivo);
        const [a, b] = [ordem.indexOf(ancoraDoShift.current), ordem.indexOf(arquivo)].sort((x, y) => x - y);
        if (a >= 0 && b >= 0) for (const x of ordem.slice(a, b + 1)) novo.add(x);
      } else if (novo.has(arquivo)) novo.delete(arquivo);
      else novo.add(arquivo);
      return novo;
    });
    ancoraDoShift.current = arquivo;
    setSelecionando(true);
  };

  const cancelarSelecao = () => {
    setEscolhidos(new Set());
    setSelecionando(false);
    ancoraDoShift.current = null;
  };

  // O trabalho que deve ganhar o foco depois que a lista mudar (o vizinho do que foi apagado).
  const focarDepois = useRef<string | null>(null);
  useEffect(() => {
    const alvoDoFoco = focarDepois.current;
    if (!alvoDoFoco) return;
    const el = listaDosCartoes.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(alvoDoFoco)}"]`);
    if (el) {
      focarDepois.current = null;
      el.focus();
    }
  });

  // Escolhidos que sumiram da vista (mudaram de pasta, foram apagados) saem da escolha.
  useEffect(() => {
    setEscolhidos((atual) => {
      const ficam = new Set(daVista.map((l) => l.arquivo));
      const novo = new Set([...atual].filter((a) => ficam.has(a)));
      return novo.size === atual.size ? atual : novo;
    });
  }, [daVista]);

  // ---- os menus --------------------------------------------------------------------------------------------------

  const itensDoTrabalho = (l: Linha): ItemDoMenu[] => {
    const legivel = !!l.trabalho;
    return [
      // R6h (pendência 27): "Abrir" saiu do ⋯ (o clique no cartão e o Enter abrem); entram "Mostrar na pasta" e "Exportar…".
      ...(noPrograma ? [{ tipo: "item" as const, id: "mostrar", rotulo: "Mostrar na pasta", icone: "mostrar-na-pasta" as const, aoEscolher: () => void mostrarNaPasta(l.arquivo) }] : []),
      { tipo: "item", id: "exportar", rotulo: "Exportar…", icone: "exportar", desativado: !legivel, aoEscolher: () => setExportarDe(l.arquivo) },
      ...(aoAbrirAnotacoes ? [{ tipo: "item" as const, id: "anotacoes", rotulo: "Anotações", icone: "comentario" as const, desativado: !legivel, aoEscolher: () => aoAbrirAnotacoes(l.arquivo) }] : []),
      // R6j: um ou outro, conforme o caso (decisão do Francisco na R6h).
      l.trabalho?.obrasTravadas
        ? { tipo: "item", id: "destravar-obras", rotulo: "Destravar as obras…", icone: "destravado", aoEscolher: () => void pedirODestravar(l) }
        : { tipo: "item", id: "travar-obras", rotulo: "Travar as obras", icone: "travado", desativado: !legivel, aoEscolher: () => travarAsObras(l) },
      { tipo: "separador", id: "s0" },
      { tipo: "item", id: "renomear", rotulo: "Renomear…", icone: "renomear", atalho: "F2", desativado: !legivel, aoEscolher: () => setJanela({ tipo: "renomear-trabalho", linha: l }) },
      { tipo: "item", id: "duplicar", rotulo: "Duplicar", icone: "duplicar", desativado: !legivel, aoEscolher: () => void duplicar(l) },
      { tipo: "item", id: "mover", rotulo: "Mover para…", icone: "pasta", aoEscolher: () => abrirMover([l.arquivo]) },
      { tipo: "separador", id: "s1" },
      { tipo: "item", id: "apagar", rotulo: "Apagar", icone: "apagar", atalho: "Delete", perigoso: true, aoEscolher: () => apagar([l.arquivo]) },
    ];
  };

  const itensDaPasta = (p: string): ItemDoMenu[] => {
    const cor = corDaPasta(dados, p);
    return [
      { tipo: "item", id: "renomear", rotulo: "Renomear…", icone: "renomear", atalho: "F2", aoEscolher: () => setJanela({ tipo: "renomear-pasta", pasta: p }) },
      { tipo: "separador", id: "s0" },
      { tipo: "grupo", id: "cor", rotulo: "Cor" },
      ...CORES_DAS_PASTAS.map((c): ItemDoMenu => ({ tipo: "item", id: `cor-${c}`, rotulo: NOME_DA_COR[c], amostra: c, marcado: c === cor, aoEscolher: () => mudarCor(p, c) })),
      { tipo: "separador", id: "s1" },
      { tipo: "item", id: "apagar", rotulo: "Apagar a pasta…", icone: "apagar", perigoso: true, aoEscolher: () => setJanela({ tipo: "apagar-pasta", pasta: p }) },
    ];
  };

  const itensDeMover = (arquivos: string[]): ItemDoMenu[] => {
    // Os destinos: as pastas e, se algum está numa pasta, "Trabalhos" (fora de todas). Uma pasta onde todos já estão não entra.
    const atuais = new Set(arquivos.map((a) => partesDoArquivo(a).pasta));
    const todosNaMesma = atuais.size === 1 ? [...atuais][0] : undefined;
    const destinos: (string | null)[] = [...([...atuais].some((p) => p !== null) ? [null] : []), ...pastas.filter((p) => p !== todosNaMesma)];
    return [
      ...destinos.map((d): ItemDoMenu => ({ tipo: "item", id: `para-${d ?? "nenhuma"}`, rotulo: d === null ? "Tirar da pasta" : d, icone: "pasta", aoEscolher: () => void moverPara(arquivos, d) })),
      // Sem nenhum destino, nada a separar (R18a).
      ...(destinos.length ? [{ tipo: "separador" as const, id: "s-nova" }] : []),
      { tipo: "item", id: "nova-pasta", rotulo: "Nova pasta…", icone: "novo", aoEscolher: () => setJanela({ tipo: "nova-pasta", depois: arquivos }) },
    ];
  };

  const abrirMover = (arquivos: string[]) => {
    // A lista de destinos abre no mesmo lugar do ⋯ de onde veio "Mover para…". O menu já se fechou quando a escolha
    // chega aqui (o Menu fecha antes de chamar aoEscolher): a âncora vem do menu desenhado agora, e não do estado.
    const ancora = menu?.ancora;
    if (ancora) setMenu({ tipo: "mover", arquivos, ancora });
  };

  // ---- o teclado (M-73) ------------------------------------------------------------------------------------------

  const itensDe = (lista: HTMLElement | null) => Array.from(lista?.querySelectorAll<HTMLElement>("[data-item]") ?? []);

  const teclarNaLista = (e: KeyboardEvent<HTMLElement>, lista: HTMLUListElement | null, emGrade: boolean, aoMudarAVez: (chave: string) => void, acoes: { abrir: (chave: string) => void; menu: (chave: string, el: HTMLElement) => void; apagar?: (chave: string) => void; renomear: (chave: string) => void; escolher?: (chave: string) => void }) => {
    const itens = itensDe(lista);
    const atual = itens.indexOf(document.activeElement as HTMLElement);
    if (atual < 0) return;
    const chave = itens[atual].dataset.item!;
    if ((e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) && !e.altKey) {
      e.preventDefault();
      acoes.menu(chave, itens[atual].closest<HTMLElement>("[data-cartao]")?.querySelector<HTMLElement>("[data-mais]") ?? itens[atual]);
      return;
    }
    if (e.key === "Delete" && acoes.apagar) {
      e.preventDefault();
      acoes.apagar(chave);
      return;
    }
    if (e.key === "F2") {
      e.preventDefault();
      acoes.renomear(chave);
      return;
    }
    if (e.key === " " && acoes.escolher && (selecionando || escolhidos.size > 0)) {
      e.preventDefault();
      acoes.escolher(chave);
      return;
    }
    const prox = proximoIndice(e.key, atual, itens.length, emGrade ? colunasDaGrade(itens) : 1);
    if (prox === null || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    itens[prox].focus();
    aoMudarAVez(itens[prox].dataset.item!);
  };

  const teclarNosTrabalhos = (e: KeyboardEvent<HTMLUListElement>) =>
    teclarNaLista(e, listaDosCartoes.current, vista === "previas", setVezDoTrabalho, {
      abrir: (a) => {
        const l = daVista.find((x) => x.arquivo === a);
        if (l) void abrir(l);
      },
      menu: (a, el) => {
        const l = daVista.find((x) => x.arquivo === a);
        if (l) setMenu({ tipo: "trabalho", linha: l, ancora: el });
      },
      apagar: (a) => apagar(escolhidos.size > 0 && escolhidos.has(a) ? [...escolhidos] : [a]),
      renomear: (a) => {
        const l = daVista.find((x) => x.arquivo === a);
        if (l?.trabalho) setJanela({ tipo: "renomear-trabalho", linha: l });
      },
      escolher: (a) => alternarEscolha(a),
    });

  const teclarNasPastas = (e: KeyboardEvent<HTMLUListElement>) =>
    teclarNaLista(e, listaDasPastas.current, true, setVezDaPasta, {
      abrir: (p) => irParaPasta(p),
      menu: (p, el) => setMenu({ tipo: "pasta", pasta: p, ancora: el }),
      renomear: (p) => setJanela({ tipo: "renomear-pasta", pasta: p }),
    });

  // ---- arrastar --------------------------------------------------------------------------------------------------

  // O hook quer funções que não mudam: elas leem sempre o que a tela tem agora.
  const agora = useRef({ linhas, moverPara });
  agora.current = { linhas, moverPara };
  const nomeDe = useCallback((arquivo: string) => {
    const l = agora.current.linhas.find((x) => x.arquivo === arquivo);
    return l ? nomeDaLinha(l) : partesDoArquivo(arquivo).nome;
  }, []);
  const levar = useCallback((arquivos: string[], pasta: string | null) => void agora.current.moverPara(arquivos, pasta), []);
  const { arrastando, alvo, apertar, etiquetaNaTela } = useArrastarTrabalhos({ nomeDe, aoSoltar: levar });

  // ---- o clique num cartão ---------------------------------------------------------------------------------------

  const cliqueNoTrabalho = (e: EventoDoMouse, l: Linha) => {
    // Ctrl+clique e Shift+clique escolhem (R3e); no modo Selecionar, o clique escolhe; senão, abre.
    if (e.ctrlKey || e.metaKey || e.shiftKey || selecionando || escolhidos.size > 0) {
      e.preventDefault();
      alternarEscolha(l.arquivo, e.shiftKey);
      return;
    }
    void abrir(l);
  };

  // ---- desenhar --------------------------------------------------------------------------------------------------

  const ancoraDoMenu = menu ? { current: menu.ancora } : null;
  // A lista se rearrumou com o menu aberto (logo depois de apagar um trabalho: W8) e o "⋯" de onde ele abriu foi desenhado
  // de novo: o menu passa para o "⋯" novo da mesma linha; se a linha saiu, ele fecha.
  useEffect(() => {
    if (!menu || menu.ancora.isConnected) return;
    const nome = menu.tipo === "trabalho" ? `Mais opções de ${nomeDaLinha(menu.linha)}` : null;
    const novo = nome ? Array.from(document.querySelectorAll<HTMLElement>("[data-mais]")).find((b) => b.getAttribute("aria-label") === nome) : undefined;
    setMenu(novo ? { ...menu, ancora: novo } : null);
  });
  const vezDoTrabalhoValida = daVista.some((l) => l.arquivo === vezDoTrabalho) ? vezDoTrabalho : (daVista[0]?.arquivo ?? null);
  const vezDaPastaValida = contagem.some((c) => c.pasta === vezDaPasta) ? vezDaPasta : (contagem[0]?.pasta ?? null);
  const modoDeEscolha = selecionando || escolhidos.size > 0;

  const etiquetaDaPasta = (l: Linha) => {
    const p = partesDoArquivo(l.arquivo).pasta;
    if (p === null || pastaAberta !== null) return null;
    return (
      <button type="button" className="tt-etiqueta-da-pasta" tabIndex={-1} data-dica={`Abrir a pasta ${p}`} onClick={() => irParaPasta(p)}>
        <Etiqueta tom={tomDaPasta(corDaPasta(dados, p))}>{p}</Etiqueta>
      </button>
    );
  };

  const marcasDoTrabalho = (l: Linha) => (
    <>
      {l.trabalho?.obrasTravadas ? (
        <span className="tt-marca-travada" data-dica="Obras travadas">
          <Icone nome="obra-travada" />
          <span className="ap-so-leitor">Obras travadas</span>
        </span>
      ) : null}
      {comModeloNovo.has(l.arquivo) ? <Etiqueta tom="cinza">Modelo mudou</Etiqueta> : null}
      {l.erro ? <Etiqueta tom="falta">Não abre</Etiqueta> : null}
    </>
  );

  const descricao = (l: Linha, naLista = false) =>
    nomeLidoDoTrabalho({
      nome: nomeDaLinha(l),
      naLista,
      ...(l.trabalho ? { tipo: nomeDoTipo(l.trabalho.tipo), modelo: l.trabalho.modelo.identificacao.nome } : {}),
      data: quando(dataDaOrdem(l, ordem, abertos)),
      aberto: ordem === "aberto",
      pasta: partesDoArquivo(l.arquivo).pasta,
      obrasTravadas: !!l.trabalho?.obrasTravadas,
      modeloMudou: comModeloNovo.has(l.arquivo),
      naoAbre: !!l.erro,
    });

  const botaoDoMais = (l: Linha) => (
    <span className="tt-mais" data-aceso={menu?.tipo === "trabalho" && menu.linha.arquivo === l.arquivo ? "" : undefined}>
      <BotaoDeIcone
        nome={`Mais opções de ${nomeDaLinha(l)}`}
        icone="mais"
        altura={28}
        tabIndex={-1}
        data-mais=""
        aria-haspopup="menu"
        aria-expanded={menu?.tipo === "trabalho" && menu.linha.arquivo === l.arquivo}
        data-aceso={menu?.tipo === "trabalho" && menu.linha.arquivo === l.arquivo ? "" : undefined}
        onClick={(e) => {
          const el = e.currentTarget;
          setMenu((atual) => (atual?.tipo === "trabalho" && atual.linha.arquivo === l.arquivo ? null : { tipo: "trabalho", linha: l, ancora: el }));
        }}
      />
    </span>
  );

  const circulo = (l: Linha) => (
    <span className="tt-circulo">
      <Selecionar nome={`Escolher ${nomeDaLinha(l)}`} marcado={escolhidos.has(l.arquivo)} tabIndex={-1} aoMudar={() => alternarEscolha(l.arquivo)} />
    </span>
  );

  const comumDoItem = (l: Linha) => ({
    "data-cartao": "",
    "data-arquivo": l.arquivo,
    "data-escolhido": escolhidos.has(l.arquivo) ? "" : undefined,
    "data-arrastando": arrastando?.includes(l.arquivo) ? "" : undefined,
    // Com vários escolhidos, arrastar um leva todos (R3e, escolha 21).
    onMouseDown: (e: EventoDoMouse) => apertar(e, escolhidos.has(l.arquivo) ? [...escolhidos] : [l.arquivo]),
    // O arrastar do navegador (a imagem de um link ou de um texto marcado) não entra no meio.
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
  });

  const botaoDoItem = (l: Linha, filhos: React.ReactNode, naLista = false) => (
    <button
      type="button"
      className="tt-item"
      data-item={l.arquivo}
      tabIndex={l.arquivo === vezDoTrabalhoValida ? 0 : -1}
      aria-label={descricao(l, naLista)}
      aria-pressed={modoDeEscolha ? escolhidos.has(l.arquivo) : undefined}
      onClick={(e) => cliqueNoTrabalho(e, l)}
      onFocus={() => {
        setVezDoTrabalho(l.arquivo);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (modoDeEscolha) alternarEscolha(l.arquivo);
          else void abrir(l);
        }
      }}
    >
      {filhos}
    </button>
  );

  /** A foto aproximada e centralizada pelas margens do trabalho (R19b). */
  const estiloDaFolha = (l: Linha): React.CSSProperties | undefined => {
    if (!l.trabalho) return undefined;
    const e = enquadramentoDoTrabalho(l.trabalho);
    return { width: `${e.largura}%`, marginLeft: `${e.esquerda}%`, marginTop: `${e.cima}%` };
  };

  const cartoes = (
    <ul ref={listaDosCartoes} className="tt-cartoes" aria-label={pastaAberta ? `Trabalhos da pasta ${pastaAberta}` : "Trabalhos"} data-escolhendo={modoDeEscolha ? "" : undefined} onKeyDown={teclarNosTrabalhos}>
      {daVista.map((l) => {
        const url = previas.urls.get(l.arquivo);
        const fazendo = previas.fazendo === l.arquivo;
        return (
          <li key={l.arquivo} className="tt-cartao" {...comumDoItem(l)}>
            {botaoDoItem(
              l,
              <>
                <span className="tt-cartao__previa" aria-hidden="true">
                  <span className="tt-folha" data-com-previa={url ? "" : undefined}>
                    {url ? <img className="tt-folha__imagem" src={url} alt="" draggable={false} style={estiloDaFolha(l)} /> : <span className="tt-folha__nome" data-nome={nomeDaLinha(l)} />}
                  </span>
                  {fazendo && !url ? <PreviaFazendo /> : null}
                </span>
                <span className="tt-cartao__nome">{nomeDaLinha(l)}</span>
              </>,
            )}
            <span className="tt-cartao__pe">
              {etiquetaDaPasta(l)}
              {marcasDoTrabalho(l)}
              <span className="tt-data">{quando(dataDaOrdem(l, ordem, abertos))}</span>
            </span>
            {circulo(l)}
            {botaoDoMais(l)}
          </li>
        );
      })}
    </ul>
  );

  const lista = (
    <div className="tt-lista" data-escolhendo={modoDeEscolha ? "" : undefined}>
      <div className="tt-lista__cabeca" aria-hidden="true">
        <span className="tt-lista__col-nome">Nome</span>
        <span className="tt-lista__col-tipo">Tipo</span>
        <span className="tt-lista__col-modelo">Modelo</span>
        <span className="tt-lista__col-data">{ordem === "aberto" ? "Aberto por último" : "Última edição"}</span>
        <span className="tt-lista__col-mais" />
      </div>
      <ul ref={listaDosCartoes} className="tt-linhas" aria-label={pastaAberta ? `Trabalhos da pasta ${pastaAberta}` : "Trabalhos"} onKeyDown={teclarNosTrabalhos}>
        {daVista.map((l) => (
          <li key={l.arquivo} className="tt-linha" {...comumDoItem(l)}>
            {circulo(l)}
            {botaoDoItem(
              l,
              <>
                <span className="tt-lista__col-nome tt-linha__nome" data-dica={nomeDaLinha(l)}>{nomeDaLinha(l)}</span>
                <span className="tt-lista__col-tipo">{l.trabalho ? nomeDoTipo(l.trabalho.tipo) : ""}</span>
                <span className="tt-lista__col-modelo">{l.trabalho?.modelo.identificacao.nome ?? ""}</span>
                <span className="tt-lista__col-data">{quando(dataDaOrdem(l, ordem, abertos))}</span>
              </>,
              true,
            )}
            <span className="tt-linha__marcas">
              {etiquetaDaPasta(l)}
              {marcasDoTrabalho(l)}
            </span>
            {botaoDoMais(l)}
          </li>
        ))}
      </ul>
    </div>
  );

  const secaoDasPastas =
    pastaAberta === null && !vazioDeTudo ? (
      <section className="tt-secao" aria-labelledby="tt-titulo-das-pastas">
        <div className="tt-secao__cabeca">
          <h2 id="tt-titulo-das-pastas" className="tt-secao__titulo">
            Pastas
          </h2>
          <Botao variante="quieto" icone="novo" onClick={() => setJanela({ tipo: "nova-pasta" })}>
            Nova pasta
          </Botao>
        </div>
        {contagem.length ? (
          <ul ref={listaDasPastas} className="tt-pastas" aria-label="Pastas" onKeyDown={teclarNasPastas}>
            {contagem.map(({ pasta: p, quantos }) => {
              const cor = corDaPasta(dados, p);
              const aceso = menu?.tipo === "pasta" && menu.pasta === p;
              return (
                <li key={p} className="tt-pasta" data-cartao="" data-alvo={alvo === p ? "" : undefined} data-destino={p}>
                  <button
                    type="button"
                    className="tt-pasta__abrir"
                    data-item={p}
                    tabIndex={p === vezDaPastaValida ? 0 : -1}
                    aria-label={`${p}, ${quantosTrabalhos(quantos).toLowerCase()}, pasta`}
                    onClick={() => irParaPasta(p)}
                    onFocus={() => setVezDaPasta(p)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        irParaPasta(p);
                      }
                    }}
                  >
                    <span className="tt-pasta__icone" data-cor={cor} aria-hidden="true">
                      <Icone nome="pasta" />
                    </span>
                    <span className="tt-pasta__textos">
                      {/* A dica repete o nome: só aparece quando ele está cortado (R14c). */}
                      <span className="tt-pasta__nome" data-dica={p}>{p}</span>
                      <span className="tt-pasta__quantos">{quantosTrabalhos(quantos)}</span>
                    </span>
                  </button>
                  <span className="tt-mais" data-aceso={aceso ? "" : undefined}>
                    <BotaoDeIcone
                      nome={`Mais opções da pasta ${p}`}
                      icone="mais"
                      altura={28}
                      tabIndex={-1}
                      data-mais=""
                      aria-haspopup="menu"
                      aria-expanded={aceso}
                      data-aceso={aceso ? "" : undefined}
                      onClick={(e) => {
                        const el = e.currentTarget;
                        setMenu((atual) => (atual?.tipo === "pasta" && atual.pasta === p ? null : { tipo: "pasta", pasta: p, ancora: el }));
                      }}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    ) : null;

  const rotuloDaOrdem = ORDENS.find((o) => o.valor === ordem)!.rotulo;

  const secaoDosTrabalhos = (
    <section className="tt-secao" aria-labelledby="tt-titulo-dos-trabalhos">
      <div className="tt-secao__cabeca">
        <h2 id="tt-titulo-dos-trabalhos" className="tt-secao__titulo">
          {pastaAberta === null ? "Todos os trabalhos" : "Nesta pasta"}
        </h2>
        <span className="tt-secao__resto" />
        <span className="tt-busca" ref={lugarDaBusca}>
          <CampoDeBusca rotulo="Buscar trabalho" placeholder="Buscar trabalho" value={busca} onChange={setBusca} />
        </span>
        <BotaoDeMenu
          texto={rotuloDaOrdem}
          nome="Ordenar os trabalhos"
          itens={() =>
            ORDENS.map((o): ItemDoMenu => ({
              tipo: "item",
              id: o.valor,
              rotulo: o.rotulo,
              marcado: o.valor === ordem,
              aoEscolher: () => {
                setOrdem(o.valor);
                gravarOrdem(o.valor);
                if (o.valor === "aberto") setAbertos(lerAbertos());
              },
            }))
          }
        />
        <span className="tt-vistas" role="group" aria-label="Ver os trabalhos">
          <BotaoDeIcone nome="Ver em prévias" icone="grade" ligado={vista === "previas"} onClick={() => (setVista("previas"), gravarVista("previas"))} />
          <BotaoDeIcone nome="Ver em lista" icone="lista" ligado={vista === "lista"} onClick={() => (setVista("lista"), gravarVista("lista"))} />
        </span>
        <Botao variante="quieto" icone="selecionar" aria-pressed={modoDeEscolha} onClick={() => (modoDeEscolha ? cancelarSelecao() : setSelecionando(true))}>
          Selecionar
        </Botao>
      </div>
      {daVista.length === 0 ? (
        busca.trim() ? (
          <Vazio titulo="Nenhum trabalho com esse nome" tamanho={64} nivel={3}>
            <Botao altura={36} onClick={limparABusca}>
              Limpar a busca
            </Botao>
          </Vazio>
        ) : pastaAberta !== null ? (
          <Vazio titulo="Esta pasta está vazia" nivel={3}>
            <Botao variante="principal" altura={36} icone="novo" onClick={aoNovoTrabalho}>
              Novo trabalho
            </Botao>
          </Vazio>
        ) : (
          <Vazio titulo="Nenhum trabalho ainda" tamanho={64} nivel={3} />
        )
      ) : vista === "lista" ? (
        lista
      ) : (
        cartoes
      )}
    </section>
  );

  return (
    <div className="tt-tela" onKeyDown={(e) => e.key === "Escape" && modoDeEscolha && !menu && !janela && (e.preventDefault(), cancelarSelecao())}>
      {vazioDeTudo ? (
        // R18c: o título da aba fica onde fica com trabalhos, e o vazio na mesma altura das outras abas.
        <div className="vazio-de-aba">
        <div className="tt-cabeca">
          <h1 className="tt-cabeca__titulo">Trabalhos</h1>
        </div>
        <Vazio titulo="Nenhum trabalho ainda">
          {/* R8f (linha 43): a mesma ordem do alto da tela, com o principal à direita. */}
          <Botao altura={36} icone="importar" onClick={aoImportar}>
            Importar…
          </Botao>
          <Botao variante="principal" altura={36} icone="novo" onClick={aoNovoTrabalho}>
            Novo trabalho
          </Botao>
        </Vazio>
        </div>
      ) : (
        <>
          <div className="tt-cabeca">
            {pastaAberta === null ? (
              <h1 className="tt-cabeca__titulo">Trabalhos</h1>
            ) : (
              <nav className="tt-caminho" aria-label="Onde você está">
                <button type="button" className="tt-caminho__inicio" data-alvo={alvo === null ? "" : undefined} data-destino="" onClick={() => irParaPasta(null)}>
                  Trabalhos
                </button>
                <Icone nome="seta-direita" />
                <span className="tt-pasta__icone" data-cor={corDaPasta(dados, pastaAberta)} aria-hidden="true">
                  <Icone nome="pasta" />
                </span>
                <h1 className="tt-cabeca__titulo">{pastaAberta}</h1>
                <span className="tt-mais" data-aceso={menu?.tipo === "pasta" && menu.pasta === pastaAberta ? "" : undefined}>
                  <BotaoDeIcone
                    nome={`Mais opções da pasta ${pastaAberta}`}
                    icone="mais"
                    aria-haspopup="menu"
                    aria-expanded={menu?.tipo === "pasta" && menu.pasta === pastaAberta}
                    data-aceso={menu?.tipo === "pasta" && menu.pasta === pastaAberta ? "" : undefined}
                    onClick={(e) => {
                      const el = e.currentTarget;
                      setMenu((atual) => (atual?.tipo === "pasta" ? null : { tipo: "pasta", pasta: pastaAberta, ancora: el }));
                    }}
                  />
                </span>
              </nav>
            )}
            <span className="tt-cabeca__resto" />
            <Botao altura={36} icone="importar" onClick={aoImportar}>
              Importar…
            </Botao>
            <Botao altura={36} variante="principal" icone="novo" onClick={aoNovoTrabalho}>
              Novo trabalho
            </Botao>
          </div>
          {lidos ? (
            <div className="tt-lidos">
              {secaoDasPastas}
              {secaoDosTrabalhos}
            </div>
          ) : esperaDosTrabalhos.visivel ? (
            <p className="tt-procurando">
              <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
              Procurando os trabalhos
            </p>
          ) : null}
        </>
      )}

      {modoDeEscolha ? (
        <CartaoDeSelecionar
          quantos={escolhidos.size}
          todos={daVista.length}
          aoSelecionarTodos={() => setEscolhidos(new Set(daVista.map((l) => l.arquivo)))}
          itensDeMover={() => itensDeMover([...escolhidos])}
          aoApagar={() => apagar([...escolhidos])}
          aoCancelar={cancelarSelecao}
        />
      ) : null}

      {menu && ancoraDoMenu ? (
        <Menu
          key={`${menu.tipo}-${menu.tipo === "trabalho" ? menu.linha.arquivo : menu.tipo === "pasta" ? menu.pasta : "mover"}`}
          rotulo={menu.tipo === "trabalho" ? `Mais opções de ${nomeDaLinha(menu.linha)}` : menu.tipo === "pasta" ? `Mais opções da pasta ${menu.pasta}` : "Mover para"}
          largura={236}
          ancora={ancoraDoMenu}
          itens={menu.tipo === "trabalho" ? itensDoTrabalho(menu.linha) : menu.tipo === "pasta" ? itensDaPasta(menu.pasta) : itensDeMover(menu.arquivos)}
          aoFechar={() => setMenu(null)}
        />
      ) : null}

      {janela?.tipo === "nova-pasta" ? (
        <JanelaDoNome titulo="Nova pasta" rotuloDoCampo="Nome da pasta" inicial="" problema={(n) => problemaDoNomeDaPasta(n, pastas)} botao="Criar a pasta" aoConfirmar={(n) => criarPasta(n, janela.depois)} aoCancelar={() => setJanela(null)} />
      ) : janela?.tipo === "renomear-pasta" ? (
        <JanelaDoNome
          titulo={`Renomear a pasta ${nomeEntreAspas(janela.pasta)}`}
          rotuloDoCampo="Nome da pasta"
          inicial={janela.pasta}
          problema={(n) => problemaDoNomeDaPasta(n, pastas, janela.pasta)}
          botao="Renomear"
          aoConfirmar={(n) => renomearPasta(janela.pasta, n)}
          aoCancelar={() => setJanela(null)}
        />
      ) : janela?.tipo === "renomear-trabalho" ? (
        <JanelaDoNome titulo="Renomear o trabalho" rotuloDoCampo="Nome do trabalho" inicial={janela.nome ?? janela.linha.trabalho?.nome ?? ""} botao="Renomear" aoConfirmar={(n) => renomearTrabalho(janela.linha, n)} aoCancelar={() => setJanela(null)} />
      ) : janela?.tipo === "apagar-pasta" ? (
        <JanelaDeApagarPasta pasta={janela.pasta} quantos={trabalhosDaPasta(linhas, janela.pasta).length} aoConfirmar={() => void apagarAPasta(janela.pasta)} aoCancelar={() => setJanela(null)} />
      ) : null}
      {perguntaDoNome}
      {exportarDe ? (
        <ExportarSemAbrir
          key={exportarDe}
          arquivo={exportarDe}
          aoFechar={() => setExportarDe(null)}
          aoTentarDeNovo={() => setExportarDe(exportarDe)}
          {...pecasDoExportar}
        />
      ) : null}
      {destravando ? (
        <JanelaDestravar
          linhas={destravando.linhas}
          outras={destravando.outras}
          aoCancelar={() => setDestravando(null)}
          aoDestravar={(escolhas) => void terminarODestravar(destravando.arquivo, destravando.trabalho.nome, destravando, escolhas)}
        />
      ) : null}
      {etiquetaNaTela}
    </div>
  );
}

/** Enquanto a prévia de um trabalho está sendo feita: o carregando pequeno, se a espera aparecer. */
function PreviaFazendo() {
  const espera = useEspera(true);
  if (!espera.visivel) return null;
  return (
    <span className="tt-cartao__fazendo">
      <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
    </span>
  );
}

interface PropsDoCartaoDeSelecionar {
  quantos: number;
  todos: number;
  aoSelecionarTodos: () => void;
  itensDeMover: () => ItemDoMenu[];
  aoApagar: () => void;
  aoCancelar: () => void;
}

/** O cartão de Selecionar (R4c, R4b-4): flutua no pé da tela, como o do aviso, com o número de escolhidos e as ações. */
function CartaoDeSelecionar({ quantos, todos, aoSelecionarTodos, itensDeMover, aoApagar, aoCancelar }: PropsDoCartaoDeSelecionar) {
  return (
    <div className="tt-selecionar" role="region" aria-label="Trabalhos escolhidos">
      <span className="tt-selecionar__quantos" aria-live="polite">
        {quantos === 0 ? "Nenhum escolhido" : quantos === 1 ? "1 escolhido" : `${quantos} escolhidos`}
      </span>
      <Botao variante="quieto" altura={28} disabled={quantos === todos} onClick={aoSelecionarTodos}>
        Selecionar todos
      </Botao>
      {quantos > 0 ? <BotaoDeMenu texto="Mover para" nome="Mover os escolhidos para" icone="pasta" itens={itensDeMover} /> : null}
      <BotaoDeIcone nome={quantos === 1 ? "Apagar o escolhido" : "Apagar os escolhidos"} icone="apagar" perigoso disabled={quantos === 0} onClick={aoApagar} />
      <Botao variante="quieto" altura={28} onClick={aoCancelar}>
        Cancelar
      </Botao>
    </div>
  );
}
