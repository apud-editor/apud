import { useId, useRef, useState, type ReactNode } from "react";
import { moverAutor, reordenarCoorientadores, tirarAutor, type DadosDoTrabalho } from "../documento/modelo";
import { comOTitulo, trechosDoTitulo } from "../documento/titulo-com-forma";
import CampoDoTitulo from "../editor/CampoDoTitulo";
import { Ajuda } from "../pecas/Ajuda";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { LinhaQueAbre } from "../pecas/LinhaQueAbre";
import { Etiqueta } from "../pecas/Etiqueta";
import { CampoDeTexto } from "../pecas/Campo";
import { CampoDoAutor } from "./comecar/CampoDoAutor";
import { descricaoDoTipo } from "../documento/tipos-de-trabalho";
import { LIMITE_DO_TITULO_CURTO, naturezaDoTrabalho, tituloCurtoDoTrabalho } from "../forma/abertura";
import { ehPortugues } from "../modelos/idiomas";
import { comParteDaNota, comTituloCurto, PARTES_DA_NOTA, type SituacaoDaPaginaDeTitulo } from "./abertura";
import { abrirAfiliacoes } from "./afiliacoes";
import ListaDeAfiliacoes, { MarcasDoAutor, type FormaNaTela } from "./ListaDeAfiliacoes";
import CartaoDeLinhas from "./CartaoDeLinhas";
import MembrosDaBanca from "./MembrosDaBanca";
import { membrosNaTela } from "./banca";
import { useCamposEmOrdem } from "./campos-em-ordem";
import { dataDoCampo, dataParaCampo, lerAno } from "./trabalho";

interface Props {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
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
  /** A que o modelo dá ao coorientador (R27o-4). */
  funcaoDoCoorientador?: string;
  /** A forma das afiliações no modelo (lista com números ou nota de rodapé), para a prévia da linha dos autores (etapa 3k-2). */
  formaDasAfiliacoes?: FormaNaTela;
}

/** Os campos dos dados do trabalho: o assistente (passo 2) e as Configurações usam os mesmos. */
export default function CamposDosDados({ dados, aoMudar, completo = true, erros = {}, paginaDeTitulo, funcaoDoOrientador, funcaoDoCoorientador, formaDasAfiliacoes }: Props) {
  const base = useId();
  const area = useRef<HTMLDivElement>(null);
  const teclasDosCampos = useCamposEmOrdem(area);
  const id = (n: string) => `${base}-${n}`;
  const [textoDoAno, setTextoDoAno] = useState(dados.ano?.toString() ?? "");
  const mudar = (p: Partial<DadosDoTrabalho>) => aoMudar({ ...dados, ...p });
  const autores = dados.autores.length ? dados.autores : [""];
  const comoProfessor = !!paginaDeTitulo?.orientadorComoProfessor;
  // Etapa 3k-2: com a lista de afiliações, cada autor mostra os números das dele (só nas Configurações).
  const comAfiliacoes = completo && !!dados.afiliacoes?.length;
  const anoErrado = Number.isNaN(lerAno(textoDoAno)) ? "Escreva o ano com números, como 2026." : erros.ano;

  const campo = (
    chave: "curso" | "instituicao" | "orientador" | "cidade" | "disciplina" | "identificacaoEDisponibilidade",
    rotulo: string,
    opcoes: { ajuda?: string; cheio?: boolean; opcional?: boolean } = {},
  ) => (
    <CampoEmGrade id={id(chave)} rotulo={rotulo} ajuda={opcoes.ajuda} cheio={opcoes.cheio}>
      <CampoDeTexto id={id(chave)} rotulo={rotulo} value={dados[chave] ?? ""} placeholder={opcoes.opcional ? "Opcional" : undefined} onChange={(v) => mudar({ [chave]: v })} autoComplete="off" {...(chave === "orientador" ? { spellCheck: false } : {})} />
    </CampoEmGrade>
  );

  return (
    <div ref={area} className="dados-do-trabalho" onKeyDown={teclasDosCampos}>
      <CartaoDeLinhas titulo="Identificação">
        <div className="dd-grade">
          <CampoEmGrade id={id("titulo")} rotulo="Título do trabalho" erro={erros.titulo} cheio>
            <CampoDoTitulo
              id={id("titulo")}
              comCaixa
              rotulo="Título do trabalho"
              trechos={trechosDoTitulo(dados)}
              aoMudar={(t) => aoMudar(comOTitulo(dados, "titulo", t))}
              invalido={!!erros.titulo}
              descritoPor={erros.titulo ? `${id("titulo")}-erro` : undefined}
            />
          </CampoEmGrade>
          <CampoEmGrade id={id("subtitulo")} rotulo="Subtítulo (se tiver)" ajuda="Sai depois do título, separado por dois-pontos." cheio>
            <CampoDoTitulo comCaixa id={id("subtitulo")} rotulo="Subtítulo (se tiver)" trechos={trechosDoTitulo(dados, "subtitulo")} convite="Opcional" aoMudar={(t) => aoMudar(comOTitulo(dados, "subtitulo", t))} />
          </CampoEmGrade>
          {campo("cidade", "Cidade")}
          <CampoEmGrade id={id("ano")} rotulo="Ano" erro={anoErrado}>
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
          </CampoEmGrade>
          {campo("curso", "Curso")}
          {campo("instituicao", "Instituição")}
          {completo && (
            <>
              {campo("orientador", comoProfessor ? "Professor (ou orientador)" : "Orientador ou professor", { ajuda: comoProfessor ? "Neste modelo, aparece como “Professor”." : "Aparece como Orientador ou Professor, conforme o tipo." })}
              <Coorientadores dados={dados} aoMudar={aoMudar} id={id("coorientador")} />
              {campo("disciplina", "Disciplina", { opcional: true })}
              <CampoEmGrade id={id("entrega")} rotulo="Data de entrega" ajuda="Sai na página de título da APA.">
                <CampoDeTexto id={id("entrega")} rotulo="Data de entrega" type="date" value={dataParaCampo(dados.dataDeEntrega)} onChange={(v) => mudar({ dataDeEntrega: dataDoCampo(v) })} />
              </CampoEmGrade>
            </>
          )}
        </div>
      </CartaoDeLinhas>

      <CartaoDeLinhas titulo="Autoria" aria-describedby={erros.autores ? id("erro-autores") : undefined}>
        <div className="dd-bloco">
          <div className="dd-sub">
            <span className="dd-sub-nome">Autores, na ordem em que saem</span>
            {comAfiliacoes && autores.length > 1 && <Ajuda nome="O que são os números ao lado do nome" frase="Os números ao lado de cada nome são as afiliações dele (a lista fica logo abaixo)." />}
          </div>
          <div className="dd-autores">
            {autores.map((a, i) => (
              <div key={i} className="dd-autor">
                <CampoDoAutor numero={i + 1} value={a} outros={autores.filter((_, j) => j !== i)} aoMudar={(v) => mudar({ autores: autores.map((x, j) => (j === i ? v : x)) })} aprenderAoSair />
                {comAfiliacoes && autores.length > 1 && <MarcasDoAutor dados={{ ...dados, autores }} autor={i} aoMudar={aoMudar} />}
                <BotaoDeIcone nome={`Subir o autor ${i + 1}`} icone="subir" altura={28} data-mover="cima" disabled={i === 0} onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i - 1))} />
                <BotaoDeIcone nome={`Descer o autor ${i + 1}`} icone="descer" altura={28} data-mover="baixo" disabled={i === autores.length - 1} onClick={() => aoMudar(moverAutor({ ...dados, autores }, i, i + 1))} />
                <BotaoDeIcone nome={`Tirar o autor ${i + 1}`} icone="fechar" altura={28} perigoso disabled={autores.length === 1 && !a} onClick={() => aoMudar(tirarAutor({ ...dados, autores }, i))} />
              </div>
            ))}
          </div>
          <div className="dd-botoes">
            <Botao variante="quieto" altura={28} icone="novo" data-parada="" onClick={() => mudar({ autores: [...autores, ""] })}>
              Autor
            </Botao>
          </div>
          {erros.autores && (
            <p className="dd-erro" id={id("erro-autores")} role="alert">
              {erros.autores}
            </p>
          )}
        </div>

        {completo && (
          <div className="dd-bloco dd-bloco--depois">
            {comAfiliacoes ? (
              <>
                <div className="dd-sub">
                  <span className="dd-sub-nome">Afiliações</span>
                  <Etiqueta tom="cinza">{dados.afiliacoes!.length}</Etiqueta>
                  <Ajuda nome="Para que servem as afiliações" frase="O curso e a instituição continuam valendo para a capa e a folha de rosto; a afiliação dos autores sai desta lista. Apagando todas, volta a ser o curso e a instituição." />
                </div>
                <ListaDeAfiliacoes dados={dados} aoMudar={aoMudar} forma={formaDasAfiliacoes} previaRecolhida />
              </>
            ) : (
              <div className="dd-afiliacoes-aberta">
                <span className="dd-sub-nome">Afiliações</span>
                <span className="pc-nota">Sem lista própria: vale o curso e a instituição.</span>
                <Botao variante="quieto" altura={28} data-parada="" onClick={() => aoMudar(abrirAfiliacoes(dados))}>
                  Várias afiliações…
                </Botao>
              </div>
            )}
          </div>
        )}
      </CartaoDeLinhas>

      {completo && (
        <section className="cfg-grupo" aria-label="Outras partes do trabalho">
          <h4 className="cfg-grupo-titulo">Outras partes</h4>
          <div className="cfg-cartao">
            <LinhaQueAbre titulo="Folha de rosto" resumo={dados.natureza?.trim() ? "Frase própria da natureza do trabalho" : "A frase da natureza do trabalho sai sozinha"}>
              <CampoEmGrade
                id={id("natureza")}
                rotulo="Natureza do trabalho (folha de rosto)"
                cheio
                ajuda={
                  /* 3n-4d: em outro idioma o Apud não monta a frase; esta ajuda troca a de sempre. */
                  ehPortugues(dados.idioma)
                    ? "Deixe em branco: o programa monta a frase com o tipo, a disciplina, o curso e a instituição. Se você escrever a sua, vale a sua."
                    : "Esta frase só é montada em português. Em outro idioma, escreva a sua; em branco, ela não sai."
                }
              >
                <textarea
                  id={id("natureza")}
                  className="cx-area"
                  rows={3}
                  value={dados.natureza ?? ""}
                  placeholder={naturezaDoTrabalho({ ...dados, natureza: undefined }) || (ehPortugues(dados.idioma) ? "Preencha o curso, a instituição ou a disciplina, e a frase é montada sozinha." : "Escreva a frase da folha de rosto.")}
                  onChange={(e) => mudar({ natureza: e.target.value })}
                />
              </CampoEmGrade>
            </LinhaQueAbre>

            {/* 3n-4b: os dados do artigo (NBR 6022): aparece quando o trabalho é um artigo, ou se já há algo escrito. */}
            {(descricaoDoTipo(dados.tipo).paraRevista || !!dados.dataDeSubmissao || !!dados.identificacaoEDisponibilidade) && (
              <LinhaQueAbre titulo="Artigo" resumo={dados.dataDeSubmissao ? `Submetido em ${dataCurta(dados.dataDeSubmissao)}` : dados.identificacaoEDisponibilidade || "Data de submissão e identificação"}>
                <div className="dd-grade">
                  <CampoEmGrade id={id("submissao")} rotulo="Data de submissão" ajuda="Sai pela peça “Datas de submissão e aprovação”.">
                    <CampoDeTexto id={id("submissao")} rotulo="Data de submissão" type="date" value={dataParaCampo(dados.dataDeSubmissao)} onChange={(v) => mudar({ dataDeSubmissao: dataDoCampo(v) })} />
                  </CampoEmGrade>
                  {campo("identificacaoEDisponibilidade", "Identificação e disponibilidade", { ajuda: "O endereço ou o DOI do artigo.", opcional: true })}
                </div>
              </LinhaQueAbre>
            )}

            {paginaDeTitulo && <DadosDaPaginaDeTitulo dados={dados} aoMudar={aoMudar} situacao={paginaDeTitulo} id={id} />}

            <DadosDaFolhaDeAprovacao dados={dados} aoMudar={aoMudar} id={id} funcaoDoOrientador={funcaoDoOrientador} funcaoDoCoorientador={funcaoDoCoorientador} />
          </div>
        </section>
      )}
    </div>
  );
}

/** Quem coorienta (R27o-4), ao lado do orientador: um campo por pessoa, e pode ficar vazio. */
function Coorientadores({ dados, aoMudar, id }: { dados: DadosDoTrabalho; aoMudar: (d: DadosDoTrabalho) => void; id: string }) {
  const nomes = dados.coorientadores?.length ? dados.coorientadores : [""];
  const por = (lista: string[]) => aoMudar({ ...dados, coorientadores: lista });
  return (
    <CampoEmGrade id={id} rotulo="Coorientador" ajuda="Sai na folha de rosto, logo abaixo do orientador. Em branco, não sai.">
      <div className="dd-coorientadores">
        {nomes.map((nome, i) => (
          <div key={i} className="dd-autor">
            <CampoDeTexto id={i ? undefined : id} rotulo={i ? `Coorientador ${i + 1}` : "Coorientador"} value={nome} placeholder="Opcional" autoComplete="off" spellCheck={false} onChange={(v) => por(nomes.map((x, j) => (j === i ? v : x)))} />
            {nomes.length > 1 && (
              <BotaoDeIcone
                nome={`Tirar o coorientador ${i + 1}`}
                icone="fechar"
                altura={28}
                perigoso
                onClick={() => aoMudar(reordenarCoorientadores(dados, nomes.map((_, j) => j).filter((j) => j !== i)))}
              />
            )}
            {i === nomes.length - 1 && <BotaoDeIcone nome="Mais um coorientador" icone="novo" altura={28} data-parada="" disabled={!nome.trim()} onClick={() => por([...nomes, ""])} />}
          </div>
        ))}
      </div>
    </CampoEmGrade>
  );
}

/** "12/10/2026", para os resumos das linhas que abrem. */
function dataCurta(d: { dia?: number; mes?: number; ano: number } | undefined): string {
  if (!d?.dia || !d.mes) return "";
  return `${String(d.dia).padStart(2, "0")}/${String(d.mes).padStart(2, "0")}/${d.ano}`;
}

/** Um campo da grade de duas colunas (R6m-1, polimento): o nome em cima, o campo embaixo e, se precisar, um "?" ao lado do nome. */
function CampoEmGrade({ id, rotulo, ajuda, erro, cheio, children }: { id: string; rotulo: string; ajuda?: string; erro?: string; cheio?: boolean; children: ReactNode }) {
  return (
    <div className="dd-campo" data-cheio={cheio ? "" : undefined}>
      <div className="dd-rotulo">
        <label htmlFor={id}>{rotulo}</label>
        {ajuda && <Ajuda nome={`Sobre ${rotulo.replace(/ \(.*\)$/, "")}`} frase={ajuda} />}
      </div>
      {children}
      {erro && (
        <p className="dd-erro" id={`${id}-erro`} role="alert">
          {erro}
        </p>
      )}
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
  const partes = PARTES_DA_NOTA.filter((p) => dados.notaDoAutor?.[p.chave]?.trim());
  return (
    <>
      <LinhaQueAbre
        titulo="Cabeçalho"
        resumo={dados.tituloCurto?.trim() ? `Título curto: ${dados.tituloCurto.trim()}` : "Sem título curto: entra o título, se ele couber"}
        selo={situacao.tituloCurtoSai ? undefined : "Desligado neste trabalho"}
      >
        <CampoEmGrade
          id={id("titulo-curto")}
          rotulo="Título curto (cabeçalho das páginas)"
          ajuda={curto.aviso ? undefined : "Sai no alto de todas as páginas. Em branco, entra o título, se ele couber."}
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
            <span className="dd-conta" data-passou={passou ? "" : undefined} data-dica={`A APA pede até ${LIMITE_DO_TITULO_CURTO} letras e espaços (APA 7, 2.18)`}>
              {curto.texto.length}/{LIMITE_DO_TITULO_CURTO}
            </span>
          </div>
          <p className="pc-nota" id={id("titulo-curto-dica")} role={curto.aviso ? "status" : undefined}>
            {curto.aviso ? `${curto.aviso} ` : ""}
            {situacao.tituloCurtoSai ? "" : `Fica guardado, mas não sai neste trabalho agora: ${situacao.porqueOTituloCurtoNaoSai ?? ""}`}
          </p>
        </CampoEmGrade>
      </LinhaQueAbre>

      <LinhaQueAbre
        titulo="Nota do autor"
        resumo={partes.length ? partes.map((p) => p.rotulo).join(", ") : "Quatro partes opcionais, todas vazias"}
        selo={situacao.notaDoAutorSai ? undefined : "Fora da abertura"}
      >
        <div className="dd-grade">
          {PARTES_DA_NOTA.map((parte) => (
            <CampoEmGrade key={parte.chave} id={id(`nota-${parte.chave}`)} rotulo={parte.rotulo} cheio>
              <textarea
                id={id(`nota-${parte.chave}`)}
                className="cx-area"
                rows={2}
                value={dados.notaDoAutor?.[parte.chave] ?? ""}
                placeholder={`${parte.dica}. Opcional.`}
                onChange={(e) => aoMudar(comParteDaNota(dados, parte.chave, e.target.value))}
              />
            </CampoEmGrade>
          ))}
        </div>
        <p className="pc-nota">
          {situacao.notaDoAutorSai
            ? "Sai onde está a peça Nota do autor (no pé da página de título, no artigo da APA), na ordem da APA; as vazias não saem. Na versão sem identificação, a nota não sai."
            : "Fica guardada, mas não sai neste trabalho agora: nenhuma folha da Abertura tem a peça Nota do autor. Dá para pôr com “+ Peça” na capa, na folha de rosto ou na página de título."}
        </p>
      </LinhaQueAbre>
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
  funcaoDoCoorientador,
}: {
  dados: DadosDoTrabalho;
  aoMudar: (d: DadosDoTrabalho) => void;
  id: (n: string) => string;
  funcaoDoOrientador?: string;
  funcaoDoCoorientador?: string;
}) {
  const quantos = membrosNaTela(dados).length;
  const data = dataCurta(dados.dataDeAprovacao);
  const resumo = [data || "Sem data ainda", quantos === 0 ? "sem banca" : quantos === 1 ? "1 membro na banca" : `${quantos} membros na banca`].join(" · ");
  return (
    <LinhaQueAbre titulo="Folha de aprovação" resumo={resumo}>
      <div className="dd-grade">
        <CampoEmGrade id={id("aprovacao")} rotulo="Data da aprovação">
          <CampoDeTexto id={id("aprovacao")} rotulo="Data da aprovação" type="date" value={dataParaCampo(dados.dataDeAprovacao)} onChange={(v) => aoMudar({ ...dados, dataDeAprovacao: dataDoCampo(v) })} />
        </CampoEmGrade>
        <CampoEmGrade id={id("area")} rotulo="Área de concentração" ajuda="Sai pela peça “Área de concentração”.">
          <CampoDeTexto id={id("area")} rotulo="Área de concentração" value={dados.areaDeConcentracao ?? ""} placeholder="Opcional" onChange={(v) => aoMudar({ ...dados, areaDeConcentracao: v })} autoComplete="off" />
        </CampoEmGrade>
        <CampoEmGrade id={id("texto-da-aprovacao")} rotulo="Texto da folha de aprovação" ajuda="Quando a faculdade tem uma frase própria. Em branco, sai a natureza do trabalho." cheio>
          <textarea
            id={id("texto-da-aprovacao")}
            className="cx-area"
            rows={3}
            value={dados.textoDaFolhaDeAprovacao ?? ""}
            placeholder={naturezaDoTrabalho(dados) || "Em branco, sai a natureza do trabalho, como na folha de rosto."}
            onChange={(e) => aoMudar({ ...dados, textoDaFolhaDeAprovacao: e.target.value })}
          />
        </CampoEmGrade>
        <div className="dd-campo" data-cheio="">
          <div className="dd-rotulo">
            <span id={id("banca")}>Banca examinadora</span>
            <Ajuda
              nome="Sobre a banca examinadora"
              frase="A data e as assinaturas vêm depois da aprovação: sem data, a folha sai com o espaço para preencher à mão. O orientador e o coorientador são os dos campos lá em cima: o nome é um só nos dois lugares. A folha só sai se estiver na abertura (Modelo › Adicionar à abertura)."
            />
          </div>
          <MembrosDaBanca dados={dados} aoMudar={aoMudar} funcaoDoOrientador={funcaoDoOrientador} funcaoDoCoorientador={funcaoDoCoorientador} emTabela />
        </div>
      </div>
    </LinhaQueAbre>
  );
}
