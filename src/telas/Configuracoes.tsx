import { useEffect, useRef, useState } from "react";
import type { Abertura, DadosDoTrabalho, Referencia, TipoDeTrabalho } from "../documento/modelo";
import { prenderTab } from "../editor/foco";
import { Personalizar } from "../editor/Ajustes";
import type { Escrita, LinhaDaJanelinha } from "../editor/janelinha";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import { IDIOMAS_DO_APUD, idiomaDoApud } from "../modelos/idiomas";
import type { ModeloResolvido } from "../modelos/tipos";
import type { SituacaoDaPaginaDeTitulo } from "./abertura";
import CamposDosDados from "./CamposDosDados";
import type { FormaNaTela } from "./ListaDeAfiliacoes";
import EscolhasDoAutor from "./EscolhasDoAutor";
import ForaDaNormaDoTrabalho from "./ForaDaNormaDoTrabalho";
import type { Documento } from "../documento/modelo";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import { TIPOS } from "./trabalho";

export const ABAS = [
  { id: "trabalho", nome: "Trabalho" },
  { id: "dados", nome: "Dados" },
  { id: "escolhas", nome: "Escolhas do autor" },
] as const;
export type AbaDasConfiguracoes = (typeof ABAS)[number]["id"];

interface Props {
  aba: AbaDasConfiguracoes;
  aoTrocarAba: (a: AbaDasConfiguracoes) => void;
  dados: DadosDoTrabalho;
  abertura: Abertura;
  /** O nome da norma do trabalho. */
  nomeDaNorma: string;
  modelo: ModeloResolvido;
  /** Os modelos que o trabalho pode usar (os do Apud e os da pessoa, 4b-1). */
  modelos: Array<{ id: string; nome: string; grupo: "apud" | "pessoa" }>;
  escolhas: EscolhaDoAutor[];
  /** As obras do trabalho, para os avisos das Escolhas do autor (5c-2). */
  referencias?: readonly Referencia[];
  aoMudarDados: (d: DadosDoTrabalho) => void;
  aoMudarAbertura: (fazer: (a: Abertura) => Abertura) => void;
  /** Troca o modelo do trabalho, pelo código. */
  aoTrocarNorma: (id: string) => void;
  aoEscolher: (e: EscolhaDoAutor, valor: string) => void;
  /** As linhas "Fonte do trabalho" e "Tamanho da letra", lidas do modelo com as escolhas de agora (as mesmas do ⚙ do parágrafo). */
  lerLinhasDaFonte: () => LinhaDaJanelinha[];
  /** Muda a fonte ou o tamanho do trabalho todo ("todos os iguais" no elemento Texto). */
  aoMudarFonte: (escrita: Escrita) => { ok: true; avisos: string[] } | { ok: false; erro: string };
  /** O que a página de título do modelo faz neste trabalho: os campos Título curto e Nota do autor aparecem em Dados quando o modelo tem página de título. */
  paginaDeTitulo?: SituacaoDaPaginaDeTitulo;
  /** A função que o modelo dá ao orientador na banca (em cinza no campo Função dele). */
  funcaoDoOrientador?: string;
  /** A forma das afiliações no modelo, para a prévia em Dados (etapa 3k-2). */
  formaDasAfiliacoes?: FormaNaTela;
  /** O que o trabalho tem fora da norma, lido na hora de abrir a aba (e o documento, para dar nome aos blocos). */
  lerForaDaNorma?: () => { fora: ForaDaNormaNoTrabalho; documento: Documento };
  /** Fecha as Configurações e leva ao bloco. */
  aoIrAoBloco?: (lugar: LugarDoBloco) => void;
  aoFechar: () => void;
}

/**
 * As Configurações do trabalho: tipo, norma, versão sem identificação, dados e
 * escolhas do autor. Os elementos antes do texto (capa, resumos...) ficam na
 * Abertura, no alto do texto (etapa 3, parte 3a).
 */
export default function Configuracoes(p: Props) {
  const janela = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        p.aoFechar();
      }
      if (ev.key === "Tab" && !ev.altKey && !ev.ctrlKey && !ev.metaKey && janela.current && prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
  }, [p.aoFechar]);

  const moverAba = (ev: React.KeyboardEvent, i: number) => {
    const delta = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    ev.preventDefault();
    const novo = ABAS[(i + delta + ABAS.length) % ABAS.length];
    p.aoTrocarAba(novo.id);
    requestAnimationFrame(() => document.getElementById(`aba-${novo.id}`)?.focus());
  };

  return (
    <div className="janela-fundo">
      <div ref={janela} className="janela-citacao janela-configuracoes" role="dialog" aria-modal="true" aria-labelledby="titulo-das-configuracoes">
        <div className="gaveta-topo">
          <h2 id="titulo-das-configuracoes">Configurações do trabalho</h2>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={p.aoFechar}>
            Fechar
          </button>
        </div>
        <div className="abas" role="tablist" aria-label="Configurações">
          {ABAS.map((a, i) => (
            <button
              key={a.id}
              id={`aba-${a.id}`}
              type="button"
              role="tab"
              aria-selected={p.aba === a.id}
              aria-controls={`painel-${a.id}`}
              tabIndex={p.aba === a.id ? 0 : -1}
              className={`aba ${p.aba === a.id ? "on" : ""}`}
              onClick={() => p.aoTrocarAba(a.id)}
              onKeyDown={(ev) => moverAba(ev, i)}
            >
              {a.nome}
            </button>
          ))}
        </div>

        <div id={`painel-${p.aba}`} role="tabpanel" aria-labelledby={`aba-${p.aba}`} className="painel-da-aba">
          {p.aba === "trabalho" && (
            <>
              <fieldset className="grupo-form">
                <legend>Tipo de trabalho</legend>
                {TIPOS.map((t) => (
                  <label key={t.tipo} className="opcao-escolha">
                    <input
                      type="radio"
                      name="config-tipo"
                      checked={p.dados.tipo === t.tipo}
                      onChange={() => p.aoMudarDados({ ...p.dados, tipo: t.tipo as TipoDeTrabalho })}
                    />
                    <span>
                      {t.nome}
                      <span className="dica-form"> — {t.explicacao}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="grupo-form">
                <legend>Modelo</legend>
                <div className="seletor-norma" role="group" aria-label="Modelo do trabalho">
                  {p.modelos
                    .filter((m) => m.grupo === "apud")
                    .map((m) => {
                      const on = m.id === p.modelo.identificacao.id;
                      return (
                        <button key={m.id} type="button" className={`seg ${on ? "on" : ""}`} aria-pressed={on} onClick={() => p.aoTrocarNorma(m.id)}>
                          {m.nome}
                        </button>
                      );
                    })}
                </div>
                {p.modelos.some((m) => m.grupo === "pessoa") && (
                  <div className="modelos-da-pessoa" role="group" aria-label="Seus modelos">
                    <span className="dica-form">Seus modelos:</span>
                    {p.modelos
                      .filter((m) => m.grupo === "pessoa")
                      .map((m) => (
                        <label key={m.id} className="opcao-escolha">
                          <input type="radio" name="modelo-da-pessoa" checked={m.id === p.modelo.identificacao.id} onChange={() => p.aoTrocarNorma(m.id)} />
                          <span>{m.nome}</span>
                        </label>
                      ))}
                  </div>
                )}
                <p className="dica-form">Trocar de modelo não apaga nada: o texto, os dados e as referências continuam, e o PDF muda de forma.</p>
              </fieldset>
              <FonteDoTrabalho lerLinhas={p.lerLinhasDaFonte} aoMudar={p.aoMudarFonte} nomeDaNorma={p.nomeDaNorma} />
              <fieldset className="grupo-form">
                <legend>Avaliação cega</legend>
                <label className="marcar-form">
                  <input
                    type="checkbox"
                    checked={p.abertura.semIdentificacao}
                    onChange={(e) => p.aoMudarAbertura((a) => ({ ...a, semIdentificacao: e.target.checked }))}
                  />
                  <span>Versão sem identificação</span>
                </label>
                <p className="dica-form">Os nomes dos autores e do orientador e as afiliações ficam guardados, mas não saem no PDF.</p>
              </fieldset>
              {p.lerForaDaNorma && p.aoIrAoBloco && <ForaDaNormaNaAba ler={p.lerForaDaNorma} nomeDaNorma={p.nomeDaNorma} aoIrAoBloco={p.aoIrAoBloco} />}
              {/* 3n-3a: o idioma do trabalho, que vale para o texto todo (a hifenização, as aspas e as palavras do modelo). */}
              <fieldset className="grupo-form">
                <legend>Idioma do trabalho</legend>
                <select
                  className="seletor idioma-do-trabalho"
                  aria-label="Idioma do trabalho"
                  value={idiomaDoApud(p.dados.idioma).codigo}
                  onChange={(e) => p.aoMudarDados({ ...p.dados, idioma: e.target.value })}
                >
                  {IDIOMAS_DO_APUD.map((i) => (
                    <option key={i.codigo} value={i.codigo}>
                      {i.nome}
                    </option>
                  ))}
                </select>
              </fieldset>
            </>
          )}

          {p.aba === "dados" && <CamposDosDados dados={p.dados} aoMudar={p.aoMudarDados} nomeDaNorma={p.nomeDaNorma} paginaDeTitulo={p.paginaDeTitulo} funcaoDoOrientador={p.funcaoDoOrientador} formaDasAfiliacoes={p.formaDasAfiliacoes} />}

          {p.aba === "escolhas" && <EscolhasDoAutor escolhas={p.escolhas} nomeDaNorma={p.nomeDaNorma} aoEscolher={p.aoEscolher} referencias={p.referencias} />}
        </div>
      </div>
    </div>
  );
}

function ForaDaNormaNaAba({ ler, nomeDaNorma, aoIrAoBloco }: { ler: NonNullable<Props["lerForaDaNorma"]>; nomeDaNorma: string; aoIrAoBloco: (l: LugarDoBloco) => void }) {
  const { fora, documento } = ler();
  return <ForaDaNormaDoTrabalho fora={fora} documento={documento} nomeDaNorma={nomeDaNorma} aoIrAoBloco={aoIrAoBloco} />;
}

/**
 * Fonte e tamanho do trabalho (etapa 3b): os mesmos botões do ⚙ do parágrafo.
 * Quando a escolha sai do que a norma pede, o Apud aceita e avisa.
 */
export function FonteDoTrabalho(p: {
  lerLinhas: () => LinhaDaJanelinha[];
  aoMudar: (escrita: Escrita) => { ok: true; avisos: string[] } | { ok: false; erro: string };
  nomeDaNorma: string;
}) {
  // Depois de mudar, as linhas são lidas de novo (o modelo com a escolha nova).
  const [, setVez] = useState(0);
  const [mensagens, setMensagens] = useState<{ avisos: string[]; erro: string | null }>({ avisos: [], erro: null });
  const escolher = (escrita: Escrita) => {
    const r = p.aoMudar(escrita);
    setMensagens(r.ok ? { avisos: r.avisos, erro: null } : { avisos: [], erro: r.erro });
    setVez((v) => v + 1);
  };
  return (
    <fieldset className="grupo-form">
      <legend>Fonte e tamanho</legend>
      {p.lerLinhas().map((l) => (
        <div key={l.rotulo} className="linha-da-fonte">
          <span className="rotulo-da-fonte">{l.rotulo === "Fonte do trabalho" ? "Fonte" : "Tamanho"}</span>
          <div className="seletor-norma" role="group" aria-label={l.rotulo}>
            {l.opcoes.map((o) => (
              <button key={o.rotulo} type="button" className={`seg ${o.ativa ? "on" : ""}`} aria-pressed={o.ativa} onClick={() => escolher(o.escrita)}>
                {o.rotulo}
              </button>
            ))}
          </div>
          {l.personalizar && <Personalizar linha={l.rotulo} p={l.personalizar} aoEscrever={escolher} />}
        </div>
      ))}
      {mensagens.erro && (
        <p className="aviso-form" role="alert">
          {mensagens.erro}
        </p>
      )}
      {mensagens.avisos.map((a) => (
        <p key={a} className="aviso-form" role="status">
          {a}
        </p>
      ))}
      <p className="dica-form">Vale para todo o texto. As citações longas, as notas e as legendas continuam menores, como a {p.nomeDaNorma} pede. Também dá para mudar no ⚙ de qualquer parágrafo.</p>
    </fieldset>
  );
}
