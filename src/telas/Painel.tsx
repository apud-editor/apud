import { useEffect, useState } from "react";
import { armazenamento, arquivosDeFora, rodandoNoPrograma } from "../arquivos/armazenamento";
import { escreverConferido, type Trabalho } from "../arquivos/formato";
import Assistente from "./Assistente";
import ConferenciaDoArquivo from "./ConferenciaDoArquivo";
import { separarAEscolha, type ArquivoAberto } from "../trazer/texto/abrir";
import { CreditoDoCiteproc, JanelaSobre } from "./Sobre";
import type { EscolhaDeTema } from "../tema/tema";
import type { ModeloResolvido } from "../modelos/tipos";
import Galeria from "./Galeria";
import type { ModeloParaEditar } from "./EditorDeModelo";
import type { TrabalhoAoAbrir } from "./modelo-ao-abrir";
import { bibliotecaDaPessoa, ligarOTrabalhoNovo } from "../biblioteca/guardada";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import BibliotecaDaPessoa from "./BibliotecaDaPessoa";
import { registrarAvisoAoSair } from "./sair";
import { lembrarPasta, pastaLembrada } from "./pastas";
import { avisar } from "../pecas/Aviso";
import { BarraDoAlto, type Aba } from "./trabalhos/BarraDoAlto";
import TelaTrabalhos from "./trabalhos/TelaTrabalhos";
import { lembrarAberto } from "./trabalhos/lembrancas";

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
  /** O trabalho de onde se acabou de sair: a tela Trabalhos o marca (R6f). */
  trabalhoDeOndeVeio?: string;
}

export default function Painel({ aoAbrir, temaEscolhido, aoEscolherTema, aoEditarModelo, abaInicial, arquivoDeForaInicial, trabalhoDeOndeVeio }: Props) {
  // O assistente aberto, com o modelo já escolhido quando veio do "Usar este modelo" da galeria.
  const [assistente, setAssistente] = useState<{ modelo?: ModeloResolvido; doArquivo?: ArquivoAberto } | null>(null);
  // O que a pessoa escolheu em "Importar…" (16a; R3e): o texto e, se escolheu, as imagens e o .bib que vão com ele.
  const [arquivoDeFora, setArquivoDeFora] = useState<{ principal: File; apoio: File[] } | null>(arquivoDeForaInicial ?? null);
  const [sobre, setSobre] = useState(false);
  const [pasta, setPasta] = useState("");
  // As abas do alto (4b-1): os trabalhos, a galeria dos modelos e a biblioteca.
  const [aba, setAba] = useState<Aba>(abaInicial ?? "trabalhos");
  // A colmeia volta para a tela Trabalhos, fora das pastas: a tela começa de novo (a lista lida fica guardada).
  const [inicio, setInicio] = useState(0);

  // O aviso de fechar sem perder (a biblioteca que não gravou; R0c-4) é um aviso de erro (R6a: só some pelo ✕).
  useEffect(() => registrarAvisoAoSair((texto) => avisar({ texto, erro: true })), []);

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

  /** O assistente terminou: grava o trabalho (na pasta aberta, se houver) e abre. */
  const criarTrabalho = async (trabalho: Trabalho) => {
    try {
      // As obras que as citações do arquivo trouxeram (16c) entram na biblioteca, sem repetir as que já estão lá.
      const ligado = await ligarOTrabalhoNovo(bibliotecaDaPessoa, trabalho);
      // Lido de volta antes de gravar (R0c-1): um trabalho que não abriria não chega ao disco.
      const arquivo = await armazenamento.criar(ligado.nome, escreverConferido(ligado), pastaLembrada() ?? undefined);
      lembrarAberto(arquivo);
      aoAbrir(arquivo, ligado, false);
    } catch (e) {
      setAssistente(null);
      avisar({ texto: `Não consegui criar o trabalho: ${(e as Error).message}.`, erro: true });
    }
  };

  if (assistente) return <Assistente modeloInicial={assistente.modelo} doArquivo={assistente.doArquivo} aoCriar={criarTrabalho} aoCancelar={() => setAssistente(null)} />;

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
        aoEscolherAba={setAba}
        aoIrParaOInicio={() => {
          setAba("trabalhos");
          lembrarPasta(null);
          setInicio((n) => n + 1);
        }}
        temaEscolhido={temaEscolhido}
        aoEscolherTema={aoEscolherTema}
        pasta={rodandoNoPrograma ? pasta : "a memória do navegador (prévia)"}
        aoMostrarAPasta={() => armazenamento.mostrarPasta().catch(() => {})}
        aoAbrirSobre={() => setSobre(true)}
      />
      <main className={aba === "trabalhos" ? "tt-conteudo" : "painel"}>
        <div className={aba === "trabalhos" ? "tt-conteudo__miolo" : "painel-conteudo"}>
          {aba === "modelos" ? (
            <Galeria aoUsar={(modelo) => setAssistente({ modelo })} {...(aoEditarModelo ? { aoEditar: aoEditarModelo } : {})} />
          ) : aba === "biblioteca" ? (
            <BibliotecaDaPessoa loja={bibliotecaDaPessoa} lerTrabalhos={() => lerOsTrabalhosDaPasta(listaDosTrabalhos)} />
          ) : (
            <TelaTrabalhos key={inicio} aoAbrir={aoAbrir} aoNovoTrabalho={() => setAssistente({})} aoImportar={escolherArquivoDeFora} trabalhoDeOndeVeio={inicio === 0 ? trabalhoDeOndeVeio : undefined} />
          )}
          {arquivoDeFora && (
            <ConferenciaDoArquivo
              arquivo={arquivoDeFora.principal}
              apoio={arquivoDeFora.apoio}
              aoCancelar={() => setArquivoDeFora(null)}
              aoContinuar={(doArquivo) => {
                setArquivoDeFora(null);
                setAssistente({ doArquivo });
              }}
            />
          )}
          {/* A licença do citeproc-js (CPAL) pede o crédito toda vez que o Apud abre (parte 5a, decisão 9). */}
          <CreditoDoCiteproc aoAbrirSobre={() => setSobre(true)} />
        </div>
      </main>
      {sobre && <JanelaSobre aoFechar={() => setSobre(false)} />}
    </div>
  );
}
