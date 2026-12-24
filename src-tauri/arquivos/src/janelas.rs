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
    pub fn tem(&self, x: i32, y: i32) -> bool {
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

/// O maior cartão, nas medidas do desenho: a largura dele aberto e a altura em que tudo cabe (o trecho e o comentário rolam por
/// dentro, e o cartão também, se um dia passar disto). A interface recebe estas medidas daqui.
pub const LARGURA_DO_CARTAO: f64 = 360.0;
pub const ALTURA_DO_CARTAO: f64 = 640.0;

/// A janela do pop-up, que não muda de tamanho (R15h): o cartão cresce e encolhe dentro dela. `lugar` é o canto parado do cartão, e
/// a janela tem folga para os quatro lados dele: trocar de canto não a tira do lugar.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Posta {
    pub janela: Retangulo,
    pub lugar: Lugar,
    pub monitor: Monitor,
}

/// Onde fica um cartão com este tamanho (em pontos da tela), sempre inteiro na parte livre do monitor.
fn cartao_em(l: &Lugar, livre: &Retangulo, largura: i32, altura: i32) -> Retangulo {
    let (largura, altura) = (largura.clamp(1, livre.largura), altura.clamp(1, livre.altura));
    let x = if l.direita { l.x - largura } else { l.x };
    let y = if l.baixo { l.y - altura } else { l.y };
    Retangulo { x: para_dentro(x, largura, livre.x, livre.largura), y: para_dentro(y, altura, livre.y, livre.altura), largura, altura }
}

/// A escala em que o Windows desenha uma janela daqui: a do monitor em que está a maior parte dela, e não a do cartão.
fn escala_de(janela: &Retangulo, monitores: &[Monitor]) -> Option<f64> {
    let area = |m: &Monitor| {
        let i = m.inteiro;
        let dx = (janela.x + janela.largura).min(i.x + i.largura) - janela.x.max(i.x);
        let dy = (janela.y + janela.altura).min(i.y + i.altura) - janela.y.max(i.y);
        i64::from(dx.max(0)) * i64::from(dy.max(0))
    };
    // Na dúvida entre dois iguais, o primeiro (`max_by_key` ficaria com o último).
    monitores.iter().rev().max_by_key(|m| area(m)).map(|m| m.escala)
}

/// Onde fica a janela. O primeiro monitor é o principal. Sem um lugar guardado, ou se o monitor dele sumiu: o canto de baixo, à
/// direita, do principal. `agora`: onde ela está; se ali o maior cartão cabe para dentro da tela, e na escala certa, ela fica.
/// Senão, ela se centra no canto parado; e, se assim a maior parte dela caísse num monitor de outra escala, entra no do cartão.
pub fn onde_fica(lugar: Option<Lugar>, agora: Option<Retangulo>, monitores: &[Monitor]) -> Option<Posta> {
    let guardado = lugar.and_then(|l| monitor_do_lugar(&l, monitores).map(|m| (l, *m)));
    let (lugar, monitor) = match guardado {
        Some(x) => x,
        None => {
            let m = *monitores.first()?;
            let margem = (MARGEM * m.escala).round() as i32;
            (Lugar { x: m.livre.x + m.livre.largura - margem, y: m.livre.y + m.livre.altura - margem, direita: true, baixo: true }, m)
        }
    };
    let (largura, altura) = ((LARGURA_DO_CARTAO * monitor.escala).ceil() as i32, (ALTURA_DO_CARTAO * monitor.escala).ceil() as i32);
    let maior = cartao_em(&lugar, &monitor.livre, largura, altura);
    let serve = |j: &Retangulo| {
        (j.largura, j.altura) == (2 * largura, 2 * altura)
            && j.x <= maior.x
            && j.y <= maior.y
            && j.x + j.largura >= maior.x + maior.largura
            && j.y + j.altura >= maior.y + maior.altura
            && escala_de(j, monitores) == Some(monitor.escala)
    };
    let centrada = Retangulo { x: lugar.x - largura, y: lugar.y - altura, largura: 2 * largura, altura: 2 * altura };
    let janela = agora.filter(serve).unwrap_or_else(|| {
        if serve(&centrada) {
            return centrada;
        }
        let i = monitor.inteiro;
        Retangulo { x: para_dentro(centrada.x, centrada.largura, i.x, i.largura), y: para_dentro(centrada.y, centrada.altura, i.y, i.altura), ..centrada }
    });
    Some(Posta { janela, lugar, monitor })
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

    /// O retângulo do cartão, como a interface o põe (src/anotacoes/lendo/lugar.ts).
    fn cartao(p: &Posta, largura: f64, altura: f64) -> Retangulo {
        cartao_em(&p.lugar, &p.monitor.livre, (largura * p.monitor.escala).ceil() as i32, (altura * p.monitor.escala).ceil() as i32)
    }
    fn dentro(de: &Retangulo, r: &Retangulo) -> bool {
        r.x >= de.x && r.y >= de.y && r.x + r.largura <= de.x + de.largura && r.y + r.altura <= de.y + de.altura
    }

    #[test]
    fn na_primeira_vez_fica_no_canto_de_baixo_a_direita() {
        let p = onde_fica(None, None, &[TELA]).unwrap();
        assert_eq!(p.lugar, Lugar { x: 1896, y: 1016, direita: true, baixo: true });
        assert_eq!(cartao(&p, 120.0, 38.0), Retangulo { x: 1896 - 120, y: 1016 - 38, largura: 120, altura: 38 });
        assert_eq!(p.janela, Retangulo { x: 1896 - 360, y: 1016 - 640, largura: 720, altura: 1280 });
        assert!(onde_fica(None, None, &[]).is_none());
    }

    #[test]
    fn cresce_para_dentro_conforme_o_canto_e_volta_ao_mesmo_lugar() {
        let em = |x, y, direita, baixo| onde_fica(Some(Lugar { x, y, direita, baixo }), None, &[TELA]).unwrap();
        assert_eq!(cartao(&em(1896, 1016, true, true), 360.0, 300.0), Retangulo { x: 1536, y: 716, largura: 360, altura: 300 });
        assert_eq!(cartao(&em(40, 30, false, false), 360.0, 300.0), Retangulo { x: 40, y: 30, largura: 360, altura: 300 });
        // No meio da borda, sem espaço para cima: entra inteiro, e o lugar guardado não muda.
        let meio = em(1900, 560, true, true);
        assert_eq!(cartao(&meio, 360.0, 640.0).y, 0);
        assert_eq!(meio.lugar, Lugar { x: 1900, y: 560, direita: true, baixo: true });
    }

    #[test]
    fn trocar_de_canto_nao_tira_a_janela_do_lugar() {
        // Solta no alto, à esquerda, a pastilha que estava presa embaixo, à direita: a janela já tem folga para os quatro lados.
        let p = onde_fica(Some(Lugar { x: 1896, y: 1016, direita: true, baixo: true }), None, &[TELA]).unwrap();
        let (dx, dy) = (-1700, -900);
        let arrastada = Retangulo { x: p.janela.x + dx, y: p.janela.y + dy, ..p.janela };
        let pastilha = Retangulo { x: 1896 - 120 + dx, y: 1016 - 38 + dy, largura: 120, altura: 38 };
        let lugar = ao_soltar(pastilha, &[TELA]).unwrap();
        assert_eq!((lugar.direita, lugar.baixo), (false, false));
        let depois = onde_fica(Some(lugar), Some(arrastada), &[TELA]).unwrap();
        assert_eq!(depois.janela, arrastada);
        assert_eq!(cartao(&depois, 120.0, 38.0), pastilha);
        // E, já no lugar, perguntar de novo não a mexe.
        assert_eq!(onde_fica(Some(lugar), Some(depois.janela), &[TELA]).unwrap(), depois);
    }

    /// Em qualquer lugar de qualquer arranjo de monitores, o maior cartão cabe na janela, e a janela fica na escala do monitor dele.
    #[test]
    fn o_maior_cartao_cabe_sempre_na_escala_certa() {
        let m = |x, y, largura, altura, escala: f64| {
            let inteiro = Retangulo { x, y, largura, altura };
            Monitor { inteiro, livre: Retangulo { altura: altura - (40.0 * escala) as i32, ..inteiro }, escala }
        };
        let arranjos = [
            vec![TELA],
            vec![m(0, 0, 1366, 768, 1.0)],
            vec![m(0, 0, 1920, 1080, 1.5)],
            vec![m(0, 0, 2880, 1800, 2.0)],
            vec![TELA, OUTRA],
            // Um portátil ao lado de um monitor maior, que desce mais do que ele: o canto de baixo, à direita, é o caso difícil.
            vec![m(0, 0, 1920, 1080, 1.25), m(1920, 0, 2560, 1440, 1.0)],
            vec![m(0, 0, 2560, 1440, 1.0), m(2560, 0, 1920, 1080, 1.25)],
            vec![m(0, 0, 1920, 1080, 1.0), m(200, 1080, 1920, 1200, 1.5)],
        ];
        for monitores in arranjos {
            for dele in &monitores {
                let l = dele.livre;
                for (fx, fy) in (0..=20).flat_map(|i| (0..=20).map(move |j| (i, j))) {
                    let r = Retangulo { x: l.x + (l.largura - 150) * fx / 20, y: l.y + (l.altura - 57) * fy / 20, largura: 150, altura: 57 };
                    let lugar = ao_soltar(r, &monitores).unwrap();
                    let p = onde_fica(Some(lugar), None, &monitores).unwrap();
                    assert_eq!(p.monitor.escala, dele.escala, "{r:?}");
                    assert_eq!(escala_de(&p.janela, &monitores), Some(dele.escala), "{r:?} {:?}", p.janela);
                    let maior = cartao(&p, LARGURA_DO_CARTAO, ALTURA_DO_CARTAO);
                    assert!(dentro(&p.janela, &maior) && dentro(&p.monitor.livre, &maior), "{r:?} {:?} {maior:?}", p.janela);
                }
            }
        }
    }

    #[test]
    fn a_janela_que_nao_serve_mais_se_refaz() {
        let l = Lugar { x: 1896, y: 1016, direita: true, baixo: true };
        let certa = onde_fica(Some(l), None, &[TELA]).unwrap().janela;
        for torta in [
            // Longe: o cartão cresceria para fora dela. De outra escala: o tamanho é outro.
            Retangulo { x: certa.x + 200, ..certa },
            Retangulo { largura: 1080, altura: 1920, ..certa },
        ] {
            assert_eq!(onde_fica(Some(l), Some(torta), &[TELA]).unwrap().janela, certa);
        }
    }

    #[test]
    fn a_escala_do_windows_e_o_outro_monitor() {
        let l = Lugar { x: -100, y: 1300, direita: true, baixo: true };
        let p = onde_fica(Some(l), None, &[TELA, OUTRA]).unwrap();
        // Arredonda para cima: nada do desenho fica cortado.
        assert_eq!(cartao(&p, 121.0, 38.0), Retangulo { x: -100 - 182, y: 1300 - 57, largura: 182, altura: 57 });
        assert_eq!((p.janela.largura, p.janela.altura), (1080, 1920));
        // Encostado na borda da direita de um monitor, é dele, e não do vizinho.
        let encostado = Lugar { x: 0, y: 1300, direita: true, baixo: true };
        assert_eq!(cartao(&onde_fica(Some(encostado), None, &[TELA, OUTRA]).unwrap(), 100.0, 38.0).x, -150);
    }

    #[test]
    fn o_monitor_que_sumiu_devolve_o_pop_up_ao_canto() {
        let la = Lugar { x: -100, y: 1300, direita: true, baixo: true };
        assert_eq!(onde_fica(Some(la), None, &[TELA]).unwrap().lugar, Lugar { x: 1896, y: 1016, direita: true, baixo: true });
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
            let monitores = [TELA, Monitor { escala: 1.0, ..OUTRA }];
            let solto = ao_soltar(r(x, y), &monitores).unwrap();
            assert_eq!(cartao(&onde_fica(Some(solto), None, &monitores).unwrap(), 120.0, 38.0), r(x, y));
        }
    }
}
