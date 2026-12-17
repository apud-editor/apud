import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Botao, BotaoDeIcone } from "./Botao";

/** O aviso some sozinho depois de 8 s (um erro só some pelo ✕). */
export const TEMPO_DO_AVISO_MS = 8000;

export type AcaoDoAviso = { rotulo: string; aoClicar: () => void };

export type DadosDoAviso = {
  texto: string;
  /** No máximo duas ações. A principal é a primeira. */
  acoes?: AcaoDoAviso[];
  /** Um erro só some pelo ✕. */
  erro?: boolean;
  /** Chamado quando o aviso sai da tela (o ✕, os 8 s, uma ação ou um aviso novo no lugar). Quem guarda o que o aviso
   *  diz (a tela do trabalho, R6a) fica sabendo que ele saiu. */
  aoSumir?: () => void;
};

type Props = DadosDoAviso & {
  aoFechar: () => void;
  /** Só para a galeria: o cartão fica parado onde o CSS o põe (no palco), sem sumir sozinho. */
  emPalco?: boolean;
};

/** O cartão do aviso, no canto de baixo à direita: o texto, até duas ações e o ✕. Some em 8 s; espera enquanto o mouse
 * ou o foco estão nele. Um erro só some pelo ✕. Quem usa os avisos do programa usa `avisar()` e `LugarDosAvisos`. */
export function Aviso({ texto, acoes = [], erro, aoFechar, emPalco }: Props) {
  if (import.meta.env.DEV && acoes.length > 2) throw new Error("Aviso com no máximo duas ações.");
  const [esperando, setEsperando] = useState(false);
  const fecharRef = useRef(aoFechar);
  fecharRef.current = aoFechar;

  // Cada vez que a espera termina (o mouse ou o foco saem), os 8 s recomeçam.
  useEffect(() => {
    if (erro || esperando || emPalco) return;
    const relogio = setTimeout(() => fecharRef.current(), TEMPO_DO_AVISO_MS);
    return () => clearTimeout(relogio);
  }, [erro, esperando, emPalco]);

  return (
    <div
      className="ap-aviso"
      role={erro ? "alert" : "status"}
      data-erro={erro ? "" : undefined}
      data-em-palco={emPalco ? "" : undefined}
      onMouseEnter={() => setEsperando(true)}
      onMouseLeave={() => setEsperando(false)}
      onFocus={() => setEsperando(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEsperando(false);
      }}
    >
      <span className="ap-aviso__texto">{texto}</span>
      {acoes.map((a) => (
        <Botao
          key={a.rotulo}
          variante="quieto"
          altura={28}
          onClick={() => {
            a.aoClicar();
            aoFechar();
          }}
        >
          {a.rotulo}
        </Botao>
      ))}
      <BotaoDeIcone nome="Fechar o aviso" icone="fechar" altura={28} onClick={aoFechar} />
    </div>
  );
}

// O lugar dos avisos do programa: um só aviso por vez. Um aviso novo toma o lugar do anterior.
type Atual = (DadosDoAviso & { numero: number }) | null;
let atual: Atual = null;
let contador = 0;
const ouvintes = new Set<() => void>();
const mudou = () => ouvintes.forEach((o) => o());

/** Mostra um aviso no canto de baixo. O que estava ali sai. Devolve a função que o tira. */
export function avisar(dados: DadosDoAviso): () => void {
  const numero = ++contador;
  const antes = atual;
  atual = { ...dados, numero };
  antes?.aoSumir?.();
  mudou();
  return () => dispensar(numero);
}

function dispensar(numero: number) {
  if (atual?.numero === numero) {
    const saiu = atual;
    atual = null;
    saiu.aoSumir?.();
    mudou();
  }
}

/** Só para os testes: tira o aviso que estiver à mostra. */
export function limparOsAvisos() {
  atual = null;
  mudou();
}

/** Onde o programa desenha o aviso: uma vez, perto da raiz da tela. */
export function LugarDosAvisos() {
  const aviso = useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    () => atual,
    () => null,
  );
  if (!aviso) return null;
  return <Aviso key={aviso.numero} texto={aviso.texto} acoes={aviso.acoes} erro={aviso.erro} aoFechar={() => dispensar(aviso.numero)} />;
}
