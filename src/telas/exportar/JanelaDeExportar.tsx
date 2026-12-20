// "Exportar…" (6e; M-54, M-56, M-57; R6g): uma janela só, com os quatro formatos como uma escolha só (o círculo, e embaixo do nome
// o último arquivo exportado e quando, com "Mostrar na pasta"); o PDF/A tem o "?" com a frase da ficha. Com o Markdown,
// "Texto pronto" × "Para o Pandoc" fica sempre à vista. O que sai simplificado fica recolhido, com o número de itens.
// O botão "Salvar…" abre o "Salvar como" do Windows. A janela fica aberta enquanto o arquivo é montado e fecha quando ele
// fica pronto; o aviso de depois (com "Mostrar na pasta" e "Abrir") é da tela do trabalho. R8f (linha 55): com obras
// que têm a etiqueta "faltam dados", uma linha discreta diz quantas, com "Ver"; não impede exportar. R9a (W6): o mesmo para
// as citações que apontam para uma obra apagada (as que saem como "(referência apagada)"), em todos os formatos.

import { useEffect, useMemo, useState } from "react";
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
   * Quantas obras deste trabalho têm a etiqueta "faltam dados" (R8f, linha 55): com alguma, uma linha discreta diz
   * quantas, com "Ver", que fecha a janela e mostra essas obras na coluna Referências. Não impede exportar.
   */
  obrasComFalta?: number;
  aoVerObrasComFalta?: () => void;
  /** Quantas citações apontam para uma obra apagada (W6): com alguma, a mesma linha discreta, com "Ver", que fecha a janela
   * e leva à primeira delas. Não impede exportar. */
  citacoesApagadas?: number;
  aoVerCitacoesApagadas?: () => void;
}

export default function JanelaDeExportar({ formatoInicial, avisosDe, exportando, concluida, aoEscolherFormato, aoSalvar, aoFechar, markdownInicial, arquivosDoMarkdown, aoMudarOpcoesDoMarkdown, ultimos = {}, aoMostrar, simplificadoAbertoDeInicio, obrasComFalta = 0, aoVerObrasComFalta, citacoesApagadas = 0, aoVerCitacoesApagadas }: Props) {
  const [formato, setFormato] = useState(formatoInicial);
  const [markdown, setMarkdown] = useState(markdownInicial);
  const [simplificadoAberto, setSimplificadoAberto] = useState(!!simplificadoAbertoDeInicio);
  const vaiJunto = formato === "md" ? arquivosDoMarkdown(markdown.citacoes) : null;
  // A exportação tem a abelha: se a Prévia atualiza ao mesmo tempo, só esta se mexe (marca/espera.ts).
  const espera = useEspera(exportando, PRIORIDADE_DA_EXPORTACAO);
  const avisos = useMemo(() => avisosDe(formato), [avisosDe, formato]);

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

  return (
    <Janela
      titulo="Exportar"
      aoFechar={() => !ocupada && aoFechar()}
      largura={520}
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

        {formato === "md" ? (
          <fieldset className="ex-markdown" disabled={ocupada}>
            <div className="ex-markdown__campo">
              <span className="ex-markdown__rotulo">Citações</span>
              <EscolhaEntrePoucas
                rotulo="Citações"
                opcoes={[
                  { valor: "pronto", rotulo: "Texto pronto" },
                  { valor: "pandoc", rotulo: "Para o Pandoc" },
                ]}
                valor={markdown.citacoes}
                aoMudar={(citacoes) => escolherMarkdown({ citacoes })}
              />
            </div>
            {vaiJunto ? (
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
            <Botao variante="quieto" altura={28} aria-expanded={simplificadoAberto} onClick={() => setSimplificadoAberto((a) => !a)}>
              {`Sai simplificado (${avisos.length})`}
              <Icone nome="abrir-lista" tamanho={18} />
            </Botao>
            {simplificadoAberto ? (
              <ul className="ex-simplificado__lista">
                {avisos.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {obrasComFalta > 0 && aoVerObrasComFalta ? (
          <p className="ex-faltam" role="status">
            {`${obrasComFalta} ${obrasComFalta === 1 ? "obra" : "obras"} com dados faltando`}
            <span aria-hidden="true">·</span>
            <Botao variante="quieto" altura={24} disabled={ocupada} onClick={aoVerObrasComFalta} aria-label="Ver as obras com dados faltando">
              Ver
            </Botao>
          </p>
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
      </form>
    </Janela>
  );
}
