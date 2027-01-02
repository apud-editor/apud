// "Exportar…" (6e; M-54, M-56, M-57; R6g): uma janela só, com os quatro formatos como uma escolha só (o círculo, e embaixo do nome
// o último arquivo exportado e quando, com "Mostrar na pasta"); o PDF/A tem o "?" com a frase da ficha. Com o Markdown,
// "Texto pronto" × "Para o Pandoc" fica sempre à vista. O que sai simplificado fica recolhido, com o número de itens.
// O botão "Salvar…" abre o "Salvar como" do Windows. A janela fica aberta enquanto o arquivo é montado e fecha quando ele
// fica pronto; o aviso de depois (com "Mostrar na pasta" e "Abrir") é da tela do trabalho. R8f (linha 55): com obras
// que têm a etiqueta "faltam dados", uma linha discreta diz quantas, com "Ver"; não impede exportar. R9a (W6): o mesmo para
// as citações que apontam para uma obra apagada (as que saem como "(referência apagada)"), em todos os formatos.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Escrevendo } from "../../marca/Marca";
import { PRIORIDADE_DA_EXPORTACAO, useEspera } from "../../marca/espera";
import { descricaoDoFormato, FORMATOS_DE_EXPORTACAO, FRASE_DO_PDFA, type FormatoDeExportacao } from "../../exportar/formatos";
import { nomeDoCaminho, type ExportadoUmaVez } from "../../exportar/lembrancas";
import type { OpcoesDoMarkdownNaJanela } from "../../exportar/preferencia";
import { Ajuda } from "../../pecas/Ajuda";
import { Botao } from "../../pecas/Botao";
import { EscolhaComDescricao, EscolhaEntrePoucas, type OpcaoComDescricao } from "../../pecas/Escolha";
import Icone from "../../pecas/Icone";
import { Janela } from "../../pecas/Janela";
import { fraseDoQueFalta, type ResumoDoQueFalta } from "../../referencias/faltam";
import { quando } from "../trabalhos/lembrancas";

interface Props {
  /** O último formato que a pessoa escolheu (nas preferências do programa). */
  formatoInicial: FormatoDeExportacao;
  /** O que sai simplificado no formato, para este trabalho. */
  avisosDe: (formato: FormatoDeExportacao) => string[];
  /** O arquivo está sendo montado. */
  exportando: boolean;
  /** O arquivo foi salvo: a janela fecha, depois que a espera termina. */
  concluida: boolean;
  aoEscolherFormato: (formato: FormatoDeExportacao) => void;
  aoSalvar: (formato: FormatoDeExportacao, markdown: OpcoesDoMarkdownNaJanela) => void;
  aoFechar: () => void;
  /** As escolhas do Markdown da última vez (nas preferências do programa). */
  markdownInicial: OpcoesDoMarkdownNaJanela;
  /** O que vai junto do .md no jeito de citar escolhido ("as imagens e o .bib"), ou null quando nada vai e a escolha não aparece. */
  arquivosDoMarkdown: (citacoes: OpcoesDoMarkdownNaJanela["citacoes"]) => string | null;
  aoMudarOpcoesDoMarkdown: (opcoes: OpcoesDoMarkdownNaJanela) => void;
  /** O último arquivo exportado deste trabalho, em cada formato (o Apud lembra, R3e). */
  ultimos?: Partial<Record<FormatoDeExportacao, ExportadoUmaVez>>;
  /** "Mostrar na pasta": só no programa instalado (na prévia do navegador não há pasta para mostrar). */
  aoMostrar?: (caminho: string) => void;
  /** Só para a galeria e os testes: o que sai simplificado já à vista. */
  simplificadoAbertoDeInicio?: boolean;
  /**
   * O que falta nas obras que saem (R8f, linha 55; R27o-6, item 52): uma linha diz o que a norma pede e falta, com
   * "Ver", que fecha a janela e mostra essas obras na coluna Referências; outra, o que só é recomendado. Não impede exportar.
   */
  oQueFalta?: ResumoDoQueFalta;
  aoVerObrasComFalta?: () => void;
  /** Quantas citações apontam para uma obra apagada (W6): com alguma, a mesma linha discreta, com "Ver", que fecha a janela
   * e leva à primeira delas. Não impede exportar. */
  citacoesApagadas?: number;
  aoVerCitacoesApagadas?: () => void;
}

export default function JanelaDeExportar({ formatoInicial, avisosDe, exportando, concluida, aoEscolherFormato, aoSalvar, aoFechar, markdownInicial, arquivosDoMarkdown, aoMudarOpcoesDoMarkdown, ultimos = {}, aoMostrar, simplificadoAbertoDeInicio, oQueFalta, aoVerObrasComFalta, citacoesApagadas = 0, aoVerCitacoesApagadas }: Props) {
  const obrasComFalta = oQueFalta?.obras ?? 0;
  const [formato, setFormato] = useState(formatoInicial);
  const [markdown, setMarkdown] = useState(markdownInicial);
  const [simplificadoAberto, setSimplificadoAberto] = useState(!!simplificadoAbertoDeInicio);
  // A exportação tem a abelha: se a Prévia atualiza ao mesmo tempo, só esta se mexe (marca/espera.ts).
  const espera = useEspera(exportando, PRIORIDADE_DA_EXPORTACAO);
  const avisos = useMemo(() => avisosDe(formato), [avisosDe, formato]);

  // Quanto ela ainda pode crescer (R18b): a maior de todas as versões, medida uma vez, ao abrir, sem aparecer. Com isso, a
  // janela já nasce onde a maior cabe, e o alto não se mexe mais. (O primeiro filho de cada versão faz as vezes dos formatos.)
  const regua = useRef<HTMLDivElement>(null);
  const [medindo, setMedindo] = useState(true);
  const [vaiCrescer, setVaiCrescer] = useState(0);
  useLayoutEffect(() => {
    if (!medindo) return;
    const [desta, ...todas] = Array.from(regua.current?.children ?? [], (v) => (v as HTMLElement).offsetHeight);
    setVaiCrescer(Math.max(0, ...todas) - (desta ?? 0));
    setMedindo(false);
  }, [medindo]);

  // Salvou: a janela espera a abelha terminar a página e então fecha.
  useEffect(() => {
    if (concluida && !exportando && !espera.visivel) aoFechar();
  }, [concluida, exportando, espera.visivel, aoFechar]);

  const ocupada = exportando || espera.visivel;
  const escolher = (f: FormatoDeExportacao) => {
    setFormato(f);
    aoEscolherFormato(f);
  };
  const escolherMarkdown = (mudanca: Partial<OpcoesDoMarkdownNaJanela>) => {
    const novas = { ...markdown, ...mudanca };
    setMarkdown(novas);
    aoMudarOpcoesDoMarkdown(novas);
  };
  const salvar = () => {
    if (!ocupada) aoSalvar(formato, markdown);
  };

  const opcoes: OpcaoComDescricao<FormatoDeExportacao>[] = FORMATOS_DE_EXPORTACAO.map((f) => {
    const ultimo = ultimos[f.id];
    // O "?" fica colado ao nome; "Mostrar na pasta", à direita da linha.
    const junto = f.id === "pdfa" ? <Ajuda nome="O que é PDF/A" frase={FRASE_DO_PDFA} /> : undefined;
    const acoes =
      ultimo && aoMostrar ? (
        <Botao variante="quieto" altura={28} icone="mostrar-na-pasta" disabled={ocupada} onClick={() => aoMostrar(ultimo.caminho)} aria-label={`Mostrar na pasta o último ${f.rotulo}`}>
          Mostrar na pasta
        </Botao>
      ) : undefined;
    return { valor: f.id, rotulo: f.rotulo, ...(ultimo ? { descricao: `${nomeDoCaminho(ultimo.caminho)} · ${quando(ultimo.quando)}` } : {}), ...(junto ? { junto } : {}), ...(acoes ? { acoes } : {}) };
  });

  /** O que vem embaixo dos formatos: muda com o formato, com as citações do Markdown e com a lista do que sai simplificado. */
  const embaixo = (f: FormatoDeExportacao, citacoes: OpcoesDoMarkdownNaJanela["citacoes"], avisos: string[], aberto: boolean) => (
    <>
      {f === "md" ? (
        <fieldset className="ex-markdown" disabled={ocupada}>
          <div className="ex-markdown__campo">
            <span className="ex-markdown__rotulo">Citações</span>
            <EscolhaEntrePoucas
              rotulo="Citações"
              opcoes={[
                { valor: "pronto", rotulo: "Texto pronto" },
                { valor: "pandoc", rotulo: "Para o Pandoc" },
              ]}
              valor={citacoes}
              aoMudar={(novas) => escolherMarkdown({ citacoes: novas })}
            />
          </div>
          {f === "md" && arquivosDoMarkdown(citacoes) ? (
            <div className="ex-markdown__campo">
              <span className="ex-markdown__rotulo">Arquivos</span>
              <EscolhaEntrePoucas
                rotulo="Arquivos"
                opcoes={[
                  { valor: "zip", rotulo: "Um .zip com tudo" },
                  { valor: "pasta", rotulo: "Uma pasta ao lado" },
                ]}
                valor={markdown.arquivos}
                aoMudar={(arquivos) => escolherMarkdown({ arquivos })}
              />
            </div>
          ) : null}
        </fieldset>
      ) : null}

      {avisos.length > 0 ? (
        <div className="ex-simplificado" role="status">
          <Botao variante="quieto" altura={28} aria-expanded={aberto} onClick={() => setSimplificadoAberto((a) => !a)}>
            {`Sai simplificado (${avisos.length})`}
            <Icone nome="abrir-lista" tamanho={18} />
          </Botao>
          {aberto ? (
            <ul className="ex-simplificado__lista">
              {avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {obrasComFalta > 0 && oQueFalta && aoVerObrasComFalta ? (
        <p className="ex-faltam" role="status">
          {`Falta o que a norma pede: ${fraseDoQueFalta(oQueFalta.pedidos)}`}
          <span aria-hidden="true">·</span>
          <Botao variante="quieto" altura={24} disabled={ocupada} onClick={aoVerObrasComFalta} aria-label="Ver as obras com dados faltando">
            Ver
          </Botao>
        </p>
      ) : null}
      {oQueFalta && oQueFalta.recomendados.length > 0 && aoVerObrasComFalta ? (
        <p className="ex-faltam" role="status">{`Falta o recomendado: ${fraseDoQueFalta(oQueFalta.recomendados)}`}</p>
      ) : null}
      {citacoesApagadas > 0 && aoVerCitacoesApagadas ? (
        <p className="ex-faltam ex-apagadas" role="status">
          {citacoesApagadas === 1 ? "1 citação aponta para uma obra apagada" : `${citacoesApagadas} citações apontam para uma obra apagada`}
          <span aria-hidden="true">·</span>
          <Botao variante="quieto" altura={24} disabled={ocupada} onClick={aoVerCitacoesApagadas} aria-label="Ver as citações de obra apagada">
            Ver
          </Botao>
        </p>
      ) : null}
    </>
  );

  return (
    <Janela
      titulo="Exportar"
      aoFechar={() => !ocupada && aoFechar()}
      largura={520}
      vaiCrescer={vaiCrescer}
      focoInicial='[role="radio"][aria-checked="true"]'
      acoes={
        <>
          <Botao altura={36} disabled={ocupada} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" type="submit" form="ex-formulario" disabled={ocupada}>
            {ocupada ? (
              <>
                {/* Montando: a abelha monta a página; ficou pronto: ela vira colmeia e a janela fecha (0d-4). */}
                {espera.visivel && <Escrevendo altura={14} pronto={espera.pronto} aoTerminar={espera.terminou} curto />}
                {descricaoDoFormato(formato).montando}
              </>
            ) : (
              "Salvar…"
            )}
          </Botao>
        </>
      }
    >
      <form
        id="ex-formulario"
        className="ex-formulario"
        onSubmit={(e) => {
          e.preventDefault();
          salvar();
        }}
        onKeyDown={(e) => {
          // Enter num formato salva, como num círculo de formulário; nos botões da linha (Mostrar na pasta, o "?") é deles.
          if (e.key === "Enter" && (e.target as HTMLElement).closest('[role="radio"]')) {
            e.preventDefault();
            salvar();
          }
        }}
      >
        <fieldset className="ex-grupo" disabled={ocupada}>
          <EscolhaComDescricao rotulo="Formato" opcoes={opcoes} valor={formato} aoMudar={escolher} />
        </fieldset>

        {embaixo(formato, markdown.citacoes, avisos, simplificadoAberto)}
        {medindo ? (
          <div ref={regua} className="ex-regua" aria-hidden="true" inert>
            <div className="ex-formulario">
              <span />
              {embaixo(formato, markdown.citacoes, avisos, simplificadoAberto)}
            </div>
            {FORMATOS_DE_EXPORTACAO.flatMap(({ id }) =>
              (id === "md" ? (["pronto", "pandoc"] as const) : (["pronto"] as const)).map((citacoes) => (
                <div key={`${id} ${citacoes}`} className="ex-formulario">
                  <span />
                  {embaixo(id, citacoes, avisosDe(id), true)}
                  {/* As obras com dados faltando são contadas depois de a janela abrir: a linha delas já tem lugar. */}
                  {obrasComFalta === 0 && aoVerObrasComFalta ? (
                    <p className="ex-faltam">
                      <Botao variante="quieto" altura={24}>
                        Ver
                      </Botao>
                    </p>
                  ) : null}
                </div>
              )),
            )}
          </div>
        ) : null}
      </form>
    </Janela>
  );
}
