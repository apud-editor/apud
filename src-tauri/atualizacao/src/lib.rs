// As regras da atualização do programa (R12c): os dois endereços, o que é uma versão mais nova e o que é recusado.
// O plugin oficial (tauri-plugin-updater) procura, baixa e instala; estas regras ficam à parte, sem o Tauri, para terem
// testes. A assinatura é conferida duas vezes: aqui, logo depois de baixar, e pelo plugin, ao baixar e ao instalar.

use base64::{engine::general_purpose::STANDARD, Engine};
use minisign_verify::{PublicKey, Signature};
use semver::Version;

/// De onde vêm as versões: as que o Francisco liberou para todos, ou cada uma que está em teste.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Canal {
    Normal,
    Teste,
}

impl Canal {
    /// O canal que a interface pediu. Ela só diz o nome: nunca um endereço.
    pub fn ler(nome: &str) -> Result<Canal, String> {
        match nome {
            "normal" => Ok(Canal::Normal),
            "teste" => Ok(Canal::Teste),
            _ => Err("esse canal de atualização não existe".into()),
        }
    }

    pub fn endereco(self) -> &'static str {
        match self {
            Canal::Normal => "https://github.com/apud-editor/apud/releases/latest/download/latest.json",
            Canal::Teste => "https://github.com/apud-editor/apud/releases/download/canal-de-teste/latest.json",
        }
    }
}

/// A versão anunciada é maior que a instalada? Igual, menor ou ilegível: não.
pub fn e_mais_nova(instalada: &str, anunciada: &str) -> bool {
    match (Version::parse(instalada), Version::parse(anunciada)) {
        (Ok(i), Ok(a)) => a > i,
        _ => false,
    }
}

const ONDE_FICAM_OS_INSTALADORES: &str = "https://github.com/apud-editor/apud/releases/download/";

/// O endereço do instalador é de uma versão publicada neste repositório? (O latest.json não é assinado.)
pub fn instalador_e_daqui(endereco: &str) -> bool {
    endereco
        .strip_prefix(ONDE_FICAM_OS_INSTALADORES)
        .is_some_and(|resto| !resto.contains("..") && resto.chars().all(|c| c.is_ascii_alphanumeric() || "-_./".contains(c)))
}

/// Por que um instalador baixado foi recusado.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Recusa {
    /// O arquivo mudou no caminho, ou foi assinado com outra chave.
    AssinaturaNaoConfere,
    /// O arquivo é nosso, mas de outra versão (ou a assinatura não diz de qual).
    OutraVersao,
}

fn de_base64(texto: &str) -> Option<String> {
    String::from_utf8(STANDARD.decode(texto.trim()).ok()?).ok()
}

/// O instalador foi assinado com a nossa chave, e para a versão que o latest.json anunciou?
pub fn conferir_assinatura(instalador: &[u8], assinatura: &str, chave_publica: &str, versao: &str) -> Result<(), Recusa> {
    let lidas = || {
        let chave = PublicKey::decode(&de_base64(chave_publica)?).ok()?;
        let assinatura = Signature::decode(&de_base64(assinatura)?).ok()?;
        Some((chave, assinatura))
    };
    let (chave, assinatura) = lidas().ok_or(Recusa::AssinaturaNaoConfere)?;
    chave.verify(instalador, &assinatura, false).map_err(|_| Recusa::AssinaturaNaoConfere)?;
    // Só agora o comentário vale: ele também é assinado, e é o `verify` que confere isso.
    let assinada = assinatura.trusted_comment().split('\t').find_map(|p| p.strip_prefix("version:"));
    if assinada == Some(versao) {
        Ok(())
    } else {
        Err(Recusa::OutraVersao)
    }
}

#[cfg(test)]
mod testes;
