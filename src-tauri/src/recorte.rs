// O recorte da janela do pop-up "Anotar lendo" (R15h). A janela é maior do que o cartão, e a parte vazia não pode roubar os cliques do
// PDF que está embaixo. Fora do recorte, a janela não se vê nem recebe o mouse, e mudá-lo não move nem redesenha o que está dentro.
//
// Com o mouse em cima do cartão, o recorte é a janela inteira: ali os cliques já são dele, e o cartão pode crescer no mesmo quadro
// do clique, sem esperar por ninguém. Quando o mouse sai, volta a ser só o cartão, e um pouco mais, para não cortar o contorno.
//
// Quem vê o mouse sair é um fio à parte, que só existe enquanto ele está em cima: a interface demoraria a avisar, e um clique rápido
// no PDF se perderia. Com o mouse longe, nada roda.
//
// No Linux, que é só dos testes, não há recorte.

use apud_arquivos::Retangulo;
use tauri::WebviewWindow;

#[cfg(not(windows))]
#[derive(Default)]
pub struct Recorte;

#[cfg(not(windows))]
impl Recorte {
    pub fn por(&self, _: &WebviewWindow, _: Retangulo, _: bool) -> Result<(), String> {
        Ok(())
    }
    pub fn arrastando(&self, _: &WebviewWindow, _: bool) -> Result<(), String> {
        Ok(())
    }
    pub fn esquecer(&self) {}
}

#[cfg(windows)]
pub use do_windows::Recorte;

#[cfg(windows)]
mod do_windows {
    use super::*;
    use std::sync::{Arc, Mutex};
    use std::time::Duration;
    use windows::Win32::Foundation::{HWND, POINT, RECT};
    use windows::Win32::Graphics::Gdi::{CreateRectRgn, DeleteObject, SetWindowRgn};
    use windows::Win32::UI::WindowsAndMessaging::{GetCursorPos, GetWindowRect};

    /// O contorno fica inteiro dentro do recorte.
    const FOLGA: i32 = 1;
    /// Mais do que qualquer janela.
    const INTEIRO: Retangulo = Retangulo { x: 0, y: 0, largura: 16_000, altura: 16_000 };
    /// Meio quadro da tela: ninguém sai do cartão e clica antes disto.
    const VIGIAR: Duration = Duration::from_millis(8);

    #[derive(Default)]
    struct Estado {
        /// A janela de que se fala: fechada e aberta de novo, é outra.
        janela: isize,
        /// O cartão, a partir do canto da janela.
        cartao: Option<Retangulo>,
        /// O recorte que está posto.
        posto: Option<Retangulo>,
        /// Só o cartão, mesmo com o mouse em cima.
        so_o_cartao: bool,
        arrastando: bool,
        vigiando: bool,
    }

    impl Estado {
        /// Põe o recorte que vale agora. Devolve se é o da janela inteira. Erro: a janela fechou.
        fn acertar(&mut self) -> windows::core::Result<bool> {
            let Some(c) = self.cartao else { return Ok(false) };
            let hwnd = HWND(self.janela as *mut _);
            let folgado = Retangulo { x: c.x - FOLGA, y: c.y - FOLGA, largura: c.largura + 2 * FOLGA, altura: c.altura + 2 * FOLGA };
            let (mut mouse, mut janela) = (POINT::default(), RECT::default());
            // SAFETY: os dois só escrevem no que recebem. Sem saber onde o mouse está (a tela bloqueada), ele está fora.
            let sabe = unsafe { GetWindowRect(hwnd, &mut janela)?; GetCursorPos(&mut mouse) }.is_ok();
            let em_cima = sabe && folgado.tem(mouse.x - janela.left, mouse.y - janela.top);
            let inteiro = self.arrastando || (em_cima && !self.so_o_cartao);
            let certo = if inteiro { INTEIRO } else { folgado };
            if self.posto != Some(certo) {
                // Fora do cartão a janela costuma estar vazia, e o Windows pode levar o seu tempo para tirá-la da tela. Com a cópia desenhada
                // fora do recorte, não: ela não pode aparecer nem por um quadro.
                let ja = self.so_o_cartao;
                // SAFETY: se dá certo, o recorte passa a ser do Windows, que o apaga; se não, apaga-se aqui.
                unsafe {
                    let r = CreateRectRgn(certo.x, certo.y, certo.x + certo.largura, certo.y + certo.altura);
                    if SetWindowRgn(hwnd, Some(r), ja) == 0 {
                        let _ = DeleteObject(r.into());
                        return Err(windows::core::Error::from_thread());
                    }
                }
                self.posto = Some(certo);
            }
            Ok(inteiro)
        }
    }

    #[derive(Default)]
    pub struct Recorte(Arc<Mutex<Estado>>);

    impl Recorte {
        /// O cartão está aqui, a partir do canto da janela. `so_o_cartao`: nada além dele se vê, mesmo com o mouse em cima, até a
        /// próxima vez (enquanto a janela anda, o desenho antigo ainda está noutro lugar dela).
        pub fn por(&self, janela: &WebviewWindow, cartao: Retangulo, so_o_cartao: bool) -> Result<(), String> {
            self.mudar(janela, |e| {
                e.cartao = Some(cartao);
                e.so_o_cartao = so_o_cartao;
            })
        }

        /// Arrastado, o cartão pode ficar um instante para trás do mouse: o recorte é a janela inteira até soltar.
        pub fn arrastando(&self, janela: &WebviewWindow, sim: bool) -> Result<(), String> {
            self.mudar(janela, |e| e.arrastando = sim)
        }

        /// Uma janela nova vai nascer.
        pub fn esquecer(&self) {
            *self.0.lock().unwrap_or_else(|e| e.into_inner()) = Estado::default();
        }

        fn mudar(&self, janela: &WebviewWindow, f: impl FnOnce(&mut Estado)) -> Result<(), String> {
            let hwnd = janela.hwnd().map_err(|e| e.to_string())?.0 as isize;
            let mut e = self.0.lock().unwrap_or_else(|e| e.into_inner());
            if e.janela != hwnd {
                *e = Estado { janela: hwnd, ..Estado::default() };
            }
            f(&mut e);
            if e.acertar().map_err(|e| e.to_string())? && !e.vigiando {
                e.vigiando = true;
                let estado = self.0.clone();
                std::thread::spawn(move || loop {
                    std::thread::sleep(VIGIAR);
                    let mut e = estado.lock().unwrap_or_else(|e| e.into_inner());
                    if e.janela != hwnd {
                        return;
                    }
                    if !e.acertar().unwrap_or(false) {
                        e.vigiando = false;
                        return;
                    }
                });
            }
            Ok(())
        }
    }
}
