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
import { comEstiloDeCima, mudancasNaoSalvas, mudarNoModelo } from "../modelos/editar";
import { nomeDaCopia, nomeParaAPessoa, problemaDoNome, tituloDoEstiloImportado } from "../modelos/galeria";
import { comDadosDaInstituicao, comEstiloImportado } from "../modelos/arquivo-de-modelo";
import type { DadosDaInstituicao } from "../modelos/tipos";
import type { Imagem } from "../documento/modelo";
import { enderecoDaImagem, escolherArquivo, ImagemRecusada, lerFichaDoArquivo, lerImagemDoArquivo, TIPOS_ACEITOS, TIPOS_DA_FICHA } from "../editor/imagens";
import { valorEfetivo } from "../modelos/herdar";
import { estilosEmbutidos, modeloEmbutidoSeHouver } from "../modelos/embutidos";
import { origemDasCitacoes } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
import { comoCitarNoEditor, grupoDasNotasNoEditor, linhasDaParte, modeloComComoCitar } from "../referencias/como-citar";
import { EscolhaDoEstilo } from "./EscolhaDoEstilo";
import { catalogoDoApud } from "../citacoes/catalogo-no-programa";
import type { EstiloEscolhido } from "./estilo-da-revista";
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
import TabelaDoIdioma from "./TabelaDoIdioma";
import { ehTabelaDeIdioma } from "./idiomas-do-modelo";
import { alvoDoElemento, buscarRegras, documentoDeExemplo, elementosAlterados, MODULOS, nomeNoIndice, PARTES_SO_DO_MOTOR_DO_APUD } from "./editor-de-modelo";
import type { EscolhaDeTema } from "../tema/tema";

/** O modelo que a galeria mandou abrir: um do Apud (as mudanças viram um modelo novo) ou um da pessoa. */
export type ModeloParaEditar = { doApud: ModeloResolvido } | { daPessoa: ModeloDaPessoa };

interface Props {
  alvo: ModeloParaEditar;
  aoVoltar: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
}

/**
 * O modelo de uma referência ("herda de", "citações de"), entre os do Apud e os
 * da pessoa. O Em branco não está entre os do Apud que se usam num trabalho
 * (modelosDoApud), mas um modelo da pessoa pode vir dele (achado pelo
 * Francisco, 03/12/2026: o modelo feito do Em branco não abria no editor).
 */
export function modeloDaReferencia(ref: ReferenciaAModelo | undefined, modelos: ModelosDisponiveis): ModeloResolvido | undefined {
  if (!ref) return undefined;
  if (ref.id && ehCodigoDaPessoa(ref.id)) return modelos.daPessoa.find((m) => m.modelo?.identificacao.id === ref.id)?.resolvido;
  return modelos.doApud.find((m) => m.identificacao.id === ref.id || m.identificacao.nome === ref.nome) ?? modeloEmbutidoSeHouver(ref.nome);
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
  const nomeDeCima = nomeParaAPessoa(deCima.identificacao);

  // O documento de exemplo: feito uma vez, com o modelo de quando o editor abriu (a Abertura que ele põe num TCC).
  const trabalho = useMemo<Trabalho>(() => {
    const agora = new Date().toISOString();
    return { nome: "Documento de exemplo", modelo: resolvido, ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: documentoDeExemplo(resolvido) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [janela, setJanela] = useState<"salvar" | "sair" | "estilo" | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Sobe a cada "Descartar" e "Salvar": o Ctrl+Z das regras recomeça dali (R6k-2).
  const [marco, setMarco] = useState(0);
  /** O Ctrl+Z (R6k-2) devolve o modelo de antes. */
  const porModelo = (m: Modelo): ModeloResolvido => {
    atualAgora.current = m;
    setAtual(m);
    return somar(m);
  };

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

  /** "Descartar" e "Salvar": a tela recomeça do modelo salvo, e o Ctrl+Z não volta às regras de antes (R6k-2). */
  const recomecar = (m: Modelo) => {
    atualAgora.current = m;
    setAtual(m);
    setMarco((n) => n + 1);
  };

  /** Grava o modelo da pessoa numa revisão nova, ou a cópia de um modelo do Apud como um modelo novo. */
  const gravar = async (texto: string) => {
    const loja = lojaDeModelos();
    const { pecaDasCitacoes: _p, ...semPeca } = atualAgora.current;
    if (daPessoa) {
      const novo = novaRevisao(semPeca, texto || "Mudado no Editor de modelo.");
      const gravado = await loja.salvarRevisao(daPessoa, novo);
      recomecar(gravado.modelo!);
      aoGravar({ ...edicao, salvo: gravado.modelo!, daPessoa: gravado });
      setAviso(`Modelo salvo (revisão ${novo.identificacao.revisao}). Os trabalhos que usam ${novo.identificacao.nome} vão mostrar o que mudou, para cada um decidir.`);
    } else {
      const novo = { ...renomearModelo(semPeca, texto), identificacao: { ...renomearModelo(semPeca, texto).identificacao, id: novoCodigoDeModelo() } };
      const gravado = await loja.criar(novo);
      recomecar(gravado.modelo!);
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
            {doApud ? `Modelo: ${nomeParaAPessoa(deCima.identificacao)}` : `Modelo: ${nome}`}
            <span className="em-selo">Editando</span>
          </h1>
          <p className="dica">
            {doApud ? `Os modelos do Apud não mudam: suas mudanças viram um modelo seu, feito a partir de ${nomeDeCima}.` : `Vem de ${nomeDeCima} · revisão ${edicao.salvo.identificacao.revisao}`}
            {" · "}
            {naoSalvas.length ? `${naoSalvas.length === 1 ? "1 mudança ainda não salva" : `${naoSalvas.length} mudanças ainda não salvas`}` : "nada por salvar"}
          </p>
        </div>
        <span style={{ flex: 1, alignSelf: "stretch" }} data-tauri-drag-region />
        <button type="button" className="btn" disabled={!naoSalvas.length} onClick={() => recomecar(edicao.salvo)} title="Desfaz as mudanças desde a última vez que o modelo foi salvo">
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

  const alterados = useMemo(() => {
    const a = elementosAlterados(deCima, resolvido);
    if (atual.dadosDaInstituicao) a.add("b-instituicao");
    if (atual.dadosDaInstituicao?.imagemDeFundo) a.add("a-fundo");
    return a;
  }, [deCima, resolvido, atual.dadosDaInstituicao]);

  /** Os dados da instituição que este modelo escreve (4b-6c): um campo vazio volta a seguir o modelo de cima. */
  const mudarDados = (novos: DadosDaInstituicao) => {
    const novo = comDadosDaInstituicao(atualAgora.current, novos);
    atualAgora.current = novo;
    setAtual(novo);
  };
  const trocarLogo = (logo: Imagem | null) => {
    const { logo: _antiga, ...resto } = atualAgora.current.dadosDaInstituicao ?? {};
    mudarDados(logo ? { ...resto, logo } : resto);
  };
  // 3n-1a: a imagem de fundo (o papel timbrado, a moldura), como a logo.
  const trocarFundo = (imagemDeFundo: Imagem | null) => {
    const { imagemDeFundo: _antiga, ...resto } = atualAgora.current.dadosDaInstituicao ?? {};
    mudarDados(imagemDeFundo ? { ...resto, imagemDeFundo } : resto);
  };

  /** Escolher a imagem de fundo: se o modelo ainda não a punha em página nenhuma, ela passa a sair em todas (3n-4b). */
  const escolherFundo = (imagem: Imagem | null) => {
    trocarFundo(imagem);
    if (imagem && valorEfetivo(somar(atualAgora.current), "pagina", "imagem de fundo")?.texto === "em nenhuma página") {
      mudar("pagina", [["imagem de fundo", "todas as páginas"]]);
    }
  };

  // O estilo das referências (4b-6b): o do modelo de cima, ou o de uma revista que este modelo escreve.
  const estiloProprio = atual.diferencas.get("citacoes")?.has("estilo csl") ?? false;
  const doEstiloImportado = origemDasCitacoes(perfilDeCitacoes(resolvido)) === "estilo";
  const nomeDoEstilo = tituloDoEstiloImportado(resolvido) ?? (valorEfetivo(resolvido, "citacoes", "estilo csl")?.texto ?? "").replace(/\.csl$/, "").toUpperCase();

  /** Troca o estilo: o de uma revista (escolhido no catálogo ou num .csl) ou, com null, o do modelo de cima. */
  const trocarEstilo = (escolhido: EstiloEscolhido | null) => {
    const novo = escolhido ? comEstiloImportado(atualAgora.current, escolhido.estilo) : comEstiloDeCima(atualAgora.current);
    try {
      somar(novo);
    } catch (e) {
      throw new Error(`Não consegui usar esse estilo: ${(e as Error).message}`);
    }
    atualAgora.current = novo;
    setAtual(novo);
    setJanela(null);
  };

  /** "Como citar" (14b-2): o sistema e o estilo pronto, as duas regras juntas. */
  const comoCitar = comoCitarNoEditor(peca ?? deCima, resolvido);
  const escolherComoCitar = (id: string) => {
    if (!comoCitar) return;
    const r = modeloComComoCitar(deCima, atualAgora.current, comoCitar, id, estilosEmbutidos());
    if (!r.ok) return setAviso(`Não consegui usar essa forma de citar: ${r.erro}`);
    try {
      somar(r.modelo);
    } catch (e) {
      return setAviso(`Não consegui usar essa forma de citar: ${(e as Error).message}`);
    }
    atualAgora.current = r.modelo;
    setAtual(r.modelo);
    setAviso(null);
  };

  /** O que o painel mostra para um item do índice: as regras da parte e, antes delas, o estilo ou a nota do estilo importado. */
  const alvoDoItem = (id: string, linha?: string) => {
    const alvo = alvoDoElemento(id, linha);
    if (id === "d-sistema" && comoCitar) {
      // A regra "sistema de chamada" é a escolha de "Como citar"; a forma do número só vale no numérico do Apud.
      return {
        ...alvo,
        linhas: linhasDaParte(id, alvo.linhas ?? [], comoCitar),
        // O grupo "Notas" (14e): as regras do sistema de notas e as três da Nota de rodapé, juntas.
        ...(grupoDasNotasNoEditor(resolvido, comoCitar) ? { grupo: grupoDasNotasNoEditor(resolvido, comoCitar) } : {}),
        antes: (
          <fieldset className="em-estilo em-como-citar">
            <legend className="pc-rotulo">Como citar</legend>
            {comoCitar.opcoes.map((o) => (
              <label key={o.id} className="opcao-escolha">
                <input type="radio" name="como-citar" checked={comoCitar.atual === o.id} onChange={() => escolherComoCitar(o.id)} />
                <span>{o.rotulo}</span>
              </label>
            ))}
          </fieldset>
        ),
      };
    }
    // O número na frente de cada referência só vale no numérico do Apud (14b-2); fora dele, a linha não aparece.
    if (id === "g-lista" && !doEstiloImportado) return { ...alvo, linhas: linhasDaParte(id, alvo.linhas ?? [], comoCitar) };
    if (id === "g-estilo") {
      return {
        ...alvo,
        antes: (
          <div className="em-estilo">
            <p className="pc-rotulo">Estilo das referências</p>
            <p className="em-estilo-nome">
              <b>{nomeDoEstilo || "nenhum"}</b>
              {estiloProprio ? <span className="pc-alterado">Alterado</span> : <span className="pc-origem">da {nomeDeCima}</span>}
            </p>
            {doEstiloImportado && <p className="pc-nota">Este estilo vem da revista; confira o resultado na Prévia.</p>}
            <button type="button" className="btn" onClick={() => setJanela("estilo")}>
              Trocar o estilo…
            </button>
            <p className="pc-nota">As mudanças abaixo valem por cima de qualquer estilo, também o de uma revista. “Como no estilo” não muda nada.</p>
          </div>
        ),
      };
    }
    if (id === "b-instituicao") {
      return {
        ...alvo,
        antes: (
          <DadosDaInstituicaoNoEditor
            proprios={atual.dadosDaInstituicao ?? {}}
            deCima={deCima.dadosDaInstituicao ?? {}}
            logo={resolvido.dadosDaInstituicao?.logo}
            logoNaCapa={capaPedeALogo(resolvido)}
            nomeDeCima={nomeDeCima}
            aoMudar={mudarDados}
            aoTrocarLogo={trocarLogo}
            aoPorNaCapa={() => {
              const topo = valorEfetivo(resolvido, "abertura.capa", "peças do topo")?.valor;
              const itens = topo?.tipo === "lista" ? topo.itens : [];
              mudar("abertura.capa", [["peças do topo", ["logo", ...itens].join(", ")]]);
            }}
          />
        ),
      };
    }
    // 3n-4b: o fundo da página (antes, uma linha em "Instituição e logo"): a imagem, e abaixo dela, no painel, onde ela aparece e o tamanho.
    if (id === "a-fundo") {
      return {
        ...alvo,
        antes: (
          <div className="em-fundo">
            <ImagemDoModeloNoEditor
              rotulo="Imagem de fundo"
              alt="A imagem de fundo do modelo"
              imagem={resolvido.dadosDaInstituicao?.imagemDeFundo}
              propria={!!atual.dadosDaInstituicao?.imagemDeFundo}
              tirar="Tirar a imagem de fundo"
              tipos={TIPOS_DA_FICHA}
              ler={lerFichaDoArquivo}
              aoTrocar={escolherFundo}
            />
            <p className="pc-nota">O papel timbrado ou a moldura: a imagem fica atrás do texto, e o modelo diz em que páginas ela sai.</p>
          </div>
        ),
      };
    }
    // 3n-4d: as palavras de um idioma, cada uma ao lado da tradução.
    if (ehTabelaDeIdioma(id)) {
      return {
        ...alvo,
        linhas: [],
        tabela: (
          <TabelaDoIdioma
            elemento={id}
            modelo={resolvido}
            deCima={deCima}
            nomeDoModelo={resolvido.identificacao.nome}
            nomeDeCima={nomeDeCima}
            aoEscrever={(elemento, propriedade, texto) => {
              const r = mudar(elemento, [[propriedade, texto]]);
              return r.ok ? { ok: true } : { ok: false, erro: r.erro };
            }}
          />
        ),
      };
    }
    if (doEstiloImportado && PARTES_SO_DO_MOTOR_DO_APUD.has(id)) {
      return {
        ...alvo,
        linhas: [],
        antes: (
          <p className="pc-nota em-nota-do-estilo">
            Este modelo usa o estilo de uma revista ({nomeDoEstilo}): {id === "g-lista" ? "a lista de referências" : "a chamada no texto"} sai como o estilo faz, e estas regras não mudam
            nada. Para mudar o que o estilo faz, use as mudanças em “Estilo das referências”.
          </p>
        ),
      };
    }
    return alvo;
  };

  const contexto = useMemo(() => ({ nome, nomeDeCima, aoTrocarLogo: trocarLogo }), [nome, nomeDeCima]); // eslint-disable-line react-hooks/exhaustive-deps
  const naTela: EdicaoNaTela = {
    contexto,
    deCima,
    modelo: resolvido,
    mudar,
    lerModelo: () => atualAgora.current,
    porModelo,
    marco,
    cabecalho,
    alvoDoItem,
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
      {janela === "estilo" && <JanelaDoEstilo nomeDeCima={nomeDeCima} temProprio={estiloProprio} aoTrocar={trocarEstilo} aoCancelar={() => setJanela(null)} />}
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
  const NOMES_DOS_DADOS: Record<string, string> = { instituicao: "nome", curso: "curso", cidade: "cidade", logo: "logo" };
  const partes = m.map((d) =>
    d.elemento === "dadosDaInstituicao"
      ? `Instituição › ${NOMES_DOS_DADOS[d.propriedade] ?? d.propriedade}: ${d.propriedade === "logo" ? (d.depois ? "nova imagem" : "sem logo") : (d.depois ?? `volta ao da ${nomeDeCima}`)}`
      : `${nomeNoIndice(d.elemento)} › ${d.propriedade}: ${d.depois ?? `volta ao da ${nomeDeCima}`}`,
  );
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
            const itens = soMudou ? m.itens.filter((i) => alterados.has(i.id)) : m.itens;
            if (soMudou && !itens.length) return null;
            const quantos = m.itens.filter((i) => alterados.has(i.id)).length;
            return (
              <section key={m.letra} className="em-modulo" aria-label={`${m.letra} · ${m.nome}`}>
                <h3>
                  <span>
                    {m.letra} · {m.nome}
                  </span>
                  {quantos > 0 && <span className="em-numero" title={`${quantos} ${quantos === 1 ? "elemento mudado" : "elementos mudados"}`}>{quantos}</span>}
                </h3>
                {itens.map((i) => (
                  <button key={i.id} type="button" className={`em-item ${atual === i.id ? "on" : ""}`} aria-current={atual === i.id ? "true" : undefined} onClick={() => aoAbrir(i.id)}>
                    <span>{i.nome}</span>
                    {alterados.has(i.id) && <span className="em-ponto" aria-label="alterado" title="Alterado neste modelo" />}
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

// ---------------------------------------------------------------------------
// Trocar o estilo das referências (4b-6b)

/** "Trocar o estilo…": o do modelo de cima, ou o de uma revista (a mesma busca do "Novo modelo…"). */
function JanelaDoEstilo({
  nomeDeCima,
  temProprio,
  aoTrocar,
  aoCancelar,
}: {
  nomeDeCima: string;
  temProprio: boolean;
  aoTrocar: (e: EstiloEscolhido | null) => void;
  aoCancelar: () => void;
}) {
  const [daRevista, setDaRevista] = useState(true);
  const [escolhido, setEscolhido] = useState<EstiloEscolhido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Janela idDoTitulo="titulo-do-estilo" titulo="Trocar o estilo das referências" aoFechar={aoCancelar} classe="janela-do-nome janela-do-novo-modelo" focoInicial="input[type=search]">
      <p className="dica-form">O estilo monta a lista de referências (e, num estilo de revista, também a chamada no texto). As mudanças por cima do estilo continuam valendo.</p>
      <fieldset className="grupo-form gl-estilo">
        <legend>Estilo das referências</legend>
        <label className="opcao-escolha">
          <input type="radio" name="estilo-do-editor" checked={!daRevista} onChange={() => setDaRevista(false)} />
          <span>O da {nomeDeCima}{temProprio ? "" : " (o de agora)"}</span>
        </label>
        <label className="opcao-escolha">
          <input type="radio" name="estilo-do-editor" checked={daRevista} onChange={() => setDaRevista(true)} />
          <span>O de uma revista</span>
        </label>
        {daRevista && <EscolhaDoEstilo escolhido={escolhido} aoEscolher={setEscolhido} abrirCatalogo={catalogoDoApud} />}
      </fieldset>
      {erro && (
        <p className="erro-form" role="alert">
          {erro}
        </p>
      )}
      <div className="troca-botoes">
        <button type="button" className="btn" onClick={aoCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          onClick={() => {
            if (daRevista && !escolhido) return setErro("Escolha o estilo da revista: procure pelo nome dela ou importe o arquivo .csl que ela mandou.");
            try {
              aoTrocar(daRevista ? escolhido : null);
            } catch (e) {
              setErro((e as Error).message);
            }
          }}
        >
          Usar este estilo
        </button>
      </div>
    </Janela>
  );
}

// ---------------------------------------------------------------------------
// Os dados da instituição e a logo (4b-6c, decisão 5)

/** A capa do modelo pede a peça "logo" em alguma faixa. */
function capaPedeALogo(m: ModeloResolvido): boolean {
  return ["peças do topo", "peças do meio", "peças do pé"].some((p) => {
    const v = valorEfetivo(m, "abertura.capa", p)?.valor;
    return v?.tipo === "lista" && v.itens.includes("logo");
  });
}

const CAMPOS_DA_INSTITUICAO: Array<{ campo: "instituicao" | "curso" | "cidade"; rotulo: string }> = [
  { campo: "instituicao", rotulo: "Nome da instituição" },
  { campo: "curso", rotulo: "Curso" },
  { campo: "cidade", rotulo: "Cidade" },
];

function DadosDaInstituicaoNoEditor({
  proprios,
  deCima,
  logo,
  logoNaCapa,
  nomeDeCima,
  aoMudar,
  aoTrocarLogo,
  aoPorNaCapa,
}: {
  proprios: DadosDaInstituicao;
  deCima: DadosDaInstituicao;
  logo: Imagem | undefined;
  logoNaCapa: boolean;
  nomeDeCima: string;
  aoMudar: (d: DadosDaInstituicao) => void;
  aoTrocarLogo: (logo: Imagem | null) => void;
  aoPorNaCapa: () => void;
}) {
  return (
    <div className="em-instituicao">
      <p className="pc-nota">O nome, o curso e a cidade já vêm preenchidos num trabalho novo com este modelo (depois, são do trabalho). A logo sai onde o modelo pede a peça “logo”.</p>
      {CAMPOS_DA_INSTITUICAO.map(({ campo, rotulo }) => (
        <CampoDaInstituicao
          key={campo}
          rotulo={rotulo}
          valor={proprios[campo] ?? ""}
          deCima={deCima[campo]}
          nomeDeCima={nomeDeCima}
          aoMudar={(v) => aoMudar({ ...proprios, [campo]: v })}
        />
      ))}
      <ImagemDoModeloNoEditor
        rotulo="Logo"
        alt="A logo do modelo"
        imagem={logo}
        propria={!!proprios.logo}
        tirar="Tirar a logo"
        tipos={TIPOS_ACEITOS}
        ler={lerImagemDoArquivo}
        aoTrocar={aoTrocarLogo}
      />
      {logo && !logoNaCapa && (
        <p className="pc-nota">
          A capa deste modelo ainda não tem a logo.{" "}
          <button type="button" className="pc-voltar" onClick={aoPorNaCapa}>
            Pôr a logo no Topo da capa
          </button>
        </p>
      )}
    </div>
  );
}

/** Uma imagem que o modelo guarda inteira (a logo; desde a 3n-1a, a imagem de fundo): escolher, trocar e tirar. */
function ImagemDoModeloNoEditor({
  rotulo,
  alt,
  imagem,
  propria,
  tirar,
  tipos,
  ler,
  aoTrocar,
}: {
  rotulo: string;
  alt: string;
  imagem: Imagem | undefined;
  /** A imagem é deste modelo (e não do de cima): só então ela pode ser tirada aqui. */
  propria: boolean;
  tirar: string;
  tipos: string;
  ler: (arquivo: File) => Promise<Imagem>;
  aoTrocar: (imagem: Imagem | null) => void;
}) {
  const [lendo, setLendo] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  // Espera pequena (0d-6): ler e reduzir uma foto grande pode demorar.
  const esperaDaImagem = useEspera(lendo);
  const escolher = async () => {
    setProblema(null);
    setLendo(true);
    try {
      const nova = await escolherArquivo(tipos, ler);
      if (nova) aoTrocar(nova);
    } catch (e) {
      setProblema(e instanceof ImagemRecusada ? e.message : "Não consegui usar essa imagem. Tente outro arquivo.");
    } finally {
      setLendo(false);
    }
  };
  const ocupado = lendo || esperaDaImagem.visivel;
  const botao = (texto: string) => (
    <button type="button" className="btn" disabled={ocupado} onClick={() => void escolher()}>
      {ocupado ? (
        <>
          {esperaDaImagem.visivel && <AbelhaDaEspera pronto={esperaDaImagem.pronto} aoTerminar={esperaDaImagem.terminou} />}
          Lendo a imagem{esperaDaImagem.visivel ? "" : "…"}
        </>
      ) : (
        texto
      )}
    </button>
  );
  return (
    <>
      <p className="pc-rotulo em-rotulo-logo">{rotulo}</p>
      {imagem ? (
        <div className="em-logo">
          {/* Um PDF (a imagem de fundo pode ser um) não tem miniatura: vai o nome do arquivo. */}
          {imagem.formato === "pdf" ? <span className="em-logo-pdf">{imagem.nome ?? "PDF"}</span> : <img src={enderecoDaImagem(imagem)} alt={alt} />}
          <div className="em-logo-botoes">
            {botao("Trocar a imagem…")}
            {propria && (
              <button type="button" className="btn" onClick={() => aoTrocar(null)}>
                {tirar}
              </button>
            )}
          </div>
        </div>
      ) : (
        botao("Escolher a imagem…")
      )}
      {problema && (
        <p className="janelinha-erro" role="alert">
          {problema}
        </p>
      )}
    </>
  );
}

/** Um campo que escreve ao sair dele ou com Enter; vazio, segue o modelo de cima. Esc desfaz. */
function CampoDaInstituicao({ rotulo, valor, deCima, nomeDeCima, aoMudar }: { rotulo: string; valor: string; deCima?: string; nomeDeCima: string; aoMudar: (v: string) => void }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => setRascunho(valor), [valor]);
  return (
    <label className="campo-form em-campo">
      <span>
        {rotulo}
        {valor ? <span className="pc-alterado">Alterado</span> : deCima ? <span className="pc-origem">da {nomeDeCima}</span> : null}
      </span>
      <input
        value={rascunho}
        placeholder={deCima ?? "vazio: o trabalho preenche"}
        onChange={(e) => setRascunho(e.target.value)}
        onBlur={() => rascunho.trim() !== valor && aoMudar(rascunho.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            e.stopPropagation();
            setRascunho(valor);
          }
        }}
      />
    </label>
  );
}
