// O programa se atualiza (R12c): procurar, baixar e instalar, pelo plugin oficial (tauri-plugin-updater).
// As regras (os endereços, o que é mais novo, o que é recusado) moram em apud-atualizacao, com testes próprios. A
// interface diz só a versão que a pessoa aceitou: nunca um canal nem um endereço. As permissões do plugin não estão em
// capabilities/: a página não fala com ele direto, só com os comandos daqui.

use super::{estado, no_fundo, user_agent_do_apud};
use apud_atualizacao::{conferir_assinatura, e_mais_nova, instalador_e_daqui, Canal, Recusa};
use apud_leitor::{ler_pagina, Opcoes};
use serde::Serialize;
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::{Error, Update, UpdaterExt};

/// O que já se achou e o que já se baixou, à espera do próximo passo.
#[derive(Default)]
pub struct Atualizacao {
    achada: Mutex<Option<Update>>,
    baixada: Mutex<Option<(Update, Vec<u8>)>>,
}

/// O aviso que a interface ouve enquanto o instalador desce: quanto já veio, de 0 a 100.
const AVISO_DO_ANDAMENTO: &str = "apud://baixando-a-atualizacao";

#[derive(Serialize, Clone)]
struct Andamento {
    porcento: u8,
}

/// Sem resposta por este tempo, a procura (ou o download, entre um pedaço e outro) desiste.
const ESPERA: Duration = Duration::from_secs(30);

fn da_vez<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// O canal deste computador, olhado de novo a cada vez.
fn canal_daqui(app: &AppHandle) -> Canal {
    Canal::da_pasta(app.path().app_config_dir().ok().as_deref())
}

/// Este computador recebe versões de teste? Só para a janela "Sobre" dizer.
#[tauri::command]
pub async fn recebe_versoes_de_teste(app: AppHandle) -> bool {
    canal_daqui(&app) == Canal::Teste
}

/// Há uma versão mais nova? Devolve o número dela, ou nada.
#[tauri::command]
pub async fn procurar_atualizacao(app: AppHandle) -> Result<Option<String>, String> {
    let canal = canal_daqui(&app);
    let endereco = canal.endereco().parse().map_err(|_| "endereço inválido".to_string())?;
    let procura = app
        .updater_builder()
        .endpoints(vec![endereco])
        .map_err(|e| e.to_string())?
        .timeout(ESPERA)
        .configure_client(|c| c.connect_timeout(ESPERA).read_timeout(ESPERA))
        .version_comparator(|instalada, anunciada| e_mais_nova(&instalada.to_string(), &anunciada.version.to_string()))
        .build()
        .map_err(|e| e.to_string())?;
    let achada = match procura.check().await {
        Ok(achada) => achada,
        // O plugin não diz qual foi a resposta. Antes da primeira versão liberada, é 404: "sem novidade", e não uma falha.
        Err(Error::ReleaseNotFound) if canal == Canal::Normal && nada_publicado(&app, canal).await => None,
        Err(e) => return Err(e.to_string()),
    };
    if achada.as_ref().is_some_and(|a| !instalador_e_daqui(a.download_url.as_str())) {
        return Err("o instalador anunciado não é deste programa".into());
    }
    let versao = achada.as_ref().map(|a| a.version.clone());
    *da_vez(&app.state::<Atualizacao>().achada) = achada;
    Ok(versao)
}

/// O endereço do canal responde 404?
async fn nada_publicado(app: &AppHandle, canal: Canal) -> bool {
    let opcoes = Opcoes::novo(user_agent_do_apud(app), "application/json");
    tauri::async_runtime::spawn_blocking(move || ler_pagina(canal.endereco(), &opcoes).is_ok_and(|p| p.status == 404)).await.unwrap_or(false)
}

/// Baixa o instalador da versão que a pessoa aceitou e confere a assinatura. Nada é instalado aqui.
#[tauri::command]
pub async fn baixar_atualizacao(app: AppHandle, versao: String) -> Result<(), String> {
    let e = app.state::<Atualizacao>();
    if da_vez(&e.baixada).as_ref().is_some_and(|(a, _)| a.version == versao) {
        return Ok(()); // já está aqui (a instalação de antes não pôde começar)
    }
    let achada = da_vez(&e.achada).clone().filter(|a| a.version == versao).ok_or("a versão nova não está mais disponível")?;
    let (mut veio, mut dito) = (0u64, 0u8);
    let avisar = app.clone();
    let bytes = achada
        .download(
            move |pedaco, total| {
                veio += pedaco as u64;
                let porcento = total.filter(|t| *t > 0).map_or(0, |t| (veio * 100 / t).min(100) as u8);
                if porcento > dito {
                    dito = porcento;
                    let _ = avisar.emit(AVISO_DO_ANDAMENTO, Andamento { porcento });
                }
            },
            || {},
        )
        .await
        .map_err(|e| match e {
            Error::Minisign(_) | Error::Base64(_) | Error::SignatureUtf8(_) => NAO_CONFERE.to_string(),
            Error::SignedVersionMismatch { .. } | Error::MissingSignedVersion => OUTRA_VERSAO.to_string(),
            _ => "a internet falhou no meio do caminho".to_string(),
        })?;
    // De novo, à parte do plugin: um descuido na configuração dele não abre a porta (apud-atualizacao, com testes).
    let chave = app.config().plugins.0.get("updater").and_then(|u| u.get("pubkey")).and_then(|k| k.as_str()).unwrap_or_default().to_string();
    conferir_assinatura(&bytes, &achada.signature, &chave, &versao).map_err(|r| match r {
        Recusa::AssinaturaNaoConfere => NAO_CONFERE.to_string(),
        Recusa::OutraVersao => OUTRA_VERSAO.to_string(),
    })?;
    *da_vez(&e.baixada) = Some((achada, bytes));
    Ok(())
}

const NAO_CONFERE: &str = "o arquivo que veio não passou na conferência de segurança";
const OUTRA_VERSAO: &str = "o arquivo que veio é de outra versão";

/// Instala o que foi baixado. No Windows, o plugin abre o instalador e encerra o programa na hora: a interface já gravou
/// tudo antes de chamar (src/atualizacao/). Roda na fila dos arquivos: nenhuma gravação nem a troca da pasta fica no meio.
#[tauri::command]
pub async fn instalar_atualizacao(app: AppHandle, versao: String) -> Result<(), String> {
    no_fundo(move || {
        estado(&app).fila.na_vez(|| {
            let e = app.state::<Atualizacao>();
            let baixada = da_vez(&e.baixada);
            let (achada, bytes) = baixada.as_ref().filter(|(a, _)| a.version == versao).ok_or("a versão nova não foi baixada")?;
            achada.install(bytes).map_err(|_| "o Windows não deixou o instalador abrir".to_string())
        })
    })
    .await
}
