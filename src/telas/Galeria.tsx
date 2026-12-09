import { useMemo, useState, type DragEvent } from "react";
import { enderecoDaImagem } from "../editor/imagens";
import { Icone } from "../editor/icones";
import { FavoApagado, AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { comEstiloImportado, modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import type { ModeloDaPessoa } from "../modelos/da-pessoa";
import { descricaoDoModeloDoApud, linhasDoCartao, nomeParaAPessoa, nomeDaCopia, problemaDoModelo, problemaDoNome, quemDependeDe } from "../modelos/galeria";
import type { ModeloResolvido } from "../modelos/tipos";
import { AVISO_DO_ESTILO_DA_REVISTA } from "./estilo-da-revista";
import { JanelaDoNovoModelo, NOME_DO_EM_BRANCO } from "./JanelaDoNovoModelo";
import { JanelaDeApagar, JanelaDoNome } from "./JanelasDosModelos";
import type { ModeloParaEditar } from "./EditorDeModelo";
import MenuSuspenso from "./MenuSuspenso";
import type { ItemDeMenu } from "./menus";
import { lojaDeModelos, useModelos } from "./modelos-disponiveis";
import { pastaDeModelos } from "../arquivos/armazenamento";
import { estilosEmbutidos, modeloEmbutidoSeHouver, textosDosModelos } from "../modelos/embutidos";
import { comoCitarNoEditor, modeloComComoCitar } from "../referencias/como-citar";
import JanelaDeImportar from "./JanelaDeImportar";
import { avisoDeImportado, avisoDeMandado, ehArquivoDeModelo, mandarModelo, planoDaImportacao } from "./mandar-e-importar";

interface Props {
  /** "Usar este modelo": abre o assistente com ele escolhido. */
  aoUsar: (modelo: ModeloResolvido) => void;
  /** "Editar o modelo" (4b-6a): abre o Editor de modelo. */
  aoEditar?: (alvo: ModeloParaEditar) => void;
}

/** Uma janela aberta na galeria. */
type Pedido =
  | { tipo: "novo"; base?: ModeloResolvido }
  | { tipo: "duplicar"; modelo: ModeloDaPessoa }
  | { tipo: "renomear"; modelo: ModeloDaPessoa }
  | { tipo: "apagar"; modelo: ModeloDaPessoa };

/**
 * A galeria dos modelos (parte 4b-1, escolha do Francisco): a aba "Modelos"
 * do Painel, com os modelos do Apud e os da pessoa em cartões, como no
 * protótipo, numa página só. Cada cartão tem "Usar este modelo" e o menu ⋯.
 *
 * Desde a 4b-3 também manda e recebe modelos (decisão 6): "Mandar…" no ⋯ grava
 * o arquivo .apudmodelo onde a pessoa escolher (janela do Windows), e
 * "Importar…" (ou arrastar o arquivo para a página) confere o que chegou e
 * pergunta o que fazer antes de gravar. A conta é de modelos/importar.ts.
 */
export default function Galeria({ aoUsar, aoEditar }: Props) {
  const modelos = useModelos();
  const esperaDosModelos = useEspera(!modelos);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Um problema ao mandar ou importar (a faixa vermelha), e o arquivo recebido que espera a pessoa decidir.
  const [problema, setProblema] = useState<string | null>(null);
  const [recebido, setRecebido] = useState<{ arquivo: string; texto: string; atualizar: boolean } | null>(null);
  // Um arquivo está sendo arrastado por cima da página (para acender a área de soltar).
  const [soltando, setSoltando] = useState(false);
  const loja = lojaDeModelos();
  const plano = useMemo(
    () => (recebido && modelos ? planoDaImportacao(recebido.texto, textosDosModelos(), modelos, recebido.atualizar) : null),
    [recebido, modelos],
  );
  // O plano "se atualizar", de onde sai a pergunta da janela (ela não pode sumir ao escolher "cópia").
  const planoSeAtualizar = useMemo(
    () => (recebido && modelos ? planoDaImportacao(recebido.texto, textosDosModelos(), modelos, true) : null),
    [recebido, modelos],
  );

  if (!modelos || esperaDosModelos.visivel)
    return (
      <p className="vazio">
        {esperaDosModelos.visivel && <AbelhaDaEspera pronto={esperaDosModelos.pronto} aoTerminar={esperaDosModelos.terminou} />}
        Procurando os modelos{esperaDosModelos.visivel ? "" : "…"}
      </p>
    );

  const nomesDoApud = modelos.doApud.map((m) => m.identificacao.nome);
  const nomesDaPessoa = modelos.daPessoa.flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []));
  const emBranco = modeloEmbutidoSeHouver(NOME_DO_EM_BRANCO);
  const bases = [...modelos.doApud, ...(emBranco ? [emBranco] : []), ...modelos.daPessoa.flatMap((m) => (m.resolvido ? [m.resolvido] : []))];
  const fechar = () => setPedido(null);
  const pedir = (p: Pedido) => {
    setAviso(null);
    setProblema(null);
    setPedido(p);
  };

  /** Um arquivo chegou (da janela "Abrir" ou arrastado): confere e deixa a pessoa decidir. Nada é gravado ainda. */
  const receber = (arquivo: string, texto: string) => {
    setAviso(null);
    setProblema(null);
    if (!ehArquivoDeModelo(arquivo)) {
      setProblema(`“${arquivo}” não é um arquivo de modelo do Apud (os modelos terminam em .apudmodelo).`);
      return;
    }
    const r = planoDaImportacao(texto, textosDosModelos(), modelos, true);
    if (!r.ok) {
      setProblema(`${arquivo}: ${comPonto(r.erro)}`);
      return;
    }
    setRecebido({ arquivo, texto, atualizar: true });
  };

  const importar = async () => {
    setAviso(null);
    setProblema(null);
    try {
      const escolhido = await pastaDeModelos.escolherArquivo();
      if (escolhido) receber(escolhido.arquivo, escolhido.conteudo);
    } catch (e) {
      setProblema(comPonto((e as Error).message));
    }
  };

  const mandar = async (m: ModeloDaPessoa) => {
    setAviso(null);
    setProblema(null);
    try {
      const feito = await mandarModelo(m, modelos.daPessoa, pastaDeModelos);
      if (feito) setAviso(avisoDeMandado(m.modelo!.identificacao.nome, feito));
    } catch (e) {
      setProblema(`Não consegui mandar o modelo: ${(e as Error).message}.`);
    }
  };

  // Arrastar o arquivo do modelo para a página (como o Zotero: arrastar para importar).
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
      setProblema(`Não consegui ler “${arquivo.name}”: ${(erro as Error).message}.`);
    }
  };

  const itensDoApud = (m: ModeloResolvido): ItemDeMenu[] => [
    { tipo: "acao", id: "usar", rotulo: "Usar este modelo", aoEscolher: () => aoUsar(m) },
    ...(aoEditar ? ([{ tipo: "acao", id: "editar", rotulo: "Editar o modelo", aoEscolher: () => aoEditar({ doApud: m }) }] satisfies ItemDeMenu[]) : []),
    { tipo: "acao", id: "novo", rotulo: "Novo modelo a partir deste…", aoEscolher: () => pedir({ tipo: "novo", base: m }) },
  ];
  const itensDaPessoa = (m: ModeloDaPessoa): ItemDeMenu[] => [
    ...(m.resolvido
      ? ([
          { tipo: "acao", id: "usar", rotulo: "Usar este modelo", aoEscolher: () => aoUsar(m.resolvido!) },
          ...(aoEditar ? ([{ tipo: "acao", id: "editar", rotulo: "Editar o modelo", aoEscolher: () => aoEditar({ daPessoa: m }) }] satisfies ItemDeMenu[]) : []),
          { tipo: "acao", id: "novo", rotulo: "Novo modelo a partir deste…", aoEscolher: () => pedir({ tipo: "novo", base: m.resolvido }) },
          { tipo: "separador", id: "sep" },
        ] satisfies ItemDeMenu[])
      : []),
    ...(m.modelo
      ? ([
          { tipo: "acao", id: "duplicar", rotulo: "Duplicar…", aoEscolher: () => pedir({ tipo: "duplicar", modelo: m }) },
          { tipo: "acao", id: "renomear", rotulo: "Renomear…", aoEscolher: () => pedir({ tipo: "renomear", modelo: m }) },
        ] satisfies ItemDeMenu[])
      : []),
    ...(m.resolvido ? ([{ tipo: "acao", id: "mandar", rotulo: "Mandar…", aoEscolher: () => void mandar(m) }] satisfies ItemDeMenu[]) : []),
    { tipo: "acao", id: "apagar", rotulo: "Apagar…", aoEscolher: () => pedir({ tipo: "apagar", modelo: m }) },
  ];

  return (
    <div
      className={`galeria ${soltando ? "soltando" : ""}`}
      onDragEnter={(e) => comArquivos(e) && setSoltando(true)}
      onDragOver={(e) => {
        if (!comArquivos(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setSoltando(true);
      }}
      onDragLeave={(e) => {
        // Só apaga a área quando o arquivo sai da página (e não ao passar de um cartão para outro).
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSoltando(false);
      }}
      onDrop={(e) => void aoSoltar(e)}
    >
      <div className="painel-cabecalho">
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1>Modelos</h1>
          <p className="dica-grande">Um modelo guarda como cada elemento do texto deve ficar. Você usa, ajusta e guarda os seus.</p>
        </div>
        <button type="button" className="btn grande" onClick={() => void importar()}>
          Importar…
        </button>
        <button type="button" className="btn grande" onClick={() => pedir({ tipo: "novo" })}>
          Novo modelo…
        </button>
      </div>

      {problema && (
        <div className="faixa-erro caixa" role="alert">
          <span>{problema}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setProblema(null)}>
            Fechar aviso
          </button>
        </div>
      )}

      {aviso && (
        <div className="faixa-ok caixa" role="status">
          <span>{aviso}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setAviso(null)}>
            Fechar aviso
          </button>
        </div>
      )}

      <h2 className="gl-secao">Do Apud</h2>
      <div className="gl-grade">
        {modelos.doApud.map((m) => (
          <article key={m.identificacao.id} className="gl-cartao" aria-label={m.identificacao.nome}>
            <Miniatura />
            <div className="gl-cabeca">
              <div className="gl-nome">
                <b>{m.identificacao.nome}</b>
                <span className="gl-linha">{descricaoDoModeloDoApud(m)}</span>
              </div>
              <MenuSuspenso rotulo={<Icone nome="pontos" />} rotuloAcessivel={`Mais opções de ${m.identificacao.nome}`} classeDoBotao="btn quadrado gl-mais" lado="direita" itens={() => itensDoApud(m)} />
            </div>
            <button type="button" className="btn primario gl-usar" onClick={() => aoUsar(m)}>
              Usar este modelo
            </button>
          </article>
        ))}
      </div>

      <h2 className="gl-secao">Seus modelos</h2>
      {modelos.daPessoa.length === 0 && modelos.ilegiveis.length === 0 ? (
        <div className="tabela">
          <div className="vazio vazio-com-favo">
            <FavoApagado altura={72} />
            <p>
              Nenhum modelo seu ainda. Num trabalho, use Modelo › “Salvar como modelo…”, ou clique em “Novo modelo…” para fazer um a partir de outro.
            </p>
          </div>
        </div>
      ) : (
        <div className="gl-grade">
          {modelos.daPessoa.map((m) => {
            const problema = problemaDoModelo(m);
            const nome = m.modelo?.identificacao.nome ?? m.arquivo;
            return (
              <article key={m.arquivo} className={`gl-cartao ${problema ? "com-problema" : ""}`} aria-label={nome}>
                <Miniatura logo={m.resolvido?.dadosDaInstituicao?.logo} />
                <div className="gl-cabeca">
                  <div className="gl-nome">
                    <b>{nome}</b>
                    {linhasDoCartao(m).map((l) => (
                      <span key={l} className="gl-linha">
                        {l}
                      </span>
                    ))}
                  </div>
                  <MenuSuspenso rotulo={<Icone nome="pontos" />} rotuloAcessivel={`Mais opções de ${nome}`} classeDoBotao="btn quadrado gl-mais" lado="direita" itens={() => itensDaPessoa(m)} />
                </div>
                {problema ? (
                  <p className="gl-problema">Não dá para usar este modelo: {problema}.</p>
                ) : (
                  <button type="button" className="btn primario gl-usar" onClick={() => aoUsar(m.resolvido!)}>
                    Usar este modelo
                  </button>
                )}
              </article>
            );
          })}
          {modelos.ilegiveis.map((a) => (
            <article key={a.arquivo} className="gl-cartao com-problema" aria-label={a.arquivo}>
              <Miniatura />
              <div className="gl-nome">
                <b>{a.arquivo}</b>
              </div>
              <p className="gl-problema">Não consegui ler este arquivo: {a.erro}.</p>
            </article>
          ))}
        </div>
      )}

      <p className="dica-grande rodape-painel">
        Os seus modelos ficam na pasta Modelos, dentro da pasta dos trabalhos, como arquivos .apudmodelo. Para receber um modelo de alguém, clique em “Importar…” ou arraste o arquivo para esta página.
      </p>

      {pedido?.tipo === "novo" && (
        <JanelaDoNovoModelo
          bases={bases}
          baseInicial={pedido.base ?? modelos.doApud.find((m) => m.identificacao.nome === "ABNT") ?? bases[0]}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
          aoCancelar={fechar}
          comEditar={!!aoEditar}
          aoCriar={async (nome, base, estilo, editar, forma) => {
            let novo = modeloAPartirDe(base, nome);
            // "Como citar" (14b-2): o sistema ou o estilo pronto, como no Editor de modelo.
            const como = forma ? comoCitarNoEditor(base, base) : undefined;
            if (forma && como) {
              const r = modeloComComoCitar(base, novo, como, forma, estilosEmbutidos());
              if (!r.ok) throw new Error(r.erro);
              novo = r.modelo;
            }
            const criado = await loja.criar(estilo ? comEstiloImportado(novo, estilo.estilo) : novo);
            fechar();
            // "Criar e editar": o modelo novo abre no Editor de modelo (pedido do Francisco, 03/12/2026).
            if (editar && aoEditar) return aoEditar({ daPessoa: criado });
            setAviso(
              `O modelo “${nome}” foi criado a partir de ${nomeParaAPessoa(base.identificacao)}` +
                (estilo ? `, com o estilo “${estilo.estilo.ficha.titulo}”. ${AVISO_DO_ESTILO_DA_REVISTA}` : forma && como ? `, citando como ${como.opcoes.find((o) => o.id === forma)?.rotulo ?? "escolhido"}.` : "."),
            );
          }}
        />
      )}
      {pedido?.tipo === "duplicar" && (
        <JanelaDoNome
          titulo="Duplicar o modelo"
          explicacao="A cópia é um modelo novo, com os mesmos valores. Mudar um não muda o outro."
          inicial={nomeDaCopia(pedido.modelo.modelo!.identificacao.nome, nomesDaPessoa)}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
          botao="Duplicar"
          aoCancelar={fechar}
          aoConfirmar={async (nome) => {
            await loja.duplicar(pedido.modelo, nome);
            fechar();
          }}
        />
      )}
      {pedido?.tipo === "renomear" && (
        <JanelaDoNome
          titulo="Renomear o modelo"
          explicacao="Os trabalhos feitos com ele passam a mostrar o nome novo quando você os abrir, com as escolhas que já tinham."
          inicial={pedido.modelo.modelo!.identificacao.nome}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa, pedido.modelo.modelo!.identificacao.nome)}
          botao="Renomear"
          aoCancelar={fechar}
          aoConfirmar={async (nome) => {
            if (nome !== pedido.modelo.modelo!.identificacao.nome) await loja.renomear(pedido.modelo, nome);
            fechar();
          }}
        />
      )}
      {pedido?.tipo === "apagar" && (
        <JanelaDeApagar
          nome={pedido.modelo.modelo?.identificacao.nome ?? pedido.modelo.arquivo}
          vemDele={pedido.modelo.modelo ? quemDependeDe(pedido.modelo.modelo.identificacao.id, modelos.daPessoa) : []}
          aoCancelar={fechar}
          aoConfirmar={async () => {
            await loja.apagar(pedido.modelo);
            fechar();
          }}
        />
      )}
      {soltando && (
        <div className="gl-solta" aria-hidden="true">
          <b>Solte o arquivo do modelo aqui</b>
        </div>
      )}

      {recebido && plano?.ok && planoSeAtualizar?.ok && (
        <JanelaDeImportar
          arquivo={recebido.arquivo}
          plano={plano.plano}
          planoSeAtualizar={planoSeAtualizar.plano}
          atualizar={recebido.atualizar}
          aoMudarAtualizar={(atualizar) => setRecebido({ ...recebido, atualizar })}
          aoCancelar={() => setRecebido(null)}
          aoImportar={async () => {
            await loja.importar(plano.plano);
            setRecebido(null);
            setAviso(avisoDeImportado(plano.plano));
          }}
        />
      )}
    </div>
  );
}

/** A frase termina em ponto, sem repetir o que já vem com ele. */
const comPonto = (frase: string) => (/[.!?]$/.test(frase) ? frase : `${frase}.`);

/** O desenho pequeno de uma página no alto do cartão, com a logo do modelo quando ele tem. */
function Miniatura({ logo }: { logo?: Parameters<typeof enderecoDaImagem>[0] }) {
  return (
    <div className="gl-miniatura" aria-hidden="true">
      {logo ? <img src={enderecoDaImagem(logo)} alt="" /> : <i className="gl-titulo" />}
      <i />
      <i />
      <i className="curta" />
      <i />
      <i className="curta" />
    </div>
  );
}
