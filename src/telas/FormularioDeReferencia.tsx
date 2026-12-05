import { useEffect, useId, useRef, useState } from "react";
import { MarcasDaObra } from "./MarcasDaObra";
import { PedacosDaLista } from "./ListaDeReferenciasNoTexto";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import type { PedacoDaLista } from "../citacoes/lista";
import { esbocoDaReferencia, fazFalta } from "../referencias/previa-do-formulario";
import { paraMinusculas, pedeMinusculas } from "../referencias/minusculas";
import type { ObraSemCitacao } from "../documento/modelo";
import type { Referencia, TipoDeReferencia } from "../documento/modelo";
import {
  camposDoTipo,
  DESCRICAO_DOS_TIPOS,
  formularioParaReferencia,
  formularioVazio,
  instituicaoVazia,
  NOME_DO_TIPO_NA_TELA,
  PERGUNTA_DO_GRUPO,
  pessoaVazia,
  referenciaParaFormulario,
  TIPOS_NO_FORMULARIO,
  type AutorNoFormulario,
  type CampoDeTexto,
  type ChaveDoCampo,
  type DataNoFormulario,
  type ErroDoFormulario,
  type Formulario,
} from "../referencias/formulario";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

interface Props {
  /** A fonte que está sendo editada. Sem ela, é uma fonte nova. */
  base?: Referencia;
  /**
   * Quando a fonte veio da busca pelo DOI: "base" é então a fonte trazida do
   * Crossref, que ainda não foi salva. O formulário avisa o que conferir.
   */
  origemDoi?: { avisos: string[] };
  /**
   * Uma fonte nova que já começa preenchida (5e-4: "Novo capítulo deste livro", com o livro). Sem
   * `base`, é sempre uma fonte nova: salvar cria outra obra, e o formulário diz `titulo` no alto.
   */
  rascunho?: { formulario: Formulario; titulo: string };
  /** Os códigos que já existem, para o código novo não repetir. */
  existentes: string[];
  aoSalvar: (r: Referencia) => void;
  aoCancelar: () => void;
  /**
   * A marca da fonte que não é citada no texto (5d-2): "nas referências" ou "consultada". Só
   * vem para uma fonte já cadastrada e ainda não citada; sem `aoMarcar`, o formulário não mostra a marca.
   */
  marca?: ObraSemCitacao | null;
  aoMarcar?: (marca: ObraSemCitacao | null) => void;
  /**
   * O estilo do trabalho (5e-3): a referência pronta no pé do formulário e a faixa nos campos
   * vazios que o modelo mostra. Sem ele (o documento de exemplo do Editor de modelo), nada disso aparece.
   */
  estilo?: EstiloDoFormulario;
}

/** O que a pessoa digitou, sem o tipo: o formulário só marca o que falta depois que ela começa a preencher. */
const oQueFoiDigitado = (f: Formulario): string => JSON.stringify({ ...f, tipo: undefined });

/** O que se diz de um campo preenchido que o modelo não mostra (descoberto em src/referencias/previa-do-formulario.ts). */
const SEM_USO = "Este modelo não mostra este dado.";

/** Os campos de título que têm o "Passar para minúsculas" (5e-4) e o subtítulo que vai junto. */
const SUBTITULO_DO_TITULO: Partial<Record<ChaveDoCampo, ChaveDoCampo>> = { titulo: "subtitulo", "publicacao.titulo": "publicacao.subtitulo" };
/** Só o título do livro no capítulo: o nome da revista, dos anais e do jornal é nome próprio. */
const comMinusculas = (tipo: TipoDeReferencia, chave: ChaveDoCampo) => chave === "titulo" || (chave === "publicacao.titulo" && tipo === "capitulo");

/** A data de hoje no formulário (o botão "Hoje" da data de acesso; 5e-4, decisão 21). */
const hojeNoFormulario = (agora = new Date()): DataNoFormulario => ({ ano: String(agora.getFullYear()), mes: String(agora.getMonth() + 1), dia: String(agora.getDate()) });

/**
 * O formulário "Adicionar à mão": um por tipo, só com os campos que o tipo usa.
 *
 * Os campos raros (5c-2, escolha do Francisco) abrem por um "+" junto do que
 * eles completam: o nome pelo qual a pessoa é conhecida e a sigla e a
 * jurisdição da instituição, na linha de cada autor; o nome abreviado da
 * revista, embaixo da revista; o repositório, embaixo da universidade. A lei
 * publicada no Diário Oficial abre os campos dele por uma pergunta. Um campo
 * raro já preenchido aparece aberto.
 */
export default function FormularioDeReferencia({ base, origemDoi, rascunho, existentes, aoSalvar, aoCancelar, marca, aoMarcar, estilo }: Props) {
  const [f, setF] = useState<Formulario>(() => (base ? referenciaParaFormulario(base) : rascunho ? rascunho.formulario : formularioVazio()));
  /** O título e o subtítulo de antes do "Passar para minúsculas", enquanto a pessoa não mexe neles: o botão vira "Desfazer". */
  const [antesDasMinusculas, setAntesDasMinusculas] = useState<{ chave: ChaveDoCampo; titulo: string; subtitulo: string; depois: string; subDepois: string } | null>(null);
  const [erros, setErros] = useState<ErroDoFormulario[]>([]);
  /** Os campos raros que a pessoa abriu pelo "+" (os preenchidos já aparecem). */
  const [abertos, setAbertos] = useState<Set<ChaveDoCampo>>(() => new Set());
  /** Os grupos abertos pela pergunta: de início, os que já têm algum dado. */
  const [grupos, setGrupos] = useState<Set<string>>(() => new Set(camposDoTipo(f.tipo).filter((c) => c.grupo && f.texto[c.chave].trim()).map((c) => c.grupo!)));
  const prefixo = useId();
  const inicial = useRef(oQueFoiDigitado(f));
  /** Os campos de texto que o modelo mostra neste tipo (nulo enquanto a conta não terminou). */
  const [mostrados, setMostrados] = useState<Set<ChaveDoCampo> | null>(null);
  /** A referência pronta do que está no formulário (nula sem título); a anterior fica na tela enquanto a nova se monta. */
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  // A faixa dos campos vazios só vale numa fonte já cadastrada ou do DOI, ou depois que a pessoa começa a preencher.
  const comecou = !!base || !!rascunho || oQueFoiDigitado(f) !== inicial.current;
  const descricao = DESCRICAO_DOS_TIPOS[f.tipo];
  const erroDe = (campo: string) => erros.find((e) => e.campo === campo)?.mensagem;
  const id = (campo: string) => `${prefixo}-${campo}`;

  useEffect(() => {
    if (!estilo) return;
    let vivo = true;
    setMostrados(null);
    estilo
      .camposMostrados(f.tipo)
      .then((m) => vivo && setMostrados(m))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [estilo, f.tipo]);

  const codigos = existentes.join("\n");
  useEffect(() => {
    if (!estilo) return;
    const esboco = esbocoDaReferencia(f, { existentes: codigos ? codigos.split("\n") : [], base });
    if (!esboco) {
      setPronta(null);
      return;
    }
    let vivo = true;
    // Uma pausa curta: a obra se monta quando a pessoa para de digitar, e não a cada tecla.
    const relogio = setTimeout(() => {
      estilo
        .montar([esboco])
        .then(([pedacos]) => vivo && setPronta(pedacos?.length ? pedacos : null))
        .catch(() => vivo && setPronta(null));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(relogio);
    };
  }, [estilo, f, codigos, base]);

  /** O campo está vazio, o modelo o mostra e a pessoa já começou: ganha a faixa. */
  const falta = (c: CampoDeTexto) => !!estilo && comecou && !c.raro && !!mostrados?.has(c.chave) && fazFalta(f.tipo, c.chave) && !f.texto[c.chave].trim();
  const semAutor = !!estilo && comecou && f.autores.every((a) => (a.tipo === "pessoa" ? !a.sobrenome.trim() : !a.nome.trim()));
  const semData = !!estilo && comecou && !f.data.ano.trim() && !f.dataIncerta.trim();

  /** "Passar para minúsculas" (5e-4): o título e o subtítulo juntos; depois de usar, "Desfazer" até a pessoa mexer neles. */
  const botaoDasMinusculas = (chave: ChaveDoCampo) => {
    const sub = SUBTITULO_DO_TITULO[chave]!;
    const [titulo, subtitulo] = [f.texto[chave], f.texto[sub]];
    const desfazer = antesDasMinusculas?.chave === chave && antesDasMinusculas.depois === titulo && antesDasMinusculas.subDepois === subtitulo ? antesDasMinusculas : null;
    if (!desfazer && !pedeMinusculas(titulo) && !pedeMinusculas(subtitulo)) return null;
    return (
      <button
        type="button"
        className="mini mais-campo"
        title={desfazer ? "Volta o título como estava" : "Deixa maiúscula só a primeira letra (e as siglas). Confira os nomes próprios."}
        onClick={(ev) => {
          // O botão fica dentro do rótulo do campo: o clique não pode ir para o campo.
          ev.preventDefault();
          if (desfazer) {
            setF({ ...f, texto: { ...f.texto, [chave]: desfazer.titulo, [sub]: desfazer.subtitulo } });
            setAntesDasMinusculas(null);
            return;
          }
          const [novo, novoSub] = [paraMinusculas(titulo), paraMinusculas(subtitulo, "como estava")];
          setF({ ...f, texto: { ...f.texto, [chave]: novo, [sub]: novoSub } });
          setAntesDasMinusculas({ chave, titulo, subtitulo, depois: novo, subDepois: novoSub });
        }}
      >
        {desfazer ? "Desfazer as minúsculas" : "Passar para minúsculas"}
      </button>
    );
  };

  const salvar = () => {
    const r = formularioParaReferencia(f, { existentes, base });
    if (r.ok) aoSalvar(r.referencia);
    else {
      setErros(r.erros);
      // Leva a pessoa ao primeiro problema.
      const primeiro = r.erros.find((e) => e.campo);
      if (primeiro) setTimeout(() => document.getElementById(id(primeiro.campo))?.focus());
    }
  };

  return (
    <form
      className="form-ref"
      aria-label={origemDoi ? "Conferir fonte do DOI" : base ? "Editar fonte" : rascunho ? rascunho.titulo : "Nova fonte"}
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        salvar();
      }}
    >
      <p className="form-ref-titulo">{origemDoi ? "Conferir a fonte do DOI" : base ? "Editar fonte" : rascunho ? rascunho.titulo : "Nova fonte"}</p>

      {origemDoi && (
        <div className="aviso-doi" role="status">
          <p>
            Estes dados vieram do Crossref. Confira cada campo e corrija o que precisar: a fonte só entra no trabalho quando você clicar em “Salvar fonte”. O que o
            Crossref não trouxe ficou em branco.
          </p>
          {origemDoi.avisos.length > 0 && (
            <ul>
              {origemDoi.avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {base?.doi && (
        <p className="dica-form" style={{ margin: 0 }}>
          DOI guardado com a fonte: <b>{base.doi}</b>
        </p>
      )}

      <label className="campo-form" htmlFor={id("tipo")}>
        Tipo de fonte
        <select id={id("tipo")} value={f.tipo} onChange={(ev) => setF({ ...f, tipo: ev.target.value as TipoDeReferencia })}>
          {/* Um tipo que a escolha ainda não oferece (os da 5f-1b, até a 5f-4) aparece quando a obra já é dele. */}
          {(TIPOS_NO_FORMULARIO.includes(f.tipo) ? TIPOS_NO_FORMULARIO : [...TIPOS_NO_FORMULARIO, f.tipo]).map((t) => (
            <option key={t} value={t}>
              {NOME_DO_TIPO_NA_TELA[t]}
            </option>
          ))}
        </select>
      </label>

      <Autores
        rotulo={descricao.rotuloDosAutores}
        exemplo={descricao.exemploDosAutores}
        linhas={f.autores}
        aoMudar={(autores) => setF({ ...f, autores })}
        erroDe={erroDe}
        prefixo="autores"
        id={id}
        comDica
        comPartes={f.tipo !== "lei"}
        falta={semAutor}
      />
      {descricao.rotuloDosAutoresOrganizadores && (
        <label className="marcar-form" htmlFor={id("autoresOrganizadores")}>
          <input
            type="checkbox"
            id={id("autoresOrganizadores")}
            checked={f.autoresOrganizadores}
            onChange={(ev) => setF({ ...f, autoresOrganizadores: ev.target.checked })}
          />
          {descricao.rotuloDosAutoresOrganizadores}
        </label>
      )}

      {pedacosDosCampos(camposDoTipo(f.tipo)).map((pedaco, k) => {
        const campos = pedaco.campos.map((c) => {
          const visivel = !c.raro || abertos.has(c.chave) || !!f.texto[c.chave].trim() || !!erroDe(c.chave);
          if (!visivel) {
            return (
              <button
                key={c.chave}
                type="button"
                className="mini mais-campo"
                onClick={() => {
                  setAbertos((a) => new Set(a).add(c.chave));
                  setTimeout(() => document.getElementById(id(c.chave))?.focus());
                }}
              >
                + {c.rotulo}
              </button>
            );
          }
          return (
            <label key={c.chave} className={`campo-form ${c.curto ? "" : "inteiro"} ${falta(c) ? "falta" : ""}`} htmlFor={id(c.chave)} title={falta(c) ? "Vazio: o modelo mostra este dado" : undefined}>
              {c.rotulo}
              {falta(c) && <span className="oculto"> (vazio; o modelo mostra este dado)</span>}
              <input
                id={id(c.chave)}
                value={f.texto[c.chave]}
                placeholder={c.exemplo}
                aria-invalid={erroDe(c.chave) ? true : undefined}
                onChange={(ev) => setF({ ...f, texto: { ...f.texto, [c.chave]: ev.target.value } })}
              />
              {c.dica && <span className="dica-campo">{c.dica}</span>}
              {comMinusculas(f.tipo, c.chave) && botaoDasMinusculas(c.chave)}
              {!!estilo && !!mostrados && !mostrados.has(c.chave) && !!f.texto[c.chave].trim() && <span className="dica-campo sem-uso">{SEM_USO}</span>}
              {erroDe(c.chave) && <span className="erro-campo">{erroDe(c.chave)}</span>}
            </label>
          );
        });
        if (!pedaco.grupo) {
          return (
            <div key={k} className="grade-form">
              {campos}
            </div>
          );
        }
        const grupo = pedaco.grupo;
        const aberto = grupos.has(grupo);
        return (
          <div key={k} className="grupo-da-pergunta">
            <label className="marcar-form" htmlFor={id(`grupo-${grupo}`)}>
              <input
                type="checkbox"
                id={id(`grupo-${grupo}`)}
                checked={aberto}
                onChange={(ev) => {
                  const marcado = ev.target.checked;
                  setGrupos((g) => {
                    const n = new Set(g);
                    if (marcado) n.add(grupo);
                    else n.delete(grupo);
                    return n;
                  });
                  // Desmarcar tira os dados do grupo: o que não aparece não vai para a referência.
                  if (!marcado) setF({ ...f, texto: { ...f.texto, ...Object.fromEntries(pedaco.campos.map((c) => [c.chave, ""])) } });
                }}
              />
              {PERGUNTA_DO_GRUPO[grupo]}
            </label>
            {aberto && (
              <div className="grupo-form">
                <div className="grade-form">{campos}</div>
              </div>
            )}
          </div>
        );
      })}

      {descricao.rotuloDosOrganizadores && (
        <Autores
          rotulo={descricao.rotuloDosOrganizadores}
          linhas={f.organizadores}
          aoMudar={(organizadores) => setF({ ...f, organizadores })}
          erroDe={erroDe}
          prefixo="organizadores"
          id={id}
        />
      )}

      <fieldset className={`grupo-form ${semData ? "falta" : ""}`} title={semData ? "Vazio: o modelo mostra este dado" : undefined}>
        <legend>Data de publicação</legend>
        <DataDigitada valor={f.data} aoMudar={(data) => setF({ ...f, data })} campo="data" erroDe={erroDe} id={id} />
        <label className="campo-form" htmlFor={id("dataIncerta")}>
          Ou data incerta
          <input
            id={id("dataIncerta")}
            value={f.dataIncerta}
            placeholder="[2019?] ou [201-]"
            aria-invalid={erroDe("dataIncerta") ? true : undefined}
            onChange={(ev) => setF({ ...f, dataIncerta: ev.target.value })}
          />
          {erroDe("dataIncerta") && <span className="erro-campo">{erroDe("dataIncerta")}</span>}
        </label>
      </fieldset>

      <fieldset className="grupo-form">
        <legend>Data de acesso</legend>
        <p className="dica-form">Para fontes da internet: o dia em que você viu a página.</p>
        <DataDigitada valor={f.acesso} aoMudar={(acesso) => setF({ ...f, acesso })} campo="acesso" erroDe={erroDe} id={id} />
        {/* Decisão 21 (escolha do Francisco, 02/12/2026): o Apud não preenche sozinho; vazia, a obra sai sem "Acesso em". */}
        <button type="button" className="mini hoje-do-acesso" onClick={() => setF({ ...f, acesso: hojeNoFormulario() })}>
          Hoje
        </button>
      </fieldset>

      {erros.length > 0 && (
        <p className="erro-form" role="alert">
          Confira {erros.length === 1 ? "o campo marcado" : `os ${erros.length} campos marcados`}.
          {erros.filter((e) => !e.campo).map((e) => ` ${e.mensagem}`)}
        </p>
      )}

      {aoMarcar && (
        <div className="campo-form">
          <span className="janela-rotulo">Sem citação no texto</span>
          <MarcasDaObra marca={marca} aoMarcar={aoMarcar} />
        </div>
      )}

      <div className="pe-do-form">
        {estilo && (
          <div className="ref-pronta" aria-live="polite">
            <span className="ref-pronta-rotulo">Como fica na lista</span>
            {pronta ? <p className="ref-pronta-texto"><PedacosDaLista pedacos={pronta} /></p> : <p className="ref-pronta-texto vazia">Escreva o título para ver a referência.</p>}
          </div>
        )}
        <div className="acoes-form">
          <button type="button" className="btn" onClick={aoCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn primario">
            Salvar fonte
          </button>
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------

function Autores(p: {
  rotulo: string;
  exemplo?: string;
  linhas: AutorNoFormulario[];
  aoMudar: (linhas: AutorNoFormulario[]) => void;
  erroDe: (campo: string) => string | undefined;
  prefixo: "autores" | "organizadores";
  id: (campo: string) => string;
  comDica?: boolean;
  /** Os autores da obra (não os organizadores) têm o "+" do nome conhecido e da sigla e da jurisdição (5c-2). */
  comPartes?: boolean;
  /** Nenhum autor escrito, e o modelo mostra o autor: a faixa de campo vazio (5e-3). */
  falta?: boolean;
}) {
  const { linhas, aoMudar } = p;
  const trocar = (i: number, nova: AutorNoFormulario) => aoMudar(linhas.map((l, j) => (j === i ? nova : l)));
  const mover = (i: number, passo: -1 | 1) => {
    const copia = [...linhas];
    [copia[i], copia[i + passo]] = [copia[i + passo], copia[i]];
    aoMudar(copia);
  };

  return (
    <fieldset className={`grupo-form ${p.falta ? "falta" : ""}`} title={p.falta ? "Vazio: o modelo mostra este dado" : undefined}>
      <legend>{p.rotulo}</legend>
      {p.comDica && (
        <p className="dica-form">Partículas como de, da e dos vão no fim dos prenomes: Lucas Freitas de. A ordem aqui é a ordem na referência.</p>
      )}
      {linhas.some((l) => l.tipo === "instituicao") && (
        <p className="dica-form">Parte de uma instituição: escreva os níveis com ponto entre eles, como Ministério da Saúde. Secretaria de Atenção Primária.</p>
      )}
      {linhas.length === 0 && <p className="dica-form">Nenhum por enquanto.</p>}
      {linhas.map((a, i) => (
        <div key={i} className="linha-autor">
          <select
            aria-label={`Tipo do autor ${i + 1}`}
            value={a.tipo}
            onChange={(ev) => trocar(i, ev.target.value === "pessoa" ? pessoaVazia() : instituicaoVazia())}
          >
            <option value="pessoa">Pessoa</option>
            <option value="instituicao">Instituição</option>
          </select>
          {a.tipo === "pessoa" ? (
            <>
              <input
                id={p.id(`${p.prefixo}.${i}.sobrenome`)}
                aria-label={`Sobrenome do autor ${i + 1}`}
                aria-invalid={p.erroDe(`${p.prefixo}.${i}.sobrenome`) ? true : undefined}
                placeholder="Sobrenome"
                value={a.sobrenome}
                onChange={(ev) => trocar(i, { ...a, sobrenome: ev.target.value })}
              />
              <input
                aria-label={`Prenomes do autor ${i + 1}`}
                placeholder="Prenomes"
                value={a.prenomes}
                onChange={(ev) => trocar(i, { ...a, prenomes: ev.target.value })}
              />
            </>
          ) : (
            <input
              id={p.id(`${p.prefixo}.${i}.nome`)}
              aria-label={`Nome da instituição ${i + 1}`}
              aria-invalid={p.erroDe(`${p.prefixo}.${i}.nome`) ? true : undefined}
              className="dobro"
              placeholder={p.exemplo ?? "Nome da instituição, ou a sigla"}
              value={a.nome}
              onChange={(ev) => trocar(i, { ...a, nome: ev.target.value })}
            />
          )}
          {p.comPartes && a.tipo === "pessoa" && a.conhecido !== undefined && (
            <label className="campo-form linha-inteira" htmlFor={p.id(`${p.prefixo}.${i}.conhecido`)}>
              Nome pelo qual é conhecida
              <input
                id={p.id(`${p.prefixo}.${i}.conhecido`)}
                placeholder="Francisco Castro"
                value={a.conhecido}
                onChange={(ev) => trocar(i, { ...a, conhecido: ev.target.value })}
              />
              <span className="dica-campo">Só na citação com o nome completo. A lista de referências continua com o nome inteiro.</span>
            </label>
          )}
          {p.comPartes && a.tipo === "instituicao" && (a.sigla !== undefined || a.jurisdicao !== undefined) && (
            <div className="partes-da-instituicao">
              <label className="campo-form" htmlFor={p.id(`${p.prefixo}.${i}.sigla`)}>
                Sigla
                <input id={p.id(`${p.prefixo}.${i}.sigla`)} placeholder="IBGE" value={a.sigla ?? ""} onChange={(ev) => trocar(i, { ...a, sigla: ev.target.value })} />
              </label>
              <label className="campo-form" htmlFor={p.id(`${p.prefixo}.${i}.jurisdicao`)}>
                Jurisdição (órgão de governo)
                <input id={p.id(`${p.prefixo}.${i}.jurisdicao`)} placeholder="Brasil" value={a.jurisdicao ?? ""} onChange={(ev) => trocar(i, { ...a, jurisdicao: ev.target.value })} />
              </label>
              <span className="dica-campo">O modelo decide se a sigla vai na citação e se a jurisdição vai antes do órgão na lista.</span>
            </div>
          )}
          <span className="mover">
            {p.comPartes && (a.tipo === "pessoa" ? a.conhecido === undefined : a.sigla === undefined && a.jurisdicao === undefined) && (
              <button
                type="button"
                className="mini mover-mais"
                onClick={() => {
                  trocar(i, a.tipo === "pessoa" ? { ...a, conhecido: "" } : { ...a, sigla: "", jurisdicao: "" });
                  setTimeout(() => document.getElementById(p.id(`${p.prefixo}.${i}.${a.tipo === "pessoa" ? "conhecido" : "sigla"}`))?.focus());
                }}
              >
                + {a.tipo === "pessoa" ? "Nome pelo qual é conhecida" : "Sigla e jurisdição"}
              </button>
            )}
            <button type="button" className="mini" aria-label={`Subir o autor ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)}>
              ↑
            </button>
            <button type="button" className="mini" aria-label={`Descer o autor ${i + 1}`} disabled={i === linhas.length - 1} onClick={() => mover(i, 1)}>
              ↓
            </button>
            <button type="button" className="mini" aria-label={`Tirar o autor ${i + 1}`} onClick={() => aoMudar(linhas.filter((_, j) => j !== i))}>
              Tirar
            </button>
          </span>
          {p.erroDe(`${p.prefixo}.${i}.sobrenome`) && <span className="erro-campo">{p.erroDe(`${p.prefixo}.${i}.sobrenome`)}</span>}
          {p.erroDe(`${p.prefixo}.${i}.nome`) && <span className="erro-campo">{p.erroDe(`${p.prefixo}.${i}.nome`)}</span>}
        </div>
      ))}
      <div className="adicionar-autor">
        <button type="button" className="mini" onClick={() => aoMudar([...linhas, pessoaVazia()])}>
          + Pessoa
        </button>
        <button type="button" className="mini" onClick={() => aoMudar([...linhas, instituicaoVazia()])}>
          + Instituição
        </button>
      </div>
    </fieldset>
  );
}

function DataDigitada(p: {
  valor: DataNoFormulario;
  aoMudar: (d: DataNoFormulario) => void;
  campo: "data" | "acesso";
  erroDe: (campo: string) => string | undefined;
  id: (campo: string) => string;
}) {
  const { valor, aoMudar } = p;
  return (
    <div className="data-form">
      <label className="campo-form" htmlFor={p.id(`${p.campo}.ano`)}>
        Ano
        <input
          id={p.id(`${p.campo}.ano`)}
          inputMode="numeric"
          maxLength={4}
          placeholder="2019"
          value={valor.ano}
          aria-invalid={p.erroDe(`${p.campo}.ano`) ? true : undefined}
          onChange={(ev) => aoMudar({ ...valor, ano: ev.target.value })}
        />
      </label>
      <label className="campo-form" htmlFor={p.id(`${p.campo}.mes`)}>
        Mês
        <select
          id={p.id(`${p.campo}.mes`)}
          value={valor.mes}
          aria-invalid={p.erroDe(`${p.campo}.mes`) ? true : undefined}
          onChange={(ev) => aoMudar({ ...valor, mes: ev.target.value })}
        >
          <option value="">—</option>
          {MESES.map((m, i) => (
            <option key={m} value={String(i + 1)}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="campo-form" htmlFor={p.id(`${p.campo}.dia`)}>
        Dia
        <input
          id={p.id(`${p.campo}.dia`)}
          inputMode="numeric"
          maxLength={2}
          placeholder="15"
          value={valor.dia}
          aria-invalid={p.erroDe(`${p.campo}.dia`) ? true : undefined}
          onChange={(ev) => aoMudar({ ...valor, dia: ev.target.value })}
        />
      </label>
      {(["ano", "mes", "dia"] as const).map((parte) => p.erroDe(`${p.campo}.${parte}`) && <span key={parte} className="erro-campo larga">{p.erroDe(`${p.campo}.${parte}`)}</span>)}
    </div>
  );
}

/** Os campos em pedaços: os de sempre numa grade, e cada grupo que abre por uma pergunta à parte. */
function pedacosDosCampos(campos: CampoDeTexto[]): Array<{ grupo?: NonNullable<CampoDeTexto["grupo"]>; campos: CampoDeTexto[] }> {
  const saida: Array<{ grupo?: NonNullable<CampoDeTexto["grupo"]>; campos: CampoDeTexto[] }> = [];
  for (const c of campos) {
    const ultimo = saida[saida.length - 1];
    if (ultimo && ultimo.grupo === c.grupo) ultimo.campos.push(c);
    else saida.push({ grupo: c.grupo, campos: [c] });
  }
  return saida;
}
