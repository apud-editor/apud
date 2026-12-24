// Parte "de dentro" do programa: abre a janela e cuida dos arquivos .apud e,
// desde a parte 4a-2, dos modelos da pessoa (.apudmodelo) e, desde a 5e, da biblioteca de referências.
// Desde a R3g-3, os modelos, a biblioteca e as cópias de segurança moram em Documentos\Apud\Arquivos do Apud
// (os lugares saem de apud_arquivos::Lugares, a partir da pasta dos trabalhos).
// A interface chama os comandos abaixo; a lógica de gravação segura fica no
// módulo apud-arquivos (pasta arquivos/), que tem os próprios testes.

mod anotar_lendo;
mod aparecer;
mod atualizacao;
mod recorte;

use apud_arquivos::{ArquivoDaBiblioteca, UmaVezAberto, copiar_a_biblioteca as copiar_o_arquivo_da_biblioteca, AGravar, Anotacoes, Lote, ler_trabalho_de_fora as ler_o_trabalho_de_fora, linha_do_explorador, trabalho_pedido, gravar_pasta_escolhida, ler_pasta_escolhida, planejar_a_troca, trocar_a_pasta, Fase, PlanoDaTroca, ARQUIVO_DA_PASTA_ESCOLHIDA, onde_mostrar, pasta_da_exportacao, extensoes_da_lista, extensoes_validas, gravar_atomico, gravar_copia_do_trabalho, gravar_pacote_ao_lado, ler_pacote, nome_sugerido, guardar_biblioteca_estragada as guardar_arquivo_da_biblioteca_estragada, empacotar_escolha, ler_arquivos_para_abrir, ler_escolha_de_obras, ler_imagem_colada as ler_imagem_colada_do_disco, ler_modelo_de_fora, traduzir_erro, Fila, Lugares, Mudanca, Pasta, EXTENSAO_DO_MODELO, PASTA_DO_APUD, ler_dados_das_pastas as ler_arquivo_dos_dados_das_pastas, salvar_dados_das_pastas as salvar_arquivo_dos_dados_das_pastas, Previas, pode_chamar, JANELA_PRINCIPAL};
use apud_leitor::{ler_pagina as ler_pagina_da_internet, Opcoes as OpcoesDoLeitor};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, RwLock};
use tauri::ipc::{InvokeBody, Request, Response};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::{DialogExt, FileDialogBuilder};

/// A pasta dos trabalhos, os lugares do Apud e a fila, para duas gravações nunca acontecerem ao mesmo tempo.
struct Estado {
    /// A pasta dos trabalhos (Documentos\Apud, ou a que a pessoa escolheu nas Preferências, R6h): todos os lugares
    /// saem dela (R3g-3). Só muda na fila, pelo "Trocar…" (`trocar_pasta_dos_trabalhos`).
    raiz: RwLock<Result<PathBuf, String>>,
    /// A pasta de sempre (Documentos\Apud): a troca aceita voltar para ela mesmo com arquivos soltos.
    padrao: Option<PathBuf>,
    /// Onde a pasta escolhida fica guardada (na pasta de configuração do programa).
    escolha: Option<PathBuf>,
    /// As pastas e o arquivo da biblioteca, abertos na fila, depois da mudança dos arquivos de antes (R3g-3); abertos
    /// de novo depois de uma troca da pasta.
    lugares: UmaVezAberto<Abertos>,
    /// Um pedido de arquivo por vez (R0c-12): os comandos rodam fora do fio da janela e podem chegar juntos.
    fila: Fila,
    /// O último arquivo exportado (o PDF ou o Word), para o botão "Abrir".
    ultimo_exportado: Mutex<Option<PathBuf>>,
    /// O .apud que o Windows pediu para abrir (dois cliques no Explorador, W25) e que a interface ainda não pegou:
    /// chega na linha de comando, com o Apud fechado, ou pelo plugin single-instance, com o Apud já aberto.
    pedido: Mutex<Option<PathBuf>>,
    /// O último pedido que a interface pegou: o único arquivo de fora da pasta dos trabalhos que ela pode ler
    /// (`ler_trabalho_de_fora`), para fazer a cópia.
    pedido_pego: Mutex<Option<PathBuf>>,
}

/// O que o Apud lê e grava, nos lugares que `Lugares` diz.
struct Abertos {
    /// Os trabalhos e as pastas da pessoa, sem a subpasta do Apud.
    pasta: Result<Pasta, String>,
    /// Os modelos da pessoa: Documentos\Apud\Arquivos do Apud\Modelos (até a R3g-3, Documentos\Apud\Modelos).
    modelos: Result<Pasta, String>,
    /// A biblioteca de referências da pessoa: Documentos\Apud\Arquivos do Apud\Biblioteca.apudbiblioteca.
    biblioteca: Result<ArquivoDaBiblioteca, String>,
    /// A mudança da R3g-3 não terminou, e a biblioteca está no lugar de antes (Documentos\Apud): a conversão dela (R3g-2)
    /// não grava ali.
    biblioteca_no_lugar_de_antes: bool,
    /// A pasta das cópias de segurança: a da biblioteca, antes de uma importação das anotações (R15f).
    copias: Option<PathBuf>,
    /// As prévias da primeira página, para a tela Trabalhos (R6f): Documentos\Apud\Arquivos do Apud\Prévias.
    previas: Option<Previas>,
    /// A cor de cada pasta (R6f): Documentos\Apud\Arquivos do Apud\Pastas.json.
    dados_das_pastas: Option<PathBuf>,
    /// As anotações e as etiquetas das obras (R15b): Documentos\Apud\Arquivos do Apud\Anotações.
    anotacoes: Option<Anotacoes>,
}

/// Abre a pasta dos trabalhos e os lugares do Apud. Na primeira abertura depois da R3g-3, é aqui que os arquivos de antes
/// mudam para a subpasta "Arquivos do Apud"; se a mudança não terminar, os lugares são os de antes, e a próxima abertura
/// tenta de novo (apud_arquivos::Lugares).
fn abrir_os_lugares(raiz: &Result<PathBuf, String>) -> Abertos {
    let pasta = raiz.clone().and_then(Pasta::abrir);
    let lugares = pasta.as_ref().map(|p| Lugares::abrir(p.raiz())).map_err(|e| e.clone());
    // Sem achar a pasta do Apud, não se sabe se a biblioteca e os modelos já mudaram: em vez de ler (e gravar) no
    // lugar antigo, eles ficam indisponíveis até a próxima abertura. Os trabalhos continuam.
    let dos_arquivos = lugares.as_ref().map_err(|e| e.clone()).and_then(|l| match &l.mudanca {
        Mudanca::Indisponivel(motivo) => Err(format!("Não consegui abrir a pasta “{PASTA_DO_APUD}”: {motivo}")),
        _ => Ok(l),
    });
    let da_tela = lugares.as_ref().ok();
    Abertos {
        previas: da_tela.and_then(|l| l.previas()).map(Previas::em),
        dados_das_pastas: da_tela.and_then(|l| l.dados_das_pastas()),
        anotacoes: da_tela.and_then(|l| l.anotacoes()).map(|(raiz, copias)| Anotacoes::em(raiz, copias)),
        modelos: dos_arquivos.clone().and_then(|l| Pasta::abrir_modelos(&l.modelos)),
        biblioteca_no_lugar_de_antes: matches!(dos_arquivos.as_ref().map(|l| &l.mudanca), Ok(Mudanca::Pendente(_))),
        copias: dos_arquivos.as_ref().ok().map(|l| l.copias.clone()),
        biblioteca: dos_arquivos.map(|l| ArquivoDaBiblioteca::em(&l.biblioteca)),
        pasta: pasta.map(|p| match &lugares {
            Ok(l) => p.com_os_lugares(l),
            Err(_) => p,
        }),
    }
}

impl Estado {
    /// Os lugares, abertos no primeiro pedido. Só dentro da fila: a mudança dos arquivos de antes não pode correr junto
    /// com uma gravação.
    fn abertos(&self) -> Arc<Abertos> {
        // A pasta que não abriu (o OneDrive ainda não respondia, um disco externo que chegou depois) é tentada de novo no
        // próximo pedido (R17a): antes, o erro valia até fechar o programa.
        self.lugares.ou_abrir(|| abrir_os_lugares(&self.raiz()), |a| a.pasta.is_ok())
    }

    /// A pasta dos trabalhos de agora.
    fn raiz(&self) -> Result<PathBuf, String> {
        self.raiz.read().unwrap_or_else(|e| e.into_inner()).clone()
    }

    fn usar<T>(&self, f: impl FnOnce(&Pasta) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().pasta.as_ref().map_err(|e| e.clone())?))
    }

    fn usar_modelos<T>(&self, f: impl FnOnce(&Pasta) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().modelos.as_ref().map_err(|e| e.clone())?))
    }

    /// As prévias da tela Trabalhos. Sem a subpasta do Apud, não há prévias (a tela mostra a folha com o nome).
    fn usar_previas<T>(&self, f: impl FnOnce(&Previas) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().previas.as_ref().ok_or_else(|| format!("a pasta “{PASTA_DO_APUD}” não está disponível"))?))
    }

    fn usar_dados_das_pastas<T>(&self, f: impl FnOnce(&PathBuf) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().dados_das_pastas.as_ref().ok_or_else(|| format!("a pasta “{PASTA_DO_APUD}” não está disponível"))?))
    }

    fn usar_anotacoes<T>(&self, f: impl FnOnce(&Anotacoes) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().anotacoes.as_ref().ok_or_else(|| format!("a pasta “{PASTA_DO_APUD}” não está disponível"))?))
    }

    fn usar_biblioteca<T>(&self, f: impl FnOnce(&ArquivoDaBiblioteca) -> Result<T, String>) -> Result<T, String> {
        self.fila.na_vez(|| f(self.abertos().biblioteca.as_ref().map_err(|e| e.clone())?))
    }
}

/// O estado do Apud, a partir da janela.
fn estado(app: &AppHandle) -> State<'_, Estado> {
    app.state::<Estado>()
}

/// Faz um pedido de arquivo longe do fio da janela (R0c-12, B-D19). Um comando sem `async` roda no fio principal,
/// o que desenha a janela: enquanto ele grava (com o OneDrive segurando o arquivo, até uns 3 s), a janela fica
/// parada. Com `async`, o comando roda na fila assíncrona do Tauri; o que lê e grava vai ainda para os fios feitos
/// para esperar (`spawn_blocking`), e não segura um fio da fila assíncrona, que atende os outros pedidos. A fila do
/// Estado continua deixando um pedido de arquivo por vez.
async fn no_fundo<T: Send + 'static>(f: impl FnOnce() -> Result<T, String> + Send + 'static) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(f).await.map_err(|_| "o pedido parou no meio".to_string())?
}

/// O texto que chegou em bytes no corpo do pedido (R0c-12): como o PDF, o texto do trabalho não vira JSON de novo
/// para atravessar até o Rust. O nome do arquivo vem no cabeçalho "arquivo".
fn texto_e_arquivo(request: &Request<'_>, o_que: &str) -> Result<(Vec<u8>, String), String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err(format!("{o_que} não chegou"));
    };
    let arquivo = request
        .headers()
        .get("arquivo")
        .and_then(|v| v.to_str().ok())
        .map(percent_decode)
        .ok_or_else(|| format!("o nome do arquivo de {o_que} não chegou"))?;
    Ok((bytes.clone(), arquivo))
}

fn arquivos_da_pasta(p: &Pasta) -> Result<Vec<ArquivoNaPasta>, String> {
    Ok(p.listar()?
        .into_iter()
        .map(|a| {
            let (conteudo, erro) = match a.conteudo {
                Ok(c) => (Some(c), None),
                Err(e) => (None, Some(e)),
            };
            ArquivoNaPasta { arquivo: a.arquivo, modificado: a.modificado, conteudo, erro }
        })
        .collect())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ArquivoNaPasta {
    arquivo: String,
    modificado: u64,
    conteudo: Option<String>,
    erro: Option<String>,
}

/// Um trabalho da lista do Painel, sem o texto (R0c-12, B-M2).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TrabalhoListado {
    arquivo: String,
    modificado: u64,
    tamanho: u64,
}

#[tauri::command]
async fn pasta_dos_trabalhos(app: AppHandle) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| Ok(p.raiz().display().to_string()))).await
}

/// Os trabalhos da pasta, sem abrir nenhum: o nome, a data e o tamanho (R0c-12, B-M2). O Painel lê só os que mudaram.
#[tauri::command]
async fn listar_trabalhos(app: AppHandle) -> Result<Vec<TrabalhoListado>, String> {
    no_fundo(move || {
        estado(&app).usar(|p| Ok(p.listar_sem_ler()?.into_iter().map(|a| TrabalhoListado { arquivo: a.arquivo, modificado: a.modificado, tamanho: a.tamanho }).collect()))
    })
    .await
}

/// O texto do trabalho, em bytes (R0c-12): a tela o decodifica, sem passar por um JSON. `abrindo`: a leitura de onde as
/// próximas gravações partem (R17a).
#[tauri::command]
async fn ler_trabalho(app: AppHandle, arquivo: String, abrindo: Option<bool>) -> Result<Response, String> {
    no_fundo(move || estado(&app).usar(|p| if abrindo == Some(true) { p.ler_para_abrir(&arquivo) } else { p.ler(&arquivo) }).map(|t| Response::new(t.into_bytes()))).await
}

#[tauri::command]
async fn criar_trabalho(app: AppHandle, nome: String, conteudo: String, pasta: Option<String>) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.criar_em(pasta.as_deref(), &nome, &conteudo))).await
}

// As pastas dos trabalhos (parte 4b-2): pastas de verdade em Documentos\Apud, de um nível só.

#[tauri::command]
async fn listar_pastas(app: AppHandle) -> Result<Vec<String>, String> {
    no_fundo(move || estado(&app).usar(|p| p.pastas())).await
}

#[tauri::command]
async fn criar_pasta(app: AppHandle, nome: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.criar_pasta(&nome))).await
}

#[tauri::command]
async fn renomear_pasta(app: AppHandle, pasta: String, nome: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.renomear_pasta(&pasta, &nome))).await
}

#[tauri::command]
async fn apagar_pasta(app: AppHandle, pasta: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar(|p| p.apagar_pasta(&pasta))).await
}

#[tauri::command]
async fn mover_trabalho(app: AppHandle, arquivo: String, pasta: Option<String>) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.mover(&arquivo, pasta.as_deref()))).await
}

/// Grava o trabalho. O texto chega em bytes, e o nome do arquivo no cabeçalho "arquivo" (R0c-12).
/// Se ele mudou por fora desde que foi aberto, devolve onde ficou a cópia do de fora (R17a).
#[tauri::command]
async fn salvar_trabalho(app: AppHandle, request: Request<'_>) -> Result<Option<String>, String> {
    let (texto, arquivo) = texto_e_arquivo(&request, "o texto do trabalho")?;
    no_fundo(move || estado(&app).usar(|p| p.salvar_bytes(&arquivo, &texto))).await
}

/// Manda o trabalho para a Lixeira do Windows, de onde ele volta (R0c-12, percepção 11). A tela confirma antes.
#[tauri::command]
async fn apagar_trabalho(app: AppHandle, arquivo: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar(|p| p.mandar_para_a_lixeira(&arquivo, |caminho| trash::delete(caminho).map_err(|e| e.to_string())))).await
}

/// Guarda uma cópia do trabalho antes da primeira gravação por cima de um arquivo de versão antiga (R0c-4).
/// Devolve onde ela ficou, a partir da pasta dos trabalhos.
#[tauri::command]
async fn guardar_copia_do_trabalho(app: AppHandle, arquivo: String, versao: u32) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.guardar_copia(&arquivo, versao))).await
}

#[tauri::command]
async fn renomear_trabalho(app: AppHandle, arquivo: String, nome: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar(|p| p.renomear(&arquivo, &nome))).await
}

// Os modelos da pessoa (parte 4a-2): os mesmos cuidados dos trabalhos, na pasta Modelos.

#[tauri::command]
async fn pasta_dos_modelos(app: AppHandle) -> Result<String, String> {
    no_fundo(move || estado(&app).usar_modelos(|p| Ok(p.raiz().display().to_string()))).await
}

#[tauri::command]
async fn listar_modelos(app: AppHandle) -> Result<Vec<ArquivoNaPasta>, String> {
    no_fundo(move || estado(&app).usar_modelos(arquivos_da_pasta)).await
}

#[tauri::command]
async fn ler_modelo(app: AppHandle, arquivo: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar_modelos(|p| p.ler(&arquivo))).await
}

#[tauri::command]
async fn criar_modelo(app: AppHandle, nome: String, conteudo: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar_modelos(|p| p.criar(&nome, &conteudo))).await
}

#[tauri::command]
async fn salvar_modelo(app: AppHandle, arquivo: String, conteudo: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_modelos(|p| p.salvar(&arquivo, &conteudo).map(|_| ()))).await
}

#[tauri::command]
async fn renomear_modelo(app: AppHandle, arquivo: String, nome: String) -> Result<String, String> {
    no_fundo(move || estado(&app).usar_modelos(|p| p.renomear(&arquivo, &nome))).await
}

/// Apaga um modelo da pessoa (parte 4b-1). A tela confirma antes.
#[tauri::command]
async fn apagar_modelo(app: AppHandle, arquivo: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_modelos(|p| p.apagar(&arquivo))).await
}

// A biblioteca de referências da pessoa (parte 5e): um arquivo só, na subpasta do Apud (R3g-3).

/// O texto da biblioteca, ou nada quando ela ainda não existe.
#[tauri::command]
async fn ler_biblioteca(app: AppHandle) -> Result<Option<String>, String> {
    no_fundo(move || estado(&app).usar_biblioteca(|b| b.ler())).await
}

/// Grava a biblioteca inteira, sem risco de deixá-la pela metade. Se ela mudou por fora (o OneDrive trouxe a de outro
/// computador; R17a), não grava: guarda uma cópia e devolve o texto dela, para a interface juntar as duas.
#[tauri::command]
async fn salvar_biblioteca(app: AppHandle, conteudo: String, dia: String) -> Result<Option<String>, String> {
    no_fundo(move || {
        let e = estado(&app);
        e.fila.na_vez(|| {
            let a = e.abertos();
            let copias = a.copias.as_ref().ok_or_else(|| format!("a pasta “{PASTA_DO_APUD}” não está disponível"))?;
            a.biblioteca.as_ref().map_err(|e| e.clone())?.salvar(&conteudo, copias, &dia)
        })
    })
    .await
}

/// Uma cópia da biblioteca nas cópias de segurança, antes de uma importação das anotações pôr obras nela (R15f).
#[tauri::command]
async fn copiar_biblioteca(app: AppHandle, dia: String) -> Result<(), String> {
    no_fundo(move || {
        let e = estado(&app);
        let copias = e.fila.na_vez(|| Ok::<_, String>(e.abertos().copias.clone()))?.ok_or_else(|| format!("a pasta “{PASTA_DO_APUD}” não está disponível"))?;
        e.usar_biblioteca(|b| copiar_o_arquivo_da_biblioteca(b.caminho(), &copias, &dia))
    })
    .await
}

/// A biblioteca está no lugar de antes da R3g-3, porque a mudança para "Arquivos do Apud" não terminou nesta abertura (R3g-2):
/// a interface não converte nem grava ali uma biblioteca de uma versão de antes.
#[tauri::command]
async fn biblioteca_no_lugar_de_antes(app: AppHandle) -> Result<bool, String> {
    no_fundo(move || {
        let e = estado(&app);
        e.fila.na_vez(|| Ok(e.abertos().biblioteca_no_lugar_de_antes))
    })
    .await
}

/// Guarda o arquivo da biblioteca com outro nome (a pessoa vai refazê-la) e devolve o nome da cópia.
#[tauri::command]
async fn guardar_biblioteca_estragada(app: AppHandle) -> Result<String, String> {
    no_fundo(move || estado(&app).usar_biblioteca(|b| guardar_arquivo_da_biblioteca_estragada(b.caminho()))).await
}

// O que a tela Trabalhos guarda na subpasta do Apud (R6f): as prévias da primeira página e a cor das pastas.

/// Uma prévia guardada, para a tela saber quais faltam ou ficaram velhas.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PreviaGuardada {
    arquivo: String,
    feita_em: u64,
}

#[tauri::command]
async fn listar_previas(app: AppHandle) -> Result<Vec<PreviaGuardada>, String> {
    no_fundo(move || estado(&app).usar_previas(|p| Ok(p.listar()?.into_iter().map(|f| PreviaGuardada { arquivo: f.arquivo, feita_em: f.feita_em }).collect()))).await
}

/// A imagem da prévia, em bytes; vazia quando o trabalho ainda não tem uma.
#[tauri::command]
async fn ler_previa(app: AppHandle, arquivo: String) -> Result<Response, String> {
    no_fundo(move || estado(&app).usar_previas(|p| p.ler(&arquivo)).map(|b| Response::new(b.unwrap_or_default()))).await
}

/// Guarda a prévia de um trabalho: a imagem chega em bytes, e o nome do trabalho no cabeçalho "arquivo".
#[tauri::command]
async fn guardar_previa(app: AppHandle, request: Request<'_>) -> Result<(), String> {
    let (png, arquivo) = texto_e_arquivo(&request, "a prévia")?;
    no_fundo(move || estado(&app).usar_previas(|p| p.guardar(&arquivo, &png))).await
}

/// Leva a prévia de um trabalho que mudou de nome ou de pasta.
#[tauri::command]
async fn mover_previa(app: AppHandle, de: String, para: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_previas(|p| p.mover(&de, &para))).await
}

/// Tira a prévia de um trabalho que foi para a Lixeira (R9a, W10).
#[tauri::command]
async fn apagar_previa(app: AppHandle, arquivo: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_previas(|p| p.apagar(&arquivo))).await
}

/// Tira a pasta das prévias de uma pasta que o Apud apagou (R9a, W10).
#[tauri::command]
async fn apagar_previas_da_pasta(app: AppHandle, pasta: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_previas(|p| p.apagar_pasta(&pasta))).await
}

/// Leva as prévias de uma pasta que mudou de nome.
#[tauri::command]
async fn mover_previas_da_pasta(app: AppHandle, de: String, para: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_previas(|p| p.mover_pasta(&de, &para))).await
}

/// O texto dos dados das pastas, ou nada quando ainda não existe.
#[tauri::command]
async fn ler_dados_das_pastas(app: AppHandle) -> Result<Option<String>, String> {
    no_fundo(move || estado(&app).usar_dados_das_pastas(|c| ler_arquivo_dos_dados_das_pastas(c))).await
}

#[tauri::command]
async fn salvar_dados_das_pastas(app: AppHandle, conteudo: String) -> Result<(), String> {
    no_fundo(move || estado(&app).usar_dados_das_pastas(|c| salvar_arquivo_dos_dados_das_pastas(c, &conteudo))).await
}

// As anotações e as etiquetas das obras (R15b): apud_arquivos::Anotacoes.

/// Um arquivo da pasta das anotações: o texto, ou o motivo de não ter aberto.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AnotacoesDoArquivo {
    arquivo: String,
    conteudo: Option<String>,
    erro: Option<String>,
}

/// Um arquivo a gravar, como a interface o manda.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct AnotacoesAGravar {
    arquivo: String,
    conteudo: String,
    versao_de_antes: Option<u32>,
}

/// Só a janela principal grava as anotações: a outra (R15e) manda para ela o que mudou. Duas janelas, cada uma com a sua
/// memória, gravariam uma por cima da outra.
fn so_a_janela_principal(janela: &tauri::WebviewWindow) -> Result<(), String> {
    (janela.label() == JANELA_PRINCIPAL).then_some(()).ok_or_else(|| "só a janela principal grava as anotações".to_string())
}

#[tauri::command]
async fn ler_anotacoes(app: AppHandle) -> Result<Vec<AnotacoesDoArquivo>, String> {
    no_fundo(move || {
        estado(&app).usar_anotacoes(|a| {
            Ok(a.ler()?
                .into_iter()
                .map(|l| {
                    let (conteudo, erro) = match l.conteudo {
                        Ok(c) => (Some(c), None),
                        Err(e) => (None, Some(e)),
                    };
                    AnotacoesDoArquivo { arquivo: l.arquivo, conteudo, erro }
                })
                .collect())
        })
    })
    .await
}

/// Grava tudo o que mudou junto, ou nada. `dia`: a data de hoje no relógio da pessoa, para o nome das cópias. `copiar`: antes,
/// uma cópia de cada arquivo como está agora (uma importação, R15f).
#[tauri::command]
async fn gravar_anotacoes(app: AppHandle, janela: tauri::WebviewWindow, dia: String, gravar: Vec<AnotacoesAGravar>, tirar: Vec<String>, copiar: Option<bool>) -> Result<(), String> {
    so_a_janela_principal(&janela)?;
    let lote = Lote { dia, gravar: gravar.into_iter().map(|g| AGravar { arquivo: g.arquivo, conteudo: g.conteudo, versao_de_antes: g.versao_de_antes }).collect(), tirar, copiar: copiar.unwrap_or(false) };
    no_fundo(move || estado(&app).usar_anotacoes(|a| a.gravar(&lote))).await
}

/// Manda uma página de anotações para a Lixeira do Windows, com uma cópia de segurança antes.
#[tauri::command]
async fn apagar_anotacoes(app: AppHandle, janela: tauri::WebviewWindow, arquivo: String, dia: String) -> Result<(), String> {
    so_a_janela_principal(&janela)?;
    no_fundo(move || estado(&app).usar_anotacoes(|a| a.mandar_para_a_lixeira(&arquivo, &dia, |caminho| trash::delete(caminho).map_err(|e| e.to_string())))).await
}

/// Abre a pasta dos trabalhos no Explorador de Arquivos.
#[tauri::command]
async fn mostrar_pasta(app: AppHandle) -> Result<(), String> {
    no_fundo(move || {
        let raiz = estado(&app).usar(|p| Ok(p.raiz().to_path_buf()))?;
        abrir_com_o_sistema(&raiz)
    })
    .await
}

/// O que a janela de trocar a pasta mostra antes de começar (R6h).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TrocaParaATela {
    antiga: String,
    nova: String,
    trabalhos: usize,
    pastas: usize,
    arquivos_do_apud: bool,
    ficam: Vec<String>,
    conflitos: Vec<String>,
    recusa: Option<String>,
}

impl From<&PlanoDaTroca> for TrocaParaATela {
    fn from(p: &PlanoDaTroca) -> Self {
        TrocaParaATela {
            antiga: p.antiga.display().to_string(),
            nova: p.nova.display().to_string(),
            trabalhos: p.trabalhos,
            pastas: p.pastas,
            arquivos_do_apud: p.arquivos_do_apud,
            ficam: p.ficam.clone(),
            conflitos: p.conflitos.clone(),
            recusa: p.recusa.clone(),
        }
    }
}

/// O que o carregando mostra durante a troca: o arquivo da vez.
#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct AndamentoDaTroca {
    tirando: bool,
    arquivo: String,
    feitos: usize,
    total: usize,
}

/// O nome do aviso que a troca manda à janela a cada arquivo.
const AVISO_DA_TROCA: &str = "apud://troca-da-pasta";

/// "Trocar…" (R6h): a janela do Windows para escolher a pasta nova, começando ao lado da de agora. Nada se a pessoa cancelou.
#[tauri::command]
async fn escolher_pasta_nova(app: AppHandle, estado: State<'_, Estado>) -> Result<Option<String>, String> {
    let mut janela = janela_de_arquivo(&app).set_title("Escolher a pasta dos trabalhos");
    if let Some(mae) = estado.raiz().ok().and_then(|r| r.parent().map(PathBuf::from)) {
        janela = janela.set_directory(mae);
    }
    let Some(escolhida) = janela.blocking_pick_folder() else {
        return Ok(None); // a pessoa cancelou
    };
    Ok(Some(escolhida.into_path().map_err(|e| format!("caminho inválido: {e}"))?.display().to_string()))
}

/// O que a troca para `nova` vai fazer, ou por que não pode (só lê; nada muda).
#[tauri::command]
async fn conferir_pasta_nova(app: AppHandle, nova: String) -> Result<TrocaParaATela, String> {
    no_fundo(move || {
        let e = estado(&app);
        e.fila.na_vez(|| {
            let antiga = e.raiz()?;
            if e.abertos().biblioteca_no_lugar_de_antes {
                return Err(MUDANCA_PENDENTE.into());
            }
            Ok(TrocaParaATela::from(&planejar_a_troca(&antiga, &PathBuf::from(&nova), e.padrao.as_deref())))
        })
    })
    .await
}

const MUDANCA_PENDENTE: &str = "os arquivos do programa ainda estão mudando para a pasta “Arquivos do Apud” (R3g-3). Feche e abra o programa, e tente de novo";

/// Leva tudo para a pasta nova (apud_arquivos::trocar_a_pasta) e passa a usá-la. Roda inteira na fila: nenhuma gravação
/// acontece no meio (a de um trabalho aberto espera, e grava depois na pasta nova). Devolve a pasta nova e o que ficou na
/// antiga (o que não deu para tirar de lá; a pasta nova tem tudo).
#[tauri::command]
async fn trocar_pasta_dos_trabalhos(app: AppHandle, nova: String) -> Result<Vec<String>, String> {
    no_fundo(move || {
        let e = estado(&app);
        e.fila.na_vez(|| {
            let antiga = e.raiz()?;
            if e.abertos().biblioteca_no_lugar_de_antes {
                return Err(MUDANCA_PENDENTE.into());
            }
            let nova = PathBuf::from(&nova);
            // Conferida de novo aqui: entre a janela e o "Levar", algo pode ter aparecido na pasta nova.
            let plano = planejar_a_troca(&antiga, &nova, e.padrao.as_deref());
            let resultado = trocar_a_pasta(
                &plano,
                &mut |a| {
                    let _ = app.emit(AVISO_DA_TROCA, AndamentoDaTroca { tirando: a.fase == Fase::Tirando, arquivo: a.arquivo.to_string(), feitos: a.feitos, total: a.total });
                },
                &mut || {
                    let escolha = e.escolha.as_deref().ok_or("não achei a pasta de configuração do programa para guardar a escolha")?;
                    gravar_pasta_escolhida(escolha, &nova)?;
                    *e.raiz.write().unwrap_or_else(|x| x.into_inner()) = Ok(nova.clone());
                    // Um trabalho aberto continua aberto: o que se sabe do arquivo dele vai junto (R17a).
                    let antes = e.abertos();
                    let mut abertos = abrir_os_lugares(&Ok(nova.clone()));
                    if let Ok(p) = &antes.pasta {
                        abertos.pasta = abertos.pasta.map(|nova| nova.com_os_conhecidos_de(p));
                    }
                    if let (Ok(a), Ok(n)) = (&antes.biblioteca, &mut abertos.biblioteca) {
                        n.conhecida_de(a);
                    }
                    e.lugares.trocar(abertos);
                    Ok(())
                },
            )?;
            Ok(resultado.ficaram)
        })
    })
    .await
}

/// Abre uma pasta (no Explorador) ou um arquivo (no programa padrão, como o leitor de PDF).
fn abrir_com_o_sistema(caminho: &std::path::Path) -> Result<(), String> {
    let programa = if cfg!(windows) { "explorer" } else if cfg!(target_os = "macos") { "open" } else { "xdg-open" };
    std::process::Command::new(programa)
        .arg(caminho)
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("não consegui abrir: {e}"))
}

/// As fontes do Windows que o PDF pode usar. Só estes nomes são aceitos.
const FONTES_ACEITAS: [&str; 16] = [
    "times.ttf", "timesbd.ttf", "timesi.ttf", "timesbi.ttf", "arial.ttf", "arialbd.ttf", "ariali.ttf", "arialbi.ttf",
    "calibri.ttf", "calibrib.ttf", "calibrii.ttf", "calibriz.ttf", "georgia.ttf", "georgiab.ttf", "georgiai.ttf", "georgiaz.ttf",
];

/// Lê uma fonte instalada no Windows (para o PDF sair com a Times New Roman de verdade).
#[tauri::command]
async fn ler_fonte(nome: String) -> Result<Response, String> {
    no_fundo(move || ler_fonte_do_disco(&nome)).await
}

fn ler_fonte_do_disco(nome: &str) -> Result<Response, String> {
    if !FONTES_ACEITAS.contains(&nome) {
        return Err(format!("fonte não aceita: {nome}"));
    }
    let mut pastas = Vec::new();
    if let Some(windir) = std::env::var_os("WINDIR") {
        pastas.push(PathBuf::from(windir).join("Fonts"));
    }
    // Fontes instaladas só para o usuário ficam em outra pasta.
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        pastas.push(PathBuf::from(local).join("Microsoft").join("Windows").join("Fonts"));
    }
    for pasta in pastas {
        if let Ok(dados) = std::fs::read(pasta.join(nome)) {
            return Ok(Response::new(dados));
        }
    }
    Err(format!("a fonte {nome} não está instalada"))
}

/// Lê a imagem que o Word deixou num arquivo temporário ao copiar (16b): o colar traz só o caminho dela.
/// Só lê uma imagem dentro da pasta temporária do sistema (apud_arquivos::ler_imagem_colada).
#[tauri::command]
async fn ler_imagem_colada(caminho: String) -> Result<Response, String> {
    no_fundo(move || ler_imagem_colada_do_disco(&PathBuf::from(caminho), &std::env::temp_dir()).map(Response::new)).await
}

/// O que muda entre um arquivo exportado e outro (o PDF e o Word, 6a-2).
struct Exportacao {
    /// O título da janela "Salvar como".
    titulo: &'static str,
    /// O nome do filtro de arquivos na janela.
    filtro: &'static str,
    /// A extensão, sem o ponto.
    extensao: &'static str,
    /// O nome quando não há nome que sirva.
    sem_nome: &'static str,
    /// O nome do arquivo na mensagem de erro ("o PDF").
    o_que: &'static str,
}

/// A janela do sistema para escolher ou salvar um arquivo, com a janela do Apud como dona (R2d-2, M-8). Sem dona, o Windows a
/// abre pequena, no canto da tela; com ela, abre no meio do Apud e vai para a frente dele. Toda janela de arquivo nasce daqui.
fn janela_de_arquivo(app: &AppHandle) -> FileDialogBuilder<tauri::Wry> {
    let janela = app.dialog().file();
    match app.get_webview_window("main") {
        Some(dona) => janela.set_parent(&dona),
        None => janela,
    }
}

/// Onde a janela "Salvar como" de uma exportação começa: na pasta da última exportação (enquanto o Apud está aberto)
/// e, sem nenhuma, em Documentos\Apud (R0d-4, item 76). As janelas de trazer, levar e do modelo ficam como estão.
fn pasta_da_janela_de_exportar(estado: &Estado, lembrada: Option<PathBuf>) -> Option<PathBuf> {
    let ultimo = estado.ultimo_exportado.lock().unwrap_or_else(|e| e.into_inner()).clone();
    let raiz = estado.raiz().ok();
    pasta_da_exportacao(lembrada.as_deref(), ultimo.as_deref(), raiz.as_deref())
}

/// A pasta onde o Apud lembra que este trabalho foi exportado por último (R6g): vem no cabeçalho "pasta", como o nome.
fn pasta_lembrada(request: &Request<'_>) -> Option<PathBuf> {
    request.headers().get("pasta").and_then(|v| v.to_str().ok()).map(|v| PathBuf::from(percent_decode(v))).filter(|p| !p.as_os_str().is_empty())
}

/// Pergunta onde salvar e grava o arquivo exportado. Ele chega em bytes; o nome sugerido, no
/// cabeçalho "nome". Devolve onde ficou, ou nada se a pessoa cancelou.
async fn exportar_arquivo(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>, e: Exportacao) -> Result<Option<String>, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err(format!("{} não chegou", e.o_que));
    };
    let nome = request
        .headers()
        .get("nome")
        .and_then(|v| v.to_str().ok())
        .map(|v| percent_decode(v))
        .unwrap_or_else(|| e.sem_nome.into());
    let nome = nome_sugerido(&nome, e.sem_nome);
    let mut janela = janela_de_arquivo(&app).set_title(e.titulo).set_file_name(&nome).add_filter(e.filtro, &[e.extensao]);
    if let Some(pasta) = pasta_da_janela_de_exportar(&estado, pasta_lembrada(&request)) {
        janela = janela.set_directory(pasta);
    }
    let Some(escolhido) = janela.blocking_save_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let mut destino = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    if destino.extension().map_or(true, |x| !x.eq_ignore_ascii_case(e.extensao)) {
        destino.set_extension(e.extensao);
    }
    gravar_atomico(&destino, bytes).map_err(|erro| format!("não consegui salvar {}: {}", e.o_que, traduzir_erro(&erro)))?;
    *estado.ultimo_exportado.lock().unwrap_or_else(|e| e.into_inner()) = Some(destino.clone());
    Ok(Some(destino.display().to_string()))
}

/// Pergunta onde salvar e grava o PDF (ou o PDF/A).
#[tauri::command]
async fn exportar_pdf(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let e = Exportacao { titulo: "Salvar o PDF", filtro: "PDF", extensao: "pdf", sem_nome: "Trabalho sem título.pdf", o_que: "o PDF" };
    exportar_arquivo(app, estado, request, e).await
}

/// Pergunta onde salvar e grava o documento do Word (6a-2).
#[tauri::command]
async fn exportar_docx(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let e = Exportacao { titulo: "Salvar o documento do Word", filtro: "Documento do Word", extensao: "docx", sem_nome: "Trabalho sem título.docx", o_que: "o documento do Word" };
    exportar_arquivo(app, estado, request, e).await
}

/// Pergunta onde salvar e grava todas as anotações num arquivo só, para levar a outro computador (R15f).
#[tauri::command]
async fn exportar_todas_as_anotacoes(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let e = Exportacao { titulo: "Exportar todas as anotações", filtro: "Anotações do Apud Editor", extensao: "apudnotas", sem_nome: "Anotações.apudnotas", o_que: "as anotações" };
    exportar_arquivo(app, estado, request, e).await
}

/// Pergunta onde salvar e grava o Markdown, só o .md (6d).
#[tauri::command]
async fn exportar_markdown(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let e = Exportacao { titulo: "Salvar o Markdown", filtro: "Markdown", extensao: "md", sem_nome: "Trabalho sem título.md", o_que: "o Markdown" };
    exportar_arquivo(app, estado, request, e).await
}

/// Pergunta onde salvar e grava o .zip do Markdown, com o .md, as imagens e o .bib (6d).
#[tauri::command]
async fn exportar_markdown_zip(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let e = Exportacao { titulo: "Salvar o Markdown e os arquivos dele", filtro: "Arquivo compactado", extensao: "zip", sem_nome: "Trabalho sem título.zip", o_que: "o arquivo compactado do Markdown" };
    exportar_arquivo(app, estado, request, e).await
}

/// Pergunta onde salvar o .md e grava ao lado dele as imagens e o .bib (6d). O corpo é o
/// pacote da interface (`ler_pacote`): o primeiro arquivo é o .md; os outros vão para os
/// caminhos relativos à pasta que a pessoa escolheu.
#[tauri::command]
async fn exportar_markdown_pasta(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("o Markdown não chegou".into());
    };
    let arquivos = ler_pacote(bytes)?;
    let nome = request.headers().get("nome").and_then(|v| v.to_str().ok()).map(|v| percent_decode(v)).unwrap_or_else(|| "Trabalho sem título.md".into());
    let nome = nome_sugerido(&nome, "Trabalho sem título.md");
    let mut janela = janela_de_arquivo(&app).set_title("Salvar o Markdown e os arquivos dele").set_file_name(&nome).add_filter("Markdown", &["md"]);
    if let Some(pasta) = pasta_da_janela_de_exportar(&estado, pasta_lembrada(&request)) {
        janela = janela.set_directory(pasta);
    }
    let Some(escolhido) = janela.blocking_save_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let mut destino = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    if destino.extension().map_or(true, |x| !x.eq_ignore_ascii_case("md")) {
        destino.set_extension("md");
    }
    gravar_pacote_ao_lado(&destino, &arquivos).map_err(|erro| format!("não consegui salvar o Markdown: {}", traduzir_erro(&erro)))?;
    *estado.ultimo_exportado.lock().unwrap_or_else(|e| e.into_inner()) = Some(destino.clone());
    Ok(Some(destino.display().to_string()))
}

/// O texto chega em bytes; o nome sugerido, no cabeçalho "nome". Devolve onde ficou, ou nada se a pessoa cancelou.
#[tauri::command]
async fn mandar_modelo(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(texto) = request.body() else {
        return Err("o modelo não chegou".into());
    };
    let nome = request
        .headers()
        .get("nome")
        .and_then(|v| v.to_str().ok())
        .map(|v| percent_decode(v))
        .unwrap_or_else(|| format!("Modelo{EXTENSAO_DO_MODELO}"));
    let nome = nome_sugerido(&nome, &format!("Modelo{EXTENSAO_DO_MODELO}"));
    let mut janela = janela_de_arquivo(&app).set_title("Mandar o modelo").set_file_name(&nome).add_filter("Modelo do Apud Editor", &["apudmodelo"]);
    if let Ok(raiz) = estado.raiz() {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhido) = janela.blocking_save_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let mut destino = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    if destino.extension().map_or(true, |e| !e.eq_ignore_ascii_case("apudmodelo")) {
        let mut nome = destino.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        nome.push_str(EXTENSAO_DO_MODELO);
        destino.set_file_name(nome);
    }
    gravar_atomico(&destino, texto).map_err(|e| format!("não consegui salvar o modelo: {}", traduzir_erro(&e)))?;
    Ok(Some(destino.display().to_string()))
}

/// "Salvar uma cópia em…" (R8b): quando o trabalho não está sendo salvo, a janela "Salvar como" e o .apud inteiro onde a
/// pessoa escolher. O texto chega em bytes; o nome sugerido, no cabeçalho "nome". Devolve onde ficou, ou nada se a
/// pessoa cancelou. A janela começa na pasta dos trabalhos, se ela ainda existe (a falha pode ser a pasta que sumiu).
#[tauri::command]
async fn salvar_copia_do_trabalho(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(texto) = request.body() else {
        return Err("o texto do trabalho não chegou".into());
    };
    let nome = request.headers().get("nome").and_then(|v| v.to_str().ok()).map(|v| percent_decode(v)).unwrap_or_else(|| "Trabalho sem título.apud".into());
    let nome = nome_sugerido(&nome, "Trabalho sem título.apud");
    let mut janela = janela_de_arquivo(&app).set_title("Salvar uma cópia do trabalho").set_file_name(&nome).add_filter("Trabalho do Apud Editor", &["apud"]);
    if let Some(raiz) = estado.raiz().ok().filter(|r| r.is_dir()) {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhido) = janela.blocking_save_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let destino = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    let texto = texto.clone();
    no_fundo(move || gravar_copia_do_trabalho(&destino, &texto)).await.map(|onde| Some(onde.display().to_string()))
}

/// O arquivo de modelo que a pessoa escolheu para importar (parte 4b-3).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ModeloEscolhido {
    arquivo: String,
    conteudo: String,
}

/// Pergunta qual arquivo de modelo importar (janela "Abrir" do Windows) e o lê. Nada se a pessoa cancelou.
#[tauri::command]
async fn escolher_modelo(app: AppHandle, estado: State<'_, Estado>) -> Result<Option<ModeloEscolhido>, String> {
    let mut janela = janela_de_arquivo(&app).set_title("Importar um modelo").add_filter("Modelo do Apud Editor", &["apudmodelo"]);
    if let Ok(raiz) = estado.raiz() {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhido) = janela.blocking_pick_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let caminho = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    let arquivo = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let conteudo = ler_modelo_de_fora(&caminho)?;
    Ok(Some(ModeloEscolhido { arquivo, conteudo }))
}

/// Pergunta onde salvar e grava um arquivo com as obras (CSL-JSON, BibTeX ou RIS) para levar a outro
/// programa (parte 5f-4b). O texto chega em bytes; o nome sugerido, no cabeçalho "nome". Devolve onde
/// ficou, ou nada se a pessoa cancelou.
#[tauri::command]
async fn mandar_obras(app: AppHandle, estado: State<'_, Estado>, request: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(texto) = request.body() else {
        return Err("as obras não chegaram".into());
    };
    let nome = request
        .headers()
        .get("nome")
        .and_then(|v| v.to_str().ok())
        .map(|v| percent_decode(v))
        .unwrap_or_else(|| "Obras.json".to_string());
    let nome = nome_sugerido(&nome, "Obras.json");
    // O tipo do arquivo (o nome do filtro e as extensões) vem da interface, que tem a lista dos formatos (A-M10).
    let filtro = request.headers().get("filtro").and_then(|v| v.to_str().ok()).map(percent_decode).filter(|f| !f.trim().is_empty());
    let extensoes = request.headers().get("extensoes").and_then(|v| v.to_str().ok()).map(extensoes_da_lista).unwrap_or_default();
    let (Some(nome_do_filtro), false) = (filtro, extensoes.is_empty()) else {
        return Err("o tipo do arquivo das obras não chegou".into());
    };
    let refs: Vec<&str> = extensoes.iter().map(String::as_str).collect();
    let mut janela = janela_de_arquivo(&app).set_title("Levar as obras").set_file_name(&nome).add_filter(&nome_do_filtro, &refs);
    if let Ok(raiz) = estado.raiz() {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhido) = janela.blocking_save_file() else {
        return Ok(None); // a pessoa cancelou
    };
    let mut destino = escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?;
    if destino.extension().map_or(true, |e| !extensoes.iter().any(|x| e.eq_ignore_ascii_case(x))) {
        let mut nome = destino.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        nome.push('.');
        nome.push_str(&extensoes[0]);
        destino.set_file_name(nome);
    }
    gravar_atomico(&destino, texto).map_err(|e| format!("não consegui salvar as obras: {}", traduzir_erro(&e)))?;
    Ok(Some(destino.display().to_string()))
}

/// Pergunta qual arquivo (e o que vai com ele) vira um trabalho novo, em "A partir de um arquivo…" (R2d-2, M-6), e o lê. O título da
/// janela, o nome do filtro e as extensões chegam da interface, que tem a lista dos formatos (src/trazer/texto/abrir.ts). A resposta é
/// o bloco de bytes de `empacotar_escolha`; vazio quando a pessoa cancelou.
#[tauri::command]
async fn escolher_arquivos_para_abrir(app: AppHandle, estado: State<'_, Estado>, titulo: String, filtro: String, extensoes: Vec<String>) -> Result<Response, String> {
    let extensoes = extensoes_validas(&extensoes);
    if extensoes.is_empty() {
        return Err("os tipos de arquivo que o programa abre não chegaram".into());
    }
    let refs: Vec<&str> = extensoes.iter().map(String::as_str).collect();
    let mut janela = janela_de_arquivo(&app).set_title(&titulo).add_filter(&filtro, &refs);
    if let Ok(raiz) = estado.raiz() {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhidos) = janela.blocking_pick_files() else {
        return Ok(Response::new(Vec::<u8>::new())); // a pessoa cancelou
    };
    let mut caminhos = Vec::with_capacity(escolhidos.len());
    for escolhido in escolhidos {
        caminhos.push(escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?);
    }
    let arquivos = ler_arquivos_para_abrir(&caminhos, &extensoes)?;
    Ok(Response::new(empacotar_escolha(&arquivos)))
}

/// Pergunta o que trazer (janela "Abrir" do Windows) e o lê: um arquivo de obras (CSL-JSON, BibTeX ou RIS,
/// parte 5f-4b) ou, desde a 5f-5a, vários PDFs para o Apud achar o DOI e buscar a obra. A resposta é um bloco
/// de bytes (formato em `empacotar_escolha`, que a interface desempacota); vazio quando a pessoa cancelou.
#[tauri::command]
async fn escolher_obras(app: AppHandle, estado: State<'_, Estado>, filtro: String, extensoes: Vec<String>) -> Result<Response, String> {
    // Quais são os formatos de obras, a interface diz (src/trazer/arquivo.ts, A-M10); o PDF o Rust acrescenta.
    let extensoes = extensoes_validas(&extensoes);
    if extensoes.is_empty() {
        return Err("os tipos de arquivo de obras não chegaram".into());
    }
    let mut todas: Vec<&str> = extensoes.iter().map(String::as_str).collect();
    todas.push("pdf");
    let mut janela = janela_de_arquivo(&app).set_title("Trazer obras ou PDFs").add_filter(&filtro, &todas);
    if let Ok(raiz) = estado.raiz() {
        janela = janela.set_directory(raiz);
    }
    let Some(escolhidos) = janela.blocking_pick_files() else {
        return Ok(Response::new(Vec::<u8>::new())); // a pessoa cancelou
    };
    let mut caminhos = Vec::with_capacity(escolhidos.len());
    for escolhido in escolhidos {
        caminhos.push(escolhido.into_path().map_err(|e| format!("caminho inválido: {e}"))?);
    }
    let arquivos = ler_escolha_de_obras(&caminhos, &extensoes)?;
    Ok(Response::new(empacotar_escolha(&arquivos)))
}

/// Mostra um arquivo no Explorador de Arquivos, já escolhido; se ele não está mais lá, abre a pasta dele (R6g). Serve ao
/// "Mostrar na pasta" do menu Arquivo, do "⋯" da lista de trabalhos, do aviso de depois de exportar e da janela Exportar.
#[tauri::command]
async fn mostrar_arquivo(caminho: String) -> Result<(), String> {
    no_fundo(move || {
        let (alvo, escolher) = onde_mostrar(Path::new(&caminho))?;
        if escolher {
            mostrar_escolhido(&alvo)
        } else {
            abrir_com_o_sistema(&alvo)
        }
    })
    .await
}

/// O Explorador na pasta do arquivo, com ele escolhido (W26). A linha vai pronta (`raw_arg`), sem as aspas que o Rust
/// poria em volta de `/select,…` quando o nome tem espaço: com elas, o Explorador abria Documentos
/// (apud_arquivos::linha_do_explorador explica e tem os testes).
#[cfg(windows)]
fn mostrar_escolhido(alvo: &Path) -> Result<(), String> {
    use std::os::windows::process::CommandExt;
    std::process::Command::new("explorer").raw_arg(linha_do_explorador(alvo)).spawn().map(|_| ()).map_err(|e| format!("não consegui abrir: {e}"))
}

/// Fora do Windows (só no desenvolvimento), a pasta do arquivo.
#[cfg(not(windows))]
fn mostrar_escolhido(alvo: &Path) -> Result<(), String> {
    let _ = linha_do_explorador;
    abrir_com_o_sistema(alvo.parent().unwrap_or(alvo))
}

/// O nome do aviso que a interface ouve quando chega um pedido de abrir um .apud com o Apud aberto (W25). O aviso não
/// leva o caminho: a interface o pega com `trabalho_pedido_ao_abrir`, que serve também ao pedido da linha de comando.
const AVISO_DO_PEDIDO: &str = "pedido-de-abrir";

/// O .apud que o Windows pediu para abrir (W25), uma vez só: o caminho e, se o arquivo é um trabalho da pasta dos
/// trabalhos, o nome dele na lista ("Pasta/Trabalho.apud"). Sem pedido, nada.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TrabalhoPedido {
    caminho: String,
    na_pasta: Option<String>,
}

#[tauri::command]
async fn trabalho_pedido_ao_abrir(app: AppHandle) -> Result<Option<TrabalhoPedido>, String> {
    no_fundo(move || {
        let e = estado(&app);
        let Some(caminho) = e.pedido.lock().unwrap_or_else(|e| e.into_inner()).take() else {
            return Ok(None);
        };
        *e.pedido_pego.lock().unwrap_or_else(|e| e.into_inner()) = Some(caminho.clone());
        // Sem a pasta dos trabalhos, o arquivo conta como de fora.
        let na_pasta = e.usar(|p| Ok(p.trabalho_do_caminho(&caminho))).unwrap_or(None);
        Ok(Some(TrabalhoPedido { caminho: caminho.to_string_lossy().into_owned(), na_pasta }))
    })
    .await
}

/// Lê o .apud de fora da pasta dos trabalhos que o Windows pediu para abrir (W25), para a interface conferir e fazer a
/// cópia. Só o arquivo do último pedido: a página não lê, por aqui, outro arquivo do computador.
#[tauri::command]
async fn ler_trabalho_de_fora(app: AppHandle, caminho: String) -> Result<String, String> {
    no_fundo(move || {
        let pego = estado(&app).pedido_pego.lock().unwrap_or_else(|e| e.into_inner()).clone();
        if pego.as_deref() != Some(Path::new(&caminho)) {
            return Err("esse arquivo não foi pedido pelo Windows".into());
        }
        ler_o_trabalho_de_fora(Path::new(&caminho))
    })
    .await
}

#[tauri::command]
async fn abrir_exportado(estado: State<'_, Estado>) -> Result<(), String> {
    let caminho = estado.ultimo_exportado.lock().unwrap_or_else(|e| e.into_inner()).clone();
    match caminho {
        Some(c) => abrir_com_o_sistema(&c),
        None => Err("nada foi exportado ainda".into()),
    }
}

/// O que a interface recebe de uma página da internet (5f-5b).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PaginaLida {
    status: u16,
    tipo: String,
    endereco_final: String,
    texto: String,
}

/// O "User-Agent" do Apud: o nome, a versão e onde achar quem é (o Crossref pede um contato).
fn user_agent_do_apud(app: &AppHandle) -> String {
    format!("Apud/{} (editor de texto academico; +https://github.com/apud-editor/apud)", app.package_info().version)
}

/// Lê uma página (ou o JSON de um serviço) da internet. A lógica e os limites (só http e https, só GET, o tempo, o
/// tamanho, os redirecionamentos e a recusa da rede local) moram em apud-leitor (pasta leitor/), com testes.
/// O erro volta como um código curto que a interface traduz: "invalido", "rede-local", "sem-internet", "demorou",
/// "grande-demais" ou "redirecionamentos".
#[tauri::command]
async fn ler_pagina(app: AppHandle, endereco: String, aceitar: String) -> Result<PaginaLida, String> {
    let opcoes = OpcoesDoLeitor::novo(user_agent_do_apud(&app), aceitar);
    // O pedido espera pela rede: sai da fila principal para não travar a janela.
    tauri::async_runtime::spawn_blocking(move || ler_pagina_da_internet(&endereco, &opcoes))
        .await
        .map_err(|_| "sem-internet".to_string())?
        .map(|p| PaginaLida { status: p.status, tipo: p.tipo, endereco_final: p.endereco_final, texto: p.texto })
        .map_err(|e| e.codigo().to_string())
}

/// Desfaz o "%20" e companhia do nome que veio da interface (encodeURIComponent).
fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut saida = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if let Some(b) = s.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok()) {
                saida.push(b);
                i += 3;
                continue;
            }
        }
        saida.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&saida).into_owned()
}

/// A barreira dos comandos (R15e): cada janela só chama os dela. As permissões do Tauri (`capabilities/`) não valem para os
/// comandos do próprio programa. A regra e o teste moram em apud-arquivos (`janelas.rs`).
fn so_o_que_a_janela_pode(comandos: impl Fn(tauri::ipc::Invoke) -> bool + Send + Sync + 'static) -> impl Fn(tauri::ipc::Invoke) -> bool + Send + Sync + 'static {
    move |chamada| {
        if !pode_chamar(chamada.message.webview_ref().label(), chamada.message.command()) {
            let recusa = format!("esta janela não pode chamar {}", chamada.message.command());
            chamada.resolver.reject(recusa);
            return true;
        }
        comandos(chamada)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Uma janela só do Apud (R0c-4, B-D4): abrir o Apud de novo traz para a frente a janela que já está aberta,
        // em vez de abrir outra que gravaria o trabalho e a biblioteca por cima desta. Tem de ser o primeiro plugin.
        // Com dois cliques num .apud e o Apud já aberto (W25), o pedido vem por aqui: a janela vem para a frente e a
        // interface abre o trabalho (salvando antes o que estava aberto).
        .plugin(tauri_plugin_single_instance::init(|app, argumentos, pasta| {
            anotar_lendo::trazer_a_principal(app);
            if let Some(caminho) = trabalho_pedido(&argumentos, Some(Path::new(&pasta))) {
                if let Some(e) = app.try_state::<Estado>() {
                    *e.pedido.lock().unwrap_or_else(|e| e.into_inner()) = Some(caminho);
                    let _ = app.emit(AVISO_DO_PEDIDO, ());
                }
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        // Abre no navegador os endereços da janela "Sobre o Apud" (17b); a permissão só deixa abrir endereços da internet.
        .plugin(tauri_plugin_opener::init())
        // Procura, baixa e instala a versão nova (R12c): só pelos comandos de atualizacao.rs.
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(atualizacao::Atualizacao::default())
        .manage(anotar_lendo::PopUp::default())
        // O pop-up "Anotar lendo" (R15e) fecha junto com a janela principal, por qualquer caminho.
        .on_window_event(anotar_lendo::ao_acontecer)
        .setup(|app| {
            // A janela principal nasce escondida e aparece com a tela desenhada (R18b).
            aparecer::preparar(app);
            // A pasta dos trabalhos: no Windows, Documentos\Apud. Os outros lugares saem dela (R3g-3).
            // Se a pessoa trocou a pasta nas Preferências (R6h), a escolhida, guardada na pasta de configuração do programa.
            let padrao = app.path().document_dir().map(|d| d.join("Apud")).map_err(|e| format!("não encontrei a pasta Documentos: {e}"));
            let escolha = app.path().app_config_dir().ok().map(|d| d.join(ARQUIVO_DA_PASTA_ESCOLHIDA));
            let raiz = match escolha.as_deref().and_then(ler_pasta_escolhida) {
                Some(escolhida) => Ok(escolhida),
                None => padrao.clone(),
            };
            // O .apud dos dois cliques no Explorador (W25), quando o Apud abre por ele.
            let argumentos: Vec<String> = std::env::args().collect();
            let pedido = trabalho_pedido(&argumentos, std::env::current_dir().ok().as_deref());
            app.manage(Estado {
                raiz: RwLock::new(raiz),
                padrao: padrao.ok(),
                escolha,
                lugares: UmaVezAberto::default(),
                fila: Fila::default(),
                ultimo_exportado: Mutex::new(None),
                pedido: Mutex::new(pedido),
                pedido_pego: Mutex::new(None),
            });
            // Os lugares abrem já, longe do fio da janela: a janela aparece sem esperar a mudança dos arquivos de antes, e
            // o primeiro pedido de arquivo espera na fila até ela terminar.
            let app = app.handle().clone();
            tauri::async_runtime::spawn_blocking(move || {
                let e = estado(&app);
                e.fila.na_vez(|| {
                    let _ = e.abertos();
                })
            });
            Ok(())
        })
        .invoke_handler(so_o_que_a_janela_pode(tauri::generate_handler![
            aparecer::a_tela_esta_pronta,
            anotar_lendo::abrir_anotar_lendo,
            anotar_lendo::arrumar_anotar_lendo,
            anotar_lendo::arrastar_anotar_lendo,
            anotar_lendo::fechar_anotar_lendo,
            anotar_lendo::mostrar_o_programa,
            atualizacao::recebe_versoes_de_teste,
            atualizacao::procurar_atualizacao,
            atualizacao::baixar_atualizacao,
            atualizacao::instalar_atualizacao,
            pasta_dos_trabalhos,
            listar_trabalhos,
            ler_trabalho,
            criar_trabalho,
            listar_pastas,
            criar_pasta,
            renomear_pasta,
            apagar_pasta,
            mover_trabalho,
            salvar_trabalho,
            apagar_trabalho,
            guardar_copia_do_trabalho,
            salvar_copia_do_trabalho,
            renomear_trabalho,
            pasta_dos_modelos,
            listar_modelos,
            ler_modelo,
            criar_modelo,
            salvar_modelo,
            renomear_modelo,
            apagar_modelo,
            ler_biblioteca,
            salvar_biblioteca,
            guardar_biblioteca_estragada,
            copiar_biblioteca,
            biblioteca_no_lugar_de_antes,
            listar_previas,
            ler_previa,
            guardar_previa,
            mover_previa,
            mover_previas_da_pasta,
            apagar_previa,
            apagar_previas_da_pasta,
            ler_dados_das_pastas,
            salvar_dados_das_pastas,
            ler_anotacoes,
            gravar_anotacoes,
            apagar_anotacoes,
            mostrar_pasta,
            escolher_pasta_nova,
            conferir_pasta_nova,
            trocar_pasta_dos_trabalhos,
            ler_fonte,
            ler_imagem_colada,
            exportar_pdf,
            exportar_docx,
            exportar_todas_as_anotacoes,
            exportar_markdown,
            exportar_markdown_zip,
            exportar_markdown_pasta,
            mandar_modelo,
            escolher_modelo,
            mandar_obras,
            escolher_obras,
            escolher_arquivos_para_abrir,
            abrir_exportado,
            mostrar_arquivo,
            trabalho_pedido_ao_abrir,
            ler_trabalho_de_fora,
            ler_pagina
        ]))
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o Apud Editor");
}
