// A janelinha do ⚙ de um bloco (R6k, R3a): o jeito rápido de formatar só aquele bloco, na peça `Janelinha`. Mostra só os
// valores do tipo de bloco, em três linhas e sem rolar; quem quer mais abre as "Opções avançadas…" (o painel completo). O
// ⚙ muda só o bloco dele: "Transformar em…" e as setas de mover saíram daqui (o tipo está na barra; mover é pela alça), e
// "O trabalho todo" também (é da barra de ferramentas). A lista de linhas é a mesma do painel completo (`linhasDaJanelinha`,
// editor/janelinha.ts): a barra, o ⚙ e as Opções do bloco leem a mesma conta.

import { useId, useState, type ReactNode } from "react";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { GrupoDeLigados } from "../pecas/GrupoDeLigados";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import type { NomeDeIcone } from "../pecas/funcoes";
import type { Ancora } from "../pecas/useFlutuar";
import type { BlocoAjustavel, Escrita, LinhaDaJanelinha } from "./janelinha";

/** Quantas letras, somando os nomes das opções, cabem ao lado do nome da linha na janelinha de 340 px. */
export const LETRAS_QUE_CABEM_AO_LADO = 20;
/** E na largura toda da janelinha. */
export const LETRAS_QUE_CABEM_NA_LARGURA = 34;

/** As linhas do ⚙ de cada tipo de bloco, na ordem em que aparecem (UX 3.4: três linhas, sem rolar). Tipo que não está aqui mostra todas. */
const LINHAS_DO_ENGRENAGEM: Partial<Record<BlocoAjustavel["tipo"], string[]>> = {
  parágrafo: ["Entrelinha", "Alinhamento", "Recuo da primeira linha"],
  título: ["Tamanho", "Negrito", "Começar em página nova"],
  "citação longa": ["Tamanho", "Entrelinha", "Recuo à esquerda"],
  lista: ["Entrelinha", "Alinhamento", "Recuo à esquerda"],
  figura: ["Posição", "Espaço antes e depois", "Identificação"],
  tabela: ["Posição", "Fios", "Tamanho"],
  nota: ["Tamanho", "Entrelinha"],
};

/** O nome da linha como a janelinha o diz (o "Começar em página nova" do título é a "Página nova antes"). */
const NOME_NA_JANELINHA: Record<string, string> = { "Posição na página": "Alinhamento", "Começar em página nova": "Página nova antes", "Espaço antes e depois": "Espaço", "Recuo da primeira linha": "Recuo da 1ª linha" };

/** Só as linhas que o ⚙ mostra, na ordem dele. */
export function linhasDoEngrenagem(linhas: LinhaDaJanelinha[], bloco: BlocoAjustavel | null): LinhaDaJanelinha[] {
  const proprias = linhas.filter((l) => !l.doTrabalho);
  const ordem = bloco && LINHAS_DO_ENGRENAGEM[bloco.tipo];
  if (!ordem) return proprias;
  return ordem.flatMap((rotulo) => proprias.filter((l) => l.rotulo === rotulo));
}

/** A opção que fica só nas Opções avançadas: o ⚙ mostra as três de sempre (esquerda, centro, direita), a não ser que ela seja a escolhida. */
const SO_NAS_AVANCADAS = "Do meio para a direita";

/** As letras dos interruptores de estilo, como aparecem no grupo de botões (o nome inteiro vai na dica e no leitor de tela). */
const LETRA_DO_ESTILO: Record<string, ReactNode> = {
  Negrito: <strong>B</strong>,
  Itálico: <em className="aj-letra-italico">I</em>,
  Sublinhado: <span className="aj-letra-sublinhado">U</span>,
  Maiúsculas: <span>AA</span>,
};

const ICONE_DO_ALINHAMENTO: Record<string, NomeDeIcone> = {
  "À esquerda": "alinhar-esquerda",
  Justificado: "alinhar-justificado",
  Centralizado: "alinhar-centro",
  Centralizada: "alinhar-centro",
  "À direita": "alinhar-direita",
};

interface PropsDaLinha {
  linha: LinhaDaJanelinha;
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
}

function LinhaDoEngrenagem({ linha, aoEscolher }: PropsDaLinha) {
  const idDoRotulo = useId();
  const nome = NOME_NA_JANELINHA[linha.rotulo] ?? linha.rotulo;
  if (linha.forma === "chave") {
    const o = linha.opcoes[0];
    return (
      <div className="aj-linha aj-linha--chave" data-diferente={linha.deExcecao ? "" : undefined}>
        <Interruptor ligado={o.ativa} aoMudar={() => aoEscolher(o.escrita, o.todosEm)}>
          {nome}
        </Interruptor>
      </div>
    );
  }
  const todasComIcone = linha.opcoes.length > 0 && linha.opcoes.filter((o) => o.rotulo !== SO_NAS_AVANCADAS || o.ativa).every((o) => ICONE_DO_ALINHAMENTO[o.rotulo]);
  const todas = linha.opcoes.slice(0, 4);
  const opcoes = todas.filter((o) => o.rotulo !== SO_NAS_AVANCADAS || o.ativa);
  const ativa = opcoes.find((o) => o.ativa);
  // Opções de nome comprido não cabem ao lado do nome da linha: o nome vai em cima e as opções ocupam a largura toda.
  const letras = opcoes.reduce((n, o) => n + o.rotulo.length, 0);
  const empilhar = !todasComIcone && letras > LETRAS_QUE_CABEM_AO_LADO;
  // Nem na largura toda cabem de um lado só: as opções passam a duas colunas.
  const emDuasColunas = empilhar && letras > LETRAS_QUE_CABEM_NA_LARGURA;
  return (
    <div className="aj-linha" data-diferente={linha.deExcecao ? "" : undefined} data-empilhada={empilhar ? (emDuasColunas ? "colunas" : "") : undefined}>
      <span id={idDoRotulo} className="aj-linha__rotulo">
        {nome}
      </span>
      <EscolhaEntrePoucas
        rotulo={nome}
        soIcone={todasComIcone}
        opcoes={opcoes.map((o) => ({ valor: o.rotulo, rotulo: o.rotulo, ...(todasComIcone ? { icone: ICONE_DO_ALINHAMENTO[o.rotulo] } : {}) }))}
        valor={ativa?.rotulo}
        aoMudar={(v) => {
          const o = opcoes.find((x) => x.rotulo === v);
          if (o) aoEscolher(o.escrita, o.todosEm);
        }}
      />
    </div>
  );
}

/** Os interruptores seguidos (Negrito, Itálico, Sublinhado, Maiúsculas) viajam juntos, em duas colunas: a janelinha não cresce à toa. */
function emGrupos(linhas: LinhaDaJanelinha[]): (LinhaDaJanelinha | LinhaDaJanelinha[])[] {
  const grupos: (LinhaDaJanelinha | LinhaDaJanelinha[])[] = [];
  let corrente: LinhaDaJanelinha[] = [];
  const fechar = () => {
    if (corrente.length > 1) grupos.push(corrente);
    else grupos.push(...corrente);
    corrente = [];
  };
  for (const l of linhas) {
    if (l.forma === "chave") corrente.push(l);
    else {
      fechar();
      grupos.push(l);
    }
  }
  fechar();
  return grupos;
}

/** As linhas de ajuste de um bloco (o ⚙ e a nota de rodapé): as opções entre poucas e os interruptores, em duas colunas quando seguidos. */
export function LinhasDoEngrenagem({ linhas, aoEscolher }: { linhas: LinhaDaJanelinha[]; aoEscolher: (escrita: Escrita, todosEm?: string) => void }) {
  return (
    <div className="aj-linhas">
      {emGrupos(linhas).map((g) =>
        Array.isArray(g) && g.every((l) => LETRA_DO_ESTILO[l.rotulo]) ? (
          // Negrito, Itálico, Sublinhado e Maiúsculas: uma linha "Estilo", com um botão para cada um (R6m-1, polimento).
          <div key={g[0].rotulo} className="aj-linha" data-diferente={g.some((l) => l.deExcecao) ? "" : undefined}>
            <span className="aj-linha__rotulo">Estilo</span>
            <GrupoDeLigados
              rotulo="Estilo"
              itens={g.map((l) => ({ nome: l.rotulo, conteudo: LETRA_DO_ESTILO[l.rotulo], ligado: l.opcoes[0].ativa, aoAlternar: () => aoEscolher(l.opcoes[0].escrita, l.opcoes[0].todosEm) }))}
            />
          </div>
        ) : Array.isArray(g) ? (
          <div key={g[0].rotulo} className="aj-chaves">
            {g.map((l) => (
              <LinhaDoEngrenagem key={l.rotulo} linha={l} aoEscolher={aoEscolher} />
            ))}
          </div>
        ) : (
          <LinhaDoEngrenagem key={g.rotulo} linha={g} aoEscolher={aoEscolher} />
        ),
      )}
    </div>
  );
}

/**
 * O pé do ⚙ (R6m-1, polimento): "Opções avançadas…" à esquerda (e, se o bloco tem exceções, o "Voltar ao modelo") e, à
 * direita, o "⋯" com o que é raro ou apaga (escrever só aqui, apagar a peça, tirar da abertura). O "⋯" abre a lista aqui
 * mesmo, embaixo do pé: a regra "uma peça leve por vez" fecharia a janelinha se ele abrisse um menu.
 */
export function PeDoEngrenagem({ avancadas, voltar, mais }: { avancadas?: { aoEscolher: () => void; desativado?: boolean; dica?: string }; voltar?: { texto: string; dica: string; aoEscolher: () => void }; mais?: ReactNode }) {
  const [maisAberto, setMaisAberto] = useState(false);
  const idDoMais = useId();
  if (!avancadas && !voltar && !mais) return null;
  return (
    <div className="aj-pe-todo">
      <div className="aj-pe">
        <div className="aj-pe__botoes">
          {voltar && (
            <Botao variante="quieto" onClick={voltar.aoEscolher} data-dica={voltar.dica}>
              {voltar.texto}
            </Botao>
          )}
          {avancadas && (
            <Botao variante="quieto" disabled={avancadas.desativado} data-dica={avancadas.dica} onClick={avancadas.aoEscolher}>
              Opções avançadas…
            </Botao>
          )}
        </div>
        {mais && <BotaoDeIcone nome="Mais ações" icone="mais" altura={28} ligado={maisAberto} aria-expanded={maisAberto} aria-controls={idDoMais} onClick={() => setMaisAberto((a) => !a)} />}
      </div>
      {mais && (
        <div id={idDoMais} className="aj-mais" hidden={!maisAberto}>
          {mais}
        </div>
      )}
    </div>
  );
}

interface Props {
  /** O nome do bloco ("Parágrafo", "Título 2"): o título da janelinha. */
  nome: string;
  ancora: Ancora;
  /** Já filtradas por `linhasDoEngrenagem`, ou todas (as peças da folha). */
  linhas: LinhaDaJanelinha[];
  aoEscolher: (escrita: Escrita, todosEm?: string) => void;
  /** As propriedades com exceção "só este": com alguma, aparece o "Voltar ao modelo". */
  excecoes: string[];
  aoVoltar: () => void;
  /** "Opções avançadas…": abre o painel completo. Sem isto, o botão não aparece. */
  aoAvancadas?: () => void;
  aoFechar: () => void;
  erro?: string | null;
  devolverFoco?: React.RefObject<HTMLElement | null>;
  /** O que vai entre as linhas e o pé (as peças da folha: escrever só aqui, apagar, mudar de faixa). */
  extras?: ReactNode;
  /** O Editor de modelo: o que se muda é o modelo, e a volta é ao modelo de cima. */
  nomeDoQueVolta?: string;
  /** As ações raras ou que apagam, no "⋯" do pé (as peças da folha: escrever só aqui, apagar). */
  mais?: ReactNode;
  /**
   * O ⚙ muda só este bloco (R8e, linha 8; decisão do Francisco de 14/12/2026: a escolha "Só este / Iguais" é da barra):
   * o título ganha "Só este" ao lado. Não vale no Editor de modelo, onde tudo muda o modelo, nem quando alguma linha muda
   * todos os iguais (a folha que separa os apêndices, que diz isso no nome).
   */
  soEste?: boolean;
}

export function JanelinhaDeAjustes({ nome, ancora, linhas, aoEscolher, excecoes, aoVoltar, aoAvancadas, aoFechar, erro, devolverFoco, extras, nomeDoQueVolta = "modelo", mais, soEste }: Props) {
  const dizSoEste = !!soEste && !linhas.some((l) => l.opcoes.some((o) => o.todosEm));
  return (
    <Janelinha nome={`Ajustes: ${nome}`} titulo={nome} apoio={dizSoEste ? "Só este" : undefined} ancora={ancora} aoFechar={aoFechar} largura={340} devolverFoco={devolverFoco}>
      <LinhasDoEngrenagem linhas={linhas} aoEscolher={aoEscolher} />
      {erro ? (
        <p className="aj-erro" role="alert">
          {erro}
        </p>
      ) : null}
      {extras}
      <PeDoEngrenagem
        voltar={excecoes.length > 0 ? { texto: `Voltar ao ${nomeDoQueVolta}`, dica: `Tira o que foi mudado só aqui (${excecoes.join(", ")}): volta a seguir o ${nomeDoQueVolta}.`, aoEscolher: aoVoltar } : undefined}
        avancadas={aoAvancadas ? { aoEscolher: aoAvancadas } : undefined}
        mais={mais}
      />
    </Janelinha>
  );
}
