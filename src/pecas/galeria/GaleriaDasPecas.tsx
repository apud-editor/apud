import { useState, type ReactNode } from "react";
import { aplicarContraste } from "../../tema/mais-contraste";
import { aplicarTema } from "../../tema/tema";
import { Botao, BotaoDeIcone, type AlturaDoBotao, type VarianteDoBotao } from "../Botao";
import { CampoComLista, CampoDeTexto, PontoQueFalta } from "../Campo";
import { CampoDeBusca } from "../CampoDeBusca";
import { Ajuda } from "../Ajuda";
import { EscolhaComDescricao, EscolhaEntrePoucas } from "../Escolha";
import { Etiqueta, MarcaDeEstado, TONS_DA_ETIQUETA } from "../Etiqueta";
import { NOMES_DE_ICONE } from "../funcoes";
import Icone from "../Icone";
import { Interruptor } from "../Interruptor";
import { Selecionar } from "../Selecionar";
import { Tecla, Teclas } from "../Teclas";
import { Vazio } from "../Vazio";
import { GrupoDeLigados } from "../GrupoDeLigados";
import { LinhaQueAbre } from "../LinhaQueAbre";
import GaleriaDasPecasQueFlutuam from "./GaleriaDasPecasQueFlutuam";
import "./galeria.css";

// A galeria das peças comuns (R5e-1). Só abre no `npm run dev`, em /#/galeria-das-pecas (main.tsx): não está em nenhum
// menu e o instalador não a leva. Cada peça aparece em todos os estados (parado, mouse, foco do teclado, apertado e sem
// poder mexer), forçados por data-forcar, nos dois temas (o seletor do alto troca o tema).

const ESTADOS = [
  { nome: "Parado", forcar: undefined, desabilitado: false },
  { nome: "Com o mouse", forcar: "hover", desabilitado: false },
  { nome: "Com o foco", forcar: "foco", desabilitado: false },
  { nome: "Apertado", forcar: "apertado", desabilitado: false },
  { nome: "Sem poder mexer", forcar: undefined, desabilitado: true },
] as const;

type Estado = (typeof ESTADOS)[number];

function Linha({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="ap-galeria__linha">
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

function PorEstado({ estados = ESTADOS, desenhar }: { estados?: readonly Estado[]; desenhar: (e: Estado) => ReactNode }) {
  return (
    <div className="ap-galeria__estados">
      {estados.map((e) => (
        <div key={e.nome} className="ap-galeria__estado">
          <span>{e.nome}</span>
          {desenhar(e)}
        </div>
      ))}
    </div>
  );
}

const VARIANTES: VarianteDoBotao[] = ["comum", "principal", "quieto", "quieto-perigoso", "perigoso"];
const ALTURAS: AlturaDoBotao[] = [24, 28, 32, 36];
const SEM_MOUSE = ESTADOS.filter((e) => e.nome !== "Com o mouse" && e.nome !== "Apertado");

function GrupoDosBotoes() {
  return (
    <section className="ap-galeria__grupo" id="botoes" data-grupo="botoes">
      <h2>Botão</h2>
      {VARIANTES.map((v) => (
        <Linha key={v} titulo={`${v[0].toUpperCase()}${v.slice(1)}, 32 px`}>
          <PorEstado
            desenhar={(e) => (
              <Botao variante={v} disabled={e.desabilitado} data-forcar={e.forcar}>
                {v === "perigoso" ? "Apagar" : v === "quieto-perigoso" ? "Remover nota" : v === "principal" ? "Exportar…" : "Cancelar"}
              </Botao>
            )}
          />
        </Linha>
      ))}
      <Linha titulo="Com ícone">
        <PorEstado
          estados={SEM_MOUSE}
          desenhar={(e) => (
            <Botao icone="importar" disabled={e.desabilitado} data-forcar={e.forcar}>
              Importar
            </Botao>
          )}
        />
      </Linha>
      <Linha titulo="As quatro alturas">
        <div className="ap-galeria__estados">
          {ALTURAS.map((a) => (
            <div key={a} className="ap-galeria__estado">
              <span>{a} px</span>
              <Botao altura={a} variante="principal">
                Salvar
              </Botao>
            </div>
          ))}
          {ALTURAS.map((a) => (
            <div key={`c${a}`} className="ap-galeria__estado">
              <span>{a} px</span>
              <Botao altura={a}>Cancelar</Botao>
            </div>
          ))}
        </div>
      </Linha>
      <Linha titulo="De ícone, 32 px">
        <PorEstado desenhar={(e) => <BotaoDeIcone nome="Referências" icone="referencias" disabled={e.desabilitado} data-forcar={e.forcar} />} />
      </Linha>
      <Linha titulo="De ícone, ligado">
        <PorEstado desenhar={(e) => <BotaoDeIcone nome="Prévia" icone="previa" ligado disabled={e.desabilitado} data-forcar={e.forcar} />} />
      </Linha>
      <Linha titulo="De ícone, perigoso">
        <PorEstado desenhar={(e) => <BotaoDeIcone nome="Apagar" icone="apagar" perigoso disabled={e.desabilitado} data-forcar={e.forcar} />} />
      </Linha>
      <Linha titulo="De ícone, as alturas">
        <div className="ap-galeria__estados">
          {ALTURAS.map((a) => (
            <div key={a} className="ap-galeria__estado">
              <span>{a} px</span>
              <BotaoDeIcone nome="Mais" icone="mais" altura={a} />
            </div>
          ))}
        </div>
      </Linha>
    </section>
  );
}

function GrupoDosCampos() {
  const [texto, setTexto] = useState("Estudo de caso");
  const [vazio, setVazio] = useState("");
  const [busca, setBusca] = useState("escuta");
  const [valor, setValor] = useState("1,5");
  const [aberta, setAberta] = useState(false);
  const [semCaixa, setSemCaixa] = useState("Justificado");
  const [semCaixaAberta, setSemCaixaAberta] = useState(false);
  return (
    <section className="ap-galeria__grupo" id="campos" data-grupo="campos">
      <h2>Campo</h2>
      <Linha titulo="De texto">
        <PorEstado
          estados={[ESTADOS[0], ESTADOS[2], ESTADOS[4]]}
          desenhar={(e) => (
            <div className="ap-galeria__largo">
              <CampoDeTexto rotulo="Título do trabalho" value={texto} onChange={setTexto} disabled={e.desabilitado} data-forcar={e.forcar} />
            </div>
          )}
        />
      </Linha>
      <Linha titulo="Vazio, com dica">
        <div className="ap-galeria__largo">
          <CampoDeTexto rotulo="Instituição" placeholder="Nome da instituição" value={vazio} onChange={setVazio} />
        </div>
      </Linha>
      <Linha titulo="Busca (vazia e com texto)">
        <div className="ap-galeria__largo">
          <CampoDeBusca rotulo="Buscar trabalho" placeholder="Buscar trabalho" value={vazio} onChange={setVazio} />
          <CampoDeBusca rotulo="Buscar trabalho" value={busca} onChange={setBusca} />
        </div>
      </Linha>
      <Linha titulo="O que falta">
        <div className="ap-galeria__largo">
          <span className="ap-galeria__rotulo-do-campo">
            Ano
            <PontoQueFalta />
          </span>
          <CampoDeTexto rotulo="Ano" placeholder="Ano" value="" onChange={() => {}} falta />
        </div>
      </Linha>
      <Linha titulo="Com lista">
        <PorEstado
          estados={[ESTADOS[0], ESTADOS[2], ESTADOS[4]]}
          desenhar={(e) => (
            <div className="ap-galeria__largo">
              <CampoComLista rotulo="Entrelinha" value={valor} onChange={setValor} aberta={aberta && !e.desabilitado} aoAlternar={setAberta} disabled={e.desabilitado} data-forcar={e.forcar} />
            </div>
          )}
        />
      </Linha>
      <Linha titulo="Com lista, sem caixa">
        <PorEstado
          estados={[ESTADOS[0], ESTADOS[1], ESTADOS[2]]}
          desenhar={(e) => (
            <div className="ap-galeria__largo">
              <CampoComLista rotulo="Alinhamento" value={semCaixa} onChange={setSemCaixa} aberta={semCaixaAberta} aoAlternar={setSemCaixaAberta} semCaixa data-forcar={e.forcar} />
            </div>
          )}
        />
      </Linha>
    </section>
  );
}

function GrupoDasEscolhas() {
  const [alinha, setAlinha] = useState("esquerda");
  const [formato, setFormato] = useState("pdf");
  const [temaDaGaleria, setTemaDaGaleria] = useState("claro");
  return (
    <section className="ap-galeria__grupo" id="escolhas" data-grupo="escolhas">
      <h2>Escolha entre poucas, interruptor e selecionar</h2>
      <Linha titulo="Botões na faixa">
        <PorEstado
          estados={[ESTADOS[0], ESTADOS[4]]}
          desenhar={(e) => (
            <EscolhaEntrePoucas
              rotulo="Alinhamento"
              valor={alinha}
              aoMudar={setAlinha}
              opcoes={[
                { valor: "esquerda", rotulo: "Esquerda", desabilitada: e.desabilitado },
                { valor: "justificado", rotulo: "Justificado", desabilitada: e.desabilitado },
                { valor: "direita", rotulo: "Direita", desabilitada: e.desabilitado },
              ]}
            />
          )}
        />
      </Linha>
      <Linha titulo="Os estados de uma opção">
        <div className="ap-galeria__estados">
          {(["hover", "foco", "apertado"] as const).map((f) => (
            <div key={f} className="ap-galeria__estado">
              <span>{f === "hover" ? "Com o mouse" : f === "foco" ? "Com o foco" : "Apertado"}</span>
              <EscolhaEntrePoucas rotulo={`Tema (${f})`} valor="claro" aoMudar={() => {}} opcoes={[{ valor: "claro", rotulo: "Claro" }, { valor: "escuro", rotulo: "Escuro", forcar: f }]} />
            </div>
          ))}
        </div>
      </Linha>
      <Linha titulo="Com ícone">
        <EscolhaEntrePoucas
          rotulo="Alinhar"
          valor={alinha}
          aoMudar={setAlinha}
          opcoes={[
            { valor: "esquerda", rotulo: "Esquerda", icone: "alinhar-esquerda" },
            { valor: "centro", rotulo: "Centro", icone: "alinhar-centro" },
            { valor: "direita", rotulo: "Direita", icone: "alinhar-direita" },
          ]}
        />
      </Linha>
      <Linha titulo="Só o ícone (o tema, em Preferências)">
        <EscolhaEntrePoucas
          soIcone
          rotulo="Tema do programa"
          valor={temaDaGaleria}
          aoMudar={setTemaDaGaleria}
          opcoes={[
            { valor: "sistema", rotulo: "Sistema", icone: "tema-do-sistema" },
            { valor: "claro", rotulo: "Claro", icone: "tema-claro" },
            { valor: "escuro", rotulo: "Escuro", icone: "tema-escuro" },
          ]}
        />
      </Linha>
      <Linha titulo="Círculo, com descrição">
        <div className="ap-galeria__estados">
          <div className="ap-galeria__largo">
            <EscolhaComDescricao
              rotulo="Formato"
              valor={formato}
              aoMudar={setFormato}
              opcoes={[
                { valor: "pdf", rotulo: "PDF", descricao: "O trabalho pronto para imprimir ou enviar." },
                { valor: "word", rotulo: "Word", descricao: "Para quem vai editar depois no Word." },
                { valor: "md", rotulo: "Markdown", descricao: "Texto simples, sem formatação.", desabilitada: true },
              ]}
            />
          </div>
          <div className="ap-galeria__largo">
            <EscolhaComDescricao
              rotulo="Formato (estados)"
              valor="pdf"
              aoMudar={() => {}}
              opcoes={[
                { valor: "pdf", rotulo: "Com o foco", forcar: "foco" },
                { valor: "word", rotulo: "Com o mouse", forcar: "hover" },
                { valor: "md", rotulo: "Apertado", forcar: "apertado" },
              ]}
            />
          </div>
        </div>
      </Linha>
      <Linha titulo="Círculo, com o “?” junto ao nome (`junto`) e um botão na linha (`acoes`), como em Exportar (R6g)">
        <div className="ap-galeria__largo">
          <EscolhaComDescricao
            rotulo="Formato (junto e ações)"
            valor={formato}
            aoMudar={setFormato}
            opcoes={[
              {
                valor: "pdf",
                rotulo: "PDF",
                descricao: "Trabalho-de-conclusao.pdf · hoje",
                acoes: (
                  <Botao variante="quieto" altura={28} icone="mostrar-na-pasta" aria-label="Mostrar na pasta o último PDF">
                    Mostrar na pasta
                  </Botao>
                ),
              },
              {
                valor: "pdfa",
                rotulo: "PDF/A",
                descricao: "Para guardar por muitos anos.",
                junto: <Ajuda nome="O que é PDF/A" frase="Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir." />,
              },
              { valor: "word", rotulo: "Word", descricao: "Para quem vai editar depois no Word." },
            ]}
          />
        </div>
      </Linha>
      <InterruptoresDaGaleria />
      <SelecionarDaGaleria />
    </section>
  );
}

function InterruptoresDaGaleria() {
  const [ligado, setLigado] = useState(true);
  const [desligado, setDesligado] = useState(false);
  return (
    <>
      <Linha titulo="Interruptor, desligado">
        <PorEstado desenhar={(e) => <div className="ap-galeria__largo"><Interruptor ligado={desligado} aoMudar={setDesligado} disabled={e.desabilitado} data-forcar={e.forcar}>Numerar as páginas</Interruptor></div>} />
      </Linha>
      <Linha titulo="Interruptor, ligado, na largura de uma janela (“Reduzir o movimento”, em Preferências)">
        <div className="ap-galeria__largo">
          <Interruptor ligado aoMudar={() => {}}>
            Reduzir o movimento
          </Interruptor>
        </div>
      </Linha>
      <Linha titulo="Interruptor, ligado">
        <PorEstado desenhar={(e) => <div className="ap-galeria__largo"><Interruptor ligado={ligado} aoMudar={setLigado} disabled={e.desabilitado} data-forcar={e.forcar}>Mostrar a Estrutura</Interruptor></div>} />
      </Linha>
    </>
  );
}

function SelecionarDaGaleria() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  return (
    <>
      <Linha titulo="Selecionar, vazio">
        <PorEstado desenhar={(e) => <Selecionar nome="Estudo de caso" marcado={a} aoMudar={setA} disabled={e.desabilitado} data-forcar={e.forcar} />} />
      </Linha>
      <Linha titulo="Selecionar, escolhido">
        <PorEstado desenhar={(e) => <Selecionar nome="Relatório de estágio" marcado={b} aoMudar={setB} disabled={e.desabilitado} data-forcar={e.forcar} />} />
      </Linha>
    </>
  );
}

function GrupoDasEtiquetas() {
  const [aberta, setAberta] = useState(false);
  return (
    <section className="ap-galeria__grupo" id="etiquetas" data-grupo="etiquetas">
      <h2>Etiqueta e marca de estado</h2>
      <Linha titulo="Etiquetas">
        <div className="ap-galeria__estados">
          {TONS_DA_ETIQUETA.map((t) => (
            <Etiqueta key={t} tom={t}>
              {t === "cinza" ? "só neste trabalho" : t === "falta" ? "faltam dados" : t.replace("pasta-", "pasta ")}
            </Etiqueta>
          ))}
        </div>
      </Linha>
      <Linha titulo="Marca de estado">
        <PorEstado
          estados={[ESTADOS[0], ESTADOS[1], ESTADOS[2], ESTADOS[3]]}
          desenhar={(e) => (
            <MarcaDeEstado aoClicar={() => setAberta(!aberta)} forcar={e.forcar}>
              Modelo mudou
            </MarcaDeEstado>
          )}
        />
      </Linha>
      <Linha titulo="Marca, aberta">
        <MarcaDeEstado aoClicar={() => {}} aberta>
          Modelo mudou
        </MarcaDeEstado>
      </Linha>
      <Linha titulo="Marca, só informa">
        <MarcaDeEstado>Obras travadas</MarcaDeEstado>
      </Linha>
    </section>
  );
}

function GrupoDasLinhasQueAbrem() {
  return (
    <section className="ap-galeria__grupo" id="linha-que-abre" data-grupo="linha-que-abre">
      <h2>A linha que abre</h2>
      <div className="cfg-cartao ap-galeria__cartao-estreito">
        <LinhaQueAbre titulo="Folha de rosto" resumo="A frase da natureza do trabalho sai sozinha">
          <p className="pc-nota">O conteúdo da seção aparece aqui, dentro do mesmo cartão.</p>
        </LinhaQueAbre>
        <LinhaQueAbre titulo="Cabeçalho" resumo="Título curto: Acolhimento em saúde mental" selo="Desligado neste trabalho">
          <p className="pc-nota">Fechada, a seção guarda o que a pessoa escreveu.</p>
        </LinhaQueAbre>
        <LinhaQueAbre titulo="Folha de aprovação" resumo="12/10/2026 · 3 membros na banca" abertaDeInicio>
          <p className="pc-nota">Aberta de início, para quem já usa a seção.</p>
        </LinhaQueAbre>
      </div>
    </section>
  );
}

function GrupoDosLigados() {
  const [ligados, setLigados] = useState({ negrito: true, italico: false, sublinhado: false, maiusculas: false });
  const alternar = (k: keyof typeof ligados) => setLigados((l) => ({ ...l, [k]: !l[k] }));
  return (
    <section className="ap-galeria__grupo" id="grupo-de-ligados" data-grupo="grupo-de-ligados">
      <h2>O grupo de ligados</h2>
      <GrupoDeLigados
        rotulo="Estilo"
        itens={[
          { nome: "Negrito", conteudo: <b>B</b>, ligado: ligados.negrito, aoAlternar: () => alternar("negrito") },
          { nome: "Itálico", conteudo: <i>I</i>, ligado: ligados.italico, aoAlternar: () => alternar("italico") },
          { nome: "Sublinhado", conteudo: <u>U</u>, ligado: ligados.sublinhado, aoAlternar: () => alternar("sublinhado") },
          { nome: "Maiúsculas", conteudo: "AA", ligado: ligados.maiusculas, aoAlternar: () => alternar("maiusculas") },
        ]}
      />
    </section>
  );
}

function GrupoDasTeclas() {
  return (
    <section className="ap-galeria__grupo" id="teclas" data-grupo="teclas">
      <h2>As teclas</h2>
      <Linha titulo="Uma tecla">
        <Tecla>Enter</Tecla>
      </Linha>
      <Linha titulo="Duas juntas">
        <Teclas dicas={[[["Shift", "Enter"], "autor na frase"]]} />
      </Linha>
      <Linha titulo="A linha de três dicas (o pé da lista do “@”)">
        <Teclas dicas={[["Enter", "inserir"], [["Shift", "Enter"], "autor na frase"], ["-@", "só o ano"]]} />
      </Linha>
      <Linha titulo="Dentro de um botão, sem o mouse e com o mouse">
        <div className="ap-galeria__estados">
          <Botao variante="comum" altura={28}>
            <Tecla>Tab</Tecla> transformar em citação
          </Botao>
          <Botao variante="comum" altura={28} data-forcar="hover">
            <Tecla>Tab</Tecla> transformar em citação
          </Botao>
        </div>
      </Linha>
    </section>
  );
}

function GrupoDosVazios() {
  return (
    <section className="ap-galeria__grupo" id="vazio" data-grupo="vazio">
      <h2>O vazio</h2>
      <div className="ap-galeria__vazios">
        <Vazio titulo="Nenhum trabalho ainda">
          <Botao variante="principal" altura={36}>
            Novo trabalho
          </Botao>
          <Botao altura={36}>Importar…</Botao>
        </Vazio>
        <Vazio titulo="Esta pasta está vazia" tamanho={64}>
          <Botao variante="principal">Novo trabalho</Botao>
        </Vazio>
        <Vazio titulo="Nenhum resultado" tamanho={64} nivel={3} />
      </div>
    </section>
  );
}

function GrupoDosIcones() {
  return (
    <section className="ap-galeria__grupo" id="icones" data-grupo="icones">
      <h2>Ícones ({NOMES_DE_ICONE.length})</h2>
      <div className="ap-galeria__icones">
        {NOMES_DE_ICONE.map((n) => (
          <div key={n} className="ap-galeria__icone">
            <Icone nome={n} />
            <span>{n}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function GaleriaDasPecas() {
  const [tema, setTema] = useState<"claro" | "escuro">(document.documentElement.getAttribute("data-tema") === "escuro" ? "escuro" : "claro");
  const trocar = (t: "claro" | "escuro") => {
    aplicarTema(t, document.documentElement);
    setTema(t);
  };
  // "Mais contraste" (R25): só na galeria, sem guardar a escolha.
  const [contraste, setContraste] = useState<"comum" | "mais">(document.documentElement.getAttribute("data-contraste") === "mais" ? "mais" : "comum");
  return (
    <main className="ap-galeria">
      <header className="ap-galeria__topo">
        <h1>Galeria das peças (R5e-1 e R5e-2)</h1>
        <EscolhaEntrePoucas
          rotulo="Tema"
          valor={tema}
          aoMudar={trocar}
          opcoes={[
            { valor: "claro", rotulo: "Claro" },
            { valor: "escuro", rotulo: "Escuro" },
          ]}
        />
        <EscolhaEntrePoucas
          rotulo="Contraste"
          valor={contraste}
          aoMudar={(c) => {
            aplicarContraste(c === "mais", document.documentElement);
            setContraste(c);
          }}
          opcoes={[
            { valor: "comum", rotulo: "Comum" },
            { valor: "mais", rotulo: "Mais contraste" },
          ]}
        />
      </header>
      <nav className="ap-galeria__indice" aria-label="Grupos de peças">
        {["icones", "botoes", "campos", "escolhas", "etiquetas", "teclas", "vazio", "menus", "janelinhas", "janelas", "avisos", "r5a"].map((g) => (
          <a key={g} href={`#${g}`} onClick={(e) => { e.preventDefault(); document.getElementById(g)?.scrollIntoView(); }}>
            {g}
          </a>
        ))}
      </nav>
      <GrupoDosIcones />
      <GrupoDosBotoes />
      <GrupoDosCampos />
      <GrupoDasEscolhas />
      <GrupoDasEtiquetas />
      <GrupoDasLinhasQueAbrem />
      <GrupoDosLigados />
      <GrupoDasTeclas />
      <GrupoDosVazios />
      <GaleriaDasPecasQueFlutuam />
    </main>
  );
}
