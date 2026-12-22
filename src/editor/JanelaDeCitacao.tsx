import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Citacao, Referencia } from "../documento/modelo";
import {
  citacaoParaFormulario,
  formularioNovo,
  formularioParaCitacao,
  obraVazia,
  type ErroDoFormulario,
  type FormularioDeCitacao,
  type ObraNoFormulario,
  type OndeNaObra,
} from "../citacoes/janela";
import { resumoDaReferencia } from "../referencias/lista";
import type { EstadoDaJanela } from "./citacoes";
import { FormasDoAutor } from "./FormasDoAutor";
import { exemploDaForma, type FormaNoTexto } from "../citacoes/leve";
import { pedacosComoTexto, textoAutomatico } from "../citacoes/motor";
import { textoDaCitacaoAMao, trechosDaCitacao } from "../citacoes/a-mao-na-tela";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";
import { arrumarExpressoes, comExpressao, expressoesDaObra, podeLigarOEtSeq, type ExpressaoDaJanela } from "../citacoes/expressoes-da-janela";
import { Janela } from "../pecas/Janela";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { Interruptor } from "../pecas/Interruptor";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../pecas/Menu";
import Icone from "../pecas/Icone";
import { itensDaListaDeObras } from "./JanelinhaDaCitacao";

interface Props {
  estado: EstadoDaJanela;
  referencias: Referencia[];
  /** Como a citação ficaria na norma (o motor de citações). Devolve null se não der para montar. */
  previa: PreviaDaCitacao;
  /** A referência completa da obra para a nota (14e), quando o processador já a montou: a primeira vez mostra a completa. */
  referenciaDaNota?: ReferenciasDasNotas;
  aoConfirmar: (c: Citacao) => void;
  aoRemover: () => void;
  aoFechar: () => void;
  /** Quando a janela abriu pelo "@": escrever o @ no texto, sem citar. */
  aoEscreverArroba: () => void;
  /** Abre a gaveta de referências para cadastrar uma fonte. */
  aoCadastrar?: () => void;
  /** A citação vai em nota (o sistema de notas do Apud ou um estilo de notas): passim, Cf. e et seq. (14e). */
  citacaoEmNotas?: boolean;
}

const EXPRESSOES: { id: ExpressaoDaJanela; rotulo: string }[] = [
  { id: "cf", rotulo: "Cf." },
  { id: "passim", rotulo: "passim" },
  { id: "etseq", rotulo: "et seq." },
];

const NOME_DO_ONDE: Record<OndeNaObra, string> = { pagina: "Página", tempo: "Tempo", outro: "Outro" };
const EXEMPLO_DO_ONDE: Record<OndeNaObra, string> = { pagina: "15 ou 4-5", tempo: "1:56", outro: "7" };

/** As obras com texto antes ou depois, grifo ou tradução: o detalhe delas começa aberto. */
const comDetalhe = (obras: ObraNoFormulario[]) => new Set(obras.flatMap((o, i) => (o.antes || o.depois || o.grifo || o.traducao ? [i] : [])));

/** Qual lista de obras está aberta: a de uma obra (trocar ou escolher) ou a da obra original da citação de citação. */
type Escolhendo = number | "original" | null;

/**
 * A janela completa da citação (R6i, refeita com a peça `Janela`; aprovada pelo Francisco em 17/12/2026): abre pelo
 * "Mais opções…" da janelinha e pelo menu Inserir.
 *
 * No alto, a fonte: Obra, Citação de citação ou Entrevista ou conversa. Embaixo, o cartão de cada obra (o nome troca a
 * obra; ao lado, onde na obra e a página; recolhidos no cartão, o texto antes e depois, o grifo e a tradução), a citação
 * indireta ou direta, o autor no texto e como fica na norma. Nenhum campo saiu: o que a janela grava é o mesmo de antes
 * (citacoes/janela.ts). Os campos são os mesmos em qualquer norma e sistema de citação: o texto vem do motor (`previa`).
 */
export default function JanelaDeCitacao({ estado, referencias, previa, referenciaDaNota, aoConfirmar, aoRemover, aoFechar, aoEscreverArroba, aoCadastrar, citacaoEmNotas = false }: Props) {
  const [f, setF] = useState<FormularioDeCitacao>(() => (estado.citacao ? citacaoParaFormulario(estado.citacao) : formularioNovo()));
  const [detalhes, setDetalhes] = useState<Set<number>>(() => comDetalhe(f.obras));
  // O texto escrito à mão, como a pessoa o vê (com o itálico entre asteriscos).
  const [textoMao, setTextoMao] = useState(() => (estado.citacao && estado.citacao.tipo !== "sem-referencia" && estado.citacao.aMao ? textoDaCitacaoAMao(estado.citacao.aMao.texto) : ""));
  const [erros, setErros] = useState<ErroDoFormulario[]>([]);
  // Uma citação nova começa na lista de obras (a obra ainda não foi escolhida).
  const [escolhendo, setEscolhendo] = useState<Escolhendo>(() => (f.oQue !== "fala" && !f.obras[0]?.referencia && referencias.length > 0 ? 0 : null));
  // A obra acrescentada por "Outra obra" e ainda não escolhida: o Esc na lista a tira de novo.
  const [acrescentada, setAcrescentada] = useState<number | null>(null);

  const ancoraDaLista = useRef<HTMLDivElement>(null);
  const fAgora = useRef(f);
  fAgora.current = f;
  const porId = useMemo(() => new Map(referencias.map((r) => [r.id, r])), [referencias]);
  const editando = estado.modo === "editar";
  const usaObras = f.oQue !== "fala";
  const linhas = f.oQue === "obra" ? f.obras : f.obras.slice(0, 1);
  const originalCadastrada = f.referenciaOriginal ? porId.get(f.referenciaOriginal) : undefined;

  const mudar = (parcial: Partial<FormularioDeCitacao>) => {
    setF((atual) => ({ ...atual, ...parcial }));
    setErros([]);
  };
  const mudarObra = (indice: number, parcial: Partial<ObraNoFormulario>) => {
    // Sem página, o et seq. não faz sentido: sai (14e).
    setF((atual) => ({ ...atual, obras: atual.obras.map((o, i) => (i === indice ? arrumarExpressoes({ ...o, ...parcial }) : o)) }));
    setErros([]);
  };
  /** Liga ou desliga passim, Cf. ou et seq. na obra (14e): escreve em "Antes", "Depois" e na página. */
  const alternarExpressao = (indice: number, qual: ExpressaoDaJanela) =>
    setF((atual) => ({ ...atual, obras: atual.obras.map((o, i) => (i === indice ? comExpressao(o, qual, !expressoesDaObra(o)[qual]) : o)) }));
  const erroDe = (campo: string) => erros.find((e) => e.campo === campo)?.mensagem;
  const focar = (id: string) => setTimeout(() => document.getElementById(id)?.focus());
  /** Abre a lista de obras no lugar do cartão (ou da obra original), com o foco na busca. */
  const abrirLista = (qual: Escolhendo) => {
    setEscolhendo(qual);
    setTimeout(() => document.querySelector<HTMLElement>(".cj-troca input")?.focus());
  };

  const escolherObra = (indice: number, id: string) => {
    mudarObra(indice, { referencia: id });
    setEscolhendo(null);
    setAcrescentada(null);
    focar(`citacao-pagina-${indice}`);
  };
  const escolherOriginal = (r: Referencia) => {
    const resumo = resumoDaReferencia(r);
    // O texto continua escrito com a chamada, para o caso de a obra ser apagada (a citação ainda sai).
    // Sem autor, a chamada é o começo do título (como nas citações sem autor).
    const quem = resumo.autores === "(sem autor)" ? resumo.titulo : resumo.autores;
    mudar({ referenciaOriginal: r.id, original: `${quem}, ${resumo.ano}` });
    setEscolhendo(null);
  };

  const maisUmaObra = () => {
    const nova = f.obras.length;
    setF((atual) => ({ ...atual, obras: [...atual.obras, obraVazia()], autorNoTexto: false, autor: undefined }));
    setAcrescentada(nova);
    abrirLista(nova);
  };
  const tirarObra = (indice: number) => {
    setF((atual) => ({ ...atual, obras: atual.obras.filter((_, i) => i !== indice) }));
    setDetalhes((atuais) => new Set([...atuais].filter((i) => i !== indice).map((i) => (i > indice ? i - 1 : i))));
    setErros([]);
  };
  /** A lista fecha (pelo Esc, pelo Tab ou porque a obra foi escolhida) e o foco volta ao cartão. A peça avisa que fechou
   * antes de avisar a escolha: por isso a obra acrescentada só sai depois, se continuar vazia (o Esc). */
  const voltarDaLista = () => {
    const era = escolhendo;
    const nova = acrescentada;
    setEscolhendo(null);
    setAcrescentada(null);
    if (era === "original") focar("citacao-original");
    else if (era !== null && era === nova)
      setTimeout(() => {
        if (fAgora.current.obras[nova]?.referencia) return;
        tirarObra(nova);
        setTimeout(() => document.querySelector<HTMLElement>(".cj-outra button")?.focus());
      });
    else if (era !== null) focar(`citacao-pagina-${era}`);
  };

  const confirmar = () => {
    const r = formularioParaCitacao(f);
    if (r.ok) aoConfirmar(r.citacao);
    else {
      setErros(r.erros);
      // O erro pode estar num detalhe fechado (o tipo do localizador mora ao lado da página, sempre à vista).
      for (const e of r.erros) {
        const m = /^obras\.(\d+)\.(antes|depois)$/.exec(e.campo);
        if (m) setDetalhes((atuais) => new Set(atuais).add(Number(m[1])));
      }
    }
  };

  // Como fica na norma, enquanto a pessoa preenche (num estilo importado, quando o worker responder).
  const citacaoDoFormulario = useMemo(() => formularioParaCitacao(f), [f]);
  const resultado = usePrevia(
    () => (citacaoDoFormulario.ok ? previa(citacaoDoFormulario.citacao) : null),
    JSON.stringify(citacaoDoFormulario.ok ? citacaoDoFormulario.citacao : null),
  );

  // O que o Apud escreveria agora, com o itálico entre asteriscos: de onde começa o texto à mão e o que "Automático" mostra.
  const automaticoAgora = resultado ? pedacosComoTexto(textoAutomatico(resultado)) : "";
  const escreverAMao = () => {
    setTextoMao(automaticoAgora);
    mudar({ aMao: { texto: trechosDaCitacao(automaticoAgora), automatica: automaticoAgora } });
    focar("citacao-a-mao");
  };
  const mudarTextoAMao = (valor: string) => {
    setTextoMao(valor);
    // Escrever de novo confirma o que o Apud escreveria agora (some o aviso de que mudou).
    mudar({ aMao: { texto: trechosDaCitacao(valor), automatica: automaticoAgora } });
  };
  const voltarAoAutomatico = () => {
    setTextoMao("");
    mudar({ aMao: undefined });
  };
  // Aberta pelo "Escrever à mão…" da janelinha: já começa com o texto montado para a pessoa mexer, assim que ele chega.
  useEffect(() => {
    if (estado.secao === "amao" && !f.aMao && automaticoAgora) escreverAMao();
    // só quando o texto montado chega
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automaticoAgora]);

  // O autor no texto (5c-2): a forma de agora e a citação dos exemplos (só a obra escolhida, sem página).
  const formaDoFormulario: FormaNoTexto = !f.autorNoTexto ? "parenteses" : (f.autor ?? "sobrenome");
  const obraEscolhida = f.oQue === "obra" && linhas.length === 1 ? linhas[0].referencia : "";
  const citacaoDaObra = useMemo(() => (obraEscolhida ? exemploDaForma({ tipo: "parenteses", obras: [{ referencia: obraEscolhida }] }, "parenteses") : null), [obraEscolhida]);

  // A lista de obras (a mesma da janelinha, só com as do trabalho), aberta no cartão da obra ou na obra original.
  const itensDaLista = useMemo((): ItemDoMenu[] => {
    if (escolhendo === null) return [];
    if (escolhendo === "original") return itensDaListaDeObras(referencias, [], {}, new Set([f.obras[0]?.referencia].filter(Boolean)), (r) => escolherOriginal(r));
    const indice = escolhendo;
    const outras = new Set(linhas.map((o, i) => (i === indice ? "" : o.referencia)).filter(Boolean));
    return itensDaListaDeObras(referencias, [], {}, outras, (r) => escolherObra(indice, r.id), aoCadastrar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escolhendo, referencias, f.obras, f.oQue, aoCadastrar]);

  const listaDeObras = (titulo: string): ReactNode => (
    <div className="cj-troca" ref={ancoraDaLista}>
      <p className="cj-apoio">{titulo}</p>
      <Menu
        rotulo="Obras"
        itens={itensDaLista}
        ancora={ancoraDaLista}
        aoFechar={voltarDaLista}
        busca={{ rotulo: "Buscar por autor ou título", dica: "Autor ou título" }}
        emPalco
      />
    </div>
  );

  const cartaoDaObra = (o: ObraNoFormulario, i: number) => {
    const ref = porId.get(o.referencia);
    const resumo = ref ? resumoDaReferencia(ref) : null;
    const expressoes = expressoesDaObra(o);
    const numero = linhas.length > 1 ? ` ${i + 1}` : "";
    const erroDoLocal = erroDe(`obras.${i}.rotulo`) ?? erroDe(`obras.${i}.valor`);
    if (escolhendo === i) return <li key={i} className="cj-obra">{listaDeObras(o.referencia ? "Trocar a obra" : "Escolha a obra")}</li>;
    const itensDoOnde: ItemDoMenu[] = (["pagina", "tempo", "outro"] as OndeNaObra[]).map((onde) => ({
      tipo: "item",
      id: onde,
      rotulo: onde === "pagina" ? "Página" : onde === "tempo" ? "Tempo do vídeo ou áudio" : "Outro (cap., local.…)",
      marcado: o.onde === onde,
      aoEscolher: () => {
        mudarObra(i, { onde });
        focar(onde === "outro" ? `citacao-rotulo-${i}` : `citacao-pagina-${i}`);
      },
    }));
    return (
      <li key={i} className="cj-obra">
        <div className="cj-obra__linha">
          <button
            type="button"
            className="citar-obra__nome cj-obra__nome"
            onClick={() => abrirLista(i)}
            data-dica="Trocar a obra"
            aria-label={resumo ? `Obra ${resumo.autores}, ${resumo.ano}. Trocar a obra` : o.referencia ? "Obra apagada. Escolher outra obra" : "Escolher a obra"}
          >
            {resumo ? (
              <span className="citar-obra__texto">
                <span className="citar-obra__autor">
                  <b>{resumo.autores}</b> ({resumo.ano})
                </span>
                <span className="citar-obra__titulo">{resumo.titulo}</span>
              </span>
            ) : o.referencia ? (
              <span className="citar-erro">Referência apagada. Escolha a obra de novo.</span>
            ) : (
              <span className="citar-obra__titulo">Escolha a obra</span>
            )}
            <Icone nome="abrir-lista" tamanho={18} />
          </button>
          <span className="cj-onde">
            <BotaoDeMenu texto={NOME_DO_ONDE[o.onde]} nome={`Onde na obra${numero}`} itens={itensDoOnde} />
            {o.onde === "outro" && (
              <span className="cj-onde__tipo">
                <CampoDeTexto id={`citacao-rotulo-${i}`} rotulo={`Tipo do localizador${numero}`} placeholder="cap." value={o.rotulo} autoComplete="off" aria-invalid={!!erroDe(`obras.${i}.rotulo`) || undefined} onChange={(v) => mudarObra(i, { rotulo: v })} />
              </span>
            )}
            <span className="cj-onde__campo">
              <CampoDeTexto
                id={`citacao-pagina-${i}`}
                rotulo={`${o.onde === "pagina" ? "Página" : o.onde === "tempo" ? "Tempo" : "Número do localizador"}${numero}`}
                placeholder={EXEMPLO_DO_ONDE[o.onde]}
                value={o.valor}
                autoComplete="off"
                disabled={citacaoEmNotas && expressoes.passim}
                aria-invalid={!!erroDe(`obras.${i}.valor`) || undefined}
                onChange={(v) => mudarObra(i, { valor: v })}
              />
            </span>
          </span>
          {f.oQue === "obra" && linhas.length > 1 && <BotaoDeIcone nome={`Tirar a obra${numero} da citação`} icone="fechar" altura={28} onClick={() => tirarObra(i)} />}
        </div>
        {erroDe(`obras.${i}`) && <span className="citar-erro cj-obra__erro">{erroDe(`obras.${i}`)}</span>}
        {erroDoLocal && <span className="citar-erro cj-obra__erro">{erroDoLocal}</span>}
        {citacaoEmNotas && (
          <span className="cj-expressoes" role="group" aria-label={`Expressões latinas${numero ? ` da obra${numero}` : ""}`}>
            {EXPRESSOES.map((x) => {
              const ligada = expressoes[x.id];
              const semPagina = x.id === "etseq" && !ligada && !podeLigarOEtSeq(o);
              return (
                <button
                  key={x.id}
                  type="button"
                  className="cj-expressao"
                  aria-pressed={ligada}
                  disabled={semPagina}
                  data-dica={semPagina ? "Escreva a página primeiro" : x.id === "passim" ? "No lugar da página" : x.id === "cf" ? "Antes da obra" : "Depois da página"}
                  onClick={() => alternarExpressao(i, x.id)}
                >
                  <i>{x.rotulo}</i>
                </button>
              );
            })}
          </span>
        )}
        {detalhes.has(i) ? (
          <div className="cj-obra__detalhe">
            <div className="cj-dois">
              <label className="cj-campo">
                <span className="cj-campo__nome">Texto antes</span>
                <CampoDeTexto id={`citacao-antes-${i}`} rotulo={`Texto antes da obra${numero}`} placeholder="cf." value={o.antes} autoComplete="off" onChange={(v) => mudarObra(i, { antes: v })} />
              </label>
              <label className="cj-campo">
                <span className="cj-campo__nome">Texto depois</span>
                <CampoDeTexto id={`citacao-depois-${i}`} rotulo={`Texto depois da obra${numero}`} placeholder="grifos no original" value={o.depois} autoComplete="off" onChange={(v) => mudarObra(i, { depois: v })} />
              </label>
            </div>
            <div className="cj-interruptores">
              <Interruptor ligado={o.grifo} aoMudar={(v) => mudarObra(i, { grifo: v })}>
                Grifo nosso
              </Interruptor>
              <Interruptor ligado={o.traducao} aoMudar={(v) => mudarObra(i, { traducao: v })}>
                Tradução nossa
              </Interruptor>
            </div>
          </div>
        ) : (
          <span className="cj-obra__abrir">
            <Botao
              variante="quieto"
              altura={24}
              icone="novo"
              onClick={() => {
                setDetalhes((atuais) => new Set(atuais).add(i));
                focar(`citacao-antes-${i}`);
              }}
            >
              Texto antes ou depois, grifo, tradução
            </Botao>
          </span>
        )}
      </li>
    );
  };

  const tituloDasObras = f.oQue === "apud" ? "Obra que você leu" : linhas.length > 1 ? "Obras" : "Obra";
  const focoInicial = f.oQue === "fala" ? "#citacao-fala" : escolhendo !== null ? ".cj-troca input" : "#citacao-pagina-0";

  return (
    <Janela
      titulo={editando ? "Editar citação" : "Citar"}
      aoFechar={aoFechar}
      largura={560}
      focoInicial={focoInicial}
      frase={
        editando ? (
          <span className="cj-remover">
            <Botao variante="quieto-perigoso" altura={36} onClick={aoRemover}>
              Remover citação
            </Botao>
          </span>
        ) : undefined
      }
      acoes={
        <>
          {estado.origem === "arroba" && (
            <Botao variante="quieto" altura={36} onClick={aoEscreverArroba} data-dica="Escreve o sinal @ no texto, sem citar">
              Escrever só o @
            </Botao>
          )}
          <Botao altura={36} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" altura={36} type="submit" form="formulario-da-citacao">
            {editando ? "Salvar citação" : "Inserir citação"}
          </Botao>
        </>
      }
    >
      <form
        id="formulario-da-citacao"
        className="cj"
        onSubmit={(ev) => {
          ev.preventDefault();
          confirmar();
        }}
      >
        <section className="cj-secao">
          <h3 className="cj-rotulo">Fonte</h3>
          <div className="cj-cheia">
            <EscolhaEntrePoucas
              rotulo="Fonte"
              valor={f.oQue}
              aoMudar={(oQue) => {
                mudar({ oQue });
                setEscolhendo(null);
                if (oQue === "fala") focar("citacao-fala");
              }}
              opcoes={[
                { valor: "obra", rotulo: "Obra" },
                { valor: "apud", rotulo: "Citação de citação" },
                { valor: "fala", rotulo: "Entrevista ou conversa" },
              ]}
            />
          </div>
        </section>

        {f.oQue === "fala" && (
          <section className="cj-secao">
            <h3 className="cj-rotulo">Quem fala</h3>
            <CampoDeTexto id="citacao-fala" rotulo="Quem fala" placeholder="Participante A" value={f.fala} autoComplete="off" aria-invalid={!!erroDe("fala") || undefined} onChange={(v) => mudar({ fala: v })} />
            {erroDe("fala") && <span className="citar-erro">{erroDe("fala")}</span>}
            <p className="cj-apoio">Não entra na lista de referências.</p>
          </section>
        )}

        {usaObras && (
          <section className="cj-secao">
            <h3 className="cj-rotulo">{tituloDasObras}</h3>
            {referencias.length === 0 ? (
              <div className="cj-vazio">
                <p className="cj-apoio">Você ainda não cadastrou nenhuma obra.</p>
                {aoCadastrar && (
                  <Botao variante="quieto" altura={28} icone="novo" onClick={aoCadastrar}>
                    Cadastrar uma obra
                  </Botao>
                )}
              </div>
            ) : (
              <ul className="cj-obras">{linhas.map(cartaoDaObra)}</ul>
            )}
            {f.oQue === "obra" && referencias.length > 0 && escolhendo === null && (
              <span className="cj-outra">
                <Botao variante="quieto" altura={28} icone="novo" onClick={maisUmaObra}>
                  Outra obra
                </Botao>
              </span>
            )}
          </section>
        )}

        {f.oQue === "apud" && (
          <section className="cj-secao">
            <h3 className="cj-rotulo">Citada por ela</h3>
            {escolhendo === "original" ? (
              listaDeObras("Escolha a obra original")
            ) : f.referenciaOriginal ? (
              // A original é uma obra cadastrada (5d-2): a chamada sai na forma do modelo, e o texto fica guardado.
              <div className="cj-original">
                {originalCadastrada ? (
                  <span className="citar-obra__texto cj-original__obra">
                    <span className="citar-obra__autor">
                      <b>{resumoDaReferencia(originalCadastrada).autores}</b> ({resumoDaReferencia(originalCadastrada).ano})
                    </span>
                    <span className="citar-obra__titulo">{resumoDaReferencia(originalCadastrada).titulo}</span>
                  </span>
                ) : (
                  <span className="citar-erro cj-original__obra">Referência apagada. Vale o texto “{f.original}”; escolha a obra de novo, se quiser.</span>
                )}
                <Botao id="citacao-original" variante="quieto" altura={28} onClick={() => abrirLista("original")}>
                  Trocar
                </Botao>
                <Botao variante="quieto" altura={28} onClick={() => mudar({ referenciaOriginal: undefined })}>
                  Voltar ao texto
                </Botao>
              </div>
            ) : (
              <div className="cj-original">
                <span className="cj-original__campo">
                  <CampoDeTexto id="citacao-original" rotulo="Obra original (a que você não leu)" placeholder="Freud, 1915" value={f.original} autoComplete="off" aria-invalid={!!erroDe("original") || undefined} onChange={(v) => mudar({ original: v })} />
                </span>
                {referencias.length > 1 && (
                  <Botao variante="quieto" altura={32} onClick={() => abrirLista("original")}>
                    Escolher da lista…
                  </Botao>
                )}
              </div>
            )}
            {erroDe("original") && <span className="citar-erro">{erroDe("original")}</span>}
            <p className="cj-apoio">Só a obra que você leu entra nas referências.</p>
          </section>
        )}

        {usaObras && (
          <section className="cj-secao">
            <div className="cj-linha">
              <h3 className="cj-rotulo">Citação</h3>
              <EscolhaEntrePoucas
                rotulo="Citação"
                valor={f.direta ? "direta" : "indireta"}
                aoMudar={(v) => mudar({ direta: v === "direta" })}
                opcoes={[
                  { valor: "indireta", rotulo: "Indireta" },
                  { valor: "direta", rotulo: "Direta" },
                ]}
              />
            </div>
          </section>
        )}

        {f.oQue === "obra" && linhas.length === 1 && obraEscolhida && (
          <section className="cj-secao cj-autor">
            <FormasDoAutor
              id="citacao-formas"
              rotulo="Autor no texto"
              citacao={citacaoDaObra}
              obra={porId.get(obraEscolhida)}
              atual={formaDoFormulario}
              previa={previa}
              aoEscolher={(forma: FormaNoTexto) => mudar(forma === "parenteses" ? { autorNoTexto: false, autor: undefined } : { autorNoTexto: true, autor: forma === "sobrenome" ? undefined : forma })}
            />
          </section>
        )}

        <div className="cj-norma" aria-live="polite">
          <div className="cj-norma__linha">
            <span className="cj-norma__rotulo">Na norma</span>
            {!f.aMao && automaticoAgora && (
              <Botao variante="quieto" altura={24} onClick={escreverAMao}>
                Escrever à mão…
              </Botao>
            )}
          </div>
          {resultado ? (
            <>
              <span className="cj-norma__texto">
                <PedacosDaCitacao pedacos={chamadaComANota(resultado, referenciaDaNota)} />
              </span>
              {resultado.automatica && (
                <span className="cj-apoio">
                  Automático: <PedacosDaCitacao pedacos={resultado.automatica} />
                </span>
              )}
            </>
          ) : (
            <span className="cj-apoio">{f.oQue === "fala" ? "Escreva quem fala para ver como fica." : "Escolha a obra para ver como fica na norma."}</span>
          )}
        </div>

        {/* O aviso do que falta fica fora da caixa: o vermelho sobre o fundo dela não chega a 4,5:1. */}
        {resultado?.avisos.map((a, i) => (
          <p key={i} className="cj-aviso">
            Atenção: {a.mensagem}
          </p>
        ))}

        {f.aMao && (
          <section className="cj-secao">
            <div className="cj-linha">
              <h3 className="cj-rotulo">Escrito à mão</h3>
              <Botao variante="quieto" altura={24} onClick={voltarAoAutomatico}>
                Voltar ao automático
              </Botao>
            </div>
            <CampoDeTexto id="citacao-a-mao" rotulo="Texto da citação" value={textoMao} autoComplete="off" onChange={mudarTextoAMao} />
            <p className="cj-apoio">Vale no lugar do que o programa monta e não acompanha as mudanças da obra. Itálico: *assim*.</p>
          </section>
        )}

        {erros.some((e) => e.campo === "") && <p className="citar-erro">{erros.find((e) => e.campo === "")?.mensagem}</p>}
      </form>
    </Janela>
  );
}
