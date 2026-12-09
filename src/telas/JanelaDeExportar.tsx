// A janela "Arquivo › Exportar…" (6e): os formatos de saída numa lista, uma
// escolha por vez, o aviso do que sai simplificado no formato escolhido (só
// quando o trabalho usa o recurso) e o botão Salvar, que abre o "Salvar como".
// O Word (6a-2) e o Markdown (6d) entram na lista de formatos (src/exportar/formatos.ts).
// Com o Markdown escolhido, aparecem as duas escolhas dele (6d): como as
// citações saem e como as imagens e o .bib vão junto do .md.
// A janela fica aberta enquanto o arquivo é montado e fecha quando ele fica pronto.

import { useEffect, useMemo, useState } from "react";
import { Escrevendo } from "../marca/Marca";
import { PRIORIDADE_DA_EXPORTACAO, useEspera } from "../marca/espera";
import { descricaoDoFormato, FORMATOS_DE_EXPORTACAO, type FormatoDeExportacao } from "../exportar/formatos";
import type { OpcoesDoMarkdownNaJanela } from "../exportar/preferencia";
import Janela from "./Janela";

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
  /** O trabalho cita obras: a escolha do jeito de citar aparece. */
  temCitacoes: boolean;
  /** O que vai junto do .md no jeito de citar escolhido ("as imagens e o .bib"), ou null quando nada vai e a escolha não aparece. */
  arquivosDoMarkdown: (citacoes: OpcoesDoMarkdownNaJanela["citacoes"]) => string | null;
  aoMudarOpcoesDoMarkdown: (opcoes: OpcoesDoMarkdownNaJanela) => void;
}

export default function JanelaDeExportar({ formatoInicial, avisosDe, exportando, concluida, aoEscolherFormato, aoSalvar, aoFechar, markdownInicial, temCitacoes, arquivosDoMarkdown, aoMudarOpcoesDoMarkdown }: Props) {
  const [formato, setFormato] = useState(formatoInicial);
  const [markdown, setMarkdown] = useState(markdownInicial);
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

  return (
    <Janela idDoTitulo="titulo-de-exportar" titulo="Exportar" aoFechar={() => !ocupada && aoFechar()} classe="janela-de-exportar" focoInicial="input[type=radio]:checked">
      <form
        className="janela-do-nome-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ocupada) aoSalvar(formato, markdown);
        }}
      >
        <fieldset className="grupo-form" disabled={ocupada}>
          <legend>Formato</legend>
          {FORMATOS_DE_EXPORTACAO.map((f) => (
            <label key={f.id} className="opcao-escolha opcao-de-exportar">
              <input type="radio" name="formato-de-exportacao" checked={f.id === formato} onChange={() => escolher(f.id)} />
              <span>
                <span className="opcao-de-exportar-nome">{f.rotulo}</span>
                <span className="opcao-de-exportar-para">{f.para}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {formato === "md" && temCitacoes && (
          <fieldset className="grupo-form" disabled={ocupada}>
            <legend>Citações</legend>
            <label className="opcao-escolha opcao-de-exportar">
              <input type="radio" name="citacoes-do-markdown" checked={markdown.citacoes === "pronto"} onChange={() => escolherMarkdown({ citacoes: "pronto" })} />
              <span>
                <span className="opcao-de-exportar-nome">Texto pronto</span>
                <span className="opcao-de-exportar-para">Como no PDF: (Silva, 2020, p. 15).</span>
              </span>
            </label>
            <label className="opcao-escolha opcao-de-exportar">
              <input type="radio" name="citacoes-do-markdown" checked={markdown.citacoes === "pandoc"} onChange={() => escolherMarkdown({ citacoes: "pandoc" })} />
              <span>
                <span className="opcao-de-exportar-nome">Para o Pandoc</span>
                <span className="opcao-de-exportar-para">[@silva2020, p. 15], com um arquivo .bib das obras.</span>
              </span>
            </label>
          </fieldset>
        )}
        {vaiJunto && (
          <fieldset className="grupo-form" disabled={ocupada}>
            <legend>Arquivos</legend>
            <label className="opcao-escolha opcao-de-exportar">
              <input type="radio" name="arquivos-do-markdown" checked={markdown.arquivos === "zip"} onChange={() => escolherMarkdown({ arquivos: "zip" })} />
              <span>
                <span className="opcao-de-exportar-nome">Um .zip com tudo</span>
                <span className="opcao-de-exportar-para">O .md com {vaiJunto}, num arquivo só.</span>
              </span>
            </label>
            <label className="opcao-escolha opcao-de-exportar">
              <input type="radio" name="arquivos-do-markdown" checked={markdown.arquivos === "pasta"} onChange={() => escolherMarkdown({ arquivos: "pasta" })} />
              <span>
                <span className="opcao-de-exportar-nome">Uma pasta ao lado do .md</span>
                <span className="opcao-de-exportar-para">{vaiJunto[0].toUpperCase() + vaiJunto.slice(1)} ficam ao lado do .md, no lugar que você escolher.</span>
              </span>
            </label>
          </fieldset>
        )}
        {avisos.length > 0 && (
          <div className="aviso-de-exportar" role="status">
            <b>Sai simplificado</b>
            {avisos.map((a) => (
              <p key={a} className="aviso-form">
                {a}
              </p>
            ))}
          </div>
        )}
        <div className="troca-botoes">
          <button type="button" className="btn" disabled={ocupada} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn primario" disabled={ocupada}>
            {ocupada ? (
              <>
                {/* Montando: a abelha monta a página; ficou pronto: ela vira colmeia e a janela fecha (0d-4). */}
                {espera.visivel && <Escrevendo altura={14} pronto={espera.pronto} aoTerminar={espera.terminou} curto />}
                {descricaoDoFormato(formato).montando}
              </>
            ) : (
              "Salvar…"
            )}
          </button>
        </div>
      </form>
    </Janela>
  );
}
