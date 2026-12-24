//! As anotações da pessoa no disco (R15b): uma página por arquivo, em "Arquivos do Apud\Anotações", e as etiquetas das
//! obras num arquivo só, na mesma pasta. O que tem dentro é da interface (src/anotacoes); este módulo cuida de nunca
//! perder nem estragar um arquivo. A Biblioteca estragada se refaz pelos trabalhos; as anotações, não.
//!
//! - **Cada arquivo é lido à parte:** um que não abre volta com o motivo, e os outros abrem.
//! - **Nada muda sem cópia.** Na primeira mudança de cada dia, o arquivo como estava vai para "Cópias de
//!   segurança\Anotações", com a data no nome; ficam as dez últimas de cada um. O que sai da pasta (uma página que foi
//!   para o fim de outra, ou para a Lixeira) e o que alguém mudou por fora desde a última leitura (o OneDrive, outro
//!   computador) ganham sempre uma cópia, e também o que uma importação vai mudar (R15f). Antes de uma conversão, a cópia
//!   leva a versão no nome e nunca é tirada. Se a cópia não der certo, a gravação não acontece.
//! - **Um lote muda inteiro ou não muda.** Uma anotação pode mudar em duas páginas ao mesmo tempo. Antes de tocar na
//!   primeira, tudo o que vai ser gravado vai para um diário, um arquivo escondido na mesma pasta. Se o computador desligar
//!   no meio, a próxima leitura (ou gravação) termina o que o diário diz. Se um arquivo não aceitar a gravação, os que já
//!   tinham mudado voltam a ser como eram. O diário nunca passa por cima de um arquivo que mudou depois dele.
//! - **A pasta só nasce na primeira gravação:** quem nunca anotou não ganha pasta nem arquivo.

use super::lugares::{gravar_e_conferir, ler_com_tentativas, remover_com_tentativas};
use super::{gravar_atomico, nome_valido_com, traduzir};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

/// A pasta das anotações, dentro da subpasta do Apud, e a das cópias delas, dentro de "Cópias de segurança".
pub const PASTA_DAS_ANOTACOES: &str = "Anotações";
/// A extensão de uma página de anotações.
pub const EXTENSAO_DAS_ANOTACOES: &str = ".apudanotacoes";
/// O arquivo das etiquetas das obras.
pub const ARQUIVO_DAS_ETIQUETAS: &str = "Etiquetas.apudetiquetas";
/// Quantas cópias datadas ficam de cada arquivo.
const COPIAS_QUE_FICAM: usize = 10;
/// O fim do nome de um diário.
const FIM_DO_DIARIO: &str = ".gravando";
const COMECO_DO_DIARIO: &str = "diario das anotacoes 1";

/// Um arquivo da pasta das anotações: o texto, ou o motivo de não ter conseguido ler.
#[derive(Debug, Clone, PartialEq)]
pub struct AnotacoesLidas {
    pub arquivo: String,
    pub conteudo: Result<String, String>,
}

/// Um arquivo a gravar inteiro.
#[derive(Debug, Clone)]
pub struct AGravar {
    pub arquivo: String,
    pub conteudo: String,
    /// A versão em que ele está no disco, quando esta gravação o converte.
    pub versao_de_antes: Option<u32>,
}

/// O que muda junto: ou tudo, ou nada.
#[derive(Debug, Clone, Default)]
pub struct Lote {
    /// O dia de hoje no relógio da pessoa ("2026-12-23"): o nome das cópias.
    pub dia: String,
    pub gravar: Vec<AGravar>,
    /// As páginas que saem da pasta (o que tinham foi para outra). A cópia fica.
    pub tirar: Vec<String>,
    /// Uma importação (R15f): cada arquivo ganha uma cópia de como está agora, mesmo se hoje já houver a da primeira mudança.
    pub copiar: bool,
}

/// Por que um lote parou. `Desligou` só existe nos testes: o computador desliga, e nada mais acontece.
enum Parada {
    Erro(String),
    #[cfg(test)]
    Desligou,
}

impl From<String> for Parada {
    fn from(e: String) -> Self {
        Parada::Erro(e)
    }
}

/// Uma mudança de um lote, já com o que havia antes no lugar.
struct Mudanca {
    arquivo: String,
    /// O texto novo, ou nada quando o arquivo sai.
    novo: Option<Vec<u8>>,
    antes: Option<Vec<u8>>,
}

/// O que um diário manda fazer com um arquivo.
#[derive(Debug, PartialEq)]
struct DoDiario {
    arquivo: String,
    novo: Option<Vec<u8>>,
    /// A marca do que havia antes, ou nada se o arquivo não existia.
    antes: Option<u64>,
}

pub struct Anotacoes {
    raiz: PathBuf,
    copias: PathBuf,
    /// A marca do que o programa leu ou gravou por último em cada arquivo: se o disco tem outra coisa, alguém mudou por fora.
    conhecidos: Mutex<HashMap<String, u64>>,
}

impl Anotacoes {
    /// As anotações que moram em `raiz`, com as cópias em `copias`. Nenhuma das duas é criada aqui.
    pub fn em(raiz: impl Into<PathBuf>, copias: impl Into<PathBuf>) -> Anotacoes {
        Anotacoes { raiz: raiz.into(), copias: copias.into(), conhecidos: Mutex::default() }
    }

    /// Todos os arquivos da pasta, cada um à parte. Sem a pasta, nenhum. Antes, termina o que um desligamento interrompeu.
    pub fn ler(&self) -> Result<Vec<AnotacoesLidas>, String> {
        let presos = self.terminar_os_diarios();
        let mut lista = Vec::new();
        for nome in nomes_da_pasta(&self.raiz)? {
            if presos.contains_key(&nome) || nome_aceito(&nome).is_err() {
                continue;
            }
            let conteudo = ler_com_tentativas(&self.raiz.join(&nome)).and_then(|bytes| {
                self.conhecer(&nome, Some(&bytes));
                String::from_utf8(bytes).map_err(|_| "o arquivo não é texto: está estragado".to_string())
            });
            lista.push(AnotacoesLidas { arquivo: nome, conteudo });
        }
        for (arquivo, motivo) in presos {
            lista.push(AnotacoesLidas { arquivo, conteudo: Err(motivo) });
        }
        lista.sort_by(|a, b| a.arquivo.cmp(&b.arquivo));
        Ok(lista)
    }

    /// Grava um lote: tudo, ou nada.
    pub fn gravar(&self, lote: &Lote) -> Result<(), String> {
        match self.gravar_com(lote, &mut |_| Ok(())) {
            Ok(()) => Ok(()),
            Err(Parada::Erro(e)) => Err(e),
            #[cfg(test)]
            Err(Parada::Desligou) => unreachable!(),
        }
    }

    /// `passo` é chamado antes de cada coisa que mexe no disco, com o nome dela (os testes falham ou desligam ali).
    fn gravar_com(&self, lote: &Lote, passo: &mut dyn FnMut(&str) -> Result<(), Parada>) -> Result<(), Parada> {
        dia_valido(&lote.dia)?;
        let mut vistos = HashSet::new();
        for arquivo in lote.gravar.iter().map(|g| &g.arquivo) {
            nome_aceito(arquivo)?;
        }
        for arquivo in &lote.tirar {
            nome_valido_com(arquivo, EXTENSAO_DAS_ANOTACOES)?;
        }
        for arquivo in lote.gravar.iter().map(|g| &g.arquivo).chain(&lote.tirar) {
            if !vistos.insert(arquivo.to_lowercase()) {
                return Err(format!("o arquivo {arquivo} veio duas vezes na mesma gravação").into());
            }
        }
        if vistos.is_empty() {
            return Ok(());
        }
        let presos = self.terminar_os_diarios();
        if let Some(motivo) = presos.iter().find(|(a, _)| vistos.contains(&a.to_lowercase())).map(|(_, m)| m.clone()) {
            return Err(motivo.into());
        }

        // 1. O que há no disco agora, e as cópias. Nada mudou ainda.
        let mut mudancas = Vec::new();
        for g in &lote.gravar {
            let antes = ler_se_existe(&self.raiz.join(&g.arquivo))?;
            if let Some(bytes) = &antes {
                passo(&format!("copiar {}", g.arquivo))?;
                if let Some(versao) = g.versao_de_antes {
                    self.guardar_copia_da_versao(&g.arquivo, versao, bytes)?;
                }
                self.guardar_copia(&g.arquivo, &lote.dia, bytes, lote.copiar || self.mudou_por_fora(&g.arquivo, bytes))?;
            }
            mudancas.push(Mudanca { arquivo: g.arquivo.clone(), novo: Some(g.conteudo.clone().into_bytes()), antes });
        }
        for arquivo in &lote.tirar {
            let antes = ler_se_existe(&self.raiz.join(arquivo))?;
            if let Some(bytes) = &antes {
                passo(&format!("copiar {arquivo}"))?;
                self.guardar_copia(arquivo, &lote.dia, bytes, true)?;
                mudancas.push(Mudanca { arquivo: arquivo.clone(), novo: None, antes });
            }
        }
        fs::create_dir_all(&self.raiz).map_err(|e| format!("não consegui criar a pasta das anotações: {}", traduzir(&e)))?;

        // 2. O diário. Um arquivo só não precisa: a gravação dele já é inteira ou nenhuma.
        let diario = match mudancas.len() {
            0 | 1 => None,
            _ => {
                passo("diário")?;
                let caminho = self.raiz.join(format!(".{}{FIM_DO_DIARIO}", mudancas[0].arquivo));
                gravar_atomico(&caminho, &escrever_diario(&lote.dia, &mudancas)).map_err(|e| format!("não consegui gravar as anotações: {}", traduzir(&e)))?;
                Some(caminho)
            }
        };

        // 3. Cada arquivo. Se um não aceita, os de antes voltam.
        for i in 0..mudancas.len() {
            let m = &mudancas[i];
            let verbo = if m.novo.is_some() { "gravar" } else { "tirar" };
            let feito = passo(&format!("{verbo} {}", m.arquivo)).and_then(|_| self.por(&m.arquivo, m.novo.as_deref()).map_err(Parada::from));
            match feito {
                Ok(()) => self.conhecer(&m.arquivo, m.novo.as_deref()),
                Err(Parada::Erro(e)) => {
                    let mut voltou = true;
                    for feita in mudancas[..i].iter().rev() {
                        match self.por(&feita.arquivo, feita.antes.as_deref()) {
                            Ok(()) => self.conhecer(&feita.arquivo, feita.antes.as_deref()),
                            Err(_) => voltou = false,
                        }
                    }
                    // Se um não voltou, o diário fica: a próxima leitura ou gravação termina o lote para a frente.
                    if let (true, Some(d)) = (voltou, &diario) {
                        let _ = remover_com_tentativas(d);
                    }
                    return Err(Parada::Erro(e));
                }
                #[cfg(test)]
                Err(Parada::Desligou) => return Err(Parada::Desligou),
            }
        }
        if let Some(d) = diario {
            passo("apagar o diário")?;
            // Se ele não sair agora, sai na próxima: os arquivos já são os dele, e nada se repete.
            let _ = remover_com_tentativas(&d);
        }
        Ok(())
    }

    /// Manda uma página para a Lixeira (`lixeira` é a do sistema; os testes passam uma de mentira). Uma cópia fica antes: num
    /// disco sem Lixeira, o Windows apaga de vez.
    pub fn mandar_para_a_lixeira(&self, arquivo: &str, dia: &str, lixeira: impl FnOnce(&Path) -> Result<(), String>) -> Result<(), String> {
        nome_valido_com(arquivo, EXTENSAO_DAS_ANOTACOES)?;
        dia_valido(dia)?;
        if let Some(motivo) = self.terminar_os_diarios().remove(arquivo) {
            return Err(motivo);
        }
        let caminho = self.raiz.join(arquivo);
        let bytes = ler_se_existe(&caminho)?.ok_or_else(|| "a página não está mais na pasta das anotações".to_string())?;
        self.guardar_copia(arquivo, dia, &bytes, true)?;
        lixeira(&caminho).map_err(|e| format!("não consegui mandar a página para a Lixeira: {e}"))?;
        if caminho.exists() {
            return Err("a página continua na pasta: a Lixeira não a aceitou".to_string());
        }
        self.conhecer(arquivo, None);
        Ok(())
    }

    // ---- por dentro ------------------------------------------------------------------------------------------------

    /// Põe o texto no arquivo, ou tira o arquivo.
    fn por(&self, arquivo: &str, texto: Option<&[u8]>) -> Result<(), String> {
        let caminho = self.raiz.join(arquivo);
        match texto {
            Some(t) => gravar_atomico(&caminho, t).map_err(|e| format!("não consegui gravar as anotações: {}", traduzir(&e))),
            None if fs::symlink_metadata(&caminho).is_err() => Ok(()),
            None => remover_com_tentativas(&caminho).map_err(|_| "não consegui tirar a página da pasta das anotações".to_string()),
        }
    }

    fn conhecer(&self, arquivo: &str, texto: Option<&[u8]>) {
        let mut c = self.conhecidos.lock().unwrap_or_else(|e| e.into_inner());
        match texto {
            Some(t) => c.insert(arquivo.to_string(), marca(t)),
            None => c.remove(arquivo),
        };
    }

    fn mudou_por_fora(&self, arquivo: &str, no_disco: &[u8]) -> bool {
        self.conhecidos.lock().unwrap_or_else(|e| e.into_inner()).get(arquivo) != Some(&marca(no_disco))
    }

    /// Guarda uma cópia com a data no nome e tira as que passam de dez. Sem `sempre`, só se hoje ainda não há nenhuma.
    fn guardar_copia(&self, arquivo: &str, dia: &str, bytes: &[u8], sempre: bool) -> Result<(), String> {
        let mut dele = self.copias_de(arquivo)?;
        let de_hoje: Vec<&Copia> = dele.iter().filter(|c| c.dia == dia).collect();
        if !de_hoje.is_empty() && (!sempre || de_hoje.iter().any(|c| fs::read(&c.caminho).map_or(false, |b| b == bytes))) {
            return Ok(());
        }
        let numero = de_hoje.iter().map(|c| c.numero).max().unwrap_or(0) + 1;
        let (base, extensao) = separar(arquivo);
        let nome = if numero == 1 { format!("{base} ({dia}){extensao}") } else { format!("{base} ({dia}, {numero}){extensao}") };
        gravar_e_conferir(&self.copias.join(nome), bytes)?;
        // A que acabou de entrar fica, mesmo com o relógio do computador atrasado.
        dele.sort_by(|a, b| (&a.dia, a.numero).cmp(&(&b.dia, b.numero)));
        for velha in dele.iter().take((dele.len() + 1).saturating_sub(COPIAS_QUE_FICAM)) {
            let _ = fs::remove_file(&velha.caminho);
        }
        Ok(())
    }

    /// A cópia de antes de uma conversão: "p1 (versão 1).apudanotacoes". Não conta nas dez, e nunca é tirada.
    fn guardar_copia_da_versao(&self, arquivo: &str, versao: u32, bytes: &[u8]) -> Result<(), String> {
        let (base, extensao) = separar(arquivo);
        for numero in 1u32..1000 {
            let nome = if numero == 1 { format!("{base} (versão {versao}){extensao}") } else { format!("{base} (versão {versao}, {numero}){extensao}") };
            let caminho = self.copias.join(nome);
            match ler_se_existe(&caminho)? {
                Some(ja) if ja == bytes => return Ok(()),
                Some(_) => continue,
                None => return gravar_e_conferir(&caminho, bytes),
            }
        }
        Err("já há cópias demais desta página".to_string())
    }

    /// As cópias datadas de um arquivo.
    fn copias_de(&self, arquivo: &str) -> Result<Vec<Copia>, String> {
        let (base, extensao) = separar(arquivo);
        Ok(nomes_da_pasta(&self.copias)?
            .into_iter()
            .filter_map(|nome| {
                let dentro = nome.strip_prefix(base)?.strip_prefix(" (")?.strip_suffix(extensao)?.strip_suffix(')')?;
                let (dia, numero) = match dentro.split_once(", ") {
                    Some((d, n)) => (d, n.parse().ok()?),
                    None => (dentro, 1),
                };
                dia_valido(dia).ok()?;
                Some(Copia { dia: dia.to_string(), numero, caminho: self.copias.join(&nome) })
            })
            .collect())
    }

    /// Termina o que um desligamento deixou no meio. Devolve os arquivos que continuam presos (o Windows não deixou gravar),
    /// com o motivo: eles não abrem nem gravam até a próxima tentativa; os outros seguem.
    fn terminar_os_diarios(&self) -> HashMap<String, String> {
        let mut presos = HashMap::new();
        let Ok(nomes) = nomes_da_pasta(&self.raiz) else { return presos };
        for nome in nomes.iter().filter(|n| n.starts_with('.') && n.ends_with(FIM_DO_DIARIO)) {
            let caminho = self.raiz.join(nome);
            // Um diário que não se entende não manda em nada (ele é gravado inteiro: só alguém de fora o estragaria).
            let Some((dia, itens)) = ler_com_tentativas(&caminho).ok().and_then(|b| ler_diario(&b)) else { continue };
            let mut falhou = None;
            for item in &itens {
                if let Err(e) = self.terminar(item, &dia) {
                    falhou = Some(e);
                }
            }
            match falhou {
                None => {
                    let _ = remover_com_tentativas(&caminho);
                }
                Some(e) => {
                    for item in itens {
                        presos.insert(item.arquivo, format!("a última gravação parou no meio e ainda não terminou: {e}"));
                    }
                }
            }
        }
        presos
    }

    fn terminar(&self, item: &DoDiario, dia: &str) -> Result<(), String> {
        let agora = ler_se_existe(&self.raiz.join(&item.arquivo))?;
        if agora == item.novo {
            return Ok(());
        }
        if agora.as_deref().map(marca) == item.antes {
            return self.por(&item.arquivo, item.novo.as_deref());
        }
        // O arquivo mudou (ou saiu) depois do diário: o de agora vale, e o que o diário traz fica nas cópias.
        match &item.novo {
            Some(novo) => self.guardar_copia(&item.arquivo, dia, novo, true),
            None => Ok(()),
        }
    }
}

/// Uma cópia da Biblioteca como está agora, antes de uma importação das anotações pôr obras nela (R15f): "Biblioteca
/// (2026-12-23).apudbiblioteca", com as mesmas regras das cópias das páginas. Sem o arquivo, não há o que copiar.
pub fn copiar_a_biblioteca(caminho: &Path, copias: &Path, dia: &str) -> Result<(), String> {
    dia_valido(dia)?;
    let (pasta, nome) = lugar_da_biblioteca(caminho)?;
    match ler_se_existe(caminho)? {
        Some(bytes) => Anotacoes::em(pasta, copias).guardar_copia(nome, dia, &bytes, true),
        None => Ok(()),
    }
}

/// A biblioteca daqui e a de fora, antes de a interface juntar as duas (R17a): "Biblioteca (daqui) (2026-12-24).apudbiblioteca"
/// e "Biblioteca (de fora) …". As regras são as mesmas, e as dez de cada uma são só dela: dois computadores usados ao mesmo
/// tempo não tiram as cópias das importações.
pub(crate) fn guardar_as_que_se_juntam(caminho: &Path, copias: &Path, dia: &str, daqui: &[u8], de_fora: &[u8]) -> Result<(), String> {
    dia_valido(dia)?;
    let (pasta, nome) = lugar_da_biblioteca(caminho)?;
    let (base, extensao) = separar(nome);
    let nas_copias = Anotacoes::em(pasta, copias);
    nas_copias.guardar_copia(&format!("{base} (daqui){extensao}"), dia, daqui, true)?;
    nas_copias.guardar_copia(&format!("{base} (de fora){extensao}"), dia, de_fora, true)
}

fn lugar_da_biblioteca(caminho: &Path) -> Result<(&Path, &str), String> {
    caminho.parent().zip(caminho.file_name().and_then(|n| n.to_str())).ok_or_else(|| "a biblioteca está num lugar que o programa não conhece".to_string())
}

struct Copia {
    dia: String,
    numero: u32,
    caminho: PathBuf,
}

/// Uma página ou o arquivo das etiquetas.
fn nome_aceito(arquivo: &str) -> Result<(), String> {
    if arquivo == ARQUIVO_DAS_ETIQUETAS {
        return Ok(());
    }
    nome_valido_com(arquivo, EXTENSAO_DAS_ANOTACOES)
}

fn separar(arquivo: &str) -> (&str, &str) {
    arquivo.rfind('.').map_or((arquivo, ""), |i| arquivo.split_at(i))
}

/// "2026-12-23". A data vai no nome de um arquivo: nada além de números e traços.
fn dia_valido(dia: &str) -> Result<(), String> {
    let ok = dia.len() == 10 && dia.bytes().enumerate().all(|(i, b)| if i == 4 || i == 7 { b == b'-' } else { b.is_ascii_digit() });
    ok.then_some(()).ok_or_else(|| format!("data não aceita: {dia}"))
}

/// Os nomes dos arquivos de uma pasta. Sem a pasta, nenhum.
fn nomes_da_pasta(pasta: &Path) -> Result<Vec<String>, String> {
    let entradas = match fs::read_dir(pasta) {
        Ok(e) => e,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(e) => return Err(format!("não consegui ler a pasta das anotações: {}", traduzir(&e))),
    };
    let mut nomes = Vec::new();
    for entrada in entradas {
        let entrada = entrada.map_err(|e| format!("não consegui ler a pasta das anotações: {}", traduzir(&e)))?;
        if entrada.path().is_file() {
            nomes.push(entrada.file_name().to_string_lossy().into_owned());
        }
    }
    Ok(nomes)
}

fn ler_se_existe(caminho: &Path) -> Result<Option<Vec<u8>>, String> {
    match fs::symlink_metadata(caminho) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        _ => ler_com_tentativas(caminho).map(Some),
    }
}

/// Uma marca do conteúdo (FNV-1a, 64 bits): só para saber se dois textos são o mesmo.
pub(crate) fn marca(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325, |h, b| (h ^ u64::from(*b)).wrapping_mul(0x0100_0000_01b3))
}

/// O diário: uma linha por arquivo (o que fazer, a marca de antes, o tamanho do nome e o do texto), seguida do nome e do
/// texto. A última linha diz que ele está inteiro.
fn escrever_diario(dia: &str, mudancas: &[Mudanca]) -> Vec<u8> {
    let mut saida = format!("{COMECO_DO_DIARIO}\n{dia}\n{}\n", mudancas.len()).into_bytes();
    for m in mudancas {
        let antes = m.antes.as_deref().map_or("-".to_string(), |b| marca(b).to_string());
        let (o_que, texto) = m.novo.as_deref().map_or(("tirar", &[][..]), |t| ("gravar", t));
        saida.extend_from_slice(format!("{o_que} {antes} {} {}\n", m.arquivo.len(), texto.len()).as_bytes());
        saida.extend_from_slice(m.arquivo.as_bytes());
        saida.extend_from_slice(texto);
        saida.push(b'\n');
    }
    saida.extend_from_slice(b"fim\n");
    saida
}

fn ler_diario(bytes: &[u8]) -> Option<(String, Vec<DoDiario>)> {
    fn linha<'a>(resto: &mut &'a [u8]) -> Option<&'a str> {
        let fim = resto.iter().position(|b| *b == b'\n')?;
        let l = std::str::from_utf8(&resto[..fim]).ok()?;
        *resto = &resto[fim + 1..];
        Some(l)
    }
    fn pedaco<'a>(resto: &mut &'a [u8], tamanho: usize) -> Option<&'a [u8]> {
        let p = resto.get(..tamanho)?;
        *resto = &resto[tamanho..];
        Some(p)
    }
    let mut resto = bytes;
    if linha(&mut resto)? != COMECO_DO_DIARIO {
        return None;
    }
    let dia = linha(&mut resto)?.to_string();
    dia_valido(&dia).ok()?;
    let quantos: usize = linha(&mut resto)?.parse().ok()?;
    let mut itens = Vec::new();
    for _ in 0..quantos {
        let campos: Vec<&str> = linha(&mut resto)?.split(' ').collect();
        let [o_que, antes, do_nome, do_texto] = campos[..] else { return None };
        let arquivo = std::str::from_utf8(pedaco(&mut resto, do_nome.parse().ok()?)?).ok()?.to_string();
        nome_aceito(&arquivo).ok()?;
        let texto = pedaco(&mut resto, do_texto.parse().ok()?)?.to_vec();
        if pedaco(&mut resto, 1)? != b"\n" {
            return None;
        }
        let novo = match o_que {
            "gravar" => Some(texto),
            "tirar" => None,
            _ => return None,
        };
        let antes = if antes == "-" { None } else { Some(antes.parse().ok()?) };
        itens.push(DoDiario { arquivo, novo, antes });
    }
    (linha(&mut resto)? == "fim").then_some((dia, itens))
}

#[cfg(test)]
mod testes {
    use super::*;
    use crate::{planejar_a_troca, trocar_a_pasta, Lugares, Pasta, PASTA_DAS_COPIAS, PASTA_DO_APUD};

    const HOJE: &str = "2026-12-23";
    const P1: &str = "p1.apudanotacoes";
    const P2: &str = "p2.apudanotacoes";

    fn raiz_de_teste(nome: &str) -> PathBuf {
        let raiz = std::env::temp_dir().join(format!("apud-teste-anotacoes-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        raiz
    }

    /// Abertas como na primeira vez do programa: sem lembrar de nada.
    fn abrir(raiz: &Path) -> Anotacoes {
        Anotacoes::em(raiz.join("Anotações"), raiz.join("Cópias"))
    }

    fn lote(dia: &str, gravar: &[(&str, &str)], tirar: &[&str]) -> Lote {
        Lote {
            dia: dia.into(),
            gravar: gravar.iter().map(|(a, c)| AGravar { arquivo: a.to_string(), conteudo: c.to_string(), versao_de_antes: None }).collect(),
            tirar: tirar.iter().map(|a| a.to_string()).collect(),
            copiar: false,
        }
    }

    /// O que há na pasta, também o escondido: nome → texto.
    fn tudo(pasta: &Path) -> Vec<(String, String)> {
        let mut v: Vec<(String, String)> = nomes_da_pasta(pasta).unwrap().into_iter().map(|n| (n.clone(), fs::read_to_string(pasta.join(n)).unwrap())).collect();
        v.sort();
        v
    }
    fn pares(v: &[(&str, &str)]) -> Vec<(String, String)> {
        v.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect()
    }
    fn lidas(a: &Anotacoes) -> Vec<(String, String)> {
        a.ler().unwrap().into_iter().map(|l| (l.arquivo, l.conteudo.unwrap_or_else(|e| format!("ERRO {e}")))).collect()
    }

    #[test]
    fn quem_nunca_anotou_nao_ganha_pasta_nem_arquivo() {
        let raiz = raiz_de_teste("vazio");
        let a = abrir(&raiz);
        assert_eq!(a.ler().unwrap(), vec![]);
        a.gravar(&lote(HOJE, &[], &[])).unwrap();
        assert_eq!(fs::read_dir(&raiz).unwrap().count(), 0);
        // Na primeira gravação, a pasta nasce, sem cópia (não havia nada antes).
        a.gravar(&lote(HOJE, &[(P1, "um")], &[])).unwrap();
        assert_eq!(tudo(&raiz.join("Anotações")), pares(&[(P1, "um")]));
        assert!(!raiz.join("Cópias").exists());
    }

    #[test]
    fn um_arquivo_que_nao_e_texto_nao_derruba_os_outros() {
        let raiz = raiz_de_teste("estragado");
        let a = abrir(&raiz);
        for i in 0..20 {
            a.gravar(&lote(HOJE, &[(&format!("p{i:02}.apudanotacoes"), "boa")], &[])).unwrap();
        }
        fs::write(raiz.join("Anotações").join("p07.apudanotacoes"), [0xff, 0xfe, 0x00]).unwrap();
        fs::write(raiz.join("Anotações").join("leia-me.txt"), "da pessoa").unwrap();
        let a = abrir(&raiz);
        let l = a.ler().unwrap();
        assert_eq!(l.len(), 20, "só as páginas, com a estragada");
        assert_eq!(l.iter().filter(|x| x.conteudo.is_ok()).count(), 19);
        assert!(l[7].conteudo.as_ref().unwrap_err().contains("estragado"));
        // As outras gravam e se copiam, e a estragada fica byte a byte como estava.
        for i in (0..20).filter(|i| *i != 7) {
            a.gravar(&lote("2026-12-24", &[(&format!("p{i:02}.apudanotacoes"), "mudada")], &[])).unwrap();
        }
        assert_eq!(nomes_da_pasta(&raiz.join("Cópias")).unwrap().len(), 19);
        assert_eq!(fs::read(raiz.join("Anotações").join("p07.apudanotacoes")).unwrap(), [0xff, 0xfe, 0x00]);
    }

    #[test]
    fn so_os_nomes_das_anotacoes_sao_aceitos() {
        let raiz = raiz_de_teste("nomes");
        let a = abrir(&raiz);
        for ruim in ["../fora.apudanotacoes", "x.apud", ".p1.apudanotacoes", "A/p1.apudanotacoes", "C:p1.apudanotacoes", "Outras.apudetiquetas", ""] {
            assert!(a.gravar(&lote(HOJE, &[(ruim, "x")], &[])).is_err(), "{ruim}");
            assert!(a.gravar(&lote(HOJE, &[], &[ruim])).is_err(), "{ruim}");
            assert!(a.mandar_para_a_lixeira(ruim, HOJE, |_| panic!("{ruim}")).is_err(), "{ruim}");
        }
        assert!(a.gravar(&lote(HOJE, &[(P1, "x"), (P1, "y")], &[])).is_err(), "o mesmo arquivo duas vezes");
        for dia in ["", "../../x", "2026/12/23", "23-12-2026", "2026-12-2x"] {
            assert!(a.gravar(&lote(dia, &[(P1, "x")], &[])).is_err(), "{dia}");
        }
        assert_eq!(fs::read_dir(&raiz).unwrap().count(), 0);
        a.gravar(&lote(HOJE, &[(ARQUIVO_DAS_ETIQUETAS, "etiquetas")], &[])).unwrap();
        // As etiquetas nunca saem da pasta.
        assert!(a.gravar(&lote(HOJE, &[], &[ARQUIVO_DAS_ETIQUETAS])).is_err());
        assert!(a.mandar_para_a_lixeira(ARQUIVO_DAS_ETIQUETAS, HOJE, |_| panic!()).is_err());
    }

    #[test]
    fn a_primeira_mudanca_de_cada_dia_guarda_a_de_antes_e_ficam_as_dez_ultimas_de_cada_uma() {
        let raiz = raiz_de_teste("copias");
        let a = abrir(&raiz);
        a.gravar(&lote("2026-12-01", &[(P1, "dia 1"), (P2, "a outra"), (ARQUIVO_DAS_ETIQUETAS, "e 1")], &[])).unwrap();
        for dia in 2..=14 {
            let d = format!("2026-12-{dia:02}");
            a.gravar(&lote(&d, &[(P1, &format!("dia {dia}"))], &[])).unwrap();
            a.gravar(&lote(&d, &[(P1, &format!("dia {dia}, de tarde"))], &[])).unwrap();
            a.gravar(&lote(&d, &[(ARQUIVO_DAS_ETIQUETAS, &format!("e {dia}"))], &[])).unwrap();
        }
        a.gravar(&lote("2026-12-14", &[(P2, "a outra, mudada")], &[])).unwrap();
        let copias = tudo(&raiz.join("Cópias"));
        let de = |inicio: &str| copias.iter().filter(|(n, _)| n.starts_with(inicio)).cloned().collect::<Vec<_>>();
        let p1 = de("p1");
        assert_eq!(p1.len(), 10);
        assert_eq!(p1[0], ("p1 (2026-12-05).apudanotacoes".to_string(), "dia 4, de tarde".to_string()));
        assert_eq!(p1[9], ("p1 (2026-12-14).apudanotacoes".to_string(), "dia 13, de tarde".to_string()));
        assert_eq!(de("p2"), pares(&[("p2 (2026-12-14).apudanotacoes", "a outra")]), "as dez são de cada página");
        assert_eq!(de("Etiquetas").len(), 10);
        // Com o relógio atrasado, a cópia que acabou de entrar não é a que sai.
        a.gravar(&lote("2020-01-01", &[(P1, "relógio errado")], &[])).unwrap();
        assert!(raiz.join("Cópias").join("p1 (2020-01-01).apudanotacoes").is_file());
        assert_eq!(de("p1").len(), 10);
    }

    #[test]
    fn sem_a_copia_nada_e_gravado_por_cima() {
        let raiz = raiz_de_teste("sem-copia");
        let a = abrir(&raiz);
        a.gravar(&lote(HOJE, &[(P1, "antes")], &[])).unwrap();
        fs::write(raiz.join("Cópias"), "um arquivo no lugar da pasta").unwrap();
        assert!(a.gravar(&lote(HOJE, &[(P1, "depois")], &[])).is_err());
        assert!(a.mandar_para_a_lixeira(P1, HOJE, |_| panic!("não devia chegar à Lixeira")).is_err());
        assert_eq!(lidas(&a), pares(&[(P1, "antes")]));
    }

    #[test]
    fn o_que_mudou_por_fora_desde_a_ultima_leitura_ganha_uma_copia_antes() {
        let raiz = raiz_de_teste("por-fora");
        let a = abrir(&raiz);
        a.gravar(&lote("2026-12-22", &[(P1, "um")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "dois")], &[])).unwrap();
        // O OneDrive traz a versão de outro computador.
        fs::write(raiz.join("Anotações").join(P1), "do outro computador").unwrap();
        a.gravar(&lote(HOJE, &[(P1, "três")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "quatro")], &[])).unwrap();
        assert_eq!(tudo(&raiz.join("Cópias")), pares(&[("p1 (2026-12-23).apudanotacoes", "um"), ("p1 (2026-12-23, 2).apudanotacoes", "do outro computador")]));
    }

    #[test]
    fn antes_de_uma_importacao_cada_arquivo_ganha_uma_copia_de_como_esta() {
        let raiz = raiz_de_teste("importacao");
        let a = abrir(&raiz);
        a.gravar(&lote("2026-12-22", &[(P1, "ontem"), (ARQUIVO_DAS_ETIQUETAS, "e ontem")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "de manhã"), (ARQUIVO_DAS_ETIQUETAS, "e de manhã")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "à tarde")], &[])).unwrap();
        // Sem o pedido, a de hoje já existe, e "à tarde" não teria cópia.
        let importacao = Lote { copiar: true, ..lote(HOJE, &[(P1, "com o que chegou"), (P2, "nova"), (ARQUIVO_DAS_ETIQUETAS, "e com as que chegaram")], &[]) };
        a.gravar(&importacao).unwrap();
        assert_eq!(
            tudo(&raiz.join("Cópias")),
            pares(&[
                ("Etiquetas (2026-12-23).apudetiquetas", "e ontem"),
                ("Etiquetas (2026-12-23, 2).apudetiquetas", "e de manhã"),
                ("p1 (2026-12-23).apudanotacoes", "ontem"),
                ("p1 (2026-12-23, 2).apudanotacoes", "à tarde"),
            ])
        );
    }

    #[test]
    fn a_biblioteca_ganha_uma_copia_antes_da_importacao() {
        let raiz = raiz_de_teste("copia-da-biblioteca");
        let (caminho, copias) = (raiz.join("Biblioteca.apudbiblioteca"), raiz.join("Cópias"));
        copiar_a_biblioteca(&caminho, &copias, HOJE).unwrap();
        assert!(!copias.exists(), "sem biblioteca, nada a copiar");
        fs::write(&caminho, "uma obra").unwrap();
        copiar_a_biblioteca(&caminho, &copias, HOJE).unwrap();
        copiar_a_biblioteca(&caminho, &copias, HOJE).unwrap();
        fs::write(&caminho, "duas obras").unwrap();
        copiar_a_biblioteca(&caminho, &copias, HOJE).unwrap();
        assert_eq!(tudo(&copias), pares(&[("Biblioteca (2026-12-23).apudbiblioteca", "uma obra"), ("Biblioteca (2026-12-23, 2).apudbiblioteca", "duas obras")]));
        assert!(copiar_a_biblioteca(&caminho, &copias, "../fora").is_err());
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "duas obras");
    }

    #[test]
    fn antes_de_converter_fica_uma_copia_com_a_versao_que_nunca_sai() {
        let raiz = raiz_de_teste("versao");
        let a = abrir(&raiz);
        a.gravar(&lote("2026-12-01", &[(P1, "na versão 1")], &[])).unwrap();
        let mut convertida = lote("2026-12-01", &[(P1, "na versão 2")], &[]);
        convertida.gravar[0].versao_de_antes = Some(1);
        a.gravar(&convertida).unwrap();
        for dia in 2..=20 {
            a.gravar(&lote(&format!("2026-12-{dia:02}"), &[(P1, &format!("dia {dia}"))], &[])).unwrap();
        }
        assert_eq!(fs::read_to_string(raiz.join("Cópias").join("p1 (versão 1).apudanotacoes")).unwrap(), "na versão 1");
        assert_eq!(nomes_da_pasta(&raiz.join("Cópias")).unwrap().len(), 11);
    }

    /// Todos os passos de um lote que muda duas páginas, cria uma e tira outra.
    fn um_lote_de_quatro(raiz: &Path) -> (Lote, Vec<(String, String)>, Vec<(String, String)>) {
        let a = abrir(raiz);
        a.gravar(&lote("2026-12-22", &[(P1, "um"), (P2, "dois"), ("p4.apudanotacoes", "quatro"), ("p5.apudanotacoes", "de fora do lote")], &[])).unwrap();
        let l = lote(HOJE, &[(P1, "UM"), (P2, "DOIS"), ("p3.apudanotacoes", "TRÊS")], &["p4.apudanotacoes"]);
        let antes = pares(&[(P1, "um"), (P2, "dois"), ("p4.apudanotacoes", "quatro"), ("p5.apudanotacoes", "de fora do lote")]);
        let depois = pares(&[(P1, "UM"), (P2, "DOIS"), ("p3.apudanotacoes", "TRÊS"), ("p5.apudanotacoes", "de fora do lote")]);
        (l, antes, depois)
    }

    fn passos_do_lote() -> Vec<String> {
        let raiz = raiz_de_teste("passos");
        let (l, _, depois) = um_lote_de_quatro(&raiz);
        let mut passos = Vec::new();
        assert!(abrir(&raiz).gravar_com(&l, &mut |p| { passos.push(p.to_string()); Ok(()) }).is_ok());
        assert_eq!(tudo(&raiz.join("Anotações")), depois, "nenhum diário nem temporário fica");
        assert_eq!(passos.len(), 9, "{passos:?}");
        passos
    }

    #[test]
    fn desligar_em_qualquer_passo_deixa_tudo_como_era_ou_tudo_como_ia_ficar() {
        for passo in passos_do_lote() {
            let raiz = raiz_de_teste("desligar");
            let (l, antes, depois) = um_lote_de_quatro(&raiz);
            let parou = abrir(&raiz).gravar_com(&l, &mut |p| if p == passo { Err(Parada::Desligou) } else { Ok(()) });
            assert!(matches!(parou, Err(Parada::Desligou)), "{passo}");
            // O programa abre de novo: a leitura termina o que o diário diz, ou nada tinha começado.
            let esperado = if passo.starts_with("copiar") || passo == "diário" { &antes } else { &depois };
            assert_eq!(&lidas(&abrir(&raiz)), esperado, "ao desligar em “{passo}”");
            assert_eq!(&tudo(&raiz.join("Anotações")), esperado, "ao desligar em “{passo}”: o diário sai");
            assert_eq!(&lidas(&abrir(&raiz)), esperado, "abrir outra vez não muda nada");
        }
    }

    #[test]
    fn uma_falha_em_qualquer_passo_deixa_tudo_como_era_e_a_proxima_gravacao_da_certo() {
        for passo in passos_do_lote().into_iter().filter(|p| p != "apagar o diário") {
            let raiz = raiz_de_teste("falhar");
            let (l, antes, depois) = um_lote_de_quatro(&raiz);
            let a = abrir(&raiz);
            let parou = a.gravar_com(&l, &mut |p| if p == passo { Err(Parada::Erro("o disco encheu".into())) } else { Ok(()) });
            assert!(matches!(parou, Err(Parada::Erro(e)) if e == "o disco encheu"), "{passo}");
            assert_eq!(tudo(&raiz.join("Anotações")), antes, "ao falhar em “{passo}”");
            a.gravar(&l).unwrap();
            assert_eq!(tudo(&raiz.join("Anotações")), depois, "ao repetir depois de “{passo}”");
        }
    }

    #[test]
    fn um_diario_pela_metade_ou_de_outro_formato_nao_manda_em_nada() {
        let raiz = raiz_de_teste("diario-ruim");
        let (l, antes, _) = um_lote_de_quatro(&raiz);
        let _ = abrir(&raiz).gravar_com(&l, &mut |p| if p.starts_with("gravar p1") { Err(Parada::Desligou) } else { Ok(()) });
        let diario = raiz.join("Anotações").join(format!(".{P1}{FIM_DO_DIARIO}"));
        let inteiro = fs::read(&diario).unwrap();
        assert_eq!(ler_diario(&inteiro).unwrap().1.len(), 4);
        for corte in 0..inteiro.len() {
            assert!(ler_diario(&inteiro[..corte]).is_none(), "cortado em {corte}");
        }
        fs::write(&diario, &inteiro[..inteiro.len() / 2]).unwrap();
        assert_eq!(lidas(&abrir(&raiz)), antes);
    }

    #[test]
    fn o_diario_nunca_passa_por_cima_do_que_mudou_depois_dele() {
        let raiz = raiz_de_teste("diario-velho");
        let (l, _, _) = um_lote_de_quatro(&raiz);
        let _ = abrir(&raiz).gravar_com(&l, &mut |p| if p.starts_with("gravar p2") { Err(Parada::Desligou) } else { Ok(()) });
        fs::write(raiz.join("Anotações").join(P2), "mudada depois, por outro computador").unwrap();
        let a = abrir(&raiz);
        let agora = lidas(&a);
        assert!(agora.contains(&(P2.to_string(), "mudada depois, por outro computador".to_string())));
        assert!(agora.contains(&(P1.to_string(), "UM".to_string())));
        assert!(tudo(&raiz.join("Cópias")).iter().any(|(_, t)| t == "DOIS"), "o que o diário trazia fica nas cópias");
    }

    #[test]
    fn um_arquivo_preso_segura_so_o_lote_dele() {
        let raiz = raiz_de_teste("preso");
        let (l, _, depois) = um_lote_de_quatro(&raiz);
        let _ = abrir(&raiz).gravar_com(&l, &mut |p| if p.starts_with("gravar p3") { Err(Parada::Desligou) } else { Ok(()) });
        // Uma pasta no lugar da página nova: ela não tem como ser gravada.
        let no_lugar = raiz.join("Anotações").join("p3.apudanotacoes");
        fs::create_dir(&no_lugar).unwrap();
        let a = abrir(&raiz);
        let erros: Vec<String> = a.ler().unwrap().into_iter().filter(|l| l.conteudo.is_err()).map(|l| l.arquivo).collect();
        assert_eq!(erros, vec![P1, P2, "p3.apudanotacoes", "p4.apudanotacoes"]);
        assert!(a.gravar(&lote(HOJE, &[(P2, "por cima")], &[])).is_err());
        a.gravar(&lote(HOJE, &[("p5.apudanotacoes", "de fora do lote")], &[])).unwrap();
        fs::remove_dir(&no_lugar).unwrap();
        assert_eq!(lidas(&a), depois, "quando ele solta, o lote termina");
    }

    #[test]
    fn a_pagina_vai_para_a_lixeira_com_uma_copia_antes() {
        let raiz = raiz_de_teste("lixeira");
        let a = abrir(&raiz);
        a.gravar(&lote(HOJE, &[(P1, "um"), (P2, "dois")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "um, mudada")], &[])).unwrap();
        // A Lixeira que recusa, e a que diz que deu certo e não deu: a página fica.
        assert!(a.mandar_para_a_lixeira(P1, HOJE, |_| Err("não respondeu".into())).unwrap_err().contains("não respondeu"));
        assert!(a.mandar_para_a_lixeira(P1, HOJE, |_| Ok(())).unwrap_err().contains("continua na pasta"));
        assert_eq!(lidas(&a), pares(&[(P1, "um, mudada"), (P2, "dois")]));
        a.mandar_para_a_lixeira(P1, HOJE, |c| fs::remove_file(c).map_err(|e| e.to_string())).unwrap();
        assert_eq!(lidas(&a), pares(&[(P2, "dois")]));
        assert!(tudo(&raiz.join("Cópias")).contains(&("p1 (2026-12-23, 2).apudanotacoes".to_string(), "um, mudada".to_string())));
        assert!(a.mandar_para_a_lixeira(P1, HOJE, |_| panic!()).is_err(), "já foi");
    }

    #[test]
    fn a_pasta_dos_trabalhos_trocada_leva_as_anotacoes_e_as_copias() {
        let antiga = raiz_de_teste("troca");
        let nova = raiz_de_teste("troca-nova");
        let das = |raiz: &Path| {
            let (r, c) = Lugares::abrir(raiz).anotacoes().unwrap();
            assert_eq!(r, raiz.join(PASTA_DO_APUD).join("Anotações"));
            assert_eq!(c, raiz.join(PASTA_DO_APUD).join(PASTA_DAS_COPIAS).join("Anotações"));
            Anotacoes::em(r, c)
        };
        let a = das(&antiga);
        a.gravar(&lote("2026-12-22", &[(P1, "um"), (ARQUIVO_DAS_ETIQUETAS, "etiquetas")], &[])).unwrap();
        a.gravar(&lote(HOJE, &[(P1, "um, mudada"), (P2, "dois")], &[])).unwrap();
        // E com um lote interrompido no meio: o diário vai junto, e termina na pasta nova.
        let _ = a.gravar_com(&lote(HOJE, &[(P1, "UM"), (P2, "DOIS")], &[]), &mut |p| if p.starts_with("gravar p2") { Err(Parada::Desligou) } else { Ok(()) });
        // A pasta das anotações não é uma pasta da pessoa.
        assert_eq!(Pasta::abrir(&antiga).unwrap().com_os_lugares(&Lugares::abrir(&antiga)).pastas().unwrap(), Vec::<String>::new());
        trocar_a_pasta(&planejar_a_troca(&antiga, &nova, None), &mut |_| {}, &mut || Ok(())).unwrap();
        let b = das(&nova);
        assert_eq!(lidas(&b), pares(&[(ARQUIVO_DAS_ETIQUETAS, "etiquetas"), (P1, "UM"), (P2, "DOIS")]));
        assert!(tudo(&nova.join(PASTA_DO_APUD).join(PASTA_DAS_COPIAS).join("Anotações")).contains(&("p1 (2026-12-23).apudanotacoes".to_string(), "um".to_string())));
        assert!(!antiga.join(PASTA_DO_APUD).exists());
        b.gravar(&lote("2026-12-24", &[(P1, "na nova")], &[])).unwrap();
        assert!(!antiga.join(PASTA_DO_APUD).exists());
    }
}
