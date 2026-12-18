import { useId, useState } from "react";
import { moverAutor, tirarAutor, type DadosDoTrabalho } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { LIMITE_DO_TITULO_CURTO, naturezaDoTrabalho, tituloCurtoDoTrabalho } from "../forma/abertura";
import { ehPortugues } from "../modelos/idiomas";
import { comParteDaNota, comTituloCurto, PARTES_DA_NOTA, type SituacaoDaPaginaDeTitulo } from "./abertura";
import { abrirAfiliacoes } from "./afiliacoes";
import ListaDeAfiliacoes, { MarcasDoAutor, type FormaNaTela } from "./ListaDeAfiliacoes";
import CartaoDeLinhas from "./CartaoDeLinhas";
import { LinhaDeCampo } from "./LinhaDeCampo";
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
    cheia = false,
  ) => (
    <LinhaDeCampo id={id(chave)} rotulo={rotulo} dica={dica} cheia={cheia}>
      <CampoDeTexto id={id(chave)} rotulo={rotulo} value={dados[chave] ?? ""} onChange={(v) => mudar({ [chave]: v })} autoComplete="off" />
    </LinhaDeCampo>
  );

  return (
    <div className="dados-do-trabalho">
      <CartaoDeLinhas titulo="Trabalho">
        <LinhaDeCampo id={id("titulo")} rotulo="Título do trabalho" erro={erros.titulo} cheia>
          <CampoDeTexto
            id={id("titulo")}
            rotulo="Título do trabalho"
            value={dados.titulo}
            onChange={(v) => mudar({ titulo: v })}
            autoComplete="off"
            aria-invalid={erros.titulo ? true : undefined}
            aria-describedby={erros.titulo ? `${id("titulo")}-erro` : undefined}
          />
        </LinhaDeCampo>
        {campo("subtitulo", "Subtítulo (se tiver)", "Sai depois do título, separado por dois-pontos.", true)}
        <LinhaDeCampo id={id("ano")} rotulo="Ano" erro={anoErrado}>
          <CampoDeTexto
            id={id("ano")}
            rotulo="Ano"
            inputMode="numeric"
            value={textoDoAno}
            maxLength={4}
            placeholder="2026"
            aria-invalid={anoErrado ? true : undefined}
            onChange={(v) => {
              setTextoDoAno(v);
              mudar({ ano: lerAno(v) });
            }}
          />
        </LinhaDeCampo>
        {campo("cidade", "Cidade")}
        {campo("curso", "Curso")}
        {campo("instituicao", "Instituição")}
        {completo && (
          <>
            {campo("orientador", noApa ? "Professor (ou orientador)" : "Orientador ou professor", noApa ? "Na APA, aparece como “Professor”." : "Aparece como Orientador ou Professor, conforme o tipo.")}
            {campo("disciplina", "Disciplina")}
            <LinhaDeCampo id={id("entrega")} rotulo="Data de entrega" dica="Sai na página de título da APA.">
              <CampoDeTexto id={id("entrega")} rotulo="Data de entrega" type="date" value={dataParaCampo(dados.dataDeEntrega)} onChange={(v) => mudar({ dataDeEntrega: dataDoCampo(v) })} />
            </LinhaDeCampo>
          </>
        )}
      </CartaoDeLinhas>

      <CartaoDeLinhas titulo="Autores" aria-describedby={erros.autores ? id("erro-autores") : undefined}>
        <div className="pc-linha cfg-linha dd-linha" data-cheia="">
          <div className="dd-autores">
            {autores.map((a, i) => (
              <div key={i} className="dd-autor">
                <CampoDeTexto
                  rotulo={`Nome completo do autor ${i + 1}`}
                  placeholder="Nome completo"
                  value={a}
                  autoComplete="off"
                  onChange={(v) => mudar({ autores: autores.map((x, j) => (j === i ? v : x)) })}
                />
                {comAfiliacoes && autores.length > 1 && <MarcasDoAutor dados={{ ...dados, autores }} autor={i} aoMudar={aoMudar} />}
                <Botao variante="quieto" altura={24} aria-label={`Subir o autor ${i + 1}`} disabled={i === 0} onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i - 1))}>
                  ↑
                </Botao>
                <Botao variante="quieto" altura={24} aria-label={`Descer o autor ${i + 1}`} disabled={i === autores.length - 1} onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i + 1))}>
                  ↓
                </Botao>
                <Botao variante="quieto" altura={24} aria-label={`Tirar o autor ${i + 1}`} disabled={autores.length === 1 && !a} onClick={() => aoMudar(tirarAutor({ ...dados, autores }, i))}>
                  Tirar
                </Botao>
              </div>
            ))}
            <div>
              <Botao variante="quieto" altura={28} icone="novo" onClick={() => mudar({ autores: [...autores, ""] })}>
                Adicionar autor
              </Botao>
            </div>
          </div>
          <p className="pc-nota">
            Escreva o nome completo, na ordem em que deve sair.
            {comAfiliacoes && autores.length > 1 ? " Os números ao lado de cada nome são as afiliações dele (a lista fica mais abaixo)." : ""}
          </p>
          {erros.autores && (
            <p className="dd-erro" id={id("erro-autores")} role="alert">
              {erros.autores}
            </p>
          )}
        </div>
      </CartaoDeLinhas>

      {completo &&
        (comAfiliacoes ? (
          <CartaoDeLinhas titulo="Afiliações">
            <div className="pc-linha cfg-linha dd-linha" data-cheia="">
              <ListaDeAfiliacoes dados={dados} aoMudar={aoMudar} forma={formaDasAfiliacoes} />
              <p className="pc-nota">O curso e a instituição continuam valendo para a capa e a folha de rosto; a afiliação dos autores sai desta lista.</p>
            </div>
          </CartaoDeLinhas>
        ) : (
          <div className="dd-afiliacoes-aberta">
            <span className="pc-nota">A afiliação dos autores é o curso e a instituição. Autores de lugares diferentes, ou mais de um vínculo?</span>
            <Botao variante="quieto" altura={28} onClick={() => aoMudar(abrirAfiliacoes(dados))}>
              Várias afiliações…
            </Botao>
          </div>
        ))}

      {completo && (
        <CartaoDeLinhas titulo="Folha de rosto">
          <LinhaDeCampo
            id={id("natureza")}
            rotulo="Natureza do trabalho (folha de rosto)"
            cheia
            dica={
              /* 3n-4d: em outro idioma o Apud não monta a frase; esta dica troca a de sempre. */
              ehPortugues(dados.idioma)
                ? "Deixe em branco: o Apud monta a frase com o tipo, a disciplina, o curso e a instituição. Se você escrever a sua, vale a sua."
                : "O Apud só monta esta frase em português. Em outro idioma, escreva a sua; em branco, ela não sai."
            }
          >
            <textarea
              id={id("natureza")}
              className="cx-area"
              rows={3}
              value={dados.natureza ?? ""}
              placeholder={naturezaDoTrabalho({ ...dados, natureza: undefined }) || (ehPortugues(dados.idioma) ? "Preencha o curso, a instituição ou a disciplina, e o Apud monta a frase." : "Escreva a frase da folha de rosto.")}
              onChange={(e) => mudar({ natureza: e.target.value })}
            />
          </LinhaDeCampo>
        </CartaoDeLinhas>
      )}

      {/* 3n-4b: os dados do artigo (NBR 6022) numa seção só deles: aparece quando o trabalho é um artigo, ou se já há algo escrito. */}
      {completo && (descricaoDoTipo(dados.tipo).paraRevista || !!dados.dataDeSubmissao || !!dados.identificacaoEDisponibilidade) && (
        <CartaoDeLinhas titulo="Artigo">
          <LinhaDeCampo id={id("submissao")} rotulo="Data de submissão" dica="Sai pela peça “Datas de submissão e aprovação”.">
            <CampoDeTexto id={id("submissao")} rotulo="Data de submissão" type="date" value={dataParaCampo(dados.dataDeSubmissao)} onChange={(v) => mudar({ dataDeSubmissao: dataDoCampo(v) })} />
          </LinhaDeCampo>
          {campo("identificacaoEDisponibilidade", "Identificação e disponibilidade", "O endereço ou o DOI do artigo.", true)}
        </CartaoDeLinhas>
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
      <CartaoDeLinhas titulo="Cabeçalho">
        <LinhaDeCampo
          id={id("titulo-curto")}
          rotulo="Título curto (cabeçalho das páginas)"
          dica={
            <span id={id("titulo-curto-dica")} role={curto.aviso ? "status" : undefined}>
              {curto.aviso ? `${curto.aviso} ` : ""}
              {situacao.tituloCurtoSai
                ? "Sai no alto de todas as páginas. Em branco, o Apud usa o título, se ele couber."
                : `Fica guardado, mas não sai neste trabalho agora: ${situacao.porqueOTituloCurtoNaoSai ?? ""}`}
            </span>
          }
        >
          <div className="dd-com-conta">
            <CampoDeTexto
              id={id("titulo-curto")}
              rotulo="Título curto (cabeçalho das páginas)"
              value={dados.tituloCurto ?? ""}
              onChange={(v) => aoMudar(comTituloCurto(dados, v))}
              autoComplete="off"
              placeholder={curto.doTitulo && curto.texto ? curto.texto : "Até 50 letras e espaços"}
              aria-describedby={id("titulo-curto-dica")}
              aria-invalid={passou || undefined}
            />
            <span className="dd-conta" data-passou={passou ? "" : undefined} title={`A APA pede até ${LIMITE_DO_TITULO_CURTO} letras e espaços (APA 7, 2.18)`}>
              {curto.texto.length}/{LIMITE_DO_TITULO_CURTO}
            </span>
          </div>
        </LinhaDeCampo>
      </CartaoDeLinhas>

      <CartaoDeLinhas titulo="Nota do autor">
        {PARTES_DA_NOTA.map((parte) => (
          <LinhaDeCampo key={parte.chave} id={id(`nota-${parte.chave}`)} rotulo={parte.rotulo} dica={`${parte.dica}.`} cheia>
            <textarea
              id={id(`nota-${parte.chave}`)}
              className="cx-area"
              rows={2}
              value={dados.notaDoAutor?.[parte.chave] ?? ""}
              onChange={(e) => aoMudar(comParteDaNota(dados, parte.chave, e.target.value))}
            />
          </LinhaDeCampo>
        ))}
        <p className="pc-nota dd-nota-do-cartao">
          {situacao.notaDoAutorSai
            ? "As quatro partes são opcionais. Saem onde está a peça Nota do autor (no pé da página de título, no artigo da APA), na ordem da APA; as vazias não saem. Na versão sem identificação, a nota não sai."
            : "Fica guardada, mas não sai neste trabalho agora: nenhuma folha da Abertura tem a peça Nota do autor. Dá para pôr com “+ Peça” na capa, na folha de rosto ou na página de título."}
        </p>
      </CartaoDeLinhas>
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
    <CartaoDeLinhas titulo="Folha de aprovação">
      <LinhaDeCampo id={id("aprovacao")} rotulo="Data da aprovação">
        <CampoDeTexto id={id("aprovacao")} rotulo="Data da aprovação" type="date" value={dataParaCampo(dados.dataDeAprovacao)} onChange={(v) => aoMudar({ ...dados, dataDeAprovacao: dataDoCampo(v) })} />
      </LinhaDeCampo>
      <LinhaDeCampo id={id("area")} rotulo="Área de concentração" dica="Sai pela peça “Área de concentração”.">
        <CampoDeTexto id={id("area")} rotulo="Área de concentração" value={dados.areaDeConcentracao ?? ""} onChange={(v) => aoMudar({ ...dados, areaDeConcentracao: v })} autoComplete="off" />
      </LinhaDeCampo>
      <LinhaDeCampo id={id("texto-da-aprovacao")} rotulo="Texto da folha de aprovação" dica="Quando a faculdade tem uma frase própria. Em branco, sai a natureza do trabalho." cheia>
        <textarea
          id={id("texto-da-aprovacao")}
          className="cx-area"
          rows={3}
          value={dados.textoDaFolhaDeAprovacao ?? ""}
          placeholder={naturezaDoTrabalho(dados) || "Em branco, sai a natureza do trabalho, como na folha de rosto."}
          onChange={(e) => aoMudar({ ...dados, textoDaFolhaDeAprovacao: e.target.value })}
        />
      </LinhaDeCampo>
      <div className="pc-linha cfg-linha dd-linha" data-cheia="">
        <div className="pc-rotulo-linha">
          <span className="pc-rotulo" id={id("banca")}>
            Banca examinadora
          </span>
        </div>
        <div className="pc-controle">
          <MembrosDaBanca dados={dados} aoMudar={aoMudar} funcaoDoOrientador={funcaoDoOrientador} />
        </div>
        <p className="pc-nota">
          A data e as assinaturas vêm depois da aprovação: sem data, a folha sai com o espaço para preencher à mão. O orientador é o do campo “Orientador”: o nome é um só nos dois lugares. A folha só sai se estiver na abertura (Modelo › Adicionar à abertura).
        </p>
      </div>
    </CartaoDeLinhas>
  );
}
