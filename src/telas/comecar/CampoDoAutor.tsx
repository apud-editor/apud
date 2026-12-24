// O campo do nome do autor (R18a): vazio, e com a lista dos nomes já usados neste computador embaixo. É o mesmo no Novo
// trabalho, no Importar e nos Dados do trabalho. O cursor fica no campo o tempo todo, e nenhuma sugestão vem marcada: o
// Enter só escolhe um nome depois de a pessoa marcá-lo com ↓ ou ↑; sem isso, ele é da janela (no Novo trabalho, cria).

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CampoDeTexto } from "../../pecas/Campo";
import { Menu } from "../../pecas/Menu";
import { aprenderNomesDeAutor, esquecerNomeDeAutor, lerNomesDeAutor, nomesQueCombinam, type Armazem } from "./lembrancas";

interface Props {
  /** O número do autor na lista, para o nome do campo. */
  numero: number;
  value: string;
  aoMudar: (nome: string) => void;
  /** Os nomes dos outros campos de autor da janela: não são sugeridos. */
  outros: readonly string[];
  /** Nos Dados do trabalho não há "Criar": o nome é aprendido ao sair do campo. */
  aprenderAoSair?: boolean;
  /** Onde os nomes ficam (os testes trocam). */
  armazem?: Armazem | null;
}

export function CampoDoAutor({ numero, value, aoMudar, outros, aprenderAoSair, armazem }: Props) {
  const idDaLista = useId();
  const caixa = useRef<HTMLSpanElement>(null);
  const [aberta, setAberta] = useState(false);
  const [nomes, setNomes] = useState<string[]>([]);
  /** O nome marcado pelas setas; null: nenhum. */
  const [marcado, setMarcado] = useState<string | null>(null);

  const sugestoes = aberta ? nomesQueCombinam(nomes, value, outros) : [];
  const naSeta = marcado !== null && sugestoes.includes(marcado) ? marcado : null;
  const itemDe = (nome: string) => `nome-${sugestoes.indexOf(nome)}`;

  const abrir = () => {
    setNomes(lerNomesDeAutor(armazem));
    setMarcado(null);
    setAberta(true);
  };
  const fechar = () => {
    setAberta(false);
    setMarcado(null);
  };
  const escolher = (nome: string) => {
    aoMudar(nome);
    fechar();
  };
  const esquecer = (nome: string) => {
    esquecerNomeDeAutor(nome, armazem);
    setNomes(lerNomesDeAutor(armazem));
    setMarcado(null);
  };

  // Fechar a janela com o Esc tira o campo da tela sem o cursor sair dele: o nome é aprendido do mesmo jeito.
  const noCampo = useRef(false);
  const aprender = useRef(() => {});
  aprender.current = () => {
    if (aprenderAoSair) aprenderNomesDeAutor([value], armazem);
  };
  useEffect(
    () => () => {
      if (noCampo.current) aprender.current();
    },
    [],
  );

  const aoTeclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const lista = sugestoes.length ? sugestoes : nomesQueCombinam(lerNomesDeAutor(armazem), value, outros);
      if (!lista.length) return;
      e.preventDefault();
      if (!aberta) abrir();
      const i = naSeta === null ? -1 : lista.indexOf(naSeta);
      setMarcado(e.key === "ArrowDown" ? lista[(i + 1) % lista.length] : lista[i <= 0 ? lista.length - 1 : i - 1]);
    } else if (e.key === "Enter" && naSeta !== null) {
      e.preventDefault();
      escolher(naSeta);
    } else if (e.key === "Delete" && naSeta !== null) {
      e.preventDefault();
      esquecer(naSeta);
    } else if (e.key === "Escape" && sugestoes.length) {
      // Só a lista: a janela fecha no Esc seguinte.
      e.preventDefault();
      e.stopPropagation();
      fechar();
    }
  };

  return (
    <span ref={caixa} className="cm-campo-do-autor">
      <CampoDeTexto
        data-autor=""
        rotulo={`Nome completo do autor ${numero}`}
        placeholder="Nome completo"
        autoComplete="off"
        // Nome de pessoa: o corretor não tem o que dizer (R18c).
        spellCheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={sugestoes.length > 0}
        aria-controls={sugestoes.length ? idDaLista : undefined}
        aria-activedescendant={naSeta !== null ? `${idDaLista}-${itemDe(naSeta)}` : undefined}
        value={value}
        onChange={(v) => {
          aoMudar(v);
          abrir();
        }}
        onFocus={() => {
          noCampo.current = true;
          abrir();
        }}
        onClick={() => {
          if (!aberta) abrir();
        }}
        onBlur={(e) => {
          // Trocar de programa não é sair do campo: o cursor continua nele.
          if (document.activeElement === e.currentTarget) return;
          noCampo.current = false;
          fechar();
          aprender.current();
        }}
        onKeyDown={aoTeclar}
      />
      {sugestoes.length ? (
        <Menu
          papel="lista"
          id={idDaLista}
          rotulo="Nomes já usados"
          ancora={caixa}
          alturaMaxima={260}
          escolhaNoTexto
          aoFechar={fechar}
          itens={sugestoes.map((nome) => ({
            tipo: "item",
            id: itemDe(nome),
            rotulo: nome,
            naSeta: nome === naSeta,
            aoEscolher: () => escolher(nome),
            esquecer: () => esquecer(nome),
          }))}
        />
      ) : null}
    </span>
  );
}
