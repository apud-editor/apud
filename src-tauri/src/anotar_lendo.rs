// A janela do pop-up "Anotar lendo" (R15e): a segunda janela do programa. Fica por cima dos outros programas e fora da barra de
// tarefas. Ela não muda de tamanho (R15h): o cartão cresce e encolhe dentro dela, e o recorte (`recorte.rs`) deixa passar para o
// PDF os cliques da parte vazia. Uma janela que muda de tamanho junto com o desenho salta: são dois processos.
//
// Ela não lê nem grava nada: fala com a janela principal por avisos (src/anotacoes/lendo/conversa.ts) e só chama os comandos
// daqui (a barreira está em lib.rs). Onde ela fica na tela, e para onde cresce, é conta de apud-arquivos (`janelas.rs`).

use crate::recorte::Recorte;
use apud_arquivos::{ao_soltar, onde_fica, Lugar, Monitor, Posta, Retangulo, ALTURA_DO_CARTAO, JANELA_DE_ANOTAR, JANELA_PRINCIPAL, LARGURA_DO_CARTAO};
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};

#[derive(Default)]
pub struct PopUp {
    /// Aberto pelo teclado: a janela recebe o teclado quando aparecer.
    com_o_teclado: AtomicBool,
    /// Sendo arrastado: a distância do canto da janela até o mouse, nas medidas do desenho: a escala muda de um monitor para outro.
    pego_em: Mutex<Option<(f64, f64)>>,
    /// O mouse está levando a janela: ninguém mais a tira do lugar.
    arrastando: AtomicBool,
    /// O pedido mais novo de `arrumar`: a interface não espera um para mandar outro, e eles podem chegar fora de ordem.
    vez: Mutex<u32>,
    recorte: Recorte,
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

/// Um retângulo nas medidas do desenho.
#[derive(Serialize, Deserialize, Clone, Copy, Debug)]
pub struct Area {
    x: f64,
    y: f64,
    largura: f64,
    altura: f64,
}
impl Area {
    /// Em pontos da tela, arredondado para fora.
    fn na_tela(&self, x: i32, y: i32, escala: f64) -> Retangulo {
        let (de_x, de_y) = ((self.x * escala).floor() as i32, (self.y * escala).floor() as i32);
        let (ate_x, ate_y) = (((self.x + self.largura) * escala).ceil() as i32, ((self.y + self.altura) * escala).ceil() as i32);
        Retangulo { x: x + de_x, y: y + de_y, largura: ate_x - de_x, altura: ate_y - de_y }
    }
}

/// Onde o cartão pode ficar, para a interface: tudo a partir do canto da janela, nas medidas do desenho.
#[derive(Serialize)]
pub struct PostaNaTela {
    /// O que se guarda no computador.
    lugar: LugarNaTela,
    /// O canto parado do cartão.
    ancora: (f64, f64),
    /// A parte livre do monitor.
    livre: Area,
    /// O maior cartão que cabe.
    cabe: (f64, f64),
    /// A janela ainda está noutro lugar: vai para este no próximo `arrumar`.
    muda: bool,
}
impl PostaNaTela {
    fn nova(p: &Posta, muda: bool) -> Self {
        let (j, l, e) = (p.janela, p.monitor.livre, p.monitor.escala);
        let (livre_l, livre_a) = (f64::from(l.largura) / e, f64::from(l.altura) / e);
        PostaNaTela {
            lugar: p.lugar.into(),
            ancora: (f64::from(p.lugar.x - j.x) / e, f64::from(p.lugar.y - j.y) / e),
            livre: Area { x: f64::from(l.x - j.x) / e, y: f64::from(l.y - j.y) / e, largura: livre_l, altura: livre_a },
            cabe: (livre_l.min(LARGURA_DO_CARTAO), livre_a.min(ALTURA_DO_CARTAO)),
            muda,
        }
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

/// O lugar e o tamanho numa chamada só, sem tirar o teclado do programa que a pessoa está usando.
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

/// Abre o pop-up; se já está aberto, ele fica. A janela nasce escondida e aparece quando o cartão já está
/// desenhado (`arrumar_anotar_lendo`). `com_o_teclado`: quem abriu usou o teclado, e continua nele no pop-up; com o mouse, nada tira o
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
    pop_up.arrastando.store(false, Ordering::SeqCst);
    *pop_up.vez.lock().unwrap_or_else(|e| e.into_inner()) = 0;
    pop_up.recorte.esquecer();
    WebviewWindowBuilder::new(&app, JANELA_DE_ANOTAR, WebviewUrl::App("anotar-lendo.html".into()))
        .title("Anotar lendo")
        .inner_size(2.0 * LARGURA_DO_CARTAO, 2.0 * ALTURA_DO_CARTAO)
        // Sem isto, o Windows não deixa a janela ser mais alta do que a tela.
        .max_inner_size(2.0 * LARGURA_DO_CARTAO, 2.0 * ALTURA_DO_CARTAO)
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

/// A janela fica onde o cartão, preso em `lugar`, cabe; se já serve, não sai do lugar. `cartao`: onde ele está desenhado, a partir de
/// `lugar`. Só ali a janela recebe o mouse. Sem ele (na primeira vez, para saber onde desenhar), a janela não aparece.
#[tauri::command]
pub async fn arrumar_anotar_lendo(janela: WebviewWindow, pop_up: State<'_, PopUp>, vez: u32, lugar: Option<LugarNaTela>, cartao: Option<Area>) -> Result<PostaNaTela, String> {
    let mut mais_nova = pop_up.vez.lock().unwrap_or_else(|e| e.into_inner());
    if vez < *mais_nova {
        return Err("já veio um pedido mais novo".into());
    }
    *mais_nova = vez;
    if pop_up.arrastando.load(Ordering::SeqCst) {
        return Err("está sendo arrastado".into());
    }
    let agora = onde_esta(&janela)?;
    let posta = onde_fica(lugar.map(Lugar::from), Some(agora), &monitores(&janela)?).ok_or("nenhum monitor")?;
    let mudou = posta.janela != agora;
    if mudou {
        por(&janela, posta.janela)?;
        // Ao ir para um monitor de outra escala, o próprio Windows muda o tamanho: o certo é o da conta.
        if cfg!(windows) && onde_esta(&janela)? != posta.janela {
            por(&janela, posta.janela)?;
        }
    }
    if let Some(cartao) = cartao {
        let na_tela = cartao.na_tela(posta.lugar.x, posta.lugar.y, posta.monitor.escala);
        let na_janela = Retangulo { x: na_tela.x - posta.janela.x, y: na_tela.y - posta.janela.y, ..na_tela };
        pop_up.recorte.por(&janela, na_janela, mudou)?;
        if !janela.is_visible().map_err(mensagem)? {
            janela.show().map_err(mensagem)?;
            if pop_up.com_o_teclado.swap(false, Ordering::SeqCst) {
                janela.set_focus().map_err(mensagem)?;
            }
        }
    }
    Ok(PostaNaTela::nova(&posta, false))
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Arrasto {
    Pegou,
    Moveu,
    Soltou,
}

/// A pessoa arrasta o pop-up. Quem diz onde o mouse está é o Windows, e não a página: a escala muda de um monitor para outro.
/// Ao soltar, `cartao` diz onde ele está desenhado, a partir do canto da janela, e a resposta é o canto que passa a ficar parado.
#[tauri::command]
pub async fn arrastar_anotar_lendo(janela: WebviewWindow, pop_up: State<'_, PopUp>, fase: Arrasto, cartao: Option<Area>) -> Result<Option<PostaNaTela>, String> {
    let mouse = janela.cursor_position().map_err(mensagem)?;
    let escala = || janela.scale_factor().map_err(mensagem);
    if matches!(fase, Arrasto::Pegou) {
        let (r, e) = (onde_esta(&janela)?, escala()?);
        *pop_up.pego_em.lock().unwrap_or_else(|e| e.into_inner()) = Some(((mouse.x - f64::from(r.x)) / e, (mouse.y - f64::from(r.y)) / e));
        return Ok(None);
    }
    let pego_em = {
        let mut p = pop_up.pego_em.lock().unwrap_or_else(|e| e.into_inner());
        if matches!(fase, Arrasto::Soltou) { p.take() } else { *p }
    };
    let Some((dx, dy)) = pego_em else { return Ok(None) };
    let andando = matches!(fase, Arrasto::Moveu);
    pop_up.arrastando.store(andando, Ordering::SeqCst);
    let levar = |e: f64| janela.set_position(PhysicalPosition::new((mouse.x - dx * e).round() as i32, (mouse.y - dy * e).round() as i32)).map_err(mensagem);
    let antes = escala()?;
    levar(antes)?;
    // Entrou num monitor de outra escala: o que está embaixo do mouse continua embaixo dele.
    let depois = escala()?;
    if depois != antes {
        levar(depois)?;
    }
    pop_up.recorte.arrastando(&janela, andando)?;
    let (Arrasto::Soltou, Some(cartao)) = (fase, cartao) else { return Ok(None) };
    let (agora, todos) = (onde_esta(&janela)?, monitores(&janela)?);
    let solto = cartao.na_tela(agora.x, agora.y, depois);
    let Some(posta) = ao_soltar(solto, &todos).and_then(|l| onde_fica(Some(l), Some(agora), &todos)) else { return Ok(None) };
    let muda = posta.janela != agora;
    // A janela vai ter de andar: até lá, só se vê o cartão que já está ali, e não a cópia que a interface desenha no lugar novo.
    pop_up.recorte.por(&janela, Retangulo { x: solto.x - agora.x, y: solto.y - agora.y, ..solto }, muda)?;
    Ok(Some(PostaNaTela::nova(&posta, muda)))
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
