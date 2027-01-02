// Os controles do Editor de modelo que não são linhas do painel (R6l): "Como citar", o estilo das referências, os dados da
// instituição com a logo, a imagem de fundo e a janela de trocar o estilo. Tudo nas peças comuns (src/pecas/), em cartões como
// as Configurações do trabalho (CartaoDeLinhas). Quem escreve no modelo é o Editor (EditorDeModelo.tsx): aqui só se desenha.

import { useEffect, useId, useState, type ReactNode } from "react";
import { catalogoDoApud } from "../../citacoes/catalogo-no-programa";
import type { Imagem } from "../../documento/modelo";
import { enderecoDaImagem, escolherArquivo, ImagemRecusada, lerFichaDoArquivo, lerImagemDoArquivo, TIPOS_ACEITOS, TIPOS_DA_FICHA } from "../../editor/imagens";
import { AbelhaDaEspera } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import type { DadosDaInstituicao } from "../../modelos/tipos";
import { Botao } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import { EscolhaComDescricao, EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Janela } from "../../pecas/Janela";
import type { ComoCitar } from "../../referencias/como-citar";
import CartaoDeLinhas from "../CartaoDeLinhas";
import { EscolhaDoEstilo } from "../EscolhaDoEstilo";
import type { EstiloEscolhido } from "../estilo-da-revista";

const daOuDo = (nome: string) => (nome === "Em branco" ? "do" : "da");

/**
 * Uma linha de cartão no mesmo jeito das linhas do painel: o nome e o controle. Só a linha que o modelo muda leva o sinal (R8h,
 * o mesmo das outras linhas): "na ABNT: Universidade Y", com o que o modelo de cima diz (`naDeCima`).
 */
function LinhaDoCartao({ id, rotulo, naDeCima, nomeDeCima, children }: { id: string; rotulo: string; naDeCima?: string; nomeDeCima: string; children: ReactNode }) {
  return (
    <div className="pc-linha" data-diferente={naDeCima !== undefined ? "" : undefined} data-largo="">
      <div className="pc-rotulo-linha">
        <label htmlFor={id} className="pc-rotulo">
          {rotulo}
        </label>
        {naDeCima !== undefined && <span className="pc-fora-na-norma">{`na ${nomeDeCima}: ${naDeCima}`}</span>}
      </div>
      <div className="pc-controle">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Como citar (14b-2) e o estilo das referências (4b-6b)

/** "Como citar": o sistema e o estilo pronto, as duas regras juntas, numa escolha com um círculo para cada forma. */
export function CartaoComoCitar({ comoCitar, aoEscolher }: { comoCitar: ComoCitar; aoEscolher: (id: string) => void }) {
  return (
    <CartaoDeLinhas titulo="Como citar" className="em-cartao-solto">
      <div className="em-escolha">
        <EscolhaComDescricao<string> rotulo="Como citar" valor={comoCitar.atual} aoMudar={aoEscolher} opcoes={comoCitar.opcoes.map((o) => ({ valor: o.id, rotulo: o.rotulo }))} />
      </div>
    </CartaoDeLinhas>
  );
}

export function CartaoDoEstilo({
  nomeDoEstilo,
  proprio,
  importado,
  nomeDeCima,
  estiloDeCima,
  aoTrocar,
}: {
  nomeDoEstilo: string;
  /** O modelo escreve o estilo dele (e não segue o de cima). */
  proprio: boolean;
  /** O estilo vem de uma revista. */
  importado: boolean;
  nomeDeCima: string;
  /** O estilo do modelo de cima, para "na ABNT: ABNT" quando este modelo escreve o dele. */
  estiloDeCima?: string;
  aoTrocar: () => void;
}) {
  return (
    <>
      <CartaoDeLinhas titulo="Estilo das referências" className="em-cartao-solto">
        <div className="pc-linha">
          <div className="pc-rotulo-linha">
            <span className="pc-rotulo">{nomeDoEstilo || "nenhum"}</span>
            {proprio && <span className="pc-fora-na-norma">{`na ${nomeDeCima}: ${estiloDeCima || "outro estilo"}`}</span>}
          </div>
          <div className="pc-controle">
            <Botao altura={28} onClick={aoTrocar}>
              Trocar o estilo…
            </Botao>
          </div>
          {importado && <p className="pc-nota">Este estilo vem da revista; confira o resultado na Prévia.</p>}
          <p className="pc-nota">As mudanças abaixo valem por cima de qualquer estilo, também o de uma revista. “Como no estilo” não muda nada.</p>
        </div>
      </CartaoDeLinhas>
    </>
  );
}

// ---------------------------------------------------------------------------
// Os dados da instituição e a logo (4b-6c, decisão 5)

const CAMPOS_DA_INSTITUICAO: Array<{ campo: "instituicao" | "curso" | "cidade"; rotulo: string }> = [
  { campo: "instituicao", rotulo: "Nome da instituição" },
  { campo: "curso", rotulo: "Curso" },
  { campo: "cidade", rotulo: "Cidade" },
];

export function CartaoDaInstituicao({
  proprios,
  deCima,
  logo,
  segundaLogo,
  logoNaCapa,
  nomeDeCima,
  aoMudar,
  aoTrocarLogo,
  aoTrocarSegundaLogo,
  aoPorNaCapa,
}: {
  proprios: DadosDaInstituicao;
  deCima: DadosDaInstituicao;
  logo: Imagem | undefined;
  /** R27o-4: a que fica ao lado da primeira (a do instituto). */
  segundaLogo?: Imagem;
  logoNaCapa: boolean;
  nomeDeCima: string;
  aoMudar: (d: DadosDaInstituicao) => void;
  aoTrocarLogo: (logo: Imagem | null) => void;
  aoTrocarSegundaLogo: (logo: Imagem | null) => void;
  aoPorNaCapa: () => void;
}) {
  return (
    <>
      <p className="pc-nota">O nome, o curso e a cidade já vêm preenchidos num trabalho novo com este modelo (depois, são do trabalho). A logo sai onde o modelo pede a peça “logo”.</p>
      <CartaoDeLinhas titulo="Instituição e logo" className="em-cartao-solto">
        {CAMPOS_DA_INSTITUICAO.map(({ campo, rotulo }) => (
          <CampoDaInstituicao key={campo} campo={campo} rotulo={rotulo} valor={proprios[campo] ?? ""} deCima={deCima[campo]} nomeDeCima={nomeDeCima} aoMudar={(v) => aoMudar({ ...proprios, [campo]: v })} />
        ))}
        <ImagemDoModeloNoEditor rotulo="Logo" alt="A logo do modelo" imagem={logo} propria={!!proprios.logo} tirar="Tirar a logo" tipos={TIPOS_ACEITOS} ler={lerImagemDoArquivo} aoTrocar={aoTrocarLogo} nomeDeCima={nomeDeCima} deCima={deCima.logo} />
        {(logo || segundaLogo) && (
          <ImagemDoModeloNoEditor rotulo="Segunda logo" alt="A segunda logo do modelo" imagem={segundaLogo} propria={!!proprios.segundaLogo} tirar="Tirar a segunda logo" tipos={TIPOS_ACEITOS} ler={lerImagemDoArquivo} aoTrocar={aoTrocarSegundaLogo} nomeDeCima={nomeDeCima} deCima={deCima.segundaLogo} />
        )}
        {logo && !logoNaCapa && (
          <div className="pc-linha">
            <p className="pc-nota em-sem-margem">A capa deste modelo ainda não tem a logo.</p>
            <Botao variante="quieto" altura={24} onClick={aoPorNaCapa}>
              Pôr a logo no Topo da capa
            </Botao>
          </div>
        )}
      </CartaoDeLinhas>
    </>
  );
}

/** Um campo que escreve ao sair dele ou com Enter; vazio, segue o modelo de cima. Esc desfaz. */
function CampoDaInstituicao({ campo, rotulo, valor, deCima, nomeDeCima, aoMudar }: { campo: string; rotulo: string; valor: string; deCima?: string; nomeDeCima: string; aoMudar: (v: string) => void }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => setRascunho(valor), [valor]);
  const id = `em-instituicao-${campo}`;
  return (
    <LinhaDoCartao id={id} rotulo={rotulo} naDeCima={valor && valor !== deCima ? (deCima ?? "vazio") : undefined} nomeDeCima={nomeDeCima}>
      <CampoDeTexto
        id={id}
        rotulo={rotulo}
        value={rascunho}
        quebra
        placeholder={deCima ?? "vazio: o trabalho preenche"}
        onChange={setRascunho}
        onBlur={() => rascunho.trim() !== valor && aoMudar(rascunho.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            e.stopPropagation();
            setRascunho(valor);
          }
        }}
      />
    </LinhaDoCartao>
  );
}

/** Uma imagem que o modelo guarda inteira (a logo; desde a 3n-1a, a imagem de fundo): escolher, trocar e tirar. */
export function ImagemDoModeloNoEditor({
  rotulo,
  alt,
  imagem,
  propria,
  tirar,
  tipos,
  ler,
  aoTrocar,
  nomeDeCima,
  deCima,
}: {
  rotulo: string;
  alt: string;
  imagem: Imagem | undefined;
  /** A imagem é deste modelo (e não do de cima): só então ela pode ser tirada aqui. */
  propria: boolean;
  tirar: string;
  tipos: string;
  ler: (arquivo: File) => Promise<Imagem>;
  aoTrocar: (imagem: Imagem | null) => void;
  nomeDeCima: string;
  /** A imagem que o modelo de cima tem (para "na ABNT: nenhuma" quando este modelo escreve a dele). */
  deCima?: Imagem;
}) {
  const id = useId();
  const [lendo, setLendo] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  // Espera pequena (0d-6): ler e reduzir uma foto grande pode demorar.
  const esperaDaImagem = useEspera(lendo);
  const escolher = async () => {
    setProblema(null);
    try {
      const nova = await escolherArquivo(tipos, ler, () => setLendo(true));
      if (nova) aoTrocar(nova);
    } catch (e) {
      setProblema(e instanceof ImagemRecusada ? e.message : "Não consegui usar essa imagem. Tente outro arquivo.");
    } finally {
      setLendo(false);
    }
  };
  const ocupado = lendo || esperaDaImagem.visivel;
  const botao = (texto: string) => (
    <Botao id={id} altura={28} disabled={ocupado} onClick={() => void escolher()}>
      {ocupado ? (
        <>
          {esperaDaImagem.visivel && <AbelhaDaEspera pronto={esperaDaImagem.pronto} aoTerminar={esperaDaImagem.terminou} />}
          Lendo a imagem{esperaDaImagem.visivel ? "" : "…"}
        </>
      ) : (
        texto
      )}
    </Botao>
  );
  return (
    <LinhaDoCartao id={id} rotulo={rotulo} naDeCima={propria ? (deCima ? "outra imagem" : "nenhuma") : undefined} nomeDeCima={nomeDeCima}>
      {imagem ? (
        <div className="em-logo">
          {/* Um PDF (a imagem de fundo pode ser um) não tem miniatura: vai o nome do arquivo. */}
          {imagem.formato === "pdf" ? <span className="em-logo-pdf">{imagem.nome ?? "PDF"}</span> : <img src={enderecoDaImagem(imagem)} alt={alt} />}
          <div className="em-logo-botoes">
            {botao("Trocar a imagem…")}
            {propria && (
              <Botao variante="quieto" altura={28} onClick={() => aoTrocar(null)}>
                {tirar}
              </Botao>
            )}
          </div>
        </div>
      ) : (
        botao("Escolher a imagem…")
      )}
      {problema && (
        <p className="pc-erro" role="alert">
          {problema}
        </p>
      )}
    </LinhaDoCartao>
  );
}

/** O fundo da página (3n-4b): a imagem; onde ela sai e o tamanho são as duas linhas do painel, logo abaixo. */
export function CartaoDoFundo({ imagem, propria, nomeDeCima, deCima, aoTrocar }: { imagem: Imagem | undefined; propria: boolean; nomeDeCima: string; deCima?: Imagem; aoTrocar: (imagem: Imagem | null) => void }) {
  return (
    <>
      <p className="pc-nota">O papel timbrado ou a moldura: a imagem fica atrás do texto, e o modelo diz em que páginas ela sai.</p>
      <CartaoDeLinhas className="em-cartao-solto">
        <ImagemDoModeloNoEditor rotulo="Imagem de fundo" alt="A imagem de fundo do modelo" imagem={imagem} propria={propria} tirar="Tirar a imagem de fundo" tipos={TIPOS_DA_FICHA} ler={lerFichaDoArquivo} aoTrocar={aoTrocar} nomeDeCima={nomeDeCima} deCima={deCima} />
      </CartaoDeLinhas>
    </>
  );
}

// ---------------------------------------------------------------------------
// Trocar o estilo das referências (4b-6b)

/** "Trocar o estilo…": o do modelo de cima, ou o de uma revista (a mesma busca do "Novo modelo…"). */
export function JanelaDoEstilo({
  nomeDeCima,
  temProprio,
  aoTrocar,
  aoCancelar,
}: {
  nomeDeCima: string;
  temProprio: boolean;
  aoTrocar: (e: EstiloEscolhido | null) => void;
  aoCancelar: () => void;
}) {
  const [daRevista, setDaRevista] = useState(true);
  const [escolhido, setEscolhido] = useState<EstiloEscolhido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const confirmar = () => {
    if (daRevista && !escolhido) return setErro("Escolha o estilo da revista: procure pelo nome dela ou importe o arquivo .csl que ela mandou.");
    try {
      aoTrocar(daRevista ? escolhido : null);
    } catch (e) {
      setErro((e as Error).message);
    }
  };
  return (
    <Janela
      titulo="Trocar o estilo das referências"
      aoFechar={aoCancelar}
      largura={560}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" onClick={confirmar}>
            Usar este estilo
          </Botao>
        </>
      }
    >
      <div className="em-janela-do-estilo">
        <p className="em-apoio">O estilo monta a lista de referências (e, num estilo de revista, também a chamada no texto). As mudanças por cima do estilo continuam valendo.</p>
        <EscolhaEntrePoucas<"modelo" | "revista">
          rotulo="Estilo das referências"
          valor={daRevista ? "revista" : "modelo"}
          aoMudar={(v) => {
            setDaRevista(v === "revista");
            setErro(null);
          }}
          opcoes={[
            { valor: "modelo", rotulo: `O ${daOuDo(nomeDeCima)} ${nomeDeCima}${temProprio ? "" : " (o de agora)"}` },
            { valor: "revista", rotulo: "O de uma revista" },
          ]}
        />
        {daRevista && <EscolhaDoEstilo escolhido={escolhido} aoEscolher={setEscolhido} abrirCatalogo={catalogoDoApud} />}
        {erro && (
          <p className="em-erro" role="alert">
            {erro}
          </p>
        )}
      </div>
    </Janela>
  );
}
