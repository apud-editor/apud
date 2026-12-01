//! Os arquivos .apud no disco: listar, ler, criar, salvar e renomear.
//! Desde a parte 4a-2, também os modelos da pessoa (.apudmodelo), na pasta
//! Documentos\Apud\Modelos, com as mesmas garantias.
//!
//! Este módulo não sabe o que tem dentro de um .apud (isso é da interface).
//! O trabalho dele é nunca perder nem estragar um arquivo:
//!
//! - Salvar é "atômico": o texto novo vai primeiro para um arquivo temporário,
//!   que é gravado até o fim no disco e só então toma o lugar do antigo. Se o
//!   computador desligar no meio, fica o arquivo antigo inteiro, nunca metade.
//! - Criar e renomear nunca passam por cima de um arquivo que já existe:
//!   o nome ganha "(2)", "(3)"...
//! - Só se aceita um nome de arquivo simples, dentro da pasta dos trabalhos.

use std::fs::{self, File, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::thread::sleep;
use std::time::{Duration, UNIX_EPOCH};

pub const EXTENSAO: &str = ".apud";
/// A extensão dos modelos da pessoa (parte 4a-2, escolha do Francisco).
pub const EXTENSAO_DO_MODELO: &str = ".apudmodelo";

/// Um arquivo encontrado na pasta, para o painel.
#[derive(Debug, Clone, PartialEq)]
pub struct ArquivoLido {
    /// Nome do arquivo, como "Relato de estágio.apud".
    pub arquivo: String,
    /// Última modificação, em milissegundos desde 1970.
    pub modificado: u64,
    /// O conteúdo, ou o motivo de não ter conseguido ler.
    pub conteudo: Result<String, String>,
}

/// A pasta dos trabalhos (no Windows, Documentos\Apud) ou a dos modelos da
/// pessoa (Documentos\Apud\Modelos). Cada uma só mexe nos arquivos da
/// extensão dela.
pub struct Pasta {
    raiz: PathBuf,
    extensao: &'static str,
    /// O nome do arquivo quando o nome dado não serve ("Trabalho sem título").
    sem_nome: &'static str,
}

impl Pasta {
    /// Abre a pasta dos trabalhos (.apud), criando se ainda não existir.
    pub fn abrir(raiz: impl Into<PathBuf>) -> Result<Pasta, String> {
        Pasta::abrir_com(raiz, EXTENSAO, "Trabalho sem título")
    }

    /// Abre a pasta dos modelos da pessoa (.apudmodelo), criando se ainda não existir.
    pub fn abrir_modelos(raiz: impl Into<PathBuf>) -> Result<Pasta, String> {
        Pasta::abrir_com(raiz, EXTENSAO_DO_MODELO, "Modelo sem nome")
    }

    fn abrir_com(raiz: impl Into<PathBuf>, extensao: &'static str, sem_nome: &'static str) -> Result<Pasta, String> {
        let raiz = raiz.into();
        fs::create_dir_all(&raiz)
            .map_err(|e| format!("não consegui criar a pasta {}: {}", raiz.display(), traduzir(&e)))?;
        Ok(Pasta { raiz, extensao, sem_nome })
    }

    pub fn raiz(&self) -> &Path {
        &self.raiz
    }

    /// Lista os arquivos da extensão da pasta, do mais recente para o mais antigo.
    pub fn listar(&self) -> Result<Vec<ArquivoLido>, String> {
        let entradas = fs::read_dir(&self.raiz).map_err(|e| format!("não consegui ler a pasta: {}", traduzir(&e)))?;
        let mut lista = Vec::new();
        for entrada in entradas.flatten() {
            let arquivo = entrada.file_name().to_string_lossy().into_owned();
            if nome_valido_com(&arquivo, self.extensao).is_err() || !entrada.path().is_file() {
                continue;
            }
            let modificado = entrada
                .metadata()
                .and_then(|m| m.modified())
                .ok()
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            let conteudo = fs::read_to_string(entrada.path()).map_err(|e| traduzir(&e));
            lista.push(ArquivoLido { arquivo, modificado, conteudo });
        }
        lista.sort_by(|a, b| b.modificado.cmp(&a.modificado).then(a.arquivo.cmp(&b.arquivo)));
        Ok(lista)
    }

    pub fn ler(&self, arquivo: &str) -> Result<String, String> {
        let caminho = self.caminho(arquivo)?;
        fs::read_to_string(&caminho).map_err(|e| format!("não consegui abrir {arquivo}: {}", traduzir(&e)))
    }

    /// Grava o conteúdo de um arquivo que já existe, sem risco de deixar o arquivo pela metade.
    pub fn salvar(&self, arquivo: &str, conteudo: &str) -> Result<(), String> {
        let destino = self.caminho(arquivo)?;
        if !destino.is_file() {
            return Err(format!("o arquivo {arquivo} não está mais na pasta (foi apagado ou renomeado?)"));
        }
        gravar_atomico(&destino, conteudo.as_bytes())
            .map_err(|e| format!("não consegui salvar {arquivo}: {}", traduzir(&e)))
    }

    /// Cria um arquivo novo a partir de um nome ("Relato de estágio"). Devolve o nome do arquivo criado.
    pub fn criar(&self, nome: &str, conteudo: &str) -> Result<String, String> {
        let arquivo = self.nome_livre(&nome_de_arquivo_com(nome, self.extensao, self.sem_nome), None);
        let destino = self.raiz.join(&arquivo);
        // create_new: falha se o arquivo aparecer de repente, em vez de passar por cima.
        let mut f = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&destino)
            .map_err(|e| format!("não consegui criar {arquivo}: {}", traduzir(&e)))?;
        f.write_all(conteudo.as_bytes())
            .and_then(|_| f.sync_all())
            .map_err(|e| format!("não consegui gravar {arquivo}: {}", traduzir(&e)))?;
        Ok(arquivo)
    }

    /// Troca o nome do arquivo para combinar com o novo nome do trabalho. Devolve o novo nome do arquivo.
    pub fn renomear(&self, arquivo: &str, novo_nome: &str) -> Result<String, String> {
        let origem = self.caminho(arquivo)?;
        let desejado = nome_de_arquivo_com(novo_nome, self.extensao, self.sem_nome);
        if desejado.to_lowercase() == arquivo.to_lowercase() {
            // Mesmo nome (no Windows, maiúsculas e minúsculas não contam): só troca a grafia.
            if desejado != arquivo {
                renomear_com_tentativas(&origem, &self.raiz.join(&desejado))
                    .map_err(|e| format!("não consegui renomear: {}", traduzir(&e)))?;
            }
            return Ok(desejado);
        }
        let novo = self.nome_livre(&desejado, Some(arquivo));
        if novo.eq_ignore_ascii_case(arquivo) {
            // O nome livre é o atual ("Relato (2)" renomeado para "Relato", que está ocupado).
            return Ok(arquivo.to_string());
        }
        let destino = self.raiz.join(&novo);
        if destino.exists() {
            return Err(format!("já existe um arquivo {novo}"));
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui renomear: {}", traduzir(&e)))?;
        Ok(novo)
    }

    /// Apaga um arquivo da pasta (parte 4b-1: um modelo da pessoa, depois da
    /// confirmação na tela). Só aceita um arquivo da extensão da pasta, que
    /// esteja nela.
    pub fn apagar(&self, arquivo: &str) -> Result<(), String> {
        let caminho = self.caminho(arquivo)?;
        if !caminho.is_file() {
            return Err(format!("o arquivo {arquivo} não está mais na pasta"));
        }
        fs::remove_file(&caminho).map_err(|e| format!("não consegui apagar {arquivo}: {}", traduzir(&e)))
    }

    /// Caminho completo de um arquivo, depois de conferir que o nome é aceitável.
    fn caminho(&self, arquivo: &str) -> Result<PathBuf, String> {
        nome_valido_com(arquivo, self.extensao)?;
        Ok(self.raiz.join(arquivo))
    }

    /// "Nome.apud", ou "Nome (2).apud" se já existir, e assim por diante.
    fn nome_livre(&self, desejado: &str, ignorar: Option<&str>) -> String {
        let base = desejado.strip_suffix(self.extensao).unwrap_or(desejado);
        let ocupado = |n: &str| {
            ignorar.map_or(true, |i| !i.eq_ignore_ascii_case(n)) && self.raiz.join(n).exists()
        };
        if !ocupado(desejado) {
            return desejado.to_string();
        }
        (2..)
            .map(|i| format!("{base} ({i}){}", self.extensao))
            .find(|n| !ocupado(n))
            .unwrap()
    }
}

/// Grava um arquivo inteiro sem risco de deixá-lo pela metade: o conteúdo vai
/// para um temporário na mesma pasta, que é gravado até o fim no disco e só
/// então toma o lugar do arquivo. Serve para os .apud e para os PDFs exportados.
pub fn gravar_atomico(destino: &Path, conteudo: &[u8]) -> io::Result<()> {
    // O temporário começa com ponto, para o painel não listá-lo, e fica na mesma
    // pasta, para a troca final ser instantânea.
    let pasta = destino.parent().ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "pasta inválida"))?;
    let nome = destino.file_name().ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "nome inválido"))?;
    let temporario = pasta.join(format!(".{}.salvando", nome.to_string_lossy()));
    {
        let mut f = File::create(&temporario)?;
        f.write_all(conteudo)?;
        f.sync_all()?; // garante que está no disco antes da troca
    }
    if let Err(e) = renomear_com_tentativas(&temporario, destino) {
        let _ = fs::remove_file(&temporario);
        return Err(e);
    }
    Ok(())
}

/// Mensagens de erro do sistema em português.
pub fn traduzir_erro(e: &io::Error) -> String {
    traduzir(e)
}

/// No Windows, o antivírus ou o OneDrive às vezes seguram o arquivo por um
/// instante. Tenta de novo algumas vezes antes de desistir.
fn renomear_com_tentativas(de: &Path, para: &Path) -> io::Result<()> {
    let mut ultimo = None;
    for tentativa in 0..6 {
        match fs::rename(de, para) {
            Ok(()) => return Ok(()),
            Err(e) if e.kind() == io::ErrorKind::PermissionDenied || e.raw_os_error() == Some(32) => {
                ultimo = Some(e);
                sleep(Duration::from_millis(50 << tentativa));
            }
            Err(e) => return Err(e),
        }
    }
    Err(ultimo.unwrap())
}

/// Confere se é um nome de arquivo .apud simples, sem pastas no meio.
pub fn nome_valido(arquivo: &str) -> Result<(), String> {
    nome_valido_com(arquivo, EXTENSAO)
}

/// Confere se é um nome de arquivo simples com a extensão pedida, sem pastas no meio.
pub fn nome_valido_com(arquivo: &str, extensao: &str) -> Result<(), String> {
    let ok = arquivo.ends_with(extensao)
        && arquivo.len() > extensao.len()
        && !arquivo.starts_with('.')
        && !arquivo.contains(['/', '\\', ':'])
        && !arquivo.contains("..");
    if ok {
        Ok(())
    } else {
        Err(format!("nome de arquivo não aceito: {arquivo}"))
    }
}

/// Transforma o nome do trabalho num nome de arquivo que o Windows aceita.
pub fn nome_de_arquivo(nome: &str) -> String {
    nome_de_arquivo_com(nome, EXTENSAO, "Trabalho sem título")
}

/// Transforma um nome (de trabalho ou de modelo) num nome de arquivo que o Windows aceita.
pub fn nome_de_arquivo_com(nome: &str, extensao: &str, sem_nome: &str) -> String {
    let mut base: String = nome
        .chars()
        .map(|c| if "<>:\"/\\|?*".contains(c) || c.is_control() { ' ' } else { c })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");
    // O Windows não aceita nome terminado em ponto ou espaço, nem começado por ponto (aqui, temporários).
    base = base.trim_matches(|c: char| c == '.' || c == ' ').to_string();
    // Nomes muito longos dão problema no Windows; corta com folga.
    if base.chars().count() > 120 {
        base = base.chars().take(120).collect::<String>().trim_end_matches(['.', ' ']).to_string();
    }
    // Nomes que o Windows reserva para aparelhos: CON, PRN, AUX, NUL, COM1, LPT1...
    let maiusculo = base.to_uppercase();
    let reservado = ["CON", "PRN", "AUX", "NUL"].contains(&maiusculo.as_str())
        || (maiusculo.is_ascii()
            && maiusculo.len() == 4
            && ["COM", "LPT"].contains(&&maiusculo[..3])
            && maiusculo[3..].chars().all(|c| c.is_ascii_digit()));
    if base.is_empty() || reservado {
        base = format!("{sem_nome}{}", if reservado { format!(" {base}") } else { String::new() });
    }
    format!("{base}{extensao}")
}

/// Mensagens de erro do sistema em português.
fn traduzir(e: &io::Error) -> String {
    match e.kind() {
        io::ErrorKind::NotFound => "o arquivo não foi encontrado".into(),
        io::ErrorKind::PermissionDenied => "o Windows não deu permissão (o arquivo pode estar aberto em outro programa)".into(),
        io::ErrorKind::AlreadyExists => "já existe um arquivo com esse nome".into(),
        io::ErrorKind::InvalidData => "o arquivo não é texto válido".into(),
        _ if e.raw_os_error() == Some(112) || e.raw_os_error() == Some(28) => "o disco está cheio".into(),
        _ => e.to_string(),
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    fn pasta_de_teste(nome: &str) -> Pasta {
        let raiz = std::env::temp_dir().join(format!("apud-teste-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        Pasta::abrir(raiz).unwrap()
    }

    #[test]
    fn a_pasta_dos_modelos_so_mexe_nos_modelos() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-modelos-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let trabalhos = Pasta::abrir(&raiz).unwrap();
        let modelos = Pasta::abrir_modelos(raiz.join("Modelos")).unwrap();
        assert_eq!(trabalhos.criar("APA – Revista X", "t").unwrap(), "APA – Revista X.apud");
        assert_eq!(modelos.criar("APA – Revista X", "m").unwrap(), "APA – Revista X.apudmodelo");
        assert_eq!(modelos.criar("APA – Revista X", "m2").unwrap(), "APA – Revista X (2).apudmodelo");
        assert_eq!(modelos.criar("???", "m3").unwrap(), "Modelo sem nome.apudmodelo");
        // Cada pasta lista só a sua extensão (a pasta Modelos fica dentro da dos trabalhos).
        assert_eq!(trabalhos.listar().unwrap().len(), 1);
        assert_eq!(modelos.listar().unwrap().len(), 3);
        assert!(modelos.ler("APA – Revista X.apud").is_err());
        assert!(trabalhos.ler("Modelos/APA – Revista X.apudmodelo").is_err());
        assert_eq!(modelos.renomear("APA – Revista X (2).apudmodelo", "Revista Y").unwrap(), "Revista Y.apudmodelo");
        modelos.salvar("Revista Y.apudmodelo", "m4").unwrap();
        assert_eq!(modelos.ler("Revista Y.apudmodelo").unwrap(), "m4");
    }

    #[test]
    fn apagar_so_apaga_o_arquivo_da_pasta() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-apagar-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let p = Pasta::abrir_modelos(&raiz).unwrap();
        let a = p.criar("Revista X", "{}").unwrap();
        fs::write(raiz.join("outro.apud"), "x").unwrap();
        assert!(p.apagar("outro.apud").is_err(), "a pasta dos modelos não apaga trabalhos");
        assert!(p.apagar("../fora.apudmodelo").is_err());
        p.apagar(&a).unwrap();
        assert!(!raiz.join(&a).exists());
        assert!(raiz.join("outro.apud").exists());
        assert!(p.apagar(&a).unwrap_err().contains("não está mais"));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn cria_salva_le_e_lista() {
        let p = pasta_de_teste("basico");
        let a = p.criar("Relato de estágio", "um").unwrap();
        assert_eq!(a, "Relato de estágio.apud");
        p.salvar(&a, "dois").unwrap();
        assert_eq!(p.ler(&a).unwrap(), "dois");
        let lista = p.listar().unwrap();
        assert_eq!(lista.len(), 1);
        assert_eq!(lista[0].conteudo, Ok("dois".to_string()));
        // O temporário não sobra na pasta.
        assert_eq!(fs::read_dir(p.raiz()).unwrap().count(), 1);
    }

    #[test]
    fn nunca_passa_por_cima_de_outro_arquivo() {
        let p = pasta_de_teste("nomes");
        assert_eq!(p.criar("Relato", "a").unwrap(), "Relato.apud");
        assert_eq!(p.criar("Relato", "b").unwrap(), "Relato (2).apud");
        assert_ne!(p.criar("Relato", "c").unwrap(), "Relato.apud");
        assert_eq!(p.ler("Relato.apud").unwrap(), "a");
        assert_eq!(p.ler("Relato (2).apud").unwrap(), "b");
        fs::remove_file(p.raiz().join("Relato (3).apud")).unwrap();
        // Renomear para um nome ocupado ganha número; se o número livre é o atual, fica como está.
        assert_eq!(p.renomear("Relato (2).apud", "Relato").unwrap(), "Relato (2).apud");
        let c = p.criar("Outro", "c").unwrap();
        assert_eq!(p.renomear(&c, "Relato").unwrap(), "Relato (3).apud");
        assert_eq!(p.ler("Relato.apud").unwrap(), "a");
        assert_eq!(p.ler("Relato (2).apud").unwrap(), "b");
        assert_eq!(p.ler("Relato (3).apud").unwrap(), "c");
    }

    #[test]
    fn renomear_para_o_mesmo_nome_nao_muda_nada() {
        let p = pasta_de_teste("mesmo");
        let a = p.criar("Artigo", "x").unwrap();
        assert_eq!(p.renomear(&a, "Artigo").unwrap(), "Artigo.apud");
        assert_eq!(p.renomear(&a, "  Artigo  ").unwrap(), "Artigo.apud");
        assert_eq!(p.ler("Artigo.apud").unwrap(), "x");
    }

    #[test]
    fn salvar_arquivo_que_sumiu_avisa_em_vez_de_recriar() {
        let p = pasta_de_teste("sumiu");
        let a = p.criar("Artigo", "x").unwrap();
        fs::remove_file(p.raiz().join(&a)).unwrap();
        assert!(p.salvar(&a, "y").unwrap_err().contains("não está mais na pasta"));
    }

    #[test]
    fn recusa_caminhos_fora_da_pasta() {
        let p = pasta_de_teste("caminhos");
        for ruim in ["../fora.apud", "a/b.apud", "a\\b.apud", "C:x.apud", ".escondido.apud", "texto.txt", ".apud"] {
            assert!(p.ler(ruim).is_err(), "{ruim} deveria ser recusado");
            assert!(p.salvar(ruim, "x").is_err());
        }
    }

    #[test]
    fn listar_ignora_temporarios_e_outros_arquivos() {
        let p = pasta_de_teste("lista");
        p.criar("A", "a").unwrap();
        fs::write(p.raiz().join(".A.apud.salvando"), "meio").unwrap();
        fs::write(p.raiz().join("anotacoes.txt"), "x").unwrap();
        let nomes: Vec<_> = p.listar().unwrap().into_iter().map(|a| a.arquivo).collect();
        assert_eq!(nomes, vec!["A.apud"]);
    }

    #[test]
    fn gravar_atomico_substitui_inteiro_e_nao_deixa_temporario() {
        let p = pasta_de_teste("atomico");
        let destino = p.raiz().join("trabalho.pdf");
        gravar_atomico(&destino, b"primeiro").unwrap();
        gravar_atomico(&destino, b"segundo").unwrap();
        assert_eq!(fs::read(&destino).unwrap(), b"segundo");
        assert_eq!(fs::read_dir(p.raiz()).unwrap().count(), 1);
    }

    #[test]
    fn nomes_que_o_windows_aceita() {
        assert_eq!(nome_de_arquivo("Psicologia: teoria e prática"), "Psicologia teoria e prática.apud");
        assert_eq!(nome_de_arquivo("e/ou?"), "e ou.apud");
        assert_eq!(nome_de_arquivo("  ...  "), "Trabalho sem título.apud");
        assert_eq!(nome_de_arquivo("Fim."), "Fim.apud");
        assert_eq!(nome_de_arquivo("CON"), "Trabalho sem título CON.apud");
        assert_eq!(nome_de_arquivo("com1"), "Trabalho sem título com1.apud");
        assert_eq!(nome_de_arquivo("Comida"), "Comida.apud");
        assert_eq!(nome_de_arquivo("abç"), "abç.apud");
        assert_eq!(nome_de_arquivo("Ação: 1ª parte"), "Ação 1ª parte.apud");
        assert_eq!(nome_de_arquivo(&"a".repeat(300)).chars().count(), 120 + 5);
    }
}
