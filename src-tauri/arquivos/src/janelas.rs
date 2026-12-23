//! As duas janelas do programa (R15e): a principal e o pop-up "Anotar lendo". Aqui ficam só as contas, sem o Tauri: que comando
//! cada janela pode chamar e onde o pop-up fica na tela.
//!
//! As permissões do Tauri (`capabilities/`) não valem para os comandos do próprio programa: qualquer janela pode chamar todos.
//! Quem barra é `pode_chamar`, num lugar só, antes de qualquer comando.

/// A janela principal: a única que lê e grava os arquivos da pessoa.
pub const JANELA_PRINCIPAL: &str = "main";
/// O pop-up "Anotar lendo".
pub const JANELA_DE_ANOTAR: &str = "anotar-lendo";

/// Os comandos do pop-up, e só dele: os que mexem na janela dele e o que traz a principal para a frente.
pub const COMANDOS_DO_POP_UP: [&str; 4] = ["arrumar_anotar_lendo", "arrastar_anotar_lendo", "fechar_anotar_lendo", "mostrar_o_programa"];

/// Esta janela pode chamar este comando? O pop-up só chama os dele; a principal, todos os outros; uma janela que não se conhece,
/// nenhum.
pub fn pode_chamar(janela: &str, comando: &str) -> bool {
    let do_pop_up = COMANDOS_DO_POP_UP.contains(&comando);
    match janela {
        JANELA_DE_ANOTAR => do_pop_up,
        JANELA_PRINCIPAL => !do_pop_up,
        _ => false,
    }
}

/// Um retângulo da tela, em pontos dela (e não nas medidas do desenho, que o Windows aumenta conforme a escala).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Retangulo {
    pub x: i32,
    pub y: i32,
    pub largura: i32,
    pub altura: i32,
}

impl Retangulo {
    fn tem(&self, x: i32, y: i32) -> bool {
        x >= self.x && x < self.x + self.largura && y >= self.y && y < self.y + self.altura
    }
    fn meio(&self) -> (i32, i32) {
        (self.x + self.largura / 2, self.y + self.altura / 2)
    }
}

/// Um monitor: ele inteiro, a parte livre (sem a barra de tarefas) e a escala do Windows (1,25 = 125%).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Monitor {
    pub inteiro: Retangulo,
    pub livre: Retangulo,
    pub escala: f64,
}

/// O lugar do pop-up: o canto que fica parado enquanto ele cresce e encolhe.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Lugar {
    pub x: i32,
    pub y: i32,
    /// O canto parado é o da direita (ele cresce para a esquerda).
    pub direita: bool,
    /// O canto parado é o de baixo (ele cresce para cima).
    pub baixo: bool,
}

/// A distância das bordas, na primeira vez e quando o monitor de antes sumiu.
const MARGEM: f64 = 24.0;

/// De `inicio` a `inicio + tamanho`, sem sair de `de` a `de + cabem`.
fn para_dentro(inicio: i32, tamanho: i32, de: i32, cabem: i32) -> i32 {
    inicio.min(de + cabem - tamanho).max(de)
}

/// O monitor em que o canto está. O canto da direita e o de baixo são a borda de fora: contam um ponto para dentro.
fn monitor_do_lugar<'a>(l: &Lugar, monitores: &'a [Monitor]) -> Option<&'a Monitor> {
    monitores.iter().find(|m| m.inteiro.tem(l.x - i32::from(l.direita), l.y - i32::from(l.baixo)))
}

/// Onde fica o pop-up com este tamanho (nas medidas do desenho), sempre inteiro dentro da tela. O primeiro monitor é o principal.
/// Sem um lugar guardado, ou se o monitor dele sumiu: o canto de baixo, à direita, do principal. O lugar devolvido é o mesmo que
/// entrou: caber na tela enquanto está grande não o tira de onde a pessoa o pôs.
pub fn onde_fica(lugar: Option<Lugar>, monitores: &[Monitor], largura: f64, altura: f64) -> Option<(Retangulo, Lugar)> {
    let guardado = lugar.and_then(|l| monitor_do_lugar(&l, monitores).map(|m| (l, m)));
    let (lugar, monitor) = match guardado {
        Some(x) => x,
        None => {
            let m = monitores.first()?;
            let margem = (MARGEM * m.escala).round() as i32;
            (Lugar { x: m.livre.x + m.livre.largura - margem, y: m.livre.y + m.livre.altura - margem, direita: true, baixo: true }, m)
        }
    };
    let livre = monitor.livre;
    let (largura, altura) = (((largura * monitor.escala).ceil() as i32).clamp(1, livre.largura), ((altura * monitor.escala).ceil() as i32).clamp(1, livre.altura));
    let x = if lugar.direita { lugar.x - largura } else { lugar.x };
    let y = if lugar.baixo { lugar.y - altura } else { lugar.y };
    Some((Retangulo { x: para_dentro(x, largura, livre.x, livre.largura), y: para_dentro(y, altura, livre.y, livre.altura), largura, altura }, lugar))
}

/// A pessoa soltou o pop-up aqui: o canto que passa a ficar parado é o mais perto da borda da tela, para ele crescer para dentro.
/// Solto com um pedaço de fora, ele entra.
pub fn ao_soltar(r: Retangulo, monitores: &[Monitor]) -> Option<Lugar> {
    let (mx, my) = r.meio();
    let distancia = |m: &&Monitor| {
        let i = m.inteiro;
        let dx = i64::from((i.x - mx).max(mx - (i.x + i.largura)).max(0));
        let dy = i64::from((i.y - my).max(my - (i.y + i.altura)).max(0));
        dx * dx + dy * dy
    };
    let livre = monitores.iter().min_by_key(distancia)?.livre;
    let (x, y) = (para_dentro(r.x, r.largura, livre.x, livre.largura), para_dentro(r.y, r.altura, livre.y, livre.altura));
    let (cx, cy) = livre.meio();
    let (direita, baixo) = (x + r.largura / 2 >= cx, y + r.altura / 2 >= cy);
    Some(Lugar { x: if direita { x + r.largura } else { x }, y: if baixo { y + r.altura } else { y }, direita, baixo })
}

#[cfg(test)]
mod tests {
    use super::*;

    const TELA: Monitor = Monitor { inteiro: Retangulo { x: 0, y: 0, largura: 1920, altura: 1080 }, livre: Retangulo { x: 0, y: 0, largura: 1920, altura: 1040 }, escala: 1.0 };
    /// Um segundo monitor, à esquerda do principal, com a escala de 150%.
    const OUTRA: Monitor = Monitor { inteiro: Retangulo { x: -2560, y: 0, largura: 2560, altura: 1440 }, livre: Retangulo { x: -2560, y: 0, largura: 2560, altura: 1380 }, escala: 1.5 };

    #[test]
    fn o_pop_up_so_chama_os_comandos_dele() {
        for c in COMANDOS_DO_POP_UP {
            assert!(pode_chamar(JANELA_DE_ANOTAR, c), "{c}");
            assert!(!pode_chamar(JANELA_PRINCIPAL, c), "{c}");
        }
        for c in ["salvar_trabalho", "apagar_trabalho", "gravar_anotacoes", "ler_anotacoes", "salvar_biblioteca", "trocar_pasta_dos_trabalhos", "instalar_atualizacao", "ler_pagina", "abrir_anotar_lendo", "um_comando_novo"] {
            assert!(!pode_chamar(JANELA_DE_ANOTAR, c), "{c}");
            assert!(pode_chamar(JANELA_PRINCIPAL, c), "{c}");
        }
        for c in ["salvar_trabalho", "arrumar_anotar_lendo"] {
            assert!(!pode_chamar("outra", c), "{c}");
        }
    }

    /// Todo comando que o programa registra passa por `pode_chamar`: a lista mora em src/lib.rs, dentro da barreira.
    #[test]
    fn os_comandos_do_programa_passam_pela_barreira() {
        let programa = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../src/lib.rs")).unwrap();
        assert_eq!(programa.matches("generate_handler!").count(), 1);
        assert_eq!(programa.matches(".invoke_handler(").count(), 1);
        assert!(programa.contains(".invoke_handler(so_o_que_a_janela_pode(tauri::generate_handler!["));
        for c in COMANDOS_DO_POP_UP {
            assert!(programa.contains(&format!("anotar_lendo::{c}")), "{c}");
        }
    }

    #[test]
    fn na_primeira_vez_fica_no_canto_de_baixo_a_direita() {
        let (r, l) = onde_fica(None, &[TELA], 120.0, 38.0).unwrap();
        assert_eq!(r, Retangulo { x: 1920 - 24 - 120, y: 1040 - 24 - 38, largura: 120, altura: 38 });
        assert_eq!(l, Lugar { x: 1896, y: 1016, direita: true, baixo: true });
        assert!(onde_fica(None, &[], 120.0, 38.0).is_none());
    }

    #[test]
    fn cresce_para_dentro_conforme_o_canto_e_volta_ao_mesmo_lugar() {
        let l = Lugar { x: 1896, y: 1016, direita: true, baixo: true };
        let (grande, depois) = onde_fica(Some(l), &[TELA], 360.0, 300.0).unwrap();
        assert_eq!(grande, Retangulo { x: 1536, y: 716, largura: 360, altura: 300 });
        assert_eq!(depois, l);
        let alto = Lugar { x: 40, y: 30, direita: false, baixo: false };
        assert_eq!(onde_fica(Some(alto), &[TELA], 360.0, 300.0).unwrap().0, Retangulo { x: 40, y: 30, largura: 360, altura: 300 });
        // No meio da borda, sem espaço para cima: entra inteiro, e o lugar guardado não muda.
        let meio = Lugar { x: 1900, y: 560, direita: true, baixo: true };
        let (r, depois) = onde_fica(Some(meio), &[TELA], 360.0, 700.0).unwrap();
        assert_eq!((r.y, r.altura), (0, 700));
        assert_eq!(depois, meio);
    }

    #[test]
    fn a_escala_do_windows_e_o_outro_monitor() {
        let l = Lugar { x: -100, y: 1300, direita: true, baixo: true };
        let (r, _) = onde_fica(Some(l), &[TELA, OUTRA], 121.0, 38.0).unwrap();
        // Arredonda para cima: nada do desenho fica cortado.
        assert_eq!(r, Retangulo { x: -100 - 182, y: 1300 - 57, largura: 182, altura: 57 });
        // Encostado na borda da direita de um monitor, é dele, e não do vizinho.
        let encostado = Lugar { x: 0, y: 1300, direita: true, baixo: true };
        assert_eq!(onde_fica(Some(encostado), &[TELA, OUTRA], 100.0, 38.0).unwrap().0.x, -150);
    }

    #[test]
    fn o_monitor_que_sumiu_devolve_o_pop_up_ao_canto() {
        let la = Lugar { x: -100, y: 1300, direita: true, baixo: true };
        assert_eq!(onde_fica(Some(la), &[TELA], 120.0, 38.0).unwrap().1, Lugar { x: 1896, y: 1016, direita: true, baixo: true });
    }

    #[test]
    fn soltar_escolhe_o_canto_mais_perto_da_borda() {
        let r = |x, y| Retangulo { x, y, largura: 120, altura: 38 };
        assert_eq!(ao_soltar(r(30, 40), &[TELA]).unwrap(), Lugar { x: 30, y: 40, direita: false, baixo: false });
        assert_eq!(ao_soltar(r(1700, 900), &[TELA]).unwrap(), Lugar { x: 1820, y: 938, direita: true, baixo: true });
        // Com um pedaço para fora, ou em cima da barra de tarefas: entra.
        assert_eq!(ao_soltar(r(1880, 1060), &[TELA]).unwrap(), Lugar { x: 1920, y: 1040, direita: true, baixo: true });
        assert_eq!(ao_soltar(r(-300, 20), &[TELA, OUTRA]).unwrap(), Lugar { x: -180, y: 20, direita: true, baixo: false });
        // O que se solta fica onde se soltou, no mesmo tamanho.
        for (x, y) in [(30, 40), (1700, 900), (900, 500), (-1500, 700)] {
            let solto = ao_soltar(r(x, y), &[TELA, Monitor { escala: 1.0, ..OUTRA }]).unwrap();
            assert_eq!(onde_fica(Some(solto), &[TELA, Monitor { escala: 1.0, ..OUTRA }], 120.0, 38.0).unwrap().0, r(x, y));
        }
    }
}
