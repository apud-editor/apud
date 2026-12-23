// A janela do pop-up "Anotar lendo" (R15e): a segunda janela do programa. Fica por cima dos outros programas, fora da barra de
// tarefas, e é sempre do tamanho do que mostra: uma parte transparente roubaria os cliques do PDF que está embaixo.
//
// Ela não lê nem grava nada: fala com a janela principal por avisos (src/anotacoes/lendo/conversa.ts) e só chama os comandos
// daqui (a barreira está em lib.rs). Onde ela fica na tela, e para onde cresce, é conta de apud-arquivos (`janelas.rs`).

use apud_arquivos::{ao_soltar, onde_fica, Lugar, Monitor, Retangulo, JANELA_DE_ANOTAR, JANELA_PRINCIPAL};
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};

#[derive(Default)]
pub struct PopUp {
    /// Aberto pelo teclado: a janela recebe o teclado quando aparecer.
    com_o_teclado: AtomicBool,
    /// Sendo arrastado: a distância do canto da janela até o mouse.
    pego_em: Mutex<Option<(i32, i32)>>,
}

/// O lugar, como a interface o guarda.
#[derive(Serialize, Deserialize, Clone, Copy)]
pub struct LugarNaTela {
    x: i32,
    y: i32,
    direita: bool,
    baixo: bool,
}
impl From<Lugar> for LugarNaTela {
    fn from(l: Lugar) -> Self {
        LugarNaTela { x: l.x, y: l.y, direita: l.direita, baixo: l.baixo }
    }
}
impl From<LugarNaTela> for Lugar {
    fn from(l: LugarNaTela) -> Self {
        Lugar { x: l.x, y: l.y, direita: l.direita, baixo: l.baixo }
    }
}

fn mensagem(e: tauri::Error) -> String {
    e.to_string()
}

/// Os monitores, com o principal na frente.
fn monitores(janela: &WebviewWindow) -> Result<Vec<Monitor>, String> {
    let principal = janela.primary_monitor().map_err(mensagem)?.map(|m| *m.position());
    let mut todos: Vec<_> = janela.available_monitors().map_err(mensagem)?;
    todos.sort_by_key(|m| Some(*m.position()) != principal);
    Ok(todos
        .iter()
        .map(|m| {
            let (p, t, l) = (m.position(), m.size(), m.work_area());
            Monitor {
                inteiro: Retangulo { x: p.x, y: p.y, largura: t.width as i32, altura: t.height as i32 },
                livre: Retangulo { x: l.position.x, y: l.position.y, largura: l.size.width as i32, altura: l.size.height as i32 },
                escala: m.scale_factor(),
            }
        })
        .collect())
}

/// Onde a janela está agora.
fn onde_esta(janela: &WebviewWindow) -> Result<Retangulo, String> {
    let (p, t) = (janela.outer_position().map_err(mensagem)?, janela.outer_size().map_err(mensagem)?);
    Ok(Retangulo { x: p.x, y: p.y, largura: t.width as i32, altura: t.height as i32 })
}

/// O lugar e o tamanho numa chamada só, sem tirar o teclado do programa que a pessoa está usando: em duas, a janela pularia ao
/// crescer para cima ou para a esquerda.
#[cfg(windows)]
fn por(janela: &WebviewWindow, r: Retangulo) -> Result<(), String> {
    use windows::Win32::UI::WindowsAndMessaging::{SetWindowPos, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_NOZORDER};
    let hwnd = janela.hwnd().map_err(mensagem)?;
    // SAFETY: a janela é desta, e está viva: o comando veio dela.
    unsafe { SetWindowPos(hwnd, None, r.x, r.y, r.largura, r.altura, SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOACTIVATE) }.map_err(|e| e.to_string())
}
#[cfg(not(windows))]
fn por(janela: &WebviewWindow, r: Retangulo) -> Result<(), String> {
    janela.set_size(tauri::PhysicalSize::new(r.largura as u32, r.altura as u32)).map_err(mensagem)?;
    janela.set_position(PhysicalPosition::new(r.x, r.y)).map_err(mensagem)
}

/// A janela principal vem para a frente, mesmo minimizada.
pub fn trazer_a_principal(app: &AppHandle) {
    if let Some(janela) = app.get_webview_window(JANELA_PRINCIPAL) {
        let _ = janela.unminimize();
        let _ = janela.show();
        let _ = janela.set_focus();
    }
}

/// A principal fechou, por qualquer caminho: o pop-up fecha junto. Sozinho, ele deixaria o programa aberto sem janela, e os dois
/// cliques num .apud não abririam mais nada.
pub fn ao_acontecer(janela: &Window, evento: &WindowEvent) {
    if matches!(evento, WindowEvent::Destroyed) && janela.label() == JANELA_PRINCIPAL {
        if let Some(pop_up) = janela.app_handle().get_webview_window(JANELA_DE_ANOTAR) {
            let _ = pop_up.destroy();
        }
    }
}

/// Abre o pop-up; se já está aberto, ele fica. A janela nasce escondida e aparece quando souber o tamanho
/// (`arrumar_anotar_lendo`). `com_o_teclado`: quem abriu usou o teclado, e continua nele no pop-up; com o mouse, nada tira o
/// teclado de onde está.
#[tauri::command]
pub async fn abrir_anotar_lendo(app: AppHandle, pop_up: State<'_, PopUp>, com_o_teclado: bool) -> Result<(), String> {
    if let Some(janela) = app.get_webview_window(JANELA_DE_ANOTAR) {
        if com_o_teclado {
            janela.set_focus().map_err(mensagem)?;
        }
        return Ok(());
    }
    pop_up.com_o_teclado.store(com_o_teclado, Ordering::SeqCst);
    WebviewWindowBuilder::new(&app, JANELA_DE_ANOTAR, WebviewUrl::App("anotar-lendo.html".into()))
        .title("Anotar lendo")
        .inner_size(160.0, 38.0)
        .visible(false)
        .focused(false)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        // No Linux (só os testes), uma janela que não se estica também não muda de tamanho pelo programa.
        .resizable(!cfg!(windows))
        .maximizable(false)
        .minimizable(false)
        .disable_drag_drop_handler()
        // O botão "Colar" lê o que foi copiado, no clique: sem isto, o Windows mostraria uma pergunta de navegador.
        .enable_clipboard_access()
        .build()
        .map(|_| ())
        .map_err(mensagem)
}

/// O pop-up passa a ter este tamanho (nas medidas do desenho), crescendo para dentro da tela a partir do lugar dele. Devolve o
/// lugar que valeu.
#[tauri::command]
pub async fn arrumar_anotar_lendo(janela: WebviewWindow, pop_up: State<'_, PopUp>, largura: f64, altura: f64, lugar: Option<LugarNaTela>) -> Result<LugarNaTela, String> {
    let (r, lugar) = onde_fica(lugar.map(Lugar::from), &monitores(&janela)?, largura, altura).ok_or("nenhum monitor")?;
    por(&janela, r)?;
    // Ao ir para um monitor de outra escala, o próprio Windows muda o tamanho: o certo é o da conta.
    if cfg!(windows) && onde_esta(&janela)? != r {
        por(&janela, r)?;
    }
    if !janela.is_visible().map_err(mensagem)? {
        janela.show().map_err(mensagem)?;
        if pop_up.com_o_teclado.swap(false, Ordering::SeqCst) {
            janela.set_focus().map_err(mensagem)?;
        }
    }
    Ok(lugar.into())
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Arrasto {
    Pegou,
    Moveu,
    Soltou,
}

/// A pessoa arrasta o pop-up. Quem diz onde o mouse está é o Windows, e não a página: a escala muda de um monitor para outro.
/// Ao soltar, devolve o lugar novo.
#[tauri::command]
pub async fn arrastar_anotar_lendo(janela: WebviewWindow, pop_up: State<'_, PopUp>, fase: Arrasto) -> Result<Option<LugarNaTela>, String> {
    let mouse = janela.cursor_position().map_err(mensagem)?;
    let (mx, my) = (mouse.x.round() as i32, mouse.y.round() as i32);
    let mut pego_em = pop_up.pego_em.lock().unwrap_or_else(|e| e.into_inner());
    if matches!(fase, Arrasto::Pegou) {
        let r = onde_esta(&janela)?;
        *pego_em = Some((mx - r.x, my - r.y));
        return Ok(None);
    }
    let Some((dx, dy)) = *pego_em else { return Ok(None) };
    let (x, y) = (mx - dx, my - dy);
    janela.set_position(PhysicalPosition::new(x, y)).map_err(mensagem)?;
    if matches!(fase, Arrasto::Moveu) {
        return Ok(None);
    }
    *pego_em = None;
    let t = janela.outer_size().map_err(mensagem)?;
    Ok(ao_soltar(Retangulo { x, y, largura: t.width as i32, altura: t.height as i32 }, &monitores(&janela)?).map(LugarNaTela::from))
}

#[tauri::command]
pub async fn fechar_anotar_lendo(janela: WebviewWindow) -> Result<(), String> {
    janela.destroy().map_err(mensagem)
}

/// "Abrir a página": a janela principal vem para a frente.
#[tauri::command]
pub async fn mostrar_o_programa(app: AppHandle) {
    trazer_a_principal(&app);
}
