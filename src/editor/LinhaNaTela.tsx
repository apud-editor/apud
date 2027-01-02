// A linha do painel (etapa 3e) e os controles de cada tipo, separados do PainelCompleto na 17d-1 para
// a janela de configurações desenhar a mesma linha, sem copiar código: o controle, "de onde vem",
// o aviso de fora da norma e "Voltar ao modelo". Só desenha: quem escreve é quem usa (o painel, a janela).

import { SEGUEM_O_TEXTO } from "../modelos/elementos";
import { useEffect, useRef, useState } from "react";
import { CampoComLista, CampoDeTexto } from "../pecas/Campo";
import { Botao } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import type { NomeDeIcone } from "../pecas/funcoes";
import { GrupoDeLigados } from "../pecas/GrupoDeLigados";
import { Interruptor } from "../pecas/Interruptor";
import { LETRA_DO_ESTILO } from "./letras-do-estilo";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { ehDestaqueOuPalavra, type LinhaDoPainel } from "../modelos/painel";
import { soANorma } from "../modelos/excecoes";
import { COMO_NO_TITULO } from "../modelos/valores";
import { elementoPeloId } from "../modelos/elementos";
import { ehDaForma, palavrasDoQueFalta, pedacoDoValor, type PedacoDaForma } from "../citacoes/forma-na-tela";
import { opcaoDoEstilo, useComoNoEstilo, useFormaDaLista, valorDoEstiloNoCampo, type ComoNoEstilo } from "./como-no-estilo";
import { avisoParaOModelo, type EdicaoDoModelo } from "./edicao-do-modelo";
import {
  destaqueDepoisDe,
  destaqueLigado,
  diferenteDaNorma,
  ehOPadraoDaNorma,
  escreveEmTodos,
  linhaSoParaLer,
  linhasNaTela,
  marcadosDaLinha,
  comOuSemUm,
  opcoesDaLinha,
  partesDoDestaqueNaLinha,
  podeVoltarAoDoModelo,
  valoresComuns,
  type ModoDoPainel,
} from "./painel-controles";

const nomeDoElemento = (id: string) => elementoPeloId(id)?.nome ?? id;

/** "da ABNT", "da APA", mas "do Em branco" (o modelo). */
const daOuDo = (nome: string) => (nome === "Em branco" ? "do" : "da");

export function Linha({
  l,
  rotulo,
  controle,
  valor,
  exemplo,
  aviso,
  modo,
  frase,
  edicao,
  naJanela,
  aoEscrever,
  aoVoltar,
  chave,
  lugar,
}: {
  /** Nas Configurações: a chave da linha mudada neste trabalho ("Ir à configuração" a procura; R18c). */
  chave?: string;
  /** Nas Configurações: o elemento e a propriedade da linha, para os atalhos da busca sem resultado a acharem (R19b). */
  lugar?: string;
  l: LinhaDoPainel;
  rotulo: string;
  controle: ReturnType<typeof linhasNaTela>[number]["controle"];
  valor: string;
  /** A frase de exemplo da linha (etapa 3k-2). Só o Editor de modelo a mostra: no trabalho a linha não leva explicação solta (M-41). */
  exemplo?: string;
  /** O que a linha avisa embaixo do nome, no trabalho e no modelo (R27o-2: o número da página que não cabia na margem). */
  aviso?: string;
  modo: ModoDoPainel;
  frase: string;
  /** No Editor de modelo: o que o modelo escreve é "Alterado", e Voltar volta ao de cima. */
  edicao?: EdicaoDoModelo | null;
  /**
   * Nas Configurações (R6k, aprovado em 18/12/2026): as escolhas curtas viram botões lado a lado, e as medidas aceitam o
   * valor escrito direto no campo (a lista traz os comuns). O mesmo jeito em todas as páginas da janela.
   */
  naJanela?: boolean;
  aoEscrever: (texto: string) => void;
  aoVoltar: () => void;
}) {
  const soLer = linhaSoParaLer(l, modo);
  // "Como no estilo" (R14f): o campo diz o que o estilo faz, e a frase vai embaixo do nome.
  const doEstilo = useComoNoEstilo(l);
  const segueOEstilo = !!doEstilo && valor === doEstilo.frase;
  // A forma da lista (R27o-5): cada valor é um pedaço de referência, e a opção que o estilo não deixa mudar fica apagada, com o motivo.
  const forma = useFormaDaLista(l);
  const detalheDoEstilo = segueOEstilo && doEstilo.valor && doEstilo.valor !== "lendo" ? doEstilo.valor.detalhe : undefined;
  // No Editor de modelo, um valor que o elemento só segue (do Texto, por exemplo) volta no elemento de onde vem.
  // O valor do modelo escrito de propósito, com o de cima mudado ("Trabalho todo" em 1,15 e "Iguais" em 1,5), já é o do modelo (R17e).
  const jaEODoModelo = !edicao && escreveEmTodos(l, modo) && !!l.daNorma && !diferenteDaNorma(l, valor);
  const voltar = !soLer && !jaEODoModelo && podeVoltarAoDoModelo(l, modo) && !(edicao && l.onde && l.onde !== l.todosEm);
  const id = `pc-${l.todosEm}-${l.propriedade}`.replace(/[^\w-]+/g, "-");
  const fixa = l.situacao.tipo === "fixa" ? l.situacao : null;
  const soEste = l.temExcecao && modo === "este";
  // "Diferente da norma" (M-38): o valor de agora não é o que a norma deste trabalho (o modelo dele, qualquer que seja) pede.
  // O valor fica em `mudou` (mel escuro) e em 700 (etapa 10), e as palavras vão ao lado: "na APA: 2". Sem ponto e sem tom de erro.
  // No Editor de modelo (R8h) é o mesmo sinal, contra o modelo de cima: a linha que o modelo muda diz "na ABNT: 2 cm", e as que
  // seguem o de cima não levam nada (antes, "Da ABNT" em todas).
  const doModeloDeCima = edicao ? (l.daNorma?.texto ?? l.deCima) : undefined;
  // Nas Configurações, a linha mudada neste trabalho fica onde está, com o valor em `mudou` (R18c), também quando o modelo não fixa o valor.
  const mudada = !!chave && !soLer && !edicao;
  const diferente = !soLer && (edicao ? l.origem === "este trabalho" && doModeloDeCima !== undefined && doModeloDeCima.toLocaleLowerCase("pt-BR") !== valor.toLocaleLowerCase("pt-BR") : diferenteDaNorma(l, valor));
  // O que o modelo (ou o de cima) deixa com o estilo volta ao estilo, e não a "o modelo".
  const voltaAoEstilo = !!forma && !!doEstilo && (edicao ? doModeloDeCima : l.daNorma?.texto ?? doEstilo.frase) === doEstilo.frase;
  const mudouDoEstilo = !segueOEstilo && !soLer && !forma?.motivo;
  // O valor do modelo, sem mais nada, não precisa de linha ("Do modelo ABNT" embaixo de tudo era ruído): a origem é um selo
  // só para o que mudou ("Deste trabalho"), para o "só este" ("Só neste parágrafo") e para o que vale para o texto todo.
  // O modelo de base ("Em branco") nunca aparece num trabalho. O que o cadeado dizia vai no nome da linha.
  const deOndeVem = !edicao && (soEste || (l.origem === "este trabalho" && !diferente)) ? l.deOndeVem : "";
  const textoDaOrigem = [voltaAoEstilo ? "" : deOndeVem, l.doTrabalho && "vale para o texto todo"].filter(Boolean).join(" · ");
  const mostrarOrigem = !!textoDaOrigem;
  // Onde o valor está guardado, quando não é na própria linha: mudar em "Títulos" muda os cinco níveis.
  const doutroElemento = l.origem === "este trabalho" && l.onde && l.onde !== l.todosEm;
  const dicaDaOrigem = doutroElemento ? `Mudado ${edicao ? "neste modelo" : "neste trabalho"}, em ${nomeDoElemento(l.onde!)}: vale para todos os iguais.` : l.origem === "este trabalho" ? `Mudado ${edicao ? "neste modelo" : "neste trabalho"}.` : undefined;
  const dicaDaNorma = fixa ? `A ${fixa.norma} fixa este valor: “${fixa.pedido}” (${soANorma(fixa.origem)}). Você pode mudar; o ${edicao ? "modelo" : "trabalho"} sai da norma neste ponto.` : undefined;
  // O que antes eram linhas de explicação embaixo (a opção que só vale para todos, a nota da regra, "a norma oferece…") vai
  // na dica do nome da linha (M-41: nada de explicação solta).
  const dicaDoRotulo =
    [
      soLer && "Esta opção só muda para todos os iguais.",
      dicaDaNorma ?? (edicao && l.foraDaNorma && !soLer ? avisoParaOModelo(l.foraDaNorma.aviso) : undefined),
      detalheDoEstilo,
      !edicao && l.nota,
      l.aNormaDiz,
      l.situacao.tipo === "escolha" && !l.foraDaNorma && !soLer ? `A ${l.situacao.norma} oferece: ${l.situacao.opcoes.join(", ").replace(/\.$/, "")}.` : "",
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  // No Editor de modelo, por que o valor sai da norma ("A APA pede…") só se lê na dica do nome: o Tab também chega nela (R14f).
  const dicaNoFoco = !!edicao && !!l.foraDaNorma && !soLer;
  const pedaco = (texto: string) => <Pedaco p={pedacoDaLinha(l.propriedade, texto, doEstilo) ?? { texto }} />;
  const botaoDeVoltar = voltar && (
    <Botao
      variante="quieto"
      altura={24}
      data-voltar=""
      onClick={aoVoltar}
      data-dica={voltaAoEstilo ? "Deixa esta parte como o estilo escreve." : edicao ? `Volta ao valor ${daOuDo(edicao.nomeDeCima)} ${edicao.nomeDeCima}, neste modelo.` : modo === "este" ? `Tira o “só este” desta opção: ${frase} volta a seguir o modelo.` : "Volta ao valor do modelo, neste trabalho."}
    >
      {voltaAoEstilo ? "Voltar ao estilo" : edicao ? `Voltar ao ${daOuDo(edicao.nomeDeCima)} ${edicao.nomeDeCima}` : "Voltar ao modelo"}
    </Botao>
  );
  return (
    <div className={`pc-linha ${soLer ? "so-ler" : ""}`} data-propriedade={l.propriedade} data-diferente={diferente || mudada ? "" : undefined} data-chave={chave} data-lugar={lugar} data-controle={controle} data-largo={edicao && comPalavras(l, controle) ? "" : undefined}>
      <div className="pc-rotulo-linha">
        <label htmlFor={id} className="pc-rotulo" data-dica={dicaDoRotulo} tabIndex={dicaNoFoco ? 0 : undefined}>
          {rotulo}
        </label>
        {mostrarOrigem && (
          <span className={`pc-origem ${soEste ? "so-este" : ""}`} data-dica={dicaDaOrigem}>
            {textoDaOrigem[0].toLocaleUpperCase("pt-BR") + textoDaOrigem.slice(1)}
          </span>
        )}
        {voltaAoEstilo && mudouDoEstilo ? (
          <span className="pc-fora-na-norma">no estilo: {pedaco(doEstilo.frase)}</span>
        ) : diferente && (edicao ? doModeloDeCima !== undefined : l.daNorma) && (
          <span className="pc-fora-na-norma" data-dica={edicao ? (l.foraDaNorma ? avisoParaOModelo(l.foraDaNorma.aviso) : dicaDaOrigem) : l.foraDaNorma?.aviso}>
            na {edicao ? edicao.nomeDeCima : l.daNorma!.norma}: {forma ? pedaco((edicao ? doModeloDeCima : l.daNorma!.texto)!) : comOValorDoEstilo((edicao ? doModeloDeCima : l.daNorma!.texto)!, doEstilo)}
          </span>
        )}
        {forma?.motivo ? <span className="pc-fora-na-norma">{forma.motivo}</span> : segueOEstilo && <span className="pc-fora-na-norma">como no estilo {doEstilo.nome}</span>}
        {aviso && <span className="pc-fora-na-norma">{aviso}</span>}
        {/* No Editor de modelo, "Voltar ao da APA" fica embaixo do nome, junto de "na APA: duplo" (R14f). */}
        {edicao && botaoDeVoltar}
      </div>
      <div className="pc-controle">
        <Controle l={l} controle={controle} id={id} valor={valor} desligado={soLer || !!forma?.motivo} diferente={(diferente || mudada) && !forma?.motivo} naJanela={naJanela} soNesteBloco={modo === "este"} doEstilo={doEstilo} quebra={!!edicao || !!doEstilo} aoEscrever={aoEscrever} />
      </div>
      {edicao && exemplo && <p className="pc-nota pc-exemplo">{exemplo}</p>}
      {edicao && l.nota && <p className="pc-nota pc-nota-da-regra">{l.nota}</p>}
      {!edicao && botaoDeVoltar}
    </div>
  );
}

/** Um pedaço de referência com o destaque dele, que o leitor de tela ouve em palavras. */
const Pedaco = ({ p }: { p: PedacoDaForma }) => (
  <>
    <span data-destaque={p.destaque}>{p.texto}</span>
    {p.destaque && <span className="ap-so-leitor">, em {p.destaque}</span>}
  </>
);
/** O pedaço de referência que uma opção da forma da lista mostra; a do estilo mostra o que o estilo escreve. */
function pedacoDaLinha(propriedade: string, texto: string, e: ComoNoEstilo | null | undefined): PedacoDaForma | undefined {
  if (e && texto === e.frase && ehDaForma(propriedade)) return e.valor && e.valor !== "lendo" ? { texto: e.valor.campo, ...(e.valor.destaque ? { destaque: e.valor.destaque } : {}) } : undefined;
  return pedacoDoValor(propriedade, texto);
}

/** "na APA: como no estilo" também diz o valor: "na APA: como no estilo (iniciais)". */
function comOValorDoEstilo(texto: string, e: ComoNoEstilo | null): string {
  if (!e || texto !== e.frase || !e.valor || e.valor === "lendo") return texto;
  return `${texto} (${e.valor.naLista ?? e.valor.campo})`;
}

/**
 * A linha com palavras (R14f): a lista de opções, os botões com texto e o texto escrito descem para baixo do nome, na largura
 * toda da coluna. As medidas, as quantidades, a entrelinha, o liga e desliga, o destaque e os ícones do alinhamento ficam à direita.
 */
function comPalavras(l: LinhaDoPainel, controle: ReturnType<typeof linhasNaTela>[number]["controle"]): boolean {
  if (controle === "texto" || controle === "lista" || controle === "vários") return true;
  if (controle === "botões" || controle === "opções") return !soComIcones(opcoesDaLinha(l));
  return controle === "destaque" && ehDestaqueOuPalavra(l.tipo);
}

// ---------------------------------------------------------------------------
// O controle de cada tipo, nas peças comuns (R6k): interruptor, campo com lista e menu, campo de texto.

function Controle({
  l,
  controle,
  id,
  valor,
  desligado,
  diferente,
  naJanela,
  soNesteBloco,
  doEstilo,
  quebra,
  aoEscrever,
}: {
  l: LinhaDoPainel;
  controle: ReturnType<typeof linhasNaTela>[number]["controle"];
  id: string;
  valor: string;
  desligado: boolean;
  diferente: boolean;
  naJanela?: boolean;
  /** "Só este": o tamanho e a entrelinha não podem seguir o texto (R6k-3), então "Como no texto" sai da lista. */
  soNesteBloco?: boolean;
  /** A regra pode ficar com o estilo: a opção "como no estilo" diz o valor (R14f). */
  doEstilo: ComoNoEstilo | null;
  /** O valor comprido quebra em mais linhas, no campo e na lista (R14f). */
  quebra: boolean;
  aoEscrever: (texto: string) => void;
}) {
  if (doEstilo) {
    // As opções da regra ou, quando ela se escreve (o et al., "Disponível em", os meses), a do estilo e as comuns.
    const comOpcoes = !!l.opcoes?.length;
    const valores = comOpcoes ? opcoesDaLinha(l) : (valoresComuns(l) ?? [doEstilo.frase, ...(l.propriedade.startsWith("estilo, et al.") ? ET_AL_COMUNS : [])]);
    return <ListaDeValores id={id} l={l} valores={valores} valor={valor} desligado={desligado} diferente={diferente} comPersonalizar={!comOpcoes} escrevivel={naJanela && !comOpcoes} doEstilo={doEstilo} quebra={quebra} aoEscrever={aoEscrever} />;
  }
  const palavras = l.todosEm === "citacoes" ? palavrasDoQueFalta(l.propriedade) : undefined;
  if (palavras) return <ListaDeValores id={id} l={l} valores={palavras} valor={valor} desligado={desligado} diferente={diferente} comPersonalizar quebra={quebra} aoEscrever={aoEscrever} />;
  switch (controle) {
    case "chave": {
      const ligada = valor.trim().toLocaleLowerCase("pt-BR") === "sim";
      return (
        // Sem "Sim" nem "Não" ao lado (R19b): o desenho já diz, e o leitor de tela ouve o nome da linha e se está ligado.
        <Interruptor id={id} ligado={ligada} disabled={desligado} aoMudar={() => aoEscrever(ligada ? "não" : "sim")}>
          {null}
        </Interruptor>
      );
    }
    case "espaçamento":
      // Como no Word: uma lista com os espaçamentos comuns e o "Personalizar…" para os outros múltiplos (1,25, 1,75…).
      return <ListaDeValores id={id} l={l} valores={espacamentosDaLinha(l, soNesteBloco)} valor={valor} desligado={desligado} diferente={diferente} comPersonalizar escrevivel={naJanela} quebra={quebra} aoEscrever={aoEscrever} />;
    case "botões":
    case "opções": {
      const opcoes = naOrdemDaBarra([...opcoesDaLinha(l)]);
      if (naJanela && cabemLadoALado(opcoes)) return <EscolhaDaLinha l={l} opcoes={opcoes} valor={valor} desligado={desligado} aoEscrever={aoEscrever} />;
      if (ehDeAlinhamento(opcoes)) {
        // Na tela o nome é o da barra ("ao centro"); o modelo continua gravando "centralizado".
        const linha = l.daNorma ? { ...l, daNorma: { ...l.daNorma, texto: nomeDoAlinhamento(l.daNorma.texto) } } : l;
        return (
          <ListaDeValores id={id} l={linha} valores={opcoes.map(nomeDoAlinhamento)} valor={nomeDoAlinhamento(valor)} desligado={desligado} diferente={diferente} quebra={quebra} aoEscrever={(t) => aoEscrever(opcoes.find((o) => nomeDoAlinhamento(o) === t) ?? t)} />
        );
      }
      // Uma escolha que é uma frase ("sem recuo quando começa com letra minúscula") se lê inteira, no campo e na lista (R27a-2).
      return <ListaDeValores id={id} l={l} valores={opcoes} valor={valor} desligado={desligado} diferente={diferente} quebra={quebra || opcoes.some((o) => o.length > 28)} aoEscrever={aoEscrever} />;
    }
    case "vários":
      return <VariosDaLinha id={id} l={l} valor={valor} desligado={desligado} diferente={diferente} aoEscrever={aoEscrever} />;
    case "destaque": {
      const partes = partesDoDestaqueNaLinha(l);
      // 3n-4c: o destaque do sumário aceita "como no título" (3n-2b): um a mais, que desliga os outros.
      const comoNoTitulo = ehDestaqueOuPalavra(l.tipo);
      const noTitulo = valor.trim().toLocaleLowerCase("pt-BR") === COMO_NO_TITULO;
      const nome = (p: string) => p[0].toLocaleUpperCase("pt-BR") + p.slice(1);
      return (
        <div className="pc-destaque" role="group" aria-label={l.rotulo}>
          {comoNoTitulo && (
            <Interruptor ligado={noTitulo} disabled={desligado} aoMudar={() => aoEscrever(COMO_NO_TITULO)}>
              Como no título
            </Interruptor>
          )}
          {naJanela ? (
            // Na coluna do Editor de modelo (R8h): os botões B, I, U lado a lado numa faixa só, como no ⚙, em vez de um interruptor por linha.
            <GrupoDeLigados
              rotulo={l.rotulo}
              desabilitado={desligado}
              itens={partes.map((p) => ({ nome: nome(p), conteudo: LETRA_DO_ESTILO[nome(p)] ?? nome(p), ligado: destaqueLigado(valor, p), aoAlternar: () => aoEscrever(destaqueDepoisDe(valor, p)) }))}
            />
          ) : (
            partes.map((p) => (
              <Interruptor key={p} ligado={destaqueLigado(valor, p)} disabled={desligado} aoMudar={() => aoEscrever(destaqueDepoisDe(valor, p))}>
                {nome(p)}
              </Interruptor>
            ))
          )}
        </div>
      );
    }
    default: {
      const todas = valoresComuns(l);
      const comuns = todas && soNesteBloco && SEGUEM_O_TEXTO.has(l.propriedade) ? todas.filter((v) => v !== "como no texto") : todas;
      // Os níveis do sumário (R19b) só têm os cinco da lista: sem escrever e sem "Outro valor…".
      const soDaLista = l.tipo === "um número de níveis";
      if (comuns) return <ListaDeValores id={id} l={l} valores={comuns} valor={valor} desligado={desligado} diferente={diferente} comPersonalizar={!soDaLista} escrevivel={naJanela && !soDaLista} quebra={quebra} aoEscrever={aoEscrever} />;
      return <Campo id={id} l={l} valor={valor} desligado={desligado} diferente={diferente} quebra={quebra} aoEscrever={aoEscrever} />;
    }
  }
}

/** Os jeitos comuns do et al. por cima do estilo; qualquer outro número se escreve no campo. */
const ET_AL_COMUNS = ["todos os autores", "a partir de 3 autores", "a partir de 4 autores", "a partir de 7 autores, os 6 primeiros"];

/** Até quatro opções curtas cabem em botões lado a lado, à direita da linha (o resto fica na lista). */
export const OPCOES_LADO_A_LADO = 4;
export const LETRAS_LADO_A_LADO = 26;
export function cabemLadoALado(opcoes: readonly string[]): boolean {
  if (opcoes.length < 2 || opcoes.length > OPCOES_LADO_A_LADO) return false;
  if (soComIcones(opcoes)) return true;
  return opcoes.reduce((n, o) => n + o.length, 0) <= LETRAS_LADO_A_LADO;
}

/** O alinhamento vai com os ícones, como no ⚙ e na barra. */
const ICONE_DO_ALINHAMENTO: Record<string, NomeDeIcone> = {
  "à esquerda": "alinhar-esquerda",
  justificado: "alinhar-justificado",
  centralizado: "alinhar-centro",
  "à direita": "alinhar-direita",
};

const soComIcones = (opcoes: readonly string[]) => opcoes.length > 1 && opcoes.length <= OPCOES_LADO_A_LADO && opcoes.every((o) => ICONE_DO_ALINHAMENTO[o.toLocaleLowerCase("pt-BR")]);

const comMaiuscula = (t: string) => t[0].toLocaleUpperCase("pt-BR") + t.slice(1);

/** A ordem e os nomes do alinhamento na barra: À esquerda, Ao centro, À direita, Justificado (R14c). */
const ORDEM_DO_ALINHAMENTO = ["à esquerda", "centralizado", "centralizada", "à direita", "do meio para a direita", "justificado"];
const ehDeAlinhamento = (opcoes: readonly string[]) => opcoes.some((o) => /^(à esquerda|à direita)$/i.test(o)) && opcoes.some((o) => /^centralizad[oa]$/i.test(o));
const nomeDoAlinhamento = (t: string) => (/^centralizad[oa]$/i.test(t) ? "ao centro" : t);
const naOrdemDaBarra = (opcoes: string[]) => {
  const lugar = (o: string) => ORDEM_DO_ALINHAMENTO.indexOf(o.toLocaleLowerCase("pt-BR"));
  return opcoes.every((o) => lugar(o) >= 0) ? [...opcoes].sort((a, b) => lugar(a) - lugar(b)) : opcoes;
};

/** As poucas opções de uma linha em botões lado a lado (a peça "escolha entre poucas"). */
function EscolhaDaLinha({ l, opcoes, valor, desligado, aoEscrever }: { l: LinhaDoPainel; opcoes: string[]; valor: string; desligado: boolean; aoEscrever: (texto: string) => void }) {
  const comIcone = opcoes.every((o) => ICONE_DO_ALINHAMENTO[o.toLocaleLowerCase("pt-BR")]);
  const atual = opcoes.find((o) => o.toLocaleLowerCase("pt-BR") === valor.toLocaleLowerCase("pt-BR"));
  return (
    <EscolhaEntrePoucas
      rotulo={l.rotulo}
      soIcone={comIcone}
      opcoes={naOrdemDaBarra(opcoes).map((o) => ({ valor: o, rotulo: comMaiuscula(nomeDoAlinhamento(o)), desabilitada: desligado, ...(comIcone ? { icone: ICONE_DO_ALINHAMENTO[o.toLocaleLowerCase("pt-BR")] } : {}) }))}
      valor={atual}
      aoMudar={(v) => {
        if (v !== atual) aoEscrever(v);
      }}
    />
  );
}

/** Os espaçamentos entre linhas da lista (o que o modelo escreve: "simples", "1,5", "duplo"). */
const ESPACAMENTOS_COMUNS = ["simples", "1,15", "1,5", "duplo"] as const;
/** R6k-4: fora do Texto, a entrelinha também pode seguir o texto ("Como no texto"). */
const espacamentosDaLinha = (l: LinhaDoPainel, soNesteBloco?: boolean): readonly string[] => (l.tipo.includes("“como no texto”") && !soNesteBloco ? [...ESPACAMENTOS_COMUNS, "como no texto"] : ESPACAMENTOS_COMUNS);

/**
 * Uma lista de valores: o campo com lista (a peça) e o Menu. O valor que a norma pede leva o nome dela ao lado ("1,5 ABNT");
 * medida e espaço ganham, no fim, "Personalizar…", que abre o campo para qualquer valor que o modelo aceite (4b-5, decisão 18).
 * O valor que não está na lista aparece como o que vale, para não sumir.
 */
function ListaDeValores({
  id,
  l,
  valores,
  valor,
  desligado,
  diferente,
  comPersonalizar,
  escrevivel,
  doEstilo,
  quebra,
  aoEscrever,
}: {
  id: string;
  l: LinhaDoPainel;
  valores: readonly string[];
  valor: string;
  desligado: boolean;
  diferente: boolean;
  comPersonalizar?: boolean;
  /** Nas Configurações (R6k): o valor se escreve direto no campo, sem o "Personalizar…"; Enter ou sair do campo grava. */
  escrevivel?: boolean;
  doEstilo?: ComoNoEstilo;
  quebra?: boolean;
  aoEscrever: (texto: string) => void;
}) {
  const [aberta, setAberta] = useState(false);
  const [personalizando, setPersonalizando] = useState(false);
  // O que se lê no campo: o valor ou, com a regra do estilo, o que o estilo faz (R14f). O que se grava não muda.
  const lido = doEstilo && valor === doEstilo.frase ? valorDoEstiloNoCampo(doEstilo) : valor;
  const [rascunho, setRascunho] = useState(lido);
  // O campo fecha quando o valor mudou (o modelo aceitou); se o modelo recusou, fica aberto com o que a pessoa escreveu.
  useEffect(() => {
    setPersonalizando(false);
    setRascunho(lido);
  }, [valor, lido]);
  const minusculo = valor.toLocaleLowerCase("pt-BR");
  const escrito = rascunho.trim();
  const novo = !!escrevivel && escrito !== "" && ![minusculo, lido.toLocaleLowerCase("pt-BR")].includes(escrito.toLocaleLowerCase("pt-BR"));
  const gravar = () => {
    if (novo) aoEscrever(escrito);
    else setRascunho(lido);
  };
  const escreverNoCampo = () => {
    const campo = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    campo?.focus();
    campo?.select();
  };
  const pedacoDa = (o: string) => (l.todosEm === "citacoes" ? pedacoDaLinha(l.propriedade, o, doEstilo) : undefined);
  const noCampo = pedacoDa(valor);
  /** O pedaço de referência na lista aberta. O `rotulo` é o que a busca do menu lê. */
  const pedacoNoMenu = (o: string) => {
    const p = pedacoDa(o);
    if (!p) return {};
    return { rotulo: p.texto, desenho: { rotulo: <Pedaco p={p} /> }, ...(doEstilo && o === doEstilo.frase ? { detalhe: doEstilo.frase } : {}) };
  };
  /** A opção igual ao que o estilo já escreve não se repete na lista, a não ser que seja a que vale. */
  const igualAoEstilo = (o: string) => {
    if (!doEstilo || o === doEstilo.frase || o.toLocaleLowerCase("pt-BR") === minusculo) return false;
    const [p, e] = [pedacoDa(o), pedacoDa(doEstilo.frase)];
    return !!p && !!e && p.texto === e.texto && p.destaque === e.destaque;
  };
  const nomeDaOpcao = (o: string) => (doEstilo ? (o === doEstilo.frase ? opcaoDoEstilo(doEstilo) : comMaiuscula(o)) : o);
  const itens: ItemDoMenu[] = [
    // O que a pessoa escreveu e ainda não gravou: o primeiro da lista, com o Enter ao lado.
    ...(novo && !valores.some((o) => o.toLocaleLowerCase("pt-BR") === escrito.toLocaleLowerCase("pt-BR"))
      ? [{ tipo: "item" as const, id: "__usar__", rotulo: `Usar “${escrito}”`, atalho: "Enter", aoEscolher: () => aoEscrever(escrito) }, { tipo: "separador" as const, id: "__sep-usar__" }]
      : []),
    ...valores.filter((o) => !igualAoEstilo(o)).map<ItemDoMenu>((o) => ({
      tipo: "item",
      id: o,
      rotulo: nomeDaOpcao(o),
      ...pedacoNoMenu(o),
      marcado: o.toLocaleLowerCase("pt-BR") === minusculo,
      ...(ehOPadraoDaNorma(o, l.daNorma) && !(doEstilo && pedacoDa(o)) ? { atalho: l.daNorma!.norma } : {}),
      aoEscolher: () => {
        setPersonalizando(false);
        setRascunho(doEstilo && o === doEstilo.frase ? valorDoEstiloNoCampo(doEstilo) : o);
        aoEscrever(o);
      },
    })),
    ...(comPersonalizar && !escrevivel ? [{ tipo: "item" as const, id: "__personalizar__", rotulo: "Personalizar…", aoEscolher: () => setPersonalizando(true) }] : []),
    // Sem a caixa parada, é o que diz que dá para escrever (R19b): leva o cursor ao campo, com o valor selecionado, depois
    // de o menu devolver o foco, e sem gravar nada.
    ...(escrevivel ? [{ tipo: "separador" as const, id: "__sep-outro__" }, { tipo: "item" as const, id: "__outro__", rotulo: "Outro valor…", aoEscolher: () => escreverNoCampo() }] : []),
  ];
  const naLista = valores.some((o) => o.toLocaleLowerCase("pt-BR") === minusculo);
  if (!naLista && valor) itens.splice(novo ? 2 : 0, 0, { tipo: "item", id: valor, rotulo: valor, marcado: true, aoEscolher: () => {} });
  return (
    <div className="pc-lista-personalizar">
      <CampoComLista
        id={id}
        rotulo={l.rotulo}
        value={escrevivel ? rascunho : (noCampo?.texto ?? lido)}
        data-pedaco={noCampo ? "" : undefined}
        data-destaque={noCampo?.destaque}
        aria-description={noCampo?.destaque ? `em ${noCampo.destaque}` : undefined}
        readOnly={!escrevivel}
        semCaixa
        quebra={quebra}
        disabled={desligado}
        data-diferente={diferente ? "" : undefined}
        data-escrevivel={escrevivel ? "" : undefined}
        onChange={escrevivel ? setRascunho : () => {}}
        aoConfirmar={escrevivel ? gravar : undefined}
        aberta={aberta}
        aoAlternar={setAberta}
        lista={(idDaLista, ancora) => <Menu papel="lista" id={idDaLista} rotulo={l.rotulo} ancora={ancora} quebra={quebra} aoFechar={() => setAberta(false)} itens={itens} />}
        onKeyDown={
          escrevivel
            ? (ev) => {
                // Esc com o texto mudado desfaz o que se escreveu; sem mudança, segue para fechar a lista ou a janela.
                if (ev.key === "Escape" && !aberta && rascunho !== lido) {
                  ev.preventDefault();
                  ev.stopPropagation();
                  setRascunho(lido);
                }
              }
            : undefined
        }
        onBlur={
          escrevivel
            ? (ev) => {
                // Sair do campo para a lista dele não grava: quem grava é o item escolhido.
                if ((ev.relatedTarget as Element | null)?.closest?.(".ap-menu")) return;
                gravar();
              }
            : undefined
        }
        // Chegar ao campo seleciona o valor, pronto para escrever por cima (R19b).
        onFocus={escrevivel ? (ev) => ev.currentTarget.select() : undefined}
        onMouseDown={
          escrevivel
            ? (ev) => {
                // O clique que dá o foco não desfaz a seleção ao soltar o botão do mouse.
                if (desligado || document.activeElement === ev.currentTarget) return;
                ev.preventDefault();
                ev.currentTarget.focus();
              }
            : (ev) => {
                ev.preventDefault();
                if (desligado) return;
                ev.currentTarget.focus();
                setAberta(!aberta);
              }
        }
      />
      {personalizando && <Campo id={`${id}-personalizar`} l={l} valor={valor} desligado={desligado} diferente={diferente} quebra={quebra} aoEscrever={aoEscrever} aoFechar={() => setPersonalizando(false)} comFoco />}
    </div>
  );
}

/**
 * Vários de uma lista fechada (R27c: os tipos sem número): o campo com lista de sempre, que diz os que valem, e o Menu com um ✓ em cada
 * um deles. A lista fica aberta enquanto a pessoa marca, e a ordem é sempre a das opções.
 */
function VariosDaLinha({ id, l, valor, desligado, diferente, aoEscrever }: { id: string; l: LinhaDoPainel; valor: string; desligado: boolean; diferente: boolean; aoEscrever: (texto: string) => void }) {
  const [aberta, setAberta] = useState(false);
  const opcoes = opcoesDaLinha(l);
  const valem = marcadosDaLinha(opcoes, valor);
  return (
    <div className="pc-lista-personalizar">
      <CampoComLista
        id={id}
        rotulo={l.rotulo}
        value={valem.length ? comMaiuscula(valem.map((o) => o.toLocaleLowerCase("pt-BR")).join(", ")) : "Nenhum"}
        readOnly
        semCaixa
        quebra
        disabled={desligado}
        data-diferente={diferente ? "" : undefined}
        onChange={() => {}}
        aberta={aberta}
        aoAlternar={setAberta}
        tipoDaLista="menu"
        lista={(idDaLista, ancora) => (
          <Menu
            papel="menu"
            id={idDaLista}
            rotulo={l.rotulo}
            ancora={ancora}
            aoFechar={() => setAberta(false)}
            itens={opcoes.map((o) => ({ tipo: "item", id: o, rotulo: o, chave: true, marcado: valem.includes(o), manterAberto: true, aoEscolher: () => aoEscrever(comOuSemUm(opcoes, valor, o)) }))}
          />
        )}
        onMouseDown={(ev) => {
          ev.preventDefault();
          if (desligado) return;
          ev.currentTarget.focus();
          setAberta(!aberta);
        }}
      />
    </div>
  );
}

/** Medida, quantidade, texto e lista: um campo que escreve ao sair dele ou ao apertar Enter. Esc desfaz. */
function Campo({ id, l, valor, desligado, diferente, quebra, aoEscrever, aoFechar, comFoco }: { id: string; l: LinhaDoPainel; valor: string; desligado: boolean; diferente?: boolean; quebra?: boolean; aoEscrever: (texto: string) => void; aoFechar?: () => void; comFoco?: boolean }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => setRascunho(valor), [valor]);
  // Esc desfaz: o blur que vem logo depois não pode escrever o rascunho (o estado ainda é o de antes do Esc).
  const desfez = useRef(false);
  const confirmar = () => {
    if (desfez.current) {
      desfez.current = false;
      setRascunho(valor);
      aoFechar?.();
      return;
    }
    if (rascunho.trim() === valor.trim() || !rascunho.trim()) {
      setRascunho(valor);
      aoFechar?.();
      return;
    }
    aoEscrever(rascunho);
  };
  return (
    <CampoDeTexto
      id={id}
      rotulo={l.rotulo}
      value={rascunho}
      disabled={desligado}
      autoFocus={comFoco}
      quebra={quebra}
      data-dica={l.tipo}
      data-diferente={diferente ? "" : undefined}
      onChange={setRascunho}
      onBlur={confirmar}
      onKeyDown={(ev) => {
        if (ev.key === "Enter") ev.currentTarget.blur();
        if (ev.key === "Escape") {
          ev.stopPropagation();
          desfez.current = true;
          setRascunho(valor);
          ev.currentTarget.blur();
        }
      }}
    />
  );
}
