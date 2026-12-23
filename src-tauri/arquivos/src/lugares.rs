//! Onde moram os arquivos do Apud (R3g-3), calculados num lugar só a partir da pasta dos trabalhos.
//!
//! Na pasta dos trabalhos (no Windows, Documentos\Apud) ficam à vista só os trabalhos e as pastas da pessoa. O que é
//! do Apud mora na subpasta "Arquivos do Apud": a biblioteca (e as cópias dela "estragada"), a pasta "Modelos" inteira
//! (os modelos e os esqueletos que a pessoa salvou) e as cópias de segurança. Se a pasta dos trabalhos mudar de lugar
//! (o "Trocar…" das Preferências, na etapa 6), tudo vem junto: os lugares saem só dela.
//!
//! **A mudança de quem já usa o Apud** acontece na primeira abertura depois da atualização, em dois tempos:
//!
//! 1. **Copiar e conferir.** Cada arquivo do lugar antigo é copiado para o lugar novo (gravado inteiro, como toda
//!    gravação do Apud) e a cópia é lida de volta e comparada, byte a byte, com o original. Nada sai do lugar antigo
//!    neste tempo. Só quando **todas** as cópias conferem, o Apud grava a marca ".mudança feita" na subpasta: a partir
//!    dela, o lugar novo é o que vale.
//! 2. **Tirar do lugar antigo.** Com a marca gravada, cada arquivo antigo sai, mas só depois de o Apud conferir de novo
//!    que o lugar novo tem um arquivo igual. Um arquivo antigo diferente do novo (um Apud de antes gravou nele depois da
//!    mudança) não se perde nem passa por cima de nada: vai para o lugar novo com outro nome ("Nome (2).ext").
//!
//! Se algo falhar no primeiro tempo, nada sai do lugar, e o Apud continua lendo e gravando no lugar antigo até a próxima
//! abertura, quando tenta de novo do começo. Sem a marca, o que já foi copiado para a subpasta é só um rascunho do Apud:
//! a próxima tentativa grava por cima. Se algo falhar no segundo tempo (o OneDrive segurando um arquivo), o lugar novo
//! já vale e o que sobrou no antigo sai na próxima abertura. Uma mudança interrompida (o Apud fechado, o computador
//! desligado) termina ou recomeça na próxima abertura: cada cópia é gravada inteira ou não é gravada, e a marca só
//! existe depois de todas.
//!
//! **Uma pasta da pessoa com o mesmo nome:** a subpasta do Apud tem uma marca escondida (".pasta do Apud"). Uma pasta
//! "Arquivos do Apud" sem a marca é da pessoa: o Apud não mexe nela, ela continua na lista das pastas, e o Apud usa
//! "Arquivos do Apud (2)" (ou o próximo nome livre). Se a marca se perder, a pasta ainda é reconhecida pelo que tem
//! dentro (a biblioteca, "Modelos", as cópias de segurança ou a marca da mudança), desde que não tenha trabalho nenhum.

use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::thread::sleep;
use std::time::Duration;

use crate::{gravar_atomico, traduzir, ARQUIVO_DA_BIBLIOTECA, PASTA_DOS_MODELOS};

/// O nome da subpasta do Apud, dentro da pasta dos trabalhos (Francisco, 14/12/2026).
pub const PASTA_DO_APUD: &str = "Arquivos do Apud";

/// As cópias de segurança dos trabalhos convertidos (R0c-4), dentro da subpasta do Apud.
pub const PASTA_DAS_COPIAS: &str = "Cópias de segurança";

/// Onde as cópias de segurança moravam antes da R3g-3: na pasta dos trabalhos, com ponto no começo para o Painel não
/// mostrá-la como pasta.
pub const PASTA_DAS_COPIAS_ANTIGA: &str = ".cópias de segurança";

/// A marca que diz que a subpasta é do Apud (um arquivo escondido no Windows).
pub const MARCA_DA_PASTA_DO_APUD: &str = ".pasta do Apud";

/// A marca que diz que a mudança dos arquivos de antes terminou o primeiro tempo: o lugar novo é o que vale.
pub const MARCA_DA_MUDANCA: &str = ".mudança feita";

const TEXTO_DA_MARCA_DA_PASTA: &str = "Esta pasta é do Apud: a biblioteca, os modelos e as cópias de segurança.\n";
const TEXTO_DA_MARCA_DA_MUDANCA: &str = "Os arquivos do Apud foram copiados para esta pasta e conferidos.\n";

/// Como está a mudança dos arquivos de antes.
#[derive(Debug, Clone, PartialEq)]
pub enum Mudanca {
    /// O lugar novo é o que vale.
    Feita,
    /// A mudança não terminou (o motivo vai junto): o Apud usa o lugar antigo e tenta de novo na próxima abertura.
    Pendente(String),
    /// O Apud não conseguiu ler a pasta dos trabalhos nem achar ou criar a subpasta dele (o motivo vai junto). Sem saber
    /// se a mudança já foi feita, ele não lê nem grava a biblioteca e os modelos em lugar nenhum nesta abertura: gravar no
    /// lugar antigo depois da mudança deixaria o que a pessoa fizesse num arquivo que o Apud não lê mais.
    Indisponivel(String),
}

/// Os lugares dos arquivos do Apud, todos calculados a partir da pasta dos trabalhos.
#[derive(Debug, Clone, PartialEq)]
pub struct Lugares {
    /// A pasta dos trabalhos (no Windows, Documentos\Apud).
    pub trabalhos: PathBuf,
    /// A subpasta do Apud ("Arquivos do Apud"), se o Apud conseguiu achá-la ou criá-la.
    pub pasta_do_apud: Option<PathBuf>,
    /// O arquivo da biblioteca.
    pub biblioteca: PathBuf,
    /// A pasta dos modelos da pessoa (onde também ficaram os esqueletos que ela salvou na 16d; o Apud não os lê desde a R3g-4).
    pub modelos: PathBuf,
    /// A pasta das cópias de segurança.
    pub copias: PathBuf,
    /// Como está a mudança dos arquivos de antes.
    pub mudanca: Mudanca,
}

impl Lugares {
    /// Acha (ou cria) a subpasta do Apud na pasta dos trabalhos, faz a mudança dos arquivos de antes e diz onde cada
    /// coisa mora. Se a mudança não terminar, os lugares são os antigos, que continuam valendo (`Mudanca::Pendente`); se
    /// nem a subpasta der para achar ou criar, a biblioteca e os modelos ficam fora desta abertura (`Mudanca::Indisponivel`).
    pub fn abrir(trabalhos: &Path) -> Lugares {
        let pasta = match achar_ou_criar_a_pasta_do_apud(trabalhos) {
            Ok(p) => p,
            Err(e) => return Lugares { mudanca: Mudanca::Indisponivel(e.clone()), ..Lugares::antigos(trabalhos, None, e) },
        };
        if !pasta.join(MARCA_DA_MUDANCA).is_file() {
            // Primeiro tempo: copiar e conferir tudo. Nada sai do lugar antigo.
            let copiado = copiar_tudo(trabalhos, &pasta).and_then(|_| gravar_marca(&pasta.join(MARCA_DA_MUDANCA), TEXTO_DA_MARCA_DA_MUDANCA));
            if let Err(e) = copiado {
                return Lugares::antigos(trabalhos, Some(pasta), e);
            }
        }
        // Segundo tempo: o que sobrou no lugar antigo sai. O que não sair agora sai na próxima abertura.
        let _ = tirar_do_lugar_antigo(trabalhos, &pasta);
        Lugares::novos(trabalhos, pasta)
    }

    /// Os lugares novos, dentro da subpasta do Apud.
    fn novos(trabalhos: &Path, pasta: PathBuf) -> Lugares {
        Lugares {
            trabalhos: trabalhos.to_path_buf(),
            biblioteca: pasta.join(ARQUIVO_DA_BIBLIOTECA),
            modelos: pasta.join(PASTA_DOS_MODELOS),
            copias: pasta.join(PASTA_DAS_COPIAS),
            pasta_do_apud: Some(pasta),
            mudanca: Mudanca::Feita,
        }
    }

    /// A pasta das prévias da tela Trabalhos (R6f), na subpasta do Apud; sem a subpasta, nenhuma (a tela mostra a folha
    /// em branco com o nome).
    pub fn previas(&self) -> Option<PathBuf> {
        self.pasta_do_apud.as_ref().map(|p| p.join(crate::PASTA_DAS_PREVIAS))
    }

    /// O arquivo dos dados das pastas da tela Trabalhos (a cor de cada uma, R6f), na subpasta do Apud.
    pub fn dados_das_pastas(&self) -> Option<PathBuf> {
        self.pasta_do_apud.as_ref().map(|p| p.join(crate::ARQUIVO_DOS_DADOS_DAS_PASTAS))
    }

    /// A pasta das anotações (R15b) e a das cópias delas, na subpasta do Apud. As anotações nasceram depois da R3g-3: o
    /// lugar delas é sempre o novo, também enquanto a mudança dos arquivos de antes não termina.
    pub fn anotacoes(&self) -> Option<(PathBuf, PathBuf)> {
        self.pasta_do_apud.as_ref().map(|p| (p.join(crate::PASTA_DAS_ANOTACOES), p.join(PASTA_DAS_COPIAS).join(crate::PASTA_DAS_ANOTACOES)))
    }

    /// Os lugares de antes da R3g-3, na pasta dos trabalhos: valem enquanto a mudança não termina.
    fn antigos(trabalhos: &Path, pasta: Option<PathBuf>, motivo: String) -> Lugares {
        Lugares {
            trabalhos: trabalhos.to_path_buf(),
            biblioteca: trabalhos.join(ARQUIVO_DA_BIBLIOTECA),
            modelos: trabalhos.join(PASTA_DOS_MODELOS),
            copias: trabalhos.join(PASTA_DAS_COPIAS_ANTIGA),
            pasta_do_apud: pasta,
            mudanca: Mudanca::Pendente(motivo),
        }
    }
}

/// "Arquivos do Apud", "Arquivos do Apud (2)", "Arquivos do Apud (3)"...
fn nome_da_pasta_do_apud(numero: u32) -> String {
    if numero <= 1 {
        PASTA_DO_APUD.to_string()
    } else {
        format!("{PASTA_DO_APUD} ({numero})")
    }
}

/// O número do nome ("Arquivos do Apud" é 1, "Arquivos do Apud (2)" é 2), ou nada se o nome não é um deles. Maiúsculas e
/// minúsculas não contam, como no Windows.
pub(crate) fn numero_da_pasta_do_apud(nome: &str) -> Option<u32> {
    let base = PASTA_DO_APUD.len();
    if nome.len() < base || !nome.is_char_boundary(base) || !nome[..base].eq_ignore_ascii_case(PASTA_DO_APUD) {
        return None;
    }
    let resto = &nome[base..];
    if resto.is_empty() {
        return Some(1);
    }
    let n: u32 = resto.strip_prefix(" (")?.strip_suffix(')')?.parse().ok()?;
    (n >= 2 && resto == format!(" ({n})")).then_some(n)
}

/// Acha a subpasta do Apud ou, se não há nenhuma, cria uma com o primeiro nome livre. Uma pasta com o nome dela que não
/// é do Apud (`e_a_pasta_do_apud`) é da pessoa: fica como está.
fn achar_ou_criar_a_pasta_do_apud(trabalhos: &Path) -> Result<PathBuf, String> {
    let entradas = fs::read_dir(trabalhos).map_err(|e| format!("não consegui ler a pasta dos trabalhos: {}", traduzir(&e)))?;
    let mut candidatas: Vec<(u32, PathBuf)> = entradas
        .flatten()
        .filter_map(|e| numero_da_pasta_do_apud(&e.file_name().to_string_lossy()).map(|n| (n, e.path())))
        .filter(|(_, caminho)| caminho.is_dir())
        .collect();
    candidatas.sort();
    if let Some((_, pasta)) = candidatas.into_iter().find(|(_, caminho)| e_a_pasta_do_apud(caminho)) {
        // Se a marca se perdeu, volta (a pasta foi reconhecida pelo que tem dentro). Se não der para gravá-la agora, a
        // pasta continua reconhecida pelo que tem dentro.
        let _ = gravar_marca(&pasta.join(MARCA_DA_PASTA_DO_APUD), TEXTO_DA_MARCA_DA_PASTA);
        return Ok(pasta);
    }
    let livre = (1..1000u32)
        .map(|n| trabalhos.join(nome_da_pasta_do_apud(n)))
        .find(|c| fs::symlink_metadata(c).is_err())
        .ok_or_else(|| "já existem pastas demais com o nome da pasta do Apud".to_string())?;
    // `create_dir`, e não `create_dir_all`: se uma pasta com esse nome aparecer de repente, falha em vez de usá-la.
    fs::create_dir(&livre).map_err(|e| format!("não consegui criar a pasta {}: {}", livre.display(), traduzir(&e)))?;
    if let Err(e) = gravar_marca(&livre.join(MARCA_DA_PASTA_DO_APUD), TEXTO_DA_MARCA_DA_PASTA) {
        // Sem a marca, a pasta pareceria da pessoa: a que o Apud acabou de criar sai (só se estiver vazia).
        let _ = fs::remove_dir(&livre);
        return Err(e);
    }
    Ok(livre)
}

/// Uma pasta com o nome da do Apud é dele se tem uma das duas marcas, que só o Apud grava: a da pasta ou, se ela se
/// perdeu, a da mudança. O que mais houver dentro (uma biblioteca, uma pasta "Modelos") não basta: a pessoa pode ter
/// posto ali.
pub(crate) fn e_a_pasta_do_apud(pasta: &Path) -> bool {
    pasta.join(MARCA_DA_PASTA_DO_APUD).is_file() || pasta.join(MARCA_DA_MUDANCA).is_file()
}

/// Grava uma marca (um arquivo pequeno, escondido no Windows). Se ela já existe, fica como está.
pub(crate) fn gravar_marca(caminho: &Path, texto: &str) -> Result<(), String> {
    let mut opcoes = OpenOptions::new();
    opcoes.write(true).create_new(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        const ESCONDIDO: u32 = 0x2; // FILE_ATTRIBUTE_HIDDEN
        opcoes.attributes(ESCONDIDO);
    }
    match opcoes.open(caminho) {
        Ok(mut f) => f.write_all(texto.as_bytes()).and_then(|_| f.sync_all()).map_err(|e| format!("não consegui gravar a marca da pasta do Apud: {}", traduzir(&e))),
        Err(e) if e.kind() == io::ErrorKind::AlreadyExists && caminho.is_file() => Ok(()),
        Err(e) => Err(format!("não consegui gravar a marca da pasta do Apud: {}", traduzir(&e))),
    }
}

/// Cada arquivo do Apud que está no lugar antigo, com o lugar novo dele: a biblioteca e as cópias "estragada" dela, a
/// pasta "Modelos" inteira (o que for de dentro dela, de qualquer tipo) e as cópias de segurança.
fn arquivos_a_mudar(trabalhos: &Path, pasta: &Path) -> Result<Vec<(PathBuf, PathBuf)>, String> {
    let mut lista = Vec::new();
    let entradas = fs::read_dir(trabalhos).map_err(|e| format!("não consegui ler a pasta dos trabalhos: {}", traduzir(&e)))?;
    for entrada in entradas.flatten() {
        let nome = entrada.file_name().to_string_lossy().into_owned();
        if nome == ARQUIVO_DA_BIBLIOTECA || e_copia_da_biblioteca_estragada(&nome) {
            match entrada.file_type() {
                Ok(t) if t.is_file() => lista.push((entrada.path(), pasta.join(&nome))),
                Ok(t) if t.is_symlink() => return Err(format!("{} é um atalho: o Apud não o muda de lugar", entrada.path().display())),
                _ => {}
            }
        }
    }
    arvore(&trabalhos.join(PASTA_DOS_MODELOS), &pasta.join(PASTA_DOS_MODELOS), &mut lista)?;
    arvore(&trabalhos.join(PASTA_DAS_COPIAS_ANTIGA), &pasta.join(PASTA_DAS_COPIAS), &mut lista)?;
    Ok(lista)
}

/// "Biblioteca (estragada).apudbiblioteca", "Biblioteca (estragada 2).apudbiblioteca"... (`guardar_biblioteca_estragada`).
fn e_copia_da_biblioteca_estragada(nome: &str) -> bool {
    let (base, extensao) = ARQUIVO_DA_BIBLIOTECA.rsplit_once('.').unwrap_or((ARQUIVO_DA_BIBLIOTECA, ""));
    nome.starts_with(&format!("{base} (estragada")) && nome.ends_with(&format!(").{extensao}"))
}

/// Os arquivos de uma pasta e das de dentro dela, cada um com o lugar correspondente em `para`. Um atalho (link
/// simbólico ou junção do Windows) no caminho impede a mudança: seguir o atalho tiraria arquivos de uma pasta que não é
/// do Apud, e não segui-lo deixaria arquivos para trás. Com ele, tudo fica no lugar antigo, que continua valendo.
fn arvore(de: &Path, para: &Path, lista: &mut Vec<(PathBuf, PathBuf)>) -> Result<(), String> {
    let atalho = || format!("{} é um atalho: o Apud não o muda de lugar", de.display());
    match fs::symlink_metadata(de) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(()),
        Err(e) => return Err(format!("não consegui ler a pasta {}: {}", de.display(), traduzir(&e))),
        Ok(m) if m.file_type().is_symlink() => return Err(atalho()),
        Ok(m) if !m.is_dir() => return Ok(()),
        Ok(_) => {}
    }
    let entradas = fs::read_dir(de).map_err(|e| format!("não consegui ler a pasta {}: {}", de.display(), traduzir(&e)))?;
    for entrada in entradas {
        let entrada = entrada.map_err(|e| format!("não consegui ler a pasta {}: {}", de.display(), traduzir(&e)))?;
        let tipo = entrada.file_type().map_err(|e| format!("não consegui ler a pasta {}: {}", de.display(), traduzir(&e)))?;
        let caminho = entrada.path();
        let destino = para.join(entrada.file_name());
        if tipo.is_symlink() {
            return Err(format!("{} é um atalho: o Apud não o muda de lugar", caminho.display()));
        } else if tipo.is_dir() {
            arvore(&caminho, &destino, lista)?;
        } else if tipo.is_file() {
            lista.push((caminho, destino));
        }
    }
    Ok(())
}

/// O primeiro tempo: copia cada arquivo e confere a cópia. Sem a marca da mudança, o que estiver no lugar novo é um
/// rascunho de uma tentativa anterior: a cópia grava por cima.
fn copiar_tudo(trabalhos: &Path, pasta: &Path) -> Result<(), String> {
    for (de, para) in arquivos_a_mudar(trabalhos, pasta)? {
        let bytes = ler_com_tentativas(&de)?;
        if fs::read(&para).map_or(false, |ja| ja == bytes) {
            continue;
        }
        gravar_e_conferir(&para, &bytes)?;
    }
    Ok(())
}

/// O segundo tempo: cada arquivo antigo sai, depois de o Apud conferir que o lugar novo tem um igual. Um diferente vai
/// para o lugar novo com outro nome. Depois, as pastas antigas que ficaram vazias saem também. Para no primeiro
/// problema (um arquivo preso pelo OneDrive, por exemplo): o lugar novo já vale, e o resto sai numa próxima abertura,
/// sem segurar a fila dos pedidos de arquivo arquivo por arquivo.
fn tirar_do_lugar_antigo(trabalhos: &Path, pasta: &Path) -> Result<(), String> {
    for (de, para) in arquivos_a_mudar(trabalhos, pasta)? {
        let bytes = ler_com_tentativas(&de)?;
        copia_igual_no_lugar_novo(&para, &bytes)?;
        remover_com_tentativas(&de)?;
    }
    apagar_se_vazia(&trabalhos.join(PASTA_DOS_MODELOS));
    apagar_se_vazia(&trabalhos.join(PASTA_DAS_COPIAS_ANTIGA));
    Ok(())
}

/// Garante que o lugar novo tem um arquivo com estes bytes: `para`, se ele já é igual; senão "Nome (2).ext", "Nome
/// (3).ext"... (o primeiro igual que achar, ou o primeiro livre, gravado e conferido). Nunca grava por cima de nada.
fn copia_igual_no_lugar_novo(para: &Path, bytes: &[u8]) -> Result<PathBuf, String> {
    for numero in 1u32..1000 {
        let candidato = if numero == 1 { para.to_path_buf() } else { com_numero(para, numero) };
        match fs::symlink_metadata(&candidato) {
            Err(e) if e.kind() == io::ErrorKind::NotFound => {
                gravar_e_conferir(&candidato, bytes)?;
                return Ok(candidato);
            }
            Err(e) => return Err(format!("não consegui ler {}: {}", candidato.display(), traduzir(&e))),
            Ok(m) if m.is_file() => {
                // Um erro de leitura não conta como "diferente": para, em vez de gravar mais uma cópia.
                if ler_com_tentativas(&candidato)? == bytes {
                    return Ok(candidato);
                }
            }
            Ok(_) => {}
        }
    }
    Err(format!("já existem arquivos demais com o nome {}", para.display()))
}

/// "Pasta/Nome.ext" vira "Pasta/Nome (2).ext".
fn com_numero(caminho: &Path, numero: u32) -> PathBuf {
    let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let novo = match nome.rsplit_once('.') {
        Some((base, extensao)) if !base.is_empty() => format!("{base} ({numero}).{extensao}"),
        _ => format!("{nome} ({numero})"),
    };
    caminho.with_file_name(novo)
}

/// Grava o arquivo inteiro (criando as pastas que faltam) e confere a cópia, lendo de volta o que ficou no disco.
pub(crate) fn gravar_e_conferir(para: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(mae) = para.parent() {
        fs::create_dir_all(mae).map_err(|e| format!("não consegui criar a pasta {}: {}", mae.display(), traduzir(&e)))?;
    }
    gravar_atomico(para, bytes).map_err(|e| format!("não consegui copiar para {}: {}", para.display(), traduzir(&e)))?;
    let lido = fs::read(para).map_err(|e| format!("não consegui conferir a cópia {}: {}", para.display(), traduzir(&e)))?;
    if lido != bytes {
        return Err(format!("a cópia {} saiu diferente do original", para.display()));
    }
    Ok(())
}

/// O OneDrive e o antivírus às vezes seguram um arquivo por alguns segundos: tenta de novo antes de desistir.
fn com_tentativas<T>(mut fazer: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    let mut ultimo = None;
    for tentativa in 0..6 {
        match fazer() {
            Ok(v) => return Ok(v),
            Err(e) if e.kind() == io::ErrorKind::PermissionDenied || e.raw_os_error() == Some(32) => {
                ultimo = Some(e);
                sleep(Duration::from_millis(50 << tentativa));
            }
            Err(e) => return Err(e),
        }
    }
    Err(ultimo.unwrap())
}

pub(crate) fn ler_com_tentativas(de: &Path) -> Result<Vec<u8>, String> {
    com_tentativas(|| fs::read(de)).map_err(|e| format!("não consegui ler {}: {}", de.display(), traduzir(&e)))
}

pub(crate) fn remover_com_tentativas(de: &Path) -> Result<(), String> {
    com_tentativas(|| fs::remove_file(de)).map_err(|e| format!("não consegui tirar {} do lugar antigo: {}", de.display(), traduzir(&e)))
}

/// Apaga a pasta e as de dentro dela, de baixo para cima, só as que estão vazias. Uma com qualquer coisa dentro fica, e
/// um atalho nunca é seguido nem apagado.
pub(crate) fn apagar_se_vazia(pasta: &Path) {
    if !fs::symlink_metadata(pasta).map_or(false, |m| m.is_dir() && !m.file_type().is_symlink()) {
        return;
    }
    let Ok(entradas) = fs::read_dir(pasta) else { return };
    for entrada in entradas.flatten() {
        if entrada.file_type().map_or(false, |t| t.is_dir() && !t.is_symlink()) {
            apagar_se_vazia(&entrada.path());
        }
    }
    if fs::read_dir(pasta).map_or(false, |mut d| d.next().is_none()) {
        let _ = fs::remove_dir(pasta);
    }
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::{ler_biblioteca, Pasta};

    /// Uma pasta dos trabalhos vazia, só deste teste.
    fn trabalhos(nome: &str) -> PathBuf {
        let raiz = std::env::temp_dir().join(format!("apud-lugares-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        raiz
    }

    fn escrever(caminho: &Path, texto: &str) {
        fs::create_dir_all(caminho.parent().unwrap()).unwrap();
        fs::write(caminho, texto).unwrap();
    }

    fn ler(caminho: &Path) -> String {
        fs::read_to_string(caminho).unwrap_or_else(|e| panic!("{}: {e}", caminho.display()))
    }

    /// O que está à vista numa pasta, em ordem.
    fn nomes(pasta: &Path) -> Vec<String> {
        let mut n: Vec<String> = fs::read_dir(pasta).unwrap().flatten().map(|e| e.file_name().to_string_lossy().into_owned()).collect();
        n.sort();
        n
    }

    /// Documentos\Apud como fica para quem usou o Apud antes da R3g-3: os trabalhos, uma pasta da pessoa, exportações
    /// antigas e, do Apud, a biblioteca (com uma cópia "estragada"), a pasta Modelos e as cópias de segurança.
    fn como_era_antes(raiz: &Path) {
        escrever(&raiz.join("Relato.apud"), "o relato");
        escrever(&raiz.join("TCC").join("Artigo.apud"), "o artigo");
        escrever(&raiz.join("Relato.pdf"), "%PDF exportado");
        escrever(&raiz.join("Relato.docx"), "PK exportado");
        escrever(&raiz.join("Relato.md"), "# exportado");
        escrever(&raiz.join(ARQUIVO_DA_BIBLIOTECA), "{\"obras\":[\"Freire\"]}");
        escrever(&raiz.join("Biblioteca (estragada).apudbiblioteca"), "estragada");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo"), "modelo da revista");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("Disciplina.apudesqueleto"), "esqueleto salvo");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("logo.png"), "imagem que a pessoa pôs ali");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("Antigos").join("Velho.apudmodelo"), "modelo numa pasta de dentro");
        escrever(&raiz.join(PASTA_DAS_COPIAS_ANTIGA).join("Relato (versão 40).apud"), "relato da versão 40");
        escrever(&raiz.join(PASTA_DAS_COPIAS_ANTIGA).join("TCC").join("Artigo (versão 39).apud"), "artigo da versão 39");
    }

    /// Confere que tudo o que era do Apud está no lugar novo, igual, e que só sobrou à vista o que é da pessoa.
    fn tudo_no_lugar_novo(raiz: &Path, l: &Lugares) {
        let apud = raiz.join(PASTA_DO_APUD);
        assert_eq!(l.mudanca, Mudanca::Feita);
        assert_eq!(l.pasta_do_apud.as_deref(), Some(apud.as_path()));
        assert_eq!(l.biblioteca, apud.join(ARQUIVO_DA_BIBLIOTECA));
        assert_eq!(l.modelos, apud.join(PASTA_DOS_MODELOS));
        assert_eq!(l.copias, apud.join(PASTA_DAS_COPIAS));
        assert_eq!(ler_biblioteca(&l.biblioteca).unwrap().as_deref(), Some("{\"obras\":[\"Freire\"]}"));
        assert_eq!(ler(&apud.join("Biblioteca (estragada).apudbiblioteca")), "estragada");
        assert_eq!(ler(&l.modelos.join("Revista.apudmodelo")), "modelo da revista");
        assert_eq!(ler(&l.modelos.join("Disciplina.apudesqueleto")), "esqueleto salvo");
        assert_eq!(ler(&l.modelos.join("logo.png")), "imagem que a pessoa pôs ali");
        assert_eq!(ler(&l.modelos.join("Antigos").join("Velho.apudmodelo")), "modelo numa pasta de dentro");
        assert_eq!(ler(&l.copias.join("Relato (versão 40).apud")), "relato da versão 40");
        assert_eq!(ler(&l.copias.join("TCC").join("Artigo (versão 39).apud")), "artigo da versão 39");
        // Em Documentos\Apud ficam só os trabalhos, as pastas da pessoa, as exportações antigas e a subpasta do Apud.
        assert_eq!(nomes(raiz), vec![PASTA_DO_APUD, "Relato.apud", "Relato.docx", "Relato.md", "Relato.pdf", "TCC"]);
        assert_eq!(ler(&raiz.join("Relato.apud")), "o relato");
        assert_eq!(ler(&raiz.join("TCC").join("Artigo.apud")), "o artigo");
        assert_eq!(ler(&raiz.join("Relato.pdf")), "%PDF exportado");
    }

    #[test]
    fn quem_comeca_agora_ganha_a_subpasta_com_as_marcas_e_os_lugares_novos() {
        let raiz = trabalhos("comeca");
        let l = Lugares::abrir(&raiz);
        let apud = raiz.join(PASTA_DO_APUD);
        assert_eq!(l.mudanca, Mudanca::Feita);
        assert_eq!(l.pasta_do_apud.as_deref(), Some(apud.as_path()));
        assert_eq!(l.biblioteca, apud.join(ARQUIVO_DA_BIBLIOTECA));
        assert!(apud.join(MARCA_DA_PASTA_DO_APUD).is_file());
        assert!(apud.join(MARCA_DA_MUDANCA).is_file());
        assert_eq!(nomes(&raiz), vec![PASTA_DO_APUD]);
        // A biblioteca começa vazia, e os modelos ganham a pasta deles no lugar novo.
        assert_eq!(ler_biblioteca(&l.biblioteca).unwrap(), None);
        let modelos = Pasta::abrir_modelos(&l.modelos).unwrap();
        assert!(modelos.raiz().starts_with(&apud));
        // Abrir de novo dá os mesmos lugares.
        assert_eq!(Lugares::abrir(&raiz), l);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_mudanca_leva_a_biblioteca_os_modelos_e_as_copias_e_deixa_o_que_e_da_pessoa() {
        let raiz = trabalhos("mudanca");
        como_era_antes(&raiz);
        let l = Lugares::abrir(&raiz);
        tudo_no_lugar_novo(&raiz, &l);
        // Abrir de novo não muda nada.
        assert_eq!(Lugares::abrir(&raiz), l);
        tudo_no_lugar_novo(&raiz, &l);
        // O Painel e os modelos leem do lugar novo; a subpasta não é uma pasta da pessoa.
        let p = Pasta::abrir(&raiz).unwrap().com_os_lugares(&l);
        assert_eq!(p.pastas().unwrap(), vec!["TCC".to_string()]);
        let mut lista: Vec<_> = p.listar().unwrap().into_iter().map(|a| a.arquivo).collect();
        lista.sort();
        assert_eq!(lista, vec!["Relato.apud", "TCC/Artigo.apud"]);
        let modelos: Vec<_> = Pasta::abrir_modelos(&l.modelos).unwrap().listar().unwrap().into_iter().map(|a| a.arquivo).collect();
        assert_eq!(modelos, vec!["Revista.apudmodelo"]);
        // O esqueleto salvo (16d) vai junto, mesmo que o Apud já não o leia (R3g-4).
        assert!(l.modelos.join("Disciplina.apudesqueleto").is_file());
        // Uma cópia de segurança nova vai para o lugar novo.
        let copia = p.guardar_copia("TCC/Artigo.apud", 41).unwrap();
        assert_eq!(copia, Path::new(PASTA_DO_APUD).join(PASTA_DAS_COPIAS).join("TCC").join("Artigo (versão 41).apud").display().to_string());
        assert_eq!(ler(&raiz.join(&copia)), "o artigo");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn se_uma_copia_falha_nada_sai_do_lugar_e_a_proxima_abertura_termina() {
        let raiz = trabalhos("falha");
        como_era_antes(&raiz);
        // Uma pasta no lugar onde a cópia de um modelo devia ficar: a cópia não tem como ser gravada.
        let apud = raiz.join(PASTA_DO_APUD);
        fs::create_dir_all(apud.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")).unwrap();
        fs::write(apud.join(MARCA_DA_PASTA_DO_APUD), "marca").unwrap();
        let l = Lugares::abrir(&raiz);
        assert!(matches!(l.mudanca, Mudanca::Pendente(_)), "{:?}", l.mudanca);
        // O Apud continua lendo e gravando no lugar antigo, onde tudo ficou.
        assert_eq!(l.biblioteca, raiz.join(ARQUIVO_DA_BIBLIOTECA));
        assert_eq!(l.modelos, raiz.join(PASTA_DOS_MODELOS));
        assert_eq!(l.copias, raiz.join(PASTA_DAS_COPIAS_ANTIGA));
        assert_eq!(l.pasta_do_apud.as_deref(), Some(apud.as_path()));
        assert_eq!(ler(&raiz.join(ARQUIVO_DA_BIBLIOTECA)), "{\"obras\":[\"Freire\"]}");
        assert_eq!(ler(&raiz.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")), "modelo da revista");
        assert_eq!(ler(&raiz.join(PASTA_DAS_COPIAS_ANTIGA).join("TCC").join("Artigo (versão 39).apud")), "artigo da versão 39");
        assert!(!apud.join(MARCA_DA_MUDANCA).exists());
        // Mesmo assim, a subpasta não aparece como pasta da pessoa.
        let p = Pasta::abrir(&raiz).unwrap().com_os_lugares(&l);
        assert_eq!(p.pastas().unwrap(), vec!["TCC".to_string()]);
        // Enquanto isso, a pessoa mexe na biblioteca (no lugar antigo, que é o que vale).
        escrever(&raiz.join(ARQUIVO_DA_BIBLIOTECA), "{\"obras\":[\"Freire\",\"Bosi\"]}");
        // Na próxima abertura, sem o que impedia, a mudança termina, com a biblioteca de agora.
        fs::remove_dir(apud.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")).unwrap();
        let l = Lugares::abrir(&raiz);
        assert_eq!(l.mudanca, Mudanca::Feita);
        assert_eq!(ler(&l.biblioteca), "{\"obras\":[\"Freire\",\"Bosi\"]}");
        escrever(&l.biblioteca, "{\"obras\":[\"Freire\"]}");
        tudo_no_lugar_novo(&raiz, &l);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_marca_da_mudanca_que_nao_e_arquivo_nao_vale() {
        // Uma pasta com o nome da marca não diz que a mudança terminou: nada sai do lugar antigo.
        let raiz = trabalhos("marca-pasta");
        como_era_antes(&raiz);
        let apud = raiz.join(PASTA_DO_APUD);
        escrever(&apud.join(MARCA_DA_PASTA_DO_APUD), "marca");
        fs::create_dir_all(apud.join(MARCA_DA_MUDANCA)).unwrap();
        let l = Lugares::abrir(&raiz);
        assert!(matches!(l.mudanca, Mudanca::Pendente(_)), "{:?}", l.mudanca);
        assert_eq!(l.biblioteca, raiz.join(ARQUIVO_DA_BIBLIOTECA));
        assert_eq!(ler(&raiz.join(ARQUIVO_DA_BIBLIOTECA)), "{\"obras\":[\"Freire\"]}");
        assert_eq!(ler(&raiz.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")), "modelo da revista");
        fs::remove_dir(apud.join(MARCA_DA_MUDANCA)).unwrap();
        tudo_no_lugar_novo(&raiz, &Lugares::abrir(&raiz));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_mudanca_interrompida_no_primeiro_tempo_recomeca_e_termina() {
        let raiz = trabalhos("interrompida-1");
        como_era_antes(&raiz);
        // O Apud fechou no meio da cópia: a biblioteca copiada é de antes de a pessoa mexer nela, um modelo foi copiado,
        // sobrou um temporário pela metade, e a marca da mudança não foi gravada.
        let apud = raiz.join(PASTA_DO_APUD);
        escrever(&apud.join(MARCA_DA_PASTA_DO_APUD), "marca");
        escrever(&apud.join(ARQUIVO_DA_BIBLIOTECA), "{\"obras\":[]}");
        escrever(&apud.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo"), "modelo da revista");
        escrever(&apud.join(".Biblioteca.apudbiblioteca.99-0.salvando"), "{\"obr");
        let l = Lugares::abrir(&raiz);
        // O que estava na subpasta sem a marca era rascunho: a cópia de agora grava por cima, e nada se perde.
        tudo_no_lugar_novo(&raiz, &l);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_mudanca_interrompida_no_segundo_tempo_termina_sem_perder_nada() {
        let raiz = trabalhos("interrompida-2");
        como_era_antes(&raiz);
        let l = Lugares::abrir(&raiz);
        tudo_no_lugar_novo(&raiz, &l);
        // O Apud fechou depois da marca, antes de tirar tudo do lugar antigo: sobram arquivos iguais aos novos. E um Apud
        // de antes da R3g-3 (aberto no meio-tempo) recriou a pasta Modelos com um modelo novo e gravou uma biblioteca.
        escrever(&raiz.join(PASTA_DAS_COPIAS_ANTIGA).join("Relato (versão 40).apud"), "relato da versão 40");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("Disciplina.apudesqueleto"), "esqueleto salvo");
        escrever(&raiz.join(PASTA_DOS_MODELOS).join("Novo.apudmodelo"), "modelo feito no Apud de antes");
        escrever(&raiz.join(ARQUIVO_DA_BIBLIOTECA), "{\"obras\":[\"Bosi\"]}");
        let l = Lugares::abrir(&raiz);
        // O lugar novo continua valendo; o igual sai do antigo; o diferente vai para o lugar novo, sem passar por cima.
        tudo_no_lugar_novo(&raiz, &l);
        assert_eq!(ler(&l.modelos.join("Novo.apudmodelo")), "modelo feito no Apud de antes");
        assert_eq!(ler(&raiz.join(PASTA_DO_APUD).join("Biblioteca (2).apudbiblioteca")), "{\"obras\":[\"Bosi\"]}");
        assert!(!raiz.join(PASTA_DOS_MODELOS).exists());
        assert!(!raiz.join(PASTA_DAS_COPIAS_ANTIGA).exists());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_pasta_da_pessoa_com_o_mesmo_nome_fica_como_esta() {
        let raiz = trabalhos("mesmo-nome");
        como_era_antes(&raiz);
        escrever(&raiz.join(PASTA_DO_APUD).join("Ideia.apud"), "um trabalho da pessoa");
        let l = Lugares::abrir(&raiz);
        let apud = raiz.join(format!("{PASTA_DO_APUD} (2)"));
        assert_eq!(l.mudanca, Mudanca::Feita);
        assert_eq!(l.pasta_do_apud.as_deref(), Some(apud.as_path()));
        assert_eq!(l.biblioteca, apud.join(ARQUIVO_DA_BIBLIOTECA));
        assert_eq!(ler(&l.modelos.join("Revista.apudmodelo")), "modelo da revista");
        // A pasta da pessoa não ganhou nada nem perdeu nada, e continua na lista das pastas dela.
        assert_eq!(nomes(&raiz.join(PASTA_DO_APUD)), vec!["Ideia.apud"]);
        let p = Pasta::abrir(&raiz).unwrap().com_os_lugares(&l);
        assert_eq!(p.pastas().unwrap(), vec![PASTA_DO_APUD.to_string(), "TCC".to_string()]);
        assert_eq!(p.ler(&format!("{PASTA_DO_APUD}/Ideia.apud")).unwrap(), "um trabalho da pessoa");
        // Abrir de novo acha a mesma; e, se a pessoa renomear a dela, o Apud não cria outra.
        assert_eq!(Lugares::abrir(&raiz), l);
        p.renomear_pasta(PASTA_DO_APUD, "Ideias").unwrap();
        assert_eq!(Lugares::abrir(&raiz), l);
        assert!(!raiz.join(PASTA_DO_APUD).exists());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_pasta_vazia_da_pessoa_com_o_mesmo_nome_tambem_e_dela() {
        let raiz = trabalhos("mesmo-nome-vazia");
        fs::create_dir(raiz.join(PASTA_DO_APUD)).unwrap();
        let l = Lugares::abrir(&raiz);
        assert_eq!(l.pasta_do_apud, Some(raiz.join(format!("{PASTA_DO_APUD} (2)"))));
        assert!(nomes(&raiz.join(PASTA_DO_APUD)).is_empty());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_pasta_do_apud_sem_a_marca_dela_e_reconhecida_pela_marca_da_mudanca() {
        let raiz = trabalhos("sem-marca");
        como_era_antes(&raiz);
        let l = Lugares::abrir(&raiz);
        let apud = raiz.join(PASTA_DO_APUD);
        fs::remove_file(apud.join(MARCA_DA_PASTA_DO_APUD)).unwrap();
        // Mesmo com um trabalho solto que a pessoa pôs ali.
        escrever(&apud.join("Solto.apud"), "posto à mão");
        assert_eq!(Lugares::abrir(&raiz), l);
        assert!(apud.join(MARCA_DA_PASTA_DO_APUD).is_file(), "a marca volta");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn uma_pasta_da_pessoa_com_uma_biblioteca_e_modelos_dentro_nao_e_tomada() {
        // Sem nenhuma das duas marcas, o que a pasta tem dentro não a faz ser do Apud: nada nela é gravado por cima.
        let raiz = trabalhos("parecida");
        como_era_antes(&raiz);
        let dela = raiz.join(PASTA_DO_APUD);
        escrever(&dela.join(ARQUIVO_DA_BIBLIOTECA), "a cópia que a pessoa guardou");
        escrever(&dela.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo"), "a versão dela");
        let l = Lugares::abrir(&raiz);
        assert_eq!(l.pasta_do_apud, Some(raiz.join(format!("{PASTA_DO_APUD} (2)"))));
        assert_eq!(ler(&dela.join(ARQUIVO_DA_BIBLIOTECA)), "a cópia que a pessoa guardou");
        assert_eq!(ler(&dela.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")), "a versão dela");
        assert!(!dela.join(MARCA_DA_PASTA_DO_APUD).exists());
        assert_eq!(ler(&l.biblioteca), "{\"obras\":[\"Freire\"]}");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[cfg(unix)]
    #[test]
    fn um_atalho_no_que_muda_deixa_tudo_no_lugar_antigo() {
        let raiz = trabalhos("atalho");
        como_era_antes(&raiz);
        let fora = trabalhos("atalho-fora");
        escrever(&fora.join("Compartilhado.apudmodelo"), "modelo de outra pasta");
        std::os::unix::fs::symlink(&fora, raiz.join(PASTA_DOS_MODELOS).join("Compartilhados")).unwrap();
        let l = Lugares::abrir(&raiz);
        assert!(matches!(l.mudanca, Mudanca::Pendente(ref m) if m.contains("atalho")), "{:?}", l.mudanca);
        assert_eq!(l.modelos, raiz.join(PASTA_DOS_MODELOS));
        assert_eq!(ler(&fora.join("Compartilhado.apudmodelo")), "modelo de outra pasta");
        assert_eq!(ler(&raiz.join(PASTA_DOS_MODELOS).join("Revista.apudmodelo")), "modelo da revista");
        assert_eq!(ler(&raiz.join(ARQUIVO_DA_BIBLIOTECA)), "{\"obras\":[\"Freire\"]}");
        let _ = fs::remove_dir_all(&raiz);
        let _ = fs::remove_dir_all(&fora);
    }

    #[test]
    fn sem_ler_a_pasta_dos_trabalhos_a_biblioteca_e_os_modelos_ficam_indisponiveis() {
        // Sem achar a subpasta, o Apud não sabe se a mudança já foi feita: não grava no lugar antigo.
        let raiz = trabalhos("indisponivel");
        let arquivo = raiz.join("não é pasta");
        fs::write(&arquivo, "x").unwrap();
        let l = Lugares::abrir(&arquivo);
        assert!(matches!(l.mudanca, Mudanca::Indisponivel(_)), "{:?}", l.mudanca);
        assert_eq!(l.pasta_do_apud, None);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_pasta_do_apud_nao_e_uma_pasta_de_trabalhos() {
        let raiz = trabalhos("nao-e-pasta");
        let l = Lugares::abrir(&raiz);
        let p = Pasta::abrir(&raiz).unwrap().com_os_lugares(&l);
        p.criar_pasta("TCC").unwrap();
        let relato = p.criar("Relato", "x").unwrap();
        assert_eq!(p.pastas().unwrap(), vec!["TCC".to_string()]);
        assert!(p.criar_pasta(PASTA_DO_APUD).unwrap_err().contains("arquivos do Apud"));
        assert!(p.criar_pasta("arquivos do apud").is_err());
        assert!(p.renomear_pasta("TCC", PASTA_DO_APUD).is_err());
        assert!(p.renomear_pasta(PASTA_DO_APUD, "Outra").is_err());
        assert!(p.apagar_pasta(PASTA_DO_APUD).is_err());
        assert!(p.criar_em(Some(PASTA_DO_APUD), "X", "x").is_err());
        assert!(p.mover(&relato, Some(PASTA_DO_APUD)).is_err());
        assert!(p.ler(&format!("{PASTA_DO_APUD}/{ARQUIVO_DA_BIBLIOTECA}")).is_err());
        assert!(raiz.join(PASTA_DO_APUD).join(MARCA_DA_PASTA_DO_APUD).is_file());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn os_nomes_da_pasta_do_apud() {
        assert_eq!(numero_da_pasta_do_apud("Arquivos do Apud"), Some(1));
        assert_eq!(numero_da_pasta_do_apud("arquivos do apud"), Some(1));
        assert_eq!(numero_da_pasta_do_apud("Arquivos do Apud (2)"), Some(2));
        assert_eq!(numero_da_pasta_do_apud("Arquivos do Apud (12)"), Some(12));
        for outro in ["Arquivos do Apud (1)", "Arquivos do Apud (02)", "Arquivos do Apud 2", "Arquivos do Apud (x)", "Arquivos", "Meus Arquivos do Apud"] {
            assert_eq!(numero_da_pasta_do_apud(outro), None, "{outro}");
        }
        assert_eq!(nome_da_pasta_do_apud(1), "Arquivos do Apud");
        assert_eq!(nome_da_pasta_do_apud(3), "Arquivos do Apud (3)");
        assert_eq!(com_numero(Path::new("a/Relato (versão 40).apud"), 2), Path::new("a/Relato (versão 40) (2).apud"));
        assert!(e_copia_da_biblioteca_estragada("Biblioteca (estragada).apudbiblioteca"));
        assert!(e_copia_da_biblioteca_estragada("Biblioteca (estragada 3).apudbiblioteca"));
        assert!(!e_copia_da_biblioteca_estragada("Biblioteca.apudbiblioteca"));
        assert!(!e_copia_da_biblioteca_estragada("Biblioteca (estragada).apud"));
    }
}
