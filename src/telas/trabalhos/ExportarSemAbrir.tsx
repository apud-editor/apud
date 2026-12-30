// "Exportar…" no ⋯ de um trabalho da tela Trabalhos (R6h, pendência 27): a mesma janela Exportar da tela do trabalho
// (R6g), sem abrir o trabalho no editor. O Apud lê o trabalho por dentro como faria ao abrir (o modelo de agora e as obras
// ligadas à biblioteca) e monta o arquivo pelo mesmo caminho (src/exportar/exportar-trabalho.ts): sai igual. Se a leitura
// demora, aparece o carregando pequeno ("Abrindo o trabalho"). O que o Apud lembra da exportação (a pasta e o último
// arquivo de cada formato, apud:exportar-lembrancas) vale aqui também.

import { useCallback, useEffect, useMemo, useState } from "react";
import { armazenamento, rodandoNoPrograma } from "../../arquivos/armazenamento";
import { lerArquivoSemDerrubar, type Trabalho } from "../../arquivos/formato";
import { bibliotecaDaPessoa, ligarOTrabalhoAoAbrir } from "../../biblioteca/guardada";
import { arquivosDoMarkdown } from "../../exportar/do-markdown";
import { mensagemDoErroDeExportar } from "../../exportar/erro";
import { montarESalvar } from "../../exportar/exportar-trabalho";
import { avisosDoFormato, descricaoDoFormato, type FormatoDeExportacao } from "../../exportar/formatos";
import { lembrarExportado, lerLembrancaDeExportar, nomeDoCaminho } from "../../exportar/lembrancas";
import { gravarFormatoDeExportacao, gravarOpcoesDoMarkdown, lerFormatoDeExportacao, lerOpcoesDoMarkdown, type OpcoesDoMarkdownNaJanela } from "../../exportar/preferencia";
import { AbelhaDaEspera } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import { estilosEmbutidos, modeloEmbutidoSeHouver } from "../../modelos/embutidos";
import { normaDoTrabalho, type NormaDoTrabalho } from "../../modelos/norma";
import { avisar } from "../../pecas/Aviso";
import { Janela } from "../../pecas/Janela";
import JanelaDeExportar from "../exportar/JanelaDeExportar";
import { lojaDeModelos } from "../modelos-disponiveis";
import { modeloAoAbrir } from "../modelo-ao-abrir";

/** O trabalho como o editor o abriria: o modelo de agora (o que não muda o PDF entra sozinho) e as obras da biblioteca. */
export async function trabalhoParaExportar(arquivo: string): Promise<Trabalho> {
  const r = lerArquivoSemDerrubar(await armazenamento.ler(arquivo));
  if (!r.ok) throw new Error(r.erro);
  const disponiveis = await lojaDeModelos().carregar().catch(() => null);
  const ao = disponiveis ? modeloAoAbrir(r.trabalho, modeloEmbutidoSeHouver, disponiveis.daPessoa) : { trabalho: r.trabalho };
  return ligarOTrabalhoAoAbrir(bibliotecaDaPessoa, ao.trabalho);
}

/** A norma do trabalho, como a tela do trabalho a lê (o modelo com as escolhas do trabalho e o estilo). */
export const normaParaExportar = (t: Trabalho): NormaDoTrabalho => normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {}, t.documento.dados.idioma);

type Montar = typeof montarESalvar;

interface Props {
  /** O arquivo do trabalho, como a lista o conhece ("Disciplinas/Fichamento.apud"). */
  arquivo: string;
  aoFechar: () => void;
  /** "Tentar de novo", no aviso de erro: abre esta janela outra vez. */
  aoTentarDeNovo: () => void;
  /** Só para os testes. */
  carregar?: (arquivo: string) => Promise<Trabalho>;
  montar?: Montar;
}

export function ExportarSemAbrir({ arquivo, aoFechar, aoTentarDeNovo, carregar = trabalhoParaExportar, montar = montarESalvar }: Props) {
  const [trabalho, setTrabalho] = useState<Trabalho | null>(null);
  const espera = useEspera(!trabalho);
  const [exportando, setExportando] = useState(false);
  const [concluida, setConcluida] = useState(false);
  const [inicio] = useState(() => ({ formato: lerFormatoDeExportacao(), markdown: lerOpcoesDoMarkdown(), lembranca: lerLembrancaDeExportar(arquivo) }));
  // O foco volta para o ⋯ (ou para o cartão) de onde veio, mesmo depois da janela do carregando.
  const [origem] = useState<Element | null>(() => document.activeElement);
  useEffect(
    () => () => {
      if (origem instanceof HTMLElement && document.contains(origem)) origem.focus({ preventScroll: true });
    },
    [origem],
  );

  useEffect(() => {
    let vivo = true;
    carregar(arquivo).then(
      (t) => vivo && setTrabalho(t),
      (e: unknown) => {
        if (!vivo) return;
        avisar({ texto: `Não consegui abrir ${arquivo} para exportar: ${e instanceof Error ? e.message : String(e)}. O arquivo não foi alterado.`, erro: true });
        aoFechar();
      },
    );
    return () => {
      vivo = false;
    };
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const norma = useMemo(() => (trabalho ? normaParaExportar(trabalho) : null), [trabalho]);
  const avisosDe = useCallback((f: FormatoDeExportacao) => (trabalho && norma ? avisosDoFormato(f, trabalho.documento, norma.modelo) : []), [trabalho, norma]);
  const doMarkdown = useCallback((c: OpcoesDoMarkdownNaJanela["citacoes"]) => (trabalho ? arquivosDoMarkdown(trabalho.documento, c) : null), [trabalho]);
  const mostrar = (caminho: string) => void armazenamento.mostrarArquivo(caminho).catch((e: unknown) => avisar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.`, erro: true }));

  const exportar = async (formato: FormatoDeExportacao, markdown: OpcoesDoMarkdownNaJanela) => {
    if (!trabalho || !norma) return;
    setExportando(true);
    const descricao = descricaoDoFormato(formato);
    let depoisDeMontar = "";
    try {
      const onde = await montar({ formato, doc: trabalho.documento, norma, titulo: trabalho.nome, markdown, ...(inicio.lembranca.pasta ? { pasta: inicio.lembranca.pasta } : {}), aoMontar: (aviso) => (depoisDeMontar = aviso) }, armazenamento);
      if (onde) {
        lembrarExportado(arquivo, formato, onde);
        avisar({
          texto: `${descricao.salvo}: ${nomeDoCaminho(onde)}${depoisDeMontar ? `. ${depoisDeMontar}` : ""}`,
          fica: true,
          ...(rodandoNoPrograma
            ? {
                acoes: [
                  { rotulo: "Mostrar na pasta", aoClicar: () => mostrar(onde) },
                  { rotulo: "Abrir", aoClicar: () => void armazenamento.abrirExportado().catch((e: unknown) => avisar({ texto: `Não consegui abrir o arquivo: ${(e as Error).message}.`, erro: true })) },
                ],
              }
            : {}),
        });
        setConcluida(true);
      }
    } catch (e) {
      avisar({ texto: mensagemDoErroDeExportar(formato, e, trabalho.documento), erro: true, acoes: [{ rotulo: "Tentar de novo", aoClicar: aoTentarDeNovo }] });
      aoFechar();
    } finally {
      setExportando(false);
    }
  };

  if (!trabalho || espera.visivel) {
    // Lendo o trabalho: nada aparece nas leituras rápidas; numa demorada, o carregando pequeno numa janela.
    return espera.visivel ? (
      <Janela titulo="Exportar" largura={520} aoFechar={() => {}}>
        <p className="tt-exportar-espera" role="status">
          <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
          Abrindo o trabalho
        </p>
      </Janela>
    ) : null;
  }

  return (
    <JanelaDeExportar
      formatoInicial={inicio.formato}
      avisosDe={avisosDe}
      exportando={exportando}
      concluida={concluida}
      aoEscolherFormato={gravarFormatoDeExportacao}
      markdownInicial={inicio.markdown}
      ultimos={inicio.lembranca.ultimo}
      {...(rodandoNoPrograma ? { aoMostrar: mostrar } : {})}
      arquivosDoMarkdown={doMarkdown}
      aoMudarOpcoesDoMarkdown={gravarOpcoesDoMarkdown}
      aoSalvar={(f, md) => void exportar(f, md)}
      aoFechar={aoFechar}
    />
  );
}
