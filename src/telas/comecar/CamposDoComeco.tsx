// Os campos de quem começa um trabalho (R6g): o título, o tipo (só no Novo trabalho), os autores, o modelo e o idioma. É o
// mesmo formulário da janela "Novo trabalho" e da janela "Importar": uma coluna, todos os campos com caixa, os rótulos em
// cima. Só o título é obrigatório (R3e); o erro aparece embaixo do campo.

import { useEffect, useRef, type ReactNode } from "react";
import type { ItemDoMenu } from "../../pecas/Menu";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import type { TipoDeTrabalho } from "../../documento/modelo";
import { IDIOMAS_DO_APUD, idiomaDoApud } from "../../modelos/idiomas";
import { modelosDoApud } from "../../modelos/embutidos";
import { nomeDoTipo, TIPOS_DE_TRABALHO_DESCRITOS } from "../../documento/tipos-de-trabalho";
import type { ModeloResolvido } from "../../modelos/tipos";
import { useModelos } from "../modelos-disponiveis";
import { CampoDoAutor } from "./CampoDoAutor";
import type { Armazem } from "./lembrancas";
import { SeletorComLista } from "./SeletorComLista";

/** O que a pessoa preenche. */
export interface RespostasDoComeco {
  titulo: string;
  tipo: TipoDeTrabalho;
  /** Um por campo; um campo vazio não vira autor. */
  autores: string[];
  idioma: string;
}

/** O nome do tipo no Novo trabalho: o que não tem tipo é "Página em branco" (R3e). */
export const nomeDoTipoNoComeco = (tipo: TipoDeTrabalho) => (tipo === "semTipo" ? "Página em branco" : nomeDoTipo(tipo));

const ERRO_DO_TITULO = "Escreva o título do trabalho.";
export const problemaDoTitulo = (titulo: string) => (titulo.trim() ? undefined : ERRO_DO_TITULO);

interface Props {
  respostas: RespostasDoComeco;
  aoMudar: (r: RespostasDoComeco) => void;
  modelo: ModeloResolvido;
  aoMudarModelo: (m: ModeloResolvido) => void;
  /** Sem isto, o campo do tipo não aparece (a janela Importar não pergunta o tipo). */
  comTipo?: boolean;
  /** A lista de tipos abre junto com a janela (R21, "Outros tipos"). */
  escolherTipo?: boolean;
  /** O erro do título (aparece depois da primeira tentativa de criar). */
  erroDoTitulo?: string;
  /** Enter num campo de texto cria; a janela cuida disso no `onSubmit` do formulário que envolve os campos. */
  aoConfirmar: () => void;
  /** Onde os nomes sugeridos ficam (os testes trocam). */
  armazem?: Armazem | null;
}

/** Os modelos que a lista oferece: os do Apud (as normas e depois o Em branco) e os da pessoa; o que já estava escolhido sempre aparece. */
export function itensDeModelo(escolhido: ModeloResolvido, doApud: ModeloResolvido[], daPessoa: ModeloResolvido[], escolher: (m: ModeloResolvido) => void): ItemDoMenu[] {
  const ordenadosDoApud = [...doApud.filter((m) => m.identificacao.herdaDe), ...doApud.filter((m) => !m.identificacao.herdaDe)];
  const aparece = [...ordenadosDoApud, ...daPessoa].some((m) => m.identificacao.id === escolhido.identificacao.id);
  const linha = (m: ModeloResolvido): ItemDoMenu => ({ tipo: "item", id: `m-${m.identificacao.id}`, rotulo: m.identificacao.nome, dicaSeCortado: true, marcado: m.identificacao.id === escolhido.identificacao.id, aoEscolher: () => escolher(m) });
  return [
    ...(aparece ? [] : [linha(escolhido)]),
    ...(ordenadosDoApud.length ? [{ tipo: "grupo" as const, id: "g-apud", rotulo: "Do Apud" }, ...ordenadosDoApud.map(linha)] : []),
    ...(daPessoa.length ? [{ tipo: "grupo" as const, id: "g-pessoa", rotulo: "Seus modelos" }, ...daPessoa.map(linha)] : []),
  ];
}

function Linha({ rotulo, para, children }: { rotulo: string; para: string; children: ReactNode }) {
  return (
    <div className="cm-campo">
      <label className="cm-campo__rotulo" htmlFor={para}>
        {rotulo}
      </label>
      {children}
    </div>
  );
}

export function CamposDoComeco({ respostas, aoMudar, modelo, aoMudarModelo, comTipo, escolherTipo, erroDoTitulo, aoConfirmar, armazem }: Props) {
  const modelos = useModelos();
  // Os do Apud vêm no programa: aparecem já, antes de a pasta dos modelos ser lida.
  const doApud = modelos?.doApud ?? modelosDoApud();
  const daPessoa = (modelos?.daPessoa ?? []).flatMap((m) => (m.resolvido ? [m.resolvido] : []));

  const autores = respostas.autores.length ? respostas.autores : [""];
  const mudarAutor = (i: number, valor: string) => aoMudar({ ...respostas, autores: autores.map((a, j) => (j === i ? valor : a)) });
  const tirarAutor = (i: number) => aoMudar({ ...respostas, autores: autores.length === 1 ? [""] : autores.filter((_, j) => j !== i) });

  // "+ Autor" põe o cursor no campo novo.
  const focarOUltimo = useRef(false);
  const campos = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focarOUltimo.current) return;
    focarOUltimo.current = false;
    const todos = campos.current?.querySelectorAll<HTMLInputElement>("input[data-autor]");
    todos?.[todos.length - 1]?.focus();
  }, [autores.length]);

  return (
    <div className="cm-campos" ref={campos}>
      <Linha rotulo="Título" para="cm-titulo">
        <CampoDeTexto
          id="cm-titulo"
          rotulo="Título do trabalho"
          value={respostas.titulo}
          autoComplete="off"
          aria-invalid={erroDoTitulo ? true : undefined}
          aria-describedby={erroDoTitulo ? "cm-erro-do-titulo" : undefined}
          onChange={(titulo) => aoMudar({ ...respostas, titulo })}
        />
        {erroDoTitulo ? (
          <p id="cm-erro-do-titulo" className="cm-campo__erro" role="alert">
            {erroDoTitulo}
          </p>
        ) : null}
      </Linha>

      {comTipo ? (
        <Linha rotulo="Tipo" para="cm-tipo">
          <SeletorComLista
            id="cm-tipo"
            rotulo="Tipo do trabalho"
            abrirDeInicio={escolherTipo}
            valor={nomeDoTipoNoComeco(respostas.tipo)}
            aoConfirmar={aoConfirmar}
            itens={TIPOS_DE_TRABALHO_DESCRITOS.map<ItemDoMenu>((t) => ({
              tipo: "item",
              id: `t-${t.tipo}`,
              rotulo: nomeDoTipoNoComeco(t.tipo),
              marcado: t.tipo === respostas.tipo,
              aoEscolher: () => aoMudar({ ...respostas, tipo: t.tipo }),
            }))}
          />
        </Linha>
      ) : null}

      <fieldset className="cm-autores">
        <legend className="cm-campo__rotulo">{autores.length > 1 ? "Autores" : "Autor"}</legend>
        {autores.map((a, i) => (
          <div key={i} className="cm-autor">
            <CampoDoAutor numero={i + 1} value={a} outros={autores.filter((_, j) => j !== i)} aoMudar={(v) => mudarAutor(i, v)} armazem={armazem} />
            <BotaoDeIcone nome={`Tirar o autor ${i + 1}`} icone="fechar" altura={28} perigoso disabled={autores.length === 1 && !a} onClick={() => tirarAutor(i)} />
          </div>
        ))}
        <div className="cm-autores__mais">
          <Botao
            variante="quieto"
            altura={28}
            icone="novo"
            onClick={() => {
              focarOUltimo.current = true;
              aoMudar({ ...respostas, autores: [...autores, ""] });
            }}
          >
            Autor
          </Botao>
        </div>
      </fieldset>

      <div className="cm-par">
        <Linha rotulo="Modelo" para="cm-modelo">
          <SeletorComLista id="cm-modelo" rotulo="Modelo do trabalho" valor={modelo.identificacao.nome} aoConfirmar={aoConfirmar} itens={itensDeModelo(modelo, doApud, daPessoa, aoMudarModelo)} />
        </Linha>
        <Linha rotulo="Idioma" para="cm-idioma">
          <SeletorComLista
            id="cm-idioma"
            rotulo="Idioma do trabalho"
            valor={idiomaDoApud(respostas.idioma).nome}
            aoConfirmar={aoConfirmar}
            itens={IDIOMAS_DO_APUD.map<ItemDoMenu>((i) => ({ tipo: "item", id: `i-${i.codigo}`, rotulo: i.nome, marcado: i.codigo === idiomaDoApud(respostas.idioma).codigo, aoEscolher: () => aoMudar({ ...respostas, idioma: i.codigo }) }))}
          />
        </Linha>
      </div>
    </div>
  );
}
