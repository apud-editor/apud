// O menu do rótulo de um teorema, de uma definição… (R27c): o tipo, o nome, o número e "Tirar o destaque". "Outro nome…" abre uma
// janelinha com um campo só. O que cada ação muda no texto é enunciado.ts.

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { MAXIMO_DO_OUTRO_NOME, NOMES_DOS_ENUNCIADOS, outroNomeValido } from "../documento/enunciados";
import type { Enunciado, EspecieDeEnunciado } from "../documento/modelo";
import { enunciadoComNumero } from "../modelos/enunciados";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Janelinha } from "../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { comOuSemNumero, comoFicou, ehRotulo, irParaONome, mudarOTipo, tirarODestaque, tirarONome } from "./enunciado";
import { formaNoEditor } from "./enunciado-no-texto";
import type { ControleDaBarra } from "./extensoes";
import { despacharComoPasso } from "./historico-unico";
import type { TitulosDoTrabalho } from "./titulos";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";

type Tipo = Pick<Enunciado, "especie" | "outro" | "comNumero">;

/** Os nomes que a pessoa já deu a outros enunciados deste trabalho ("Conjectura"), na ordem em que aparecem. */
function outrosNomes(editor: Editor): string[] {
  const nomes = new Set<string>();
  editor.state.doc.forEach((no) => {
    if (ehRotulo(no) && no.attrs.especie === "outro" && no.attrs.outro) nomes.add(String(no.attrs.outro));
  });
  return [...nomes];
}

export default function MenuDoEnunciado({ controle, editor, titulos }: { controle: ControleDaBarra; editor: Editor; titulos: TitulosDoTrabalho }) {
  const [aberto, setAberto] = useState<{ pos: number; botao: HTMLElement } | null>(null);
  const [outro, setOutro] = useState<{ pos: number; botao: HTMLElement; nome: string } | null>(null);
  useEffect(() => {
    controle.aoClicarNoEnunciado = (pos, botao) => setAberto((a) => (a?.botao === botao ? null : { pos, botao }));
    return () => {
      controle.aoClicarNoEnunciado = null;
    };
  }, [controle]);

  /** Faz a mudança num passo só do Ctrl+Z e devolve o cursor ao texto. */
  const fazer = (que: (pos: number) => ReturnType<typeof tirarONome>, pos: number) => {
    const tr = ehRotulo(editor.state.doc.nodeAt(pos)) ? que(pos) : null;
    if (tr) despacharComoPasso(editor.view, tr);
    editor.view.focus();
  };

  if (outro)
    return (
      <OutroNome
        inicial={outro.nome}
        ancora={outro.botao}
        aoFechar={() => {
          setOutro(null);
          editor.view.focus();
        }}
        aoSalvar={(nome) => {
          setOutro(null);
          fazer((pos) => comoFicou(mudarOTipo(editor.state.tr, pos, { especie: "outro", outro: nome })), outro.pos);
        }}
      />
    );

  const no = aberto && editor.state.doc.nodeAt(aberto.pos);
  if (!aberto || !ehRotulo(no)) return null;
  const { pos, botao } = aberto;
  const tipo = no!.attrs as Tipo;
  const forma = formaNoEditor(titulos);
  const comNumero = !!forma && enunciadoComNumero(tipo, forma);
  const linhaDoTipo = (id: string, rotulo: string, marcado: boolean, novo: { especie: EspecieDeEnunciado; outro?: string }): ItemDoMenu => ({
    tipo: "item",
    id,
    rotulo,
    marcado,
    aoEscolher: () => fazer((p) => (marcado ? null : comoFicou(mudarOTipo(editor.state.tr, p, novo))), pos),
  });
  const itens: ItemDoMenu[] = [
    { tipo: "grupo", id: "grupo-tipo", rotulo: "Tipo" },
    ...(Object.keys(NOMES_DOS_ENUNCIADOS) as (keyof typeof NOMES_DOS_ENUNCIADOS)[]).map((e) => linhaDoTipo(e, NOMES_DOS_ENUNCIADOS[e], tipo.especie === e, { especie: e })),
    ...outrosNomes(editor).map((nome) => linhaDoTipo(`outro-${nome}`, nome, tipo.especie === "outro" && tipo.outro === nome, { especie: "outro", outro: nome })),
    { tipo: "item", id: "outro", rotulo: "Outro nome…", aoEscolher: () => setOutro({ pos, botao, nome: tipo.especie === "outro" ? (tipo.outro ?? "") : "" }) },
    { tipo: "separador", id: "s1" },
    { tipo: "item", id: "nome", rotulo: no!.content.size ? "Mudar o nome" : "Dar um nome", aoEscolher: () => fazer((p) => irParaONome(editor.state, p), pos) },
    ...(no!.content.size ? [{ tipo: "item" as const, id: "tirar-o-nome", rotulo: "Tirar o nome", aoEscolher: () => fazer((p) => tirarONome(editor.state, p), pos) }] : []),
    {
      tipo: "item",
      id: "com-numero",
      rotulo: "Com número",
      marcado: comNumero,
      chave: true,
      // Volta ao que o modelo diz do tipo quando é isso que a pessoa quer: assim, mudar o modelo continua valendo para ele.
      aoEscolher: () => fazer((p) => comOuSemNumero(editor.state, p, forma && forma.semNumero.has(tipo.especie) === comNumero ? null : !comNumero), pos),
    },
    { tipo: "separador", id: "s2" },
    { tipo: "item", id: "tirar", rotulo: "Tirar o destaque", aoEscolher: () => fazer((p) => tirarODestaque(editor.state, p), pos) },
  ];
  return <Menu rotulo="Teorema, definição…" itens={itens} ancora={{ current: botao }} aoFechar={() => setAberto(null)} devolverFoco={{ current: editor.view.dom as HTMLElement }} />;
}

/** "Outro nome…": como o tipo se chama ("Conjectura"). Enter salva, Esc fecha. */
function OutroNome({ inicial, ancora, aoSalvar, aoFechar }: { inicial: string; ancora: HTMLElement; aoSalvar: (nome: string) => void; aoFechar: () => void }) {
  const [nome, setNome] = useState(inicial);
  const lugar = useRef(ancora);
  const valido = outroNomeValido(nome);
  useUmaJanelinhaPorVez(aoFechar);
  return (
    <Janelinha nome="Outro nome" titulo="Outro nome" ancora={lugar} largura={280} aoFechar={aoFechar}>
      <form
        className="jx-corpo"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (valido) aoSalvar(valido);
        }}
      >
        <CampoDeTexto id="outro-nome-do-enunciado" rotulo="Outro nome" value={nome} placeholder="Conjectura" maxLength={MAXIMO_DO_OUTRO_NOME} onChange={setNome} />
        <div className="jx-acoes">
          <span />
          <span className="jx-acoes__fim">
            <Botao altura={28} onClick={aoFechar}>
              Cancelar
            </Botao>
            <Botao variante="principal" altura={28} type="submit" disabled={!valido}>
              Salvar
            </Botao>
          </span>
        </div>
      </form>
    </Janelinha>
  );
}
