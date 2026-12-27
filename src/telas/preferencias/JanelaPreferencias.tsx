// A janela "Preferências" (R6h; M-44; decisões R3d, R3e e R4b-4): o que vale para o Apud inteiro neste computador, e não
// para um trabalho. Abre pelo ícone do canto da barra do alto (tela Trabalhos, Modelos e Biblioteca) e, dentro de um
// trabalho, por Arquivo › "Preferências…". 600 px, numa coluna só, sem a lista de assuntos: os assuntos têm ícone e as
// linhas são listas sem caixa, como na janela de configurações (R4b-3).
//
// Tudo vale na hora (não há "OK"): o tema (três botões só com ícone: Sistema, Claro, Escuro), "Mais contraste" (R25), "Reduzir o movimento" (R6h-2), o corretor, a prévia, o e-mail (guardado ao sair do campo ou no Enter) e a
// pasta dos trabalhos (o "Trocar…" abre a janela da troca, que diz o que vai acontecer antes de começar).

import { useEffect, useId, useState } from "react";
import { rodandoNoPrograma, trocaDaPasta as trocaDoPrograma, type TrocaDaPasta, type TrocaDaPastaDosTrabalhos } from "../../arquivos/armazenamento";
import { Ajuda } from "../../pecas/Ajuda";
import { Botao } from "../../pecas/Botao";
import { CampoDeTexto } from "../../pecas/Campo";
import { EscolhaEntrePoucas } from "../../pecas/Escolha";
import { Interruptor } from "../../pecas/Interruptor";
import { Janela } from "../../pecas/Janela";
import { gravarEmailDeContato, lerEmailDeContato } from "../../referencias/contato";
import { escolherCorretor, useCorretor } from "../../tema/corretor";
import { escolherMaisContraste, useContrasteDoWindows, useMaisContraste } from "../../tema/mais-contraste";
import { escolherMovimento, useMovimentoReduzido } from "../../tema/movimento";
import { ESCOLHAS_DE_TEMA, type EscolhaDeTema } from "../../tema/tema";
import { escolherPreviaAutomatica, lerPreviaAutomatica, ouvirPreviaAutomatica } from "../previa-automatica";
import { JanelaDaTroca, escolherAPastaNova } from "./JanelaDaTroca";
import { AssuntoDoTexto } from "./AssuntoDoTexto";
import { Assunto } from "./Assunto";

/** O "?" do e-mail: a frase que ficava fixa no formulário da obra (R3d: ela vira um "?"). */
export const FRASE_DO_EMAIL =
  "O Crossref é o serviço que acha uma obra pelo DOI. Com um e-mail, ele atende o programa mais depressa e pode avisar se algo der errado. O e-mail fica só neste computador e vai apenas para o Crossref.";

export const DICA_DO_CONTRASTE_DO_WINDOWS = "O Windows já está com um tema de contraste";

interface Props {
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** Onde ficam os trabalhos, como o programa diz (vazio enquanto não leu). */
  pasta: string;
  aoMostrarAPasta: () => void;
  aoAbrirSobre: () => void;
  aoFechar: () => void;
  /** A pasta dos trabalhos mudou: quem abriu relê a lista. */
  aoTrocarAPasta?: (nova: string) => void;
  /** Antes de levar os arquivos: grava o trabalho aberto (dentro de um trabalho). */
  antesDeTrocar?: () => Promise<void>;
  /** Abre já neste assunto (o "Texto na tela…" do menu Exibir, R20c). */
  assunto?: "texto";
  /** A troca da pasta; null na prévia do navegador (lá não há pasta, e o "Trocar…" não aparece). Os testes passam uma de mentira. */
  troca?: TrocaDaPastaDosTrabalhos | null;
  /** No programa instalado (há pasta para mostrar e trocar). Os testes ligam. */
  noPrograma?: boolean;
}

export function JanelaPreferencias({ temaEscolhido, aoEscolherTema, pasta, aoMostrarAPasta, aoAbrirSobre, aoFechar, aoTrocarAPasta, antesDeTrocar, assunto, troca = trocaDoPrograma, noPrograma = rodandoNoPrograma }: Props) {
  const corretor = useCorretor();
  const movimentoReduzido = useMovimentoReduzido();
  const maisContraste = useMaisContraste();
  const contrasteDoWindows = useContrasteDoWindows();
  const [previa, setPrevia] = useState(() => lerPreviaAutomatica());
  const [email, setEmail] = useState(() => lerEmailDeContato());
  const [erroDoEmail, setErroDoEmail] = useState<string | null>(null);
  const idDoErro = useId();
  // A janela da troca toma o lugar desta enquanto está aberta; ao voltar, o foco vai para o "Trocar…".
  const [plano, setPlano] = useState<TrocaDaPasta | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const [voltouDaTroca, setVoltouDaTroca] = useState(false);
  // O foco volta para quem abriu (o ícone do canto) quando as Preferências fecham de vez, mesmo depois da troca.
  const [origem] = useState<Element | null>(() => (typeof document === "undefined" ? null : document.activeElement));
  useEffect(
    () => () => {
      if (origem instanceof HTMLElement && document.contains(origem)) origem.focus({ preventScroll: true });
    },
    [origem],
  );

  // A Prévia aberta também muda a escolha (o "Atualizar automaticamente" da setinha do "Atualizar" dela).
  useEffect(() => ouvirPreviaAutomatica(setPrevia), []);

  const guardarEmail = () => {
    const r = gravarEmailDeContato(email);
    if (r.ok) {
      setErroDoEmail(null);
      setEmail(r.email);
    } else setErroDoEmail(r.erro);
  };

  const trocar = async () => {
    if (!troca) return;
    setEscolhendo(true);
    const lido = await escolherAPastaNova(troca);
    setEscolhendo(false);
    if (lido) setPlano(lido);
  };

  if (plano && troca)
    return (
      <JanelaDaTroca
        troca={troca}
        plano={plano}
        {...(antesDeTrocar ? { antesDeTrocar } : {})}
        aoVoltar={() => {
          setVoltouDaTroca(true);
          setPlano(null);
        }}
        aoTrocar={(nova) => {
          setVoltouDaTroca(true);
          setPlano(null);
          aoTrocarAPasta?.(nova);
        }}
      />
    );

  return (
    <Janela
      titulo="Preferências"
      largura={600}
      aoFechar={aoFechar}
      {...(voltouDaTroca ? { focoInicial: "[data-trocar]" } : assunto === "texto" ? { focoInicial: '[data-texto-na-tela] [role="radio"][aria-checked="true"]' } : {})}
      frase={
        <span className="pf-sobre">
          <Botao variante="quieto" altura={32} icone="sobre-o-apud" onClick={aoAbrirSobre}>
            Sobre o Apud Editor
          </Botao>
        </span>
      }
      acoes={
        // As mudanças valem na hora: não há o que confirmar, e o Fechar fica com contorno (R8g, linha 39).
        <Botao altura={36} onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="pf">
        <Assunto icone="aparencia" titulo="Aparência">
          <div className="pf-linha">
            <span className="pf-linha__nome">Tema</span>
            <EscolhaEntrePoucas soIcone rotulo="Tema" opcoes={ESCOLHAS_DE_TEMA.map((e) => ({ valor: e.valor, rotulo: e.rotulo, icone: e.icone }))} valor={temaEscolhido} aoMudar={aoEscolherTema} />
          </div>
          <div className="pf-linha pf-linha--interruptor" data-dica={contrasteDoWindows ? DICA_DO_CONTRASTE_DO_WINDOWS : undefined}>
            <Interruptor ligado={contrasteDoWindows || maisContraste} disabled={contrasteDoWindows} aoMudar={escolherMaisContraste}>
              Mais contraste
            </Interruptor>
          </div>
          <div className="pf-linha pf-linha--interruptor">
            <Interruptor ligado={movimentoReduzido} aoMudar={escolherMovimento}>
              Reduzir o movimento
            </Interruptor>
          </div>
        </Assunto>

        <AssuntoDoTexto mostrar={assunto === "texto" && !voltouDaTroca} />

        <Assunto icone="escrever" titulo="Escrever">
          <div className="pf-linha pf-linha--interruptor">
            <Interruptor ligado={corretor} aoMudar={escolherCorretor}>
              Corretor ortográfico
            </Interruptor>
          </div>
          <div className="pf-linha pf-linha--interruptor">
            <Interruptor
              ligado={previa}
              aoMudar={(v) => {
                setPrevia(v);
                escolherPreviaAutomatica(v);
              }}
            >
              Prévia atualiza automaticamente
            </Interruptor>
          </div>
        </Assunto>

        <Assunto icone="pasta" titulo="Arquivos">
          <div className="pf-linha pf-linha--pasta">
            <span className="pf-linha__nome">Pasta dos trabalhos</span>
            <span className="pf-pasta" data-dica={pasta}>
              {noPrograma ? pasta : "A memória do navegador (prévia)"}
            </span>
            {noPrograma ? (
              <span className="pf-linha__acoes">
                <Botao altura={28} icone="mostrar-na-pasta" onClick={aoMostrarAPasta}>
                  Mostrar na pasta
                </Botao>
                {troca ? (
                  <Botao altura={28} data-trocar="" disabled={escolhendo} onClick={() => void trocar()}>
                    Trocar…
                  </Botao>
                ) : null}
              </span>
            ) : null}
          </div>
        </Assunto>

        <Assunto icone="biblioteca" titulo="Obras">
          <div className="pf-linha pf-linha--email">
            <span className="pf-linha__nome">
              E-mail para o Crossref
              <Ajuda nome="Para que serve o e-mail" frase={FRASE_DO_EMAIL} />
            </span>
            <span className="pf-email">
              <CampoDeTexto
                rotulo="E-mail para o Crossref"
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(v) => {
                  setEmail(v);
                  if (erroDoEmail) setErroDoEmail(null);
                }}
                onBlur={guardarEmail}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    guardarEmail();
                  }
                }}
                aria-invalid={erroDoEmail ? true : undefined}
                aria-describedby={erroDoEmail ? idDoErro : undefined}
              />
              {erroDoEmail ? (
                <span id={idDoErro} className="pf-erro" role="alert">
                  {erroDoEmail}
                </span>
              ) : null}
            </span>
          </div>
        </Assunto>
      </div>
    </Janela>
  );
}
