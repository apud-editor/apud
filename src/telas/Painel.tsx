import { useEffect, useState } from "react";
import { armazenamento, rodandoNoPrograma } from "../arquivos/armazenamento";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import Assistente from "./Assistente";
import SeletorDeTema from "../tema/SeletorDeTema";
import { FavoApagado, Logo } from "../marca/Marca";
import { CreditoDoCiteproc, JanelaSobre } from "./Sobre";
import type { EscolhaDeTema } from "../tema/tema";
import type { ModeloResolvido } from "../modelos/tipos";
import Galeria from "./Galeria";
import { lojaDeModelos } from "./modelos-disponiveis";
import { modeloAoAbrir } from "./modelo-ao-abrir";
import { modeloEmbutidoSeHouver } from "../modelos/embutidos";

interface Linha {
  arquivo: string;
  modificado: number;
  trabalho?: Trabalho;
  erro?: string;
}

interface Props {
  /** Abre o trabalho; `atualizado`: o modelo de agora entrou sozinho e o trabalho precisa ser salvo. */
  aoAbrir: (arquivo: string, trabalho: Trabalho, novo: boolean, atualizado?: boolean) => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
}

export default function Painel({ aoAbrir, temaEscolhido, aoEscolherTema }: Props) {
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [pasta, setPasta] = useState("");
  const [problema, setProblema] = useState<string | null>(null);
  // O assistente aberto, com o modelo já escolhido quando veio do "Usar este modelo" da galeria.
  const [assistente, setAssistente] = useState<{ modelo?: ModeloResolvido } | null>(null);
  const [sobre, setSobre] = useState(false);
  // As abas do alto (4b-1, do protótipo): os trabalhos e a galeria dos modelos.
  const [aba, setAba] = useState<"trabalhos" | "modelos">("trabalhos");

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        setPasta(await armazenamento.pasta());
        const lista = await armazenamento.listar();
        if (!ativo) return;
        setLinhas(
          lista.map((a) => {
            if (a.erro !== undefined || a.conteudo === undefined) return { arquivo: a.arquivo, modificado: a.modificado, erro: a.erro };
            const r = lerArquivo(a.conteudo);
            return r.ok
              ? { arquivo: a.arquivo, modificado: a.modificado, trabalho: r.trabalho }
              : { arquivo: a.arquivo, modificado: a.modificado, erro: r.erro };
          }),
        );
      } catch (e) {
        if (ativo) setProblema(`Não consegui ler a pasta dos trabalhos: ${(e as Error).message}.`);
        if (ativo) setLinhas([]);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  /** O assistente terminou: grava o trabalho e abre. */
  const criarTrabalho = async (trabalho: Trabalho) => {
    try {
      const arquivo = await armazenamento.criar(trabalho.nome, escreverArquivo(trabalho));
      aoAbrir(arquivo, trabalho, false);
    } catch (e) {
      setAssistente(null);
      setProblema(`Não consegui criar o trabalho: ${(e as Error).message}.`);
    }
  };

  const abrir = async (l: Linha) => {
    if (l.erro) {
      setProblema(`Não consegui abrir ${l.arquivo}: ${l.erro}. O arquivo não foi alterado.`);
      return;
    }
    // Lê de novo na hora de abrir: o arquivo pode ter mudado desde a lista.
    try {
      const r = lerArquivo(await armazenamento.ler(l.arquivo));
      if (!r.ok) {
        setProblema(`Não consegui abrir ${l.arquivo}: ${r.erro}. O arquivo não foi alterado.`);
        return;
      }
      // O modelo de agora (4b-1): o que não muda o PDF entra sozinho. Sem a pasta dos modelos, abre como está.
      const disponiveis = await lojaDeModelos().carregar().catch(() => null);
      const ao = disponiveis ? modeloAoAbrir(r.trabalho, modeloEmbutidoSeHouver, disponiveis.daPessoa) : { trabalho: r.trabalho, atualizado: false };
      aoAbrir(l.arquivo, ao.trabalho, false, ao.atualizado);
    } catch (e) {
      setProblema(`Não consegui abrir ${l.arquivo}: ${(e as Error).message}.`);
    }
  };

  if (assistente) return <Assistente modeloInicial={assistente.modelo} aoCriar={criarTrabalho} aoCancelar={() => setAssistente(null)} />;

  return (
    <div className="tela">
      <header className="topo" data-tauri-drag-region>
        <span className="topo-logo mk-gatilho" data-tauri-drag-region>
          <Logo altura={32} />
        </span>
        <nav className="topo-abas" aria-label="Partes do Apud">
          {(
            [
              ["trabalhos", "Trabalhos"],
              ["modelos", "Modelos"],
            ] as const
          ).map(([id, rotulo]) => (
            <button key={id} type="button" className={`topo-aba ${aba === id ? "on" : ""}`} aria-current={aba === id ? "page" : undefined} onClick={() => setAba(id)}>
              {rotulo}
            </button>
          ))}
        </nav>
        <span style={{ flex: 1 }} data-tauri-drag-region />
        <SeletorDeTema escolha={temaEscolhido} aoEscolher={aoEscolherTema} />
      </header>
      <main className="painel">
        <div className="painel-conteudo">
          {aba === "modelos" ? (
            <Galeria aoUsar={(modelo) => setAssistente({ modelo })} />
          ) : (
          <>
          <div className="painel-cabecalho">
            <div style={{ flex: 1, minWidth: 240 }}>
              <h1>Seus trabalhos</h1>
              <p className="dica-grande">Você escreve o conteúdo, e o Apud aplica a norma.</p>
            </div>
            {rodandoNoPrograma && (
              <button type="button" className="btn grande" onClick={() => armazenamento.mostrarPasta().catch(() => {})}>
                Abrir a pasta
              </button>
            )}
            <button type="button" className="btn grande primario" onClick={() => setAssistente({})}>
              Novo trabalho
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

          <div className="tabela">
            <div className="linha cabecalho">
              <span>Nome</span>
              <span>Modelo</span>
              <span>Última edição</span>
            </div>
            {linhas === null ? (
              <p className="vazio">Procurando os trabalhos…</p>
            ) : linhas.length === 0 ? (
              <div className="vazio vazio-com-favo">
                <FavoApagado altura={72} />
                <p>Nenhum trabalho ainda. Clique em “Novo trabalho” para começar.</p>
              </div>
            ) : (
              linhas.map((l, _i, todas) => (
                <button key={l.arquivo} type="button" className="linha" onClick={() => abrir(l)}>
                  {l.trabalho ? (
                    <>
                      <span className="nome">
                        {l.trabalho.nome}
                        {/* Dois trabalhos com o mesmo nome: mostra o arquivo para diferenciar. */}
                        {todas.some((o) => o !== l && o.trabalho?.nome === l.trabalho!.nome) && (
                          <span className="arquivo-linha">{l.arquivo}</span>
                        )}
                      </span>
                      <span>
                        <span className="selo-norma">{l.trabalho.modelo.identificacao.nome}</span>
                      </span>
                      <span className="data">{quando(l.trabalho.modificadoEm, l.modificado)}</span>
                    </>
                  ) : (
                    <>
                      <span className="nome">
                        {l.arquivo}
                        <span className="erro-linha">Não consegui ler este arquivo</span>
                      </span>
                      <span />
                      <span className="data">{quando("", l.modificado)}</span>
                    </>
                  )}
                </button>
              ))
            )}
          </div>

          <p className="dica-grande rodape-painel">
            Os trabalhos ficam {rodandoNoPrograma ? <>na pasta <b>{pasta}</b></> : <>na {pasta}</>}, como arquivos .apud, e
            funcionam sem internet. Salvar é automático.
          </p>
          </>
          )}
          {/* A licença do citeproc-js (CPAL) pede o crédito toda vez que o Apud abre (parte 5a, decisão 9). */}
          <CreditoDoCiteproc aoAbrirSobre={() => setSobre(true)} />
        </div>
      </main>
      {sobre && <JanelaSobre aoFechar={() => setSobre(false)} />}
    </div>
  );
}

function quando(iso: string, ms: number): string {
  const d = iso ? new Date(iso) : new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return mesmoDia ? `hoje, ${hora}` : d.toLocaleDateString("pt-BR");
}
