import { useEffect, useState } from "react";
import { trocarComTransicao } from "../tema/transicao";
import { armazenamento, arquivosDeFora } from "../arquivos/armazenamento";
import type { Trabalho } from "../arquivos/formato";
import { criarOTrabalho } from "./comecar/criar-o-trabalho";
import JanelaNovoTrabalho, { type ComecoDoTrabalho } from "./comecar/JanelaNovoTrabalho";
import JanelaDeImportarArquivo from "./comecar/JanelaDeImportarArquivo";
import { separarAEscolha } from "../trazer/texto/abrir";
import { CreditoDoCiteproc, JanelaSobre } from "./Sobre";
import type { EscolhaDeTema } from "../tema/tema";
import type { ModeloResolvido } from "../modelos/tipos";
import { TelaModelos } from "./modelos/TelaModelos";
import type { ModeloParaEditar } from "./EditorDeModelo";
import type { TrabalhoAoAbrir } from "./modelo-ao-abrir";
import { bibliotecaDaPessoa } from "../biblioteca/guardada";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import { TelaBiblioteca } from "./obras/TelaBiblioteca";
import type { AlvoDoPopUp } from "../anotacoes/lendo/conversa";
import { abrirAsPaginasPedidas } from "../anotacoes/lendo/principal";
import { TelaAnotacoes, type PedidoDePagina } from "../anotacoes/tela/TelaAnotacoes";
import { abrirOTrabalho } from "./trabalhos/abrir-o-trabalho";
import { abrirOPedido, atenderPedidos } from "../janela/pedido-de-abrir";
import { registrarAvisoAoSair } from "./sair";
import { lembrarPasta } from "./pastas";
import { avisar } from "../pecas/Aviso";
import { BarraDoAlto, type Aba } from "./trabalhos/BarraDoAlto";
import { JanelaPreferencias } from "./preferencias/JanelaPreferencias";
import TelaTrabalhos from "./trabalhos/TelaTrabalhos";

interface Props {
  /**
   * Abre o trabalho; `atualizado`: o modelo de agora entrou sozinho e o trabalho precisa ser salvo;
   * `aPerguntar`: o modelo mudou no que mexe no PDF, e o trabalho mostra a faixa "o modelo mudou" (4b-3).
   */
  aoAbrir: (arquivo: string, trabalho: Trabalho, novo: boolean, atualizado?: boolean, aPerguntar?: TrabalhoAoAbrir["aPerguntar"], convertidoDaVersao?: number) => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** "Editar o modelo" da galeria (4b-6a): abre o Editor de modelo. */
  aoEditarModelo?: (alvo: ModeloParaEditar) => void;
  /** A aba que abre (ao voltar do Editor de modelo, a dos modelos). */
  abaInicial?: Aba;
  /** O arquivo que a pessoa escolheu em Arquivo › Importar…, na tela de escrita (R6a): a conferência abre com ele. */
  arquivoDeForaInicial?: { principal: File; apoio: File[] };
  /** O trabalho de onde se acabou de sair: o Tab entra na lista de Trabalhos por ele (R10f). */
  trabalhoDeOndeVeio?: string;
  /** A Biblioteca aberta pela coluna Referências de um trabalho (R3c, R3e): "Voltar a “nome”" no alto. */
  bibliotecaVoltarA?: { arquivo: string; nome: string };
  /** A página de anotações que o pop-up "Anotar lendo" pediu com um trabalho aberto (R15e). */
  paginaInicial?: AlvoDoPopUp;
}

export default function Painel({ aoAbrir, temaEscolhido, aoEscolherTema, aoEditarModelo, abaInicial, arquivoDeForaInicial, trabalhoDeOndeVeio, bibliotecaVoltarA, paginaInicial }: Props) {
  // A janela "Novo trabalho" aberta (R6g), com o modelo já escolhido quando veio do "Usar este modelo" da galeria.
  const [novoTrabalho, setNovoTrabalho] = useState<{ modelo?: ModeloResolvido; comeco?: ComecoDoTrabalho } | null>(null);
  // O que a pessoa escolheu em "Importar…" (16a; R3e): o texto e, se escolheu, as imagens e o .bib que vão com ele.
  const [arquivoDeFora, setArquivoDeFora] = useState<{ principal: File; apoio: File[] } | null>(arquivoDeForaInicial ?? null);
  const [sobre, setSobre] = useState(false);
  const [preferencias, setPreferencias] = useState(false);
  const [pasta, setPasta] = useState("");
  // As abas do alto (4b-1): os trabalhos, a galeria dos modelos, a biblioteca e as anotações (R15c).
  const [aba, setAba] = useState<Aba>(abaInicial ?? "trabalhos");
  // Os caminhos entre as anotações e as outras abas (R15c): que página abrir ao chegar nelas e, na Biblioteca, que obra e para
  // onde voltar. Escolher uma aba à mão esquece os dois.
  const [paginaPedida, setPaginaPedida] = useState<PedidoDePagina | null>(paginaInicial ? { tipo: "do-pop-up", alvo: paginaInicial } : null);
  const [obraPedida, setObraPedida] = useState<{ obra: string; nome: string } | null>(null);
  const [etiquetaPedida, setEtiquetaPedida] = useState<string | null>(null);
  const [comPagina, setComPagina] = useState(false);
  const irPara = (nova: Aba, pedida: { pagina?: PedidoDePagina; obra?: { obra: string; nome: string }; etiqueta?: string } = {}) =>
    trocarComTransicao("aba", () => {
      setAba(nova);
      setPaginaPedida(pedida.pagina ?? null);
      setObraPedida(pedida.obra ?? null);
      setEtiquetaPedida(pedida.etiqueta ?? null);
    });
  // "Abrir a página", no pop-up "Anotar lendo" (R15e).
  useEffect(() => abrirAsPaginasPedidas((alvo) => irPara("anotacoes", { pagina: { tipo: "do-pop-up", alvo } })), []);
  // A colmeia volta para a tela Trabalhos, fora das pastas: a tela começa de novo (a lista lida fica guardada).
  const [inicio, setInicio] = useState(0);

  // O aviso de fechar sem perder (a biblioteca que não gravou; R0c-4) é um aviso de erro (R6a: só some pelo ✕).
  useEffect(() => registrarAvisoAoSair((texto) => avisar({ texto, erro: true })), []);
  // O .apud aberto com dois cliques no Explorador (R9d, W25) abre como o clique na lista.
  useEffect(() => atenderPedidos(async (pedido) => (await abrirOPedido(pedido, (arquivo) => abrirOTrabalho(arquivo, aoAbrir)), true)), [aoAbrir]);

  useEffect(() => {
    let vivo = true;
    armazenamento.pasta().then(
      (p) => vivo && setPasta(p),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, []);

  /** A janela terminou (Novo trabalho ou Importar): grava o trabalho (na pasta aberta, se houver) e abre. */
  const criarTrabalho = async (trabalho: Trabalho) => {
    try {
      const criado = await criarOTrabalho(trabalho);
      // `true`: o trabalho acabou de nascer, e o cursor vai para onde se escreve (R7u-5).
      aoAbrir(criado.arquivo, criado.trabalho, true);
    } catch (e) {
      setNovoTrabalho(null);
      setArquivoDeFora(null);
      avisar({ texto: `Não consegui criar o trabalho: ${(e as Error).message}.`, erro: true });
    }
  };

  /** A colmeia (e a aba "Trabalhos" já aberta): a tela Trabalhos de novo, fora das pastas (a lista lida fica guardada). */
  const irParaOInicio = () => {
    const voltar = () => {
      setAba("trabalhos");
      lembrarPasta(null);
      setInicio((n) => n + 1);
    };
    // Já nos Trabalhos, a tela só recomeça; vinda de outra aba, é uma troca de aba (R14e).
    if (aba === "trabalhos") voltar();
    else trocarComTransicao("aba", voltar);
  };

  const escolherArquivoDeFora = () => {
    // A janela do sistema, com o título e o filtro que dizem o que ela faz (R2d-2, M-6).
    arquivosDeFora.escolher().then(
      (escolha) => {
        if (!escolha) return;
        const separada = separarAEscolha(escolha);
        if ("erro" in separada) avisar({ texto: separada.erro, erro: true });
        else setArquivoDeFora(separada);
      },
      (e: unknown) => avisar({ texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo.", erro: true }),
    );
  };

  return (
    <div className="tela">
      <BarraDoAlto
        aba={aba}
        // R8f (linha 66): a aba "Trabalhos" clicada de dentro de uma pasta volta à tela inteira, como a colmeia. Vinda de
        // outra aba, ela continua abrindo na pasta de antes.
        aoEscolherAba={(a) => (a === "trabalhos" && aba === "trabalhos" ? irParaOInicio() : a !== aba && irPara(a))}
        aoIrParaOInicio={irParaOInicio}
        preferencias={preferencias}
        aoAbrirPreferencias={() => setPreferencias(true)}
      />
      {/* As abas: Trabalhos (R6f), Modelos (R6h), Biblioteca (R6j) e Anotações (R15c), que rola por dentro. */}
      <main className="tt-conteudo" data-encostada={aba === "anotacoes" || aba === "biblioteca" ? "" : undefined}>
        <div className="tt-conteudo__miolo">
          {aba === "modelos" ? (
            <TelaModelos aoUsar={(modelo) => setNovoTrabalho({ modelo })} aoEditar={(alvo) => aoEditarModelo?.(alvo)} aoAbrirTrabalho={(arquivo) => void abrirOTrabalho(arquivo, aoAbrir)} />
          ) : aba === "biblioteca" ? (
            <TelaBiblioteca
              loja={bibliotecaDaPessoa}
              lerTrabalhos={() => lerOsTrabalhosDaPasta(listaDosTrabalhos)}
              aoAbrirTrabalho={(arquivo) => void abrirOTrabalho(arquivo, aoAbrir)}
              aoAbrirAnotacoes={(codigo) => irPara("anotacoes", { pagina: { tipo: "obra", codigo } })}
              {...(etiquetaPedida ? { etiquetaPedida } : {})}
              {...(obraPedida ? { obraAberta: obraPedida.obra, voltarA: { nome: obraPedida.nome, aoVoltar: () => irPara("anotacoes") } } : bibliotecaVoltarA ? { voltarA: bibliotecaVoltarA } : {})}
            />
          ) : aba === "anotacoes" ? (
            <TelaAnotacoes
              {...(paginaPedida ? { pedido: paginaPedida } : {})}
              aoAbrirTrabalho={(arquivo) => void abrirOTrabalho(arquivo, aoAbrir)}
              aoVerNaBiblioteca={(obra, nome) => irPara("biblioteca", { obra: { obra, nome } })}
              aoVerAEtiqueta={(etiqueta) => irPara("biblioteca", { etiqueta })}
              aoTerPagina={setComPagina}
              aoCriarFichamento={(comeco) => setNovoTrabalho({ comeco })}
            />
          ) : (
            <TelaTrabalhos key={inicio} aoAbrir={aoAbrir} aoNovoTrabalho={() => setNovoTrabalho({})} aoImportar={escolherArquivoDeFora} aoAbrirAnotacoes={(arquivo) => irPara("anotacoes", { pagina: { tipo: "trabalho", arquivo } })} trabalhoDeOndeVeio={inicio === 0 ? trabalhoDeOndeVeio : undefined} />
          )}
          {novoTrabalho && <JanelaNovoTrabalho modeloInicial={novoTrabalho.modelo} {...(novoTrabalho.comeco ? { comeco: novoTrabalho.comeco } : {})} aoCriar={(t) => void criarTrabalho(t)} aoCancelar={() => setNovoTrabalho(null)} />}
          {arquivoDeFora && <JanelaDeImportarArquivo arquivo={arquivoDeFora.principal} apoio={arquivoDeFora.apoio} aoCriar={(t) => void criarTrabalho(t)} aoCancelar={() => setArquivoDeFora(null)} />}
        </div>
      </main>
      {/* A licença do citeproc-js (CPAL) pede o crédito toda vez que o Apud abre (parte 5a, decisão 9). R8f (linha 45):
          preso ao pé da tela, fora do que rola, para estar sempre à vista e no mesmo lugar. Com uma página de anotações aberta,
          a barra de estado dela toma este lugar (R15c). */}
      {comPagina ? null : (
        <footer className="tt-pe">
          <CreditoDoCiteproc aoAbrirSobre={() => setSobre(true)} />
        </footer>
      )}
      {preferencias && (
        <JanelaPreferencias
          temaEscolhido={temaEscolhido}
          aoEscolherTema={aoEscolherTema}
          pasta={pasta}
          aoMostrarAPasta={() => void armazenamento.mostrarPasta().catch(() => {})}
          aoAbrirSobre={() => {
            setPreferencias(false);
            setSobre(true);
          }}
          aoFechar={() => setPreferencias(false)}
          aoTrocarAPasta={(nova) => {
            // A lista e a biblioteca passam a ler da pasta nova: a tela Trabalhos começa de novo, fora das pastas.
            setPasta(nova);
            lembrarPasta(null);
            setInicio((n) => n + 1);
          }}
        />
      )}
      {sobre && <JanelaSobre aoFechar={() => setSobre(false)} />}
    </div>
  );
}
