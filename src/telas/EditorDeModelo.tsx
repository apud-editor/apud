// O Editor de modelo (4b-6a, decisão 2; refeito na R6l, "a opção A" da R4b-6): a pessoa abre um modelo seu pela tela Modelos
// (Editar…, o clique na linha, ou "Criar e editar" na janela "Novo modelo…") e muda as regras dele vendo um texto de exemplo.
//
// A tela é a do trabalho (TelaDoTrabalho, com `edicao`): o texto de exemplo com a barra de formatar, a Abertura, o ⚙ de cada
// bloco, as regras do bloco à direita (PainelCompleto, em cartões) e a Prévia no lugar delas, pelo ícone. Aqui ficam o
// cabeçalho ("Modelo: Univali", "Editando", "Vem de ABNT · usado em 5 trabalhos", Cancelar e Salvar), o índice "Regras do
// modelo" na gaveta da esquerda (editor-de-modelo/IndiceDasRegras.tsx), o pé e o salvar: "Salvar modelo" grava uma revisão nova
// (os trabalhos que usam o modelo recebem o aviso "o modelo mudou"). Um modelo do Apud não se edita: desde a R11a, "Novo
// modelo…" cria o modelo da pessoa antes, com nome, e só então o Editor abre nele (antes abria uma cópia sem nome, que se
// salvava com "Salvar como modelo novo…"). Os controles que não são linhas do painel (Como citar, o estilo, a instituição e a
// logo, o fundo) estão em editor-de-modelo/ControlesDoModelo.tsx.

import { useEffect, useMemo, useRef, useState } from "react";
import { registrarImpedimento } from "./o-que-se-perderia";
import { ehAtalhoDeSalvar } from "./atalhos";
import type { Trabalho } from "../arquivos/formato";
import { ehCodigoDaPessoa, novaRevisao } from "../modelos/arquivo-de-modelo";
import type { ModeloDaPessoa } from "../modelos/da-pessoa";
import { comEstiloDeCima, mudancasNaoSalvas, mudarNoModelo } from "../modelos/editar";
import { nomeParaAPessoa, tituloDoEstiloImportado } from "../modelos/galeria";
import { comDadosDaInstituicao, comEstiloImportado } from "../modelos/arquivo-de-modelo";
import { trabalhosQueUsam, usadoEmNaLista } from "../modelos/lista-dos-modelos";
import { lerOsTrabalhosDosModelos, type TrabalhoParaContar } from "../modelos/ler-os-trabalhos";
import type { DadosDaInstituicao } from "../modelos/tipos";
import type { Imagem } from "../documento/modelo";
import { PECA_DA_LOGO, PECA_DA_SEGUNDA_LOGO } from "../modelos/elementos";
import { valorEfetivo } from "../modelos/herdar";
import { comALogoTrocada, comASegundaLogoNasFolhas } from "./pecas";
import { estilosEmbutidos, modeloEmbutidoSeHouver } from "../modelos/embutidos";
import { origemDasCitacoes } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
import { comoCitarNoEditor, grupoDasNotasNoEditor, linhasDaParte, modeloComComoCitar } from "../referencias/como-citar";
import type { EstiloEscolhido } from "./estilo-da-revista";
import { porCimaDe } from "../modelos/herdar";
import type { Modelo, ModeloResolvido, ReferenciaAModelo } from "../modelos/tipos";
import { AbelhaDaEspera, Simbolo } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import { Janela } from "../pecas/Janela";
import { Janelinha } from "../pecas/Janelinha";
import { avisar } from "../pecas/Aviso";
import { atenderPedidos, nomeDoCaminho } from "../janela/pedido-de-abrir";
import { nomeEntreAspas } from "../percurso/aspas";
import { Vazio } from "../pecas/Vazio";
import type { Escrita } from "../editor/janelinha";
import TelaDoTrabalho, { type EdicaoNaTela } from "./TelaDoTrabalho";
import { lojaDeModelos, useModelos, type ModelosDisponiveis } from "./modelos-disponiveis";
import { JanelaDoNome } from "./trabalhos/JanelasDaTela";
import { CartaoComoCitar, CartaoDaInstituicao, CartaoDoEstilo, CartaoDoFundo, JanelaDoEstilo } from "./editor-de-modelo/ControlesDoModelo";
import IndiceDasRegras from "./editor-de-modelo/IndiceDasRegras";
import TabelaDoIdioma from "./TabelaDoIdioma";
import { ehTabelaDeIdioma } from "./idiomas-do-modelo";
import { alvoDoElemento, documentoDeExemplo, elementosAlterados, nomeNoIndice, PARTES_SO_DO_MOTOR_DO_APUD } from "./editor-de-modelo";
import type { EscolhaDeTema } from "../tema/tema";

/** O modelo que a galeria mandou abrir: um do Apud (as mudanças viram um modelo novo) ou um da pessoa. */
export type ModeloParaEditar = { daPessoa: ModeloDaPessoa };

interface Props {
  alvo: ModeloParaEditar;
  aoVoltar: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** Só para os testes: os trabalhos de onde sai o "usado em N trabalhos". */
  lerTrabalhos?: () => Promise<TrabalhoParaContar[]>;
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

/** O que a tela edita: o modelo da pessoa, o de cima e a peça das citações. */
interface Edicao {
  salvo: Modelo;
  deCima: ModeloResolvido;
  peca?: ModeloResolvido;
  /** O arquivo do modelo da pessoa. */
  daPessoa: ModeloDaPessoa;
}

function edicaoInicial(alvo: ModeloParaEditar, modelos: ModelosDisponiveis): Edicao | string {
  const m = alvo.daPessoa;
  if (!m.modelo || !m.resolvido) return "este modelo tem um problema e não pode ser aberto. Veja o cartão dele na galeria.";
  const deCima = modeloDaReferencia(m.modelo.identificacao.herdaDe, modelos);
  if (!deCima) return `não achei o modelo de onde ${m.modelo.identificacao.nome} vem (${m.modelo.identificacao.herdaDe?.nome ?? "nenhum"}).`;
  const peca = m.modelo.identificacao.citacoesDe ? modeloDaReferencia(m.modelo.identificacao.citacoesDe, modelos) : undefined;
  return { salvo: m.modelo, deCima, ...(peca ? { peca } : {}), daPessoa: m };
}

export default function EditorDeModelo(p: Props) {
  const modelos = useModelos();
  // Um .apud aberto com dois cliques no Explorador (R9d, W25) espera a pessoa sair do Editor de modelo: o modelo pela
  // metade não se perde, e o trabalho abre na tela seguinte.
  useEffect(
    () =>
      atenderPedidos((pedido) => {
        avisar({ texto: `${nomeEntreAspas(nomeDoCaminho(pedido.caminho))} abre quando você voltar do Editor de modelo.` });
        return false;
      }),
    [],
  );
  // Os modelos costumam já estar lidos (a galeria leu); se a leitura demorar, a abelha pequena espera junto (0d-6).
  const espera = useEspera(!modelos);
  if (!modelos || espera.visivel)
    return (
      <div className="tela tela-do-editor-de-modelo">
        <p className="em-abrindo">
          {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
          Abrindo o modelo{espera.visivel ? "" : "…"}
        </p>
      </div>
    );
  return <EditorComModelos {...p} modelos={modelos} />;
}

function EditorComModelos({ alvo, aoVoltar, temaEscolhido, aoEscolherTema, lerTrabalhos, modelos }: Props & { modelos: ModelosDisponiveis }) {
  const [edicao, setEdicao] = useState<Edicao | string>(() => edicaoInicial(alvo, modelos));
  const motivo = typeof edicao === "string" ? edicao : null;
  // O motivo vai num aviso de erro, que só some pelo ✕ (R6a, "As faixas das outras telas"); a tela diz o que fazer.
  useEffect(() => {
    if (motivo) return avisar({ texto: `Não consegui abrir o Editor de modelo: ${motivo}`, erro: true });
  }, [motivo]);
  if (typeof edicao === "string") {
    return (
      <div className="tela tela-do-editor-de-modelo em-nao-abriu">
        <Vazio titulo="Não consegui abrir este modelo">
          <Botao altura={36} onClick={aoVoltar}>
            Voltar aos modelos
          </Botao>
        </Vazio>
      </div>
    );
  }
  return <EditorAberto edicao={edicao} aoGravar={setEdicao} aoVoltar={aoVoltar} temaEscolhido={temaEscolhido} aoEscolherTema={aoEscolherTema} lerTrabalhos={lerTrabalhos} />;
}

function EditorAberto({
  edicao,
  aoGravar,
  aoVoltar,
  temaEscolhido,
  aoEscolherTema,
  lerTrabalhos = lerOsTrabalhosDosModelos,
}: {
  edicao: Edicao;
  aoGravar: (e: Edicao) => void;
  aoVoltar: () => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  lerTrabalhos?: () => Promise<TrabalhoParaContar[]>;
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
  const nome = atual.identificacao.nome;
  const nomeDeCima = nomeParaAPessoa(deCima.identificacao);

  // O documento de exemplo: feito uma vez, com o modelo de quando o editor abriu (a Abertura que ele põe num TCC).
  const trabalho = useMemo<Trabalho>(() => {
    const agora = new Date().toISOString();
    return { nome: "Documento de exemplo", modelo: resolvido, ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: documentoDeExemplo(resolvido) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [janela, setJanela] = useState<"salvar" | "sair" | "estilo" | null>(null);
  // Sobe a cada "Salvar": o Ctrl+Z das regras recomeça dali (R6k-2).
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
      return { ok: true, avisos: r.avisos, modelo: somado };
    } catch (e) {
      return { ok: false, erro: (e as Error).message };
    }
  };

  /** "Salvar": a tela recomeça do modelo salvo, e o Ctrl+Z não volta às regras de antes (R6k-2). */
  const recomecar = (m: Modelo) => {
    atualAgora.current = m;
    setAtual(m);
    setMarco((n) => n + 1);
  };

  // Quantos trabalhos usam o modelo.
  const codigo = daPessoa.modelo?.identificacao.id;
  const [usadoEm, setUsadoEm] = useState<string[] | null>(null);
  const [usadoAberto, setUsadoAberto] = useState(false);
  const ancoraDoUsado = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!codigo) return setUsadoEm(null);
    let vivo = true;
    lerTrabalhos().then(
      (t) => vivo && setUsadoEm(trabalhosQueUsam(codigo, t)),
      () => vivo && setUsadoEm(null),
    );
    return () => {
      vivo = false;
    };
  }, [codigo, lerTrabalhos]);
  // A conta terminou e ninguém usa (R14c): o salvar não precisa perguntar nada.
  const semUso = usadoEm !== null && usadoEm.length === 0;

  /** Grava o modelo da pessoa numa revisão nova. */
  const gravar = async (texto: string) => {
    const loja = lojaDeModelos();
    const { pecaDasCitacoes: _p, ...semPeca } = atualAgora.current;
    const novo = novaRevisao(semPeca, texto || "Mudado no Editor de modelo.");
    const gravado = await loja.salvarRevisao(daPessoa, novo);
    recomecar(gravado.modelo!);
    aoGravar({ ...edicao, salvo: gravado.modelo!, daPessoa: gravado });
    const paraOsTrabalhos = semUso ? "" : ` Os trabalhos que usam ${novo.identificacao.nome} vão mostrar o que mudou, para cada um decidir.`;
    avisar({ texto: `Modelo salvo (revisão ${novo.identificacao.revisao}).${paraOsTrabalhos}` });
    setJanela(null);
  };

  /** "Salvar modelo": sem nenhum trabalho que o use, salva direto (R14c); com a conta por terminar ou falhada, a janela. */
  const salvando = useRef(false);
  const pedirOSalvar = () => {
    if (!semUso) return setJanela("salvar");
    if (salvando.current) return;
    salvando.current = true;
    setJanela(null);
    void gravar(resumoDasMudancas(naoSalvas, nomeDeCima))
      .catch((e: unknown) => avisar({ texto: e instanceof Error ? e.message : "Não consegui salvar o modelo.", erro: true }))
      .finally(() => (salvando.current = false));
  };

  const sair = () => (naoSalvas.length ? setJanela("sair") : aoVoltar());

  // Ctrl+S (R8b, linha 50): faz o que "Salvar modelo" faz, se há o que salvar (o modelo só se salva pela janela, que pede
  // o resumo das mudanças ou o nome). Nunca abre a janela de salvar do navegador embutido.
  const pedirParaSalvar = useRef<() => void>(() => {});
  pedirParaSalvar.current = () => {
    if (naoSalvas.length && !janela && !document.querySelector('[aria-modal="true"]')) pedirOSalvar();
  };
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDeSalvar(ev)) return;
      ev.preventDefault();
      if (!ev.repeat) pedirParaSalvar.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, []);

  // Uma atualização do programa não fecha com o modelo por salvar (R12c): ele só se salva pela janela.
  const porSalvar = useRef(false);
  porSalvar.current = naoSalvas.length > 0;
  useEffect(() => registrarImpedimento(() => (porSalvar.current ? "o modelo aberto tem mudanças por salvar; salve ou saia sem salvar" : null)), []);

  const cabecalho = (
    <header className="md-cabecalho em-cabecalho" data-tauri-drag-region>
      <button type="button" className="md-cabecalho__simbolo mk-gatilho" onClick={sair} aria-label="Voltar para os modelos" data-dica="Voltar para os modelos">
        <Simbolo altura={34} titulo="" />
      </button>
      <div className="md-cabecalho__linha md-cabecalho__linha--topo" data-tauri-drag-region>
        <h1 className="em-titulo">{`Modelo: ${nome}`}</h1>
        <Etiqueta tom="cinza">Editando</Etiqueta>
      </div>
      <div className="md-cabecalho__linha em-origem" data-tauri-drag-region>
        <span>
          Vem de {nomeDeCima} · revisão {edicao.salvo.identificacao.revisao} ·{" "}
        </span>
        {usadoEm && usadoEm.length > 0 ? (
          <>
            <span>usado em</span>
            <Botao ref={ancoraDoUsado} variante="quieto" altura={24} aria-haspopup="dialog" aria-expanded={usadoAberto} onClick={() => setUsadoAberto((a) => !a)}>
              {usadoEmNaLista(usadoEm.length)}
            </Botao>
          </>
        ) : (
          <span>{usadoEm ? "não usado em nenhum trabalho" : "…"}</span>
        )}
        <span className="md-cabecalho__resto" data-tauri-drag-region />
        <span className="em-acoes">
          {/* R14f: com mudanças, pergunta antes ("Sair sem salvar?"); sem nada por salvar, só volta aos modelos. */}
          <Botao onClick={sair}>{naoSalvas.length ? "Cancelar" : "Fechar"}</Botao>
          <Botao variante="principal" disabled={!naoSalvas.length} onClick={pedirOSalvar}>
            Salvar modelo
          </Botao>
        </span>
      </div>
      {usadoAberto && usadoEm ? (
        <Janelinha nome={`Trabalhos que usam ${nome}`} titulo="Usado em" apoio={usadoEmNaLista(usadoEm.length)} ancora={ancoraDoUsado} largura={300} aoFechar={() => setUsadoAberto(false)} devolverFoco={ancoraDoUsado}>
          <ul className="em-usado-lista">
            {usadoEm.map((t, i) => (
              <li key={`${t}-${i}`}>{t}</li>
            ))}
          </ul>
        </Janelinha>
      ) : null}
    </header>
  );

  const rodape = (
    <footer className="md-estado em-pe" aria-label="Estado do modelo">
      <span>Texto de exemplo</span>
      <span className="md-estado__resto em-pe__mudancas" data-mudou={naoSalvas.length ? "" : undefined} role="status">
        {naoSalvas.length === 0 ? "Nada por salvar" : naoSalvas.length === 1 ? "1 mudança por salvar" : `${naoSalvas.length} mudanças por salvar`}
      </span>
    </footer>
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
  const trocarLogo = (imagem: Imagem | null, qual: "logo" | "segundaLogo" = "logo") => {
    mudarDados(comALogoTrocada(atualAgora.current.dadosDaInstituicao ?? {}, qual, imagem, !!deCima.dadosDaInstituicao?.logo));
  };
  /** A segunda logo posta no cartão entra nas folhas que já têm a primeira, ao lado dela (R27o-4). */
  const escolherSegundaLogo = (imagem: Imagem | null) => {
    trocarLogo(imagem, "segundaLogo");
    if (!imagem) return;
    for (const [folha, escrita] of comASegundaLogoNasFolhas(somar(atualAgora.current))) mudar(folha, escrita);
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
  const estiloDeCima = tituloDoEstiloImportado(deCima) ?? (valorEfetivo(deCima, "citacoes", "estilo csl")?.texto ?? "").replace(/\.csl$/, "").toUpperCase();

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
    if (!r.ok) return void avisar({ texto: `Não consegui usar essa forma de citar: ${r.erro}`, erro: true });
    try {
      somar(r.modelo);
    } catch (e) {
      return void avisar({ texto: `Não consegui usar essa forma de citar: ${(e as Error).message}`, erro: true });
    }
    atualAgora.current = r.modelo;
    setAtual(r.modelo);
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
        antes: <CartaoComoCitar comoCitar={comoCitar} aoEscolher={escolherComoCitar} />,
      };
    }
    // O número na frente de cada referência só vale no numérico do Apud (14b-2); fora dele, a linha não aparece.
    if (id === "g-lista" && !doEstiloImportado) return { ...alvo, linhas: linhasDaParte(id, alvo.linhas ?? [], comoCitar) };
    if (id === "g-estilo") {
      return {
        ...alvo,
        antes: <CartaoDoEstilo nomeDoEstilo={nomeDoEstilo} proprio={estiloProprio} importado={doEstiloImportado} nomeDeCima={nomeDeCima} estiloDeCima={estiloDeCima} aoTrocar={() => setJanela("estilo")} />,
      };
    }
    if (id === "b-instituicao") {
      return {
        ...alvo,
        antes: (
          <CartaoDaInstituicao
            proprios={atual.dadosDaInstituicao ?? {}}
            deCima={deCima.dadosDaInstituicao ?? {}}
            logo={resolvido.dadosDaInstituicao?.logo}
            logoNaCapa={capaPedeALogo(resolvido)}
            nomeDeCima={nomeDeCima}
            aoMudar={mudarDados}
            aoTrocarLogo={trocarLogo}
            segundaLogo={resolvido.dadosDaInstituicao?.segundaLogo}
            aoTrocarSegundaLogo={escolherSegundaLogo}
            aoPorNaCapa={() => {
              const topo = valorEfetivo(resolvido, "abertura.capa", "peças do topo")?.valor;
              const itens = topo?.tipo === "lista" ? topo.itens : [];
              mudar("abertura.capa", [["peças do topo", [PECA_DA_LOGO, ...(resolvido.dadosDaInstituicao?.segundaLogo ? [PECA_DA_SEGUNDA_LOGO] : []), ...itens.filter((n) => n !== PECA_DA_SEGUNDA_LOGO)].join(", ")]]);
            }}
          />
        ),
      };
    }
    // 3n-4b: o fundo da página (antes, uma linha em "Instituição e logo"): a imagem, e abaixo dela, no painel, onde ela aparece e o tamanho.
    if (id === "a-fundo") {
      return {
        ...alvo,
        antes: <CartaoDoFundo imagem={resolvido.dadosDaInstituicao?.imagemDeFundo} propria={!!atual.dadosDaInstituicao?.imagemDeFundo} nomeDeCima={nomeDeCima} deCima={deCima.dadosDaInstituicao?.imagemDeFundo} aoTrocar={escolherFundo} />,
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
    rodape,
    alvoDoItem,
    indice: (abrir, atualNoPainel, gaveta) => (
      <IndiceDasRegras deCima={deCima} modelo={resolvido} alterados={alterados} atual={atualNoPainel} aoAbrir={abrir} nomeDeCima={nomeDeCima} aoEsconder={gaveta.aoEsconder} aoEscolher={gaveta.aoEscolher} />
    ),
  };

  return (
    <>
      <TelaDoTrabalho arquivo="Documento de exemplo do Editor de modelo.apud" trabalho={trabalho} aoVoltar={aoVoltar} temaEscolhido={temaEscolhido} aoEscolherTema={aoEscolherTema} edicao={naTela} />
      {janela === "salvar" && (
        <JanelaDoNome
          titulo={`Salvar ${nome}`}
          explicacao={`Sobe para a revisão ${edicao.salvo.identificacao.revisao + 1}. Os trabalhos que usam este modelo vão mostrar o aviso “o modelo mudou”, e cada um decide o que aceita. Escreva, se quiser, o que mudou: aparece nesse aviso.`}
          inicial={resumoDasMudancas(naoSalvas, nomeDeCima)}
          rotuloDoCampo="O que mudou (opcional)"
          opcional
          problema={() => undefined}
          botao="Salvar modelo"
          aoCancelar={() => setJanela(null)}
          aoConfirmar={(n) => gravar(n.trim().replace(/\s+/g, " "))}
        />
      )}
      {janela === "estilo" && <JanelaDoEstilo nomeDeCima={nomeDeCima} temProprio={estiloProprio} aoTrocar={trocarEstilo} aoCancelar={() => setJanela(null)} />}
      {janela === "sair" && (
        <Janela
          titulo="Sair sem salvar?"
          aoFechar={() => setJanela(null)}
          largura={480}
          acoes={
            <>
              <Botao altura={36} onClick={() => setJanela(null)}>
                Voltar ao modelo
              </Botao>
              <Botao altura={36} variante="perigoso" onClick={aoVoltar}>
                Sair sem salvar
              </Botao>
              <Botao altura={36} variante="principal" data-foco-inicial onClick={pedirOSalvar}>
                Salvar…
              </Botao>
            </>
          }
        >
          <p className="em-frase-da-janela">{naoSalvas.length === 1 ? "Uma mudança ainda não foi salva no modelo. Se sair agora, ela se perde." : `${naoSalvas.length} mudanças ainda não foram salvas no modelo. Se sair agora, elas se perdem.`}</p>
        </Janela>
      )}
    </>
  );
}

/** A nota da revisão, de início: as mudanças em palavras ("Citação longa › recuo à esquerda: 2 cm"). */
function resumoDasMudancas(m: ReturnType<typeof mudancasNaoSalvas>, nomeDeCima: string): string {
  const NOMES_DOS_DADOS: Record<string, string> = { instituicao: "nome", curso: "curso", cidade: "cidade", logo: "logo", segundaLogo: "segunda logo" };
  const partes = m.map((d) =>
    d.elemento === "dadosDaInstituicao"
      ? `Instituição › ${NOMES_DOS_DADOS[d.propriedade] ?? d.propriedade}: ${d.propriedade === "logo" || d.propriedade === "segundaLogo" ? (d.depois ? "nova imagem" : "sem ela") : (d.depois ?? `volta ao da ${nomeDeCima}`)}`
      : `${nomeNoIndice(d.elemento)} › ${d.propriedade}: ${d.depois ?? `volta ao da ${nomeDeCima}`}`,
  );
  const texto = partes.join("; ");
  return texto.length > 110 ? `${partes.length} regras mudadas no Editor de modelo.` : texto;
}

/** A capa do modelo pede a peça "logo" em alguma faixa. */
function capaPedeALogo(m: ModeloResolvido): boolean {
  return ["peças do topo", "peças do meio", "peças do pé"].some((p) => {
    const v = valorEfetivo(m, "abertura.capa", p)?.valor;
    return v?.tipo === "lista" && v.itens.includes("logo");
  });
}
