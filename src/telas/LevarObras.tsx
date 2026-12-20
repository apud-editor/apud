// Exportar as obras para outro programa (5f-4b; R6j, M-51): o botão "Exportar…" abre a janela "Exportar obras".
//
// Escolha do Francisco (06/12/2026): o formato é perguntado: CSL-JSON ("não perde nada"), BibTeX ou RIS. Depois abre a
// janela "Salvar como" do Windows. Desenho da R3c (escolha 13 de 13/12): o menu "Levar…" vira a janela "Exportar obras"
// (quais obras e o formato), no jeito das outras janelas; os nomes são "Importar…" e "Exportar…". Quais obras: as do
// lugar (as do trabalho, na gaveta; as da Biblioteca, ou as do filtro) ou, com "Selecionar", as escolhidas. O último
// formato fica lembrado. As contas estão em src/trazer; aqui só se liga.

import { useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { armazenamento, arquivosDeObras, rodandoNoPrograma } from "../arquivos/armazenamento";
import { nomeDoCaminho } from "../exportar/lembrancas";
import { DADOS_DO_FORMATO, FORMATOS_DE_OBRAS, textoParaLevar, type FormatoDeObras } from "../trazer/arquivo";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { avisar } from "../pecas/Aviso";
import { Botao, type AlturaDoBotao } from "../pecas/Botao";
import { EscolhaComDescricao, EscolhaEntrePoucas } from "../pecas/Escolha";
import { Janela } from "../pecas/Janela";

/** Um grupo de obras que a janela oferece ("Todas as 27 obras", "As 3 escolhidas"). */
export interface GrupoParaExportar {
  id: string;
  rotulo: string;
  obras: readonly Referencia[];
}

interface Props {
  /** As obras que vão (ou, com mais de um grupo, a escolha entre eles; o primeiro vem escolhido). */
  obras: readonly Referencia[] | readonly GrupoParaExportar[];
  /** O nome do arquivo, sem a extensão ("Biblioteca do Apud", ou o nome do trabalho). */
  nomeDoArquivo: string;
  /** A altura do botão: 36 no alto da Biblioteca, 28 na gaveta e no cartão de "Selecionar". */
  altura?: AlturaDoBotao;
  /** "quieto" no cartão de "Selecionar", ao lado das outras ações sem caixa. */
  variante?: "comum" | "quieto";
  /** O texto do botão (o padrão é "Exportar…"). */
  texto?: string;
  /** Só os testes trocam: quem grava o arquivo. */
  levar?: (nomeSugerido: string, texto: string) => Promise<string | null>;
  /** "Mostrar na pasta" no aviso de depois (W39): só no programa instalado; os testes trocam. */
  mostrar?: (caminho: string) => Promise<void>;
}

const MOSTRAR_NO_PROGRAMA = rodandoNoPrograma ? (caminho: string) => armazenamento.mostrarArquivo(caminho) : undefined;

const CHAVE_DO_FORMATO = "apud:formato-das-obras";

function formatoLembrado(): FormatoDeObras {
  try {
    const f = localStorage.getItem(CHAVE_DO_FORMATO);
    return FORMATOS_DE_OBRAS.includes(f as FormatoDeObras) ? (f as FormatoDeObras) : "csl-json";
  } catch {
    return "csl-json";
  }
}

const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

/** A frase do aviso depois de exportar: o nome do arquivo, sem o caminho inteiro (W39, como os outros avisos de exportar). */
export const fraseDoExportado = (n: number, formato: FormatoDeObras, onde: string) =>
  `Exportei ${plural(n)} em ${DADOS_DO_FORMATO[formato].nome}: ${nomeDoCaminho(onde)}.${formato === "csl-json" ? "" : " Alguns dados só o CSL-JSON guarda."}`;

const ehGrupo = (x: Referencia | GrupoParaExportar): x is GrupoParaExportar => "obras" in x && "rotulo" in x;

export default function LevarObras({ obras, nomeDoArquivo, altura = 28, variante = "comum", texto = "Exportar…", levar = arquivosDeObras.levar, mostrar = MOSTRAR_NO_PROGRAMA }: Props) {
  const grupos: GrupoParaExportar[] = obras.length > 0 && ehGrupo(obras[0]) ? (obras as GrupoParaExportar[]) : [{ id: "todas", rotulo: "", obras: obras as readonly Referencia[] }];
  const [aberta, setAberta] = useState(false);
  const total = grupos[0]?.obras.length ?? 0;
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Botao
        ref={botao}
        altura={altura}
        variante={variante}
        icone="exportar"
        disabled={total === 0}
        data-dica={total === 0 ? "Ainda não há obras para exportar" : "Exportar as obras para o Zotero, o Mendeley ou outro programa"}
        aria-haspopup="dialog"
        onClick={() => setAberta(true)}
      >
        {texto}
      </Botao>
      {aberta ? <JanelaExportarObras grupos={grupos} nomeDoArquivo={nomeDoArquivo} levar={levar} mostrar={mostrar} aoFechar={() => setAberta(false)} /> : null}
    </>
  );
}

interface PropsDaJanela {
  grupos: readonly GrupoParaExportar[];
  nomeDoArquivo: string;
  levar: (nomeSugerido: string, texto: string) => Promise<string | null>;
  mostrar?: (caminho: string) => Promise<void>;
  aoFechar: () => void;
}

/** A janela "Exportar obras" (R3c): quais obras (quando há escolha) e o formato. */
export function JanelaExportarObras({ grupos, nomeDoArquivo, levar, mostrar = MOSTRAR_NO_PROGRAMA, aoFechar }: PropsDaJanela) {
  const [grupo, setGrupo] = useState(grupos[0]?.id ?? "todas");
  const [formato, setFormato] = useState<FormatoDeObras>(formatoLembrado);
  const [levando, setLevando] = useState(false);
  const espera = useEspera(levando);
  const escolhidas = grupos.find((g) => g.id === grupo)?.obras ?? [];

  const exportar = async () => {
    setLevando(true);
    try {
      localStorage.setItem(CHAVE_DO_FORMATO, formato);
    } catch {
      // Sem onde lembrar, o formato volta ao CSL-JSON na próxima vez.
    }
    try {
      const conteudo = await textoParaLevar(formato, escolhidas);
      const onde = await levar(`${nomeDoArquivo}${DADOS_DO_FORMATO[formato].extensao}`, conteudo);
      setLevando(false);
      // Cancelou a janela "Salvar como": a janela fica, para outra escolha.
      if (!onde) return;
      aoFechar();
      // W39: como os outros avisos de exportar (R8g): o nome do arquivo, "Mostrar na pasta" no programa, e fica até a pessoa agir.
      avisar({
        texto: fraseDoExportado(escolhidas.length, formato, onde),
        fica: true,
        ...(mostrar
          ? {
              acoes: [
                {
                  rotulo: "Mostrar na pasta",
                  aoClicar: () => void mostrar(onde).catch((e: unknown) => avisar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.`, erro: true })),
                },
              ],
            }
          : {}),
      });
    } catch (e) {
      setLevando(false);
      avisar({ texto: e instanceof Error ? e.message : "Não consegui exportar as obras.", erro: true });
    }
  };

  return (
    <Janela
      titulo="Exportar obras"
      largura={520}
      aoFechar={() => !levando && aoFechar()}
      frase={grupos.length > 1 ? undefined : plural(escolhidas.length)}
      acoes={
        <>
          <Botao altura={36} disabled={levando} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" disabled={levando || escolhidas.length === 0} onClick={() => void exportar()}>
            Exportar…
          </Botao>
        </>
      }
    >
      <div className="levar-obras">
        {grupos.length > 1 ? (
          <div className="levar-obras__bloco">
            <span className="levar-obras__rotulo" id="levar-obras-quais">
              Obras
            </span>
            <EscolhaEntrePoucas rotulo="Quais obras" valor={grupo} aoMudar={setGrupo} opcoes={grupos.map((g) => ({ valor: g.id, rotulo: g.rotulo }))} />
          </div>
        ) : null}
        <div className="levar-obras__bloco">
          <span className="levar-obras__rotulo">Formato</span>
          <EscolhaComDescricao rotulo="Formato do arquivo" valor={formato} aoMudar={setFormato} opcoes={FORMATOS_DE_OBRAS.map((f) => ({ valor: f, rotulo: DADOS_DO_FORMATO[f].nome }))} />
        </div>
        {espera.visivel ? (
          <span className="levar-obras__espera" role="status">
            <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
            Preparando o arquivo
          </span>
        ) : null}
      </div>
    </Janela>
  );
}
