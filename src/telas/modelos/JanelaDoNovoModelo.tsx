// A janela "Novo modelo…" (R11a): de volta por decisão do Francisco (21/12/2026), que substitui a de 14/12 (R3e, "Novo
// modelo abre o Editor de modelo, e não uma janelinha de nome"). O comportamento é o da janela de antes da R6h (partes
// 4b-1, 4b-4 e 14b-2: o nome, a base e a forma de citar), com as peças de hoje e sem a frase de explicação (M-65).
//
// De cima para baixo: o nome (com o erro embaixo), "Vem de" (as bases, uma embaixo da outra) e "Como citar" (as formas da
// base e "O de uma revista", que abre a busca de estilos). O corpo rola; os botões ficam sempre à vista.

import { useId, useRef, useState } from "react";
import { catalogoDoApud } from "../../citacoes/catalogo-no-programa";
import type { CatalogoDoZotero } from "../../citacoes/catalogo";
import { estilosEmbutidos } from "../../modelos/embutidos";
import { nomeParaAPessoa } from "../../modelos/galeria";
import type { Modelo, ModeloResolvido } from "../../modelos/tipos";
import { Botao } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import { EscolhaComDescricao } from "../../pecas/Escolha";
import { Janela } from "../../pecas/Janela";
import { EscolhaDoEstilo } from "../EscolhaDoEstilo";
import type { EstiloEscolhido } from "../estilo-da-revista";
import { DA_REVISTA, ehEmBranco, formaNaBaseNova, formasDaBase, modeloNovo } from "./novo-modelo";

interface Props {
  /** As bases, na ordem (basesDoNovoModelo). */
  bases: ModeloResolvido[];
  /** A base marcada ao abrir: a ABNT pelo botão; o modelo do Apud de onde a janela foi aberta. */
  baseInicial: ModeloResolvido;
  /** O nome vazio ou repetido (problemaDoNome). */
  problema: (nome: string) => string | undefined;
  /** Grava o modelo; com `editar`, o Editor de modelo abre nele. Um erro fica escrito na janela, que continua aberta. */
  aoCriar: (modelo: Modelo, editar: boolean) => Promise<void>;
  aoCancelar: () => void;
  /** De onde vem o catálogo de estilos (os testes põem o deles). */
  abrirCatalogo?: () => Promise<CatalogoDoZotero>;
}
/** O que "O de uma revista" acrescenta à janela, em px: ela já nasce com lugar para isso, e o alto não se mexe (R18b). */
const ALTURA_DA_REVISTA = 122;

export function JanelaDoNovoModelo({ bases, baseInicial, problema, aoCriar, aoCancelar, abrirCatalogo = catalogoDoApud }: Props) {
  const idDoNome = useId();
  const idDoErroDoNome = useId();
  const [nome, setNome] = useState("");
  const [base, setBase] = useState(baseInicial);
  // A forma que a pessoa escolheu (no Em branco, vale sempre a da revista, sem perder a escolha de antes).
  const [forma, setForma] = useState(() => formasDaBase(baseInicial).padrao);
  const [escolhido, setEscolhido] = useState<EstiloEscolhido | null>(null);
  const [erroDoNome, setErroDoNome] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);
  const erroRef = useRef<HTMLParagraphElement>(null);

  const emBranco = ehEmBranco(base);
  const { formas } = formasDaBase(base);
  const formaAtual = emBranco ? DA_REVISTA : forma;
  const daRevista = formaAtual === DA_REVISTA;

  const mostrarErro = (texto: string) => {
    setErro(texto);
    // O erro fica no fim do corpo, que pode estar rolado: ele vem à vista.
    window.setTimeout(() => erroRef.current?.scrollIntoView?.({ block: "nearest" }));
  };

  const criar = async (editar: boolean) => {
    if (fazendo) return;
    const p = problema(nome) ?? (nome.trim() ? undefined : "Escreva um nome.");
    if (p) {
      setErroDoNome(p);
      document.getElementById(idDoNome)?.focus();
      return;
    }
    const novo = modeloNovo(nome, base, formaAtual, escolhido, estilosEmbutidos());
    if (typeof novo === "string") return mostrarErro(novo);
    setErro(null);
    setFazendo(true);
    try {
      await aoCriar(novo, editar);
    } catch (e) {
      mostrarErro(e instanceof Error ? e.message : String(e));
      setFazendo(false);
    }
  };

  const trocarBase = (id: string) => {
    const b = bases.find((x) => x.identificacao.id === id);
    if (!b) return;
    setBase(b);
    setErro(null);
    if (!ehEmBranco(b)) setForma((f) => formaNaBaseNova(f, b));
  };

  return (
    <Janela
      titulo="Novo modelo"
      aoFechar={aoCancelar}
      largura={520}
      vaiCrescer={ALTURA_DA_REVISTA}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} disabled={fazendo} onClick={() => void criar(false)}>
            Só criar
          </Botao>
          <Botao altura={36} variante="principal" disabled={fazendo} onClick={() => void criar(true)}>
            Criar e editar
          </Botao>
        </>
      }
    >
      <form
        className="tm-novo"
        onSubmit={(e) => {
          e.preventDefault();
          // O Enter no nome cria e abre o Editor; na busca de estilos, só procura.
          if (document.activeElement?.id === idDoNome) void criar(true);
        }}
      >
        <div className="tm-novo__bloco">
          <label className="tm-novo__rotulo" htmlFor={idDoNome}>
            Nome do modelo
          </label>
          <CampoDeTexto
            id={idDoNome}
            rotulo="Nome do modelo"
            value={nome}
            data-foco-inicial
            autoComplete="off"
            aria-invalid={erroDoNome ? true : undefined}
            aria-describedby={erroDoNome ? idDoErroDoNome : undefined}
            onChange={(v) => {
              setNome(v);
              setErroDoNome(null);
            }}
          />
          {erroDoNome ? (
            <p id={idDoErroDoNome} className="tm-novo__erro" role="alert">
              {erroDoNome}
            </p>
          ) : null}
        </div>

        <div className="tm-novo__bloco">
          <span className="tm-novo__rotulo" aria-hidden="true">
            Vem de
          </span>
          <EscolhaComDescricao<string>
            rotulo="Vem de"
            valor={base.identificacao.id}
            aoMudar={trocarBase}
            opcoes={bases.map((b) => ({ valor: b.identificacao.id, rotulo: nomeParaAPessoa(b.identificacao), ...(ehEmBranco(b) ? { descricao: "sem estilo das referências" } : {}) }))}
          />
        </div>

        <div className="tm-novo__bloco">
          <span className="tm-novo__rotulo" aria-hidden="true">
            Como citar
          </span>
          <EscolhaComDescricao<string>
            rotulo="Como citar"
            valor={formaAtual}
            aoMudar={(f) => {
              setForma(f);
              setErro(null);
            }}
            opcoes={formas.map((f) => ({ valor: f.id, rotulo: f.rotulo }))}
          />
          {daRevista ? (
            <EscolhaDoEstilo
              escolhido={escolhido}
              aoEscolher={(e) => {
                setEscolhido(e);
                setErro(null);
              }}
              abrirCatalogo={abrirCatalogo}
            />
          ) : null}
        </div>

        {erro ? (
          <p ref={erroRef} className="tm-novo__erro" role="alert">
            {erro}
          </p>
        ) : null}
      </form>
    </Janela>
  );
}
