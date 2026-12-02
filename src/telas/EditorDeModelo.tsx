// O Editor de modelo (4b-6a, decisão 2): a pessoa abre um modelo pela galeria
// (⋯ › Editar o modelo) e muda as regras dele vendo um documento de exemplo.
//
// A tela é a do trabalho (TelaDoTrabalho, com `edicao`): o texto de exemplo,
// a Abertura, o ⚙ de cada bloco, o painel das regras à direita e a Prévia no
// lugar dele, pelo ícone (escolha do Francisco, 01/12/2026: a disposição A).
// Aqui ficam o cabeçalho, o índice dos 7 módulos (com a busca e "só o que
// mudou") e o salvar: "Salvar modelo" grava uma revisão nova (os trabalhos que
// usam o modelo recebem o aviso "o modelo mudou"). Um modelo do Apud não muda:
// as mudanças viram um modelo da pessoa ("Salvar como modelo novo…").

import { useEffect, useMemo, useRef, useState } from "react";
import type { Trabalho } from "../arquivos/formato";
import { ehCodigoDaPessoa, modeloAPartirDe, novaRevisao, novoCodigoDeModelo, renomearModelo } from "../modelos/arquivo-de-modelo";
import type { ModeloDaPessoa } from "../modelos/da-pessoa";
import { mudancasNaoSalvas, mudarNoModelo } from "../modelos/editar";
import { nomeDaCopia, nomeComVersao, problemaDoNome } from "../modelos/galeria";
import { porCimaDe } from "../modelos/herdar";
import type { Modelo, ModeloResolvido, ReferenciaAModelo } from "../modelos/tipos";
import { AbelhaDaEspera, Simbolo } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { Icone } from "../editor/icones";
import type { Escrita } from "../editor/janelinha";
import TelaDoTrabalho, { type EdicaoNaTela } from "./TelaDoTrabalho";
import { lojaDeModelos, useModelos, type ModelosDisponiveis } from "./modelos-disponiveis";
import { JanelaDoNome } from "./JanelasDosModelos";
import Janela from "./Janela";
import { buscarRegras, documentoDeExemplo, elementosAlterados, MODULOS, nomeNoIndice } from "./editor-de-modelo";
import type { EscolhaDeTema } from "../tema/tema";

/** O modelo que a galeria mandou abrir: um do Apud (as mudanças viram um modelo novo) ou um da pessoa. */
export type ModeloParaEditar = { doApud: ModeloResolvido } | { daPessoa: ModeloDaPessoa };

interface Props {
  alvo: ModeloParaEditar;
  aoVoltar: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
}

/** O modelo de uma referência ("herda de", "citações de"), entre os do Apud e os da pessoa. */
function modeloDaReferencia(ref: ReferenciaAModelo | undefined, modelos: ModelosDisponiveis): ModeloResolvido | undefined {
  if (!ref) return undefined;
  if (ref.id && ehCodigoDaPessoa(ref.id)) return modelos.daPessoa.find((m) => m.modelo?.identificacao.id === ref.id)?.resolvido;
  return modelos.doApud.find((m) => m.identificacao.id === ref.id || m.identificacao.nome === ref.nome);
}

/** O que a tela edita: o modelo (o da pessoa, ou a cópia de um do Apud), o de cima e a peça das citações. */
interface Edicao {
  salvo: Modelo;
  deCima: ModeloResolvido;
  peca?: ModeloResolvido;
  /** O arquivo do modelo da pessoa; sem ele, é a cópia de um modelo do Apud, ainda não gravada. */
  daPessoa?: ModeloDaPessoa;
}

function edicaoInicial(alvo: ModeloParaEditar, modelos: ModelosDisponiveis): Edicao | string {
  if ("doApud" in alvo) {
    const existentes = [...modelos.doApud.map((m) => m.identificacao.nome), ...modelos.daPessoa.flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []))];
    // A cópia tem outro nome: os valores dela dizem que vêm dela, e não da ABNT (é assim que o "Alterado" se acende).
    return { salvo: modeloAPartirDe(alvo.doApud, nomeDaCopia(alvo.doApud.identificacao.nome, existentes)), deCima: alvo.doApud };
  }
  const m = alvo.daPessoa;
  if (!m.modelo || !m.resolvido) return "este modelo tem um problema e não pode ser aberto. Veja o cartão dele na galeria.";
  const deCima = modeloDaReferencia(m.modelo.identificacao.herdaDe, modelos);
  if (!deCima) return `não achei o modelo de onde ${m.modelo.identificacao.nome} vem (${m.modelo.identificacao.herdaDe?.nome ?? "nenhum"}).`;
  const peca = m.modelo.identificacao.citacoesDe ? modeloDaReferencia(m.modelo.identificacao.citacoesDe, modelos) : undefined;
  return { salvo: m.modelo, deCima, ...(peca ? { peca } : {}), daPessoa: m };
}

export default function EditorDeModelo(p: Props) {
  const modelos = useModelos();
  // Os modelos costumam já estar lidos (a galeria leu); se a leitura demorar, a abelha pequena espera junto (0d-6).
  const espera = useEspera(!modelos);
  if (!modelos || espera.visivel)
    return (
      <div className="tela tela-do-editor-de-modelo">
        <p className="vazio em-abrindo">
          {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
          Abrindo o modelo{espera.visivel ? "" : "…"}
        </p>
      </div>
    );
  return <EditorComModelos {...p} modelos={modelos} />;
}

function EditorComModelos({ alvo, aoVoltar, temaEscolhido, aoEscolherTema, modelos }: Props & { modelos: ModelosDisponiveis }) {
  const [edicao, setEdicao] = useState<Edicao | string>(() => edicaoInicial(alvo, modelos));
  if (typeof edicao === "string") {
    return (
      <div className="tela tela-do-editor-de-modelo">
        <div className="faixa-erro" role="alert">
          <span>Não consegui abrir o Editor de modelo: {edicao}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={aoVoltar}>
            Voltar aos modelos
          </button>
        </div>
      </div>
    );
  }
  return <EditorAberto edicao={edicao} aoGravar={setEdicao} aoVoltar={aoVoltar} temaEscolhido={temaEscolhido} aoEscolherTema={aoEscolherTema} modelos={modelos} />;
}

function EditorAberto({
  edicao,
  aoGravar,
  aoVoltar,
  temaEscolhido,
  aoEscolherTema,
  modelos,
}: {
  edicao: Edicao;
  aoGravar: (e: Edicao) => void;
  aoVoltar: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  modelos: ModelosDisponiveis;
}) {
  const { deCima, peca, daPessoa } = edicao;
  const [atual, setAtual] = useState<Modelo>(edicao.salvo);
  const atualAgora = useRef(atual);
  atualAgora.current = atual;
  // O modelo salvo mudou (gravou, ou abriu outro): a tela recomeça dele.
  useEffect(() => setAtual(edicao.salvo), [edicao.salvo]);
  const somar = (m: Modelo) => porCimaDe(deCima, peca ? { ...m, pecaDasCitacoes: peca } : m);
  const resolvido = useMemo(() => somar(atual), [atual]); // eslint-disable-line react-hooks/exhaustive-deps
  const naoSalvas = useMemo(() => mudancasNaoSalvas(edicao.salvo, atual), [edicao.salvo, atual]);
  const doApud = !daPessoa;
  const nome = atual.identificacao.nome;
  const nomeDeCima = nomeComVersao(deCima.identificacao);

  // O documento de exemplo: feito uma vez, com o modelo de quando o editor abriu (a Abertura que ele põe num TCC).
  const trabalho = useMemo<Trabalho>(() => {
    const agora = new Date().toISOString();
    return { nome: "Documento de exemplo", modelo: resolvido, ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: documentoDeExemplo(resolvido) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [janela, setJanela] = useState<"salvar" | "sair" | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const mudar = (elemento: string, escrita: Escrita): ReturnType<EdicaoNaTela["mudar"]> => {
    const r = mudarNoModelo(deCima, atualAgora.current, elemento, escrita);
    if (!r.ok) return r;
    try {
      const somado = somar(r.modelo);
      atualAgora.current = r.modelo;
      setAtual(r.modelo);
      setAviso(null);
      return { ok: true, avisos: r.avisos, modelo: somado };
    } catch (e) {
      return { ok: false, erro: (e as Error).message };
    }
  };

  /** Grava o modelo da pessoa numa revisão nova, ou a cópia de um modelo do Apud como um modelo novo. */
  const gravar = async (texto: string) => {
    const loja = lojaDeModelos();
    const { pecaDasCitacoes: _p, ...semPeca } = atualAgora.current;
    if (daPessoa) {
      const novo = novaRevisao(semPeca, texto || "Mudado no Editor de modelo.");
      const gravado = await loja.salvarRevisao(daPessoa, novo);
      aoGravar({ ...edicao, salvo: gravado.modelo!, daPessoa: gravado });
      setAviso(`Modelo salvo (revisão ${novo.identificacao.revisao}). Os trabalhos que usam ${novo.identificacao.nome} vão mostrar o que mudou, para cada um decidir.`);
    } else {
      const novo = { ...renomearModelo(semPeca, texto), identificacao: { ...renomearModelo(semPeca, texto).identificacao, id: novoCodigoDeModelo() } };
      const gravado = await loja.criar(novo);
      aoGravar({ ...edicao, salvo: gravado.modelo!, daPessoa: gravado });
      setAviso(`O modelo “${texto}” foi criado em Seus modelos. Daqui em diante, “Salvar modelo” grava nele.`);
    }
    setJanela(null);
  };

  const sair = () => (naoSalvas.length ? setJanela("sair") : aoVoltar());

  const cabecalho = (
    <header className="cab cab-do-editor-de-modelo" data-tauri-drag-region>
      <button type="button" className="cab-simbolo mk-gatilho" onClick={sair} aria-label="Voltar para os modelos" title="Voltar para os modelos">
        <Simbolo altura={34} titulo="" />
      </button>
      <div className="cab-andar1" data-tauri-drag-region>
        <div className="em-titulo">
          <h1>
            {doApud ? `Modelo: ${nomeComVersao(deCima.identificacao)}` : `Modelo: ${nome}`}
            <span className="em-selo">Editando</span>
          </h1>
          <p className="dica">
            {doApud ? `Os modelos do Apud não mudam: suas mudanças viram um modelo seu, feito a partir de ${nomeDeCima}.` : `Vem de ${nomeDeCima} · revisão ${edicao.salvo.identificacao.revisao}`}
            {" · "}
            {naoSalvas.length ? `${naoSalvas.length === 1 ? "1 mudança ainda não salva" : `${naoSalvas.length} mudanças ainda não salvas`}` : "nada por salvar"}
          </p>
        </div>
        <span style={{ flex: 1, alignSelf: "stretch" }} data-tauri-drag-region />
        <button type="button" className="btn" disabled={!naoSalvas.length} onClick={() => setAtual(edicao.salvo)} title="Desfaz as mudanças desde a última vez que o modelo foi salvo">
          Descartar
        </button>
        <button type="button" className="btn primario" disabled={!naoSalvas.length} onClick={() => setJanela("salvar")}>
          {doApud ? "Salvar como modelo novo…" : "Salvar modelo"}
        </button>
      </div>
      {aviso && (
        <div className="faixa-ok em-aviso" role="status">
          <span>{aviso}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setAviso(null)}>
            Fechar aviso
          </button>
        </div>
      )}
    </header>
  );

  const alterados = useMemo(() => elementosAlterados(deCima, resolvido), [deCima, resolvido]);

  const contexto = useMemo(() => ({ nome, nomeDeCima }), [nome, nomeDeCima]);
  const naTela: EdicaoNaTela = {
    contexto,
    deCima,
    modelo: resolvido,
    mudar,
    cabecalho,
    indice: (abrir, atualNoPainel) => <IndiceDoModelo deCima={deCima} modelo={resolvido} alterados={alterados} atual={atualNoPainel} aoAbrir={abrir} nomeDeCima={nomeDeCima} />,
  };

  const nomesDoApud = modelos.doApud.map((m) => m.identificacao.nome);
  const nomesDaPessoa = modelos.daPessoa.flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []));

  return (
    <>
      <TelaDoTrabalho arquivo="Documento de exemplo do Editor de modelo.apud" trabalho={trabalho} aoVoltar={aoVoltar} temaEscolhido={temaEscolhido} aoEscolherTema={aoEscolherTema} edicao={naTela} />
      {janela === "salvar" &&
        (doApud ? (
          <JanelaDoNome
            titulo="Salvar como modelo novo"
            explicacao={`O modelo novo vem de ${nomeDeCima}, com as ${naoSalvas.length === 1 ? "mudança" : `${naoSalvas.length} mudanças`} que você fez. Fica em Seus modelos, para usar nos trabalhos.`}
            inicial={nome}
            problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
            botao="Salvar o modelo"
            aoCancelar={() => setJanela(null)}
            aoConfirmar={gravar}
          />
        ) : (
          <JanelaDoNome
            titulo={`Salvar ${nome}`}
            explicacao={
              <>
                Sobe para a revisão {edicao.salvo.identificacao.revisao + 1}. Os trabalhos que usam este modelo vão mostrar o aviso “o modelo mudou”, e cada um decide o que aceita. Escreva, se quiser, o que mudou: aparece nesse aviso.
              </>
            }
            inicial={resumoDasMudancas(naoSalvas, nomeDeCima)}
            rotuloDoCampo="O que mudou (opcional)"
            problema={() => undefined}
            botao="Salvar modelo"
            aoCancelar={() => setJanela(null)}
            aoConfirmar={gravar}
          />
        ))}
      {janela === "sair" && (
        <Janela idDoTitulo="titulo-sair-do-editor" titulo="Sair sem salvar?" aoFechar={() => setJanela(null)} classe="janela-do-nome" focoInicial="button.primario">
          <p className="dica-form">
            {naoSalvas.length === 1 ? "Uma mudança ainda não foi salva no modelo. Se sair agora, ela se perde." : `${naoSalvas.length} mudanças ainda não foram salvas no modelo. Se sair agora, elas se perdem.`}
          </p>
          <div className="troca-botoes">
            <button type="button" className="btn" onClick={aoVoltar}>
              Sair sem salvar
            </button>
            <button type="button" className="btn primario" onClick={() => setJanela("salvar")}>
              Salvar…
            </button>
          </div>
        </Janela>
      )}
    </>
  );
}

/** A nota da revisão, de início: as mudanças em palavras ("Citação longa › recuo à esquerda: 2 cm"). */
function resumoDasMudancas(m: ReturnType<typeof mudancasNaoSalvas>, nomeDeCima: string): string {
  const partes = m.map((d) => `${nomeNoIndice(d.elemento)} › ${d.propriedade}: ${d.depois ?? `volta ao da ${nomeDeCima}`}`);
  const texto = partes.join("; ");
  return texto.length > 110 ? `${partes.length} regras mudadas no Editor de modelo.` : texto;
}

// ---------------------------------------------------------------------------
// O índice

function IndiceDoModelo({
  deCima,
  modelo,
  alterados,
  atual,
  aoAbrir,
  nomeDeCima,
}: {
  deCima: ModeloResolvido;
  modelo: ModeloResolvido;
  alterados: Set<string>;
  atual: string | null;
  aoAbrir: (elemento: string, linha?: string) => void;
  nomeDeCima: string;
}) {
  const [busca, setBusca] = useState("");
  const [soMudou, setSoMudou] = useState(false);
  const achados = useMemo(() => buscarRegras(deCima, modelo, busca), [deCima, modelo, busca]);
  const cadeia = modelo.cadeia.map((c) => c.nome);
  return (
    <nav className="em-indice" aria-label="Índice do modelo">
      <label className="em-busca">
        <Icone nome="lupa" tamanho={15} />
        <span className="oculto">Procurar regra</span>
        <input
          type="search"
          value={busca}
          placeholder="Procurar regra (ex.: recuo)"
          onChange={(e) => setBusca(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && busca) {
              e.stopPropagation();
              setBusca("");
            }
          }}
        />
      </label>
      {busca.trim() ? (
        <div className="em-achados" role="list" aria-label="Regras achadas">
          <p className="em-contagem">{achados.length ? (achados.length === 1 ? "1 regra" : `${achados.length} regras`) : "Nenhuma regra com essas palavras."}</p>
          {achados.map((a) => (
            <button key={`${a.elemento}/${a.linha ?? ""}`} type="button" role="listitem" className={`em-item em-achado ${atual === a.elemento ? "on" : ""}`} onClick={() => aoAbrir(a.elemento, a.linha)}>
              <span>{a.rotulo}</span>
              <span className="em-onde">{a.onde}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <button type="button" role="switch" aria-checked={soMudou} className={`janelinha-chave em-so-mudou ${soMudou ? "on" : ""}`} onClick={() => setSoMudou((v) => !v)}>
            <span>Só o que mudou</span>
            <span className="janelinha-tg" aria-hidden="true" />
          </button>
          <p className="em-cadeia" title="De onde o modelo vem: cada um muda só o que precisa do de cima.">
            {cadeia.slice(0, -1).join(" › ")} › <b>este modelo</b>
          </p>
          {soMudou && alterados.size === 0 && <p className="dica em-vazio">Nada mudou ainda: este modelo segue {nomeDeCima} em tudo.</p>}
          {MODULOS.map((m) => {
            const itens = soMudou ? m.itens.filter((i) => alterados.has(i.elemento)) : m.itens;
            if (soMudou && !itens.length) return null;
            const quantos = m.itens.filter((i) => alterados.has(i.elemento)).length;
            return (
              <section key={m.letra} className="em-modulo" aria-label={`${m.letra} · ${m.nome}`}>
                <h3>
                  <span>
                    {m.letra} · {m.nome}
                  </span>
                  {quantos > 0 && <span className="em-numero" title={`${quantos} ${quantos === 1 ? "elemento mudado" : "elementos mudados"}`}>{quantos}</span>}
                </h3>
                {itens.map((i) => (
                  <button key={i.elemento} type="button" className={`em-item ${atual === i.elemento ? "on" : ""}`} aria-current={atual === i.elemento ? "true" : undefined} onClick={() => aoAbrir(i.elemento)}>
                    <span>{i.nome}</span>
                    {alterados.has(i.elemento) && <span className="em-ponto" aria-label="alterado" title="Alterado neste modelo" />}
                  </button>
                ))}
                {m.depois && !soMudou && <p className="em-depois">{m.depois}</p>}
              </section>
            );
          })}
        </>
      )}
    </nav>
  );
}
