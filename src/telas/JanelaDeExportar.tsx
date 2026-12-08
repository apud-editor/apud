// A janela "Arquivo › Exportar…" (6e): os formatos de saída numa lista, uma
// escolha por vez, o aviso do que sai simplificado no formato escolhido (só
// quando o trabalho usa o recurso) e o botão Salvar, que abre o "Salvar como".
// O Word (6a-2) e o Markdown (6d) entram na lista de formatos (src/exportar/formatos.ts).
// A janela fica aberta enquanto o arquivo é montado e fecha quando ele fica pronto.

import { useEffect, useMemo, useState } from "react";
import { Escrevendo } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { descricaoDoFormato, FORMATOS_DE_EXPORTACAO, type FormatoDeExportacao } from "../exportar/formatos";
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
  aoSalvar: (formato: FormatoDeExportacao) => void;
  aoFechar: () => void;
}

export default function JanelaDeExportar({ formatoInicial, avisosDe, exportando, concluida, aoEscolherFormato, aoSalvar, aoFechar }: Props) {
  const [formato, setFormato] = useState(formatoInicial);
  const espera = useEspera(exportando);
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

  return (
    <Janela idDoTitulo="titulo-de-exportar" titulo="Exportar" aoFechar={() => !ocupada && aoFechar()} classe="janela-de-exportar" focoInicial="input[type=radio]:checked">
      <form
        className="janela-do-nome-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ocupada) aoSalvar(formato);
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
