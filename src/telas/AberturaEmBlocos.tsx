import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  adicionarAAbertura,
  ehFolhaMontada,
  temTextoNaAbertura,
  tirarDaAbertura,
  type Abertura,
  type Bloco,
  type BlocoDaAbertura,
  type DadosDoTrabalho,
  type FichaCatalografica,
  type FolhaMontada,
  type NomeDaFaixa,
  type Resumo,
  type RotulosDoResumo,
  type TipoDaAbertura,
} from "../documento/modelo";
import CampoDeParagrafos from "../editor/CampoDeParagrafos";
import { Icone } from "../editor/icones";
import { enderecoDaImagem, escolherArquivo, ImagemRecusada, lerFichaDoArquivo, TIPOS_DA_FICHA } from "../editor/imagens";
import { nomeDoIdiomaNoModelo } from "../conversor/abertura";
import { comecaEmPaginaNovaNaAbertura } from "../conversor/abertura";
import type { ListaDaIlustracao } from "../modelos/ilustracoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import {
  chaveDoBloco,
  comPaginaNova,
  descricaoDaFicha,
  formaDaFicha,
  linhasDaLista,
  linhasDePaginaNova,
  listaSemNada,
  nomeDoBlocoDaAbertura,
  opcoesDeAdicionar,
  situacaoDoBloco,
  resumoDoBlocoNovo,
  notaDaNorma,
  quemPede,
  temEscolhaDePaginaNova,
  type FolhaComPecas,
} from "./abertura";
import type { MudarTodos } from "../editor/Ajustes";
import type { LugarNaAbertura } from "./alvo-da-abertura";
import FolhaEmFaixas, { type Arrumar } from "./FolhaEmFaixas";
import { comFaixas, copiaDasFaixas, ehFolhaEmFaixas, folhaArrumada, folhasComLogo, HistoricoDaArrumacao, logoDoTrabalho, trocarImagemDaLogo } from "./pecas";
import type { ImagensNoEditor } from "../editor/imagens";
import { IDIOMAS_DO_RESUMO, palavrasChaveDoTexto, palavrasChaveParaTexto } from "./trabalho";

interface Props {
  abertura: Abertura;
  dados: DadosDoTrabalho;
  nomeDaNorma: string;
  modelo: ModeloResolvido;
  /**
   * Muda a abertura. Com `redesenhar`, a área se desenha de novo (pôr e tirar
   * blocos, trocar o idioma); escrever num texto não precisa, porque o campo já
   * mostra o que foi escrito.
   */
  aoMudar: (fazer: (a: Abertura) => Abertura, redesenhar: boolean) => void;
  /** Uma peça da capa, da folha de rosto ou da página de título mudou um dado do trabalho. */
  aoMudarDados: (d: DadosDoTrabalho) => void;
  /** Muda quando o menu Modelo › Adicionar à abertura… é escolhido: a lista abre. */
  pedidoDeAdicionar?: number;
  /** "Todos os iguais" no ⚙ de uma peça da capa: vai para as escolhas do trabalho. */
  aoMudarTodos?: MudarTodos;
  /** As imagens do trabalho (as das figuras): a logo da capa fica ali. */
  imagens: ImagensNoEditor;
  /** "Mais opções…" de um bloco ou de uma peça: abre o painel completo nele, no modo da janelinha. */
  aoAbrirPainel?: (lugar: LugarNaAbertura, modo: "todos" | "este") => void;
  /** O texto de agora, para as listas de ilustrações e de tabelas mostrarem as linhas. */
  lerBlocos?: () => Bloco[];
  /** Avisa quando o texto muda (as listas se refazem depois de uma pausa). */
  mudancas?: EventTarget;
}

/**
 * A Abertura em blocos (etapa 3, parte 3a): o que vem antes do texto, no alto
 * do editor, como blocos (decisões 12 e 16 e a proposta de 24/11/2026). Cada
 * bloco tem a etiqueta na margem e o ⚙, como os do texto, mas não se arrasta:
 * a ordem é da norma. "Adicionar à abertura" põe um bloco; "Tirar da abertura",
 * no ⚙, tira e guarda o que foi escrito.
 */
export default function AberturaEmBlocos({ abertura, dados, nomeDaNorma, modelo, aoMudar, aoMudarDados, pedidoDeAdicionar = 0, aoMudarTodos, imagens, aoAbrirPainel, lerBlocos, mudancas }: Props) {
  const [menuAberto, setMenuAberto] = useState(false);
  // A Abertura se recolhe numa linha só (a seta no divisor), para escrever o texto sem ela à vista.
  const [aberta, setAberta] = useState(true);
  const [ajustes, setAjustes] = useState<string | null>(null);
  const secao = useRef<HTMLElement>(null);
  const opcoes = opcoesDeAdicionar(abertura, modelo);
  const blocos = abertura.blocos;
  // Depois de pôr um bloco, o cursor vai para o primeiro campo dele.
  const focarDepois = useRef<string | null>(null);

  useEffect(() => {
    if (!pedidoDeAdicionar) return;
    setAberta(true);
    setMenuAberto(true);
    secao.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, [pedidoDeAdicionar]);

  useLayoutEffect(() => {
    const chave = focarDepois.current;
    if (!chave) return;
    focarDepois.current = null;
    const el = secao.current?.querySelector<HTMLElement>(`[data-chave="${chave}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
    // O texto do bloco (o campo do TipTap aparece um instante depois) ou, nas folhas, a primeira peça.
    let tentativas = 10;
    const focar = () => {
      const alvo = el?.querySelector<HTMLElement>(".campo-da-abertura") ?? (el?.querySelector(".ab-folha") ? el.querySelector<HTMLElement>(".ab-peca") : null);
      if (alvo) alvo.focus();
      else if (tentativas-- > 0) requestAnimationFrame(focar);
      else el?.querySelector<HTMLElement>(".ab-engrenagem")?.focus();
    };
    focar();
  });

  const adicionar = (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo) => {
    setAberta(true);
    let nova: Abertura | null = null;
    aoMudar((a) => (nova = adicionarAAbertura(a, tipo, idioma, rotulos)), true);
    setMenuAberto(false);
    if (nova) {
      const n = nova as Abertura;
      const i = n.blocos.findIndex((b) => b.tipo === tipo && (tipo !== "resumo" || (b as Resumo).idioma === idioma));
      if (i >= 0) focarDepois.current = chaveDoBloco(n.blocos, i);
    }
  };

  const tirar = (indice: number) => {
    setAjustes(null);
    aoMudar((a) => tirarDaAbertura(a, indice), true);
  };

  // O desfazer da arrumação da capa e da folha de rosto (só as faixas; Ctrl+Z na folha).
  const historico = useRef(new HistoricoDaArrumacao());
  /** Muda as faixas de uma folha, guardando como estavam para o Ctrl+Z. */
  const arrumarFolha = (indice: number, fazer: (b: FolhaMontada) => FolhaMontada) =>
    aoMudar((a) => {
      const b = a.blocos[indice];
      if (!b || !ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return a;
      const novo = fazer(b);
      if (JSON.stringify(novo.faixas) === JSON.stringify(b.faixas)) return a;
      historico.current.guardar(a, [b.tipo]);
      return { ...a, blocos: a.blocos.map((x, i) => (i === indice ? novo : x)) };
    }, true);
  /** A logo com outra imagem, nas duas folhas (o Ctrl+Z traz a de antes). */
  const trocarLogo = (imagem: string) =>
    aoMudar((a) => {
      const folhas = folhasComLogo(a);
      if (!folhas.length) return a;
      historico.current.guardar(a, folhas);
      return trocarImagemDaLogo(a, imagem);
    }, true);
  const desfazer = () => aoMudar((a) => historico.current.desfazer(a) ?? a, true);
  const refazer = () => aoMudar((a) => historico.current.refazer(a) ?? a, true);

  /** Muda um bloco sem redesenhar (o texto que a pessoa digita). */
  const mudarBloco = (indice: number, fazer: (b: BlocoDaAbertura) => BlocoDaAbertura, redesenhar = false) =>
    aoMudar((a) => ({ ...a, blocos: a.blocos.map((b, i) => (i === indice ? fazer(b) : b)) }), redesenhar);

  const linhas = linhasDePaginaNova(blocos, modelo);
  const quantos = blocos.length === 1 ? "1 elemento" : `${blocos.length} elementos`;

  return (
    <section ref={secao} className={`ab ${aberta ? "" : "recolhida"}`} aria-label="Abertura do trabalho">
      <div className="ab-divisor">
        <button
          type="button"
          className="ab-recolher"
          aria-expanded={aberta}
          title={aberta ? "Recolher a abertura" : "Mostrar a abertura"}
          onClick={() => setAberta(!aberta)}
        >
          <span className={`ab-seta ${aberta ? "" : "fechada"}`} aria-hidden="true">
            <Icone nome="baixo" tamanho={14} />
          </span>
          <span className="ab-divisor-nome">Abertura</span>
          {!aberta && blocos.length > 0 && <span className="ab-quantos">{quantos}</span>}
        </button>
        <span className="ab-divisor-linha" aria-hidden="true" />
        <MenuDeAdicionar aberto={menuAberto} aoAlternar={setMenuAberto} opcoes={opcoes} nomeDaNorma={nomeDaNorma} aoEscolher={adicionar} />
      </div>
      {aberta && blocos.length === 0 && <p className="ab-vazia">Nada antes do texto. A capa, os resumos e o resto entram por “Adicionar à abertura”.</p>}
      {aberta &&
        blocos.map((b, i) => {
          const chave = chaveDoBloco(blocos, i);
          const linha = linhas[i];
          return (
            <div key={chave} className="ab-lugar">
              {linha && <LinhaDePaginaNova podeSair={linha.podeSair} nome={nomeDoBlocoDaAbertura(b)} aoTirar={() => mudarBloco(i, (x) => comPaginaNova(x, modelo, false), true)} />}
              <BlocoNaTela
                chave={chave}
                bloco={b}
                dados={dados}
                modelo={modelo}
                nomeDaNorma={nomeDaNorma}
                semIdentificacao={abertura.semIdentificacao}
                ajustesAbertos={ajustes === chave}
                aoAlternarAjustes={() => setAjustes((x) => (x === chave ? null : chave))}
                aoFecharAjustes={() => setAjustes(null)}
                aoTirar={() => tirar(i)}
                aoMudar={(fazer, redesenhar) => mudarBloco(i, fazer, redesenhar)}
                aoMudarDados={aoMudarDados}
                aoArrumar={(fazer) =>
                  arrumarFolha(i, (folha) => {
                    if (!ehFolhaEmFaixas(folha.tipo)) return folha;
                    const novas = fazer(copiaDasFaixas(modelo, folha.tipo, folha.faixas, dados));
                    return novas ? comFaixas(folha, novas, modelo, dados) : folha;
                  })
                }
                aoVoltarAoModelo={() => arrumarFolha(i, (folha) => comFaixas(folha, undefined, modelo))}
                aoMudarTodos={aoMudarTodos}
                aoAbrirPainel={aoAbrirPainel && ((lugar, modo) => aoAbrirPainel(lugar ? { tipo: "peça", bloco: i, ...lugar } : { tipo: "bloco", bloco: i }, modo))}
                aoAbrirCabecalho={aoAbrirPainel && (() => aoAbrirPainel({ tipo: "cabeçalho" }, "todos"))}
                aoDesfazer={desfazer}
                aoRefazer={refazer}
                imagens={imagens}
                logoDoTrabalho={logoDoTrabalho(abertura)}
                aoTrocarLogo={trocarLogo}
                lerBlocos={lerBlocos}
                mudancas={mudancas}
              />
            </div>
          );
        })}
      <div className="ab-divisor ab-divisor-texto">
        <span className="ab-divisor-nome">Texto</span>
        <span className="ab-divisor-linha" aria-hidden="true" />
      </div>
    </section>
  );
}

/**
 * A linha "Página nova" acima do bloco, como a dos títulos: clicar e apertar
 * Delete (ou Backspace) tira a página nova só deste bloco. Depois de um
 * elemento que ocupa a folha inteira, ela só mostra (não dá para tirar).
 */
function LinhaDePaginaNova({ podeSair, nome, aoTirar }: { podeSair: boolean; nome: string; aoTirar: () => void }) {
  if (!podeSair) {
    return (
      <div className="ab-pagina-nova fixa" title="Começa numa página nova: o elemento de cima ocupa a folha inteira.">
        <span>Página nova</span>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="ab-pagina-nova"
      aria-label={`Página nova antes de ${nome}. Aperte Delete para tirar.`}
      title="Clique e aperte Delete para tirar a página nova só deste bloco (ele fica na mesma página do anterior). Para pôr de volta, use o ⚙."
      onKeyDown={(ev) => {
        if (ev.key === "Delete" || ev.key === "Backspace") {
          ev.preventDefault();
          aoTirar();
        }
      }}
    >
      <span>Página nova</span>
    </button>
  );
}

// ---------------------------------------------------------------------------

function MenuDeAdicionar({
  aberto,
  aoAlternar,
  opcoes,
  nomeDaNorma,
  aoEscolher,
}: {
  aberto: boolean;
  aoAlternar: (aberto: boolean) => void;
  opcoes: ReturnType<typeof opcoesDeAdicionar>;
  nomeDaNorma: string;
  aoEscolher: (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo) => void;
}) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (!caixa.current?.contains(ev.target as Node)) aoAlternar(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        aoAlternar(false);
        caixa.current?.querySelector<HTMLElement>(".ab-adicionar")?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    // O foco vai para a primeira opção, para o teclado andar pela lista.
    caixa.current?.querySelector<HTMLElement>(".ab-opcao")?.focus();
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, aoAlternar]);

  const andar = (ev: React.KeyboardEvent) => {
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    const itens = Array.from(caixa.current?.querySelectorAll<HTMLElement>(".ab-opcao") ?? []);
    const atual = itens.indexOf(document.activeElement as HTMLElement);
    const proximo = (atual + (ev.key === "ArrowDown" ? 1 : -1) + itens.length) % itens.length;
    itens[proximo]?.focus();
  };

  return (
    <div className="ab-menu" ref={caixa}>
      <button type="button" className="ab-adicionar" aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => aoAlternar(!aberto)}>
        <Icone nome="mais" tamanho={15} /> Adicionar à abertura
      </button>
      {aberto && (
        <div id={id} className="ab-opcoes" role="menu" aria-label="Adicionar à abertura" onKeyDown={andar}>
          {opcoes.length === 0 ? (
            <p className="dica ab-opcoes-vazio">Tudo o que o modelo {nomeDaNorma} tem já está na abertura.</p>
          ) : (
            opcoes.map((o) => (
              <button key={`${o.tipo}-${o.idioma ?? ""}-${o.rotulos?.rotulo ?? ""}`} type="button" role="menuitem" className="ab-opcao" onClick={() => aoEscolher(o.tipo, o.idioma, o.rotulos)}>
                <span>{o.rotulo}</span>
                {o.dica && <span className="ab-opcao-dica">{o.dica}</span>}
                {o.guardado && <span className="ab-etiqueta">texto guardado</span>}
                {o.naoPedido && <span className="ab-etiqueta ab-etiqueta-nota">{quemPede(nomeDaNorma).replace(/^A /, "a ").replace(/^O /, "o ")} não pede</span>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

interface PropsDoBloco {
  chave: string;
  bloco: BlocoDaAbertura;
  dados: DadosDoTrabalho;
  modelo: ModeloResolvido;
  nomeDaNorma: string;
  semIdentificacao: boolean;
  ajustesAbertos: boolean;
  aoAlternarAjustes: () => void;
  aoFecharAjustes: () => void;
  aoTirar: () => void;
  aoMudar: (fazer: (b: BlocoDaAbertura) => BlocoDaAbertura, redesenhar?: boolean) => void;
  aoMudarDados: (d: DadosDoTrabalho) => void;
  /** Capa e folha de rosto: arrumar as peças, voltar às do modelo, desfazer. */
  aoArrumar: Arrumar;
  aoVoltarAoModelo: () => void;
  aoMudarTodos?: MudarTodos;
  /** O lugar da peça (faixa e posição), ou nada para o bloco todo. */
  aoAbrirPainel?: (lugar: { faixa: NomeDaFaixa; peca: number } | null, modo: "todos" | "este") => void;
  /** O ⚙ da linha do cabeçalho (página de título): o painel completo em Página › Cabeçalho. */
  aoAbrirCabecalho?: () => void;
  aoDesfazer: () => void;
  aoRefazer: () => void;
  imagens: ImagensNoEditor;
  logoDoTrabalho?: string;
  aoTrocarLogo: (imagem: string) => void;
  lerBlocos?: () => Bloco[];
  mudancas?: EventTarget;
}

function BlocoNaTela(p: PropsDoBloco) {
  const { bloco: b } = p;
  const nome = nomeDoBlocoDaAbertura(b);
  const situacao = situacaoDoBloco(b);
  const nota = notaDaNorma(b, p.modelo, p.nomeDaNorma);
  const base = useId();

  return (
    <div className={`ab-bloco ${p.ajustesAbertos ? "com-ajustes" : ""}`} data-etiqueta={nome} data-chave={p.chave} role="group" aria-label={nome}>
      <button
        type="button"
        className="engrenagem ab-engrenagem"
        aria-label={`Ajustes: ${nome}`}
        aria-expanded={p.ajustesAbertos}
        title={`Ajustes: ${nome}`}
        onClick={p.aoAlternarAjustes}
      >
        <Icone nome="engrenagem" tamanho={16} />
      </button>
      {(b.tipo === "capa" || b.tipo === "folhaDeRosto" || b.tipo === "paginaDeTitulo") && (
        <FolhaEmFaixas
          tipo={b.tipo as FolhaComPecas}
          bloco={b}
          dados={p.dados}
          modelo={p.modelo}
          nomeDoModelo={p.modelo.identificacao.nome}
          semIdentificacao={p.semIdentificacao}
          aoMudarDados={p.aoMudarDados}
          aoArrumar={p.aoArrumar}
          aoMudarTodos={p.aoMudarTodos}
          aoAbrirPainel={p.aoAbrirPainel && ((lugar, modo) => p.aoAbrirPainel!({ faixa: lugar.faixa, peca: lugar.indice }, modo))}
          aoAbrirCabecalho={p.aoAbrirCabecalho}
          aoDesfazer={p.aoDesfazer}
          aoRefazer={p.aoRefazer}
          imagens={p.imagens}
          logoDoTrabalho={p.logoDoTrabalho}
          aoTrocarLogo={p.aoTrocarLogo}
        />
      )}
      {b.tipo === "sumario" && <p className="ab-montado">Montado pelo Apud com os títulos do texto e os números das páginas.</p>}
      {resumoDoBlocoNovo(b, p.dados) && <p className="ab-montado">{resumoDoBlocoNovo(b, p.dados)}</p>}
      {b.tipo === "fichaCatalografica" && <FichaNaTela bloco={b} modelo={p.modelo} imagens={p.imagens} aoMudar={p.aoMudar} />}
      {(b.tipo === "listaDeIlustracoes" || b.tipo === "listaDeTabelas") && (
        <LinhasDaLista qual={b.tipo === "listaDeTabelas" ? "tabelas" : "ilustracoes"} modelo={p.modelo} lerBlocos={p.lerBlocos} mudancas={p.mudancas} />
      )}
      {(b.tipo === "dedicatoria" || b.tipo === "agradecimentos") && (
        <CampoDeParagrafos
          id={`${base}-texto`}
          rotulo={nome}
          inicial={b.paragrafos}
          convite={b.tipo === "dedicatoria" ? "Escreva a dedicatória…" : "Escreva os agradecimentos…"}
          aoMudar={(paragrafos) => p.aoMudar((x) => ({ ...x, paragrafos }) as BlocoDaAbertura)}
        />
      )}
      {b.tipo === "epigrafe" && (
        <>
          <CampoDeParagrafos id={`${base}-texto`} rotulo="Epígrafe" inicial={b.paragrafos} convite="Escreva a frase da epígrafe…" aoMudar={(paragrafos) => p.aoMudar((x) => ({ ...x, paragrafos }) as BlocoDaAbertura)} />
          <label className="ab-linha ab-autoria">
            <span className="ab-linha-rotulo">Quem escreveu</span>
            <input
              defaultValue={b.autoria}
              autoComplete="off"
              placeholder="Nome, como deve sair"
              onChange={(ev) => p.aoMudar((x) => ({ ...x, autoria: ev.target.value }) as BlocoDaAbertura)}
            />
          </label>
        </>
      )}
      {b.tipo === "resumo" && <ResumoNaTela bloco={b} base={base} dados={p.dados} modelo={p.modelo} aoMudar={p.aoMudar} />}
      {situacao && <p className="ab-situacao">{situacao}</p>}
      {nota && <p className="ab-situacao ab-nota-da-norma">{nota}</p>}
      {p.ajustesAbertos && <AjustesDoBlocoDaAbertura {...p} nome={nome} />}
    </div>
  );
}

/**
 * A ficha catalográfica (etapa 3h-2): uma página reservada logo depois da
 * folha de rosto. A ficha é feita pela biblioteca; a pessoa a põe aqui, como
 * imagem ou PDF, e ela sai no pé da página. O editor mostra a estrutura (a
 * miniatura, ou o nome do PDF), e não a página; a forma (contada, posição,
 * largura) fica no ⚙ do bloco, em "Mais opções…".
 */
function FichaNaTela({ bloco, modelo, imagens, aoMudar }: { bloco: FichaCatalografica; modelo: ModeloResolvido; imagens: ImagensNoEditor; aoMudar: PropsDoBloco["aoMudar"] }) {
  const [lendo, setLendo] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const imagem = bloco.imagem ? imagens.buscar(bloco.imagem) : undefined;
  const faltaNoArquivo = !!bloco.imagem && !imagem;

  const escolher = async () => {
    setProblema(null);
    setLendo(true);
    try {
      const nova = await escolherArquivo(TIPOS_DA_FICHA, lerFichaDoArquivo);
      if (!nova) return;
      imagens.adicionar(nova);
      aoMudar((x) => ({ ...x, imagem: nova.id }) as BlocoDaAbertura, true);
    } catch (e) {
      setProblema(e instanceof ImagemRecusada ? e.message : "Não consegui usar esse arquivo. Tente outro.");
    } finally {
      setLendo(false);
    }
  };
  const tirar = () => {
    setProblema(null);
    aoMudar((x) => {
      const { imagem: _imagem, ...resto } = x as FichaCatalografica;
      return resto;
    }, true);
  };
  const forma = formaDaFicha(modelo);

  return (
    <div className="ab-ficha">
      {imagem ? (
        <div className="ab-ficha-posta">
          {imagem.formato === "pdf" ? (
            <span className="ab-ficha-pdf" aria-hidden="true">
              <Icone nome="arquivo" tamanho={26} />
              <span>PDF</span>
            </span>
          ) : (
            <img className="ab-ficha-miniatura" src={enderecoDaImagem(imagem)} alt="Miniatura da ficha catalográfica" />
          )}
          <div className="ab-ficha-info">
            <p className="ab-ficha-nome">{descricaoDaFicha(imagem)}</p>
            <p className="ab-montado">Página reservada, com a ficha da biblioteca no pé da página.</p>
          </div>
        </div>
      ) : (
        <p className="ab-montado">
          {faltaNoArquivo
            ? "A ficha que estava aqui não está no arquivo do trabalho. Ponha a ficha de novo."
            : "Página reservada para a ficha da biblioteca, logo depois da folha de rosto. Fica em branco até a ficha ser posta."}
        </p>
      )}
      <div className="ab-ficha-botoes">
        <button type="button" className="btn" disabled={lendo} onClick={escolher} title="Uma imagem (PNG, JPEG, GIF, WebP ou SVG) ou um PDF, como a biblioteca mandou">
          {lendo ? "Lendo o arquivo…" : imagem ? "Trocar a ficha…" : "Pôr a ficha da biblioteca…"}
        </button>
        {(imagem || faltaNoArquivo) && (
          <button type="button" className="btn" onClick={tirar} title="A página fica reservada, em branco">
            Tirar a ficha
          </button>
        )}
      </div>
      {problema && (
        <p className="erro-campo" role="alert">
          {problema}
        </p>
      )}
      {forma && <p className="dica ab-ficha-forma">{forma}. Para mudar, use o ⚙ › Mais opções…</p>}
    </div>
  );
}

/**
 * As linhas da lista de ilustrações ou de tabelas, como vão sair no PDF
 * ("Figura 1 – Título"), sem a página (ela fica na Prévia). Se refaz depois de
 * uma pausa na escrita do texto e quando o modelo muda.
 */
export function LinhasDaLista({ qual, modelo, lerBlocos, mudancas }: { qual: ListaDaIlustracao; modelo: ModeloResolvido; lerBlocos?: () => Bloco[]; mudancas?: EventTarget }) {
  const [blocos, setBlocos] = useState<Bloco[]>(() => lerBlocos?.() ?? []);
  useEffect(() => {
    if (!lerBlocos || !mudancas) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => setBlocos(lerBlocos()), 300);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, mudancas]);
  const linhas = linhasDaLista(blocos, modelo, qual);
  if (linhas.length === 0) return <p className="ab-montado">{listaSemNada(qual)}</p>;
  return (
    <>
      <ul className="ab-linhas-da-lista" aria-label={qual === "tabelas" ? "Linhas da lista de tabelas" : "Linhas da lista de ilustrações"}>
        {linhas.map((l, i) => (
          <li key={i}>
            <span className="ab-prefixo">{l.prefixo}</span> {l.titulo || <span className="dica">(sem título ainda)</span>}
          </li>
        ))}
      </ul>
      <p className="dica">Montada pelo Apud na ordem do texto. A página de cada uma aparece na Prévia e no PDF.</p>
    </>
  );
}

function ResumoNaTela({
  bloco: b,
  base,
  dados,
  modelo,
  aoMudar,
}: {
  bloco: Resumo;
  base: string;
  dados: DadosDoTrabalho;
  modelo: ModeloResolvido;
  aoMudar: PropsDoBloco["aoMudar"];
}) {
  const idioma = nomeDoIdiomaNoModelo(b.idioma);
  const rotuloDasPalavras = valorEfetivo(modelo, "abertura.resumo.palavrasChave", `rótulo em ${idioma}`)?.texto ?? "Palavras-chave:";
  // O título noutro idioma é para os resumos estrangeiros (revistas pedem); no idioma do trabalho, só se já tiver.
  const comTitulo = b.idioma !== dados.idioma || !!b.titulo?.trim();
  return (
    <>
      {comTitulo && (
        <label className="ab-linha">
          <span className="ab-linha-rotulo">Título neste idioma</span>
          <input
            defaultValue={b.titulo ?? ""}
            autoComplete="off"
            placeholder="Opcional (revistas pedem)"
            onChange={(ev) => {
              const t = ev.target.value;
              aoMudar((x) => {
                const r = { ...(x as Resumo) };
                if (t.trim()) r.titulo = t;
                else delete r.titulo;
                return r;
              });
            }}
          />
        </label>
      )}
      <CampoDeParagrafos
        id={`${base}-texto`}
        rotulo={`Texto do resumo em ${idioma}`}
        inicial={[b.trechos]}
        unico
        convite="Escreva o resumo, num parágrafo só…"
        aoMudar={(ps) => aoMudar((x) => ({ ...x, trechos: ps[0] ?? [] }) as BlocoDaAbertura)}
      />
      <label className="ab-linha">
        <span className="ab-linha-rotulo">{rotuloDasPalavras.replace(/:\s*$/, "")}</span>
        <input
          defaultValue={palavrasChaveParaTexto(b.palavrasChave)}
          autoComplete="off"
          placeholder="Separadas por ponto e vírgula"
          onChange={(ev) => {
            const palavrasChave = palavrasChaveDoTexto(ev.target.value);
            aoMudar((x) => ({ ...x, palavrasChave }) as BlocoDaAbertura);
          }}
        />
      </label>
    </>
  );
}

// ---------------------------------------------------------------------------
// O ⚙ de um bloco da abertura

function AjustesDoBlocoDaAbertura(p: PropsDoBloco & { nome: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const { bloco: b, aoFecharAjustes } = p;
  useEffect(() => {
    const fora = (ev: MouseEvent) => {
      const alvo = ev.target as Element | null;
      if (!caixa.current?.contains(alvo) && !alvo?.closest?.(".ab-engrenagem")) aoFecharAjustes();
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      aoFecharAjustes();
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    caixa.current?.scrollIntoView?.({ block: "nearest" });
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aoFecharAjustes]);

  const modelo = p.modelo.identificacao.nome;
  const origem = ehFolhaMontada(b)
    ? b.tipo === "sumario"
      ? `Montado com os títulos do texto, na forma do modelo ${modelo}.`
      : b.tipo === "listaDeIlustracoes" || b.tipo === "listaDeTabelas"
        ? `Montada com as ilustrações do texto, na forma do modelo ${modelo}.`
      : `Montada com os dados do trabalho, na forma do modelo ${modelo}.`
    : `O texto é seu; a forma vem do modelo ${modelo}.`;
  const guarda = temTextoNaAbertura(b);

  return (
    <div ref={caixa} className="janelinha ab-janelinha" role="dialog" aria-label={`Ajustes: ${p.nome}`}>
      <div className="janelinha-topo">
        <strong>{p.nome}</strong>
        <button type="button" className="mini" aria-label="Fechar" onClick={aoFecharAjustes}>
          ×
        </button>
      </div>
      <p className="janelinha-origem">{origem}</p>
      {b.tipo === "resumo" && (
        <label className="ab-linha ab-idioma">
          <span className="janelinha-rotulo">Idioma</span>
          <select
            className="seletor"
            value={b.idioma}
            onChange={(ev) => {
              const idioma = ev.target.value;
              p.aoMudar((x) => ({ ...x, idioma }) as BlocoDaAbertura, true);
              aoFecharAjustes();
            }}
          >
            {(IDIOMAS_DO_RESUMO.some((i) => i.codigo === b.idioma) ? IDIOMAS_DO_RESUMO : [{ codigo: b.idioma, nome: b.idioma }, ...IDIOMAS_DO_RESUMO]).map((i) => (
              <option key={i.codigo} value={i.codigo}>
                {i.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      {temEscolhaDePaginaNova(b) && (
        <PaginaNovaNoAjuste bloco={b} modelo={p.modelo} aoMudar={(quer) => p.aoMudar((x) => comPaginaNova(x, p.modelo, quer), true)} />
      )}
      {ehFolhaMontada(b) && folhaArrumada(b) && (
        <>
          <button type="button" className="btn ab-voltar-ao-modelo" onClick={p.aoVoltarAoModelo}>
            Voltar às peças do modelo
          </button>
          <p className="dica">Você arrumou as peças desta folha. Voltar tira a arrumação (inclusive os textos a mais e a logo); o Ctrl+Z, com o foco na folha, traz de volta.</p>
        </>
      )}
      <div className="janelinha-mover">
        <button type="button" className="btn" onClick={p.aoTirar}>
          Tirar da abertura
        </button>
        <button
          type="button"
          className="btn"
          disabled={!p.aoAbrirPainel}
          title="Abre o painel completo, com todas as opções deste bloco."
          onClick={() => {
            p.aoAbrirPainel?.(null, b.excecoes && Object.keys(b.excecoes).length ? "este" : "todos");
            aoFecharAjustes();
          }}
        >
          Mais opções…
        </button>
      </div>
      <p className="dica">{guarda ? "O texto fica guardado no trabalho e volta com “Adicionar à abertura”." : "Volta quando quiser, por “Adicionar à abertura”."}</p>
    </div>
  );
}

/** "Começar em página nova" no ⚙ (agradecimentos, resumos e sumário): só neste bloco. */
function PaginaNovaNoAjuste({ bloco, modelo, aoMudar }: { bloco: BlocoDaAbertura; modelo: ModeloResolvido; aoMudar: (quer: boolean) => void }) {
  const ligada = comecaEmPaginaNovaNaAbertura(modelo, bloco.tipo, bloco.excecoes);
  const soEste = !!bloco.excecoes?.["página nova"];
  return (
    <>
      <button type="button" className={`janelinha-chave ${ligada ? "on" : ""}`} aria-pressed={ligada} onClick={() => aoMudar(!ligada)}>
        <span>Começar em página nova</span>
        <span className="janelinha-tg" aria-hidden="true" />
      </button>
      {soEste && <p className="dica janelinha-so-este">Só neste bloco. O modelo põe cada elemento numa página nova.</p>}
    </>
  );
}
