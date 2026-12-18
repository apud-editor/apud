// Os campos de valor da barra de ferramentas (R6k, M-36 e M-37): a letra, o tamanho, a entrelinha e o alinhamento do bloco
// do cursor. Cada um é um campo com lista (a peça `CampoComLista`) e o `Menu`: clicar no campo abre o menu junto, com
// "Todos os iguais · Só este" no alto; o tamanho e a entrelinha também se escrevem à mão (Enter confirma). A conta de
// onde cada campo escreve e o que ele lista é de `editor/campos-da-barra.ts`; aqui só se desenha e se escreve.
//
// Depois de cada mudança, o aviso diz por extenso o que foi feito, com "Desfazer". O valor que a pessoa mudou aparece em
// `destaque` e em negrito (M-38; a barra de baixo e o ⚙ leem a mesma conta).

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { avisar } from "../../pecas/Aviso";
import { BotaoDeIcone } from "../../pecas/Botao";
import { CampoComLista } from "../../pecas/Campo";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { NomeDeIcone } from "../../pecas/funcoes";
import type { MudarTodos } from "../../editor/Ajustes";
import { escopoInicial, escritaDoCampo, fraseDoAviso, type CampoDoBloco, type Escopo } from "../../editor/campos-da-barra";
import { escreverSoEsteNoBloco } from "../../editor/escrever-na-barra";
import { desfazerOPasso, FRASE_DO_DESFAZER_RECUSADO } from "../../editor/historico-unico";
import type { BlocoAjustavel } from "../../editor/janelinha";
import type { TitulosDoTrabalho } from "../../editor/titulos";
import { lerAEntrelinha, lerOTamanho } from "../../editor/valores-comuns";
import { ATALHO_DOS_AJUSTES } from "../atalhos";

interface PropsDoUso {
  campo: CampoDoBloco;
  bloco: BlocoAjustavel | null;
  editor: EditorTipTap;
  titulos: TitulosDoTrabalho;
  aoMudarTodos?: MudarTodos;
  /** Dentro do Editor de modelo não há "só este": tudo muda o modelo. */
  emModelo?: boolean;
}

/** O que os campos têm em comum: o escopo do menu, a escrita e o aviso. */
function useEscreverNaBarra({ campo, bloco, editor, titulos, aoMudarTodos, emModelo }: PropsDoUso) {
  const [aberta, setAberta] = useState(false);
  const [escopo, setEscopo] = useState<Escopo>("todos");
  // O bloco do cursor mudou (ou o campo deixou de valer): o menu se fecha.
  useEffect(() => {
    if (campo.apagado) setAberta(false);
  }, [campo.apagado]);

  const soEste = campo.alcance.soEste && !emModelo;
  const abrir = () => {
    if (campo.apagado) return;
    setEscopo(soEste ? escopoInicial(campo) : "todos");
    setAberta(true);
  };

  /** Escreve `escrito` no escopo e conta o que foi feito. Devolve o erro, se houve. */
  const escrever = (escrito: string, em: Escopo = escopo): string | null => {
    const modelo = titulos.modelo;
    if (!modelo || !bloco) return "Coloque o cursor num bloco.";
    const escopoUsado: Escopo = soEste ? em : "todos";
    const { elemento, escrita } = escritaDoCampo(modelo, campo, escopoUsado, escrito);
    // O "Desfazer" do aviso desfaz esta mudança, e só ela (R6k-2): se a pessoa já fez outra coisa depois, ele avisa e não
    // desfaz a outra. Depois dele, o Ctrl+Z não desfaz a mesma mudança de novo.
    let desfazer: () => boolean;
    if (escopoUsado === "este") {
      const r = escreverSoEsteNoBloco(editor, modelo, bloco, escrita);
      if (!r.ok) return r.erro;
      desfazer = r.desfazer;
    } else {
      if (!aoMudarTodos) return "Aqui não dá para mudar “todos os iguais”.";
      const r = aoMudarTodos(elemento, escrita);
      if (!r.ok) return r.erro;
      const marca = r.marca;
      // Sem histórico (o editor ainda não estava pronto), não há passo para desfazer.
      desfazer = () => marca !== undefined && marca !== null && !editor.isDestroyed && desfazerOPasso(editor.view, marca);
    }
    const aoDesfazer = () => {
      if (!desfazer()) avisar({ texto: FRASE_DO_DESFAZER_RECUSADO });
    };
    avisar({ texto: fraseDoAviso(campo, bloco, escopoUsado, escrito), acoes: [{ rotulo: "Desfazer", aoClicar: aoDesfazer }] });
    return null;
  };

  /** Escreve e, se a conta não aceitar, avisa com a frase curta (o campo fica com o valor de antes). */
  const escreverOuAvisar = (escrito: string, em?: Escopo) => {
    const erro = escrever(escrito, em);
    if (erro) avisar({ texto: erro });
    return erro === null;
  };

  const itens = (): ItemDoMenu[] =>
    campo.opcoes.map((o) => ({
      tipo: "item",
      id: o.escrito,
      rotulo: o.rotulo,
      ...(o.icone ? { icone: o.icone } : {}),
      // O nome da norma ao lado do valor que ela pede ("1,5 ABNT").
      ...(o.norma ? { atalho: o.norma } : {}),
      marcado: o.ativa,
      aoEscolher: () => void escreverOuAvisar(o.escrito),
    }));

  const menu = (ancora: React.RefObject<HTMLElement | null>, papel: "lista" | "menu", id?: string): ReactNode => (
    <Menu
      rotulo={campo.rotulo}
      papel={papel}
      id={id}
      ancora={ancora}
      largura={232}
      aoFechar={() => setAberta(false)}
      devolverFoco={{ current: editor.view.dom as HTMLElement }}
      escopo={{
        valor: escopo,
        aoMudar: setEscopo,
        ...(campo.alcance.todos === "trabalho" ? { rotuloDeTodos: campo.id === "tamanho" ? "Todos os parágrafos" : "O trabalho todo" } : {}),
        soTodos: !soEste,
      }}
      itens={itens()}
    />
  );

  /** A dica do campo: o valor, o que a norma pede (quando mudou) e, apagado, por que não vale. */
  const dica = (): string => {
    if (campo.apagado) return campo.porque ?? campo.rotulo;
    const partes = [`${campo.rotulo}: ${campo.valor}`];
    if (campo.diferenca) partes.push(`na ${campo.diferenca.norma}: ${campo.diferenca.daNorma}`);
    if (campo.diferenca?.soEste) partes.push("só neste bloco");
    return `${partes.join(" · ")}. Abre as opções (${ATALHO_DOS_AJUSTES.texto} abre o ⚙)`;
  };

  return { aberta, setAberta, abrir, escrever, escreverOuAvisar, menu, dica };
}

/** O campo de valor: a letra, o tamanho ou a entrelinha. O tamanho e a entrelinha se escrevem à mão. */
export function CampoDeValorDaBarra({ campo, bloco, editor, titulos, aoMudarTodos, emModelo, largura }: PropsDoUso & { largura: number }) {
  const uso = useEscreverNaBarra({ campo, bloco, editor, titulos, aoMudarTodos, emModelo });
  const [texto, setTexto] = useState<string | null>(null);
  const campoDeTexto = useRef<HTMLSpanElement>(null);
  const aberta = uso.aberta;

  const confirmar = (escrito: string) => {
    const lido = campo.id === "tamanho" ? lerOTamanho(escrito) : lerAEntrelinha(escrito);
    if (!lido.ok) {
      // O valor de antes fica no campo; a frase curta diz o limite.
      setTexto(null);
      avisar({ texto: lido.erro });
      return;
    }
    setTexto(null);
    if (uso.escreverOuAvisar(lido.escrito)) {
      uso.setAberta(false);
      editor.commands.focus();
    }
  };

  return (
    <span ref={campoDeTexto} className="md-barra__campo" style={{ width: largura }} title={uso.dica()} data-campo-da-barra={campo.id}>
      <CampoComLista
        rotulo={campo.rotulo}
        value={texto ?? campo.valor}
        placeholder="—"
        readOnly={!campo.aceitaEscrever}
        disabled={campo.apagado}
        data-diferente={campo.diferenca ? "" : undefined}
        onChange={setTexto}
        aoConfirmar={campo.aceitaEscrever ? () => confirmar(texto ?? campo.valor) : undefined}
        onFocus={(e) => campo.aceitaEscrever && e.currentTarget.select()}
        onBlur={() => setTexto(null)}
        aberta={aberta}
        aoAlternar={(abrir) => (abrir ? uso.abrir() : uso.setAberta(false))}
        onMouseDown={(ev) => {
          // Escrito à mão: o clique põe o cursor no campo e abre o menu junto. Só leitura: o clique abre e fecha.
          if (!campo.aceitaEscrever) ev.preventDefault();
          if (campo.apagado) return;
          if (!campo.aceitaEscrever && aberta) uso.setAberta(false);
          else if (!aberta) uso.abrir();
        }}
        lista={(id, ancora) => uso.menu(ancora, "lista", id)}
      />
    </span>
  );
}

/** O botão do alinhamento (ou da posição do título e da figura): o ícone do valor, e o menu com "Todos os iguais · Só este". */
export function BotaoDoAlinhamentoDaBarra({ campo, bloco, editor, titulos, aoMudarTodos, emModelo, icone }: PropsDoUso & { icone: NomeDeIcone }) {
  const uso = useEscreverNaBarra({ campo, bloco, editor, titulos, aoMudarTodos, emModelo });
  const ancora = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ancora} className="md-barra__botao-de-valor" data-diferente={campo.diferenca ? "" : undefined}>
      <BotaoDeIcone
        nome={campo.apagado ? campo.rotulo : `${campo.rotulo}: ${campo.opcoes.find((o) => o.ativa)?.rotulo ?? campo.valor}${campo.diferenca ? ` · na ${campo.diferenca.norma}: ${campo.diferenca.daNorma}` : ""}`}
        icone={icone}
        disabled={campo.apagado}
        ligado={uso.aberta}
        aria-haspopup="menu"
        aria-expanded={uso.aberta}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => (uso.aberta ? uso.setAberta(false) : uso.abrir())}
      />
      {uso.aberta ? uso.menu(ancora, "menu") : null}
    </span>
  );
}
