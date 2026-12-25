// A tela Modelos (R6h; M-65, M-66; desenho R3e e R4b-4): a mesma lista da tela Trabalhos e da Biblioteca, com "Seus
// modelos" primeiro e "Do Apud" embaixo; as colunas "Vem de", "Estilo de citação" e "Usado em" (como ligação). Sem as
// frases de explicação de antes. "Novo modelo…" abre a janela que pergunta o nome, de onde o modelo vem (com o Em branco
// entre as bases) e como cita (R11a: de volta por decisão do Francisco, 21/12/2026, no lugar da R3e). O clique num modelo
// seu abre o Editor; num do Apud, a mesma janela, com ele marcado.
//
// O ⋯ de um modelo seu: Novo trabalho com este modelo, Editar…, Duplicar, Renomear…, Exportar…, Apagar… (em vermelho, com
// a confirmação de perda). O de um modelo do Apud: Novo trabalho com este modelo, Novo modelo a partir deste…. "Importar…"
// (ou arrastar o arquivo para a tela) confere o que chegou e pergunta antes de gravar (modelos/importar.ts).

import { useEffect, useMemo, useState, type DragEvent, type KeyboardEvent } from "react";
import { pastaDeModelos } from "../../arquivos/armazenamento";
import { AbelhaDaEspera } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import type { ModeloDaPessoa } from "../../modelos/da-pessoa";
import { modeloEmbutidoSeHouver, textosDosModelos } from "../../modelos/embutidos";
import { nomeDaCopia, problemaDoModelo, problemaDoNome, quemDependeDe } from "../../modelos/galeria";
import { lerOsTrabalhosDosModelos, type TrabalhoDaTelaModelos } from "../../modelos/ler-os-trabalhos";
import { estiloDeCitacaoNaLista, trabalhosDoModelo, usadoEmNaLista, vemDeNaLista } from "../../modelos/lista-dos-modelos";
import { NOME_DO_EM_BRANCO, type ModeloResolvido } from "../../modelos/tipos";
import { avisar } from "../../pecas/Aviso";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { Etiqueta } from "../../pecas/Etiqueta";
import { ConfirmacaoDePerda } from "../../pecas/Janela";
import { Janelinha } from "../../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Vazio } from "../../pecas/Vazio";
import { nomeEntreAspas } from "../../percurso/aspas";
import type { ModeloParaEditar } from "../EditorDeModelo";
import { fraseDeQuemVemDele } from "../JanelasDosModelos";
import { avisoDeImportado, avisoDeMandado, ehArquivoDeModelo, mandarModelo, planoDaImportacao } from "../mandar-e-importar";
import { lojaDeModelos, useModelos } from "../modelos-disponiveis";
import { JanelaDoNome } from "../trabalhos/JanelasDaTela";
import { JanelaDeImportarModelo } from "./JanelaDeImportarModelo";
import { JanelaDoNovoModelo } from "./JanelaDoNovoModelo";
import { basesDoNovoModelo } from "./novo-modelo";

interface Props {
  /** "Novo trabalho com este modelo": a janela "Novo trabalho", com ele escolhido. */
  aoUsar: (modelo: ModeloResolvido) => void;
  /** O Editor de modelo, num modelo seu (também logo depois de "Criar e editar"). */
  aoEditar: (alvo: ModeloParaEditar) => void;
  /** Um nome de "Usado em" foi clicado: abre aquele arquivo (dois trabalhos podem ter o mesmo nome). */
  aoAbrirTrabalho: (arquivo: string) => void;
  /** Só para os testes: os trabalhos de onde sai "Usado em". */
  lerTrabalhos?: () => Promise<TrabalhoDaTelaModelos[]>;
}

/** Uma linha da lista: um modelo seu (que pode não abrir), um arquivo que nem foi lido, ou um modelo do Apud. */
type Linha =
  | { tipo: "pessoa"; chave: string; nome: string; m: ModeloDaPessoa; problema?: string }
  | { tipo: "ilegivel"; chave: string; nome: string; erro: string }
  | { tipo: "apud"; chave: string; nome: string; m: ModeloResolvido };

type Aberto = { tipo: "menu"; linha: Linha; ancora: HTMLElement } | { tipo: "usado"; nome: string; trabalhos: TrabalhoDaTelaModelos[]; ancora: HTMLElement };

/** A janela aberta: o modelo novo (com a base marcada), o nome novo ou a confirmação de apagar. */
type JanelaAberta = { tipo: "novo"; base: ModeloResolvido } | { tipo: "renomear"; m: ModeloDaPessoa } | { tipo: "apagar"; m: ModeloDaPessoa };

const comPonto = (frase: string) => (/[.!?]$/.test(frase) ? frase : `${frase}.`);

export function TelaModelos({ aoUsar, aoEditar, aoAbrirTrabalho, lerTrabalhos = lerOsTrabalhosDosModelos }: Props) {
  const modelos = useModelos();
  const espera = useEspera(!modelos);
  const loja = lojaDeModelos();
  const [trabalhos, setTrabalhos] = useState<TrabalhoDaTelaModelos[] | null>(null);
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const [recebido, setRecebido] = useState<{ arquivo: string; texto: string; atualizar: boolean } | null>(null);
  const [soltando, setSoltando] = useState(false);
  // A linha que entra no Tab em cada lista (uma parada do Tab por lista; dentro, as setas andam).
  const [vez, setVez] = useState<Record<string, string>>({});

  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (t) => vivo && setTrabalhos(t),
      () => vivo && setTrabalhos([]),
    );
    return () => {
      vivo = false;
    };
  }, [lerTrabalhos]);

  const plano = useMemo(() => (recebido && modelos ? planoDaImportacao(recebido.texto, textosDosModelos(), modelos, recebido.atualizar) : null), [recebido, modelos]);
  // O plano "se atualizar", de onde sai a pergunta da janela (ela não pode sumir ao escolher "cópia").
  const planoSeAtualizar = useMemo(() => (recebido && modelos ? planoDaImportacao(recebido.texto, textosDosModelos(), modelos, true) : null), [recebido, modelos]);

  if (!modelos || espera.visivel)
    return (
      <p className="tm-procurando">
        {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
        Procurando os modelos{espera.visivel ? "" : "…"}
      </p>
    );

  const nomesDoApud = modelos.doApud.map((m) => m.identificacao.nome);
  const nomesDaPessoa = modelos.daPessoa.flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []));
  const abnt = modelos.doApud.find((m) => m.identificacao.nome === "ABNT") ?? modelos.doApud[0];
  /** O modelo de onde um modelo seu vem (para saber se o estilo de citação é dele). */
  const deCima = (m: ModeloResolvido) => {
    const ref = m.identificacao.herdaDe;
    if (!ref) return undefined;
    return modelos.doApud.find((x) => x.identificacao.nome === ref.nome) ?? modelos.daPessoa.find((x) => x.resolvido?.identificacao.nome === ref.nome)?.resolvido;
  };

  const daPessoa: Linha[] = [
    ...modelos.daPessoa.map((m): Linha => {
      const problema = problemaDoModelo(m);
      return { tipo: "pessoa", chave: m.arquivo, nome: m.modelo?.identificacao.nome ?? m.arquivo, m, ...(problema ? { problema } : {}) };
    }),
    ...modelos.ilegiveis.map((a): Linha => ({ tipo: "ilegivel", chave: a.arquivo, nome: a.arquivo, erro: a.erro })),
  ];
  const doApud: Linha[] = modelos.doApud.map((m) => ({ tipo: "apud", chave: `apud:${m.identificacao.id}`, nome: m.identificacao.nome, m }));

  // ---- as ações ----------------------------------------------------------------------------------------------------

  /** Um arquivo chegou (da janela "Abrir" ou arrastado): confere e deixa a pessoa decidir. Nada é gravado ainda. */
  const receber = (arquivo: string, texto: string) => {
    if (!ehArquivoDeModelo(arquivo)) {
      avisar({ texto: `“${arquivo}” não é um arquivo de modelo do Apud Editor (os modelos terminam em .apudmodelo).`, erro: true });
      return;
    }
    const r = planoDaImportacao(texto, textosDosModelos(), modelos, true);
    if (!r.ok) {
      avisar({ texto: `${arquivo}: ${comPonto(r.erro)}`, erro: true });
      return;
    }
    setRecebido({ arquivo, texto, atualizar: true });
  };

  const importar = async () => {
    try {
      const escolhido = await pastaDeModelos.escolherArquivo();
      if (escolhido) receber(escolhido.arquivo, escolhido.conteudo);
    } catch (e) {
      avisar({ texto: comPonto((e as Error).message), erro: true });
    }
  };

  const exportar = async (m: ModeloDaPessoa) => {
    try {
      const feito = await mandarModelo(m, modelos.daPessoa, pastaDeModelos);
      if (feito) avisar({ texto: avisoDeMandado(m.modelo!.identificacao.nome, feito) });
    } catch (e) {
      avisar({ texto: `Não consegui exportar o modelo: ${(e as Error).message}.`, erro: true });
    }
  };

  /** Duplicar não pergunta o nome (como na tela Trabalhos): a cópia ganha "(cópia)", e o aviso traz "Desfazer". */
  const duplicar = async (m: ModeloDaPessoa) => {
    if (!m.modelo) return;
    const nome = nomeDaCopia(m.modelo.identificacao.nome, [...nomesDoApud, ...nomesDaPessoa]);
    try {
      const criado = await loja.duplicar(m, nome);
      avisar({
        texto: `${nomeEntreAspas(nome)} foi criado.`,
        acoes: [{ rotulo: "Desfazer", aoClicar: () => void loja.apagar(criado).catch((e: unknown) => avisar({ texto: `Não consegui desfazer: ${(e as Error).message}.`, erro: true })) }],
      });
    } catch (e) {
      avisar({ texto: `Não consegui duplicar o modelo: ${(e as Error).message}.`, erro: true });
    }
  };

  const apagar = async (m: ModeloDaPessoa) => {
    setJanela(null);
    try {
      await loja.apagar(m);
      avisar({ texto: `O modelo ${nomeEntreAspas(m.modelo?.identificacao.nome ?? m.arquivo)} foi apagado.` });
    } catch (e) {
      avisar({ texto: `Não consegui apagar o modelo: ${(e as Error).message}.`, erro: true });
    }
  };

  /** O clique (ou o Enter) numa linha. */
  const abrir = (l: Linha) => {
    if (l.tipo === "apud") setJanela({ tipo: "novo", base: l.m });
    else if (l.tipo === "ilegivel") avisar({ texto: `Não consegui ler ${nomeEntreAspas(l.nome)}: ${comPonto(l.erro)}`, erro: true });
    else if (l.problema) avisar({ texto: `Não dá para usar o modelo ${nomeEntreAspas(l.nome)}: ${comPonto(l.problema)}`, erro: true });
    else aoEditar({ daPessoa: l.m });
  };

  const itensDe = (l: Linha): ItemDoMenu[] => {
    if (l.tipo === "apud")
      return [
        { tipo: "item", id: "usar", rotulo: "Novo trabalho com este modelo", icone: "novo", aoEscolher: () => aoUsar(l.m) },
        { tipo: "item", id: "novo-modelo", rotulo: "Novo modelo a partir deste…", icone: "duplicar", aoEscolher: () => setJanela({ tipo: "novo", base: l.m }) },
      ];
    if (l.tipo === "ilegivel") return [];
    const m = l.m;
    const usavel = !!m.resolvido;
    return [
      { tipo: "item", id: "usar", rotulo: "Novo trabalho com este modelo", icone: "novo", desativado: !usavel, aoEscolher: () => aoUsar(m.resolvido!) },
      { tipo: "item", id: "editar", rotulo: "Editar…", icone: "renomear", atalho: "Enter", desativado: !usavel, aoEscolher: () => aoEditar({ daPessoa: m }) },
      { tipo: "separador", id: "s1" },
      { tipo: "item", id: "duplicar", rotulo: "Duplicar", icone: "duplicar", desativado: !m.modelo, aoEscolher: () => void duplicar(m) },
      { tipo: "item", id: "renomear", rotulo: "Renomear…", icone: "renomear", atalho: "F2", desativado: !m.modelo, aoEscolher: () => setJanela({ tipo: "renomear", m }) },
      { tipo: "item", id: "exportar", rotulo: "Exportar…", icone: "exportar", desativado: !usavel, aoEscolher: () => void exportar(m) },
      { tipo: "separador", id: "s2" },
      { tipo: "item", id: "apagar", rotulo: "Apagar…", icone: "apagar", atalho: "Delete", perigoso: true, aoEscolher: () => setJanela({ tipo: "apagar", m }) },
    ];
  };

  // ---- o teclado: cada lista é uma parada do Tab; as setas andam, Enter abre, a tecla de menu abre o ⋯ -------------

  const teclar = (e: KeyboardEvent<HTMLUListElement>, lista: string, linhas: Linha[]) => {
    const itens = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-item]"));
    const i = itens.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const l = linhas[i];
    const ir = (j: number) => {
      e.preventDefault();
      const alvo = itens[Math.max(0, Math.min(itens.length - 1, j))];
      setVez((v) => ({ ...v, [lista]: alvo.dataset.item! }));
      alvo.focus();
    };
    if (e.key === "ArrowDown") ir(i + 1);
    else if (e.key === "ArrowUp") ir(i - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(itens.length - 1);
    else if ((e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) && l.tipo !== "ilegivel") {
      e.preventDefault();
      const mais = itens[i].closest("li")?.querySelector<HTMLElement>("[data-mais]");
      if (mais) setAberto({ tipo: "menu", linha: l, ancora: mais });
    } else if (e.key === "F2" && l.tipo === "pessoa" && l.m.modelo) {
      e.preventDefault();
      setJanela({ tipo: "renomear", m: l.m });
    } else if (e.key === "Delete" && l.tipo === "pessoa") {
      e.preventDefault();
      setJanela({ tipo: "apagar", m: l.m });
    }
  };

  const linhaDaLista = (lista: string, l: Linha, primeira: boolean) => {
    const resolvido = l.tipo === "apud" ? l.m : l.tipo === "pessoa" ? l.m.resolvido : undefined;
    const lido = l.tipo === "apud" ? l.m : l.tipo === "pessoa" ? l.m.modelo : undefined;
    const usado = resolvido && trabalhos ? trabalhosDoModelo(resolvido.identificacao.id, trabalhos) : null;
    const estilo = resolvido ? estiloDeCitacaoNaLista(resolvido, l.tipo === "pessoa" ? deCima(resolvido) : undefined) : "";
    const naoAbre = l.tipo === "ilegivel" || (l.tipo === "pessoa" && !!l.problema);
    const menuAberto = aberto?.tipo === "menu" && aberto.linha.chave === l.chave;
    const naVez = (vez[lista] ?? null) === l.chave || (!vez[lista] && primeira);
    return (
      <li key={l.chave} className="tm-linha" data-nao-abre={naoAbre ? "" : undefined}>
        <button type="button" className="tm-item" data-item={l.chave} tabIndex={naVez ? 0 : -1} onFocus={() => setVez((v) => ({ ...v, [lista]: l.chave }))} onClick={() => abrir(l)}>
          <span className="tm-col-nome tm-linha__nome">{l.nome}</span>
          <span className="tm-col-vem" data-dica={lido ? vemDeNaLista(lido, l.tipo === "apud") : undefined}>{lido ? vemDeNaLista(lido, l.tipo === "apud") : ""}</span>
          <span className="tm-col-estilo" data-dica={estilo || undefined}>
            {estilo}
          </span>
        </button>
        {naoAbre ? (
          <span className="tm-linha__marcas" data-dica={l.tipo === "ilegivel" ? l.erro : l.tipo === "pessoa" ? l.problema : undefined}>
            <Etiqueta tom="cinza">Não abre</Etiqueta>
          </span>
        ) : null}
        <span className="tm-col-usado">
          {usado === null ? null : usado.length === 0 ? (
            <span className="tm-usado-nenhum">{usadoEmNaLista(0)}</span>
          ) : (
            <button
              type="button"
              className="tm-usado"
              aria-haspopup="dialog"
              aria-expanded={aberto?.tipo === "usado" && aberto.nome === l.nome}
              onClick={(e) => {
                const el = e.currentTarget;
                setAberto((a) => (a?.tipo === "usado" && a.nome === l.nome ? null : { tipo: "usado", nome: l.nome, trabalhos: usado, ancora: el }));
              }}
            >
              {usadoEmNaLista(usado.length)}
            </button>
          )}
        </span>
        <span className="tm-mais">
          {l.tipo === "ilegivel" ? null : (
            <BotaoDeIcone
              nome={`Mais opções de ${l.nome}`}
              icone="mais"
              data-mais=""
              aria-haspopup="menu"
              aria-expanded={menuAberto}
              ligado={menuAberto}
              onClick={(e) => {
                const el = e.currentTarget;
                setAberto((a) => (a?.tipo === "menu" && a.linha.chave === l.chave ? null : { tipo: "menu", linha: l, ancora: el }));
              }}
            />
          )}
        </span>
      </li>
    );
  };

  const lista = (id: string, rotulo: string, linhas: Linha[]) => (
    <div className="tm-lista">
      <div className="tm-lista__cabeca" aria-hidden="true">
        <span className="tm-col-nome">Nome</span>
        <span className="tm-col-vem">Vem de</span>
        <span className="tm-col-estilo">Estilo de citação</span>
        <span className="tm-col-usado">Usado em</span>
        <span />
      </div>
      <ul className="tm-linhas" aria-label={rotulo} onKeyDown={(e) => teclar(e, id, linhas)}>
        {linhas.map((l, i) => linhaDaLista(id, l, i === 0))}
      </ul>
    </div>
  );

  // Arrastar o arquivo do modelo para a tela (como o Zotero: arrastar para importar).
  const comArquivos = (e: DragEvent) => [...e.dataTransfer.types].includes("Files");
  const aoSoltar = async (e: DragEvent) => {
    if (!comArquivos(e)) return;
    e.preventDefault();
    setSoltando(false);
    const arquivo = e.dataTransfer.files[0];
    if (!arquivo) return;
    try {
      receber(arquivo.name, await arquivo.text());
    } catch (erro) {
      avisar({ texto: `Não consegui ler “${arquivo.name}”: ${(erro as Error).message}.`, erro: true });
    }
  };

  const janelaDeApagar = janela?.tipo === "apagar" ? janela.m : null;
  const usadosDoApagado = janelaDeApagar?.resolvido && trabalhos ? trabalhosDoModelo(janelaDeApagar.resolvido.identificacao.id, trabalhos).length : 0;

  return (
    <div
      className="tt-tela tm-tela"
      data-soltando={soltando ? "" : undefined}
      onDragEnter={(e) => comArquivos(e) && setSoltando(true)}
      onDragOver={(e) => {
        if (!comArquivos(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setSoltando(true);
      }}
      onDragLeave={(e) => {
        // Só apaga a área quando o arquivo sai da tela (e não ao passar de uma linha para outra).
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSoltando(false);
      }}
      onDrop={(e) => void aoSoltar(e)}
    >
      <div className="tt-cabeca">
        <h1 className="tt-cabeca__titulo">Modelos</h1>
        <span className="tt-cabeca__resto" />
        <Botao altura={36} icone="importar" onClick={() => void importar()}>
          Importar…
        </Botao>
        <Botao altura={36} variante="principal" icone="novo" onClick={() => abnt && setJanela({ tipo: "novo", base: abnt })}>
          Novo modelo…
        </Botao>
      </div>

      <section className="tt-secao" aria-labelledby="tm-titulo-seus">
        <div className="tt-secao__cabeca">
          <h2 id="tm-titulo-seus" className="tt-secao__titulo">
            Seus modelos
          </h2>
        </div>
        {daPessoa.length === 0 ? <Vazio titulo="Nenhum modelo seu ainda" tamanho={64} nivel={3} /> : lista("pessoa", "Seus modelos", daPessoa)}
      </section>

      <section className="tt-secao" aria-labelledby="tm-titulo-apud">
        <div className="tt-secao__cabeca">
          <h2 id="tm-titulo-apud" className="tt-secao__titulo">
            Do Apud
          </h2>
        </div>
        {lista("apud", "Modelos do Apud", doApud)}
      </section>

      {soltando ? (
        <div className="tm-solta" aria-hidden="true">
          Solte o arquivo do modelo aqui
        </div>
      ) : null}

      {aberto?.tipo === "menu" ? (
        <Menu key={aberto.linha.chave} rotulo={`Mais opções de ${aberto.linha.nome}`} largura={264} ancora={{ current: aberto.ancora }} itens={itensDe(aberto.linha)} aoFechar={() => setAberto(null)} />
      ) : null}
      {aberto?.tipo === "usado" ? (
        <Janelinha nome={`Trabalhos que usam ${aberto.nome}`} titulo="Usado em" apoio={usadoEmNaLista(aberto.trabalhos.length)} ancora={{ current: aberto.ancora }} largura={300} aoFechar={() => setAberto(null)}>
          <ul className="tm-usado-lista">
            {aberto.trabalhos.map((t) => (
              <li key={t.arquivo}>
                <button
                  type="button"
                  className="tm-usado-link"
                  data-dica={`Abrir “${t.nome}”`}
                  onClick={() => {
                    setAberto(null);
                    aoAbrirTrabalho(t.arquivo);
                  }}
                >
                  {t.nome}
                </button>
              </li>
            ))}
          </ul>
        </Janelinha>
      ) : null}

      {janela?.tipo === "novo" ? (
        <JanelaDoNovoModelo
          bases={basesDoNovoModelo(modelos.doApud, modeloEmbutidoSeHouver(NOME_DO_EM_BRANCO), modelos.daPessoa)}
          baseInicial={janela.base}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
          aoCancelar={() => setJanela(null)}
          aoCriar={async (novo, editar) => {
            const criado = await loja.criar(novo);
            setJanela(null);
            if (editar) aoEditar({ daPessoa: criado });
            else avisar({ texto: `${nomeEntreAspas(novo.identificacao.nome)} foi criado.` });
          }}
        />
      ) : null}
      {janela?.tipo === "renomear" && janela.m.modelo ? (
        <JanelaDoNome
          titulo="Renomear o modelo"
          rotuloDoCampo="Nome do modelo"
          inicial={janela.m.modelo.identificacao.nome}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa, janela.m.modelo!.identificacao.nome)}
          botao="Renomear"
          aoCancelar={() => setJanela(null)}
          aoConfirmar={async (nome) => {
            if (nome.trim() !== janela.m.modelo!.identificacao.nome) await loja.renomear(janela.m, nome.trim());
            setJanela(null);
          }}
        />
      ) : null}
      {janelaDeApagar ? (
        <ConfirmacaoDePerda
          titulo={`Apagar o modelo ${nomeEntreAspas(janelaDeApagar.modelo?.identificacao.nome ?? janelaDeApagar.arquivo)}?`}
          frase="Não dá para desfazer."
          rotuloDoPerigo="Apagar o modelo"
          aoConfirmar={() => void apagar(janelaDeApagar)}
          aoCancelar={() => setJanela(null)}
        >
          <div className="tm-apagar">
            <p>
              {usadosDoApagado === 0
                ? "Nenhum trabalho usa este modelo."
                : `${usadosDoApagado === 1 ? "O trabalho feito com ele continua igual" : `Os ${usadosDoApagado} trabalhos feitos com ele continuam iguais`}: cada trabalho leva uma cópia do modelo.`}
            </p>
            {janelaDeApagar.modelo ? <p>{fraseDeQuemVemDele(janelaDeApagar.modelo.identificacao.nome, quemDependeDe(janelaDeApagar.modelo.identificacao.id, modelos.daPessoa))}</p> : null}
          </div>
        </ConfirmacaoDePerda>
      ) : null}

      {recebido && plano?.ok && planoSeAtualizar?.ok ? (
        <JanelaDeImportarModelo
          arquivo={recebido.arquivo}
          plano={plano.plano}
          planoSeAtualizar={planoSeAtualizar.plano}
          atualizar={recebido.atualizar}
          aoMudarAtualizar={(atualizar) => setRecebido({ ...recebido, atualizar })}
          aoCancelar={() => setRecebido(null)}
          aoImportar={async () => {
            await loja.importar(plano.plano);
            setRecebido(null);
            avisar({ texto: avisoDeImportado(plano.plano) });
          }}
        />
      ) : null}
    </div>
  );
}
