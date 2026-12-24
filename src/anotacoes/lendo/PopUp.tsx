// O pop-up "Anotar lendo" (R15e): fica por cima do PDF, quase invisível, e cresce quando se precisa dele. São quatro estados:
// recolhido (uma pastilha), aberto e vazio, com algo escrito, e a troca de obra. O que ele sabe e faz está em usar-o-pop-up.ts; o
// tamanho e o arrastar, em Caixa.tsx; e o que se move dentro dele, em movimentos.ts (R15i).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { MarcaDoPopUp, VOLTA, type MomentoDaMarca } from "../../marca/MarcaDoPopUp";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import Icone from "../../pecas/Icone";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Selecionar } from "../../pecas/Selecionar";
import { semMovimento } from "../../tema/movimento";
import { CampoRico, colado, type CampoEmMaos } from "./CampoRico";
import { Caixa } from "./Caixa";
import { chaveDoAlvo, mesmoTrabalho, type Canal, type LinhaDaTroca } from "./conversa";
import type { JanelaDoPopUp } from "./janela";
import type { Cena, Modo } from "./movimentos";
import { lerRascunhos, temAlgo } from "./rascunhos";
import { lerPagina, paginaDe, useOPopUp } from "./usar-o-pop-up";

/** Passar por cima não abre: é preciso ficar. */
export const ABRE_MS = 120;
export const ENCOLHE_MS = 400;
export const SALVO_MS = 4000;
export const DESCARTADA_MS = 5000;
/** "Desfazer" cai onde estava "Salvar": um clique duplo não pode desfazer o que se acabou de salvar. */
export const DESFAZER_ESPERA_MS = 700;
/** Um clique trocou o conteúdo: por este tempo, "Salvar" e "Descartar", que podem ter chegado embaixo do mouse, não o aceitam. */
export const TROCOU_AGORA_MS = 300;
/** Uma página sem obra ainda não tem nome (TITULO_PROVISORIO, em ../tela/lista.ts, que este lado não carrega). */
export const PAGINA_NOVA = { nome: "Sem título", ano: "" };

const comAno = ({ nome, ano }: { nome: string; ano: string }) => (ano ? `${nome} (${ano})` : nome);
const editavel = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || !!el.closest("[contenteditable='true'], input, textarea"));

export function PopUp({ canal, janela, prazo }: { canal: Canal; janela: JanelaDoPopUp; prazo?: number }) {
  const e = useOPopUp(canal, prazo);
  const { acoes, foco, alvo, ficha, r, tambem, aberto, seguro, vendo, aviso } = e;
  const algo = temAlgo(r);
  const raiz = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<CampoEmMaos>(null);
  const comentario = useRef<CampoEmMaos>(null);
  const nome = ficha?.nome ?? (alvo?.tipo === "trabalho" ? alvo.trabalho.nome : alvo ? "" : "Anotar lendo");

  // ---- o foco, depois de cada troca ----

  useLayoutEffect(() => {
    const onde = foco.current;
    if (!onde || !e.pronto) return;
    const achar = (s: string) => caixa.current?.querySelector<HTMLElement>(s);
    const pagina = () => {
      const el = achar(".al-pagina input") as HTMLInputElement | null | undefined;
      el?.focus({ preventScroll: true });
      el?.select();
      return !!el;
    };
    if (onde === "busca") {
      const el = achar(".al-lista input");
      if (!el) return;
      el.focus({ preventScroll: true });
    } else if (onde === "pastilha") achar(".al-pastilha__abrir")?.focus({ preventScroll: true });
    else if (onde === "comentario" && comentario.current) comentario.current.focar();
    else if (onde !== "pagina" || !pagina()) {
      if (!campo.current) return;
      campo.current.focar();
    }
    foco.current = null;
  });

  // ---- o mouse: chegar abre, sair encolhe ----

  const relogios = useRef<{ abrir?: ReturnType<typeof setTimeout>; encolher?: ReturnType<typeof setTimeout> }>({});
  const mouse = useRef<{
    dentro: boolean;
    /** Ele encolheu, ou apareceu, embaixo de um mouse parado: só abre se o mouse andar. */
    parado: { x: number; y: number } | "nao-se-sabe" | null;
    /** A pessoa mandou recolher: só abre de novo depois de o mouse sair e voltar. */
    esperarSair: boolean;
    arrastando: boolean;
    /** Ele saiu com o cartão ainda a acabar de ser arrastado: solto depressa, o cartão pode ficar um pouco para trás do mouse. */
    saiuNoFim: boolean;
    avisoVenceu: boolean;
  }>({ dentro: false, parado: "nao-se-sabe", esperarSair: false, arrastando: false, saiuNoFim: false, avisoVenceu: false });
  const pararOsRelogios = () => {
    clearTimeout(relogios.current.abrir);
    clearTimeout(relogios.current.encolher);
    relogios.current = {};
  };
  useEffect(() => pararOsRelogios, []);
  useEffect(() => {
    if (!aberto) mouse.current.parado = "nao-se-sabe";
  }, [aberto]);

  const focoDentro = () => !!caixa.current?.contains(document.activeElement);
  const recolher = () => {
    pararOsRelogios();
    mouse.current.esperarSair = mouse.current.dentro;
    acoes.recolher(true);
  };
  const aoMexer = (ev: PointerEvent) => {
    const m = mouse.current;
    if (ev.pointerType === "touch") return;
    m.saiuNoFim = false;
    if (m.arrastando) return;
    m.dentro = true;
    clearTimeout(relogios.current.encolher);
    if (aberto) return void acoes.entrou();
    if ((ev.target as Element).closest("[data-nao-abre]")) {
      clearTimeout(relogios.current.abrir);
      relogios.current.abrir = undefined;
      return;
    }
    if (m.esperarSair || relogios.current.abrir) return;
    if (m.parado === "nao-se-sabe") m.parado = { x: ev.screenX, y: ev.screenY };
    if (m.parado && Math.hypot(ev.screenX - m.parado.x, ev.screenY - m.parado.y) < 3) return;
    relogios.current.abrir = setTimeout(() => {
      relogios.current.abrir = undefined;
      if (mouse.current.dentro && !mouse.current.arrastando) acoes.abrir();
    }, ABRE_MS);
  };
  const aoSair = (ev: { pointerType: string }) => {
    const m = mouse.current;
    if (ev.pointerType === "touch") return;
    if (m.arrastando) return void (m.saiuNoFim = true);
    m.dentro = false;
    m.esperarSair = false;
    m.parado = null;
    pararOsRelogios();
    if (m.avisoVenceu) {
      m.avisoVenceu = false;
      relogios.current.encolher = setTimeout(acoes.fimDoAviso, ENCOLHE_MS);
    } else if (aberto && !seguro && vendo === "anotacao" && !algo && !e.erro) relogios.current.encolher = setTimeout(() => {
        // Encolheu pelo mouse: a pastilha não mostra o contorno do teclado até uma tecla.
        if (raiz.current) raiz.current.dataset.peloMouse = "";
        acoes.recolher(focoDentro());
      }, ENCOLHE_MS);
  };
  // Pelo navegador, e não pelo React: se o cartão cresceu embaixo de um mouse parado, a pastilha em que ele entrou já não existe, e o
  // React não fica sabendo que ele saiu.
  const sair = useRef(aoSair);
  useLayoutEffect(() => void (sair.current = aoSair));
  const porARaiz = useCallback((el: HTMLDivElement) => {
    raiz.current = el;
    const ouvir = (ev: globalThis.PointerEvent) => sair.current(ev);
    const entrou = () => (mouse.current.saiuNoFim = false);
    el.addEventListener("pointerenter", entrou);
    el.addEventListener("pointerleave", ouvir);
    return () => {
      raiz.current = null;
      el.removeEventListener("pointerenter", entrou);
      el.removeEventListener("pointerleave", ouvir);
    };
  }, []);

  /** Em que rascunho o cursor está no comentário: apagado inteiro em "Texto", o campo não some debaixo de quem escreve. */
  const [comentando, setComentando] = useState<string | null>(null);

  // ---- "Salvo" e "Descartada" ----

  /** O voo da abelha começa no clique em "Salvar"; a resposta chega no meio dele, ou depois. */
  const voo = useRef({ codigo: "", desde: 0, chegou: 0 });
  /** De que anotação a abelha já pousou: as palavras só vêm depois. */
  const [pousada, setPousada] = useState<string | null>(null);
  const salvando = aviso?.tipo === "salvando";
  const pousou = !!aviso && (aviso.tipo === "descartada" || semMovimento() || pousada === aviso.rascunho.codigo);
  const aindaSalvando = salvando && pousou;
  useEffect(() => {
    mouse.current.avisoVenceu = false;
    if (!aviso) {
      // A que falhou é salva de novo com o mesmo código: é outro voo.
      voo.current = { codigo: "", desde: 0, chegou: 0 };
      return setPousada(null);
    }
    const agora = performance.now();
    if (voo.current.codigo !== aviso.rascunho.codigo) voo.current = { codigo: aviso.rascunho.codigo, desde: agora, chegou: agora };
    const ateAsPalavras = semMovimento() ? 0 : Math.max(0, voo.current.desde + VOLTA.palavras - agora);
    const pousa = aviso.tipo === "descartada" ? undefined : setTimeout(() => setPousada(aviso.rascunho.codigo), ateAsPalavras);
    if (aviso.tipo === "salvando") return () => clearTimeout(pousa);
    voo.current.chegou = agora;
    const espera = aviso.tipo === "descartada" ? DESCARTADA_MS : SALVO_MS + ateAsPalavras;
    const relogio = setTimeout(() => {
      // Com o mouse em cima, espera ele sair.
      if (mouse.current.dentro) mouse.current.avisoVenceu = true;
      else acoes.fimDoAviso();
    }, espera);
    return () => {
      clearTimeout(pousa);
      clearTimeout(relogio);
    };
  }, [aviso, acoes]);
  const desfazer = () => {
    const { desde, chegou } = voo.current;
    const pousou = desde + (semMovimento() ? DESFAZER_ESPERA_MS : Math.max(DESFAZER_ESPERA_MS, VOLTA.palavras));
    // Uma resposta que demorou: "Desfazer" acaba de aparecer, talvez embaixo do mouse.
    if (aviso?.tipo === "salva" && performance.now() < Math.max(pousou, chegou >= pousou ? chegou + TROCOU_AGORA_MS : 0)) return;
    void acoes.desfazer();
  };

  // ---- a troca de conteúdo ----

  /** O último toque foi do mouse, e não do teclado. */
  const peloMouse = useRef(false);
  const qual = aberto ? `${vendo} ${algo} ${algo ? r.tipo : ""}` : aviso ? "aviso" : "nome";
  const eraQual = useRef(qual);
  const trocouAgora = useRef<ReturnType<typeof setTimeout>>(undefined);
  useLayoutEffect(() => {
    if (eraQual.current === qual) return;
    eraQual.current = qual;
    const el = raiz.current;
    if (!el || !peloMouse.current) return;
    el.dataset.trocouAgora = "";
    clearTimeout(trocouAgora.current);
    trocouAgora.current = setTimeout(() => delete el.dataset.trocouAgora, TROCOU_AGORA_MS);
  }, [qual]);
  useEffect(() => () => clearTimeout(trocouAgora.current), []);

  // ---- o teclado ----

  const aoTeclarAntes = (ev: KeyboardEvent) => {
    delete raiz.current?.dataset.peloMouse;
    peloMouse.current = false;
    if (ev.key !== "Enter" || !(ev.ctrlKey || ev.metaKey) || ev.nativeEvent.isComposing) return;
    ev.preventDefault();
    ev.stopPropagation();
    void acoes.salvar();
  };
  const aoTeclar = (ev: KeyboardEvent) => {
    if (ev.defaultPrevented) return;
    if (ev.key === "Escape" && aberto && !ev.nativeEvent.isComposing) {
      ev.preventDefault();
      if (vendo !== "anotacao" && alvo) acoes.voltarAAnotacao();
      else recolher();
      return;
    }
    // Recolhido, com o teclado nele: a primeira letra já entra no campo.
    const escreve = ev.key === "Dead" || ev.key === "Process" || (ev.key.length === 1 && ev.key !== " " && !ev.ctrlKey && !ev.metaKey);
    if (!aberto && escreve && (ev.target as Element).closest(".al-pastilha__abrir")) flushSync(() => acoes.abrir("campo"));
  };
  const aoColar = (ev: ClipboardEvent) => {
    if (ev.defaultPrevented || editavel(ev.target)) return;
    ev.preventDefault();
    if (algo) return acoes.abrir("campo");
    const texto = colado(ev.clipboardData.getData("text/plain"), ev.clipboardData.getData("text/html"));
    if (texto) acoes.colar(texto);
  };
  const colarOCopiado = async () => {
    try {
      const texto = colado(await janela.copiado(), "");
      if (texto) acoes.colar(texto);
      else acoes.nadaCopiado("Não há texto copiado.");
    } catch {
      acoes.nadaCopiado("Não consegui ler o que foi copiado. Tente o Ctrl+V.");
    }
  };

  if (!e.pronto) return null;

  const teto = () => caixa.current?.querySelector(".al-alto")?.getBoundingClientRect().bottom ?? 0;
  const trabalho = tambem?.trabalho.nome;
  const doAviso = aindaSalvando ? "Salvando…" : aviso?.texto;
  const citacao = r.tipo === "citacao";
  const comentado = r.comentario.some((t) => t.texto) || comentando === r.codigo;

  const recolhido: Modo = !aviso ? "pastilha" : aviso.tipo === "descartada" ? "descartada" : !pousou ? "voando" : salvando ? "demorou" : "salva";
  const modo: Modo = !aberto ? recolhido : vendo !== "anotacao" ? vendo : algo ? "escrito" : "vazio";
  const noAlto = !alvo && aberto ? "De que obra?" : nome;
  const cena: Cena = {
    modo,
    tipo: modo === "escrito" ? r.tipo : "",
    nome: aberto || !aviso ? noAlto : pousou ? doAviso! : "",
    desfazer: !aberto && !!aviso && !salvando,
    dobras: aberto ? JSON.stringify([e.erroDaPagina, citacao || comentado, e.erro]) : "",
  };
  const momento: MomentoDaMarca = modo === "vazio" ? "fora" : !aberto && aviso && aviso.tipo !== "descartada" ? (salvando ? "salvando" : "salva") : "casa";

  return (
    <div ref={porARaiz} className="al-raiz" onKeyDownCapture={aoTeclarAntes} onKeyDown={aoTeclar} onPaste={aoColar} onPointerDownCapture={() => (peloMouse.current = true)} onPointerMove={aoMexer}>
      <div className="ap-so-leitor" role="status">
        {salvando && !aindaSalvando ? "" : (doAviso ?? "")}
      </div>
      <Caixa
        janela={janela}
        caixa={caixa}
        cena={cena}
        aoArrastar={(sim) => {
          mouse.current.arrastando = sim;
          pararOsRelogios();
          if (sim) return void (mouse.current.saiuNoFim = false);
          mouse.current.parado = "nao-se-sabe";
          if (mouse.current.saiuNoFim) sair.current({ pointerType: "mouse" });
        }}
      >
        <div className={aberto ? "al-cartao" : "al-pastilha"} data-vendo={aberto ? vendo : undefined} data-vazio={modo === "vazio" ? "" : undefined} data-aviso={aberto ? undefined : aviso?.tipo} role={aberto ? "group" : undefined} aria-label={aberto ? "Anotar lendo" : undefined}>
          <div className="al-alto" data-pega="">
            <MarcaDoPopUp momento={momento} qual={aviso?.rascunho.codigo} ate=".al-desfazer" />
            {!aberto ? (
              <button key="abrir" type="button" className="al-nome al-pastilha__abrir" aria-label={aviso ? `${salvando ? "Salvando…" : `${aviso.texto}.`} Anotar de novo` : `Anotar: ${nome}${algo ? ", não salva" : ""}`} aria-expanded={false} onClick={() => acoes.abrir("campo")}>
                <span className="al-nome__rotulo" data-escondido={pousou || !aviso ? undefined : ""}>
                  <span className="al-nome__obra">{doAviso ?? nome}</span>
                </span>
                {!aviso && algo ? <span className="al-nome__resto">· não salva</span> : null}
              </button>
            ) : alvo ? (
              <button key="nome" type="button" className="al-nome" aria-expanded={vendo === "obras"} aria-label={`${nome}. Trocar de obra`} data-dica="Trocar de obra" onClick={() => (vendo === "obras" ? acoes.voltarAAnotacao() : acoes.verAsObras())}>
                <span className="al-nome__rotulo">
                  <span className="al-nome__obra">{nome}</span>
                  {ficha?.ano ? <span className="al-nome__ano">({ficha.ano})</span> : null}
                </span>
                <Icone nome="abrir-lista" tamanho={18} />
              </button>
            ) : (
              <span key="so" className="al-nome al-nome--so">
                <span className="al-nome__rotulo">
                  <span className="al-nome__obra">De que obra?</span>
                </span>
              </span>
            )}
            {aberto ? (
              <>
                <span className="al-alto__resto" />
                <span className="al-acoes">
                  {alvo && alvo.tipo !== "nova" ? (
                    <BotaoDeIcone
                      nome="Abrir a página"
                      icone="abrir-trabalho"
                      altura={28}
                      onClick={() => {
                        acoes.abrirAPagina();
                        janela.mostrarOPrograma();
                      }}
                    />
                  ) : null}
                  <BotaoDeIcone nome="Recolher" icone="recolher-o-pop-up" altura={28} onClick={recolher} />
                  <BotaoDeIcone nome="Fechar" icone="fechar" altura={28} onClick={() => janela.fechar()} />
                </span>
              </>
            ) : aviso && !aindaSalvando ? (
              <span className="al-desfazer" data-nao-abre="" data-escondido={salvando ? "" : undefined}>
                <Botao variante="quieto" altura={28} onClick={desfazer}>
                  Desfazer
                </Botao>
              </span>
            ) : null}
          </div>

          {!aberto ? null : vendo === "obras" ? (
            <ListaDeObras e={e} aoFechar={() => (alvo ? acoes.voltarAAnotacao() : recolher())} />
          ) : vendo === "trabalhos" ? (
            <div className="al-lista">
              <Menu
                emPalco
                rotulo="Também em que trabalho?"
                busca={{ rotulo: "Buscar trabalho", semNada: "Nenhum trabalho com essa busca" }}
                ancora={caixa}
                aoFechar={acoes.voltarAAnotacao}
                itens={(ficha?.trabalhos ?? []).map((t) => ({ tipo: "item", id: `${t.criadoEm} ${t.arquivo}`, rotulo: t.nome, marcado: !!tambem?.marcada && mesmoTrabalho(t, tambem.trabalho), aoEscolher: () => acoes.escolherOTrabalho({ arquivo: t.arquivo, criadoEm: t.criadoEm, nome: t.nome }) }))}
              />
            </div>
          ) : (
            <div className="al-corpo">
              <div className="al-escrever" data-tipo={algo ? r.tipo : undefined}>
                <CampoRico
                  ref={campo}
                  rotulo="Trecho ou anotação"
                  dica="Escreva ou cole um trecho"
                  classe="al-campo--trecho"
                  valor={r.texto}
                  de={chaveDoAlvo(r.alvo)}
                  aoMudar={acoes.escrever}
                  aoColarNoVazio={(texto) => {
                    acoes.colar(texto);
                    return true;
                  }}
                  folha={caixa}
                  teto={teto}
                />
                {algo ? (
                  <i className="al-barra" aria-hidden="true" />
                ) : (
                  <Botao altura={28} onClick={() => void colarOCopiado()}>
                    Colar
                  </Botao>
                )}
              </div>
              {algo ? (
                <>
                  <Dobra nome="pagina">
                    {citacao ? (
                      <>
                        <span className="al-pagina" data-errada={e.erroDaPagina ? "" : undefined}>
                          <CampoDaPagina valor={paginaDe(e)} aoMudar={acoes.paginar} aoAceitar={() => (acoes.aceitarAPagina() ? comentario.current?.focar() : undefined)} />
                        </span>
                        {e.erroDaPagina ? (
                          <p className="al-erro" role="alert">
                            {e.erroDaPagina}
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </Dobra>
                  <Dobra nome="comentario">
                    {citacao || comentado ? (
                      <div className="al-comentario" onFocus={() => setComentando(r.codigo)} onBlur={() => setComentando(null)}>
                        <Icone nome="comentario" tamanho={18} />
                        <CampoRico ref={comentario} rotulo="Comentário" dica="Comentário" classe="al-campo--comentario" valor={r.comentario} de={chaveDoAlvo(r.alvo)} aoMudar={acoes.comentar} folha={caixa} teto={teto} />
                      </div>
                    ) : null}
                  </Dobra>
                  {alvo?.tipo === "obra" && (ficha?.trabalhos.length || (e.esperandoAFicha && e.lista?.trabalhos.length)) ? (
                    <div className="al-tambem" data-esperando={e.esperandoAFicha ? "" : undefined}>
                      <Selecionar nome={trabalho ? `Também em ${trabalho}` : "Também em um trabalho"} marcado={!!tambem?.marcada} aoMudar={acoes.marcar} />
                      <span className="al-tambem__rotulo" aria-hidden="true" data-dica={trabalho} onClick={() => acoes.marcar(!tambem?.marcada)}>
                        Também em {trabalho ? <b>{trabalho}</b> : "um trabalho…"}
                      </span>
                      <BotaoDeIcone nome="Trocar de trabalho" icone="abrir-lista" altura={28} onClick={acoes.verOsTrabalhos} />
                    </div>
                  ) : null}
                </>
              ) : null}
              <Dobra nome="erro">
                {e.erro ? (
                  <p className="al-erro" role="alert">
                    {e.erro}
                  </p>
                ) : null}
              </Dobra>
              {algo ? (
                <div className="al-pe">
                  <EscolhaEntrePoucas
                    rotulo="Citação ou texto"
                    opcoes={[
                      { valor: "citacao", rotulo: "Citação" },
                      { valor: "texto", rotulo: "Texto" },
                    ]}
                    valor={r.tipo}
                    aoMudar={acoes.mudarOTipo}
                  />
                  <span className="al-alto__resto" />
                  <Botao variante="quieto" altura={28} onClick={acoes.descartar}>
                    Descartar
                  </Botao>
                  <Botao variante="principal" altura={28} data-dica="Ctrl+Enter" aria-keyshortcuts="Control+Enter" onClick={() => void acoes.salvar()}>
                    Salvar
                  </Botao>
                </div>
              ) : null}
            </div>
          )}
          {aberto && vendo !== "anotacao" && e.erro ? (
            <p className="al-erro" role="alert">
              {e.erro}
            </p>
          ) : null}
        </div>
      </Caixa>
    </div>
  );
}

/** O que abre e fecha sem que o resto saia do lugar de repente: fechada, a dobra continua na página, vazia e sem altura, e
 * movimentos.ts a leva de uma altura à outra. */
function Dobra({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="al-dobra" data-dobra={nome}>
      {children ? <div className="al-dobra__dentro">{children}</div> : null}
    </div>
  );
}

/** "p. [31]": o "p." só quando é mesmo uma página ("cap. 3" já diz o que é). */
function CampoDaPagina({ valor, aoMudar, aoAceitar }: { valor: string; aoMudar: (v: string) => void; aoAceitar: () => void }) {
  const l = lerPagina(valor);
  const ehPagina = !l.ok || !l.localizador || l.localizador.tipo === "pagina";
  return (
    <>
      {ehPagina ? (
        <span className="al-pagina__p" aria-hidden="true">
          p.
        </span>
      ) : null}
      <CampoDeTexto
        rotulo="Página"
        value={valor}
        onChange={aoMudar}
        autoComplete="off"
        spellCheck={false}
        onKeyDown={(ev) => {
          if ((ev.key !== "Enter" && ev.key !== "Tab") || ev.shiftKey || ev.ctrlKey || ev.altKey) return;
          ev.preventDefault();
          aoAceitar();
        }}
      />
    </>
  );
}

function ListaDeObras({ e, aoFechar }: { e: ReturnType<typeof useOPopUp>; aoFechar: () => void }) {
  const { lista, alvo, acoes, vendo, indoAgora } = e;
  const ancora = useRef<HTMLDivElement>(null);
  const itens = useMemo(() => {
    const escritas = new Set(lerRascunhos().filter((x) => !indoAgora(x.codigo)).map((x) => chaveDoAlvo(x.alvo)));
    const aqui = alvo && chaveDoAlvo(alvo);
    const linha = (l: LinhaDaTroca): ItemDoMenu => {
      const chave = chaveDoAlvo(l.alvo);
      const escrita = escritas.has(chave);
      return {
        tipo: "item",
        id: chave,
        rotulo: comAno(l),
        textoDeBusca: `${l.nome} ${l.ano} ${l.embaixo}`,
        ...(l.embaixo ? { dica: l.embaixo } : {}),
        ...(escrita ? { selo: "não salva" } : {}),
        soNaBusca: !l.recente && !escrita && chave !== aqui,
        marcado: chave === aqui,
        aoEscolher: () => void acoes.escolher(l.alvo, l),
      };
    };
    const grupo = (id: string, rotulo: string, linhas: LinhaDaTroca[] = []): ItemDoMenu[] => (linhas.length ? [{ tipo: "grupo", id, rotulo }, ...linhas.map(linha)] : []);
    return [
      ...grupo("g-obras", "Obras", lista?.obras),
      ...grupo("g-trabalhos", "Trabalhos", lista?.trabalhos),
      ...grupo("g-sem-obra", "Sem obra", lista?.semObra),
      { tipo: "item", id: "nova", rotulo: "Página nova, sem obra", icone: "trabalho", noPe: true, aoEscolher: () => void acoes.escolher({ tipo: "nova" }, PAGINA_NOVA) } satisfies ItemDoMenu,
    ];
  }, [lista, alvo, acoes, indoAgora]);
  return (
    <div ref={ancora} className="al-lista" data-vendo={vendo}>
      <Menu emPalco rotulo="Obras e trabalhos" busca={{ rotulo: "Buscar obra ou trabalho", semNada: "Nenhuma obra ou trabalho com essa busca" }} ancora={ancora} aoFechar={aoFechar} itens={itens} />
    </div>
  );
}
