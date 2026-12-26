// "Novo trabalho" (R4b-4, R6g): uma janela só, no lugar dos três passos do assistente. À esquerda, o formulário (título,
// tipo, autores, modelo e idioma); à direita, a folha, que mostra as seções do tipo escolhido. Só o título é obrigatório.
// Nada é criado antes do botão "Criar" (ou do Enter). A janela abre no último tipo, modelo e idioma usados; o campo do
// autor vem vazio e sugere os nomes já usados (R18a). Tudo isso só neste computador.

import { useEffect, useMemo, useRef, useState } from "react";
import type { Trabalho } from "../../arquivos/formato";
import type { DadosDoTrabalho, TipoDeTrabalho } from "../../documento/modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import type { ModeloResolvido } from "../../modelos/tipos";
import { Botao } from "../../pecas/Botao";
import { Janela } from "../../pecas/Janela";
import { useModelos } from "../modelos-disponiveis";
import { anoDeHoje, trabalhoNovo } from "../trabalho";
import { CamposDoComeco, problemaDoTitulo, type RespostasDoComeco } from "./CamposDoComeco";
import { FolhaDoNovoTrabalho } from "./FolhaDoNovoTrabalho";
import { aprenderNomesDeAutor, gravarLembrancaDoNovoTrabalho, lerLembrancaDoNovoTrabalho, type Armazem } from "./lembrancas";

interface Props {
  aoCriar: (trabalho: Trabalho) => void;
  aoCancelar: () => void;
  /** O modelo já escolhido (o "Usar este modelo" da galeria, 4b-1): vale mais que o lembrado. */
  modeloInicial?: ModeloResolvido;
  /** O tipo do cartão da primeira vez (R21): vale mais que o lembrado. */
  tipoInicial?: TipoDeTrabalho;
  /** "Outros tipos", na primeira vez: a janela abre com a lista de tipos aberta. */
  escolherTipo?: boolean;
  /** Um trabalho que nasce de outra coisa ("Criar fichamento…", R15f). A escolha do tipo e do modelo, aqui, não é a que fica lembrada. */
  comeco?: ComecoDoTrabalho;
  /** Onde as lembranças ficam (os testes trocam). */
  armazem?: Armazem | null;
}

export interface ComecoDoTrabalho {
  tipo: TipoDeTrabalho;
  titulo: string;
  /** Põe no trabalho novo o que ele já traz. */
  completar: (trabalho: Trabalho) => Trabalho;
}

export default function JanelaNovoTrabalho({ aoCriar, aoCancelar, modeloInicial, tipoInicial, escolherTipo, comeco, armazem }: Props) {
  const modelos = useModelos();
  const abnt = useMemo(() => modeloEmbutido("ABNT"), []);
  const lembrado = useMemo(() => lerLembrancaDoNovoTrabalho(armazem), [armazem]);
  const achar = (id: string | undefined, lista: ModeloResolvido[]) => (id ? lista.find((m) => m.identificacao.id === id) : undefined);

  const [respostas, setRespostas] = useState<RespostasDoComeco>(() => ({ titulo: comeco?.titulo ?? "", tipo: comeco?.tipo ?? tipoInicial ?? lembrado.tipo ?? "semTipo", autores: [""], idioma: lembrado.idioma ?? "pt-BR" }));
  const [modelo, setModelo] = useState<ModeloResolvido>(() => modeloInicial ?? achar(lembrado.modelo, modelos?.doApud ?? []) ?? abnt);
  // O modelo lembrado pode ser um da pessoa, que só aparece depois de a pasta ser lida: vale se a pessoa ainda não escolheu.
  const escolheuOModelo = useRef(!!modeloInicial);
  useEffect(() => {
    if (escolheuOModelo.current || !modelos) return;
    const doLembrado = achar(lembrado.modelo, [...modelos.doApud, ...modelos.daPessoa.flatMap((m) => (m.resolvido ? [m.resolvido] : []))]);
    if (doLembrado) setModelo(doLembrado);
    // só quando a lista de modelos chega
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelos]);

  const [tentou, setTentou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const criando = useRef(false);

  const criar = () => {
    if (criando.current) return;
    setTentou(true);
    if (problemaDoTitulo(respostas.titulo)) {
      document.getElementById("cm-titulo")?.focus();
      return;
    }
    criando.current = true;
    try {
      const dados: DadosDoTrabalho = { tipo: respostas.tipo, idioma: respostas.idioma, titulo: respostas.titulo, autores: respostas.autores, ano: anoDeHoje() };
      const novo = trabalhoNovo({ dados, resumo: null }, modelo);
      const trabalho = comeco ? comeco.completar(novo) : novo;
      const { tipo, modelo: modeloLembrado } = comeco ? lembrado : { tipo: respostas.tipo, modelo: modelo.identificacao.id };
      gravarLembrancaDoNovoTrabalho({ ...(tipo ? { tipo } : {}), ...(modeloLembrado ? { modelo: modeloLembrado } : {}), idioma: respostas.idioma }, armazem);
      aprenderNomesDeAutor(respostas.autores, armazem);
      aoCriar(trabalho);
    } catch (e) {
      criando.current = false;
      setErro(`Não consegui montar o trabalho: ${(e as Error).message}.`);
    }
  };

  return (
    <Janela
      titulo="Novo trabalho"
      aoFechar={aoCancelar}
      largura={880}
      semFolga
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            Cancelar
          </Botao>
          <Botao altura={36} variante="principal" type="submit" form="cm-novo-trabalho">
            Criar
          </Botao>
        </>
      }
    >
      <div className="cm-novo">
        <form
          id="cm-novo-trabalho"
          className="cm-novo__formulario"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            criar();
          }}
        >
          <CamposDoComeco
            comTipo
            escolherTipo={escolherTipo}
            armazem={armazem}
            respostas={respostas}
            aoMudar={setRespostas}
            modelo={modelo}
            aoMudarModelo={(m) => {
              escolheuOModelo.current = true;
              setModelo(m);
            }}
            erroDoTitulo={tentou ? problemaDoTitulo(respostas.titulo) : undefined}
            aoConfirmar={criar}
          />
          {erro ? (
            <p className="cm-campo__erro" role="alert">
              {erro}
            </p>
          ) : null}
        </form>
        <FolhaDoNovoTrabalho titulo={respostas.titulo} tipo={respostas.tipo} autores={respostas.autores} modelo={modelo} />
      </div>
    </Janela>
  );
}
