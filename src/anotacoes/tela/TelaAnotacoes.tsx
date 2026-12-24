// A aba Anotações (R15c): a lista das páginas à esquerda e a página aberta. Sem nenhuma, a primeira vez, na tela inteira.
//
// A página nasce com a primeira letra: até lá ela só existe aqui, como `{ tipo: "nova", dono }`. O `vez` de quem está aberto é a
// chave do editor: ele não muda quando a página nasce, e o cursor não sai do lugar.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { armazenamento, caminhoNaPasta, rodandoNoPrograma } from "../../arquivos/armazenamento";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { obraDaBiblioteca } from "../../biblioteca/biblioteca";
import { avisar } from "../../pecas/Aviso";
import { Botao } from "../../pecas/Botao";
import { nomeEntreAspas } from "../../percurso/aspas";
import type { ComecoDoTrabalho } from "../../telas/comecar/JanelaNovoTrabalho";
import { estiloDoUltimoTrabalho } from "../../telas/obras/TelaBiblioteca";
import { adicionarAoTrabalho, avisoDasAdicionadas } from "../../telas/obras/adicionar-ao-trabalho";
import type { AlvoDoPopUp } from "../lendo/conversa";
import { abrirAnotarLendo, alvoDaPagina } from "../lendo/principal";
import type { DonoDaPagina } from "../modelo";
import type { FormatoDaPagina } from "../exportar";
import { comAsAnotacoes } from "../fichamento";
import { ligarAUmaObra, nomeDaObra, paginaDaObra } from "../mudancas";
import { alvoDoDono, donoDoTrabalho, esquecerOErroAvisado, FONTES, useAvisoDeNaoGravar, useDadosDasAnotacoes, type Fontes } from "./dados";
import { JanelaDeImportarAnotacoes } from "./JanelaDeImportarAnotacoes";
import { avisarDaImportacao, escolherParaImportar, exportarPagina, exportarTudo, GUARDA_DE_FORA, type GuardaDeFora } from "./levar";
import { ListaDePaginas } from "./ListaDePaginas";
import { chaveDoAlvo, comAno, gruposDaLista, linhasDosGrupos, nomeDaPagina, type Alvo } from "./lista";
import type { FiltroDasAnotacoes } from "./menus";
import { NaoAbriu } from "./NaoAbriu";
import { ObraNaJanela } from "./ObraNaJanela";
import { PaginaAberta, type ControleDaPagina } from "./PaginaAberta";
import { PrimeiraVez } from "./PrimeiraVez";

/** De onde se chega: a obra aberta na Biblioteca, o ⋯ de um trabalho ou "Abrir a página", no pop-up "Anotar lendo" (R15e). */
export type PedidoDePagina = { tipo: "obra"; codigo: string } | { tipo: "trabalho"; arquivo: string } | { tipo: "do-pop-up"; alvo: AlvoDoPopUp };

interface Props {
  fontes?: Fontes;
  /** O que abrir ao chegar. Sem isto, a última página aberta ou a primeira da lista. */
  pedido?: PedidoDePagina;
  aoAbrirTrabalho: (arquivo: string) => void;
  /** Abre a Biblioteca com a obra já aberta; `nome` é o da página, para o "Voltar a…". */
  aoVerNaBiblioteca: (obra: string, nome: string) => void;
  /** Abre a Biblioteca filtrada pela etiqueta: "3 obras sem anotações" (R15g). */
  aoVerAEtiqueta?: (etiqueta: string) => void;
  /** Há uma página na tela: a barra de estado dela toma o lugar do pé da tela. */
  aoTerPagina?: (tem: boolean) => void;
  /** "Criar fichamento…" (R15f): abre a janela "Novo trabalho" já preenchida. */
  aoCriarFichamento?: (comeco: ComecoDoTrabalho) => void;
  /** Só os testes trocam. */
  deFora?: GuardaDeFora;
  guarda?: Parameters<typeof adicionarAoTrabalho>[0];
}

interface Aberta {
  alvo: Alvo;
  vez: number;
  rolagem?: number;
  /** O cursor entra na página, ou num bloco dela. */
  focar?: boolean;
  bloco?: string;
  /** A página nasceu pelo pop-up, com esta aberta: se ela sair ("Desfazer"), volta a ser a que ainda não nasceu. */
  era?: Extract<Alvo, { tipo: "nova" }>;
}

/** A última página aberta: trocar de aba e voltar traz a ela, no mesmo ponto. */
let lembrada: { alvo: Alvo; rolagem: number } | null = null;
let contador = 0;

/** Só os testes: como se o programa tivesse acabado de abrir. */
export function esquecerAUltimaPagina() {
  lembrada = null;
  esquecerOErroAvisado();
}

export function TelaAnotacoes({ fontes = FONTES, pedido, aoAbrirTrabalho, aoVerNaBiblioteca, aoVerAEtiqueta, aoTerPagina, aoCriarFichamento, deFora = GUARDA_DE_FORA, guarda = armazenamento }: Props) {
  const dados = useDadosDasAnotacoes(fontes);
  const { loja, estado, anotacoes, problemas, biblioteca } = dados;
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const [pedidoPorAtender, setPedidoPorAtender] = useState(pedido ?? null);
  // Um pedido pode chegar com a aba já aberta.
  const [visto, setVisto] = useState(pedido);
  if (pedido !== visto) {
    setVisto(pedido);
    setPedidoPorAtender(pedido ?? null);
  }
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroDasAnotacoes>(null);
  const [janela, setJanela] = useState<{ codigo?: string } | null>(null);
  const [importando, setImportando] = useState<File[] | null>(null);
  const pagina = useRef<ControleDaPagina>(null);

  const abrir = useCallback((alvo: Alvo, como: Omit<Aberta, "alvo" | "vez"> = {}) => setAberta({ alvo, vez: ++contador, ...como }), []);

  // ---- o que está aberto agora ---------------------------------------------------------------------------------------

  const pronta = estado?.tipo === "pronta";
  const existe = (a: Alvo) => (a.tipo === "pagina" ? anotacoes.has(a.codigo) : a.tipo === "nova" || problemas.some((p) => p.arquivo === a.arquivo));
  const primeira = () => linhasDosGrupos(gruposDaLista(dados))[0]?.alvo;
  /** O que mostrar enquanto nada foi escolhido, ou se o que estava aberto não existe mais. */
  const deEntrada = (): Aberta | null => {
    if (lembrada && existe(lembrada.alvo)) return { alvo: lembrada.alvo, vez: ++contador, rolagem: lembrada.rolagem };
    const alvo = primeira();
    return alvo ? { alvo, vez: ++contador } : null;
  };
  // Um pedido espera o que ele precisa para achar a página: a Biblioteca, ou a lista dos trabalhos.
  let atual = aberta;
  if (pronta) {
    if (pedidoPorAtender?.tipo === "do-pop-up") {
      // A página de um trabalho só se reconhece com a pasta lida.
      const jaDa = pedidoPorAtender.alvo.tipo !== "trabalho" || dados.pastaLida;
      const x = pedidoPorAtender.alvo;
      const t = x.tipo === "trabalho" ? dados.trabalhos?.find((l) => l.arquivo === x.trabalho.arquivo && l.trabalho?.criadoEm === x.trabalho.criadoEm) : undefined;
      const daqui: Alvo =
        x.tipo === "pagina"
          ? { tipo: "pagina", codigo: x.codigo }
          : alvoDoDono(dados, x.tipo === "obra" ? { tipo: "obra", obra: x.obra } : x.tipo === "trabalho" ? ((t && donoDoTrabalho(t)) ?? { tipo: "trabalho", ...x.trabalho }) : { tipo: "ninguem", titulo: "" });
      // Já aberta: fica no ponto em que está.
      if (jaDa && existe(daqui) && (!aberta || chaveDoAlvo(daqui, dados.deHoje) !== chaveDoAlvo(aberta.alvo, dados.deHoje))) {
        atual = { alvo: daqui, vez: ++contador };
        setAberta(atual);
      }
      if (jaDa) setPedidoPorAtender(null);
    } else if (pedidoPorAtender) {
      const obra = pedidoPorAtender.tipo === "obra" && biblioteca ? obraDaBiblioteca(biblioteca, pedidoPorAtender.codigo) : undefined;
      const t = pedidoPorAtender.tipo === "trabalho" ? dados.trabalhos?.find((x) => x.arquivo === pedidoPorAtender.arquivo) : undefined;
      const dono = obra ? ({ tipo: "obra", obra: { codigo: obra.codigo, nome: nomeDaObra(obra.obra) } } as const) : t ? donoDoTrabalho(t) : null;
      if (dono) {
        const alvo = alvoDoDono(dados, dono);
        atual = { alvo, vez: ++contador, focar: alvo.tipo === "nova" };
        setAberta(atual);
        setPedidoPorAtender(null);
      } else if (pedidoPorAtender.tipo === "trabalho" ? dados.pastaLida : !!biblioteca) setPedidoPorAtender(null);
    } else if (aberta?.alvo.tipo === "nova" && aberta.alvo.dono.tipo !== "ninguem" && alvoDoDono(dados, aberta.alvo.dono).tipo === "pagina") {
      atual = { ...aberta, alvo: alvoDoDono(dados, aberta.alvo.dono), era: aberta.alvo };
      setAberta(atual);
    } else if (aberta?.era && !existe(aberta.alvo)) {
      const { era, ...resto } = aberta;
      atual = { ...resto, alvo: era };
      setAberta(atual);
    } else if (!aberta || !existe(aberta.alvo)) {
      atual = deEntrada();
      if (atual || aberta) setAberta(atual);
    }
  }
  const alvo = atual?.alvo ?? null;
  const paginaAberta = alvo?.tipo === "pagina" ? (anotacoes.get(alvo.codigo) ?? null) : null;
  const dono = paginaAberta?.dono ?? (alvo?.tipo === "nova" ? alvo.dono : null);
  const nome = dono ? nomeDaPagina(dono, dados) : "";

  // Trocar de aba e voltar traz à mesma página. A que não nasceu só fica se foi dela que se saiu para a Biblioteca.
  const saida = useRef({ alvo, comANova: false });
  saida.current.alvo = alvo;
  useLayoutEffect(() => {
    const s = saida.current;
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const rolagem = pagina.current?.rolagem() ?? 0;
      lembrada = s.alvo && (s.alvo.tipo !== "nova" || s.comANova) ? { alvo: s.alvo, rolagem } : null;
    };
  }, []);

  const vez = atual?.vez;
  useEffect(() => {
    if (atual?.bloco) pagina.current?.irAoBloco(atual.bloco);
    else if (atual?.focar) pagina.current?.focar();
    // só ao abrir outra
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez]);

  // A página que o pop-up fez nascer: o que se escrever aqui vai para ela, e não para uma segunda.
  const codigoAberto = alvo?.tipo === "pagina" ? alvo.codigo : null;
  useLayoutEffect(() => {
    if (codigoAberto) pagina.current?.adotar(codigoAberto);
  }, [codigoAberto]);

  const temPagina = !!alvo;
  useLayoutEffect(() => {
    aoTerPagina?.(temPagina);
    return () => aoTerPagina?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temPagina]);

  useAvisoDeNaoGravar(loja);

  // ---- as ações ------------------------------------------------------------------------------------------------------

  const abrirDono = (d: DonoDaPagina) => abrir(alvoDoDono(dados, d), { focar: true });
  const abrirATrabalho = (arquivo: string) => {
    const t = dados.trabalhos?.find((x) => x.arquivo === arquivo);
    const d = t && donoDoTrabalho(t);
    if (!d) return;
    const a = alvoDoDono(dados, d);
    abrir(a, { focar: a.tipo === "nova" });
  };

  const apagar = () => {
    if (!paginaAberta) return;
    const { codigo } = paginaAberta;
    const apagada = loja.apagarPagina(codigo);
    if (!apagada) return;
    let desfeito = false;
    avisar({
      texto: `A página de ${nome} foi para a Lixeira`,
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            desfeito = true;
            if (apagada.desfazer()) abrir({ tipo: "pagina", codigo });
          },
        },
      ],
      aoSumir: () => {
        if (desfeito) return;
        void apagada.mandar().then((motivo) => motivo && avisar({ texto: `Não consegui mandar a página para a Lixeira: ${motivo}.`, erro: true }));
      },
    });
    lembrada = null;
  };

  const ligar = (codigo: string) => {
    const o = biblioteca && obraDaBiblioteca(biblioteca, codigo);
    if (!o) return;
    const obra = { codigo: o.codigo, nome: nomeDaObra(o.obra) };
    if (!paginaAberta) return abrirDono({ tipo: "obra", obra });
    const daqui = paginaAberta.codigo;
    const feito = loja.mudar((a, ao) => {
      const r = ligarAUmaObra(a, daqui, obra, ao);
      return { anotacoes: r?.anotacoes ?? a, valor: r };
    })?.valor;
    if (!feito) return void avisar({ texto: `A página de ${comAno(dados.chamar(obra))} não abre, e por isso não recebe estas anotações.`, erro: true });
    abrir({ tipo: "pagina", codigo: feito.fica });
    if (!feito.juntou) return;
    avisar({
      texto: `As anotações foram para a página de ${comAno(dados.chamar(obra))}`,
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            loja.mudar((a, ao) => ({ anotacoes: feito.volta(a, ao.agora), valor: null }));
            abrir({ tipo: "pagina", codigo: daqui });
          },
        },
      ],
    });
  };

  const adicionar = async (codigo: string, t: LinhaDoPainel) => {
    const o = biblioteca && obraDaBiblioteca(biblioteca, codigo);
    const noTrabalho = t.trabalho?.nome ?? t.arquivo;
    if (!o) return;
    try {
      avisar({ texto: avisoDasAdicionadas(await adicionarAoTrabalho(guarda, t.arquivo, [o]), noTrabalho), acoes: [{ rotulo: "Abrir", aoClicar: () => aoAbrirTrabalho(t.arquivo) }] });
      dados.relerOsTrabalhos();
    } catch (e) {
      avisar({ texto: `Não consegui adicionar a obra a ${nomeEntreAspas(noTrabalho)}: ${(e as Error).message}.`, erro: true });
    }
  };

  const lojas = { biblioteca: fontes.biblioteca, anotacoes: loja };
  const importar = async () => {
    // A lista da pasta pode ainda não ter chegado; se ela não abre, as páginas dos trabalhos ficam com o nome guardado.
    const arquivos = await escolherParaImportar(lojas, async () => dados.trabalhos ?? (await fontes.lerTrabalhos().catch(() => [])), deFora);
    if (arquivos) setImportando(arquivos);
  };
  const exportar = (formato: FormatoDaPagina) => {
    if (!paginaAberta) return;
    const estilo = async () => {
      const linhas = dados.trabalhos ?? (await fontes.lerTrabalhos().catch(() => []));
      return estiloDoUltimoTrabalho(linhas.flatMap((l) => (l.trabalho ? [{ ...l.trabalho, modificado: l.modificado }] : [])));
    };
    void exportarPagina(formato, paginaAberta, dados, estilo, deFora);
  };
  const criarFichamento = (codigo: string) => {
    const o = biblioteca && obraDaBiblioteca(biblioteca, codigo);
    if (!o) return;
    aoCriarFichamento?.({
      tipo: "fichamento",
      titulo: `Fichamento: ${o.obra.titulo ?? ""}`,
      // As anotações e a Biblioteca como estiverem na hora de criar.
      completar: (t) => comAsAnotacoes(t, codigo, paginaDaObra(loja.atual() ?? new Map(), codigo, dados.deHoje) ?? null, fontes.biblioteca.atual() ?? biblioteca),
    });
  };

  // ---- a tela --------------------------------------------------------------------------------------------------------

  if (estado?.tipo === "indisponivel")
    return (
      <div className="an-primeira">
        <NaoAbriu titulo="As anotações não abriram" erro={estado.erro}>
          <Botao altura={36} onClick={dados.tentarDeNovo}>
            Tentar de novo
          </Botao>
        </NaoAbriu>
      </div>
    );
  // As anotações carregam com o programa: quase nunca há o que esperar, e a tela não pisca um "nenhuma anotação".
  if (!estado) return <div className="an-primeira" aria-busy="true" />;

  const comProblema = alvo?.tipo === "problema" ? problemas.find((p) => p.arquivo === alvo.arquivo) : undefined;
  return (
    <>
      {alvo ? (
        <div className="an-tela">
          <ListaDePaginas
            dados={dados}
            aberta={chaveDoAlvo(alvo, dados.deHoje)}
            nova={alvo.tipo === "nova" ? alvo.dono : null}
            busca={busca}
            aoBuscar={setBusca}
            filtro={filtro}
            aoFiltrar={setFiltro}
            {...(aoVerAEtiqueta ? { aoVerAEtiqueta } : {})}
            aoAbrir={(a) => chaveDoAlvo(a) !== chaveDoAlvo(alvo) && abrir(a)}
            aoNovaPagina={abrirDono}
            aoNovaObra={() => setJanela({})}
            aoImportar={() => void importar()}
            aoExportarTudo={() => void exportarTudo(dados, deFora)}
          />
          {comProblema ? (
            <div className="an-pagina an-pagina--parada">
              <NaoAbriu titulo="Esta página não abriu" erro={comProblema.erro}>
                {rodandoNoPrograma ? (
                  <Botao altura={36} icone="mostrar-na-pasta" onClick={() => void mostrarNaPasta(comProblema.arquivo)}>
                    Mostrar na pasta
                  </Botao>
                ) : null}
              </NaoAbriu>
            </div>
          ) : dono ? (
            <PaginaAberta
              key={atual!.vez}
              ref={pagina}
              dados={dados}
              dono={dono}
              pagina={paginaAberta}
              {...(atual!.rolagem ? { rolagemInicial: atual!.rolagem } : {})}
              aoNascer={(codigo) => setAberta((a) => (a ? { ...a, alvo: { tipo: "pagina", codigo } } : a))}
              aoAbrirPagina={(codigo, bloco) => abrir({ tipo: "pagina", codigo }, bloco ? { bloco } : {})}
              aoAbrirATrabalho={abrirATrabalho}
              aoVerNaBiblioteca={(obra) => {
                saida.current.comANova = true;
                aoVerNaBiblioteca(obra, nome);
              }}
              aoIrAoTrabalho={aoAbrirTrabalho}
              aoEditarAObra={(codigo) => setJanela({ codigo })}
              aoAdicionar={(obra, t) => void adicionar(obra, t)}
              aoLigar={ligar}
              aoApagar={apagar}
              {...(aoCriarFichamento ? { aoCriarFichamento: criarFichamento } : {})}
              aoExportar={exportar}
              aoAnotarLendo={() => void abrirAnotarLendo({ alvo: alvoDaPagina(dono, paginaAberta?.codigo ?? null) })}
            />
          ) : null}
        </div>
      ) : (
        <PrimeiraVez dados={dados} aoAbrir={abrirDono} aoNovaObra={() => setJanela({})} aoImportar={() => void importar()} aoAnotarLendo={() => void abrirAnotarLendo({ alvo: null, abrirAoSalvar: true })} />
      )}
      {importando ? (
        <JanelaDeImportarAnotacoes
          arquivos={importando}
          dados={dados}
          lojas={lojas}
          aoImportar={(feita) => {
            // Uma página só: ela abre, com o que entrou.
            if (feita.ok && feita.paginas.length === 1 && feita.paginas[0] !== codigoAberto) abrir({ tipo: "pagina", codigo: feita.paginas[0] });
            avisarDaImportacao(feita);
          }}
          aoFechar={() => setImportando(null)}
        />
      ) : null}
      {janela ? (
        <ObraNaJanela
          dados={dados}
          loja={fontes.biblioteca}
          {...(janela.codigo ? { codigo: janela.codigo } : {})}
          aoSalvar={(codigo) => {
            if (janela.codigo) return;
            const o = fontes.biblioteca.atual() && obraDaBiblioteca(fontes.biblioteca.atual()!, codigo);
            if (o) abrirDono({ tipo: "obra", obra: { codigo, nome: nomeDaObra(o.obra) } });
          }}
          aoFechar={() => setJanela(null)}
          aoReabrir={() => setJanela(janela)}
        />
      ) : null}
    </>
  );
}

async function mostrarNaPasta(arquivo: string) {
  try {
    await armazenamento.mostrarArquivo(caminhoNaPasta(await armazenamento.pasta(), `Arquivos do Apud/Anotações/${arquivo}`));
  } catch (e) {
    avisar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.`, erro: true });
  }
}
