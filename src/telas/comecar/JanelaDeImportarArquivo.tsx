// "Importar…" (16a; M-5, M-7; R6g): lê o arquivo escolhido (um .docx, .odt, .md…) e mostra, antes de o trabalho existir, o
// título e os autores lidos do documento, o modelo e o que veio. Enter cria; a janela não pergunta o tipo (as seções são as do
// arquivo). O arquivo de origem nunca muda. A mesma janela abre pela tela Trabalhos e pelo menu Arquivo.
// Quando um Markdown aponta imagens que não vieram junto (16c), a janela deixa a pessoa apontar a pasta onde elas estão, e o
// arquivo é lido de novo (o que a pessoa já escreveu nos campos fica).

import { useEffect, useMemo, useRef, useState } from "react";
import type { Trabalho } from "../../arquivos/formato";
import type { DadosDoTrabalho } from "../../documento/modelo";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { bibliotecaDaPessoa } from "../../biblioteca/guardada";
import { prepararImagemColada } from "../../editor/colar";
import { escolherPasta } from "../../editor/imagens";
import { AbelhaDaEspera } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import { modeloEmbutido } from "../../modelos/embutidos";
import type { ModeloResolvido } from "../../modelos/tipos";
import { normalizar } from "../../perfis/texto";
import { Botao } from "../../pecas/Botao";
import Icone from "../../pecas/Icone";
import type { NomeDeIcone } from "../../pecas/funcoes";
import { Janela } from "../../pecas/Janela";
import { apoioDosArquivos } from "../../trazer/texto/apoio";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "../../trazer/texto/abrir";
import { itensDoReconhecido } from "../../trazer/texto/conferencia";
import type { Reconhecido } from "../../trazer/texto/tradutor";
import { ListasDaConferencia, sugestoesEscolhidas } from "../ConferenciaDoTexto";
import { useModelos } from "../modelos-disponiveis";
import { anoDeHoje, trabalhoNovo } from "../trabalho";
import { CamposDoComeco, problemaDoTitulo, type RespostasDoComeco } from "./CamposDoComeco";
import { aprenderNomesDeAutor, lerLembrancaDoNovoTrabalho, type Armazem } from "./lembrancas";

interface Props {
  arquivo: File;
  /** O que a pessoa escolheu junto com o texto: as imagens e o .bib. */
  apoio?: File[];
  aoCriar: (trabalho: Trabalho) => void;
  aoCancelar: () => void;
  /** Onde as lembranças ficam (os testes trocam). */
  armazem?: Armazem | null;
}

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lido"; aberto: ArquivoAberto };

/** O que o Apud diz de uma imagem que o Markdown aponta e não veio: o caminho e que ela não está na pasta. */
const imagemQueFalta = (a: ArquivoAberto) => a.trazido.conferencia.naoVeio.some((l) => l.ocorrencias.some((o) => o.detalhe?.endsWith("(não está na pasta)")));

const SEM_APOIO: File[] = [];

const ICONE_DO_QUE_VEIO: Record<keyof Reconhecido, NomeDeIcone> = {
  titulos: "titulos",
  paragrafos: "pagina-e-texto",
  citacoesLongas: "citacao-longa",
  listas: "lista",
  notas: "nota-de-rodape",
  tabelas: "tabela",
  figuras: "figura",
  codigos: "codigo",
  algoritmos: "algoritmo",
  equacoes: "equacao",
  enunciados: "enunciado",
  citacoes: "citacoes",
  listasDeReferencias: "lista-de-referencias",
  textosDaAbertura: "abertura",
};

/** "45 KB", "1,2 MB": o tamanho do arquivo, para o quadro dele. */
export function tamanhoDoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/** As respostas que o arquivo já traz: o título (o que ele declara ou o nome dele), os autores e o idioma. */
export function respostasDoArquivo(a: ArquivoAberto): RespostasDoComeco {
  const d = a.trazido.dados;
  return { titulo: d?.titulo ?? a.titulo ?? "", tipo: "semTipo", autores: d?.autores?.length ? d.autores : [""], idioma: d?.idioma ?? "pt-BR" };
}

/**
 * As sugestões que já vêm marcadas (R14b): o parágrafo que repete o título que o arquivo pôs no campo "Título" sai do
 * texto (a pessoa pode desmarcar). As outras começam desmarcadas.
 */
export function marcadasDeInicio(a: ArquivoAberto): ReadonlySet<string> {
  const titulo = normalizar(respostasDoArquivo(a).titulo);
  return new Set(a.trazido.conferencia.sugestoes.flatMap((s) => (s.tipo === "tituloDoTrabalho" && !!titulo && normalizar(s.texto) === titulo ? [s.id] : [])));
}

export default function JanelaDeImportarArquivo({ arquivo, apoio = SEM_APOIO, aoCriar, aoCancelar, armazem }: Props) {
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const espera = useEspera(leitura.tipo === "lendo");
  // A pasta que a pessoa apontou: o que está nela vale como apoio, junto com o que veio na escolha.
  const [daPasta, setDaPasta] = useState<File[]>([]);
  const todoOApoio = useMemo(() => apoioDosArquivos([...apoio, ...daPasta]), [apoio, daPasta]);
  // As sugestões marcadas (16f): começam desmarcadas; nada muda sem a confirmação.
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [ate, setAte] = useState<number | undefined>(undefined);

  const modelos = useModelos();
  const abnt = useMemo(() => modeloEmbutido("ABNT"), []);
  const lembrado = useMemo(() => lerLembrancaDoNovoTrabalho(armazem), [armazem]);
  const [modelo, setModelo] = useState<ModeloResolvido>(() => (lembrado.modelo ? (modelos?.doApud ?? []).find((m) => m.identificacao.id === lembrado.modelo) : undefined) ?? abnt);
  const escolheuOModelo = useRef(false);
  useEffect(() => {
    if (escolheuOModelo.current || !modelos || !lembrado.modelo) return;
    const doLembrado = [...modelos.doApud, ...modelos.daPessoa.flatMap((m) => (m.resolvido ? [m.resolvido] : []))].find((m) => m.identificacao.id === lembrado.modelo);
    if (doLembrado) setModelo(doLembrado);
    // só quando a lista de modelos chega
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelos]);

  // O que a pessoa escreve nos campos: vem do arquivo na primeira leitura, e a segunda (com a pasta das imagens) não o apaga.
  const [respostas, setRespostas] = useState<RespostasDoComeco>({ titulo: "", tipo: "semTipo", autores: [""], idioma: "pt-BR" });
  const jaPreencheu = useRef(false);
  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const criando = useRef(false);

  const procurarAsImagens = () => {
    void escolherPasta().then((arquivos) => {
      if (!arquivos) return;
      setLeitura({ tipo: "lendo" });
      setDaPasta(arquivos);
    });
  };

  useEffect(() => {
    let vivo = true;
    // Lido de novo (com a pasta das imagens), os blocos mudam de lugar: as sugestões começam de novo.
    setMarcadas(new Set());
    setAte(undefined);
    // As obras da biblioteca entram no reconhecimento das citações escritas (16f); sem a biblioteca, só as do arquivo.
    const daBiblioteca = bibliotecaDaPessoa
      .carregar()
      .then((e): readonly ObraDaBiblioteca[] => (e.tipo === "pronta" ? e.biblioteca.obras : []))
      .catch((): readonly ObraDaBiblioteca[] => []);
    Promise.all([arquivo.arrayBuffer(), daBiblioteca])
      .then(([b, biblioteca]) => abrirArquivo(arquivo.name, new Uint8Array(b), { prepararImagem: prepararImagemColada, apoio: todoOApoio, biblioteca }))
      .then(
        (r) => {
          if (!vivo) return;
          if ("erro" in r) return setLeitura({ tipo: "erro", mensagem: r.erro });
          setLeitura({ tipo: "lido", aberto: r });
          setMarcadas(marcadasDeInicio(r));
          if (!jaPreencheu.current) {
            jaPreencheu.current = true;
            setRespostas(respostasDoArquivo(r));
          }
        },
        () => vivo && setLeitura({ tipo: "erro", mensagem: `Não consegui ler “${arquivo.name}”.` }),
      );
    return () => {
      vivo = false;
    };
  }, [arquivo, todoOApoio]);

  // Lido o arquivo, o cursor vai para o título (a janela abriu sem campos: o foco estava no ✕).
  const lido = leitura.tipo === "lido";
  const jaTeveFoco = useRef(false);
  useEffect(() => {
    if (lido && !jaTeveFoco.current) {
      jaTeveFoco.current = true;
      document.getElementById("cm-titulo")?.focus();
    }
  }, [lido]);

  const criar = () => {
    if (criando.current || leitura.tipo !== "lido") return;
    setTentou(true);
    if (problemaDoTitulo(respostas.titulo)) {
      document.getElementById("cm-titulo")?.focus();
      return;
    }
    criando.current = true;
    try {
      const aberto = comAsSugestoes(leitura.aberto, sugestoesEscolhidas(leitura.aberto.trazido.conferencia.sugestoes, { marcadas, ate }));
      // Tudo o que o arquivo declara (o bloco de dados de um Markdown, 16c) vale; o que a pessoa escreveu nos campos vale mais.
      const dados: DadosDoTrabalho = { tipo: "semTipo", ano: anoDeHoje(), ...aberto.trazido.dados, titulo: respostas.titulo, autores: respostas.autores, idioma: respostas.idioma };
      const { blocos, imagens, referencias, abertura } = aberto.trazido;
      aprenderNomesDeAutor(respostas.autores, armazem);
      aoCriar(trabalhoNovo({ dados, resumo: null, texto: { blocos, imagens, referencias, abertura } }, modelo));
    } catch (e) {
      criando.current = false;
      setErro(`Não consegui montar o trabalho: ${(e as Error).message}.`);
    }
  };

  const aberto = leitura.tipo === "lido" ? leitura.aberto : null;
  const veio = aberto ? itensDoReconhecido(aberto.trazido.conferencia.reconhecido) : [];
  const temParaConferir = !!aberto && (aberto.trazido.conferencia.sugestoes.length > 0 || aberto.trazido.conferencia.naoVeio.length > 0 || aberto.trazido.conferencia.simples.length > 0);

  return (
    <Janela
      titulo="Importar"
      aoFechar={aoCancelar}
      largura={600}
      acoes={
        leitura.tipo === "erro" ? (
          <Botao altura={36} variante="principal" onClick={aoCancelar}>
            Fechar
          </Botao>
        ) : (
          <>
            <Botao altura={36} onClick={aoCancelar}>
              Cancelar
            </Botao>
            <Botao altura={36} variante="principal" type="submit" form="cm-importar" disabled={leitura.tipo !== "lido"}>
              Criar
            </Botao>
          </>
        )
      }
    >
      <div className="cm-importar">
        <div className="cm-arquivo">
          <span className="cm-arquivo__icone" aria-hidden="true">
            <Icone nome="trabalho" tamanho={20} />
          </span>
          <span className="cm-arquivo__textos">
            <span className="cm-arquivo__nome" data-dica={arquivo.name}>
              {arquivo.name}
            </span>
            <span className="cm-arquivo__apoio">{tamanhoDoArquivo(arquivo.size)}</span>
          </span>
        </div>

        {leitura.tipo === "lendo" ? (
          <p className="cm-lendo" role="status">
            {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
            Lendo o arquivo
          </p>
        ) : null}

        {leitura.tipo === "erro" ? (
          <p className="cm-campo__erro" role="alert">
            {leitura.mensagem}
          </p>
        ) : null}

        {aberto ? (
          <>
            <form
              id="cm-importar"
              className="cm-importar__formulario"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                criar();
              }}
            >
              <CamposDoComeco
                armazem={armazem}
                respostas={respostas}
                aoMudar={setRespostas}
                modelo={modelo}
                aoMudarModelo={(m) => {
                  escolheuOModelo.current = true;
                  setModelo(m);
                }}
                erroDoTitulo={tentou ? problemaDoTitulo(respostas.titulo) : undefined}
                aoConfirmar={criar}
              />
            </form>

            <section className="cm-veio" aria-labelledby="cm-veio-titulo">
              <h3 id="cm-veio-titulo" className="cm-veio__titulo">
                O que veio
              </h3>
              {veio.length ? (
                <ul className="cm-veio__lista">
                  {veio.map((i) => (
                    <li key={i.chave} className="cm-veio__linha">
                      <Icone nome={ICONE_DO_QUE_VEIO[i.chave]} tamanho={18} />
                      <span className="cm-veio__numero">{i.numero}</span>
                      <span>{i.nome}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cm-veio__nada">Nenhum texto reconhecido neste arquivo.</p>
              )}
            </section>

            {temParaConferir ? (
              <div className="cm-conferir">
                <ListasDaConferencia
                  conferencia={aberto.trazido.conferencia}
                  escolha={{
                    marcadas,
                    ate,
                    aoMudar: (m, a) => {
                      setMarcadas(m);
                      setAte(a);
                    },
                  }}
                />
              </div>
            ) : null}

            {imagemQueFalta(aberto) ? (
              <div>
                <Botao altura={28} onClick={procurarAsImagens}>
                  Procurar as imagens numa pasta…
                </Botao>
              </div>
            ) : null}

            {erro ? (
              <p className="cm-campo__erro" role="alert">
                {erro}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </Janela>
  );
}
