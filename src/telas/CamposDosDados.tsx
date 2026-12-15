import { useId, useState } from "react";
import { moverAutor, tirarAutor, type DadosDoTrabalho } from "../documento/modelo";
import { descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { LIMITE_DO_TITULO_CURTO, naturezaDoTrabalho, tituloCurtoDoTrabalho } from "../forma/abertura";
import { ehPortugues } from "../modelos/idiomas";
import { comParteDaNota, comTituloCurto, PARTES_DA_NOTA, type SituacaoDaPaginaDeTitulo } from "./abertura";
import { abrirAfiliacoes } from "./afiliacoes";
import ListaDeAfiliacoes, { MarcasDoAutor, type FormaNaTela } from "./ListaDeAfiliacoes";
import MembrosDaBanca from "./MembrosDaBanca";
import { dataDoCampo, dataParaCampo, lerAno } from "./trabalho";

interface Props {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  nomeDaNorma: string;
  /** No assistente só aparecem os dados que mais importam; nas Configurações, todos. */
  completo?: boolean;
  /** Mostra o erro de cada campo (o assistente só mostra depois de a pessoa tentar seguir). */
  erros?: { titulo?: string; autores?: string; ano?: string };
  /**
   * O que o trabalho faz com o título curto e a nota do autor (etapa 3h-2).
   * Com isto, os dois campos aparecem (nas Configurações, em qualquer norma;
   * não no assistente) e dizem se saem.
   */
  paginaDeTitulo?: SituacaoDaPaginaDeTitulo;
  /** A função que o modelo dá ao orientador na banca (em cinza no campo Função dele). */
  funcaoDoOrientador?: string;
  /** A forma das afiliações no modelo (lista com números ou nota de rodapé), para a prévia da linha dos autores (etapa 3k-2). */
  formaDasAfiliacoes?: FormaNaTela;
}

/** Os campos dos dados do trabalho: o assistente (passo 2) e as Configurações usam os mesmos. */
export default function CamposDosDados({ dados, aoMudar, nomeDaNorma, completo = true, erros = {}, paginaDeTitulo, funcaoDoOrientador, formaDasAfiliacoes }: Props) {
  const base = useId();
  const id = (n: string) => `${base}-${n}`;
  const [textoDoAno, setTextoDoAno] = useState(dados.ano?.toString() ?? "");
  const mudar = (p: Partial<DadosDoTrabalho>) => aoMudar({ ...dados, ...p });
  const autores = dados.autores.length ? dados.autores : [""];
  const noApa = nomeDaNorma === "APA";
  // Etapa 3k-2: com a lista de afiliações, cada autor mostra os números das dele (só nas Configurações).
  const comAfiliacoes = completo && !!dados.afiliacoes?.length;
  const anoErrado = Number.isNaN(lerAno(textoDoAno)) ? "Escreva o ano com números, como 2026." : erros.ano;

  const campo = (
    chave: "subtitulo" | "curso" | "instituicao" | "orientador" | "cidade" | "disciplina" | "identificacaoEDisponibilidade",
    rotulo: string,
    dica?: string,
    inteiro = false,
  ) => (
    <label className={`campo-form ${inteiro ? "inteiro" : ""}`} htmlFor={id(chave)}>
      {rotulo}
      <input id={id(chave)} value={dados[chave] ?? ""} onChange={(e) => mudar({ [chave]: e.target.value })} autoComplete="off" />
      {dica && <span className="dica-form">{dica}</span>}
    </label>
  );

  return (
    <div className="dados-do-trabalho">
      <div className="grade-form">
        <label className="campo-form inteiro" htmlFor={id("titulo")}>
          Título do trabalho
          <input
            id={id("titulo")}
            value={dados.titulo}
            onChange={(e) => mudar({ titulo: e.target.value })}
            autoComplete="off"
            aria-invalid={erros.titulo ? true : undefined}
            aria-describedby={erros.titulo ? id("erro-titulo") : undefined}
          />
          {erros.titulo && (
            <span className="erro-campo" id={id("erro-titulo")} role="alert">
              {erros.titulo}
            </span>
          )}
        </label>
        {campo("subtitulo", "Subtítulo (se tiver)", "Sai depois do título, separado por dois-pontos.", true)}
      </div>

      <fieldset className="grupo-form" aria-describedby={erros.autores ? id("erro-autores") : undefined}>
        <legend>Autores</legend>
        {autores.map((a, i) => (
          <div key={i} className="linha-autor-simples">
            <input
              aria-label={`Nome completo do autor ${i + 1}`}
              placeholder="Nome completo"
              value={a}
              autoComplete="off"
              onChange={(e) => mudar({ autores: autores.map((x, j) => (j === i ? e.target.value : x)) })}
            />
            {comAfiliacoes && autores.length > 1 && <MarcasDoAutor dados={{ ...dados, autores }} autor={i} aoMudar={aoMudar} />}
            <button
              type="button"
              className="mini"
              aria-label={`Subir o autor ${i + 1}`}
              disabled={i === 0}
              onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i - 1))}
            >
              ↑
            </button>
            <button
              type="button"
              className="mini"
              aria-label={`Descer o autor ${i + 1}`}
              disabled={i === autores.length - 1}
              onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i + 1))}
            >
              ↓
            </button>
            <button
              type="button"
              className="mini"
              aria-label={`Tirar o autor ${i + 1}`}
              disabled={autores.length === 1 && !a}
              onClick={() => aoMudar(tirarAutor({ ...dados, autores }, i))}
            >
              Tirar
            </button>
          </div>
        ))}
        <div>
          <button type="button" className="btn" onClick={() => mudar({ autores: [...autores, ""] })}>
            Adicionar autor
          </button>
        </div>
        <p className="dica-form">
          Escreva o nome completo, na ordem em que deve sair.
          {comAfiliacoes && autores.length > 1 ? " Os números ao lado de cada nome são as afiliações dele (a lista fica mais abaixo)." : ""}
        </p>
        {erros.autores && (
          <span className="erro-campo" id={id("erro-autores")} role="alert">
            {erros.autores}
          </span>
        )}
      </fieldset>

      <div className="grade-form">
        <label className="campo-form" htmlFor={id("ano")}>
          Ano
          <input
            id={id("ano")}
            inputMode="numeric"
            value={textoDoAno}
            maxLength={4}
            placeholder="2026"
            aria-invalid={anoErrado ? true : undefined}
            onChange={(e) => {
              setTextoDoAno(e.target.value);
              mudar({ ano: lerAno(e.target.value) });
            }}
          />
          {anoErrado && (
            <span className="erro-campo" role="alert">
              {anoErrado}
            </span>
          )}
        </label>
        {campo("cidade", "Cidade")}
        {campo("curso", "Curso")}
        {campo("instituicao", "Instituição")}
        {completo && (
          <>
            {campo("orientador", noApa ? "Professor (ou orientador)" : "Orientador ou professor", noApa ? "Na APA, aparece como “Professor”." : "Aparece como Orientador ou Professor, conforme o tipo.")}
            {campo("disciplina", "Disciplina")}
            <label className="campo-form" htmlFor={id("entrega")}>
              Data de entrega
              <input
                id={id("entrega")}
                type="date"
                value={dataParaCampo(dados.dataDeEntrega)}
                onChange={(e) => mudar({ dataDeEntrega: dataDoCampo(e.target.value) })}
              />
              <span className="dica-form">Sai na página de título da APA.</span>
            </label>
          </>
        )}
      </div>

      {completo &&
        (comAfiliacoes ? (
          <fieldset className="grupo-form">
            <legend>Afiliações</legend>
            <ListaDeAfiliacoes dados={dados} aoMudar={aoMudar} forma={formaDasAfiliacoes} />
            <p className="dica-form">O curso e a instituição continuam valendo para a capa e a folha de rosto; a afiliação dos autores sai desta lista.</p>
          </fieldset>
        ) : (
          <p className="dica-form caminho-discreto">
            A afiliação dos autores é o curso e a instituição. Autores de lugares diferentes, ou mais de um vínculo?{" "}
            <button type="button" className="link-form" onClick={() => aoMudar(abrirAfiliacoes(dados))}>
              Várias afiliações…
            </button>
          </p>
        ))}

      {completo && (
        <label className="campo-form inteiro" htmlFor={id("natureza")}>
          Natureza do trabalho (folha de rosto)
          <textarea
            id={id("natureza")}
            rows={3}
            value={dados.natureza ?? ""}
            placeholder={naturezaDoTrabalho({ ...dados, natureza: undefined }) || (ehPortugues(dados.idioma) ? "Preencha o curso, a instituição ou a disciplina, e o Apud monta a frase." : "Escreva a frase da folha de rosto.")}
            onChange={(e) => mudar({ natureza: e.target.value })}
          />
          {/* 3n-4d: em outro idioma o Apud não monta a frase; esta dica troca a de sempre. */}
          <span className="dica-form">
            {ehPortugues(dados.idioma)
              ? "Deixe em branco: o Apud monta a frase com o tipo, a disciplina, o curso e a instituição. Se você escrever a sua, vale a sua."
              : "O Apud só monta esta frase em português. Em outro idioma, escreva a sua; em branco, ela não sai."}
          </span>
        </label>
      )}

      {/* 3n-4b: os dados do artigo (NBR 6022) numa seção só deles: aparece quando o trabalho é um artigo, ou se já há algo escrito. */}
      {completo && (descricaoDoTipo(dados.tipo).paraRevista || !!dados.dataDeSubmissao || !!dados.identificacaoEDisponibilidade) && (
        <fieldset className="grupo-form">
          <legend>Artigo</legend>
          <div className="grade-form">
            <label className="campo-form" htmlFor={id("submissao")}>
              Data de submissão
              <input id={id("submissao")} type="date" value={dataParaCampo(dados.dataDeSubmissao)} onChange={(e) => mudar({ dataDeSubmissao: dataDoCampo(e.target.value) })} />
              <span className="dica-form">Sai pela peça “Datas de submissão e aprovação”.</span>
            </label>
            {campo("identificacaoEDisponibilidade", "Identificação e disponibilidade", "O endereço ou o DOI do artigo.", true)}
          </div>
        </fieldset>
      )}

      {completo && paginaDeTitulo && <DadosDaPaginaDeTitulo dados={dados} aoMudar={aoMudar} situacao={paginaDeTitulo} id={id} />}

      {completo && <DadosDaFolhaDeAprovacao dados={dados} aoMudar={aoMudar} id={id} funcaoDoOrientador={funcaoDoOrientador} />}
    </div>
  );
}

/**
 * O título curto do cabeçalho (até 50 letras e espaços) e a nota do autor, de
 * quatro partes opcionais (etapa 3h-2). Aparecem em qualquer norma (paridade
 * entre as normas): a norma só decide se saem de início. São os mesmos dados da linha "Cabeçalho" e da peça "Nota do
 * autor" na Abertura: mudar aqui muda lá.
 */
function DadosDaPaginaDeTitulo({
  dados,
  aoMudar,
  situacao,
  id,
}: {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  situacao: SituacaoDaPaginaDeTitulo;
  id: (n: string) => string;
}) {
  const curto = tituloCurtoDoTrabalho(dados);
  const passou = curto.texto.length > LIMITE_DO_TITULO_CURTO;
  return (
    <>
      <div className="campo-form inteiro">
        <label htmlFor={id("titulo-curto")}>Título curto (cabeçalho das páginas)</label>
        <div className="campo-com-conta">
          <input
            id={id("titulo-curto")}
            value={dados.tituloCurto ?? ""}
            onChange={(e) => aoMudar(comTituloCurto(dados, e.target.value))}
            autoComplete="off"
            placeholder={curto.doTitulo && curto.texto ? curto.texto : "Até 50 letras e espaços"}
            aria-describedby={id("titulo-curto-dica")}
            aria-invalid={passou || undefined}
          />
          <span className={`conta-do-campo ${passou ? "passou" : ""}`} title={`A APA pede até ${LIMITE_DO_TITULO_CURTO} letras e espaços (APA 7, 2.18)`}>
            {curto.texto.length}/{LIMITE_DO_TITULO_CURTO}
          </span>
        </div>
        <span id={id("titulo-curto-dica")} className={curto.aviso ? "aviso-form" : "dica-form"} role={curto.aviso ? "status" : undefined}>
          {curto.aviso ? `${curto.aviso} ` : ""}
          {situacao.tituloCurtoSai
            ? "Sai no alto de todas as páginas. Em branco, o Apud usa o título, se ele couber."
            : `Fica guardado, mas não sai neste trabalho agora: ${situacao.porqueOTituloCurtoNaoSai ?? ""}`}
        </span>
      </div>

      <fieldset className="grupo-form">
        <legend>Nota do autor</legend>
        {PARTES_DA_NOTA.map((parte) => (
          <label key={parte.chave} className="campo-form inteiro" htmlFor={id(`nota-${parte.chave}`)}>
            {parte.rotulo}
            <textarea
              id={id(`nota-${parte.chave}`)}
              rows={2}
              value={dados.notaDoAutor?.[parte.chave] ?? ""}
              onChange={(e) => aoMudar(comParteDaNota(dados, parte.chave, e.target.value))}
            />
            <span className="dica-form">{parte.dica}.</span>
          </label>
        ))}
        <p className="dica-form">
          {situacao.notaDoAutorSai
            ? "As quatro partes são opcionais. Saem onde está a peça Nota do autor (no pé da página de título, no artigo da APA), na ordem da APA; as vazias não saem. Na versão sem identificação, a nota não sai."
            : "Fica guardada, mas não sai neste trabalho agora: nenhuma folha da Abertura tem a peça Nota do autor. Dá para pôr com “+ Peça” na capa, na folha de rosto ou na página de título."}
        </p>
      </fieldset>
    </>
  );
}

/**
 * A data da aprovação e a banca examinadora (etapa 3j-2): os dados da folha de
 * aprovação, em qualquer norma (paridade). São os mesmos da peça "Data de
 * aprovação" e da peça "Banca" na Abertura: mudar aqui muda lá. A data e as
 * assinaturas vêm depois da defesa; sem data, a folha deixa o espaço para
 * preencher à mão.
 */
function DadosDaFolhaDeAprovacao({
  dados,
  aoMudar,
  id,
  funcaoDoOrientador,
}: {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  id: (n: string) => string;
  funcaoDoOrientador?: string;
}) {
  return (
    <fieldset className="grupo-form">
      <legend>Folha de aprovação</legend>
      <label className="campo-form" htmlFor={id("aprovacao")}>
        Data da aprovação
        <input
          id={id("aprovacao")}
          type="date"
          value={dataParaCampo(dados.dataDeAprovacao)}
          onChange={(e) => aoMudar({ ...dados, dataDeAprovacao: dataDoCampo(e.target.value) })}
        />
      </label>
      <label className="campo-form inteiro" htmlFor={id("area")}>
        Área de concentração
        <input id={id("area")} value={dados.areaDeConcentracao ?? ""} onChange={(e) => aoMudar({ ...dados, areaDeConcentracao: e.target.value })} autoComplete="off" />
        <span className="dica-form">Sai pela peça “Área de concentração”.</span>
      </label>
      <label className="campo-form inteiro" htmlFor={id("texto-da-aprovacao")}>
        Texto da folha de aprovação
        <textarea
          id={id("texto-da-aprovacao")}
          rows={3}
          value={dados.textoDaFolhaDeAprovacao ?? ""}
          placeholder={naturezaDoTrabalho(dados) || "Em branco, sai a natureza do trabalho, como na folha de rosto."}
          onChange={(e) => aoMudar({ ...dados, textoDaFolhaDeAprovacao: e.target.value })}
        />
        <span className="dica-form">Quando a faculdade tem uma frase própria. Em branco, sai a natureza do trabalho.</span>
      </label>
      <div className="campo-form inteiro">
        <span id={id("banca")}>Banca examinadora</span>
        <MembrosDaBanca dados={dados} aoMudar={aoMudar} funcaoDoOrientador={funcaoDoOrientador} />
      </div>
      <p className="dica-form">
        A data e as assinaturas vêm depois da aprovação: sem data, a folha sai com o espaço para preencher à mão. O orientador é o do campo “Orientador”: o nome é um só nos dois lugares. A folha só sai se estiver na abertura (Modelo › Adicionar à abertura).
      </p>
    </fieldset>
  );
}
