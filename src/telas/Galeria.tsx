import { useState } from "react";
import { enderecoDaImagem } from "../editor/imagens";
import { Icone } from "../editor/icones";
import { FavoApagado } from "../marca/Marca";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import type { ModeloDaPessoa } from "../modelos/da-pessoa";
import { descricaoDoModeloDoApud, linhasDoCartao, nomeComVersao, nomeDaCopia, problemaDoModelo, problemaDoNome } from "../modelos/galeria";
import type { ModeloResolvido } from "../modelos/tipos";
import { JanelaDeApagar, JanelaDoNome } from "./JanelasDosModelos";
import MenuSuspenso from "./MenuSuspenso";
import type { ItemDeMenu } from "./menus";
import { lojaDeModelos, useModelos } from "./modelos-disponiveis";

interface Props {
  /** "Usar este modelo": abre o assistente com ele escolhido. */
  aoUsar: (modelo: ModeloResolvido) => void;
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
 */
export default function Galeria({ aoUsar }: Props) {
  const modelos = useModelos();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const loja = lojaDeModelos();

  if (!modelos) return <p className="vazio">Procurando os modelos…</p>;

  const nomesDoApud = modelos.doApud.map((m) => m.identificacao.nome);
  const nomesDaPessoa = modelos.daPessoa.flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []));
  const bases = [...modelos.doApud, ...modelos.daPessoa.flatMap((m) => (m.resolvido ? [m.resolvido] : []))];
  const fechar = () => setPedido(null);
  const pedir = (p: Pedido) => {
    setAviso(null);
    setPedido(p);
  };

  const itensDoApud = (m: ModeloResolvido): ItemDeMenu[] => [
    { tipo: "acao", id: "usar", rotulo: "Usar este modelo", aoEscolher: () => aoUsar(m) },
    { tipo: "acao", id: "novo", rotulo: "Novo modelo a partir deste…", aoEscolher: () => pedir({ tipo: "novo", base: m }) },
  ];
  const itensDaPessoa = (m: ModeloDaPessoa): ItemDeMenu[] => [
    ...(m.resolvido
      ? ([
          { tipo: "acao", id: "usar", rotulo: "Usar este modelo", aoEscolher: () => aoUsar(m.resolvido!) },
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
    { tipo: "acao", id: "apagar", rotulo: "Apagar…", aoEscolher: () => pedir({ tipo: "apagar", modelo: m }) },
  ];

  return (
    <>
      <div className="painel-cabecalho">
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1>Modelos</h1>
          <p className="dica-grande">Um modelo guarda como cada elemento do texto deve ficar. Você usa, ajusta e guarda os seus.</p>
        </div>
        <button type="button" className="btn grande" onClick={() => pedir({ tipo: "novo" })}>
          Novo modelo…
        </button>
      </div>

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

      <p className="dica-grande rodape-painel">Os seus modelos ficam na pasta Modelos, dentro da pasta dos trabalhos, como arquivos .apudmodelo.</p>

      {pedido?.tipo === "novo" && (
        <JanelaDoNovoModelo
          bases={bases}
          baseInicial={pedido.base ?? modelos.doApud.find((m) => m.identificacao.nome === "ABNT") ?? bases[0]}
          problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
          aoCancelar={fechar}
          aoCriar={async (nome, base) => {
            await loja.criar(modeloAPartirDe(base, nome));
            fechar();
            setAviso(`O modelo “${nome}” foi criado a partir de ${nomeComVersao(base.identificacao)}.`);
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
          aoCancelar={fechar}
          aoConfirmar={async () => {
            await loja.apagar(pedido.modelo);
            fechar();
          }}
        />
      )}
    </>
  );
}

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

/** "Novo modelo…": o nome e o modelo de onde ele vem (a base). O estilo de uma revista chega na 4b-4. */
function JanelaDoNovoModelo({
  bases,
  baseInicial,
  problema,
  aoCriar,
  aoCancelar,
}: {
  bases: ModeloResolvido[];
  baseInicial: ModeloResolvido;
  problema: (nome: string) => string | undefined;
  aoCriar: (nome: string, base: ModeloResolvido) => Promise<void>;
  aoCancelar: () => void;
}) {
  const [base, setBase] = useState(baseInicial);
  return (
    <JanelaDoNome
      titulo="Novo modelo"
      explicacao="O modelo novo começa igual ao modelo de onde vem e guarda só o que você mudar nele. Quando a base ganhar uma revisão, os seus trabalhos perguntam se querem a mudança."
      inicial=""
      problema={problema}
      botao="Criar o modelo"
      aoCancelar={aoCancelar}
      aoConfirmar={(nome) => aoCriar(nome, base)}
    >
      <fieldset className="grupo-form gl-bases">
        <legend>Vem de</legend>
        {bases.map((b) => (
          <label key={b.identificacao.id} className="opcao-escolha">
            <input type="radio" name="base-do-modelo" checked={b.identificacao.id === base.identificacao.id} onChange={() => setBase(b)} />
            <span>{nomeComVersao(b.identificacao)}</span>
          </label>
        ))}
      </fieldset>
    </JanelaDoNome>
  );
}
