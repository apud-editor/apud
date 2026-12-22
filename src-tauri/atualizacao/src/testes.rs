use super::*;
use base64::{engine::general_purpose::STANDARD, Engine};
use minisign::KeyPair;
use std::io::Cursor;

/// Uma chave de mentira, criada na hora: a de verdade nunca passa por aqui.
struct Chave(KeyPair);

impl Chave {
    fn nova() -> Self {
        Chave(KeyPair::generate_unencrypted_keypair(minisign::KeyAlgorithm::Ed25519).unwrap())
    }
    /// A chave pública como o Tauri a guarda: o arquivo do minisign, em base64.
    fn publica(&self) -> String {
        STANDARD.encode(self.0.pk.to_box().unwrap().to_string())
    }
    /// Assina como o `tauri signer sign --app-version`: a versão vai no comentário assinado.
    fn assinar(&self, instalador: &[u8], comentario: &str) -> String {
        let a = minisign::sign(Some(&self.0.pk), &self.0.sk, Cursor::new(instalador), Some(comentario), None).unwrap();
        STANDARD.encode(a.to_string())
    }
}

const DE_100: &str = "timestamp:1797902996\tfile:Apud.Editor_0.1.100_x64-setup.exe\tversion:0.1.100";
const INSTALADOR: &[u8] = b"um instalador de mentira";

#[test]
fn cada_canal_tem_o_seu_endereco_sempre_https() {
    assert_eq!(Canal::ler("normal").unwrap().endereco(), "https://github.com/apud-editor/apud/releases/latest/download/latest.json");
    assert_eq!(Canal::ler("teste").unwrap().endereco(), "https://github.com/apud-editor/apud/releases/download/canal-de-teste/latest.json");
}

#[test]
fn a_interface_nao_manda_um_endereco() {
    for ruim in ["", "Teste", "https://exemplo.com/latest.json", "../teste"] {
        assert!(Canal::ler(ruim).is_err(), "{ruim}");
    }
}

#[test]
fn a_versao_se_compara_como_numero() {
    assert!(e_mais_nova("0.1.99", "0.1.100"));
    assert!(e_mais_nova("0.0.1", "0.1.1"));
    assert!(!e_mais_nova("0.1.100", "0.1.99"));
    assert!(!e_mais_nova("0.1.100", "0.1.100"));
    assert!(!e_mais_nova("0.1.100", "mais nova"));
}

#[test]
fn o_instalador_so_vem_das_versoes_publicadas_deste_repositorio() {
    assert!(instalador_e_daqui("https://github.com/apud-editor/apud/releases/download/teste-612/Apud.Editor_0.1.612_x64-setup.exe"));
    for ruim in [
        "http://github.com/apud-editor/apud/releases/download/teste-612/a.exe",
        "https://github.com/outro/apud/releases/download/teste-612/a.exe",
        "https://github.com.exemplo.com/apud-editor/apud/releases/download/teste-612/a.exe",
        "https://github.com/apud-editor/apud/releases/download/../../../../outro/a.exe",
        "https://github.com/apud-editor/apud/releases/download/%2e%2e/a.exe",
    ] {
        assert!(!instalador_e_daqui(ruim), "{ruim}");
    }
}

#[test]
fn aceita_o_instalador_assinado_para_a_versao_anunciada() {
    let c = Chave::nova();
    assert_eq!(conferir_assinatura(INSTALADOR, &c.assinar(INSTALADOR, DE_100), &c.publica(), "0.1.100"), Ok(()));
}

#[test]
fn recusa_um_instalador_mudado_em_um_byte() {
    let c = Chave::nova();
    let assinatura = c.assinar(INSTALADOR, DE_100);
    let mut mudado = INSTALADOR.to_vec();
    mudado[3] ^= 1;
    assert_eq!(conferir_assinatura(&mudado, &assinatura, &c.publica(), "0.1.100"), Err(Recusa::AssinaturaNaoConfere));
}

#[test]
fn recusa_a_assinatura_de_outra_chave() {
    let (nossa, outra) = (Chave::nova(), Chave::nova());
    assert_eq!(conferir_assinatura(INSTALADOR, &outra.assinar(INSTALADOR, DE_100), &nossa.publica(), "0.1.100"), Err(Recusa::AssinaturaNaoConfere));
}

#[test]
fn recusa_um_numero_novo_apontando_para_um_instalador_antigo() {
    let c = Chave::nova();
    assert_eq!(conferir_assinatura(INSTALADOR, &c.assinar(INSTALADOR, DE_100), &c.publica(), "0.1.900"), Err(Recusa::OutraVersao));
}

#[test]
fn recusa_uma_assinatura_que_nao_diz_a_versao() {
    let c = Chave::nova();
    let sem = c.assinar(INSTALADOR, "timestamp:1797902996\tfile:Apud.Editor_0.1.100_x64-setup.exe");
    assert_eq!(conferir_assinatura(INSTALADOR, &sem, &c.publica(), "0.1.100"), Err(Recusa::OutraVersao));
}

#[test]
fn recusa_o_comentario_trocado_depois_de_assinar() {
    // A versão mora no comentário, que também é assinado: trocar só o número não passa.
    let c = Chave::nova();
    let texto = String::from_utf8(STANDARD.decode(c.assinar(INSTALADOR, DE_100)).unwrap()).unwrap();
    let trocada = STANDARD.encode(texto.replace("version:0.1.100", "version:0.1.900"));
    assert_eq!(conferir_assinatura(INSTALADOR, &trocada, &c.publica(), "0.1.900"), Err(Recusa::AssinaturaNaoConfere));
}

#[test]
fn recusa_uma_assinatura_estragada_sem_derrubar_o_programa() {
    let c = Chave::nova();
    for ruim in ["", "não é base64", "YWJj"] {
        assert_eq!(conferir_assinatura(INSTALADOR, ruim, &c.publica(), "0.1.100"), Err(Recusa::AssinaturaNaoConfere));
    }
}

/// A configuração do programa é lida do arquivo de verdade: sem ela, o plugin afrouxaria sozinho.
#[test]
fn a_configuracao_do_plugin_e_a_segura() {
    let conf = include_str!("../../tauri.conf.json");
    assert!(conf.contains(r#""requireSignedVersion": true"#));
    assert!(conf.contains(r#""installMode": "passive""#));
    for proibida in ["dangerous", "allowDowngrades", "endpoints"] {
        assert!(!conf.contains(proibida), "{proibida}");
    }
}
