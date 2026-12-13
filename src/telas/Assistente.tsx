import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Trabalho } from "../arquivos/formato";
import type { DadosDoTrabalho, TipoDeTrabalho } from "../documento/modelo";
import { modeloEmbutido, modelosDoApud } from "../modelos/embutidos";
import { descricaoDoModeloDoApud, linhasDoCartao, normasDoCartao } from "../modelos/galeria";
import type { ModeloResolvido } from "../modelos/tipos";
import { useModelos } from "./modelos-disponiveis";
import CamposDosDados from "./CamposDosDados";
import EscolhaDoEsqueleto, { EM_BRANCO } from "./EscolhaDoEsqueleto";
import { JanelaDeApagarEsqueleto } from "./JanelasDosEsqueletos";
import { lojaDeEsqueletos, useEsqueletos } from "./esqueletos-disponiveis";
import type { EsqueletoDisponivel } from "../esqueletos/esqueleto";
import SeletorDoIdioma from "./SeletorDoIdioma";
import { Logo } from "../marca/Marca";
import {
  TIPOS,
  aberturaPadrao,
  anoDeHoje,
  palavrasChaveDoTexto,
  problemasDosDados,
  resumoDoAssistente,
  trabalhoNovo,
} from "./trabalho";
import type { ArquivoAberto } from "../trazer/texto/abrir";

/** Os dados que um modelo preenche no assistente (decisão 5). */
const CAMPOS_DO_MODELO = ["instituicao", "curso", "cidade"] as const;

interface Props {
  aoCriar: (trabalho: Trabalho) => void;
  aoCancelar: () => void;
  /** O modelo já escolhido (o "Usar este modelo" da galeria, 4b-1). */
  modeloInicial?: ModeloResolvido;
  /** O texto trazido de um arquivo (16a): o título vem sugerido, e o texto entra no trabalho novo. */
  doArquivo?: ArquivoAberto;
}

const PASSOS = ["Tipo e modelo", "Dados", "Resumo"] as const;

/** O que o Apud deixa ligado para o tipo e a norma escolhidos, em frases simples (para o passo 3). */
function frasesDoQueLiga(tipo: TipoDeTrabalho, modelo: ModeloResolvido): string[] {
  const a = aberturaPadrao(tipo, modelo);
  const nomes: Record<string, string> = { capa: "capa", folhaDeRosto: "folha de rosto", paginaDeTitulo: "página de título", sumario: "sumário" };
  return a.blocos.flatMap((b) => (nomes[b.tipo] ? [nomes[b.tipo]] : []));
}

/** "Novo trabalho" em 3 passos: tipo e norma, dados, resumo (dá para pular). Nada é criado antes do último passo. */
export default function Assistente({ aoCriar, aoCancelar, modeloInicial, doArquivo }: Props) {
  const modelos = useModelos();
  // 16d: o esqueleto de texto ("Em branco" é o padrão) e o que a pessoa quer apagar.
  const esqueletos = useEsqueletos();
  const [esqueletoEscolhido, setEsqueletoEscolhido] = useState(EM_BRANCO);
  const [apagandoEsqueleto, setApagandoEsqueleto] = useState<EsqueletoDisponivel | null>(null);
  const abnt = useMemo(() => modeloEmbutido("ABNT"), []);
  const [passo, setPasso] = useState(0);
  // Cada passo abre no alto, com o indicador dos passos à vista (M-9): o passo 1 é comprido, e o seguinte herdava a rolagem.
  const area = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (area.current) area.current.scrollTop = 0;
  }, [passo]);
  const [modelo, setModelo] = useState<ModeloResolvido>(modeloInicial ?? abnt);
  // O que o modelo preencheu na última vez (instituição, curso, cidade): trocar de modelo troca só esses.
  const preenchidos = useRef<Partial<Record<(typeof CAMPOS_DO_MODELO)[number], string>>>({});
  // O trabalho que vem de um arquivo já traz o que o arquivo declara (o bloco de dados de um Markdown, 16c): título, autores, idioma…
  const [dados, setDados] = useState<DadosDoTrabalho>(() => ({
    tipo: "disciplina",
    idioma: "pt-BR",
    autores: [""],
    ano: anoDeHoje(),
    ...doArquivo?.trazido.dados,
    titulo: doArquivo?.trazido.dados?.titulo ?? doArquivo?.titulo ?? "",
  }));
  const [tentou, setTentou] = useState(false);
  const [textoDoResumo, setTextoDoResumo] = useState("");
  const [palavras, setPalavras] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const criando = useRef(false);

  const problemas = problemasDosDados(dados);
  const erros = tentou
    ? {
        titulo: problemas.find((p) => p.startsWith("Escreva o título")),
        autores: problemas.find((p) => p.includes("autor")),
        ano: problemas.find((p) => p.startsWith("O ano")),
      }
    : {};
  const ligados = frasesDoQueLiga(dados.tipo, modelo);
  // Os do Apud vêm no programa: aparecem já, antes de a pasta dos modelos ser lida.
  const doApud = modelos?.doApud ?? modelosDoApud();
  const daPessoa = (modelos?.daPessoa ?? []).filter((m) => m.resolvido);
  // Um modelo escolhido na galeria que ainda não está na lista (a pasta é lida de novo) continua aparecendo.
  const escolhaDeFora = ![...doApud, ...daPessoa.map((m) => m.resolvido!)].some((m) => m.identificacao.id === modelo.identificacao.id);

  /** Os dados com o que o modelo traz: preenche o vazio e troca o que outro modelo tinha preenchido. */
  const preencherComOModelo = () => {
    const doModelo = modelo.dadosDaInstituicao ?? {};
    const novos = { ...dados };
    const agora: typeof preenchidos.current = {};
    for (const campo of CAMPOS_DO_MODELO) {
      const atual = novos[campo]?.trim() ?? "";
      const antes = preenchidos.current[campo];
      if (!atual || (antes !== undefined && atual === antes)) {
        novos[campo] = doModelo[campo] ?? "";
        if (doModelo[campo]) agora[campo] = doModelo[campo];
      }
    }
    preenchidos.current = agora;
    setDados(novos);
  };
  const doModeloNosDados = CAMPOS_DO_MODELO.filter((c) => preenchidos.current[c] && dados[c] === preenchidos.current[c]);

  const seguir = () => {
    if (passo === 0) preencherComOModelo();
    if (passo === 1) {
      setTentou(true);
      if (problemas.length) return;
    }
    setPasso((p) => p + 1);
  };

  const criar = (comResumo: boolean) => {
    if (criando.current) return;
    criando.current = true;
    try {
      const resumo = comResumo ? resumoDoAssistente(dados.idioma, textoDoResumo, palavras) : null;
      // 16a: o trabalho que vem de um arquivo já tem texto; o esqueleto (16d) é para o que começa vazio.
      if (doArquivo) aoCriar(trabalhoNovo({ dados, resumo, texto: { blocos: doArquivo.trazido.blocos, imagens: doArquivo.trazido.imagens, referencias: doArquivo.trazido.referencias, abertura: doArquivo.trazido.abertura } }, modelo));
      else {
        const esqueleto = [...esqueletos.doApud, ...esqueletos.daPessoa].find((e) => e.id === esqueletoEscolhido)?.esqueleto;
        aoCriar(trabalhoNovo({ dados, resumo, esqueleto }, modelo));
      }
    } catch (e) {
      criando.current = false;
      setErro(`Não consegui montar o trabalho: ${(e as Error).message}.`);
    }
  };

  return (
    <div className="tela">
      <header className="topo" data-tauri-drag-region>
        <span className="topo-logo mk-gatilho" data-tauri-drag-region>
          <Logo altura={32} />
        </span>
        <span className="barra" aria-hidden="true">
          /
        </span>
        <span className="aviso">{doArquivo ? `Novo trabalho a partir de “${doArquivo.nome}”` : "Novo trabalho"}</span>
      </header>
      <main className="painel" ref={area}>
        <div className="painel-conteudo assistente">
          <ol className="passos" aria-label="Passos do assistente">
            {PASSOS.map((nome, i) => (
              <li key={nome} className={i === passo ? "atual" : i < passo ? "feito" : ""} aria-current={i === passo ? "step" : undefined}>
                <span className="passo-numero">{i + 1}</span> {nome}
              </li>
            ))}
          </ol>

          {passo === 0 && (
            <section aria-labelledby="passo-1">
              <h1 id="passo-1">Que trabalho é este?</h1>
              <p className="dica-grande">O tipo ajuda o Apud a deixar ligado o que costuma entrar. Você muda tudo depois, nas Configurações.</p>
              <fieldset className="cartoes">
                <legend className="oculto">Tipo de trabalho</legend>
                {TIPOS.map((t) => (
                  <label key={t.tipo} className={`cartao-escolha ${dados.tipo === t.tipo ? "on" : ""}`}>
                    <input type="radio" name="tipo-de-trabalho" checked={dados.tipo === t.tipo} onChange={() => setDados({ ...dados, tipo: t.tipo })} />
                    <span>
                      <b>{t.nome}</b>
                      <span className="dica-form">{t.explicacao}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <h2>Qual modelo?</h2>
              <p className="dica-form">A norma pura ou um modelo seu, como o de uma revista. Dá para trocar depois.</p>
              <fieldset className="cartoes">
                <legend className="oculto">Modelo do trabalho</legend>
                {[...(escolhaDeFora ? [modelo] : []), ...doApud.filter((m) => m.identificacao.herdaDe), ...doApud.filter((m) => !m.identificacao.herdaDe)].map((m) => (
                  <CartaoDoModelo key={m.identificacao.id} modelo={m} escolhido={modelo} aoEscolher={setModelo} descricao={explicacaoDoModelo(m)} normas={normasDoCartao(m)} />
                ))}
              </fieldset>
              {daPessoa.length > 0 && (
                <>
                  <h3 className="gl-secao">Seus modelos</h3>
                  <fieldset className="cartoes">
                    <legend className="oculto">Seus modelos</legend>
                    {daPessoa
                      .filter((m) => m.resolvido!.identificacao.id !== modelo.identificacao.id || !escolhaDeFora)
                      .map((m) => (
                        <CartaoDoModelo key={m.arquivo} modelo={m.resolvido!} escolhido={modelo} aoEscolher={setModelo} descricao={linhasDoCartao(m).slice(0, -1).join(" · ") || "Um modelo seu."} />
                      ))}
                  </fieldset>
                </>
              )}
              {/* 16d: o esqueleto de texto, separado do modelo: as seções entram no texto e a formatação continua sendo do modelo.
                  O trabalho que vem de um arquivo (16a) já tem texto: a escolha não aparece. */}
              {!doArquivo && (
                <>
                  <h2 id="esqueleto-novo">Quer começar com um esqueleto?</h2>
                  <p className="dica-form">As seções de um tipo de trabalho, com uma orientação em cada uma. Não muda o modelo.</p>
                  <EscolhaDoEsqueleto disponiveis={esqueletos} escolhido={esqueletoEscolhido} aoEscolher={setEsqueletoEscolhido} comEmBranco aoApagar={setApagandoEsqueleto} compacta tipo={dados.tipo} />
                </>
              )}
              {/* 3n-4d: o idioma do trabalho já na hora de começar (a mesma lista das Configurações). */}
              <h2 id="idioma-novo">Em que idioma?</h2>
              <SeletorDoIdioma codigo={dados.idioma} aoMudar={(idioma) => setDados({ ...dados, idioma })} />
            </section>
          )}

          {passo === 1 && (
            <section aria-labelledby="passo-2">
              <h1 id="passo-2">Os dados do trabalho</h1>
              <p className="dica-grande">São os que aparecem na capa ou na página de título. Só o título e um autor são obrigatórios; o resto você completa quando quiser.</p>
              {doModeloNosDados.length > 0 && (
                <p className="dica-form">
                  {`Veio do modelo ${modelo.identificacao.nome}: ${doModeloNosDados.map((c) => ({ instituicao: "a instituição", curso: "o curso", cidade: "a cidade" })[c]).join(", ")}. Você muda o que quiser.`}
                </p>
              )}
              <CamposDosDados dados={dados} aoMudar={setDados} nomeDaNorma={modelo.identificacao.nome} completo={false} erros={erros} />
            </section>
          )}

          {passo === 2 && (
            <section aria-labelledby="passo-3">
              <h1 id="passo-3">Resumo e palavras-chave</h1>
              <p className="dica-grande">Se já tiver o resumo, cole aqui. Dá para pular e escrever depois, na Abertura, no alto do texto.</p>
              <label className="campo-form" htmlFor="resumo-novo">
                Resumo
                <textarea id="resumo-novo" rows={8} value={textoDoResumo} onChange={(e) => setTextoDoResumo(e.target.value)} />
              </label>
              <label className="campo-form" htmlFor="palavras-novas">
                Palavras-chave
                <input id="palavras-novas" value={palavras} onChange={(e) => setPalavras(e.target.value)} autoComplete="off" />
                <span className="dica-form">
                  Separe por ponto e vírgula.
                  {palavrasChaveDoTexto(palavras).length > 0 && ` Entendi ${palavrasChaveDoTexto(palavras).length}.`}
                </span>
              </label>
              <p className="dica-form" role="status">
                {ligados.length
                  ? `O Apud deixa ligado: ${ligados.join(", ")}. Você liga e desliga na Abertura, no alto do texto.`
                  : "O Apud começa sem capa, folha de rosto e sumário. Você liga o que quiser na Abertura, no alto do texto."}
              </p>
            </section>
          )}

          {erro && (
            <p className="erro-form" role="alert">
              {erro}
            </p>
          )}
          {apagandoEsqueleto && (
            <JanelaDeApagarEsqueleto
              nome={apagandoEsqueleto.esqueleto.nome}
              aoCancelar={() => setApagandoEsqueleto(null)}
              aoConfirmar={async () => {
                await lojaDeEsqueletos().apagar(apagandoEsqueleto);
                if (esqueletoEscolhido === apagandoEsqueleto.id) setEsqueletoEscolhido(EM_BRANCO);
                setApagandoEsqueleto(null);
              }}
            />
          )}

          <div className="acoes-form acoes-assistente">
            <button type="button" className="btn" onClick={aoCancelar}>
              Cancelar
            </button>
            <span style={{ flex: 1 }} />
            {passo > 0 && (
              <button type="button" className="btn" onClick={() => setPasso((p) => p - 1)}>
                Voltar
              </button>
            )}
            {passo < 2 ? (
              <button type="button" className="btn primario" onClick={seguir}>
                Continuar
              </button>
            ) : (
              <>
                <button type="button" className="btn" onClick={() => criar(false)}>
                  Pular o resumo e criar
                </button>
                <button type="button" className="btn primario" onClick={() => criar(true)}>
                  Criar o trabalho
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/** O que cada modelo do Apud é, no assistente. */
function explicacaoDoModelo(m: ModeloResolvido): string {
  const nome = m.identificacao.nome;
  if (nome === "ABNT") return "A norma brasileira: capa, folha de rosto, sumário, citação (AUTOR, ano).";
  if (nome === "APA") return "A norma americana: página de título, citação (Autor, ano).";
  return descricaoDoModeloDoApud(m);
}

function CartaoDoModelo({ modelo, escolhido, aoEscolher, descricao, normas }: { modelo: ModeloResolvido; escolhido: ModeloResolvido; aoEscolher: (m: ModeloResolvido) => void; descricao: string; normas?: string }) {
  const on = modelo.identificacao.id === escolhido.identificacao.id;
  return (
    <label className={`cartao-escolha ${on ? "on" : ""}`}>
      <input type="radio" name="modelo-do-trabalho" checked={on} onChange={() => aoEscolher(modelo)} />
      <span>
        <b>{modelo.identificacao.nome}</b>
        <span className="dica-form">{descricao}</span>
        {normas && <span className="dica-form">{normas}</span>}
      </span>
    </label>
  );
}
