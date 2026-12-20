//! O que a tela Trabalhos guarda na subpasta do Apud (R6f): as prévias da primeira página e os dados das pastas (a cor
//! de cada uma). Moram em "Arquivos do Apud", e não na pasta da pessoa: em Documentos\Apud ficam à vista só os trabalhos
//! e as pastas dela (R3e).
//!
//! - **As prévias** são imagens PNG pequenas, uma por trabalho, em "Arquivos do Apud\Prévias", com o mesmo caminho do
//!   trabalho e ".png" no fim ("Prévias\Pasta\Trabalho.apud.png"). São só uma lembrança: uma que falta ou ficou mais
//!   velha que o trabalho é feita de novo pela tela. Quando o trabalho muda de nome ou de pasta no Apud, a prévia vai
//!   junto; quando ele vai para a Lixeira, a prévia sai, e quando a pasta é apagada, sai a pasta das prévias dela (R9a,
//!   W10). Só saem prévias (os .png com nome de trabalho): nada mais da subpasta do Apud é apagado.
//! - **Os dados das pastas** ficam num arquivo de texto só, "Arquivos do Apud\Pastas.json", gravado sem risco de ficar
//!   pela metade. O que tem dentro é da interface (src/telas/trabalhos/dados-das-pastas.ts).

use super::{gravar_atomico, nome_de_pasta_valido, nome_valido, renomear_com_tentativas, traduzir};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

/// A pasta das prévias, dentro da subpasta do Apud.
pub const PASTA_DAS_PREVIAS: &str = "Prévias";
/// O arquivo dos dados das pastas (a cor de cada uma), dentro da subpasta do Apud.
pub const ARQUIVO_DOS_DADOS_DAS_PASTAS: &str = "Pastas.json";
/// O que vem depois do nome do trabalho no nome da prévia.
const FIM_DA_PREVIA: &str = ".png";
/// Os primeiros bytes de todo PNG: o Apud só guarda o que é mesmo uma imagem PNG.
const ASSINATURA_DO_PNG: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
/// A maior prévia aceita (uma de 480 px tem uns 30 KB).
pub const TAMANHO_MAXIMO_DA_PREVIA: usize = 4 * 1024 * 1024;

/// Uma prévia guardada: o trabalho dela ("Pasta/Trabalho.apud") e quando foi feita, em milissegundos.
#[derive(Debug, Clone, PartialEq)]
pub struct PreviaFeita {
    pub arquivo: String,
    pub feita_em: u64,
}

/// As prévias da primeira página dos trabalhos.
pub struct Previas {
    raiz: PathBuf,
}

impl Previas {
    /// As prévias que moram em `raiz` ("Arquivos do Apud\Prévias"). A pasta só é criada na primeira prévia.
    pub fn em(raiz: impl Into<PathBuf>) -> Previas {
        Previas { raiz: raiz.into() }
    }

    /// Onde mora a prévia de um trabalho, depois de conferir que o nome é o de um trabalho ("Trabalho.apud" ou
    /// "Pasta/Trabalho.apud", de um nível só).
    fn caminho(&self, arquivo: &str) -> Result<PathBuf, String> {
        match arquivo.split_once('/') {
            Some((pasta, nome)) => {
                nome_de_pasta_valido(pasta)?;
                nome_valido(nome)?;
                Ok(self.raiz.join(pasta).join(format!("{nome}{FIM_DA_PREVIA}")))
            }
            None => {
                nome_valido(arquivo)?;
                Ok(self.raiz.join(format!("{arquivo}{FIM_DA_PREVIA}")))
            }
        }
    }

    /// Guarda a prévia de um trabalho (por cima da de antes, sem risco de deixá-la pela metade).
    pub fn guardar(&self, arquivo: &str, png: &[u8]) -> Result<(), String> {
        let caminho = self.caminho(arquivo)?;
        if !png.starts_with(&ASSINATURA_DO_PNG) {
            return Err("a prévia não é uma imagem PNG".to_string());
        }
        if png.len() > TAMANHO_MAXIMO_DA_PREVIA {
            return Err("a prévia é grande demais".to_string());
        }
        if let Some(pasta) = caminho.parent() {
            fs::create_dir_all(pasta).map_err(|e| format!("não consegui criar a pasta das prévias: {}", traduzir(&e)))?;
        }
        gravar_atomico(&caminho, png).map_err(|e| format!("não consegui guardar a prévia: {}", traduzir(&e)))
    }

    /// A prévia de um trabalho, ou nada quando ele ainda não tem uma.
    pub fn ler(&self, arquivo: &str) -> Result<Option<Vec<u8>>, String> {
        match fs::read(self.caminho(arquivo)?) {
            Ok(bytes) => Ok(Some(bytes)),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(format!("não consegui ler a prévia: {}", traduzir(&e))),
        }
    }

    /// As prévias guardadas, com quando cada uma foi feita. Sem a pasta das prévias, nenhuma.
    pub fn listar(&self) -> Result<Vec<PreviaFeita>, String> {
        let mut lista = Vec::new();
        let entradas = match fs::read_dir(&self.raiz) {
            Ok(e) => e,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(lista),
            Err(e) => return Err(format!("não consegui ler a pasta das prévias: {}", traduzir(&e))),
        };
        for entrada in entradas.flatten() {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            let caminho = entrada.path();
            if caminho.is_dir() {
                if nome_de_pasta_valido(&nome).is_err() {
                    continue;
                }
                // Uma pasta que não abre não derruba a lista: as prévias dela são feitas de novo.
                if let Ok(dentro) = fs::read_dir(&caminho) {
                    for e in dentro.flatten() {
                        let n = e.file_name().to_string_lossy().into_owned();
                        if let Some(feita) = previa_do_arquivo(&e.path(), &n) {
                            lista.push(PreviaFeita { arquivo: format!("{nome}/{}", feita.0), feita_em: feita.1 });
                        }
                    }
                }
            } else if let Some(feita) = previa_do_arquivo(&caminho, &nome) {
                lista.push(PreviaFeita { arquivo: feita.0, feita_em: feita.1 });
            }
        }
        lista.sort_by(|a, b| a.arquivo.cmp(&b.arquivo));
        Ok(lista)
    }

    /// Leva a prévia de um trabalho que mudou de nome ou de pasta no Apud. Sem prévia, nada acontece.
    pub fn mover(&self, de: &str, para: &str) -> Result<(), String> {
        let origem = self.caminho(de)?;
        let destino = self.caminho(para)?;
        if origem == destino || !origem.is_file() {
            return Ok(());
        }
        if let Some(pasta) = destino.parent() {
            fs::create_dir_all(pasta).map_err(|e| format!("não consegui criar a pasta das prévias: {}", traduzir(&e)))?;
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui levar a prévia: {}", traduzir(&e)))
    }

    /// Leva as prévias de uma pasta que mudou de nome no Apud. Se a pasta nova já tem prévias (de uma pasta de antes com
    /// o mesmo nome), elas ficam, e as desta são feitas de novo pela tela.
    pub fn mover_pasta(&self, de: &str, para: &str) -> Result<(), String> {
        nome_de_pasta_valido(de)?;
        nome_de_pasta_valido(para)?;
        let origem = self.raiz.join(de);
        let destino = self.raiz.join(para);
        if de == para || !origem.is_dir() || destino.exists() {
            return Ok(());
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui levar as prévias da pasta: {}", traduzir(&e)))
    }
}

impl Previas {
    /// Tira a prévia de um trabalho que foi para a Lixeira (R9a, W10). Sem prévia, nada acontece. Ela é só uma lembrança: se
    /// o trabalho voltar da Lixeira, a tela a faz de novo.
    pub fn apagar(&self, arquivo: &str) -> Result<(), String> {
        match fs::remove_file(self.caminho(arquivo)?) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("não consegui tirar a prévia: {}", traduzir(&e))),
        }
    }

    /// Tira a pasta das prévias de uma pasta que o Apud apagou (os trabalhos já saíram dela, e as prévias foram junto).
    /// Só as prévias saem; se sobrar outra coisa lá dentro, a pasta fica.
    pub fn apagar_pasta(&self, pasta: &str) -> Result<(), String> {
        nome_de_pasta_valido(pasta)?;
        let dela = self.raiz.join(pasta);
        let entradas = match fs::read_dir(&dela) {
            Ok(e) => e,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(()),
            Err(e) => return Err(format!("não consegui ler a pasta das prévias: {}", traduzir(&e))),
        };
        for entrada in entradas.flatten() {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            if previa_do_arquivo(&entrada.path(), &nome).is_some() {
                fs::remove_file(entrada.path()).map_err(|e| format!("não consegui tirar a prévia: {}", traduzir(&e)))?;
            }
        }
        match fs::remove_dir(&dela) {
            Ok(()) => Ok(()),
            // Sobrou outra coisa (que não é prévia): a pasta fica.
            Err(_) if dela.is_dir() => Ok(()),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("não consegui tirar a pasta das prévias: {}", traduzir(&e))),
        }
    }
}

/// O trabalho e a data de uma prévia ("Trabalho.apud.png" → "Trabalho.apud"), ou nada se o arquivo não é uma prévia.
fn previa_do_arquivo(caminho: &Path, nome: &str) -> Option<(String, u64)> {
    let trabalho = nome.strip_suffix(FIM_DA_PREVIA)?;
    nome_valido(trabalho).ok()?;
    let dados = fs::metadata(caminho).ok()?;
    if !dados.is_file() {
        return None;
    }
    let feita_em = dados.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_millis() as u64;
    Some((trabalho.to_string(), feita_em))
}

/// Lê o arquivo dos dados das pastas. Nada (`None`) quando ele ainda não existe: todas as pastas têm a cor de sempre.
pub fn ler_dados_das_pastas(caminho: &Path) -> Result<Option<String>, String> {
    match fs::read(caminho) {
        Ok(bytes) => String::from_utf8(bytes).map(Some).map_err(|_| "o arquivo das pastas não é texto: está estragado".to_string()),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("não consegui ler os dados das pastas: {}", traduzir(&e))),
    }
}

/// Grava o arquivo dos dados das pastas inteiro, sem risco de deixá-lo pela metade (cria na primeira vez).
pub fn salvar_dados_das_pastas(caminho: &Path, conteudo: &str) -> Result<(), String> {
    gravar_atomico(caminho, conteudo.as_bytes()).map_err(|e| format!("não consegui gravar os dados das pastas: {}", traduzir(&e)))
}

#[cfg(test)]
mod testes {
    use super::*;

    fn raiz_de_teste(nome: &str) -> PathBuf {
        let raiz = std::env::temp_dir().join(format!("apud-teste-tela-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        raiz
    }

    fn png(marca: u8) -> Vec<u8> {
        let mut p = ASSINATURA_DO_PNG.to_vec();
        p.push(marca);
        p
    }

    #[test]
    fn a_previa_e_guardada_lida_e_listada_com_o_caminho_do_trabalho() {
        let raiz = raiz_de_teste("previas");
        let previas = Previas::em(&raiz);
        assert_eq!(previas.listar().unwrap(), vec![], "sem a pasta das prévias, nenhuma");
        assert_eq!(previas.ler("Relato.apud").unwrap(), None);
        previas.guardar("Relato.apud", &png(1)).unwrap();
        previas.guardar("TCC/Projeto.apud", &png(2)).unwrap();
        assert_eq!(previas.ler("Relato.apud").unwrap(), Some(png(1)));
        assert_eq!(previas.ler("TCC/Projeto.apud").unwrap(), Some(png(2)));
        assert!(raiz.join("TCC").join("Projeto.apud.png").is_file(), "o mesmo caminho do trabalho, com .png");
        let lista: Vec<String> = previas.listar().unwrap().into_iter().map(|p| p.arquivo).collect();
        assert_eq!(lista, vec!["Relato.apud", "TCC/Projeto.apud"]);
        // Por cima da de antes.
        previas.guardar("Relato.apud", &png(3)).unwrap();
        assert_eq!(previas.ler("Relato.apud").unwrap(), Some(png(3)));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn so_um_png_com_nome_de_trabalho_vira_previa() {
        let raiz = raiz_de_teste("previas-recusadas");
        let previas = Previas::em(&raiz);
        assert!(previas.guardar("Relato.apud", b"<svg/>").is_err(), "só PNG");
        for ruim in ["../fora.apud", "Relato.txt", "A/B/C.apud", ".escondido.apud", "Modelos/Relato.apud", "Pasta/../x.apud", "C:\\x.apud"] {
            assert!(previas.guardar(ruim, &png(1)).is_err(), "{ruim}");
            assert!(previas.ler(ruim).is_err(), "{ruim}");
        }
        // Na pasta das prévias, o que não é prévia de um trabalho não entra na lista.
        fs::create_dir_all(&raiz).unwrap();
        fs::write(raiz.join("leia-me.txt"), "x").unwrap();
        fs::write(raiz.join(".Relato.apud.png.1-2.salvando"), "x").unwrap();
        assert_eq!(previas.listar().unwrap(), vec![]);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_previa_vai_junto_quando_o_trabalho_ou_a_pasta_mudam_de_nome() {
        let raiz = raiz_de_teste("previas-mover");
        let previas = Previas::em(&raiz);
        previas.guardar("Relato.apud", &png(1)).unwrap();
        previas.mover("Relato.apud", "TCC/Relato final.apud").unwrap();
        assert_eq!(previas.ler("Relato.apud").unwrap(), None);
        assert_eq!(previas.ler("TCC/Relato final.apud").unwrap(), Some(png(1)));
        // Sem prévia, mover não faz nada e não é erro.
        previas.mover("Outro.apud", "TCC/Outro.apud").unwrap();
        // A pasta muda de nome: as prévias vão junto.
        previas.mover_pasta("TCC", "Mestrado").unwrap();
        assert_eq!(previas.ler("Mestrado/Relato final.apud").unwrap(), Some(png(1)));
        assert!(!raiz.join("TCC").exists());
        // Uma pasta que já tem prévias não recebe as de outra por cima.
        previas.guardar("Antiga/Relato final.apud", &png(9)).unwrap();
        previas.mover_pasta("Mestrado", "Antiga").unwrap();
        assert_eq!(previas.ler("Antiga/Relato final.apud").unwrap(), Some(png(9)));
        assert_eq!(previas.ler("Mestrado/Relato final.apud").unwrap(), Some(png(1)));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_previa_sai_com_o_trabalho_e_a_pasta_das_previas_sai_com_a_pasta() {
        let raiz = raiz_de_teste("previas-apagar");
        let previas = Previas::em(&raiz);
        previas.guardar("Relato.apud", &png(1)).unwrap();
        previas.guardar("TCC/Projeto.apud", &png(2)).unwrap();
        previas.apagar("Relato.apud").unwrap();
        assert_eq!(previas.ler("Relato.apud").unwrap(), None);
        assert!(!raiz.join("Relato.apud.png").exists());
        // Sem prévia, apagar não faz nada e não é erro; um nome que não é de trabalho é recusado.
        previas.apagar("Relato.apud").unwrap();
        assert!(previas.apagar("../fora.apud").is_err());
        // A pasta: saem as prévias e a pasta delas.
        previas.apagar_pasta("TCC").unwrap();
        assert!(!raiz.join("TCC").exists());
        previas.apagar_pasta("TCC").unwrap();
        assert!(previas.apagar_pasta("..").is_err());
        // O que não é prévia fica, e a pasta também.
        previas.guardar("Mestrado/Capítulo.apud", &png(3)).unwrap();
        fs::write(raiz.join("Mestrado").join("leia-me.txt"), "x").unwrap();
        previas.apagar_pasta("Mestrado").unwrap();
        assert!(raiz.join("Mestrado").join("leia-me.txt").is_file());
        assert_eq!(previas.ler("Mestrado/Capítulo.apud").unwrap(), None);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn os_dados_das_pastas_comecam_vazios_e_sao_gravados_inteiros() {
        let raiz = raiz_de_teste("dados-das-pastas");
        fs::create_dir_all(&raiz).unwrap();
        let caminho = raiz.join(ARQUIVO_DOS_DADOS_DAS_PASTAS);
        assert_eq!(ler_dados_das_pastas(&caminho).unwrap(), None);
        salvar_dados_das_pastas(&caminho, "{\"versao\":1}").unwrap();
        assert_eq!(ler_dados_das_pastas(&caminho).unwrap().as_deref(), Some("{\"versao\":1}"));
        fs::write(&caminho, [0xff, 0xfe, 0x00]).unwrap();
        assert!(ler_dados_das_pastas(&caminho).unwrap_err().contains("estragado"));
        let _ = fs::remove_dir_all(&raiz);
    }
}
