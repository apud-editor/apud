import { BotoesDaSelecao } from "../../anotacoes/tela/BarraDeSelecao";
import { useRef, useState, type ReactNode } from "react";
import { Ajuda } from "../Ajuda";
import { Aviso, LugarDosAvisos, avisar } from "../Aviso";
import { Botao, BotaoDeIcone } from "../Botao";
import { CampoComLista } from "../Campo";
import { DicaDoMouse, DicasDoApp } from "../DicaDoMouse";
import { EscolhaComDescricao, EscolhaEntrePoucas } from "../Escolha";
import { Etiqueta, MarcaDeEstado } from "../Etiqueta";
import { ConfirmacaoDePerda, Janela } from "../Janela";
import { Janelinha } from "../Janelinha";
import { BotaoDeMenu, Menu, type ItemDoMenu, type ValorDaFileira } from "../Menu";

// A galeria das peças que flutuam (R5e-2): o menu, a janelinha, a janela, o aviso, a dica do mouse e o "?", e as seis peças
// da R5a montadas com elas, com dados de mentira (nenhuma está ligada ao motor: isso é da etapa 6). Cada peça aparece
// de dois jeitos: parada num palco (para a foto, com `emPalco`) e de verdade (o botão abre a peça, com o teclado e a
// posição reais). Só abre no `npm run dev`, junto com o resto da galeria.

const NADA = () => {};
const ANCORA_QUALQUER = { left: 0, top: 0, right: 0, bottom: 0 };

function Linha({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="ap-galeria__linha">
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

/** O palco: onde a peça fica parada para a foto. */
function Palco({ tamanho, children }: { tamanho: "menu" | "menu-alto" | "lista" | "janelinha" | "janela" | "janela-alta" | "aviso"; children: ReactNode }) {
  return (
    <div className="ap-galeria__palco" data-palco={tamanho}>
      {children}
    </div>
  );
}

// ---- Os itens de exemplo (dados de mentira) -------------------------------------------------------------------

const ITENS_DE_ACOES: ItemDoMenu[] = [
  { tipo: "item", id: "abrir", rotulo: "Abrir o trabalho", icone: "abrir-trabalho", aoEscolher: NADA },
  { tipo: "item", id: "renomear", rotulo: "Renomear", icone: "renomear", atalho: "F2", aoEscolher: NADA, forcar: "hover" },
  { tipo: "item", id: "duplicar", rotulo: "Duplicar", icone: "duplicar", aoEscolher: NADA },
  { tipo: "item", id: "exportar", rotulo: "Exportar…", icone: "exportar", aoEscolher: NADA, desativado: true },
  { tipo: "separador", id: "s" },
  { tipo: "item", id: "apagar", rotulo: "Mover para a Lixeira", icone: "apagar", perigoso: true, aoEscolher: NADA },
];

const ITENS_DA_ENTRELINHA = (valor: string, escolher: (v: string) => void): ItemDoMenu[] =>
  [
    ["1", "1 ABNT"],
    ["1,5", "1,5 ABNT"],
    ["2", "2"],
  ].map(([v, r]) => ({ tipo: "item", id: v, rotulo: r, marcado: v === valor, aoEscolher: () => escolher(v) }));

/** O menu "Inserir ▾" da R5a (sistema-de-design.md, seção 6): a busca, três grupos, atalho ou "ir até". */
const ITENS_DO_INSERIR: ItemDoMenu[] = [
  { tipo: "grupo", id: "g1", rotulo: "No texto" },
  { tipo: "item", id: "lista", rotulo: "Lista", icone: "lista", aoEscolher: NADA },
  { tipo: "item", id: "citacao", rotulo: "Citação longa", icone: "citacao-longa", aoEscolher: NADA },
  { tipo: "item", id: "tabela", rotulo: "Tabela", icone: "tabela", atalho: "Alt+T", aoEscolher: NADA },
  { tipo: "item", id: "figura", rotulo: "Figura", icone: "figura", aoEscolher: NADA },
  { tipo: "item", id: "nota", rotulo: "Nota de rodapé", icone: "nota-de-rodape", atalho: "Alt+N", aoEscolher: NADA },
  { tipo: "grupo", id: "g2", rotulo: "Página" },
  { tipo: "item", id: "quebra", rotulo: "Quebra de página", icone: "quebra-de-pagina", atalho: "Ctrl+Enter", aoEscolher: NADA },
  { tipo: "item", id: "branca", rotulo: "Página em branco", icone: "pagina-em-branco", aoEscolher: NADA },
  { tipo: "grupo", id: "g3", rotulo: "Partes do trabalho" },
  { tipo: "item", id: "sumario", rotulo: "Sumário", icone: "sumario", irAte: true, aoEscolher: NADA },
  { tipo: "item", id: "referencias", rotulo: "Lista de referências", icone: "lista-de-referencias", irAte: true, aoEscolher: NADA },
  { tipo: "item", id: "glossario", rotulo: "Glossário", icone: "glossario", aoEscolher: NADA },
  { tipo: "item", id: "apendice", rotulo: "Apêndice", icone: "apendice", aoEscolher: NADA },
  { tipo: "item", id: "anexo", rotulo: "Anexo", icone: "anexo", aoEscolher: NADA },
  { tipo: "item", id: "indice", rotulo: "Índice remissivo", icone: "indice-remissivo", aoEscolher: NADA },
];

/** O "Tabela ▾" a 1400 px: só a troca Tabela · Quadro, com a linha atual marcada. */
const ITENS_DA_TABELA_1400: ItemDoMenu[] = [
  { tipo: "item", id: "tabela", rotulo: "Tabela", marcado: true, aoEscolher: NADA },
  { tipo: "item", id: "quadro", rotulo: "Quadro", marcado: false, aoEscolher: NADA },
];

/** O "Tabela ▾" a 1000 px: a troca e, depois de uma linha fina, o que saiu da barra. */
const ITENS_DA_TABELA_1000: ItemDoMenu[] = [
  ...ITENS_DA_TABELA_1400,
  { tipo: "separador", id: "s1" },
  { tipo: "item", id: "tirar-linha", rotulo: "Tirar a linha", icone: "tirar-a-linha", aoEscolher: NADA },
  { tipo: "item", id: "tirar-coluna", rotulo: "Tirar a coluna", icone: "tirar-a-coluna", aoEscolher: NADA },
  { tipo: "separador", id: "s2" },
  { tipo: "item", id: "juntar", rotulo: "Juntar células", icone: "juntar-celulas", aoEscolher: NADA },
  { tipo: "item", id: "separar", rotulo: "Separar células", icone: "separar-celulas", aoEscolher: NADA },
  { tipo: "separador", id: "s3" },
  { tipo: "item", id: "larguras", rotulo: "Larguras das colunas…", aoEscolher: NADA },
];

// ---- O menu ---------------------------------------------------------------------------------------------------

/** Os valores do tamanho (dados de mentira): 10 a 14, o de agora marcado, o nome do modelo embaixo do 12. */
const TAMANHOS_DE_EXEMPLO = (agora: string, escolher: (v: string) => void, forcar?: Record<string, string>): ValorDaFileira[] =>
  ["10", "11", "12", "13", "14"].map((v) => ({ id: v, rotulo: v, marcado: v === agora, ...(v === "12" ? { nota: "ABNT" } : {}), forcar: forcar?.[v], aoEscolher: () => escolher(v) }));

const FRASE_DO_ALCANCE: Record<string, string> = { este: "Muda 1 parágrafo", iguais: "Muda 3 parágrafos", todo: "Muda o texto, menos a citação longa e 1 bloco que você mudou" };
const ALCANCES_DE_EXEMPLO = [
  { valor: "este", rotulo: "Só este" },
  { valor: "iguais", rotulo: "Iguais" },
  { valor: "todo", rotulo: "Trabalho todo" },
];

/** O menu de um campo da barra (R6k-4): o alcance, a frase, a fileira de valores e o pé, em todos os estados. */
function GrupoDoMenuDoCampo() {
  const [alcance, setAlcance] = useState("iguais");
  const [tamanho, setTamanho] = useState("12");
  const [acompanha, setAcompanha] = useState(false);
  const outro = { aoConfirmar: (t: string) => (Number(t.replace(",", ".")) > 72 ? "O tamanho vai de 6 a 72 pt." : (setTamanho(t), null)) };
  return (
    <>
      <Linha titulo="O menu de um campo da barra: alcance, frase e valores (aqui ao vivo; o pé só em “Trabalho todo”)">
        <Palco tamanho="menu-alto">
          <Menu
            rotulo="Tamanho"
            itens={[]}
            largura={320}
            alcance={{ opcoes: ALCANCES_DE_EXEMPLO, valor: alcance, aoMudar: setAlcance }}
            frase={FRASE_DO_ALCANCE[alcance]}
            fileira={{ rotulo: "Tamanho", valores: TAMANHOS_DE_EXEMPLO(tamanho, setTamanho), outro: { ...outro, valor: ["10", "11", "12", "13", "14"].includes(tamanho) ? undefined : tamanho } }}
            pe={alcance === "todo" ? { interruptor: { rotulo: "Citação longa acompanha o texto", ligado: acompanha, aoMudar: setAcompanha }, acao: { rotulo: "Igualar Título 1 e 1 bloco que você mudou", aoClicar: NADA } } : undefined}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="Trabalho todo, com o pé; um valor com o mouse e outro com o foco; o valor fora da lista no “Outro”">
        <Palco tamanho="menu-alto">
          <Menu
            rotulo="Entrelinha"
            itens={[]}
            largura={320}
            alcance={{ opcoes: ALCANCES_DE_EXEMPLO, valor: "todo", aoMudar: NADA }}
            frase="Muda o texto, menos a citação longa, as referências e as tabelas"
            fileira={{ rotulo: "Tamanho", valores: TAMANHOS_DE_EXEMPLO("", NADA, { "11": "hover", "13": "foco" }), outro: { valor: "10,5", aoConfirmar: () => null } }}
            pe={{ interruptor: { rotulo: "Citação longa, referências e Abertura acompanham o texto", ligado: true, aoMudar: NADA }, acao: { rotulo: "Igualar Título 1 e 2 blocos que você mudou", aoClicar: NADA } }}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="Com o texto todo selecionado (Ctrl+A): sem escolha, o alto diz o alcance">
        <Palco tamanho="menu-alto">
          <Menu
            rotulo="Tamanho"
            itens={[]}
            largura={320}
            alcance={{ titulo: "Trabalho todo" }}
            frase="Muda todo o texto"
            fileira={{ rotulo: "Tamanho", valores: TAMANHOS_DE_EXEMPLO("12", NADA), outro: { aoConfirmar: () => null } }}
            pe={{ interruptor: { rotulo: "Citação longa acompanha o texto", ligado: true, aoMudar: NADA } }}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="O alinhamento: as linhas de sempre; no Trabalho todo, “ao centro” e “à direita” apagados">
        <Palco tamanho="menu-alto">
          <Menu
            rotulo="Alinhamento"
            largura={320}
            alcance={{ opcoes: ALCANCES_DE_EXEMPLO, valor: "todo", aoMudar: NADA }}
            frase="Muda o texto, menos as referências"
            itens={[
              { tipo: "item", id: "esq", rotulo: "À esquerda", icone: "alinhar-esquerda", marcado: false, aoEscolher: NADA },
              { tipo: "item", id: "cen", rotulo: "Ao centro", icone: "alinhar-centro", marcado: false, desativado: true, dica: "Só para um bloco ou para um tipo", aoEscolher: NADA },
              { tipo: "item", id: "dir", rotulo: "À direita", icone: "alinhar-direita", marcado: false, desativado: true, dica: "Só para um bloco ou para um tipo", aoEscolher: NADA },
              { tipo: "item", id: "jus", rotulo: "Justificado", icone: "alinhar-justificado", marcado: true, atalho: "ABNT", aoEscolher: NADA },
            ]}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
    </>
  );
}

function GrupoDosMenus() {
  const [valor, setValor] = useState("1,5");
  const [aberta, setAberta] = useState(false);
  const [aoVivo, setAoVivo] = useState("1,5");
  const [aoVivoAberta, setAoVivoAberta] = useState(false);
  return (
    <section className="ap-galeria__grupo" id="menus" data-grupo="menus">
      <h2>Menu</h2>
      <Linha titulo="Parado: ação, marcada, perigosa, desativada">
        <Palco tamanho="menu">
          <Menu rotulo="Ações do trabalho" itens={ITENS_DE_ACOES} ancora={ANCORA_QUALQUER} aoFechar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="Com a linha marcada (✓), o mouse e o foco">
        <Palco tamanho="menu">
          <Menu
            rotulo="Entrelinha"
            itens={[
              { tipo: "item", id: "a", rotulo: "1", marcado: false, aoEscolher: NADA },
              { tipo: "item", id: "b", rotulo: "1,5", marcado: true, atalho: "ABNT", aoEscolher: NADA },
              { tipo: "item", id: "c", rotulo: "2", marcado: false, aoEscolher: NADA, forcar: "hover" },
              { tipo: "item", id: "d", rotulo: "3", marcado: false, aoEscolher: NADA, forcar: "foco" },
            ]}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="Com o título “Trabalho todo” no topo (a letra da barra, que só vale para o trabalho todo)">
        <Palco tamanho="menu">
          <Menu rotulo="Letra" alcance={{ titulo: "Trabalho todo" }} itens={ITENS_DA_ENTRELINHA(valor, setValor)} ancora={ANCORA_QUALQUER} aoFechar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="Que fica aberto, como o menu “Etiquetas” (R15g): o traço da “só algumas”, renomear e apagar no fim da linha, e a linha “Criar” conforme o que se escreve">
        <Palco tamanho="menu">
          <Menu
            rotulo="Etiquetas"
            largura={272}
            busca={{ rotulo: "Buscar ou criar", criar: (t) => (t.trim() ? { tipo: "item", id: "criar", rotulo: `Criar “${t.trim()}”`, icone: "novo", manterAberto: true, aoEscolher: NADA } : null) }}
            itens={[
              { tipo: "item", id: "a", rotulo: "direito à cidade", marcado: true, manterAberto: true, renomear: NADA, apagar: NADA, aoEscolher: NADA },
              { tipo: "item", id: "b", rotulo: "método", marcado: "mixed", manterAberto: true, renomear: NADA, apagar: NADA, forcar: "hover", aoEscolher: NADA },
              { tipo: "item", id: "c", rotulo: "para ler", marcado: false, manterAberto: true, renomear: NADA, apagar: NADA, aoEscolher: NADA },
            ]}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="Com uma linha no pé (`noPe`): fica à vista enquanto a lista rola, com qualquer busca, como “+ Nova obra” em “Nova página”">
        <Palco tamanho="menu">
          <Menu
            rotulo="Nova página"
            largura={272}
            busca={{ rotulo: "Buscar obra ou trabalho" }}
            itens={[
              { tipo: "grupo", id: "obras", rotulo: "Obras" },
              { tipo: "item", id: "a", forte: "Almeida", rotulo: "2016", detalhe: "Banco de praça", aoEscolher: NADA },
              { tipo: "item", id: "b", forte: "Nunes", rotulo: "2023", detalhe: "Quem fica, quem passa", aoEscolher: NADA },
              { tipo: "item", id: "nova", rotulo: "Nova obra", icone: "novo", noPe: true, aoEscolher: NADA },
            ]}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="Com linhas recuadas (`recuo`), como as seções na lista do “#” (R23): um passo por nível">
        <Palco tamanho="menu">
          <Menu
            rotulo="Escolher o que a referência aponta"
            largura={272}
            itens={[
              { tipo: "grupo", id: "secoes", rotulo: "Seções" },
              { tipo: "item", id: "a", rotulo: "2 Método", icone: "titulos", aoEscolher: NADA },
              { tipo: "item", id: "b", rotulo: "2.1 Participantes", icone: "titulos", recuo: 1, aoEscolher: NADA },
              { tipo: "item", id: "c", rotulo: "2.1.1 Critérios", icone: "titulos", recuo: 2, forcar: "hover", aoEscolher: NADA },
              { tipo: "item", id: "so", rotulo: "Mostrar só o número", icone: "referencia-cruzada", noPe: true, aoEscolher: NADA },
            ]}
            ancora={ANCORA_QUALQUER}
            aoFechar={NADA}
            emPalco
          />
        </Palco>
      </Linha>
      <Linha titulo="A barra de seleção das anotações (R15c): o negrito e o marca-texto verde ligados">
        <div className="an-selecao ap-galeria__parada" role="toolbar" aria-label="Aparência do que está selecionado">
          <BotoesDaSelecao ligada={(m) => m === "negrito" || m === "verde"} aoMarcar={NADA} aoPintar={NADA} />
        </div>
      </Linha>
      <GrupoDoMenuDoCampo />
      <Linha titulo="A lista do campo com lista (aberta, na largura do campo)">
        <Palco tamanho="lista">
          <div className="ap-galeria__largo">
            <CampoComLista
              rotulo="Entrelinha"
              value={valor}
              onChange={setValor}
              aberta={aberta}
              aoAlternar={setAberta}
              lista={(id, ancora) => <Menu papel="lista" id={id} rotulo="Entrelinha" ancora={ancora} aoFechar={() => setAberta(false)} itens={ITENS_DA_ENTRELINHA(valor, setValor)} emPalco />}
            />
          </div>
        </Palco>
      </Linha>
      <Linha titulo="Aberta de verdade (↓ no campo)">
        <div className="ap-galeria__largo">
          <CampoComLista
            rotulo="Entrelinha, ao vivo"
            value={aoVivo}
            onChange={setAoVivo}
            aberta={aoVivoAberta}
            aoAlternar={setAoVivoAberta}
            lista={(id, ancora) => <Menu papel="lista" id={id} rotulo="Entrelinha" ancora={ancora} aoFechar={() => setAoVivoAberta(false)} alcance={{ titulo: "Trabalho todo" }} itens={ITENS_DA_ENTRELINHA(aoVivo, setAoVivo)} />}
          />
        </div>
      </Linha>
      <Linha titulo="De verdade: botões que abrem menus (o teclado e a posição são os reais)">
        <div className="ap-galeria__estados">
          <BotaoDeMenu texto="Inserir" nome="Inserir" busca={{ rotulo: "Buscar o que inserir" }} largura={272} itens={ITENS_DO_INSERIR} />
          <BotaoDeMenu nome="Mais opções do trabalho" itens={ITENS_DE_ACOES} />
          <span className="ap-galeria__empurra">
            <BotaoDeMenu texto="Perto da borda direita" nome="Perto da borda direita" itens={ITENS_DE_ACOES} />
          </span>
        </div>
      </Linha>
      <div className="ap-galeria__rodape" aria-label="Menus perto do pé da janela">
        <BotaoDeMenu texto="Perto do pé" nome="Perto do pé" busca={{ rotulo: "Buscar o que inserir" }} largura={272} itens={ITENS_DO_INSERIR} />
        <BotaoDeMenu texto="No pé, à direita" nome="No pé, à direita" itens={ITENS_DE_ACOES} />
      </div>
    </section>
  );
}

// ---- A janelinha ----------------------------------------------------------------------------------------------

type Mudanca = { onde: string; antes: string; depois: string };
const MUDANCAS: Mudanca[] = [
  { onde: "Citação longa · recuo", antes: "4 cm", depois: "3,5 cm" },
  { onde: "Título 2 · espaço antes", antes: "12 pt", depois: "18 pt" },
  { onde: "Nota de rodapé · fonte", antes: "10 pt", depois: "9 pt" },
  { onde: "Legenda · posição", antes: "Embaixo", depois: "Em cima" },
];

/** A janelinha "Modelo mudou" (R5a): o título, o número de mudanças, uma linha por mudança e, no pé, Manter tudo e Atualizar tudo. */
function ConteudoDeModeloMudou() {
  return (
    <div className="ap-galeria__mudancas">
      {MUDANCAS.map((m) => (
        <div key={m.onde} className="ap-galeria__mudanca">
          <div className="ap-galeria__mudanca-textos">
            <span>{m.onde}</span>
            <span className="ap-galeria__antes-depois">
              {m.antes} → <strong>{m.depois}</strong>
            </span>
          </div>
          <Botao altura={28} variante="quieto">
            Manter
          </Botao>
          <Botao altura={28}>Atualizar</Botao>
        </div>
      ))}
      <div className="ap-galeria__pe-da-janelinha">
        <Botao altura={28}>Manter tudo</Botao>
        <Botao altura={28} variante="principal">
          Atualizar tudo
        </Botao>
      </div>
    </div>
  );
}

function ModeloMudouAoVivo() {
  const [aberta, setAberta] = useState(false);
  const marca = useRef<HTMLButtonElement>(null);
  return (
    <>
      <MarcaDeEstado ref={marca} aoClicar={() => setAberta((a) => !a)} aberta={aberta}>
        Modelo mudou
      </MarcaDeEstado>
      {aberta ? (
        <Janelinha nome="O modelo APA mudou" titulo="O modelo APA mudou" apoio="4 mudanças" ancora={marca} largura={468} aoFechar={() => setAberta(false)}>
          <ConteudoDeModeloMudou />
        </Janelinha>
      ) : null}
    </>
  );
}

function GrupoDasJanelinhas() {
  return (
    <section className="ap-galeria__grupo" id="janelinhas" data-grupo="janelinhas">
      <h2>Janelinha</h2>
      <Linha titulo="Parada: o título, o apoio, o ✕ e o conteúdo">
        <Palco tamanho="janelinha">
          <Janelinha nome="Opções da citação" titulo="Citação" ancora={ANCORA_QUALQUER} aoFechar={NADA} largura={320} emPalco>
            <div className="ap-galeria__largo">
              <EscolhaEntrePoucas
                rotulo="Como entra no texto"
                valor="direta"
                aoMudar={NADA}
                opcoes={[
                  { valor: "direta", rotulo: "Direta" },
                  { valor: "longa", rotulo: "Longa" },
                ]}
              />
            </div>
          </Janelinha>
        </Palco>
      </Linha>
      <Linha titulo="De verdade: a marca “Modelo mudou” abre a janelinha">
        <ModeloMudouAoVivo />
      </Linha>
    </section>
  );
}

// ---- A janela e a confirmação de perda ------------------------------------------------------------------------

function MiolosLongos() {
  return (
    <>
      {Array.from({ length: 40 }, (_, i) => (
        <p key={i} className="ap-galeria__paragrafo">
          Linha {i + 1} do miolo, que é maior que a tela: só o miolo rola, e o título e o pé ficam parados.
        </p>
      ))}
    </>
  );
}

function JanelasAoVivo() {
  const [qual, setQual] = useState<null | "longa" | "perda" | "foco">(null);
  const fechar = () => setQual(null);
  return (
    <div className="ap-galeria__estados">
      <Botao onClick={() => setQual("longa")}>Abrir a janela com o miolo maior que a tela</Botao>
      <Botao variante="perigoso" onClick={() => setQual("perda")}>
        Apagar…
      </Botao>
      <Botao onClick={() => setQual("foco")}>Abrir com o foco no segundo campo (`focoInicial`)</Botao>
      {qual === "foco" ? (
        <Janela titulo="O foco entra onde o conteúdo diz" largura={520} aoFechar={fechar} focoInicial="#galeria-segundo-campo" acoes={<Botao altura={36} onClick={fechar}>Fechar</Botao>}>
          <div className="ap-galeria__largo">
            <CampoComLista rotulo="Primeiro campo" value="" onChange={NADA} aberta={false} aoAlternar={NADA} aoConfirmar={NADA} lista={() => null} />
            <input id="galeria-segundo-campo" aria-label="Segundo campo (o foco entra aqui)" />
          </div>
        </Janela>
      ) : null}
      {qual === "longa" ? (
        <Janela
          titulo="Janela com o miolo longo"
          largura={680}
          aoFechar={fechar}
          frase="Clicar fora não fecha; o Esc e o ✕ fecham."
          acoes={
            <>
              <Botao altura={36} onClick={fechar}>
                Cancelar
              </Botao>
              <Botao altura={36} variante="principal" onClick={fechar}>
                Salvar
              </Botao>
            </>
          }
        >
          <MiolosLongos />
        </Janela>
      ) : null}
      {qual === "perda" ? <ConfirmacaoDePerda titulo="Mover para a Lixeira?" frase="O trabalho “Estudo de caso” vai para a Lixeira do Windows, de onde volta." rotuloDoPerigo="Mover para a Lixeira" aoConfirmar={fechar} aoCancelar={fechar} /> : null}
    </div>
  );
}

// ---- Juntar obras e Destravar as obras (R5a) ------------------------------------------------------------------

type Campo = { campo: string; a: string; b: string };
const CAMPOS_PARA_JUNTAR: Campo[] = [
  { campo: "Título", a: "Metodologia da pesquisa científica", b: "Metodologia da pesquisa científica: uma introdução" },
  { campo: "Editora", a: "Atlas", b: "Editora Atlas" },
  { campo: "Ano", a: "2017", b: "2018" },
  { campo: "Edição", a: "7ª", b: "vazio" },
];

function ConteudoDeJuntarObras() {
  const [escolhas, setEscolhas] = useState<Record<string, "a" | "b">>({ Título: "b", Editora: "a", Ano: "a", Edição: "a" });
  return (
    <div className="ap-galeria__juntar">
      <div className="ap-galeria__juntar-cabecalho">
        <span />
        <span>
          Lakatos e Marconi, 2017
          <small>usada em 2 trabalhos</small>
        </span>
        <span>
          Lakatos e Marconi, 2018
          <small>usada em 1 trabalho</small>
        </span>
      </div>
      {CAMPOS_PARA_JUNTAR.map((c) => (
        <div key={c.campo} className="ap-galeria__juntar-linha">
          <span className="ap-galeria__juntar-campo">{c.campo}</span>
          <EscolhaComDescricao
            rotulo={`Valor de ${c.campo}`}
            valor={escolhas[c.campo]}
            aoMudar={(v) => setEscolhas({ ...escolhas, [c.campo]: v })}
            opcoes={[
              { valor: "a", rotulo: c.a },
              { valor: "b", rotulo: c.b },
            ]}
          />
        </div>
      ))}
      <div className="ap-galeria__como-fica">
        <span>Como fica</span>
        LAKATOS, E. M.; MARCONI, M. A. <strong>Metodologia da pesquisa científica: uma introdução</strong>. São Paulo: Atlas, 2017.
      </div>
    </div>
  );
}

function JuntarObras({ emPalco, aoFechar = NADA }: { emPalco?: boolean; aoFechar?: () => void }) {
  return (
    <Janela
      titulo="Juntar obras"
      largura={680}
      emPalco={emPalco}
      aoFechar={aoFechar}
      frase="Os 3 trabalhos passam a usar esta obra. Não dá para desfazer."
      acoes={
        <>
          <Botao altura={36} data-foco-inicial onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="perigoso" onClick={aoFechar}>
            Juntar
          </Botao>
        </>
      }
    >
      <ConteudoDeJuntarObras />
    </Janela>
  );
}

const OBRAS_PARA_DESTRAVAR = [
  { obra: "Gil, 2019", campo: "Editora", antes: "Atlas", agora: "Grupo GEN" },
  { obra: "Severino, 2016", campo: "Ano", antes: "2013", agora: "2016" },
  { obra: "Minayo, 2012", campo: "Título", antes: "O desafio do conhecimento", agora: "O desafio do conhecimento: pesquisa qualitativa em saúde" },
];

function ConteudoDeDestravar() {
  const [escolhas, setEscolhas] = useState<Record<string, "atualizar" | "continuar">>({});
  return (
    <div className="ap-galeria__destravar">
      {OBRAS_PARA_DESTRAVAR.map((o) => (
        <div key={o.obra} className="ap-galeria__destravar-linha">
          <div className="ap-galeria__destravar-textos">
            <strong>{o.obra}</strong>
            <span>
              {o.campo}: <span>Antes {o.antes}</span> · Agora {o.agora}
            </span>
          </div>
          <EscolhaEntrePoucas
            rotulo={`${o.obra}: o que fazer`}
            valor={escolhas[o.obra] ?? "atualizar"}
            aoMudar={(v) => setEscolhas({ ...escolhas, [o.obra]: v })}
            opcoes={[
              { valor: "atualizar", rotulo: "Atualizar" },
              { valor: "continuar", rotulo: "Continuar travada" },
            ]}
          />
        </div>
      ))}
    </div>
  );
}

function DestravarAsObras({ emPalco, aoFechar = NADA }: { emPalco?: boolean; aoFechar?: () => void }) {
  return (
    <Janela
      titulo="Destravar as obras"
      largura={680}
      emPalco={emPalco}
      aoFechar={aoFechar}
      frase="As outras 12 obras não mudaram na Biblioteca."
      acoes={
        <>
          <Botao altura={36} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" data-foco-inicial onClick={aoFechar}>
            Destravar
          </Botao>
        </>
      }
    >
      <ConteudoDeDestravar />
    </Janela>
  );
}

function GrupoDasJanelas() {
  return (
    <section className="ap-galeria__grupo" id="janelas" data-grupo="janelas">
      <h2>Janela</h2>
      <Linha titulo="Parada: o título com o ✕, o miolo e o pé">
        <Palco tamanho="janela">
          <Janela
            titulo="Dados do trabalho"
            largura={520}
            emPalco
            aoFechar={NADA}
            acoes={
              <>
                <Botao altura={36}>Cancelar</Botao>
                <Botao altura={36} variante="principal">
                  Salvar
                </Botao>
              </>
            }
          >
            <div className="ap-galeria__largo">
              <EscolhaEntrePoucas
                rotulo="Idioma"
                valor="pt"
                aoMudar={NADA}
                opcoes={[
                  { valor: "pt", rotulo: "Português" },
                  { valor: "en", rotulo: "English" },
                ]}
              />
            </div>
          </Janela>
        </Palco>
      </Linha>
      <Linha titulo="Sem a folga do miolo (`semFolga`: quem usa desenha até a borda, como a folha de “Novo trabalho”)">
        <Palco tamanho="janela">
          <Janela titulo="Novo trabalho" largura={520} emPalco semFolga aoFechar={NADA} acoes={<Botao altura={36} variante="principal">Criar</Botao>}>
            <div className="ap-galeria__faixa-cheia">O miolo vai até a borda da janela, sem os 24 px de folga.</div>
          </Janela>
        </Palco>
      </Linha>
      <Linha titulo="Sem o ✕ (`semFechar`: uma espera que não dá para interromper, como a troca da pasta dos trabalhos; o Esc não faz nada)">
        <Palco tamanho="janela">
          <Janela titulo="Trocando a pasta dos trabalhos" largura={520} emPalco semFechar aoFechar={NADA} frase="Copiando e conferindo a cópia…">
            <p className="ap-galeria__texto">Não feche o programa até terminar.</p>
          </Janela>
        </Palco>
      </Linha>
      <Linha titulo="Confirmação de perda (o foco começa em “Cancelar”)">
        <Palco tamanho="janela">
          <ConfirmacaoDePerda titulo="Mover para a Lixeira?" frase="O trabalho “Estudo de caso” vai para a Lixeira do Windows, de onde volta." rotuloDoPerigo="Mover para a Lixeira" aoConfirmar={NADA} aoCancelar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="De verdade">
        <JanelasAoVivo />
      </Linha>
    </section>
  );
}

// ---- O aviso, a dica do mouse e a ajuda -----------------------------------------------------------------------

function GrupoDosAvisos() {
  const [n, setN] = useState(0);
  return (
    <section className="ap-galeria__grupo" id="avisos" data-grupo="avisos">
      <h2>Aviso, dica do mouse e ajuda</h2>
      <Linha titulo="Aviso parado: com a ação e o ✕">
        <Palco tamanho="aviso">
          <Aviso texto="“Estudo de caso” foi para a Lixeira do Windows" acoes={[{ rotulo: "Desfazer", aoClicar: NADA }]} aoFechar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="Aviso de erro: só some pelo ✕">
        <Palco tamanho="aviso">
          <Aviso texto="Não deu para salvar o trabalho. Confira o espaço do disco." erro aoFechar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="Aviso de uma espera: o carregando pequeno; sai quando a espera acaba, ou pelo ✕">
        <Palco tamanho="aviso">
          <Aviso texto="Baixando a versão nova" espera aoFechar={NADA} emPalco />
        </Palco>
      </Linha>
      <Linha titulo="De verdade (8 s; o mouse ou o foco o seguram; um novo toma o lugar do anterior)">
        <div className="ap-galeria__estados">
          <Botao
            onClick={() => {
              setN(n + 1);
              avisar({ texto: `“Estudo de caso ${n + 1}” foi para a Lixeira do Windows`, acoes: [{ rotulo: "Desfazer", aoClicar: NADA }] });
            }}
          >
            Mostrar um aviso
          </Botao>
          <Botao
            onClick={() => avisar({ texto: "Não deu para salvar. Tente de novo.", erro: true, acoes: [{ rotulo: "Tentar de novo", aoClicar: NADA }] })}
          >
            Mostrar um erro
          </Botao>
        </div>
      </Linha>
      <Linha titulo="Dica do mouse (parada, e de verdade: passe o mouse ou use o Tab)">
        <div className="ap-galeria__estados">
          <div className="ap-galeria__palco" data-palco="dica">
            <DicaDoMouse texto="Mostrar ou esconder a Estrutura" parada>
              <Botao altura={28}>Estrutura</Botao>
            </DicaDoMouse>
          </div>
          <DicaDoMouse texto="Mostrar ou esconder as Referências">
            <Botao>Referências</Botao>
          </DicaDoMouse>
        </div>
      </Linha>
      <Linha titulo="A dica de todas as telas (`data-dica`, R6n-2): botão de ícone, botão apagado, texto cortado e mais de uma linha; passe o mouse ou use o Tab">
        <div className="ap-galeria__estados">
          <BotaoDeIcone nome="Negrito (Ctrl+B)" icone="negrito" />
          <Botao disabled data-dica="Escolha uma imagem primeiro">
            Aplicar
          </Botao>
          <span className="ap-galeria__cortado" data-dica="Um nome de trabalho muito comprido, que não cabe na linha e termina em reticências">
            Um nome de trabalho muito comprido, que não cabe na linha e termina em reticências
          </span>
          <Botao data-dica={"A ABNT pede 12 pt.\nO trabalho tem 14 pt."}>Duas linhas</Botao>
        </div>
      </Linha>
      <Linha titulo="O “?”: fechado, aceso (aberto) e de verdade">
        <div className="ap-galeria__estados">
          <span className="ap-galeria__com-ajuda">
            PDF/A <Ajuda nome="O que é PDF/A" frase="Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir." />
          </span>
          <div className="ap-galeria__palco" data-palco="ajuda">
            <span className="ap-galeria__com-ajuda">
              PDF/A <Ajuda nome="O que é PDF/A, aberto" frase="Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir." abertaDeInicio emPalco />
            </span>
          </div>
        </div>
      </Linha>
    </section>
  );
}

// ---- As seis peças da R5a -------------------------------------------------------------------------------------

function GrupoDasSeisDaR5a() {
  const [juntar, setJuntar] = useState(false);
  const [destravar, setDestravar] = useState(false);
  return (
    <section className="ap-galeria__grupo" id="r5a" data-grupo="r5a">
      <h2>As seis peças da R5a (com dados de mentira, sem ligar ao motor)</h2>
      <Linha titulo="1. O menu “Inserir ▾” (272 px, com a busca)">
        <div className="ap-galeria__palco" data-palco="menu-alto">
          <Menu rotulo="Inserir" busca={{ rotulo: "Buscar o que inserir" }} largura={272} itens={ITENS_DO_INSERIR} ancora={ANCORA_QUALQUER} aoFechar={NADA} emPalco />
        </div>
      </Linha>
      <Linha titulo="2. O “Tabela ▾” a 1400 px (168 px) e a 1000 px (232 px)">
        <div className="ap-galeria__estados">
          <div className="ap-galeria__palco" data-palco="menu">
            <Menu rotulo="Tabela, a 1400 px" largura={168} itens={ITENS_DA_TABELA_1400} ancora={ANCORA_QUALQUER} aoFechar={NADA} emPalco />
          </div>
          <div className="ap-galeria__palco" data-palco="menu">
            <Menu rotulo="Tabela, a 1000 px" largura={232} itens={ITENS_DA_TABELA_1000} ancora={ANCORA_QUALQUER} aoFechar={NADA} emPalco />
          </div>
        </div>
      </Linha>
      <Linha titulo="3. O “?” do PDF/A">
        <div className="ap-galeria__palco" data-palco="ajuda">
          <span className="ap-galeria__com-ajuda">
            PDF/A <Ajuda nome="O que é PDF/A (peça da R5a)" frase="Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir." abertaDeInicio emPalco />
          </span>
        </div>
      </Linha>
      <Linha titulo="4. “Modelo mudou”: o aviso, a marca e a janelinha">
        <div className="ap-galeria__estados">
          <Palco tamanho="aviso">
            <Aviso texto="O modelo APA mudou" acoes={[{ rotulo: "Ver o que mudou", aoClicar: NADA }]} aoFechar={NADA} emPalco />
          </Palco>
          <div className="ap-galeria__palco" data-palco="janelinha-grande">
            <div className="ap-galeria__cabecalho-de-exemplo">
              <Etiqueta>APA</Etiqueta>
              <MarcaDeEstado aberta aoClicar={NADA}>
                Modelo mudou
              </MarcaDeEstado>
            </div>
            <Janelinha nome="O modelo APA mudou" titulo="O modelo APA mudou" apoio="4 mudanças" ancora={ANCORA_QUALQUER} largura={468} aoFechar={NADA} emPalco>
              <ConteudoDeModeloMudou />
            </Janelinha>
          </div>
        </div>
      </Linha>
      <Linha titulo="5. A janela “Juntar obras” (o “Juntar” é vermelho)">
        <div className="ap-galeria__palco" data-palco="janela-alta">
          <JuntarObras emPalco />
        </div>
      </Linha>
      <Linha titulo="6. A janela “Destravar as obras”">
        <div className="ap-galeria__palco" data-palco="janela-alta">
          <DestravarAsObras emPalco />
        </div>
      </Linha>
      <Linha titulo="As duas janelas, de verdade">
        <div className="ap-galeria__estados">
          <Botao onClick={() => setJuntar(true)}>Juntar…</Botao>
          <Botao onClick={() => setDestravar(true)}>Destravar…</Botao>
          {juntar ? <JuntarObras aoFechar={() => setJuntar(false)} /> : null}
          {destravar ? <DestravarAsObras aoFechar={() => setDestravar(false)} /> : null}
        </div>
      </Linha>
    </section>
  );
}

/** Os grupos das peças que flutuam (R5e-2), na galeria das peças. O `LugarDosAvisos` fica aqui, uma vez só. */
export default function GaleriaDasPecasQueFlutuam() {
  return (
    <>
      <GrupoDosMenus />
      <GrupoDasJanelinhas />
      <GrupoDasJanelas />
      <GrupoDosAvisos />
      <GrupoDasSeisDaR5a />
      <LugarDosAvisos />
      <DicasDoApp />
    </>
  );
}
