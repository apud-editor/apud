// A janela principal só aparece pronta (R18b): sem o clarão branco nem a tela pela metade. Ela nasce escondida
// (`"visible": false`, em tauri.conf.json), já com o tamanho que vai ter, e a interface avisa quando se desenhou
// (src/janela/aparecer.ts). Se ela não avisar em 2 s, a janela aparece assim mesmo: um programa que não abre é pior.
// Os 2 s contam de quando a janela está montada: antes disso, o Windows ainda prepara o navegador de dentro do programa
// (WebView2, demorado só na primeira vez depois de instalar), e mostrá-la seria mostrar a tela vazia.

use apud_arquivos::JANELA_PRINCIPAL;
use std::sync::OnceLock;
use std::time::Duration;
use tauri::webview::Color;
use tauri::{App, AppHandle, Manager, Theme, WebviewWindow};

/// O máximo que a janela, já montada, espera pela interface.
const NO_MAXIMO: Duration = Duration::from_secs(2);

/// O fundo das telas (`--fundo`, em src/tema/tema.css) no claro e no escuro; um teste confere que são os mesmos.
const FUNDO_CLARO: Color = Color(252, 252, 252, 255);
const FUNDO_ESCURO: Color = Color(22, 22, 22, 255);

/// Ao abrir o programa.
pub fn preparar(app: &App) {
    if let Some(janela) = app.get_webview_window(JANELA_PRINCIPAL) {
        // Já com a cor do tema do Windows, com tempo de sobra (R23): a da página chega junto com o pedido de aparecer, e o navegador
        // de dentro às vezes ainda pintava um instante do branco dele.
        let fundo = if matches!(janela.theme(), Ok(Theme::Dark)) { FUNDO_ESCURO } else { FUNDO_CLARO };
        let _ = janela.set_background_color(Some(fundo));
        tamanho::ja_o_do_fim(&janela);
    }
    let app = app.handle().clone();
    std::thread::spawn(move || {
        std::thread::sleep(NO_MAXIMO);
        if let Some(janela) = app.get_webview_window(JANELA_PRINCIPAL) {
            mostrar(&janela);
        }
    });
}

/// Mostra a janela, se ainda está escondida. O aviso da interface e o relógio podem chegar juntos: o segundo não acha o que fazer.
fn mostrar(janela: &WebviewWindow) {
    static JA: OnceLock<()> = OnceLock::new();
    if JA.set(()).is_err() {
        return;
    }
    // Abrir o programa de novo também a mostra, antes da hora (trazer_a_principal).
    if !janela.is_visible().unwrap_or(false) {
        let _ = janela.show();
    }
    tamanho::guardar_o_de_antes(janela);
}

/// A interface se desenhou com este tema. A cor é a que se vê antes de a página pintar o primeiro quadro, e nas bordas enquanto a
/// janela muda de tamanho; por isso ela também vem quando o tema muda.
#[tauri::command]
pub async fn a_tela_esta_pronta(app: AppHandle, cor: Option<(u8, u8, u8)>) {
    let Some(janela) = app.get_webview_window(JANELA_PRINCIPAL) else { return };
    if let Some((r, g, b)) = cor {
        let _ = janela.set_background_color(Some(Color(r, g, b, 255)));
    }
    mostrar(&janela);
}

/// O tamanho. No Windows, uma janela escondida só se maximiza quando aparece, e a página se arrumaria de novo à vista da pessoa.
/// Então ela já fica, escondida, do tamanho da tela livre; e, depois de aparecer maximizada, o Windows volta a saber o tamanho dela
/// solta (o de tauri.conf.json), para o botão de restaurar.
#[cfg(windows)]
mod tamanho {
    use super::*;
    use std::sync::Mutex;
    use windows::Win32::Foundation::{HWND, RECT};
    use windows::Win32::UI::WindowsAndMessaging::{GetWindowPlacement, SetWindowPlacement, SW_SHOWMAXIMIZED, WINDOWPLACEMENT};

    static SOLTA: Mutex<Option<RECT>> = Mutex::new(None);

    fn lugar(janela: &WebviewWindow) -> Option<(HWND, WINDOWPLACEMENT)> {
        let h = HWND(janela.hwnd().ok()?.0);
        let mut l = WINDOWPLACEMENT { length: size_of::<WINDOWPLACEMENT>() as u32, ..Default::default() };
        unsafe { GetWindowPlacement(h, &mut l) }.ok()?;
        Some((h, l))
    }

    pub fn ja_o_do_fim(janela: &WebviewWindow) {
        let Some((_, antes)) = lugar(janela) else { return };
        let Ok(Some(monitor)) = janela.current_monitor() else { return };
        *SOLTA.lock().unwrap_or_else(|e| e.into_inner()) = Some(antes.rcNormalPosition);
        let livre = monitor.work_area();
        let _ = janela.set_position(livre.position);
        let _ = janela.set_size(livre.size);
        // Mudar o tamanho tira o "maximizada", que vale quando ela aparecer.
        let _ = janela.maximize();
    }

    pub fn guardar_o_de_antes(janela: &WebviewWindow) {
        let j = janela.clone();
        // Na vez do fio da janela, depois do `show`.
        let _ = janela.run_on_main_thread(move || {
            let Some(solta) = SOLTA.lock().unwrap_or_else(|e| e.into_inner()).take() else { return };
            let Some((h, mut l)) = lugar(&j) else { return };
            if l.showCmd != SW_SHOWMAXIMIZED.0 as u32 {
                return;
            }
            l.rcNormalPosition = solta;
            let _ = unsafe { SetWindowPlacement(h, &l) };
        });
    }
}

#[cfg(not(windows))]
mod tamanho {
    use super::*;
    pub fn ja_o_do_fim(_: &WebviewWindow) {}
    pub fn guardar_o_de_antes(_: &WebviewWindow) {}
}
