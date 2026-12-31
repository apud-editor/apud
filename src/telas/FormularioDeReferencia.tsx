import { Fragment, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { PontoQueFalta } from "../pecas/Campo";
import { Etiqueta } from "../pecas/Etiqueta";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import Icone from "../pecas/Icone";
import ListaDaJanela from "./ListaDaJanela";
import { comAsFaltas, fraseDasFaltas, fraseDosIgnorados, MarcaDaFalta } from "./obras/faltas-na-referencia";
import { listaDosDados, oQueFalta } from "../referencias/faltam";
import { ForaDaListaDaObra, MarcasDaObra } from "./MarcasDaObra";
import type { EstiloDoFormulario, FormaDaPronta } from "./estilo-do-formulario";
import type { PedacoDaLista } from "../citacoes/lista";
import type { OrigemDaBuscaNaTela } from "./BuscaDeObra";
import { deOndeVieram, fraseDaOrigem, TITULO_DA_CONFERENCIA_DO_PDF, tituloDaConferencia } from "../referencias/buscaDeObra";
import { EscolhaDoTipo } from "./EscolhaDoTipo";
import { esbocoDaReferencia, obraDeExemploDoTipo, type ChaveMostrada } from "../referencias/previa-do-formulario";
import { chaveSemLetra } from "../referencias/chave";
import { tituloParaMinusculas, tituloPedeMinusculas } from "../referencias/minusculas";
import { ehTexto, type ObraSemCitacao, type Referencia, type TipoDeReferencia, type TrechoDoTitulo } from "../documento/modelo";
import { MARCAS_DO_TITULO_DA_OBRA } from "../documento/titulo-com-forma";
import CampoDoTitulo from "../editor/CampoDoTitulo";
import {
  aceitaForma,
  CAMPOS_DA_OBRA_ORIGINAL,
  camposDoTipo,
  casosDoTipo,
  comOCaso,
  comOTituloNoCampo,
  dadosGuardados,
  DESCRICAO_DOS_TIPOS,
  formularioParaReferencia,
  formularioComSobrenome,
  instituicaoVazia,
  linhaDoPapel,
  papeisDoTipo,
  papeisNaTela,
  papelEhEssencial,
  PERGUNTA_DO_CASO,
  PERGUNTA_DO_GRUPO,
  pessoaVazia,
  referenciaParaFormulario,
  rotuloDoCaso,
  temObraOriginal,
  tirarGuardado,
  trechosDoCampo,
  trocarDeTipo,
  type AutorNoFormulario,
  type CampoDeTexto,
  type ChaveDoCampo,
  type DataNoFormulario,
  type ErroDoFormulario,
  type Formulario,
} from "../referencias/formulario";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

interface Props {
  /** A fonte que está sendo editada. Sem ela, é uma fonte nova. */
  base?: Referencia;
  /**
   * Quando a fonte veio da busca por DOI, ISBN ou título (5f-4c): "base" é então a fonte trazida do
   * serviço, que ainda não foi salva. O formulário diz de onde vieram os dados e avisa o que conferir.
   */
  origemDaBusca?: OrigemDaBuscaNaTela;
  /**
   * Quando a obra veio de um arquivo de fora (5f-4b, "Trazer…"): `base` é a obra lida, ainda não guardada.
   * O formulário diz de onde ela veio e o que ficou de fora; salvar só devolve a correção para a lista.
   */
  origemDoArquivo?: { arquivo: string; perdas: string[]; /** Na lista de PDFs (5f-5a): de onde vieram os dados da busca e o que conferir. */ busca?: OrigemDaBuscaNaTela };
  /**
   * Uma fonte nova que já começa preenchida (5e-4: "Novo capítulo deste livro", com o livro). Sem
   * `base`, é sempre uma fonte nova: salvar cria outra obra, e o formulário diz `titulo` no alto.
   */
  rascunho?: { formulario: Formulario; titulo: string };
  /**
   * O que a pessoa tinha escrito e deixou pela metade (R7u-3: o rascunho da janela da obra, na Biblioteca): o formulário
   * volta como estava, no lugar do que `base` ou `rascunho` dão. O ponto amarelo dos campos vazios já vale.
   */
  retomado?: Formulario;
  /** Chamado a cada mudança do formulário, com `mudou`: algo foi escrito além do que o formulário trazia ao abrir (R7u-3). */
  aoMudarFormulario?: (formulario: Formulario, mudou: boolean) => void;
  /** Uma fonte nova que já começa com o sobrenome do primeiro autor escrito (17e-B: o que a pessoa digitou depois do "@"). */
  comecarCom?: { sobrenome: string; titulo?: string; ano?: string };
  /** Os códigos que já existem, para o código novo não repetir. */
  existentes: string[];
  /** As outras obras do mesmo lugar (o trabalho, na gaveta; a biblioteca, no Painel): a chave legível não repete a delas (5f-4a). */
  outras?: readonly Referencia[];
  aoSalvar: (r: Referencia) => void;
  aoCancelar: () => void;
  /**
   * A marca da fonte que não é citada no texto (5d-2): "nas referências" ou "consultada". Só
   * vem para uma fonte já cadastrada e ainda não citada; sem `aoMarcar`, o formulário não mostra a marca.
   */
  marca?: ObraSemCitacao | null;
  aoMarcar?: (marca: ObraSemCitacao | null) => void;
  /**
   * A marca "fora da lista" (5f-4b): só para uma fonte já cadastrada e citada no texto. Sem `aoForaDaLista`,
   * o formulário não a mostra.
   */
  foraDaLista?: boolean;
  aoForaDaLista?: (fora: boolean) => void;
  /**
   * O estilo do trabalho (5e-3): a referência pronta no pé do formulário e o ponto amarelo nos campos
   * vazios que o modelo mostra. Sem ele (o documento de exemplo do Editor de modelo), nada disso aparece.
   */
  estilo?: EstiloDoFormulario;
  /** Onde desenhar a referência pronta, fora do formulário (a coluna da direita da janela da Biblioteca, R6j); sem ele, no alto. */
  lugarDaPronta?: HTMLElement | null;
  /** Só para os testes: a lista dos tipos já aberta. */
  tipoEmDestaque?: { menuAberto?: boolean };
  /** A obra está travada neste trabalho (R6j): o formulário diz "Travada", e o que se mudar fica só nele. */
  travada?: boolean;
  /**
   * Numa janela (a Biblioteca, R6j, R3c): o título e o pé ("Cancelar", "Salvar") são os da janela; o formulário só
   * leva o `id`, para o "Salvar" da janela o enviar (`form`).
   */
  naJanela?: { id: string };
  /** "Mais dados" já aberto (os "+" dos dados raros à vista): para os testes que leem o formulário sem clicar. */
  maisDadosAbertos?: boolean;
}

/** O que a pessoa digitou, sem o tipo nem o caso do tipo: o formulário só marca o que falta depois que ela começa a preencher. */
const oQueFoiDigitado = (f: Formulario): string => JSON.stringify({ ...f, tipo: undefined, subtipo: undefined });

/** O botão que salva, aqui e no pé da janela da Biblioteca (JanelaDaObra): o aviso da busca diz este mesmo nome (R18a). */
export const NOME_DO_BOTAO = "Salvar";

/** O que se diz de um campo preenchido que o modelo não mostra (descoberto em src/referencias/previa-do-formulario.ts). */
const SEM_USO = "Este modelo não mostra este dado.";

/** Os campos de título que têm o "Passar para minúsculas" (5e-4) e o subtítulo que vai junto. */
const SUBTITULO_DO_TITULO: Partial<Record<ChaveDoCampo, ChaveDoCampo>> = { titulo: "subtitulo", "publicacao.titulo": "publicacao.subtitulo" };
/** Só o título do livro no capítulo: o nome da revista, dos anais e do jornal é nome próprio. */
const comMinusculas = (tipo: TipoDeReferencia, chave: ChaveDoCampo) => chave === "titulo" || (chave === "publicacao.titulo" && tipo === "capitulo");

/** A data de hoje no formulário (o botão "Hoje" da data de acesso; 5e-4, decisão 21). */
const hojeNoFormulario = (agora = new Date()): DataNoFormulario => ({ ano: String(agora.getFullYear()), mes: String(agora.getMonth() + 1), dia: String(agora.getDate()) });

/**
 * O formulário de preencher à mão: um por tipo, só com os campos que o tipo usa.
 *
 * Os campos raros (5c-2, escolha do Francisco) abrem por um "+" junto do que
 * eles completam: o nome pelo qual a pessoa é conhecida e a sigla e a
 * jurisdição da instituição, na linha de cada autor; o nome abreviado da
 * revista, embaixo da revista; o repositório, embaixo da universidade. A lei
 * publicada no Diário Oficial abre os campos dele por uma pergunta. Um campo
 * raro já preenchido aparece aberto.
 */
const ALINHAMENTO_NA_TELA: Record<string, CSSProperties["textAlign"]> = { justificado: "justify", "à esquerda": "left", centralizado: "center", "à direita": "right" };

/** O arranjo da lista (R14c, 24): a entrelinha (1 = simples), o alinhamento e o recuo das linhas seguintes do modelo. A fonte e o tamanho são os da tela. */
const arranjoDaLista = (f: FormaDaPronta): CSSProperties => ({
  lineHeight: f.entrelinha * 1.2,
  textAlign: ALINHAMENTO_NA_TELA[f.alinhamento] ?? "left",
  paddingLeft: `${f.recuoEmCm}cm`,
  textIndent: `${-f.recuoEmCm}cm`,
});

export default function FormularioDeReferencia({
  base,
  origemDaBusca,
  origemDoArquivo,
  rascunho,
  retomado,
  aoMudarFormulario,
  comecarCom,
  existentes,
  outras,
  aoSalvar,
  aoCancelar,
  marca,
  aoMarcar,
  foraDaLista,
  aoForaDaLista,
  estilo,
  tipoEmDestaque,
  travada,
  naJanela,
  lugarDaPronta,
  maisDadosAbertos = false,
}: Props) {
  const formularioDePartida = (): Formulario =>
    base
      ? referenciaParaFormulario(base)
      : rascunho
        ? rascunho.formulario
        : formularioComSobrenome(
            comecarCom?.sobrenome,
            comecarCom?.titulo,
            comecarCom?.ano,
          );
  const [f, setF] = useState<Formulario>(() => retomado ?? formularioDePartida());
  /** O título e o subtítulo de antes do "Passar para minúsculas", enquanto a pessoa não mexe neles: o botão vira "Desfazer". */
  const [antesDasMinusculas, setAntesDasMinusculas] = useState<{ chave: ChaveDoCampo; titulo: readonly TrechoDoTitulo[]; subtitulo: readonly TrechoDoTitulo[]; depois: string; subDepois: string } | null>(null);
  const [erros, setErros] = useState<ErroDoFormulario[]>([]);
  const formulario = useRef<HTMLFormElement>(null);
  /** Os campos raros que a pessoa abriu pelo "+" (os preenchidos já aparecem). */
  const [abertos, setAbertos] = useState<Set<ChaveDoCampo>>(() => new Set());
  /** Os grupos abertos pela pergunta: de início, os que já têm algum dado. */
  /** "Mais dados ›" (R4b-6): os dados de descrição que a obra ainda não tem ficam recolhidos até a pessoa abrir. */
  const [maisAbertos, setMaisAbertos] = useState(maisDadosAbertos);
  const [grupos, setGrupos] = useState<Set<string>>(() => new Set(camposDoTipo(f.tipo).filter((c) => c.grupo && f.texto[c.chave].trim()).map((c) => c.grupo!)));
  const prefixo = useId();
  // O que o formulário trazia ao abrir, sem o que foi retomado: dele se conta o que a pessoa escreveu (R7u-3).
  const inicial = useRef(oQueFoiDigitado(retomado ? formularioDePartida() : f));
  const aoMudarFormularioRef = useRef(aoMudarFormulario);
  aoMudarFormularioRef.current = aoMudarFormulario;
  useEffect(() => {
    aoMudarFormularioRef.current?.(f, oQueFoiDigitado(f) !== inicial.current);
  }, [f]);
  /** Os campos de texto que o modelo mostra neste tipo (nulo enquanto a conta não terminou). */
  const [mostrados, setMostrados] = useState<Set<ChaveMostrada> | null>(null);
  /** A referência pronta do que está no formulário (nula sem título); a anterior fica na tela enquanto a nova se monta. */
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  /** Na coluna "Como fica na lista" da janela, enquanto não há título: uma obra de exemplo do tipo (R8g, linha 73; R14c, 24). */
  const [exemplo, setExemplo] = useState<PedacoDaLista[] | null>(null);
  // O ponto dos campos vazios só vale numa fonte já cadastrada ou do DOI, ou depois que a pessoa começa a preencher.
  const comecou = !!base || !!rascunho || !!retomado || oQueFoiDigitado(f) !== inicial.current;
  const descricao = DESCRICAO_DOS_TIPOS[f.tipo];
  const erroDe = (campo: string) => erros.find((e) => e.campo === campo)?.mensagem;
  const id = (campo: string) => `${prefixo}-${campo}`;
  const casos = casosDoTipo(f.tipo);
  const papeis = papeisNaTela(f);
  // Os papéis essenciais do tipo (o depositante da patente, a direção do filme) já aparecem abertos, mesmo vazios.
  const papeisFechados = papeis.filter((p) => !f.papeis[p.papel] && !papelEhEssencial(p, f.subtipo));
  /** A obra original abre com o tradutor, ou pelo "+", e fica aberta quando já tem algum dado. */
  const [originalAberta, setOriginalAberta] = useState(false);
  const obraOriginalAberta = temObraOriginal(f.tipo) && (originalAberta || !!f.papeis.tradutor?.length || !!f.dataOriginal.ano.trim() || CAMPOS_DA_OBRA_ORIGINAL.some((c) => !!f.texto[c.chave].trim()));
  const campos = camposDoTipo(f.tipo, f.subtipo);
  const principais = campos.filter((c) => !c.emMais);
  /** Os dados de descrição que a tela oferece: os do tipo, e os de outro tipo só quando a obra já os traz. */
  const mais = campos.filter((c) => c.emMais && (!c.fora || !!f.texto[c.chave].trim()));
  const visivel = (c: CampoDeTexto) => !c.raro || abertos.has(c.chave) || !!f.texto[c.chave].trim() || !!erroDe(c.chave);
  const opcoesDoFormulario = { existentes, base, outras };
  /** O que a obra tem e este tipo não mostra (R0c-2): fica guardado, numa linha no fim, cada dado com um "×". */
  const guardados = dadosGuardados(f, base);
  const linhaDosGuardados = useRef<HTMLDivElement>(null);
  /** A chave que o Apud escolheria para a obra como está (o exemplo do campo vazio da chave). */
  const chaveEscolhida = (() => {
    const r = f.texto.titulo.trim() ? esbocoDaReferencia(f, { existentes: [], base }) : null;
    return r ? chaveSemLetra(r) : undefined;
  })();

  // Veio do "@" com o sobrenome escrito (17e-B): o cursor já vai para os prenomes (ou, sem sobrenome, para o sobrenome).
  useEffect(() => {
    if (comecarCom) document.getElementById(id(`autores.0.${comecarCom.sobrenome.trim() ? "prenomes" : "sobrenome"}`))?.focus();
    // Só na abertura do formulário.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!estilo) return;
    let vivo = true;
    setMostrados(null);
    estilo
      .camposMostrados(f.tipo, f.subtipo)
      .then((m) => vivo && setMostrados(m))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [estilo, f.tipo, f.subtipo]);

  /**
   * O que falta e o que a pessoa mandou ignorar (R11b: a conta de src/referencias/faltam.ts, a mesma da etiqueta "faltam
   * dados"). Só depois que a pessoa começa: o dado que falta ganha o ponto amarelo (R6j; antes, a faixa).
   */
  const conta = estilo && comecou && mostrados ? oQueFalta(f, mostrados) : null;
  const faltamAgora = conta?.faltam ?? [];
  const ignoradosAgora = conta?.ignorados ?? [];
  const chavesQueFaltam = new Set(faltamAgora.map((d) => d.chave));
  const falta = (c: CampoDeTexto) => chavesQueFaltam.has(c.chave);
  const codigos = existentes.join("\n");
  /** Os campos que faltam (com o ponto amarelo), com o nome que vai entre colchetes na referência pronta (R4b-6). */
  const faltando = principais.filter((c) => visivel(c) && falta(c)).map((c) => ({ chave: c.chave, rotulo: c.rotulo }));
  const chaveDasFaltas = faltando.map((c) => c.chave).join("|");
  useEffect(() => {
    if (!estilo) return;
    const esboco = esbocoDaReferencia(comAsFaltas(f, faltando), { existentes: codigos ? codigos.split("\n") : [], base, outras });
    if (!esboco) {
      setPronta(null);
      return;
    }
    let vivo = true;
    // Uma pausa curta: a obra se monta quando a pessoa para de digitar, e não a cada tecla.
    const relogio = setTimeout(() => {
      estilo
        .montar([esboco])
        .then(([pedacos]) => vivo && setPronta(pedacos?.length ? pedacos : null))
        .catch(() => vivo && setPronta(null));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(relogio);
    };
    // `faltando` muda junto com `f` e `mostrados`; a chave dele basta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estilo, f, codigos, base, outras, chaveDasFaltas]);

  /** O que não é um campo de texto (um papel, a obra original, uma data, o caso do tipo): o modelo não o mostra? (5f-4c) */
  const semUso = (chave: ChaveMostrada) => !!estilo && !!mostrados && !mostrados.has(chave);
  const pessoaVazia = (a: AutorNoFormulario) => (a.tipo === "pessoa" ? !a.sobrenome.trim() : !a.nome.trim());
  const dicaSemUso = <span className="fr-dica sem-uso">{SEM_USO}</span>;

  const semAutor = chavesQueFaltam.has("autor");
  const semData = chavesQueFaltam.has("ano");

  // "Ignorar" e "Avisar de novo" (R11b): um botão troca pelo outro, e o foco vai junto (não se perde no corpo da janela).
  const [focoNaFalta, setFocoNaFalta] = useState<"ignorar" | "avisar" | null>(null);
  const botaoIgnorar = useRef<HTMLButtonElement>(null);
  const botaoAvisar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focoNaFalta) return;
    (focoNaFalta === "ignorar" ? botaoIgnorar : botaoAvisar).current?.focus();
    setFocoNaFalta(null);
  }, [focoNaFalta]);
  /** Ignora tudo o que falta agora (vale ao salvar; Cancelar desfaz). */
  const ignorarOQueFalta = () => {
    setF({ ...f, ignorados: [...new Set([...(f.ignorados ?? []), ...faltamAgora.map((d) => d.chave)])].sort() });
    setFocoNaFalta("avisar");
  };
  /** Tira a marca do que está ignorado e à vista: volta a faltar. */
  const avisarDeNovo = () => {
    const tirar = new Set(ignoradosAgora.map((d) => d.chave));
    const ficam = (f.ignorados ?? []).filter((k) => !tirar.has(k));
    const { ignorados: _antes, ...resto } = f;
    setF(ficam.length ? { ...resto, ignorados: ficam } : resto);
    setFocoNaFalta("ignorar");
  };

  /** "Passar para minúsculas" (5e-4): o título e o subtítulo juntos; depois de usar, "Desfazer" até a pessoa mexer neles. */
  const botaoDasMinusculas = (chave: ChaveDoCampo) => {
    const sub = SUBTITULO_DO_TITULO[chave]!;
    const lido = (c: ChaveDoCampo): readonly TrechoDoTitulo[] => (aceitaForma(c) ? trechosDoCampo(f, c) : f.texto[c] ? [{ texto: f.texto[c] }] : []);
    const com = (g: Formulario, c: ChaveDoCampo, t: readonly TrechoDoTitulo[]): Formulario => (aceitaForma(c) ? comOTituloNoCampo(g, c, t) : { ...g, texto: { ...g.texto, [c]: t.map((x) => (ehTexto(x) ? x.texto : x.legivel)).join("") } });
    const [titulo, subtitulo] = [lido(chave), lido(sub)];
    const desfazer = antesDasMinusculas?.chave === chave && antesDasMinusculas.depois === f.texto[chave] && antesDasMinusculas.subDepois === f.texto[sub] ? antesDasMinusculas : null;
    if (!desfazer && !tituloPedeMinusculas(titulo) && !tituloPedeMinusculas(subtitulo)) return null;
    return (
      <span className="mais-campo">
      <Botao
        variante="quieto"
        altura={24}
        data-dica={desfazer ? "Volta o título como estava" : "Deixa maiúscula só a primeira letra (e as siglas). Confira os nomes próprios."}
        onClick={(ev) => {
          // O botão fica dentro do rótulo do campo: o clique não pode ir para o campo.
          ev.preventDefault();
          if (desfazer) {
            setF(com(com(f, chave, desfazer.titulo), sub, desfazer.subtitulo));
            setAntesDasMinusculas(null);
            return;
          }
          const novo = com(com(f, chave, tituloParaMinusculas(titulo)), sub, tituloParaMinusculas(subtitulo, "como estava"));
          setF(novo);
          setAntesDasMinusculas({ chave, titulo, subtitulo, depois: novo.texto[chave], subDepois: novo.texto[sub] });
        }}
      >
        {desfazer ? "Desfazer as minúsculas" : "Passar para minúsculas"}
      </Botao>
      </span>
    );
  };

  /** Um campo de texto do tipo: aberto, ou o "+ rótulo" que o abre (os raros, os dados de descrição). */
  const campoDeTexto = (c: CampoDeTexto) => {
    if (!visivel(c)) {
      return (
        <span key={c.chave} className="mais-campo">
          <Botao
            variante="quieto"
            altura={24}
            icone="novo"
            id={id(`mais-${c.chave}`)}
            onClick={() => {
              setAbertos((a) => new Set(a).add(c.chave));
              setTimeout(() => document.getElementById(id(c.chave))?.focus());
            }}
          >
            {c.rotulo}
          </Botao>
        </span>
      );
    }
    const exemplo = c.chave === "chave" ? (chaveEscolhida ?? c.exemplo) : c.exemplo;
    const comum = {
      id: id(c.chave),
      value: f.texto[c.chave],
      placeholder: exemplo,
      "aria-invalid": erroDe(c.chave) ? (true as const) : undefined,
    };
    const emTitulo = aceitaForma(c.chave) ? c.chave : undefined;
    // O campo de um título não é um `input`: a caixa não pode ser o `label`, que levaria o cursor para o fim a cada clique.
    const Caixa = emTitulo ? "div" : "label";
    const Nome = emTitulo ? "label" : "span";
    return (
      <Caixa
        key={c.chave}
        className={`campo-form ${c.curto ? "" : "inteiro"} ${falta(c) ? "falta" : ""}`}
        {...(emTitulo ? {} : { htmlFor: id(c.chave) })}
        data-dica={falta(c) ? "Vazio: o modelo mostra este dado" : undefined}
      >
        <Nome className="campo-form__nome" {...(emTitulo ? { htmlFor: id(c.chave) } : {})}>
          {c.raro ? (
            // O campo aberto pelo "+" se fecha pelo "×" (R0c-2; A-10 = B-10): o dado sai, e o "+" volta.
            <span className="rotulo-com-x">
              {c.rotulo}
              <BotaoDeIcone
                nome={`Tirar ${c.rotulo}`}
                icone="fechar"
                altura={24}
                data-dica="Tira o dado e fecha o campo"
                onClick={(ev) => {
                  // O botão fica dentro do rótulo do campo: o clique não pode ir para o campo.
                  ev.preventDefault();
                  setF({ ...f, texto: { ...f.texto, [c.chave]: "" } });
                  setAbertos((a) => {
                    const n = new Set(a);
                    n.delete(c.chave);
                    return n;
                  });
                  setErros((e) => e.filter((x) => x.campo !== c.chave));
                  setTimeout(() =>
                    document.getElementById(id(`mais-${c.chave}`))?.focus(),
                  );
                }}
              />
            </span>
          ) : (
            c.rotulo
          )}
          {falta(c) && <PontoQueFalta />}
        </Nome>
        {falta(c) && (
          <span className="oculto"> (vazio; o modelo mostra este dado)</span>
        )}
        {emTitulo ? (
          <CampoDoTitulo
            id={id(c.chave)}
            comCaixa
            rotulo={falta(c) ? `${c.rotulo} (vazio; o modelo mostra este dado)` : c.rotulo}
            trechos={trechosDoCampo(f, emTitulo)}
            marcas={MARCAS_DO_TITULO_DA_OBRA}
            convite={exemplo}
            invalido={!!erroDe(c.chave)}
            aoTeclar={(ev) => {
              // O Enter de um campo comum: envia o formulário.
              if (ev.key !== "Enter" || ev.isComposing) return false;
              formulario.current?.requestSubmit();
              return true;
            }}
            aoMudar={(t) => setF((antes) => comOTituloNoCampo(antes, emTitulo, t))}
          />
        ) : c.area ? (
          <textarea {...comum} rows={3} onChange={(ev) => setF({ ...f, texto: { ...f.texto, [c.chave]: ev.target.value } })} />
        ) : (
          <input {...comum} onChange={(ev) => setF({ ...f, texto: { ...f.texto, [c.chave]: ev.target.value } })} />
        )}
        {comMinusculas(f.tipo, c.chave) && botaoDasMinusculas(c.chave)}
        {!!estilo && !!mostrados && !c.semNota && !mostrados.has(c.chave) && !!f.texto[c.chave].trim() && <span className="fr-dica sem-uso">{SEM_USO}</span>}
        {erroDe(c.chave) && <span className="fr-erro">{erroDe(c.chave)}</span>}
      </Caixa>
    );
  };

  /** Os campos de uma seção: os de sempre numa grade, e cada grupo que abre por uma pergunta à parte. */
  const desenharCampos = (lista: CampoDeTexto[]) =>
    pedacosDosCampos(lista).map((pedaco, k) => {
      const campos = pedaco.campos.map((c) => campoDeTexto(c));
      if (!pedaco.grupo) {
        return (
          <div key={k} className="grade-form">
            {campos}
          </div>
        );
      }
      const grupo = pedaco.grupo;
      const aberto = grupos.has(grupo);
      return (
        <div key={k} className="grupo-da-pergunta">
          <label className="marcar-form" htmlFor={id(`grupo-${grupo}`)}>
            <input
              type="checkbox"
              id={id(`grupo-${grupo}`)}
              checked={aberto}
              onChange={(ev) => {
                const marcado = ev.target.checked;
                setGrupos((g) => {
                  const n = new Set(g);
                  if (marcado) n.add(grupo);
                  else n.delete(grupo);
                  return n;
                });
                // Desmarcar tira os dados do grupo: o que não aparece não vai para a referência.
                if (!marcado)
                  setF({
                    ...f,
                    texto: {
                      ...f.texto,
                      ...Object.fromEntries(
                        pedaco.campos.map((c) => [c.chave, ""]),
                      ),
                    },
                  });
              }}
            />
            {PERGUNTA_DO_GRUPO[grupo]}
          </label>
          {aberto && (
            <div className="grupo-form">
              <div className="grade-form">{campos}</div>
            </div>
          )}
        </div>
      );
    });

  /** Há outras pessoas da obra ou a obra original a abrir (o "+ Tradutor", o "+ Obra original"). */
  const soExemplo = !!lugarDaPronta && !pronta;
  useEffect(() => {
    if (!estilo || !soExemplo) {
      setExemplo(null);
      return;
    }
    const obra = obraDeExemploDoTipo(f.tipo, f.subtipo, mostrados);
    if (!obra) return setExemplo(null);
    let vivo = true;
    estilo
      .montar([obra])
      .then(([pedacos]) => vivo && setExemplo(pedacos?.length ? pedacos : null))
      .catch(() => vivo && setExemplo(null));
    return () => {
      vivo = false;
    };
  }, [estilo, soExemplo, f.tipo, f.subtipo, mostrados]);
  // O arranjo da lista do modelo (R14c, 24): a referência e o exemplo saem como lá. Acompanha a referência, para uma
  // troca de modelo com o formulário aberto valer também aqui.
  const [forma, setForma] = useState<FormaDaPronta | null>(null);
  useEffect(() => {
    let vivo = true;
    estilo?.forma?.().then(
      (nova) => vivo && setForma(nova),
      () => vivo && setForma(null),
    );
    return () => {
      vivo = false;
    };
  }, [estilo, pronta]);
  const temOutros =
    papeisFechados.length > 0 ||
    (temObraOriginal(f.tipo) && !obraOriginalAberta);

  /** O clique no "[cidade da revista]" da referência pronta leva ao campo dele, com o foco (R9b, W18). */
  const irAoCampoQueFalta = (nome: string) => {
    const campo = faltando.find((c) => c.rotulo.toLocaleLowerCase("pt-BR") === nome);
    const el = campo ? document.getElementById(id(campo.chave)) : null;
    el?.focus();
  };
  const caixaDaPronta = (
    <div className="form-ref__pronta" aria-live="polite">
      <p
        className="form-ref__pronta-texto"
        style={forma && (pronta || (exemplo && soExemplo)) ? arranjoDaLista(forma) : undefined}
      >
        {pronta ? (
          <MarcaDaFalta pedacos={pronta} aoIrAoCampo={irAoCampoQueFalta} />
        ) : (
          <>
            <span className={exemplo && soExemplo ? "ap-so-leitor" : "form-ref__pronta-vazia"}>Escreva o título para ver a referência.</span>
            {/* A obra de exemplo só enfeita: o leitor de tela ouve a frase de cima (R8g, linha 73; R14c, 24). */}
            {exemplo && soExemplo ? (
              <span className="form-ref__pronta-exemplo" aria-hidden="true">
                <MarcaDaFalta pedacos={exemplo} />
              </span>
            ) : null}
          </>
        )}
      </p>
      {pronta && faltamAgora.length > 0 ? (
        <p className="form-ref__faltam">
          <span>{fraseDasFaltas(faltamAgora)}</span>
          <Botao ref={botaoIgnorar} variante="quieto" altura={24} aria-label={`Ignorar o que falta: ${listaDosDados(faltamAgora)}`} onClick={ignorarOQueFalta}>
            Ignorar
          </Botao>
        </p>
      ) : null}
      {pronta && ignoradosAgora.length > 0 ? (
        <p className="form-ref__faltam form-ref__ignorados">
          <span>{fraseDosIgnorados(ignoradosAgora)}</span>
          <Botao ref={botaoAvisar} variante="quieto" altura={24} aria-label={`Avisar de novo: ${listaDosDados(ignoradosAgora)}`} onClick={avisarDeNovo}>
            Avisar de novo
          </Botao>
        </p>
      ) : null}
    </div>
  );

  const salvar = () => {
    const r = formularioParaReferencia(f, opcoesDoFormulario);
    if (r.ok) {
      aoSalvar(r.referencia);
    }
    else {
      setErros(r.erros);
      // Leva a pessoa ao primeiro problema.
      const primeiro = r.erros.find((e) => e.campo);
      if (primeiro) setTimeout(() => document.getElementById(id(primeiro.campo))?.focus());
    }
  };

  return (
    <form
      ref={formulario}
      className="form-ref"
      id={naJanela?.id}
      data-na-janela={naJanela ? "" : undefined}
      aria-label={origemDoArquivo ? (origemDoArquivo.busca ? TITULO_DA_CONFERENCIA_DO_PDF : "Conferir obra do arquivo") : origemDaBusca ? tituloDaConferencia(origemDaBusca.busca, origemDaBusca.doPdf, !!origemDaBusca.doEndereco) : base ? "Editar obra" : rascunho ? rascunho.titulo : "Nova obra"}
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        salvar();
      }}
    >
      {!naJanela || travada ? (
        <div className="form-ref__topo">
          {!naJanela ? <p className="form-ref-titulo">{origemDoArquivo ? (origemDoArquivo.busca ? TITULO_DA_CONFERENCIA_DO_PDF : "Conferir a obra do arquivo") : origemDaBusca ? tituloDaConferencia(origemDaBusca.busca, origemDaBusca.doPdf, !!origemDaBusca.doEndereco) : base ? "Editar obra" : rascunho ? rascunho.titulo : "Nova obra"}</p> : null}
          {travada ? (
            <span className="form-ref__travada">
              <Icone nome="travado" tamanho={15} />
              <Etiqueta tom="cinza">Travada</Etiqueta>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* A referência como vai sair (R3c, R4b-6): no alto, numa caixa, com o que falta entre colchetes, em amarelo. Na
          janela da Biblioteca (R6j, duas colunas), ela vai para a coluna da direita (`lugarDaPronta`). */}
      {estilo &&
        (lugarDaPronta
          ? createPortal(caixaDaPronta, lugarDaPronta)
          : caixaDaPronta)}

      {origemDoArquivo && (
        <div className="fr-aviso" role="status">
          <p>
            {origemDoArquivo.busca
              ? `${deOndeVieram(origemDoArquivo.busca.servico, { nome: origemDoArquivo.arquivo, busca: origemDoArquivo.busca.busca })} `
              : `Esta obra veio do arquivo “${origemDoArquivo.arquivo}”. `}
            Confira cada campo e corrija o que precisar: a correção vale quando você trouxer as obras.
          </p>
          {origemDoArquivo.busca?.avisos.map((a) => <p key={a}>{a}</p>)}
          {origemDoArquivo.perdas.length > 0 && (
            <ul>
              {origemDoArquivo.perdas.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {origemDaBusca && (
        <div className="fr-aviso" role="status">
          <p>{fraseDaOrigem(origemDaBusca.servico, origemDaBusca.doPdf && origemDaBusca.busca !== "pagina" ? { nome: origemDaBusca.doPdf, busca: origemDaBusca.busca } : undefined, origemDaBusca.doEndereco, NOME_DO_BOTAO)}</p>
          {origemDaBusca.avisos.length > 0 && (
            <ul>
              {origemDaBusca.avisos.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <EscolhaDoTipo
        tipo={f.tipo}
        abertoDeInicio={tipoEmDestaque?.menuAberto}
        aoEscolher={(tipo) => {
          setF(trocarDeTipo(f, tipo));
          // As perguntas abertas e os campos raros abertos eram do tipo de antes.
          setGrupos(new Set());
        }}
      />

      {casos.length > 0 && (
        <div className="pergunta-do-caso" role="radiogroup" aria-label={PERGUNTA_DO_CASO[f.tipo]}>
          <span className="janela-rotulo">{PERGUNTA_DO_CASO[f.tipo]}</span>
          <EscolhaEntrePoucas rotulo={PERGUNTA_DO_CASO[f.tipo] ?? "Caso"} valor={f.subtipo} aoMudar={(c) => setF(comOCaso(f, c))} opcoes={casos.map((c) => ({ valor: c, rotulo: rotuloDoCaso(c) }))} />
          {comecou && semUso("caso") && dicaSemUso}
        </div>
      )}

      <Autores
        rotulo={descricao.rotuloDosAutores}
        exemplo={descricao.exemploDosAutores}
        linhas={f.autores}
        aoMudar={(autores) => setF({ ...f, autores })}
        erroDe={erroDe}
        prefixo="autores"
        id={id}
        comDica
        comPartes={f.tipo !== "lei"}
        falta={semAutor}
      />
      {descricao.rotuloDosAutoresOrganizadores && (
        <label className="marcar-form" htmlFor={id("autoresOrganizadores")}>
          <input
            type="checkbox"
            id={id("autoresOrganizadores")}
            checked={f.autoresOrganizadores}
            onChange={(ev) => setF({ ...f, autoresOrganizadores: ev.target.checked })}
          />
          {descricao.rotuloDosAutoresOrganizadores}
        </label>
      )}

      {/* As outras pessoas da obra: as essenciais do tipo já abertas; as outras, pelo "+" (como o "Nome pelo qual é conhecida"). */}
      {papeis.map((papel) => {
        const linhas = f.papeis[papel.papel] ?? (papelEhEssencial(papel, f.subtipo) ? [linhaDoPapel(papel)] : undefined);
        if (!linhas) return null;
        const chave = `papel:${papel.papel}` as const;
        const preenchido = linhas.some((a) => !pessoaVazia(a));
        // Só os papéis do tipo foram sondados: o que veio de outro tipo (um tradutor numa patente) fica sem a nota.
        const doTipo = papeisDoTipo(f.tipo, f.subtipo).some((p) => p.papel === papel.papel);
        return (
          <Fragment key={papel.papel}>
            <Autores
              rotulo={papel.legenda}
              termo={papel.botao.toLowerCase()}
              linhas={linhas}
              aoMudar={(novas) => {
                // Sem nenhuma linha, o papel que não é essencial volta a ser um "+".
                const { [papel.papel]: _tira, ...resto } = f.papeis;
                setF({ ...f, papeis: novas.length || papelEhEssencial(papel, f.subtipo) ? { ...resto, [papel.papel]: novas } : resto });
              }}
              erroDe={erroDe}
              prefixo={`papeis.${papel.papel}`}
              id={id}
              falta={chavesQueFaltam.has(chave)}
            />
            {doTipo && preenchido && semUso(chave) && dicaSemUso}
          </Fragment>
        );
      })}
      {obraOriginalAberta && (
        <fieldset className="grupo-form">
          <legend>Obra original</legend>
          <div className="grade-form">
            {CAMPOS_DA_OBRA_ORIGINAL.map((c) => (
              <label key={c.chave} className={`campo-form ${c.curto ? "" : "inteiro"}`} htmlFor={id(c.chave)}>
                {c.rotulo}
                <input id={id(c.chave)} value={f.texto[c.chave]} placeholder={c.exemplo} onChange={(ev) => setF({ ...f, texto: { ...f.texto, [c.chave]: ev.target.value } })} />
              </label>
            ))}
          </div>
          <DataDigitada valor={f.dataOriginal} aoMudar={(dataOriginal) => setF({ ...f, dataOriginal })} campo="dataOriginal" legenda="Data da obra original" erroDe={erroDe} id={id} />
          {semUso("original") && (CAMPOS_DA_OBRA_ORIGINAL.some((c) => f.texto[c.chave].trim()) || !!f.dataOriginal.ano.trim()) && dicaSemUso}
        </fieldset>
      )}
      {secoesDosCampos(principais).map((secao) => (
        <section
          key={secao.nome}
          className="form-ref__secao"
          aria-label={secao.nome}
        >
          <h3 className="form-ref__secao-nome">{secao.nome}</h3>
          {desenharCampos(secao.campos)}
        </section>
      ))}

      {descricao.textoDaReferencia && (
        <label className="campo-form inteiro" htmlFor={id("textoPronto")}>
          Texto da referência
          <textarea
            id={id("textoPronto")}
            rows={3}
            value={f.textoPronto}
            placeholder="SOBRENOME, Nome. *Título em itálico*. Cidade: Editora, 2019."
            onChange={(ev) => setF({ ...f, textoPronto: ev.target.value })}
          />
        </label>
      )}

      {descricao.rotuloDosOrganizadores &&
        (descricao.rotuloDosAutoresDoLivro ? (
          <>
            <div className="pergunta-do-caso" role="radiogroup" aria-label="O livro é de">
              <span className="janela-rotulo">{f.tipo === "capitulo" ? "O livro é de" : "O dicionário ou a enciclopédia é de"}</span>
              <EscolhaEntrePoucas
                rotulo="O livro é de"
                valor={f.livroDeAutores ? "autores" : "organizadores"}
                aoMudar={(v) => setF({ ...f, livroDeAutores: v === "autores" })}
                opcoes={[
                  { valor: "organizadores", rotulo: "Organizadores" },
                  { valor: "autores", rotulo: "Autores" },
                ]}
              />
            </div>
            {f.livroDeAutores ? (
              <Autores
                rotulo={descricao.rotuloDosAutoresDoLivro}
                linhas={f.autoresDoLivro}
                aoMudar={(autoresDoLivro) => setF({ ...f, autoresDoLivro })}
                erroDe={erroDe}
                prefixo="autoresDoLivro"
                id={id}
              />
            ) : (
              <Autores
                rotulo={descricao.rotuloDosOrganizadores}
                linhas={f.organizadores}
                aoMudar={(organizadores) => setF({ ...f, organizadores })}
                erroDe={erroDe}
                prefixo="organizadores"
                id={id}
              />
            )}
          </>
        ) : (
          <Autores
            rotulo={descricao.rotuloDosOrganizadores}
            linhas={f.organizadores}
            aoMudar={(organizadores) => setF({ ...f, organizadores })}
            erroDe={erroDe}
            prefixo="organizadores"
            id={id}
          />
        ))}

      <fieldset className={`grupo-form ${semData ? "falta" : ""}`} data-dica={semData ? "Vazio: o modelo mostra este dado" : undefined}>
        <legend>{descricao.legendaDaData ?? "Data de publicação"}</legend>
        <DataDigitada valor={f.data} aoMudar={(data) => setF({ ...f, data })} campo="data" erroDe={erroDe} id={id} />
        <label className="campo-form" htmlFor={id("dataIncerta")}>
          Ou data incerta
          <input
            id={id("dataIncerta")}
            value={f.dataIncerta}
            placeholder="[2019?] ou [201-]"
            aria-invalid={erroDe("dataIncerta") ? true : undefined}
            onChange={(ev) => setF({ ...f, dataIncerta: ev.target.value })}
          />
          {erroDe("dataIncerta") && <span className="fr-erro">{erroDe("dataIncerta")}</span>}
        </label>
      </fieldset>

      {(descricao.datasExtras ?? []).map((extra) => {
        const chave = `data:${extra.campo}` as const;
        const preenchida = !!f[extra.campo].ano.trim();
        const falta = chavesQueFaltam.has(chave);
        return (
          <fieldset key={extra.campo} className={`grupo-form ${falta ? "falta" : ""}`} data-dica={falta ? "Vazio: o modelo mostra este dado" : undefined}>
            <legend>{extra.legenda}</legend>
            <DataDigitada valor={f[extra.campo]} aoMudar={(d) => setF({ ...f, [extra.campo]: d })} campo={extra.campo} erroDe={erroDe} id={id} />
            {preenchida && semUso(chave) && dicaSemUso}
          </fieldset>
        );
      })}

      <fieldset className="grupo-form">
        <legend>Data de acesso</legend>
        <DataDigitada valor={f.acesso} aoMudar={(acesso) => setF({ ...f, acesso })} campo="acesso" erroDe={erroDe} id={id} />
        {/* Decisão 21 (escolha do Francisco, 02/12/2026): o Apud não preenche sozinho; vazia, a obra sai sem "Acesso em". */}
        <span className="hoje-do-acesso">
          <Botao variante="quieto" altura={24} onClick={() => setF({ ...f, acesso: hojeNoFormulario() })}>
            Hoje
          </Botao>
        </span>
      </fieldset>

      {/* Os dados de descrição (ISBN, idioma, resumo, coleção, chave…) e as outras pessoas da obra (tradutor…) e a obra
          original (R6j: saíram do meio do formulário): cada um abre pelo seu "+", atrás de "Mais dados ›". */}
      {(mais.length > 0 || temOutros) && (
        <div
          className="mais-dados"
          role="group"
          aria-label="Mais dados da obra"
        >
          {mais.some((c) => visivel(c)) && (
            <div className="grade-form">
              {mais.filter(visivel).map((c) => campoDeTexto(c))}
            </div>
          )}
          {(mais.some((c) => !visivel(c)) || temOutros) && (
            <>
              <Botao variante="quieto" altura={28} data-mais-dados="" aria-expanded={maisAbertos} onClick={() => setMaisAbertos((a) => !a)}>
                Mais dados {maisAbertos ? "‹" : "›"}
              </Botao>
              {maisAbertos ? (
                <div className="botoes-de-mais">
                  {papeisFechados.map((papel) => (
                    <Botao
                      key={papel.papel}
                      variante="quieto"
                      altura={24}
                      icone="novo"
                      onClick={() => {
                        setF({
                          ...f,
                          papeis: {
                            ...f.papeis,
                            [papel.papel]: [linhaDoPapel(papel)],
                          },
                        });
                        // O tradutor abre junto a obra original (escolha do Francisco): quem traduz, traduziu de alguma obra.
                        if (
                          papel.papel === "tradutor" &&
                          temObraOriginal(f.tipo)
                        )
                          setOriginalAberta(true);
                      }}
                    >
                      {papel.botao}
                    </Botao>
                  ))}
                  {temObraOriginal(f.tipo) && !obraOriginalAberta && (
                    <Botao variante="quieto" altura={24} icone="novo" onClick={() => setOriginalAberta(true)}>
                      Obra original
                    </Botao>
                  )}
                  {mais.filter((c) => !visivel(c)).map((c) => campoDeTexto(c))}
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* O que a obra tem e este tipo não mostra (R0c-2): guardado, à vista, cada dado com um "×" que o tira da obra. */}
      {guardados.length > 0 && (
        <div ref={linhaDosGuardados} className="botoes-de-mais guardados-da-obra" role="group" aria-label="Guardado com a obra">
          <span className="janela-rotulo" data-dica="Dados que a obra tem e que este tipo não mostra. O × tira o dado da obra.">
            Guardado com a obra:
          </span>
          {guardados.map((g, i) => {
            const texto = g.valor ? `${g.rotulo}: ${g.valor}` : g.rotulo;
            return (
              <span key={g.id} className="guardado">
                <span className="guardado-texto" data-dica={texto}>
                  {texto}
                </span>
                <BotaoDeIcone
                  nome={`Tirar ${g.rotulo}`}
                  icone="fechar"
                  altura={24}
                  data-dica="Tira o dado da obra"
                  onClick={() => {
                    setF(tirarGuardado(f, g.id));
                    // O foco vai para o "×" do dado seguinte (ou do de antes), e não se perde.
                    setTimeout(() => {
                      const xs = linhaDosGuardados.current?.querySelectorAll<HTMLButtonElement>(".guardado button");
                      if (xs?.length) xs[Math.min(i, xs.length - 1)].focus();
                    });
                  }}
                />
              </span>
            );
          })}
        </div>
      )}

      {erros.length > 0 && (
        <p className="fr-erro-geral" role="alert">
          Confira {erros.length === 1 ? "o campo marcado" : `os ${erros.length} campos marcados`}.
          {erros.filter((e) => !e.campo).map((e) => ` ${e.mensagem}`)}
        </p>
      )}

      {aoMarcar && (
        <div className="campo-form">
          <span className="janela-rotulo">Sem citação no texto</span>
          <MarcasDaObra marca={marca} aoMarcar={aoMarcar} />
        </div>
      )}

      {aoForaDaLista && (
        <div className="campo-form">
          <span className="janela-rotulo">Na lista de referências</span>
          <ForaDaListaDaObra fora={!!foraDaLista} aoMudar={aoForaDaLista} />
        </div>
      )}

      {!naJanela ? (
        <div className="pe-do-form">
          <Botao altura={32} onClick={aoCancelar}>
            {origemDoArquivo ? "Voltar à lista" : "Cancelar"}
          </Botao>
          <Botao altura={32} variante="principal" type="submit">
            {origemDoArquivo ? "Guardar a correção" : NOME_DO_BOTAO}
          </Botao>
        </div>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------------------

function Autores(p: {
  rotulo: string;
  exemplo?: string;
  linhas: AutorNoFormulario[];
  aoMudar: (linhas: AutorNoFormulario[]) => void;
  erroDe: (campo: string) => string | undefined;
  /** O começo do nome do campo nos erros: "autores", "organizadores", "autoresDoLivro", "papeis.tradutor". */
  prefixo: string;
  /** Como a pessoa da linha se chama nos rótulos de leitor de tela: "autor", "tradutor". */
  termo?: string;
  id: (campo: string) => string;
  comDica?: boolean;
  /** Os autores da obra (não os organizadores) têm o "+" do nome conhecido e da sigla e da jurisdição (5c-2). */
  comPartes?: boolean;
  /** Nenhum autor escrito, e o modelo mostra o autor: o ponto de campo vazio (5e-3). */
  falta?: boolean;
}) {
  const { linhas, aoMudar } = p;
  /** O texto de leitor de tela de uma linha: "Sobrenome do autor 1", ou "Sobrenome (tradutor) 1" nas outras pessoas da obra. */
  const nomeDe = (antes: string, depois: string, i: number) => (p.termo ? `${antes} (${p.termo}) ${i + 1}` : `${antes} ${depois} ${i + 1}`);
  const trocar = (i: number, nova: AutorNoFormulario) => aoMudar(linhas.map((l, j) => (j === i ? nova : l)));
  /** As linhas de agora, para o arrasto (que muda a ordem várias vezes antes de a tela se refazer). */
  const atuais = useRef(linhas);
  atuais.current = linhas;
  const lista = useRef<HTMLDivElement>(null);
  const [arrastada, setArrastada] = useState<number | null>(null);
  const moverPara = (de: number, para: number) => {
    const copia = [...atuais.current];
    const [linha] = copia.splice(de, 1);
    copia.splice(para, 0, linha);
    atuais.current = copia;
    aoMudar(copia);
  };
  const idDaAlca = (i: number) => p.id(`${p.prefixo}.${i}.alca`);

  /** A alça (R6j, prévia aprovada pelo Francisco): arrastar com o mouse muda a ordem; com o teclado, as setas para cima e
   * para baixo. Antes, "↑" e "↓" em cada linha. */
  const arrastar = (i: number, ev: React.PointerEvent<HTMLButtonElement>) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    let atual = i;
    setArrastada(i);
    const mexer = (e: PointerEvent) => {
      const blocos = Array.from(lista.current?.querySelectorAll<HTMLElement>(":scope > .autor") ?? []);
      const abaixo = blocos.findIndex((b) => {
        const r = b.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2;
      });
      const destino = abaixo === -1 ? blocos.length - 1 : abaixo > atual ? abaixo - 1 : abaixo;
      if (destino !== atual) {
        moverPara(atual, destino);
        atual = destino;
        setArrastada(destino);
      }
    };
    const soltar = () => {
      document.removeEventListener("pointermove", mexer);
      document.removeEventListener("pointerup", soltar);
      document.removeEventListener("pointercancel", soltar);
      setArrastada(null);
    };
    document.addEventListener("pointermove", mexer);
    document.addEventListener("pointerup", soltar);
    document.addEventListener("pointercancel", soltar);
  };
  const teclarNaAlca = (i: number, ev: React.KeyboardEvent<HTMLButtonElement>) => {
    const para = ev.key === "ArrowUp" ? i - 1 : ev.key === "ArrowDown" ? i + 1 : null;
    if (para === null) return;
    ev.preventDefault();
    if (para < 0 || para >= linhas.length) return;
    moverPara(i, para);
    setTimeout(() => document.getElementById(idDaAlca(para))?.focus());
  };

  const abrirPartes = (a: AutorNoFormulario, i: number) => {
    trocar(i, a.tipo === "pessoa" ? { ...a, conhecido: "" } : { ...a, sigla: "", jurisdicao: "" });
    setTimeout(() => document.getElementById(p.id(`${p.prefixo}.${i}.${a.tipo === "pessoa" ? "conhecido" : "sigla"}`))?.focus());
  };
  const fecharPartes = (a: AutorNoFormulario, i: number) => {
    if (a.tipo === "pessoa") trocar(i, { ...a, conhecido: undefined });
    else trocar(i, { ...a, sigla: undefined, jurisdicao: undefined });
    setTimeout(() => document.getElementById(p.id(`${p.prefixo}.${i}.mais`))?.focus());
  };
  const partesAbertas = (a: AutorNoFormulario) => (a.tipo === "pessoa" ? a.conhecido !== undefined : a.sigla !== undefined || a.jurisdicao !== undefined);

  // O nome do botão que põe mais uma linha: "Autor", "Organizador", "Tradutor".
  const singular = p.termo ?? (p.prefixo === "organizadores" ? "organizador" : "autor");

  return (
    <fieldset className={`grupo-form ${p.falta ? "falta" : ""}`} data-dica={p.falta ? "Vazio: o modelo mostra este dado" : undefined}>
      <legend>
        {p.rotulo}
        {p.falta && <PontoQueFalta />}
      </legend>
      {linhas.some((a) => a.tipo === "pessoa") ? (
        <div className="autor__nomes" aria-hidden="true">
          <span className="autor__nome-sobrenome">Sobrenome</span>
          <span className="autor__nome-prenomes">Prenomes</span>
        </div>
      ) : null}
      <div className="autores" ref={lista}>
        {linhas.map((a, i) => (
          <div key={i} className="autor" data-arrastada={arrastada === i ? "" : undefined}>
            <div className={`autor__linha autor__linha--${a.tipo}`}>
              {linhas.length > 1 ? (
                <button
                  type="button"
                  id={idDaAlca(i)}
                  className="autor__alca"
                  aria-label={`${nomeDe("Mudar a ordem", "do autor", i)}: setas para cima e para baixo`}
                  data-dica="Arraste para mudar a ordem"
                  onPointerDown={(ev) => arrastar(i, ev)}
                  onKeyDown={(ev) => teclarNaAlca(i, ev)}
                >
                  <Icone nome="mover" tamanho={18} />
                </button>
              ) : null}
              {/* Pessoa ou instituição: a lista com caixa (escolha do Francisco em 18/12/2026, a partir do protótipo). */}
              <span className="autor__tipo">
                <ListaDaJanela
                  id={p.id(`${p.prefixo}.${i}.tipo`)}
                  rotulo={nomeDe("Tipo", "do autor", i)}
                  valor={a.tipo === "pessoa" ? "Pessoa" : "Instituição"}
                  itens={(["pessoa", "instituicao"] as const).map((t) => ({
                    tipo: "item" as const,
                    id: t,
                    rotulo: t === "pessoa" ? "Pessoa" : "Instituição",
                    marcado: a.tipo === t,
                    aoEscolher: () => {
                      if (a.tipo !== t) trocar(i, t === "pessoa" ? pessoaVazia() : instituicaoVazia());
                    },
                  }))}
                />
              </span>
              {a.tipo === "pessoa" ? (
                <>
                  <input
                    id={p.id(`${p.prefixo}.${i}.sobrenome`)}
                    className="autor__sobrenome"
                    aria-label={nomeDe("Sobrenome", "do autor", i)}
                    aria-invalid={p.erroDe(`${p.prefixo}.${i}.sobrenome`) ? true : undefined}
                    placeholder="Sobrenome"
                    spellCheck={false}
                    value={a.sobrenome}
                    onChange={(ev) => trocar(i, { ...a, sobrenome: ev.target.value })}
                  />
                  <input
                    id={p.id(`${p.prefixo}.${i}.prenomes`)}
                    className="autor__prenomes"
                    aria-label={nomeDe("Prenomes", "do autor", i)}
                    placeholder="Prenomes"
                    spellCheck={false}
                    value={a.prenomes}
                    onChange={(ev) => trocar(i, { ...a, prenomes: ev.target.value })}
                  />
                </>
              ) : (
                <input
                  id={p.id(`${p.prefixo}.${i}.nome`)}
                  className="autor__instituicao"
                  aria-label={p.termo ? nomeDe("Nome da instituição", "", i) : `Nome da instituição ${i + 1}`}
                  aria-invalid={p.erroDe(`${p.prefixo}.${i}.nome`) ? true : undefined}
                  placeholder={p.exemplo ?? "Nome da instituição, ou a sigla"}
                  spellCheck={false}
                  value={a.nome}
                  onChange={(ev) => trocar(i, { ...a, nome: ev.target.value })}
                />
              )}
              <span className="autor__tirar">
                <BotaoDeIcone nome={nomeDe("Tirar", "o autor", i)} icone="fechar" altura={28} perigoso onClick={() => aoMudar(linhas.filter((_, j) => j !== i))} />
              </span>
            </div>
            {p.erroDe(`${p.prefixo}.${i}.sobrenome`) && <span className="fr-erro autor__abaixo">{p.erroDe(`${p.prefixo}.${i}.sobrenome`)}</span>}
            {p.erroDe(`${p.prefixo}.${i}.nome`) && <span className="fr-erro autor__abaixo">{p.erroDe(`${p.prefixo}.${i}.nome`)}</span>}
            {/* O dado raro do nome (5c-2): embaixo da linha, alinhado ao nome; aberto, vira campo com o × para fechar. */}
            {p.comPartes && !partesAbertas(a) ? (
              <span className="autor__abaixo autor__mais">
                <Botao variante="quieto" altura={24} icone="novo" id={p.id(`${p.prefixo}.${i}.mais`)} onClick={() => abrirPartes(a, i)}>
                  {a.tipo === "pessoa" ? "Nome pelo qual é conhecido" : "Sigla e jurisdição"}
                </Botao>
              </span>
            ) : null}
            {p.comPartes && partesAbertas(a) ? (
              <div className="autor__abaixo autor__partes">
                {a.tipo === "pessoa" ? (
                  <label className="campo-form" htmlFor={p.id(`${p.prefixo}.${i}.conhecido`)}>
                    Nome pelo qual é conhecido
                    <input
                      id={p.id(`${p.prefixo}.${i}.conhecido`)}
                      placeholder="Francisco Castro"
                      spellCheck={false}
                      value={a.conhecido}
                      onChange={(ev) => trocar(i, { ...a, conhecido: ev.target.value })}
                    />
                  </label>
                ) : (
                  <>
                    <label className="campo-form" htmlFor={p.id(`${p.prefixo}.${i}.sigla`)}>
                      Sigla
                      <input id={p.id(`${p.prefixo}.${i}.sigla`)} placeholder="IBGE" value={a.sigla ?? ""} onChange={(ev) => trocar(i, { ...a, sigla: ev.target.value })} />
                    </label>
                    <label className="campo-form" htmlFor={p.id(`${p.prefixo}.${i}.jurisdicao`)}>
                      Jurisdição (órgão de governo)
                      <input
                        id={p.id(`${p.prefixo}.${i}.jurisdicao`)}
                        placeholder="Brasil"
                        value={a.jurisdicao ?? ""}
                        onChange={(ev) => trocar(i, { ...a, jurisdicao: ev.target.value })}
                      />
                    </label>
                  </>
                )}
                <span className="autor__fechar">
                  <BotaoDeIcone
                    nome={`${a.tipo === "pessoa" ? "Tirar o nome pelo qual é conhecido" : "Tirar a sigla e a jurisdição"}: ${nomeDe("", "autor", i).trim()}`}
                    icone="fechar"
                    altura={28}
                    onClick={() => fecharPartes(a, i)}
                  />
                </span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="adicionar-autor">
        <Botao variante="quieto" altura={28} icone="novo" onClick={() => aoMudar([...linhas, pessoaVazia()])}>
          {singular.charAt(0).toUpperCase() + singular.slice(1)}
        </Botao>
      </div>
    </fieldset>
  );
}

function DataDigitada(p: {
  valor: DataNoFormulario;
  aoMudar: (d: DataNoFormulario) => void;
  /** O começo do nome do campo nos erros: "data", "acesso", "dataDoJulgamento", "dataOriginal". */
  campo: string;
  /** O título da data para quem usa leitor de tela, quando a data está solta (a da obra original). */
  legenda?: string;
  erroDe: (campo: string) => string | undefined;
  id: (campo: string) => string;
}) {
  const { valor, aoMudar } = p;
  return (
    <div className="data-form" role={p.legenda ? "group" : undefined} aria-label={p.legenda}>
      <label className="campo-form" htmlFor={p.id(`${p.campo}.ano`)}>
        Ano
        <input
          id={p.id(`${p.campo}.ano`)}
          inputMode="numeric"
          maxLength={4}
          placeholder="2019"
          value={valor.ano}
          aria-invalid={p.erroDe(`${p.campo}.ano`) ? true : undefined}
          onChange={(ev) => aoMudar({ ...valor, ano: ev.target.value })}
        />
      </label>
      <div className="campo-form">
        <label htmlFor={p.id(`${p.campo}.mes`)}>Mês</label>
        <ListaDaJanela
          id={p.id(`${p.campo}.mes`)}
          rotulo={`Mês${p.legenda ? ` (${p.legenda})` : ""}`}
          valor={valor.mes ? MESES[Number(valor.mes) - 1] : "—"}
          itens={[{ valor: "", rotulo: "—" }, ...MESES.map((m, i) => ({ valor: String(i + 1), rotulo: m }))].map((o) => ({
            tipo: "item" as const,
            id: o.valor || "nenhum",
            rotulo: o.rotulo,
            marcado: valor.mes === o.valor,
            aoEscolher: () => aoMudar({ ...valor, mes: o.valor }),
          }))}
        />
      </div>
      <label className="campo-form" htmlFor={p.id(`${p.campo}.dia`)}>
        Dia
        <input
          id={p.id(`${p.campo}.dia`)}
          inputMode="numeric"
          maxLength={2}
          placeholder="15"
          value={valor.dia}
          aria-invalid={p.erroDe(`${p.campo}.dia`) ? true : undefined}
          onChange={(ev) => aoMudar({ ...valor, dia: ev.target.value })}
        />
      </label>
      {(["ano", "mes", "dia"] as const).map((parte) => p.erroDe(`${p.campo}.${parte}`) && <span key={parte} className="fr-erro larga">{p.erroDe(`${p.campo}.${parte}`)}</span>)}
    </div>
  );
}

/** Os campos em pedaços: os de sempre numa grade, e cada grupo que abre por uma pergunta à parte. */
function pedacosDosCampos(campos: CampoDeTexto[]): Array<{ grupo?: NonNullable<CampoDeTexto["grupo"]>; campos: CampoDeTexto[] }> {
  const saida: Array<{ grupo?: NonNullable<CampoDeTexto["grupo"]>; campos: CampoDeTexto[] }> = [];
  for (const c of campos) {
    const ultimo = saida[saida.length - 1];
    if (ultimo && ultimo.grupo === c.grupo) ultimo.campos.push(c);
    else saida.push({ grupo: c.grupo, campos: [c] });
  }
  return saida;
}

/** Os campos que dizem onde a obra saiu (a revista, a editora, a cidade, as páginas…): daqui em diante, a seção "Onde saiu". */
function ehDeOndeSaiu(chave: string): boolean {
  return (
    /^(publicacao|evento)\./.test(chave) ||
    [
      "editora",
      "cidade",
      "edicao",
      "paginas",
      "folhas",
      "numeroEletronico",
      "serie",
      "numeroNaSerie",
      "url",
      "canal",
      "arquivo",
      "localNoArquivo",
    ].includes(chave)
  );
}

/**
 * Os campos principais em duas seções (R6j, prévia aprovada pelo Francisco): "A obra" (o título, o subtítulo, o que a
 * descreve) e "Onde saiu", a partir do primeiro campo que diz onde a obra saiu. A ordem dos campos de cada tipo não muda.
 */
function secoesDosCampos(
  campos: CampoDeTexto[],
): Array<{ nome: string; campos: CampoDeTexto[] }> {
  const corte = campos.findIndex((c) => ehDeOndeSaiu(c.chave));
  const obra = corte < 0 ? campos : campos.slice(0, corte);
  const onde = corte < 0 ? [] : campos.slice(corte);
  return [
    { nome: "A obra", campos: obra },
    { nome: "Onde saiu", campos: onde },
  ].filter((s) => s.campos.length > 0);
}
