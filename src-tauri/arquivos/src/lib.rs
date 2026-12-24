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
//!
//! Desde a R3g-3, o que é do Apud (a biblioteca, os modelos e as cópias de segurança) mora na subpasta
//! "Arquivos do Apud"; onde fica cada coisa, e a mudança dos arquivos de antes, estão no módulo `lugares`.

mod anotacoes;
mod da_tela_trabalhos;
mod do_windows;
mod janelas;
mod lugares;
mod troca;
use anotacoes::marca;
pub use anotacoes::{copiar_a_biblioteca, AGravar, Anotacoes, AnotacoesLidas, Lote, ARQUIVO_DAS_ETIQUETAS, EXTENSAO_DAS_ANOTACOES, PASTA_DAS_ANOTACOES};
pub use da_tela_trabalhos::{ler_dados_das_pastas, salvar_dados_das_pastas, PreviaFeita, Previas, ARQUIVO_DOS_DADOS_DAS_PASTAS, PASTA_DAS_PREVIAS};
pub use do_windows::{caminho_para_o_explorador, ler_trabalho_de_fora, linha_do_explorador, trabalho_pedido};
pub use janelas::{ao_soltar, onde_fica, pode_chamar, Lugar, Monitor, Posta, Retangulo, ALTURA_DO_CARTAO, COMANDOS_DO_POP_UP, JANELA_DE_ANOTAR, JANELA_PRINCIPAL, LARGURA_DO_CARTAO};
pub use troca::{gravar_pasta_escolhida, ler_pasta_escolhida, planejar_a_troca, trocar_a_pasta, Andamento, Fase, ItemDaTroca, PlanoDaTroca, ResultadoDaTroca, TipoDoItem, ARQUIVO_DA_PASTA_ESCOLHIDA, PASTA_DA_TROCA};
pub use lugares::{Lugares, Mudanca, MARCA_DA_MUDANCA, MARCA_DA_PASTA_DO_APUD, PASTA_DAS_COPIAS, PASTA_DAS_COPIAS_ANTIGA, PASTA_DO_APUD};

use std::collections::HashMap;
use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread::sleep;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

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

/// Um arquivo encontrado na pasta, sem o texto (R0c-12, B-M2): o Painel pede só o nome, a data e o tamanho, e
/// lê só os arquivos que mudaram desde a última vez.
#[derive(Debug, Clone, PartialEq)]
pub struct ArquivoListado {
    /// Nome do arquivo, como "Relato de estágio.apud" ou "TCC/Relato de estágio.apud".
    pub arquivo: String,
    /// Última modificação, em milissegundos desde 1970.
    pub modificado: u64,
    /// O tamanho, em bytes.
    pub tamanho: u64,
}

/// A fila dos pedidos de arquivo (R0c-12, B-D19). Desde que os comandos saíram do fio da janela, o Rust pode
/// atender dois pedidos juntos (gravar o trabalho e listar a pasta, por exemplo); a fila deixa só um mexer nos
/// arquivos de cada vez, como antes. Um pedido que parou no meio (um pânico) não a deixa trancada.
#[derive(Default)]
pub struct Fila(Mutex<()>);

impl Fila {
    /// Espera a vez e faz o pedido.
    pub fn na_vez<T>(&self, f: impl FnOnce() -> T) -> T {
        let _vez = self.0.lock().unwrap_or_else(|e| e.into_inner());
        f()
    }
}

/// Algo que se abre no primeiro pedido e vale até ser trocado (R17a). O que não abriu direito serve ao pedido da vez, mas não
/// fica: o próximo tenta de novo.
pub struct UmaVezAberto<T>(Mutex<Option<Arc<T>>>);

impl<T> Default for UmaVezAberto<T> {
    fn default() -> Self {
        UmaVezAberto(Mutex::new(None))
    }
}

impl<T> UmaVezAberto<T> {
    pub fn ou_abrir(&self, abrir: impl FnOnce() -> T, deu_certo: impl FnOnce(&T) -> bool) -> Arc<T> {
        if let Some(a) = self.0.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
            return a.clone();
        }
        let a = Arc::new(abrir());
        if deu_certo(&a) {
            *self.0.lock().unwrap_or_else(|e| e.into_inner()) = Some(a.clone());
        }
        a
    }

    pub fn trocar(&self, novo: T) {
        *self.0.lock().unwrap_or_else(|e| e.into_inner()) = Some(Arc::new(novo));
    }
}

/// A pasta dos trabalhos (no Windows, Documentos\Apud) ou a dos modelos da
/// pessoa (Documentos\Apud\Modelos). Cada uma só mexe nos arquivos da
/// extensão dela.
pub struct Pasta {
    raiz: PathBuf,
    extensao: &'static str,
    /// O nome do arquivo quando o nome dado não serve ("Trabalho sem título").
    sem_nome: &'static str,
    /// Só a dos trabalhos tem pastas (4b-2): um nível, dentro de Documentos\Apud.
    com_pastas: bool,
    /// A subpasta do Apud ("Arquivos do Apud", R3g-3), que não é uma pasta da pessoa: o Painel não a mostra, e os
    /// trabalhos não entram nela. Só na dos trabalhos (`com_os_lugares`).
    pasta_do_apud: Option<String>,
    /// Onde ficam as cópias de segurança dos trabalhos convertidos (R0c-4). Sem `com_os_lugares`, o lugar de antes da
    /// R3g-3 (`PASTA_DAS_COPIAS_ANTIGA`, na pasta dos trabalhos).
    copias: PathBuf,
    /// O que o programa leu para abrir, ou gravou por último, em cada trabalho (R17a). Se o disco tem outra coisa na hora de
    /// gravar, alguém mudou o arquivo por fora (o OneDrive trazendo o de outro computador).
    conhecidos: Mutex<HashMap<String, Conhecido>>,
}

/// Como um arquivo estava da última vez que o programa o leu para abrir ou o gravou.
#[derive(Clone, Copy)]
struct Conhecido {
    marca: u64,
    /// A data e o tamanho: iguais, o arquivo não precisa ser lido de novo para saber que é o mesmo.
    data_e_tamanho: Option<(SystemTime, u64)>,
}

fn data_e_tamanho(caminho: &Path) -> Option<(SystemTime, u64)> {
    let m = fs::metadata(caminho).ok()?;
    Some((m.modified().ok()?, m.len()))
}

/// O nome da pasta dos modelos da pessoa, que fica dentro da dos trabalhos:
/// uma pasta de trabalhos não pode ter esse nome.
pub const PASTA_DOS_MODELOS: &str = "Modelos";

impl Pasta {
    /// Abre a pasta dos trabalhos (.apud), criando se ainda não existir.
    pub fn abrir(raiz: impl Into<PathBuf>) -> Result<Pasta, String> {
        Pasta::abrir_com(raiz, EXTENSAO, "Trabalho sem título", true)
    }

    /// Abre a pasta dos modelos da pessoa (.apudmodelo), criando se ainda não existir.
    pub fn abrir_modelos(raiz: impl Into<PathBuf>) -> Result<Pasta, String> {
        Pasta::abrir_com(raiz, EXTENSAO_DO_MODELO, "Modelo sem nome", false)
    }

    fn abrir_com(
        raiz: impl Into<PathBuf>,
        extensao: &'static str,
        sem_nome: &'static str,
        com_pastas: bool,
    ) -> Result<Pasta, String> {
        let raiz = raiz.into();
        fs::create_dir_all(&raiz)
            .map_err(|e| format!("não consegui criar a pasta {}: {}", raiz.display(), traduzir(&e)))?;
        let copias = raiz.join(PASTA_DAS_COPIAS_ANTIGA);
        Ok(Pasta { raiz, extensao, sem_nome, com_pastas, pasta_do_apud: None, copias, conhecidos: Mutex::default() })
    }

    /// A pasta dos trabalhos com os lugares do Apud (R3g-3): esconde a subpasta do Apud da lista das pastas e guarda
    /// as cópias de segurança no lugar que `lugares` diz.
    pub fn com_os_lugares(mut self, lugares: &Lugares) -> Pasta {
        self.pasta_do_apud = lugares.pasta_do_apud.as_ref().and_then(|p| p.file_name()).map(|n| n.to_string_lossy().into_owned());
        self.copias = lugares.copias.clone();
        self
    }

    /// A pasta dos trabalhos mudou de lugar com um trabalho aberto: o que se sabia dos arquivos vale para os levados.
    pub fn com_os_conhecidos_de(self, antiga: &Pasta) -> Pasta {
        *self.dos_conhecidos() = antiga.dos_conhecidos().clone();
        self
    }

    fn dos_conhecidos(&self) -> MutexGuard<'_, HashMap<String, Conhecido>> {
        self.conhecidos.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn conhecer(&self, arquivo: &str, caminho: &Path, bytes: &[u8]) {
        if self.com_pastas {
            self.dos_conhecidos().insert(arquivo.to_string(), Conhecido { marca: marca(bytes), data_e_tamanho: data_e_tamanho(caminho) });
        }
    }

    /// O arquivo mudou de nome ou de pasta: o que se sabia dele vai junto.
    fn conhecer_com_outro_nome(&self, de: &str, para: &str) {
        let mut c = self.dos_conhecidos();
        match c.remove(de) {
            Some(k) => c.insert(para.to_string(), k),
            None => c.remove(para),
        };
    }

    /// O arquivo no disco, se não é o que o programa abriu nem o que gravou por último. O que nunca foi aberto não conta.
    fn mudado_por_fora(&self, arquivo: &str, caminho: &Path) -> io::Result<Option<Vec<u8>>> {
        let Some(k) = self.dos_conhecidos().get(arquivo).copied() else { return Ok(None) };
        if k.data_e_tamanho.is_some() && k.data_e_tamanho == data_e_tamanho(caminho) {
            return Ok(None);
        }
        let bytes = fs::read(caminho)?;
        Ok((marca(&bytes) != k.marca).then_some(bytes))
    }

    pub fn raiz(&self) -> &Path {
        &self.raiz
    }

    /// Confere se é o nome de uma pasta da pessoa que o Apud aceita (`nome_de_pasta_valido`) e que não é a do Apud.
    fn pasta_aceita(&self, pasta: &str) -> Result<(), String> {
        nome_de_pasta_valido(pasta)?;
        if self.pasta_do_apud.as_deref().map_or(false, |a| a.eq_ignore_ascii_case(pasta)) {
            return Err(format!("“{pasta}” é a pasta dos arquivos do Apud, e não uma pasta de trabalhos"));
        }
        Ok(())
    }

    /// Lista os arquivos da extensão da pasta, do mais recente para o mais antigo.
    /// Na dos trabalhos, entram também os das pastas (um nível), com o nome
    /// "Pasta/Trabalho.apud"; a pasta dos modelos fica de fora.
    pub fn listar(&self) -> Result<Vec<ArquivoLido>, String> {
        Ok(self
            .encontrados()?
            .into_iter()
            .map(|(a, caminho)| ArquivoLido { arquivo: a.arquivo, modificado: a.modificado, conteudo: fs::read_to_string(caminho).map_err(|e| traduzir(&e)) })
            .collect())
    }

    /// Os mesmos arquivos de `listar`, na mesma ordem, sem abrir nenhum (R0c-12, B-M2): o nome, a data e o tamanho.
    pub fn listar_sem_ler(&self) -> Result<Vec<ArquivoListado>, String> {
        Ok(self.encontrados()?.into_iter().map(|(a, _)| a).collect())
    }

    /// Os arquivos da pasta e das pastas de dentro, do mais recente para o mais antigo, com o caminho de cada um.
    fn encontrados(&self) -> Result<Vec<(ArquivoListado, PathBuf)>, String> {
        let mut lista = Vec::new();
        self.listar_em(&self.raiz, None, &mut lista)?;
        for pasta in self.pastas()? {
            // Uma pasta que não abre não derruba a lista: os trabalhos dela só não aparecem.
            let _ = self.listar_em(&self.raiz.join(&pasta), Some(&pasta), &mut lista);
        }
        lista.sort_by(|(a, _), (b, _)| b.modificado.cmp(&a.modificado).then(a.arquivo.cmp(&b.arquivo)));
        Ok(lista)
    }

    fn listar_em(&self, dir: &Path, pasta: Option<&str>, lista: &mut Vec<(ArquivoListado, PathBuf)>) -> Result<(), String> {
        let entradas = fs::read_dir(dir).map_err(|e| format!("não consegui ler a pasta: {}", traduzir(&e)))?;
        for entrada in entradas.flatten() {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            if nome_valido_com(&nome, self.extensao).is_err() || !entrada.path().is_file() {
                continue;
            }
            let dados = entrada.metadata().ok();
            let modificado = dados
                .as_ref()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis() as u64)
                .unwrap_or(0);
            let tamanho = dados.map(|m| m.len()).unwrap_or(0);
            lista.push((ArquivoListado { arquivo: com_pasta(pasta, &nome), modificado, tamanho }, entrada.path()));
        }
        Ok(())
    }

    /// As pastas dos trabalhos (as vazias também), em ordem alfabética. A dos
    /// modelos, a do Apud (R3g-3) e as escondidas (começadas por ponto) não contam.
    pub fn pastas(&self) -> Result<Vec<String>, String> {
        if !self.com_pastas {
            return Ok(Vec::new());
        }
        let entradas = fs::read_dir(&self.raiz).map_err(|e| format!("não consegui ler a pasta: {}", traduzir(&e)))?;
        let mut pastas: Vec<String> = entradas
            .flatten()
            .filter(|e| e.path().is_dir())
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .filter(|n| self.pasta_aceita(n).is_ok())
            .collect();
        pastas.sort_by(|a, b| a.to_lowercase().cmp(&b.to_lowercase()).then(a.cmp(b)));
        Ok(pastas)
    }

    pub fn ler(&self, arquivo: &str) -> Result<String, String> {
        let caminho = self.caminho(arquivo)?;
        fs::read_to_string(&caminho).map_err(|e| format!("não consegui abrir {arquivo}: {}", traduzir(&e)))
    }

    /// Lê um trabalho para abri-lo na tela (R17a). É desta leitura que as próximas gravações partem: ler por outro motivo (a
    /// lista, uma prévia) não conta, senão uma mudança de fora passaria por conhecida.
    pub fn ler_para_abrir(&self, arquivo: &str) -> Result<String, String> {
        let caminho = self.caminho(arquivo)?;
        let texto = self.ler(arquivo)?;
        self.conhecer(arquivo, &caminho, texto.as_bytes());
        Ok(texto)
    }

    /// Grava o conteúdo de um arquivo que já existe, sem risco de deixar o arquivo pela metade.
    pub fn salvar(&self, arquivo: &str, conteudo: &str) -> Result<Option<String>, String> {
        self.salvar_bytes(arquivo, conteudo.as_bytes())
    }

    /// O mesmo, com o texto em bytes, como ele chega da tela (R0c-12): o que não é UTF-8 não chega ao disco.
    /// Se o arquivo mudou por fora desde que o programa o abriu (R17a), o de fora vai antes para as cópias de segurança, e
    /// a resposta diz onde ele ficou. Sem a cópia, nada é gravado.
    pub fn salvar_bytes(&self, arquivo: &str, conteudo: &[u8]) -> Result<Option<String>, String> {
        if std::str::from_utf8(conteudo).is_err() {
            return Err(format!("não consegui salvar {arquivo}: o que chegou não é texto válido"));
        }
        let destino = self.caminho(arquivo)?;
        if !destino.is_file() {
            return Err(format!("o arquivo {arquivo} não está mais na pasta (foi apagado ou renomeado?)"));
        }
        // R8b: o arquivo marcado "Somente leitura" no Explorador. No Windows, a troca pelo temporário daria só "acesso
        // negado"; olhando antes, o aviso diz o motivo (e em nenhum sistema o Apud passa por cima da marca).
        if fs::metadata(&destino).map(|m| m.permissions().readonly()).unwrap_or(false) {
            return Err(format!("não consegui salvar {arquivo}: o arquivo está marcado como “Somente leitura”"));
        }
        let de_fora = self.mudado_por_fora(arquivo, &destino).map_err(|e| format!("não consegui salvar {arquivo}: {}", traduzir(&e)))?;
        let copia = match de_fora {
            Some(bytes) if bytes != conteudo => Some(
                self.guardar_nas_copias(arquivo, "mudado por fora", &bytes)
                    .map_err(|e| format!("o arquivo mudou fora do programa, e só gravo por cima dele depois de guardar uma cópia: {e}"))?,
            ),
            _ => None,
        };
        gravar_atomico(&destino, conteudo).map_err(|e| format!("não consegui salvar {arquivo}: {}", traduzir(&e)))?;
        self.conhecer(arquivo, &destino, conteudo);
        Ok(copia)
    }

    /// Guarda uma cópia do arquivo como ele está, antes de o Apud gravar por cima de um trabalho de uma versão
    /// antiga, que ele converteu ao abrir (R0c-4, B-M4): se a conversão tiver um erro, o arquivo de antes está na
    /// cópia. Ela vai para a pasta das cópias (desde a R3g-3, `PASTA_DAS_COPIAS`, na subpasta do Apud; um trabalho de
    /// uma pasta, para uma pasta com o mesmo nome dentro dela), com a versão no nome: "Relato (versão 40).apud".
    /// Uma vez por versão: se a mesma cópia já está lá, não faz outra; um arquivo diferente com o mesmo nome
    /// ganha "(2)", "(3)"... Nunca passa por cima de nada, e nada apaga essas cópias. Devolve onde a cópia ficou,
    /// a partir da pasta dos trabalhos.
    pub fn guardar_copia(&self, arquivo: &str, versao: u32) -> Result<String, String> {
        let origem = self.caminho(arquivo)?;
        let bytes = fs::read(&origem).map_err(|e| format!("não consegui ler {arquivo} para guardar a cópia: {}", traduzir(&e)))?;
        self.guardar_nas_copias(arquivo, &format!("versão {versao}"), &bytes)
    }

    /// Põe `bytes` nas cópias de segurança, com o nome do trabalho e `rotulo`: "Relato (versão 40).apud".
    fn guardar_nas_copias(&self, arquivo: &str, rotulo: &str, bytes: &[u8]) -> Result<String, String> {
        let (pasta, nome) = self.partes(arquivo)?;
        let mut dir = self.copias.clone();
        if let Some(p) = pasta {
            dir.push(p);
        }
        // Onde a cópia ficou, a partir da pasta dos trabalhos (as cópias moram dentro dela).
        let relativa = dir.strip_prefix(&self.raiz).map(Path::to_path_buf).unwrap_or_else(|_| dir.clone());
        fs::create_dir_all(&dir).map_err(|e| format!("não consegui criar a pasta das cópias: {}", traduzir(&e)))?;
        let base = format!("{} ({rotulo})", nome.strip_suffix(self.extensao).unwrap_or(nome));
        for numero in 1u32..1000 {
            let novo = if numero == 1 { format!("{base}{}", self.extensao) } else { format!("{base} ({numero}){}", self.extensao) };
            let destino = dir.join(&novo);
            // `create_new` falha se o arquivo já existe: a cópia nunca passa por cima de outra.
            match OpenOptions::new().write(true).create_new(true).open(&destino) {
                Ok(mut f) => {
                    if let Err(e) = f.write_all(bytes).and_then(|_| f.sync_all()) {
                        drop(f);
                        let _ = fs::remove_file(&destino); // a cópia pela metade não fica
                        return Err(format!("não consegui guardar a cópia de {arquivo}: {}", traduzir(&e)));
                    }
                    return Ok(relativa.join(novo).display().to_string());
                }
                Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {
                    if fs::read(&destino).map_or(false, |ja| ja == bytes) {
                        return Ok(relativa.join(novo).display().to_string());
                    }
                }
                Err(e) => return Err(format!("não consegui guardar a cópia de {arquivo}: {}", traduzir(&e))),
            }
        }
        Err(format!("já existem cópias demais de {arquivo} na pasta das cópias"))
    }

    /// Cria um arquivo novo a partir de um nome ("Relato de estágio"). Devolve o nome do arquivo criado.
    pub fn criar(&self, nome: &str, conteudo: &str) -> Result<String, String> {
        self.criar_em(None, nome, conteudo)
    }

    /// O mesmo, dentro de uma pasta que já existe (ou fora de todas, com `None`).
    pub fn criar_em(&self, pasta: Option<&str>, nome: &str, conteudo: &str) -> Result<String, String> {
        let dir = self.dir_da_pasta(pasta)?;
        let nome_do_arquivo = self.nome_livre(&dir, &nome_de_arquivo_com(nome, self.extensao, self.sem_nome), None);
        let destino = dir.join(&nome_do_arquivo);
        // create_new: falha se o arquivo aparecer de repente, em vez de passar por cima.
        let mut f = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&destino)
            .map_err(|e| format!("não consegui criar {nome_do_arquivo}: {}", traduzir(&e)))?;
        let gravado = f.write_all(conteudo.as_bytes()).and_then(|_| f.sync_all());
        drop(f);
        tirar_se_falhou(gravado, &destino).map_err(|e| format!("não consegui gravar {nome_do_arquivo}: {}", traduzir(&e)))?;
        let criado = com_pasta(pasta, &nome_do_arquivo);
        self.conhecer(&criado, &destino, conteudo.as_bytes());
        Ok(criado)
    }

    /// Troca o nome do arquivo para combinar com o novo nome do trabalho. Devolve o novo nome do arquivo.
    /// O arquivo continua na pasta em que estava.
    pub fn renomear(&self, arquivo: &str, novo_nome: &str) -> Result<String, String> {
        let origem = self.caminho(arquivo)?;
        let (pasta, atual) = self.partes(arquivo)?;
        let dir = self.dir_da_pasta(pasta)?;
        let desejado = nome_de_arquivo_com(novo_nome, self.extensao, self.sem_nome);
        if desejado.to_lowercase() == atual.to_lowercase() {
            // Mesmo nome (no Windows, maiúsculas e minúsculas não contam): só troca a grafia.
            if desejado != atual {
                renomear_com_tentativas(&origem, &dir.join(&desejado))
                    .map_err(|e| format!("não consegui renomear: {}", traduzir(&e)))?;
                self.conhecer_com_outro_nome(arquivo, &com_pasta(pasta, &desejado));
            }
            return Ok(com_pasta(pasta, &desejado));
        }
        let novo = self.nome_livre(&dir, &desejado, Some(atual));
        if novo.eq_ignore_ascii_case(atual) {
            // O nome livre é o atual ("Relato (2)" renomeado para "Relato", que está ocupado).
            return Ok(arquivo.to_string());
        }
        let destino = dir.join(&novo);
        if destino.exists() {
            return Err(format!("já existe um arquivo {novo}"));
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui renomear: {}", traduzir(&e)))?;
        self.conhecer_com_outro_nome(arquivo, &com_pasta(pasta, &novo));
        Ok(com_pasta(pasta, &novo))
    }

    /// Leva um trabalho para uma pasta (ou, com `None`, de volta para fora de
    /// todas). A pasta tem de existir; um nome igual ao de outro trabalho de
    /// lá ganha "(2)". Devolve o nome novo do arquivo.
    pub fn mover(&self, arquivo: &str, para: Option<&str>) -> Result<String, String> {
        let origem = self.caminho(arquivo)?;
        let (pasta, nome) = self.partes(arquivo)?;
        if !origem.is_file() {
            return Err(format!("o arquivo {arquivo} não está mais na pasta"));
        }
        if pasta == para {
            return Ok(arquivo.to_string());
        }
        let dir = self.dir_da_pasta(para)?;
        let novo = self.nome_livre(&dir, nome, None);
        let destino = dir.join(&novo);
        if destino.exists() {
            return Err(format!("já existe um arquivo {novo}"));
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui mover: {}", traduzir(&e)))?;
        self.conhecer_com_outro_nome(arquivo, &com_pasta(para, &novo));
        Ok(com_pasta(para, &novo))
    }

    /// Cria uma pasta para os trabalhos. Devolve o nome dela (pode ganhar "(2)").
    pub fn criar_pasta(&self, nome: &str) -> Result<String, String> {
        self.so_com_pastas()?;
        let desejado = nome_de_pasta(nome)?;
        let livre = self.pasta_livre(&desejado, None);
        fs::create_dir(self.raiz.join(&livre))
            .map_err(|e| format!("não consegui criar a pasta {livre}: {}", traduzir(&e)))?;
        Ok(livre)
    }

    /// Troca o nome de uma pasta. Devolve o nome novo.
    pub fn renomear_pasta(&self, pasta: &str, novo_nome: &str) -> Result<String, String> {
        self.so_com_pastas()?;
        self.pasta_aceita(pasta)?;
        let origem = self.raiz.join(pasta);
        if !origem.is_dir() {
            return Err(format!("a pasta {pasta} não está mais lá"));
        }
        let desejado = nome_de_pasta(novo_nome)?;
        if desejado.to_lowercase() == pasta.to_lowercase() {
            if desejado != pasta {
                renomear_com_tentativas(&origem, &self.raiz.join(&desejado))
                    .map_err(|e| format!("não consegui renomear a pasta: {}", traduzir(&e)))?;
            }
            return Ok(desejado);
        }
        let novo = self.pasta_livre(&desejado, Some(pasta));
        if novo.eq_ignore_ascii_case(pasta) {
            return Ok(pasta.to_string());
        }
        let destino = self.raiz.join(&novo);
        if destino.exists() {
            return Err(format!("já existe uma pasta {novo}"));
        }
        renomear_com_tentativas(&origem, &destino).map_err(|e| format!("não consegui renomear a pasta: {}", traduzir(&e)))?;
        Ok(novo)
    }

    /// Apaga uma pasta que está vazia. Com qualquer coisa dentro, recusa: quem
    /// apaga não perde trabalho (a tela tira os trabalhos de lá antes).
    pub fn apagar_pasta(&self, pasta: &str) -> Result<(), String> {
        self.so_com_pastas()?;
        self.pasta_aceita(pasta)?;
        let caminho = self.raiz.join(pasta);
        if !caminho.is_dir() {
            return Err(format!("a pasta {pasta} não está mais lá"));
        }
        fs::remove_dir(&caminho).map_err(|e| {
            if fs::read_dir(&caminho).map(|mut d| d.next().is_some()).unwrap_or(false) {
                format!("a pasta {pasta} ainda tem arquivos; tire-os de lá antes de apagar")
            } else {
                format!("não consegui apagar a pasta {pasta}: {}", traduzir(&e))
            }
        })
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

    /// Manda um trabalho para a Lixeira (R0c-12, percepção 11): dá para recuperá-lo de lá. `lixeira` é a do sistema
    /// (o programa passa a do Windows; os testes, uma de mentira); este módulo só confere que o arquivo é um
    /// trabalho desta pasta, que está nela.
    pub fn mandar_para_a_lixeira(&self, arquivo: &str, lixeira: impl FnOnce(&Path) -> Result<(), String>) -> Result<(), String> {
        let caminho = self.caminho(arquivo)?;
        if !caminho.is_file() {
            return Err(format!("o arquivo {arquivo} não está mais na pasta"));
        }
        lixeira(&caminho).map_err(|e| format!("não consegui mandar {arquivo} para a Lixeira: {e}"))?;
        // A Lixeira pode dizer que deu certo e deixar o arquivo (uma pasta de rede, por exemplo): a tela não diz
        // "apagado" com o trabalho ainda lá.
        if caminho.exists() {
            return Err(format!("o arquivo {arquivo} continua na pasta: a Lixeira não o aceitou"));
        }
        Ok(())
    }

    /// Caminho completo de um arquivo, depois de conferir que o nome é aceitável.
    fn caminho(&self, arquivo: &str) -> Result<PathBuf, String> {
        let (pasta, nome) = self.partes(arquivo)?;
        nome_valido_com(nome, self.extensao)?;
        Ok(self.dir_da_pasta(pasta)?.join(nome))
    }

    /// Separa "Pasta/Trabalho.apud" em pasta e nome. Só a pasta dos trabalhos
    /// aceita pasta, e de um nível só.
    fn partes<'a>(&self, arquivo: &'a str) -> Result<(Option<&'a str>, &'a str), String> {
        match arquivo.split_once('/') {
            Some((pasta, nome)) if self.com_pastas => {
                self.pasta_aceita(pasta)?;
                Ok((Some(pasta), nome))
            }
            Some(_) => Err(format!("nome de arquivo não aceito: {arquivo}")),
            None => Ok((None, arquivo)),
        }
    }

    /// A pasta no disco (a raiz, com `None`). Uma pasta que não existe é recusada.
    fn dir_da_pasta(&self, pasta: Option<&str>) -> Result<PathBuf, String> {
        match pasta {
            None => Ok(self.raiz.clone()),
            Some(p) => {
                self.so_com_pastas()?;
                self.pasta_aceita(p)?;
                let dir = self.raiz.join(p);
                if dir.is_dir() {
                    Ok(dir)
                } else {
                    Err(format!("a pasta {p} não existe"))
                }
            }
        }
    }

    fn so_com_pastas(&self) -> Result<(), String> {
        if self.com_pastas {
            Ok(())
        } else {
            Err("esta pasta não tem pastas dentro".to_string())
        }
    }

    /// "Nome.apud", ou "Nome (2).apud" se já existir em `dir`, e assim por diante.
    fn nome_livre(&self, dir: &Path, desejado: &str, ignorar: Option<&str>) -> String {
        let base = desejado.strip_suffix(self.extensao).unwrap_or(desejado);
        let ocupado = |n: &str| ignorar.map_or(true, |i| !i.eq_ignore_ascii_case(n)) && dir.join(n).exists();
        if !ocupado(desejado) {
            return desejado.to_string();
        }
        (2..)
            .map(|i| format!("{base} ({i}){}", self.extensao))
            .find(|n| !ocupado(n))
            .unwrap()
    }

    /// "Pasta", ou "Pasta (2)" se já existir, e assim por diante.
    fn pasta_livre(&self, desejado: &str, ignorar: Option<&str>) -> String {
        let ocupado = |n: &str| ignorar.map_or(true, |i| !i.eq_ignore_ascii_case(n)) && self.raiz.join(n).exists();
        if !ocupado(desejado) {
            return desejado.to_string();
        }
        (2..).map(|i| format!("{desejado} ({i})")).find(|n| !ocupado(n)).unwrap()
    }
}

/// "Pasta/Trabalho.apud", ou só "Trabalho.apud" fora de todas as pastas.
fn com_pasta(pasta: Option<&str>, nome: &str) -> String {
    match pasta {
        Some(p) => format!("{p}/{nome}"),
        None => nome.to_string(),
    }
}

/// Confere se é um nome de pasta de trabalhos que o Apud aceita: simples, sem
/// ponto no começo e sem ser o da pasta dos modelos.
pub fn nome_de_pasta_valido(pasta: &str) -> Result<(), String> {
    let ok = !pasta.is_empty()
        && !pasta.starts_with('.')
        && !pasta.ends_with(['.', ' '])
        && !pasta.contains(['/', '\\', ':'])
        && !pasta.eq_ignore_ascii_case(PASTA_DOS_MODELOS);
    if ok {
        Ok(())
    } else {
        Err(format!("nome de pasta não aceito: {pasta}"))
    }
}

/// Transforma o nome que a pessoa digitou num nome de pasta que o Windows aceita. O nome da pasta dos modelos e o da
/// pasta do Apud (R3g-3) não servem para uma pasta nova.
fn nome_de_pasta(nome: &str) -> Result<String, String> {
    let base = nome_de_arquivo_com(nome, "", "Pasta sem nome");
    if base.eq_ignore_ascii_case(PASTA_DOS_MODELOS) {
        return Err(format!("o nome “{PASTA_DOS_MODELOS}” é da pasta dos modelos; escolha outro"));
    }
    if base.eq_ignore_ascii_case(PASTA_DO_APUD) {
        return Err(format!("o nome “{PASTA_DO_APUD}” é da pasta dos arquivos do Apud; escolha outro"));
    }
    Ok(base)
}

/// O maior arquivo de modelo que o Apud abre de fora da pasta: 40 MB (uma logo grande cabe com folga).
pub const TAMANHO_MAXIMO_DO_MODELO: u64 = 40 * 1024 * 1024;

/// Lê o arquivo de modelo que a pessoa escolheu na janela "Abrir" do Windows
/// (um arquivo que alguém mandou, em qualquer pasta). Confere a extensão, o
/// tamanho e se é texto, e devolve o motivo em português quando não dá.
pub fn ler_modelo_de_fora(caminho: &Path) -> Result<String, String> {
    let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    if !nome.to_lowercase().ends_with(EXTENSAO_DO_MODELO) {
        return Err(format!("“{nome}” não é um arquivo de modelo do Apud ({EXTENSAO_DO_MODELO})"));
    }
    let tamanho = fs::metadata(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?.len();
    if tamanho > TAMANHO_MAXIMO_DO_MODELO {
        return Err(format!("“{nome}” é grande demais para ser um modelo do Apud"));
    }
    let bytes = fs::read(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?;
    String::from_utf8(bytes).map_err(|_| format!("“{nome}” não é texto: o arquivo do modelo está estragado"))
}

/// As imagens que o colar do Word pode trazer (16b): as que o Apud põe numa figura.
pub const EXTENSOES_DA_IMAGEM_COLADA: [&str; 6] = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

/// A maior imagem colada que o Apud lê: 50 MB (uma foto grande do celular cabe com folga).
pub const TAMANHO_MAXIMO_DA_IMAGEM_COLADA: u64 = 50 * 1024 * 1024;

/// Lê a imagem que o Word deixou num arquivo temporário ao copiar (16b): a área de transferência traz só
/// o caminho (`file:///…/msohtmlclip1/01/clip_image002.png`). Só lê uma imagem que esteja dentro da pasta
/// temporária do sistema (`temporaria`): a página do Apud não consegue, por aqui, ler outro arquivo do
/// computador. Devolve o motivo em português quando não dá.
pub fn ler_imagem_colada(caminho: &Path, temporaria: &Path) -> Result<Vec<u8>, String> {
    let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let extensao = caminho.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
    if !EXTENSOES_DA_IMAGEM_COLADA.contains(&extensao.as_str()) {
        return Err(format!("“{nome}” não é uma imagem que o Apud ponha numa figura"));
    }
    let real = fs::canonicalize(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?;
    let pasta = fs::canonicalize(temporaria).map_err(|e| format!("não achei a pasta temporária: {}", traduzir(&e)))?;
    if !real.starts_with(&pasta) {
        return Err(format!("“{nome}” não está na pasta temporária do Word"));
    }
    let tamanho = fs::metadata(&real).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?;
    if !tamanho.is_file() {
        return Err(format!("“{nome}” não é um arquivo"));
    }
    if tamanho.len() > TAMANHO_MAXIMO_DA_IMAGEM_COLADA {
        return Err(format!("“{nome}” é grande demais"));
    }
    fs::read(&real).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))
}

/// As extensões que a interface manda (sem o ponto, em minúsculas): só letras e números, sem repetir, no máximo 16.
/// Quem diz quais são os formatos de obras é a interface (src/trazer/arquivo.ts, A-M10): o Rust só as recebe,
/// para os filtros das janelas "Abrir" e "Salvar como" e para conferir o arquivo escolhido.
pub fn extensoes_validas(brutas: &[String]) -> Vec<String> {
    let mut saida: Vec<String> = Vec::new();
    for bruta in brutas {
        let e = bruta.trim().trim_start_matches('.').to_lowercase();
        if !e.is_empty() && e.chars().all(|c| c.is_ascii_alphanumeric()) && !saida.contains(&e) && saida.len() < 16 {
            saida.push(e);
        }
    }
    saida
}

/// As extensões de uma lista separada por vírgulas (o cabeçalho que a interface manda ao salvar as obras).
pub fn extensoes_da_lista(texto: &str) -> Vec<String> {
    extensoes_validas(&texto.split(',').map(str::to_string).collect::<Vec<_>>())
}

/// ".json, .csl ou .bib", para a frase de erro.
fn extensoes_por_extenso(extensoes: &[String]) -> String {
    let com_ponto: Vec<String> = extensoes.iter().map(|e| format!(".{e}")).collect();
    match com_ponto.split_last() {
        Some((ultima, [])) => ultima.clone(),
        Some((ultima, resto)) => format!("{} ou {}", resto.join(", "), ultima),
        None => String::new(),
    }
}

/// O maior arquivo de obras que o Apud abre de fora: 40 MB (uma biblioteca de milhares de obras cabe com folga).
pub const TAMANHO_MAXIMO_DAS_OBRAS: u64 = 40 * 1024 * 1024;

/// Lê o arquivo de obras que a pessoa escolheu na janela "Abrir" do Windows (em qualquer pasta). Confere a
/// extensão (uma das `extensoes` que a interface mandou), o tamanho e se é texto, e devolve o motivo em
/// português quando não dá. Quem confere o que tem dentro é a interface.
pub fn ler_obras_de_fora(caminho: &Path, extensoes: &[String]) -> Result<String, String> {
    let nome = caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let extensao = caminho.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
    if !extensoes.contains(&extensao) {
        return Err(format!("“{nome}” não é um arquivo de obras que o Apud conheça ({})", extensoes_por_extenso(extensoes)));
    }
    let tamanho = fs::metadata(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?.len();
    if tamanho > TAMANHO_MAXIMO_DAS_OBRAS {
        return Err(format!("“{nome}” é grande demais para ser um arquivo de obras"));
    }
    let bytes = fs::read(caminho).map_err(|e| format!("não consegui abrir “{nome}”: {}", traduzir(&e)))?;
    // Alguns programas gravam o texto com a marca de ordem dos bytes (BOM); ela sai, o resto tem de ser UTF-8.
    let sem_marca = bytes.strip_prefix(&[0xef, 0xbb, 0xbf][..]).unwrap_or(&bytes).to_vec();
    String::from_utf8(sem_marca).map_err(|_| format!("“{nome}” não é texto em UTF-8: o arquivo está estragado ou foi salvo em outra codificação"))
}

/// O maior PDF que o Apud lê de fora: 40 MB (o mesmo limite da interface, src/pdf/leitor.ts).
pub const TAMANHO_MAXIMO_DO_PDF: u64 = 40 * 1024 * 1024;

/// Quantos PDFs a pessoa pode escolher de uma vez (parte 5f-5a; o mesmo número da interface, PDFS_DE_UMA_VEZ).
pub const PDFS_DE_UMA_VEZ: usize = 20;

/// Quanto os PDFs escolhidos podem somar: 200 MB, para a resposta à interface não pesar demais.
pub const SOMA_MAXIMA_DOS_PDFS: u64 = 200 * 1024 * 1024;

/// Como um arquivo escolhido chegou: inteiro, grande demais (os bytes não vêm) ou sem abrir (o motivo vem no lugar dos bytes).
pub const ESCOLHIDO_INTEIRO: u8 = 0;
pub const ESCOLHIDO_GRANDE_DEMAIS: u8 = 1;
pub const ESCOLHIDO_SEM_ABRIR: u8 = 2;

/// Um arquivo que a pessoa escolheu para trazer: um arquivo de obras (texto) ou um PDF (bytes).
#[derive(Debug, Clone, PartialEq)]
pub struct ArquivoEscolhido {
    pub nome: String,
    pub estado: u8,
    pub dados: Vec<u8>,
}

fn nome_do_arquivo(caminho: &Path) -> String {
    caminho.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default()
}

fn e_pdf(caminho: &Path) -> bool {
    caminho.extension().map_or(false, |e| e.eq_ignore_ascii_case("pdf"))
}

/// Lê o que a pessoa escolheu na janela "Abrir" para trazer obras (parte 5f-5a): um arquivo de obras (com uma
/// das `extensoes` que a interface mandou) ou vários PDFs, mas não os dois juntos. Do PDF grande demais ou que não
/// abre, só o motivo vai de volta (os outros PDFs seguem); a lista com mais PDFs que o limite, ou que
/// soma demais, não é lida.
pub fn ler_escolha_de_obras(caminhos: &[PathBuf], extensoes: &[String]) -> Result<Vec<ArquivoEscolhido>, String> {
    let pdfs = caminhos.iter().filter(|c| e_pdf(c)).count();
    if pdfs == 0 {
        return match caminhos {
            [um] => Ok(vec![ArquivoEscolhido { nome: nome_do_arquivo(um), estado: ESCOLHIDO_INTEIRO, dados: ler_obras_de_fora(um, extensoes)?.into_bytes() }]),
            [] => Ok(vec![]),
            _ => Err("escolha um arquivo de obras de cada vez (ou vários PDFs)".into()),
        };
    }
    if pdfs != caminhos.len() {
        return Err("escolha só PDFs, ou um arquivo de obras: os dois juntos, não".into());
    }
    if caminhos.len() > PDFS_DE_UMA_VEZ {
        return Err(format!("escolha até {PDFS_DE_UMA_VEZ} PDFs de uma vez (foram {})", caminhos.len()));
    }
    let soma: u64 = caminhos.iter().filter_map(|c| fs::metadata(c).ok()).map(|m| m.len().min(TAMANHO_MAXIMO_DO_PDF)).sum();
    if soma > SOMA_MAXIMA_DOS_PDFS {
        return Err("esses PDFs somam grande demais para ler de uma vez: escolha menos PDFs".into());
    }
    Ok(caminhos
        .iter()
        .map(|c| {
            let nome = nome_do_arquivo(c);
            match fs::metadata(c) {
                Err(e) => ArquivoEscolhido { estado: ESCOLHIDO_SEM_ABRIR, dados: format!("não consegui abrir “{nome}”: {}", traduzir(&e)).into_bytes(), nome },
                Ok(m) if m.len() > TAMANHO_MAXIMO_DO_PDF => ArquivoEscolhido { nome, estado: ESCOLHIDO_GRANDE_DEMAIS, dados: vec![] },
                Ok(_) => match fs::read(c) {
                    Ok(bytes) => ArquivoEscolhido { nome, estado: ESCOLHIDO_INTEIRO, dados: bytes },
                    Err(e) => ArquivoEscolhido { estado: ESCOLHIDO_SEM_ABRIR, dados: format!("não consegui abrir “{nome}”: {}", traduzir(&e)).into_bytes(), nome },
                },
            }
        })
        .collect())
}

/// O maior arquivo que "A partir de um arquivo…" lê: 150 MB (um trabalho com muitas imagens cabe com folga).
pub const TAMANHO_MAXIMO_DO_ARQUIVO_PARA_ABRIR: u64 = 150 * 1024 * 1024;

/// Quantos arquivos "A partir de um arquivo…" lê de uma vez: o texto e o que vai com ele (as imagens e o .bib).
pub const ARQUIVOS_PARA_ABRIR_DE_UMA_VEZ: usize = 100;

/// A soma dos arquivos que "A partir de um arquivo…" lê de uma vez: 400 MB.
pub const SOMA_MAXIMA_DOS_ARQUIVOS_PARA_ABRIR: u64 = 400 * 1024 * 1024;

/// Lê o que a pessoa escolheu em "A partir de um arquivo…" (R2d-2, M-6): o texto e o que vai com ele. A interface diz as
/// `extensoes` que valem (a lista dos formatos é dela); o que não é de uma delas, o grande demais e o que não abre volta só com o
/// motivo. Os bytes vão como estão: quem entende o formato é a interface.
pub fn ler_arquivos_para_abrir(caminhos: &[PathBuf], extensoes: &[String]) -> Result<Vec<ArquivoEscolhido>, String> {
    if caminhos.len() > ARQUIVOS_PARA_ABRIR_DE_UMA_VEZ {
        return Err(format!("escolha até {ARQUIVOS_PARA_ABRIR_DE_UMA_VEZ} arquivos de uma vez (foram {})", caminhos.len()));
    }
    let soma: u64 = caminhos.iter().filter_map(|c| fs::metadata(c).ok()).map(|m| m.len().min(TAMANHO_MAXIMO_DO_ARQUIVO_PARA_ABRIR)).sum();
    if soma > SOMA_MAXIMA_DOS_ARQUIVOS_PARA_ABRIR {
        return Err("esses arquivos somam grande demais para abrir de uma vez: escolha menos arquivos".into());
    }
    Ok(caminhos
        .iter()
        .map(|c| {
            let nome = nome_do_arquivo(c);
            let extensao = c.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
            if !extensoes.contains(&extensao) {
                let motivo = format!("“{nome}” não é um tipo de arquivo que o Apud abra aqui ({})", extensoes_por_extenso(extensoes));
                return ArquivoEscolhido { nome, estado: ESCOLHIDO_SEM_ABRIR, dados: motivo.into_bytes() };
            }
            match fs::metadata(c) {
                Err(e) => ArquivoEscolhido { estado: ESCOLHIDO_SEM_ABRIR, dados: format!("não consegui abrir “{nome}”: {}", traduzir(&e)).into_bytes(), nome },
                Ok(m) if m.len() > TAMANHO_MAXIMO_DO_ARQUIVO_PARA_ABRIR => ArquivoEscolhido { nome, estado: ESCOLHIDO_GRANDE_DEMAIS, dados: vec![] },
                Ok(_) => match fs::read(c) {
                    Ok(bytes) => ArquivoEscolhido { nome, estado: ESCOLHIDO_INTEIRO, dados: bytes },
                    Err(e) => ArquivoEscolhido { estado: ESCOLHIDO_SEM_ABRIR, dados: format!("não consegui abrir “{nome}”: {}", traduzir(&e)).into_bytes(), nome },
                },
            }
        })
        .collect())
}

/// Empacota os arquivos escolhidos num bloco só de bytes, que a interface desempacota (src/trazer/arquivos-soltos.ts,
/// `desempacotarEscolha`): a quantidade (4 bytes), e para cada arquivo o tamanho do nome (4), o nome em UTF-8, o
/// estado (1), o tamanho dos dados (4) e os dados. Os números são "little endian". Sem arquivos, o bloco é vazio.
pub fn empacotar_escolha(arquivos: &[ArquivoEscolhido]) -> Vec<u8> {
    if arquivos.is_empty() {
        return vec![];
    }
    let mut saida = Vec::new();
    saida.extend_from_slice(&(arquivos.len() as u32).to_le_bytes());
    for a in arquivos {
        saida.extend_from_slice(&(a.nome.len() as u32).to_le_bytes());
        saida.extend_from_slice(a.nome.as_bytes());
        saida.push(a.estado);
        saida.extend_from_slice(&(a.dados.len() as u32).to_le_bytes());
        saida.extend_from_slice(&a.dados);
    }
    saida
}

/// O arquivo da biblioteca de referências da pessoa (parte 5e, escolha do
/// Francisco: um arquivo só). Desde a R3g-3, na subpasta do Apud (`Lugares`).
pub const ARQUIVO_DA_BIBLIOTECA: &str = "Biblioteca.apudbiblioteca";

/// Lê o arquivo da biblioteca. Nada (`None`) quando ele ainda não existe: a
/// biblioteca começa vazia. Quem confere o que tem dentro é a interface.
pub fn ler_biblioteca(caminho: &Path) -> Result<Option<String>, String> {
    match fs::read(caminho) {
        Ok(bytes) => String::from_utf8(bytes)
            .map(Some)
            .map_err(|_| "o arquivo da biblioteca não é texto: está estragado".to_string()),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("não consegui abrir a biblioteca: {}", traduzir(&e))),
    }
}

/// Grava a biblioteca inteira, sem risco de deixá-la pela metade (cria na primeira vez).
pub fn salvar_biblioteca(caminho: &Path, conteudo: &str) -> Result<(), String> {
    gravar_atomico(caminho, conteudo.as_bytes()).map_err(|e| format!("não consegui salvar a biblioteca: {}", traduzir(&e)))
}

/// A biblioteca de referências, e o que o programa sabe do arquivo dela (R17a): o OneDrive pode trazer a de outro computador
/// com o programa aberto, e gravar por cima perderia as obras cadastradas lá.
pub struct ArquivoDaBiblioteca {
    caminho: PathBuf,
    /// A marca do que foi lido ou gravado por último. Nula: não havia arquivo.
    conhecida: Mutex<Option<u64>>,
}

impl ArquivoDaBiblioteca {
    pub fn em(caminho: impl Into<PathBuf>) -> ArquivoDaBiblioteca {
        ArquivoDaBiblioteca { caminho: caminho.into(), conhecida: Mutex::default() }
    }

    pub fn caminho(&self) -> &Path {
        &self.caminho
    }

    /// A pasta dos trabalhos mudou de lugar: a biblioteca levada é a mesma.
    pub fn conhecida_de(&self, antiga: &ArquivoDaBiblioteca) {
        let marca = *antiga.conhecida.lock().unwrap_or_else(|e| e.into_inner());
        *self.conhecida.lock().unwrap_or_else(|e| e.into_inner()) = marca;
    }

    fn conhecer(&self, bytes: Option<&[u8]>) {
        *self.conhecida.lock().unwrap_or_else(|e| e.into_inner()) = bytes.map(marca);
    }

    pub fn ler(&self) -> Result<Option<String>, String> {
        // Um arquivo que não é texto também fica conhecido: refazer a biblioteca grava por cima dele, depois da cópia.
        self.conhecer(fs::read(&self.caminho).ok().as_deref());
        let texto = ler_biblioteca(&self.caminho)?;
        if let Some(t) = &texto {
            self.conhecer(Some(t.as_bytes()));
        }
        Ok(texto)
    }

    /// Grava, se o arquivo ainda é o que o programa conhece. Se mudou por fora, **não grava**: guarda em `copias` uma
    /// cópia da daqui e uma dele, e devolve o texto, para a interface juntar as duas e gravar de novo.
    pub fn salvar(&self, conteudo: &str, copias: &Path, dia: &str) -> Result<Option<String>, String> {
        let no_disco = match fs::read(&self.caminho) {
            Ok(b) => Some(b),
            Err(e) if e.kind() == io::ErrorKind::NotFound => None,
            Err(e) => return Err(format!("não consegui salvar a biblioteca: {}", traduzir(&e))),
        };
        if let Some(bytes) = no_disco {
            let conhecida = *self.conhecida.lock().unwrap_or_else(|e| e.into_inner());
            if conhecida != Some(marca(&bytes)) && bytes != conteudo.as_bytes() {
                for uma in [conteudo.as_bytes(), &bytes] {
                    anotacoes::guardar_nas_copias_da_biblioteca(&self.caminho, copias, dia, uma).map_err(|e| format!("a biblioteca mudou fora do programa, e não consegui guardar uma cópia dela: {e}"))?;
                }
                self.conhecer(Some(&bytes));
                return Ok(Some(String::from_utf8_lossy(&bytes).into_owned()));
            }
        }
        salvar_biblioteca(&self.caminho, conteudo)?;
        self.conhecer(Some(conteudo.as_bytes()));
        Ok(None)
    }
}

/// A escrita de um arquivo novo falhou (o disco encheu): ele não fica pela metade na pasta (R17a).
fn tirar_se_falhou(gravado: io::Result<()>, destino: &Path) -> io::Result<()> {
    if gravado.is_err() {
        let _ = fs::remove_file(destino);
    }
    gravado
}

/// Guarda uma cópia do arquivo da biblioteca com outro nome, antes de a
/// pessoa refazê-la (5e-2): "Biblioteca (estragada).apudbiblioteca" e, se esse
/// já existe, "Biblioteca (estragada 2).apudbiblioteca", e assim por diante.
/// Devolve o nome da cópia. O arquivo de antes fica onde está, e a cópia nunca
/// passa por cima de outro arquivo.
pub fn guardar_biblioteca_estragada(caminho: &Path) -> Result<String, String> {
    let pasta = caminho.parent().ok_or_else(|| "pasta inválida".to_string())?;
    let nome = caminho.file_stem().ok_or_else(|| "nome inválido".to_string())?.to_string_lossy().into_owned();
    let extensao = caminho.extension().map(|e| e.to_string_lossy().into_owned()).unwrap_or_default();
    let bytes = fs::read(caminho).map_err(|e| format!("não consegui ler a biblioteca para guardar uma cópia: {}", traduzir(&e)))?;
    for numero in 1u32..1000 {
        let sufixo = if numero == 1 { "estragada".to_string() } else { format!("estragada {numero}") };
        let novo = if extensao.is_empty() { format!("{nome} ({sufixo})") } else { format!("{nome} ({sufixo}).{extensao}") };
        // `create_new` falha se o arquivo já existe: a cópia nunca passa por cima de outra.
        match fs::OpenOptions::new().write(true).create_new(true).open(pasta.join(&novo)) {
            Ok(mut f) => {
                f.write_all(&bytes).and_then(|_| f.sync_all()).map_err(|e| format!("não consegui guardar a cópia da biblioteca: {}", traduzir(&e)))?;
                return Ok(novo);
            }
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(format!("não consegui guardar a cópia da biblioteca: {}", traduzir(&e))),
        }
    }
    Err("já existem cópias demais da biblioteca estragada nesta pasta".to_string())
}

/// Grava um arquivo inteiro sem risco de deixá-lo pela metade: o conteúdo vai
/// para um temporário na mesma pasta, que é gravado até o fim no disco e só
/// então toma o lugar do arquivo. Serve para os .apud e para os PDFs exportados.
pub fn gravar_atomico(destino: &Path, conteudo: &[u8]) -> io::Result<()> {
    let temporario = nome_do_temporario(destino)?;
    let gravado = (|| {
        // `create_new`: um temporário nunca é aberto por duas gravações.
        let mut f = OpenOptions::new().write(true).create_new(true).open(&temporario)?;
        f.write_all(conteudo)?;
        f.sync_all() // garante que está no disco antes da troca
    })();
    if let Err(e) = gravado.and_then(|_| renomear_com_tentativas(&temporario, destino)) {
        let _ = fs::remove_file(&temporario);
        return Err(e);
    }
    Ok(())
}

/// "Salvar uma cópia em…" (R8b): o trabalho inteiro, como seria gravado, num lugar que a pessoa escolheu na janela
/// "Salvar como" (quando o arquivo dele não está sendo salvo). Sem a extensão, ganha ".apud". Gravado como os
/// trabalhos: sem ficar pela metade. Devolve onde ficou.
pub fn gravar_copia_do_trabalho(destino: &Path, conteudo: &[u8]) -> Result<PathBuf, String> {
    if std::str::from_utf8(conteudo).is_err() {
        return Err("não consegui salvar a cópia: o que chegou não é texto válido".into());
    }
    let mut destino = destino.to_path_buf();
    if destino.extension().map_or(true, |x| !x.eq_ignore_ascii_case(EXTENSAO.trim_start_matches('.'))) {
        let mut nome = destino.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        nome.push_str(EXTENSAO);
        destino.set_file_name(nome);
    }
    gravar_atomico(&destino, conteudo).map_err(|e| format!("não consegui salvar a cópia: {}", traduzir(&e)))?;
    Ok(destino)
}

/// O temporário de uma gravação: na mesma pasta do arquivo, para a troca final ser instantânea, e começando com
/// ponto, para o painel não listá-lo. Cada gravação tem o seu (R0c-4, B-D4): com um nome só, duas gravações ao
/// mesmo tempo (dois Apuds abertos) escreviam no mesmo temporário, e uma podia pôr no lugar do arquivo o
/// temporário que a outra ainda estava escrevendo.
fn nome_do_temporario(destino: &Path) -> io::Result<PathBuf> {
    static CONTADOR: AtomicU64 = AtomicU64::new(0);
    let pasta = destino.parent().ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "pasta inválida"))?;
    let nome = destino.file_name().ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "nome inválido"))?;
    let vez = CONTADOR.fetch_add(1, Ordering::Relaxed);
    Ok(pasta.join(format!(".{}.{}-{vez}.salvando", nome.to_string_lossy(), std::process::id())))
}

/// Um arquivo do pacote que a interface manda ao exportar o Markdown (6d): o caminho
/// relativo ao .md e o conteúdo.
#[derive(Debug, PartialEq, Eq)]
pub struct ArquivoDoPacote<'a> {
    pub caminho: String,
    pub dados: &'a [u8],
}

/// Lê o pacote da interface: o número de arquivos e, para cada um, o tamanho do caminho,
/// o caminho (UTF-8), o tamanho dos dados e os dados (números de 4 bytes, little-endian).
/// O primeiro arquivo é o .md; o nome dele não vale (a pessoa escolhe o dele na janela).
pub fn ler_pacote(bytes: &[u8]) -> Result<Vec<ArquivoDoPacote<'_>>, String> {
    fn numero(bytes: &[u8], de: &mut usize) -> Result<usize, String> {
        let fim = de.checked_add(4).filter(|f| *f <= bytes.len()).ok_or("os arquivos do Markdown chegaram incompletos")?;
        let n = u32::from_le_bytes(bytes[*de..fim].try_into().map_err(|_| "os arquivos do Markdown chegaram incompletos")?);
        *de = fim;
        Ok(n as usize)
    }
    fn pedaco<'a>(bytes: &'a [u8], de: &mut usize, tamanho: usize) -> Result<&'a [u8], String> {
        let fim = de.checked_add(tamanho).filter(|f| *f <= bytes.len()).ok_or("os arquivos do Markdown chegaram incompletos")?;
        let p = &bytes[*de..fim];
        *de = fim;
        Ok(p)
    }
    let mut de = 0;
    let quantos = numero(bytes, &mut de)?;
    let mut arquivos = Vec::new();
    for _ in 0..quantos {
        let tamanho_do_caminho = numero(bytes, &mut de)?;
        let caminho = std::str::from_utf8(pedaco(bytes, &mut de, tamanho_do_caminho)?).map_err(|_| "o nome de um arquivo do Markdown não é texto válido")?.to_string();
        let tamanho_dos_dados = numero(bytes, &mut de)?;
        let dados = pedaco(bytes, &mut de, tamanho_dos_dados)?;
        arquivos.push(ArquivoDoPacote { caminho, dados });
    }
    if arquivos.is_empty() {
        return Err("o Markdown chegou sem arquivos".into());
    }
    Ok(arquivos)
}

/// O caminho relativo de um arquivo do pacote, só se ficar dentro da pasta do .md: sem
/// caminho absoluto, sem "." nem "..", sem o que o Windows não aceita num nome.
fn caminho_relativo_seguro(caminho: &str) -> Result<PathBuf, String> {
    let mut saida = PathBuf::new();
    for parte in caminho.split('/') {
        let ruim = parte.is_empty() || parte == "." || parte == ".." || parte.chars().any(|c| c.is_control() || "<>:\"\\|?*".contains(c)) || parte.ends_with('.') || parte.ends_with(' ');
        if ruim {
            return Err(format!("o caminho “{caminho}” não pode ser gravado"));
        }
        saida.push(parte);
    }
    Ok(saida)
}

/// Grava o pacote do Markdown: o primeiro arquivo (o .md) em `md`, e os outros ao lado dele,
/// nos caminhos relativos à pasta dele (as imagens, o .bib). Cada arquivo é gravado inteiro.
pub fn gravar_pacote_ao_lado(md: &Path, arquivos: &[ArquivoDoPacote<'_>]) -> io::Result<()> {
    let pasta = md.parent().ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "pasta inválida"))?;
    let (primeiro, outros) = arquivos.split_first().ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "nada para gravar"))?;
    // Confere todos os caminhos antes de gravar o primeiro: um pacote ruim não deixa nada pela metade.
    let destinos: Vec<PathBuf> = outros.iter().map(|a| caminho_relativo_seguro(&a.caminho).map(|c| pasta.join(c)).map_err(|e| io::Error::new(io::ErrorKind::InvalidInput, e))).collect::<io::Result<_>>()?;
    for (a, destino) in outros.iter().zip(&destinos) {
        if let Some(mae) = destino.parent() {
            fs::create_dir_all(mae)?;
        }
        gravar_atomico(destino, a.dados)?;
    }
    gravar_atomico(md, primeiro.dados)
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

/// Confere se é um nome de arquivo simples com a extensão pedida, sem pastas no meio. Pontos seguidos no meio ("Entre o
/// dito... e o silêncio") servem: sem barra, eles não sobem de pasta (R17a).
pub fn nome_valido_com(arquivo: &str, extensao: &str) -> Result<(), String> {
    let ok = arquivo.ends_with(extensao)
        && arquivo.len() > extensao.len()
        && !arquivo.starts_with('.')
        && !arquivo.contains(['/', '\\', ':']);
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

/// O nome sugerido na janela "Salvar como" sem < > : " / \\ | ? * nem caracteres de controle:
/// no Windows, "?" e "*" nessa janela viram filtro de busca e nada é gravado. Sem nome que
/// sobre (ou só a extensão), fica `sem_nome` (como "Trabalho sem título.pdf").
pub fn nome_sugerido(nome: &str, sem_nome: &str) -> String {
    let trocado: String = nome
        .chars()
        .map(|c| if c.is_control() || "<>:\"/\\|?*".contains(c) { ' ' } else { c })
        .collect();
    let junto = trocado.split_whitespace().collect::<Vec<_>>().join(" ");
    let limpo = junto.trim_matches(|c: char| c == '.' || c == ' ');
    let extensao = Path::new(sem_nome).extension().map(|e| e.to_string_lossy().into_owned()).unwrap_or_default();
    if limpo.is_empty() || limpo.eq_ignore_ascii_case(&extensao) {
        sem_nome.into()
    } else {
        limpo.to_string()
    }
}

/// Onde a janela "Salvar como" de uma exportação (PDF, Word, Markdown) começa (R0d-4): na pasta da última
/// exportação, se ela ainda existe; senão, na pasta dos trabalhos (`raiz`); sem nenhuma das duas, a janela escolhe.
pub fn pasta_da_janela_de_exportar(ultimo: Option<&Path>, raiz: Option<&Path>) -> Option<PathBuf> {
    let da_ultima = ultimo.and_then(Path::parent).filter(|p| p.is_dir()).map(Path::to_path_buf);
    da_ultima.or_else(|| raiz.map(Path::to_path_buf))
}

/// Onde a janela "Salvar como" de uma exportação começa quando o Apud lembra a pasta da última exportação deste trabalho
/// (R6g): ela, se ainda existe; senão, o que `pasta_da_janela_de_exportar` escolhe.
pub fn pasta_da_exportacao(lembrada: Option<&Path>, ultimo: Option<&Path>, raiz: Option<&Path>) -> Option<PathBuf> {
    lembrada.filter(|p| p.is_absolute() && p.is_dir()).map(Path::to_path_buf).or_else(|| pasta_da_janela_de_exportar(ultimo, raiz))
}

/// O que o Explorador mostra para um arquivo exportado (R6g): o arquivo, já escolhido; se ele não está mais lá (foi movido
/// ou apagado), a pasta dele; se nem a pasta existe, o motivo. O `bool` diz se é para escolher o arquivo na pasta.
pub fn onde_mostrar(caminho: &Path) -> Result<(PathBuf, bool), String> {
    if !caminho.is_absolute() {
        return Err("o caminho do arquivo não é de um lugar do computador".into());
    }
    if caminho.is_file() {
        return Ok((caminho.to_path_buf(), true));
    }
    if caminho.is_dir() {
        return Ok((caminho.to_path_buf(), false));
    }
    match caminho.parent().filter(|p| p.is_dir()) {
        Some(pasta) => Ok((pasta.to_path_buf(), false)),
        None => Err("o arquivo não está mais lá, e a pasta dele também não".into()),
    }
}

/// Mensagens de erro do sistema em português.
fn traduzir(e: &io::Error) -> String {
    match e.kind() {
        io::ErrorKind::NotFound => "o arquivo não foi encontrado".into(),
        // 32 (ERROR_SHARING_VIOLATION): o arquivo está aberto em outro programa, como o Word (R6g).
        _ if e.raw_os_error() == Some(32) => "o arquivo está aberto em outro programa, como o Word".into(),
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

    /// O pacote como a interface o monta (src/markdown/empacotar.ts).
    fn pacote(arquivos: &[(&str, &[u8])]) -> Vec<u8> {
        let mut saida = (arquivos.len() as u32).to_le_bytes().to_vec();
        for (caminho, dados) in arquivos {
            saida.extend((caminho.len() as u32).to_le_bytes());
            saida.extend(caminho.as_bytes());
            saida.extend((dados.len() as u32).to_le_bytes());
            saida.extend(*dados);
        }
        saida
    }

    #[test]
    fn a_escolha_de_a_partir_de_um_arquivo_le_o_texto_e_o_apoio_e_diz_o_motivo_do_que_nao_le() {
        let pasta = std::env::temp_dir().join(format!("apud-a-partir-de-{}", std::process::id()));
        let _ = fs::remove_dir_all(&pasta);
        fs::create_dir_all(&pasta).unwrap();
        fs::write(pasta.join("Trabalho.MD"), b"# Ola").unwrap();
        fs::write(pasta.join("figura.png"), [1, 2, 3]).unwrap();
        fs::write(pasta.join("planilha.xlsx"), [9]).unwrap();
        let extensoes: Vec<String> = ["md", "png", "docx"].iter().map(|e| e.to_string()).collect();
        let caminhos = vec![pasta.join("Trabalho.MD"), pasta.join("figura.png"), pasta.join("planilha.xlsx"), pasta.join("sumiu.docx")];
        let lidos = ler_arquivos_para_abrir(&caminhos, &extensoes).unwrap();
        assert_eq!(lidos.len(), 4);
        assert_eq!((lidos[0].nome.as_str(), lidos[0].estado, lidos[0].dados.as_slice()), ("Trabalho.MD", ESCOLHIDO_INTEIRO, &b"# Ola"[..]));
        assert_eq!((lidos[1].estado, lidos[1].dados.as_slice()), (ESCOLHIDO_INTEIRO, &[1u8, 2, 3][..]));
        assert_eq!(lidos[2].estado, ESCOLHIDO_SEM_ABRIR, "uma extensão que a interface não mandou");
        assert!(String::from_utf8_lossy(&lidos[2].dados).contains("planilha.xlsx"));
        assert_eq!(lidos[3].estado, ESCOLHIDO_SEM_ABRIR, "um arquivo que não existe");
        let demais: Vec<PathBuf> = (0..=ARQUIVOS_PARA_ABRIR_DE_UMA_VEZ).map(|i| pasta.join(format!("{i}.png"))).collect();
        assert!(ler_arquivos_para_abrir(&demais, &extensoes).unwrap_err().contains("até"));
        assert_eq!(ler_arquivos_para_abrir(&[], &extensoes).unwrap(), vec![]);
        let _ = fs::remove_dir_all(&pasta);
    }

    #[test]
    fn a_imagem_colada_so_e_lida_dentro_da_pasta_temporaria_e_se_for_imagem() {
        let raiz = std::env::temp_dir().join(format!("apud-imagem-colada-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let temporaria = raiz.join("Temp");
        let clip = temporaria.join("msohtmlclip1").join("01");
        fs::create_dir_all(&clip).unwrap();
        fs::write(clip.join("clip_image002.png"), [0x89, b'P', b'N', b'G']).unwrap();
        fs::write(clip.join("clip_image003.emz"), [1, 2]).unwrap();
        fs::write(raiz.join("segredo.png"), [7]).unwrap();
        assert_eq!(ler_imagem_colada(&clip.join("clip_image002.png"), &temporaria).unwrap(), vec![0x89, b'P', b'N', b'G']);
        assert!(ler_imagem_colada(&clip.join("clip_image003.emz"), &temporaria).unwrap_err().contains("não é uma imagem"));
        assert!(ler_imagem_colada(&raiz.join("segredo.png"), &temporaria).unwrap_err().contains("pasta temporária"));
        // Subir de pasta com ".." não sai da pasta temporária.
        assert!(ler_imagem_colada(&clip.join("..").join("..").join("..").join("segredo.png"), &temporaria).unwrap_err().contains("pasta temporária"));
        assert!(ler_imagem_colada(&clip.join("nao-existe.png"), &temporaria).is_err());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn o_pacote_do_markdown_volta_como_foi_mandado_e_o_incompleto_e_recusado() {
        let bytes = pacote(&[("Trabalho.md", b"# Ola"), ("Trabalho-imagens/figura-1.png", &[1, 2, 3]), ("Trabalho.bib", "@book{a}".as_bytes())]);
        let lidos = ler_pacote(&bytes).unwrap();
        assert_eq!(lidos.len(), 3);
        assert_eq!(lidos[1], ArquivoDoPacote { caminho: "Trabalho-imagens/figura-1.png".into(), dados: &[1, 2, 3] });
        assert!(ler_pacote(&bytes[..bytes.len() - 1]).is_err(), "faltou um byte dos dados");
        assert!(ler_pacote(&[]).is_err());
        assert!(ler_pacote(&pacote(&[])).is_err(), "sem arquivos");
    }

    #[test]
    fn o_pacote_grava_o_md_onde_a_pessoa_escolheu_e_o_resto_ao_lado_dele() {
        let pasta = std::env::temp_dir().join(format!("apud-pacote-{}", std::process::id()));
        let _ = fs::remove_dir_all(&pasta);
        fs::create_dir_all(&pasta).unwrap();
        let bytes = pacote(&[("Trabalho.md", b"texto"), ("Trabalho-imagens/figura-1.png", &[9, 9]), ("Trabalho.bib", b"@book{a}")]);
        let md = pasta.join("Outro nome.md");
        gravar_pacote_ao_lado(&md, &ler_pacote(&bytes).unwrap()).unwrap();
        assert_eq!(fs::read(&md).unwrap(), b"texto");
        assert_eq!(fs::read(pasta.join("Trabalho-imagens").join("figura-1.png")).unwrap(), vec![9, 9]);
        assert_eq!(fs::read(pasta.join("Trabalho.bib")).unwrap(), b"@book{a}");
        fs::remove_dir_all(&pasta).unwrap();
    }

    #[test]
    fn o_pacote_nao_grava_fora_da_pasta_do_md_nem_deixa_nada_pela_metade() {
        let pasta = std::env::temp_dir().join(format!("apud-pacote-ruim-{}", std::process::id()));
        let _ = fs::remove_dir_all(&pasta);
        fs::create_dir_all(&pasta).unwrap();
        for ruim in ["../fora.txt", "/abs.txt", "a//b.txt", "C:/x.txt", "a\\b.txt", "./a.txt", "a/b.", "sem?.txt"] {
            let bytes = pacote(&[("Trabalho.md", b"texto"), (ruim, b"x")]);
            let md = pasta.join("Trabalho.md");
            assert!(gravar_pacote_ao_lado(&md, &ler_pacote(&bytes).unwrap()).is_err(), "{ruim} devia ser recusado");
            assert!(!md.exists(), "o .md não pode ficar para trás ({ruim})");
        }
        assert!(!pasta.parent().unwrap().join("fora.txt").exists());
        fs::remove_dir_all(&pasta).unwrap();
    }

    #[test]
    fn o_nome_sugerido_tira_o_que_o_windows_nao_aceita_e_fica_com_o_padrao_se_nada_sobra() {
        assert_eq!(nome_sugerido("O que é? Um *estudo*.pdf", "Trabalho sem título.pdf"), "O que é Um estudo .pdf");
        assert_eq!(nome_sugerido("Relato: a/b.docx", "Trabalho sem título.docx"), "Relato a b.docx");
        assert_eq!(nome_sugerido(" .pdf", "Trabalho sem título.pdf"), "Trabalho sem título.pdf");
        assert_eq!(nome_sugerido("docx", "Trabalho sem título.docx"), "Trabalho sem título.docx");
        assert_eq!(nome_sugerido("???", "Trabalho sem título.docx"), "Trabalho sem título.docx");
    }

    fn pasta_de_teste(nome: &str) -> Pasta {
        let raiz = std::env::temp_dir().join(format!("apud-teste-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        Pasta::abrir(raiz).unwrap()
    }

    #[test]
    fn a_biblioteca_comeca_vazia_e_e_gravada_inteira_sem_aparecer_na_lista() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-biblioteca-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let trabalhos = Pasta::abrir(&raiz).unwrap();
        let caminho = raiz.join(ARQUIVO_DA_BIBLIOTECA);
        assert_eq!(ler_biblioteca(&caminho).unwrap(), None, "sem o arquivo, a biblioteca começa vazia");
        salvar_biblioteca(&caminho, "{\"formato\":\"apud-biblioteca\"}").unwrap();
        salvar_biblioteca(&caminho, "{\"formato\":\"apud-biblioteca\",\"versao\":1}").unwrap();
        assert_eq!(ler_biblioteca(&caminho).unwrap().as_deref(), Some("{\"formato\":\"apud-biblioteca\",\"versao\":1}"));
        // Não sobra temporário, e a biblioteca não é um trabalho.
        assert_eq!(fs::read_dir(&raiz).unwrap().count(), 1);
        assert!(trabalhos.listar().unwrap().is_empty());
        assert!(trabalhos.ler(ARQUIVO_DA_BIBLIOTECA).is_err());
        fs::write(&caminho, [0xff, 0xfe, 0x00]).unwrap();
        assert!(ler_biblioteca(&caminho).unwrap_err().contains("não é texto"));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn ler_modelo_de_fora_confere_a_extensao_o_tamanho_e_o_texto() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-de-fora-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        let bom = raiz.join("Revista X.APUDMODELO");
        fs::write(&bom, "{\"formato\":\"apud-modelo\"}").unwrap();
        assert_eq!(ler_modelo_de_fora(&bom).unwrap(), "{\"formato\":\"apud-modelo\"}");
        let errado = raiz.join("nota.txt");
        fs::write(&errado, "oi").unwrap();
        assert!(ler_modelo_de_fora(&errado).unwrap_err().contains("não é um arquivo de modelo do Apud"));
        let binario = raiz.join("estragado.apudmodelo");
        fs::write(&binario, [0xff, 0xfe, 0x00, 0xc3]).unwrap();
        assert!(ler_modelo_de_fora(&binario).unwrap_err().contains("não é texto"));
        assert!(ler_modelo_de_fora(&raiz.join("some.apudmodelo")).unwrap_err().contains("não consegui abrir"));
        let _ = fs::remove_dir_all(&raiz);
    }

    /// As extensões que a interface manda (a lista dos formatos mora no TypeScript, src/trazer/arquivo.ts).
    fn extensoes_das_obras() -> Vec<String> {
        extensoes_da_lista("json,csl,bib,ris")
    }

    #[test]
    fn as_extensoes_que_chegam_da_interface_sao_limpas() {
        assert_eq!(extensoes_da_lista("json,csl, .BIB ,ris"), vec!["json", "csl", "bib", "ris"]);
        // Repetida, vazia, com ponto no meio ou com símbolo: fora (a extensão vira filtro da janela e nome de arquivo).
        assert_eq!(extensoes_da_lista("bib,,BIB,a.b,*,../x,ris"), vec!["bib", "ris"]);
        assert!(extensoes_da_lista("").is_empty());
        assert_eq!(extensoes_validas(&["Json".to_string(), ".csl".to_string()]), vec!["json", "csl"]);
        // Um número razoável de extensões: o resto é ignorado.
        let muitas = (0..40).map(|i| format!("x{i}")).collect::<Vec<_>>();
        assert_eq!(extensoes_validas(&muitas).len(), 16);
    }

    #[test]
    fn ler_obras_de_fora_so_aceita_as_extensoes_que_a_interface_mandou() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-de-extensoes-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        let bib = raiz.join("refs.bib");
        fs::write(&bib, "@book{a}").unwrap();
        assert!(ler_obras_de_fora(&bib, &extensoes_da_lista("json,ris")).unwrap_err().contains("(.json ou .ris)"));
        assert_eq!(ler_obras_de_fora(&bib, &extensoes_da_lista("json,bib")).unwrap(), "@book{a}");
        // Sem nenhuma extensão, nada é aceito.
        assert!(ler_obras_de_fora(&bib, &[]).is_err());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn ler_escolha_de_obras_aceita_um_arquivo_de_obras_ou_varios_pdfs_mas_nao_os_dois() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-de-pdfs-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        let obras = raiz.join("refs.bib");
        fs::write(&obras, "@book{a}").unwrap();
        let a = raiz.join("a.PDF");
        let b = raiz.join("b.pdf");
        fs::write(&a, b"%PDF-1.4 a").unwrap();
        fs::write(&b, b"%PDF-1.4 bb").unwrap();

        // Um arquivo de obras: o texto, como sempre.
        let r = ler_escolha_de_obras(&[obras.clone()], &extensoes_das_obras()).unwrap();
        assert_eq!(r, vec![ArquivoEscolhido { nome: "refs.bib".into(), estado: ESCOLHIDO_INTEIRO, dados: b"@book{a}".to_vec() }]);
        // Vários PDFs: os bytes de cada um, na ordem.
        let r = ler_escolha_de_obras(&[a.clone(), b.clone()], &extensoes_das_obras()).unwrap();
        assert_eq!(r.iter().map(|x| (x.nome.as_str(), x.estado)).collect::<Vec<_>>(), vec![("a.PDF", 0), ("b.pdf", 0)]);
        assert_eq!(r[1].dados, b"%PDF-1.4 bb");
        // Os dois juntos, ou dois arquivos de obras: recusado, com o motivo.
        assert!(ler_escolha_de_obras(&[obras.clone(), a.clone()], &extensoes_das_obras()).unwrap_err().contains("só PDFs"));
        assert!(ler_escolha_de_obras(&[obras.clone(), obras.clone()], &extensoes_das_obras()).unwrap_err().contains("de cada vez"));
        // Um PDF que não existe não derruba os outros: vem o motivo no lugar dos bytes.
        let r = ler_escolha_de_obras(&[a.clone(), raiz.join("some.pdf")], &extensoes_das_obras()).unwrap();
        assert_eq!(r[0].estado, ESCOLHIDO_INTEIRO);
        assert_eq!(r[1].estado, ESCOLHIDO_SEM_ABRIR);
        assert!(String::from_utf8(r[1].dados.clone()).unwrap().contains("não consegui abrir"));
        // Mais PDFs que o limite: recusado.
        let muitos: Vec<PathBuf> = (0..=PDFS_DE_UMA_VEZ).map(|_| a.clone()).collect();
        assert!(ler_escolha_de_obras(&muitos, &extensoes_das_obras()).unwrap_err().contains("até 20 PDFs"));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn empacotar_escolha_tem_o_formato_que_a_interface_desempacota() {
        assert_eq!(empacotar_escolha(&[]), Vec::<u8>::new());
        let bloco = empacotar_escolha(&[ArquivoEscolhido { nome: "ç.pdf".into(), estado: ESCOLHIDO_GRANDE_DEMAIS, dados: vec![7, 8, 9] }]);
        // 1 arquivo; nome de 6 bytes ("ç" tem 2); estado 1; 3 bytes de dados. O mesmo bloco está em src/trazer/arquivos-soltos.test.ts.
        assert_eq!(bloco, vec![1, 0, 0, 0, 6, 0, 0, 0, 0xc3, 0xa7, b'.', b'p', b'd', b'f', 1, 3, 0, 0, 0, 7, 8, 9]);
    }

    #[test]
    fn ler_obras_de_fora_confere_a_extensao_o_tamanho_e_o_texto() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-de-obras-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        for nome in ["Zotero.JSON", "refs.bib", "base.ris", "estilo.csl"] {
            let bom = raiz.join(nome);
            fs::write(&bom, "[]").unwrap();
            assert_eq!(ler_obras_de_fora(&bom, &extensoes_das_obras()).unwrap(), "[]", "{nome}");
        }
        let com_marca = raiz.join("marca.json");
        fs::write(&com_marca, [&[0xef, 0xbb, 0xbf][..], b"[]"].concat()).unwrap();
        assert_eq!(ler_obras_de_fora(&com_marca, &extensoes_das_obras()).unwrap(), "[]");
        let errado = raiz.join("trabalho.apud");
        fs::write(&errado, "oi").unwrap();
        assert!(ler_obras_de_fora(&errado, &extensoes_das_obras()).unwrap_err().contains("não é um arquivo de obras"));
        let binario = raiz.join("estragado.bib");
        fs::write(&binario, [0xff, 0xfe, 0x00, 0xc3]).unwrap();
        assert!(ler_obras_de_fora(&binario, &extensoes_das_obras()).unwrap_err().contains("não é texto"));
        assert!(ler_obras_de_fora(&raiz.join("some.ris"), &extensoes_das_obras()).unwrap_err().contains("não consegui abrir"));
        let _ = fs::remove_dir_all(&raiz);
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
    fn os_esqueletos_salvos_ficam_na_pasta_dos_modelos_sem_aparecer_nem_sair() {
        // R3g-4: o Apud deixa de ler os esqueletos que a pessoa salvou (.apudesqueleto, da 16d), mas não os apaga:
        // eles ficam na pasta dos modelos, e a pasta dos modelos não os mostra, não os lê e não os apaga.
        let raiz = std::env::temp_dir().join(format!("apud-teste-esqueletos-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let modelos = Pasta::abrir_modelos(raiz.join("Modelos")).unwrap();
        fs::write(raiz.join("Modelos").join("Meu artigo.apudesqueleto"), "e").unwrap();
        assert_eq!(modelos.criar("Meu artigo", "m").unwrap(), "Meu artigo.apudmodelo");
        assert_eq!(modelos.listar().unwrap().len(), 1);
        assert!(modelos.ler("Meu artigo.apudesqueleto").is_err());
        assert!(modelos.apagar("Meu artigo.apudesqueleto").is_err());
        assert_eq!(fs::read_to_string(raiz.join("Modelos").join("Meu artigo.apudesqueleto")).unwrap(), "e");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn as_pastas_guardam_trabalhos_e_a_dos_modelos_fica_de_fora() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-pastas-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let p = Pasta::abrir(&raiz).unwrap();
        let modelos = Pasta::abrir_modelos(raiz.join("Modelos")).unwrap();
        modelos.criar("Revista", "m").unwrap();
        assert_eq!(p.criar_pasta("Faculdade").unwrap(), "Faculdade");
        assert_eq!(p.criar_pasta("Faculdade").unwrap(), "Faculdade (2)");
        assert_eq!(p.criar_pasta("a/b: c").unwrap(), "a b c");
        // A pasta dos modelos não é pasta de trabalhos, nem de nome igual, nem escondida.
        assert!(p.criar_pasta("Modelos").unwrap_err().contains("pasta dos modelos"));
        assert!(p.criar_pasta("modelos").is_err());
        fs::create_dir(raiz.join(".git")).unwrap();
        assert_eq!(p.pastas().unwrap(), vec!["a b c", "Faculdade", "Faculdade (2)"]);
        assert!(p.ler("Modelos/Revista.apudmodelo").is_err());
        assert!(p.criar_em(Some("Modelos"), "X", "x").is_err());

        let a = p.criar_em(Some("Faculdade"), "Relato", "um").unwrap();
        assert_eq!(a, "Faculdade/Relato.apud");
        assert_eq!(p.criar_em(Some("Faculdade"), "Relato", "dois").unwrap(), "Faculdade/Relato (2).apud");
        assert_eq!(p.criar("Relato", "fora").unwrap(), "Relato.apud");
        assert_eq!(p.ler(&a).unwrap(), "um");
        p.salvar(&a, "um!").unwrap();
        assert_eq!(p.ler(&a).unwrap(), "um!");
        // A lista traz os de fora e os das pastas, sem o modelo e sem sobrar temporário.
        let mut nomes: Vec<_> = p.listar().unwrap().into_iter().map(|x| x.arquivo).collect();
        nomes.sort();
        assert_eq!(nomes, vec!["Faculdade/Relato (2).apud", "Faculdade/Relato.apud", "Relato.apud"]);
        assert_eq!(fs::read_dir(raiz.join("Faculdade")).unwrap().count(), 2);
        // Renomear mantém a pasta.
        assert_eq!(p.renomear(&a, "Artigo").unwrap(), "Faculdade/Artigo.apud");
        assert_eq!(p.renomear("Faculdade/Artigo.apud", "Relato").unwrap(), "Faculdade/Relato.apud");
        // O nome livre é o atual: fica como está, na mesma pasta.
        assert_eq!(p.renomear("Faculdade/Relato (2).apud", "Relato").unwrap(), "Faculdade/Relato (2).apud");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn mover_leva_o_trabalho_sem_passar_por_cima_de_outro() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-mover-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let p = Pasta::abrir(&raiz).unwrap();
        p.criar_pasta("Revistas").unwrap();
        let fora = p.criar("Artigo", "fora").unwrap();
        let dentro = p.criar_em(Some("Revistas"), "Artigo", "dentro").unwrap();
        assert_eq!(dentro, "Revistas/Artigo.apud");
        // Mesmo nome na pasta de destino: o que chega ganha "(2)".
        assert_eq!(p.mover(&fora, Some("Revistas")).unwrap(), "Revistas/Artigo (2).apud");
        assert_eq!(p.ler("Revistas/Artigo.apud").unwrap(), "dentro");
        assert_eq!(p.ler("Revistas/Artigo (2).apud").unwrap(), "fora");
        assert!(p.ler("Artigo.apud").is_err());
        // De volta para fora de todas; mover para onde já está não muda nada.
        assert_eq!(p.mover("Revistas/Artigo (2).apud", None).unwrap(), "Artigo (2).apud");
        assert_eq!(p.mover("Artigo (2).apud", None).unwrap(), "Artigo (2).apud");
        assert_eq!(p.mover("Revistas/Artigo.apud", Some("Revistas")).unwrap(), "Revistas/Artigo.apud");
        // Pasta que não existe, arquivo que sumiu e a pasta dos modelos são recusados.
        assert!(p.mover("Artigo (2).apud", Some("Nada")).unwrap_err().contains("não existe"));
        assert!(p.mover("Artigo (2).apud", Some("Modelos")).is_err());
        assert!(p.mover("Artigo (2).apud", Some("../fora")).is_err());
        assert!(p.mover("Sumiu.apud", Some("Revistas")).unwrap_err().contains("não está mais"));
        assert_eq!(p.ler("Artigo (2).apud").unwrap(), "fora");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn renomear_e_apagar_pasta() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-pasta2-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let p = Pasta::abrir(&raiz).unwrap();
        p.criar_pasta("Rascunhos").unwrap();
        p.criar_pasta("Revistas").unwrap();
        let a = p.criar_em(Some("Rascunhos"), "Ideia", "x").unwrap();
        assert_eq!(p.renomear_pasta("Rascunhos", "Ideias").unwrap(), "Ideias");
        assert_eq!(p.ler("Ideias/Ideia.apud").unwrap(), "x");
        assert!(p.ler(&a).is_err());
        assert_eq!(p.renomear_pasta("Ideias", "Revistas").unwrap(), "Revistas (2)");
        assert_eq!(p.renomear_pasta("Revistas (2)", "Ideias").unwrap(), "Ideias");
        assert_eq!(p.renomear_pasta("Ideias", "Ideias").unwrap(), "Ideias");
        assert!(p.renomear_pasta("Ideias", "Modelos").is_err());
        assert!(p.renomear_pasta("Nada", "X").unwrap_err().contains("não está mais"));
        // Só apaga pasta vazia: com trabalho dentro, recusa e nada se perde.
        assert!(p.apagar_pasta("Ideias").unwrap_err().contains("ainda tem arquivos"));
        assert_eq!(p.ler("Ideias/Ideia.apud").unwrap(), "x");
        p.mover("Ideias/Ideia.apud", None).unwrap();
        p.apagar_pasta("Ideias").unwrap();
        assert!(!raiz.join("Ideias").exists());
        assert!(p.apagar_pasta("Ideias").unwrap_err().contains("não está mais"));
        assert!(p.apagar_pasta("Modelos").is_err());
        assert!(p.apagar_pasta("..").is_err());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_pasta_dos_modelos_nao_tem_pastas() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-modelos-sem-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let m = Pasta::abrir_modelos(&raiz).unwrap();
        assert!(m.criar_pasta("X").is_err());
        assert!(m.criar_em(Some("X"), "Y", "y").is_err());
        assert!(m.ler("X/Y.apudmodelo").is_err());
        assert!(m.pastas().unwrap().is_empty());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn pasta_que_sumiu_nao_derruba_a_lista() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-pasta3-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let p = Pasta::abrir(&raiz).unwrap();
        p.criar_pasta("Boa").unwrap();
        p.criar_em(Some("Boa"), "A", "a").unwrap();
        p.criar("B", "b").unwrap();
        assert_eq!(p.listar().unwrap().len(), 2);
        let _ = fs::remove_dir_all(&raiz);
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
    fn um_trabalho_toma_o_nome_de_outro_sem_gravar_por_cima_e_volta() {
        // R14d, "Substituir": o outro sai do nome primeiro, este o toma, e o outro vai inteiro para a Lixeira. O "Desfazer" faz
        // o caminho de volta. Os textos nunca mudam, nem o de um arquivo que o programa não abre ou é só de leitura.
        let p = pasta_de_teste("substituir");
        p.criar("TCC", "estragado {").unwrap();
        p.criar("Outro", "b").unwrap();
        let do_outro = p.raiz().join("TCC.apud");
        let mut permissoes = fs::metadata(&do_outro).unwrap().permissions();
        permissoes.set_readonly(true);
        fs::set_permissions(&do_outro, permissoes).unwrap();
        // Com o nome ainda ocupado, este não passa por cima.
        assert_eq!(p.renomear("Outro.apud", "TCC").unwrap(), "TCC (2).apud");
        assert_eq!(p.renomear("TCC (2).apud", "Outro").unwrap(), "Outro.apud");
        assert_eq!(p.renomear("TCC.apud", "TCC (2)").unwrap(), "TCC (2).apud");
        assert_eq!(p.renomear("Outro.apud", "TCC").unwrap(), "TCC.apud");
        assert_eq!((p.ler("TCC.apud").unwrap(), p.ler("TCC (2).apud").unwrap()), ("b".to_string(), "estragado {".to_string()));
        // O "Desfazer".
        assert_eq!(p.renomear("TCC.apud", "Outro").unwrap(), "Outro.apud");
        assert_eq!(p.renomear("TCC (2).apud", "TCC").unwrap(), "TCC.apud");
        assert_eq!((p.ler("TCC.apud").unwrap(), p.ler("Outro.apud").unwrap()), ("estragado {".to_string(), "b".to_string()));
        assert_eq!(fs::read_dir(p.raiz()).unwrap().count(), 2);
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
    fn salvar_arquivo_somente_leitura_diz_o_motivo_e_nao_grava() {
        // R8b, linha 49: no Windows, trocar um arquivo "Somente leitura" pelo temporário falha com "acesso negado", e o
        // aviso dizia só "o Windows não deu permissão". O Apud olha antes e diz o motivo, nos dois sistemas.
        let p = pasta_de_teste("somente-leitura");
        let a = p.criar("Artigo", "x").unwrap();
        let caminho = p.raiz().join(&a);
        let mut permissoes = fs::metadata(&caminho).unwrap().permissions();
        permissoes.set_readonly(true);
        fs::set_permissions(&caminho, permissoes.clone()).unwrap();
        let erro = p.salvar(&a, "y").unwrap_err();
        assert!(erro.contains("Somente leitura"), "{erro}");
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "x");
        #[allow(clippy::permissions_set_readonly_false)]
        permissoes.set_readonly(false);
        fs::set_permissions(&caminho, permissoes).unwrap();
        p.salvar(&a, "y").unwrap();
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "y");
    }

    #[test]
    fn a_copia_em_outro_lugar_ganha_a_extensao_e_nao_aceita_o_que_nao_e_texto() {
        // R8b: "Salvar uma cópia em…" do aviso de que o trabalho não está sendo salvo.
        let pasta = std::env::temp_dir().join(format!("apud-copia-em-{}", std::process::id()));
        let _ = fs::remove_dir_all(&pasta);
        fs::create_dir_all(&pasta).unwrap();
        let onde = gravar_copia_do_trabalho(&pasta.join("Relato"), "{ \"nome\": \"Relato — ç\" }".as_bytes()).unwrap();
        assert_eq!(onde, pasta.join("Relato.apud"));
        assert_eq!(fs::read_to_string(&onde).unwrap(), "{ \"nome\": \"Relato — ç\" }");
        assert_eq!(gravar_copia_do_trabalho(&pasta.join("Outro.APUD"), b"z").unwrap(), pasta.join("Outro.APUD"));
        assert!(gravar_copia_do_trabalho(&pasta.join("Ruim.apud"), &[b'{', 0xff]).unwrap_err().contains("não é texto"));
        assert!(!pasta.join("Ruim.apud").exists());
        assert!(gravar_copia_do_trabalho(&pasta.join("sumiu").join("X.apud"), b"z").is_err());
        let _ = fs::remove_dir_all(&pasta);
    }

    #[test]
    fn recusa_caminhos_fora_da_pasta() {
        let p = pasta_de_teste("caminhos");
        for ruim in ["../fora.apud", "a/b.apud", "a\\b.apud", "C:x.apud", ".escondido.apud", "texto.txt", ".apud"] {
            assert!(p.ler(ruim).is_err(), "{ruim} deveria ser recusado");
            assert!(p.salvar(ruim, "x").is_err());
        }
    }

    // R17a: os três pontos no meio do nome. O arquivo era criado, sumia da lista e não aceitava mais nenhuma gravação.
    #[test]
    fn um_nome_com_pontos_seguidos_no_meio_e_um_trabalho_como_outro() {
        let p = pasta_de_teste("pontos");
        let a = p.criar("Entre o dito... e o silêncio", "a").unwrap();
        assert_eq!(a, "Entre o dito... e o silêncio.apud");
        assert_eq!(p.listar().unwrap().len(), 1);
        p.salvar(&a, "b").unwrap();
        assert_eq!(p.ler(&a).unwrap(), "b");
        let pasta = p.criar_pasta("Mestrado... enfim").unwrap();
        assert_eq!(p.pastas().unwrap(), vec![pasta.clone()]);
        let la = p.mover(&a, Some(&pasta)).unwrap();
        assert_eq!(p.ler(&la).unwrap(), "b");
        let outro = p.renomear(&la, "E... agora").unwrap();
        assert_eq!(p.mover(&outro, None).unwrap(), "E... agora.apud");
        // Subir de pasta continua recusado, com qualquer barra.
        for ruim in ["../E... agora.apud", "..\\x.apud", "../../x.apud", "..", "...apud", "Mestrado... enfim/../x.apud"] {
            assert!(p.ler(ruim).is_err(), "{ruim} deveria ser recusado");
        }
        for ruim in ["..", "...", ".", "a/..", "x.."] {
            assert!(p.apagar_pasta(ruim).unwrap_err().contains("não aceito"), "{ruim} deveria ser recusado");
        }
    }

    // R17a: o OneDrive traz o trabalho mudado em outro computador com ele aberto aqui. O salvamento gravava por cima, sem aviso.
    #[test]
    fn um_trabalho_que_mudou_por_fora_ganha_uma_copia_antes_de_ser_salvo() {
        let p = pasta_de_teste("por-fora");
        p.criar_pasta("TCC").unwrap();
        let a = p.criar_em(Some("TCC"), "Relato", "aberto").unwrap();
        assert_eq!(p.ler_para_abrir(&a).unwrap(), "aberto");
        let disco = p.raiz().join("TCC").join("Relato.apud");
        assert_eq!(p.salvar(&a, "aqui 1").unwrap(), None);
        fs::write(&disco, "do outro computador").unwrap();
        // Ler por outro motivo (a lista relê o que mudou) não faz a mudança de fora passar por conhecida.
        assert_eq!(p.ler(&a).unwrap(), "do outro computador");
        let copia = p.salvar(&a, "aqui 2").unwrap().expect("a versão de fora ganha uma cópia");
        assert_eq!(copia, Path::new(PASTA_DAS_COPIAS_ANTIGA).join("TCC").join("Relato (mudado por fora).apud").display().to_string());
        assert_eq!(fs::read_to_string(p.raiz().join(&copia)).unwrap(), "do outro computador");
        assert_eq!(p.ler(&a).unwrap(), "aqui 2");
        assert_eq!(p.salvar(&a, "aqui 3").unwrap(), None, "uma vez por mudança de fora");
        // O nome novo e a pasta nova levam o que se sabe do arquivo.
        let b = p.mover(&p.renomear(&a, "Outro").unwrap(), None).unwrap();
        assert_eq!(p.salvar(&b, "aqui 4").unwrap(), None);
        fs::write(p.raiz().join(&b), "de fora 2").unwrap();
        assert!(p.salvar(&b, "aqui 5").unwrap().is_some());
        // O mesmo texto com outra data (o OneDrive mexe nela), ou o que já é igual ao que se grava: nada a guardar.
        fs::write(p.raiz().join(&b), "aqui 5").unwrap();
        assert_eq!(p.salvar(&b, "aqui 6").unwrap(), None);
        fs::write(p.raiz().join(&b), "aqui 7").unwrap();
        assert_eq!(p.salvar(&b, "aqui 7").unwrap(), None);
        // A pasta dos trabalhos trocada com o trabalho aberto.
        let nova = Pasta::abrir(p.raiz()).unwrap().com_os_conhecidos_de(&p);
        fs::write(p.raiz().join(&b), "de fora 3").unwrap();
        assert!(nova.salvar(&b, "aqui 8").unwrap().is_some());
    }

    #[test]
    fn sem_a_copia_do_que_mudou_por_fora_nada_e_gravado() {
        let p = pasta_de_teste("por-fora-sem-copia");
        let a = p.criar("Relato", "aberto").unwrap();
        fs::write(p.raiz().join(&a), "de fora").unwrap();
        fs::write(p.raiz().join(PASTA_DAS_COPIAS_ANTIGA), "um arquivo no lugar da pasta").unwrap();
        assert!(p.salvar(&a, "aqui").unwrap_err().contains("mudou fora do programa"));
        assert_eq!(p.ler(&a).unwrap(), "de fora");
    }

    #[test]
    fn a_biblioteca_que_mudou_por_fora_nao_e_gravada_por_cima() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-biblioteca-fora-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(&raiz).unwrap();
        let (caminho, copias) = (raiz.join(ARQUIVO_DA_BIBLIOTECA), raiz.join("Cópias"));
        let salvar = |b: &ArquivoDaBiblioteca, t: &str| b.salvar(t, &copias, "2026-12-24");
        let b = ArquivoDaBiblioteca::em(&caminho);
        assert_eq!(b.ler().unwrap(), None);
        assert_eq!(salvar(&b, "uma obra").unwrap(), None);
        assert_eq!(salvar(&b, "duas obras").unwrap(), None);
        fs::write(&caminho, "a do outro computador").unwrap();
        assert_eq!(salvar(&b, "três obras").unwrap().as_deref(), Some("a do outro computador"));
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "a do outro computador", "nada é gravado antes de juntar");
        let mut nas_copias: Vec<String> = fs::read_dir(&copias).unwrap().map(|e| fs::read_to_string(e.unwrap().path()).unwrap()).collect();
        nas_copias.sort();
        assert_eq!(nas_copias, ["a do outro computador", "três obras"], "a de fora e a daqui");
        assert_eq!(salvar(&b, "as duas juntas").unwrap(), None);
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "as duas juntas");
        // Apareceu depois de o programa abrir sem nenhuma.
        let outro = ArquivoDaBiblioteca::em(&caminho);
        assert!(salvar(&outro, "x").unwrap().is_some());
        // Estragada: conhecida ao ler, e refazer grava por cima.
        fs::write(&caminho, [0xff, 0xfe]).unwrap();
        assert!(b.ler().is_err());
        assert_eq!(salvar(&b, "refeita").unwrap(), None);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn o_que_nao_abriu_e_tentado_de_novo_no_proximo_pedido() {
        let u: UmaVezAberto<Result<u8, &str>> = UmaVezAberto::default();
        let abrir = |r| *u.ou_abrir(|| r, |a| a.is_ok());
        assert_eq!(abrir(Err("o disco não estava lá")), Err("o disco não estava lá"));
        assert_eq!(abrir(Ok(1)), Ok(1));
        assert_eq!(abrir(Ok(2)), Ok(1), "aberto uma vez, vale o mesmo");
        u.trocar(Ok(3));
        assert_eq!(abrir(Ok(4)), Ok(3));
    }

    #[test]
    fn um_arquivo_novo_que_nao_foi_ate_o_fim_nao_fica_na_pasta() {
        let p = pasta_de_teste("pela-metade");
        let meio = p.raiz().join("Meio.apud");
        fs::write(&meio, "me").unwrap();
        assert!(tirar_se_falhou(Err(io::Error::from_raw_os_error(28)), &meio).is_err());
        assert!(!meio.exists());
        fs::write(&meio, "inteiro").unwrap();
        tirar_se_falhou(Ok(()), &meio).unwrap();
        assert!(meio.exists());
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
    fn a_biblioteca_estragada_e_guardada_com_outro_nome_sem_passar_por_cima_de_nada() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-estragada-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let trabalhos = Pasta::abrir(&raiz).unwrap();
        let caminho = raiz.join(ARQUIVO_DA_BIBLIOTECA);
        assert!(guardar_biblioteca_estragada(&caminho).is_err(), "sem o arquivo, não há o que guardar");
        fs::write(&caminho, b"{ pela metade").unwrap();
        let primeira = guardar_biblioteca_estragada(&caminho).unwrap();
        assert_eq!(primeira, "Biblioteca (estragada).apudbiblioteca");
        assert_eq!(fs::read(raiz.join(&primeira)).unwrap(), b"{ pela metade");
        // O arquivo de antes fica onde está, e uma segunda cópia ganha outro nome (a primeira não é tocada).
        fs::write(&caminho, b"outra coisa").unwrap();
        let segunda = guardar_biblioteca_estragada(&caminho).unwrap();
        assert_eq!(segunda, "Biblioteca (estragada 2).apudbiblioteca");
        assert_eq!(fs::read(raiz.join(&primeira)).unwrap(), b"{ pela metade");
        assert_eq!(fs::read(raiz.join(&segunda)).unwrap(), b"outra coisa");
        assert_eq!(fs::read(&caminho).unwrap(), b"outra coisa");
        // As cópias não aparecem como trabalho.
        assert!(trabalhos.listar().unwrap().is_empty());
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn duas_gravacoes_ao_mesmo_tempo_nunca_deixam_o_arquivo_pela_metade() {
        // R0c-4 (B-D4): dois Apuds abertos gravam o mesmo arquivo. Cada gravação tem o próprio temporário: nenhuma
        // apaga o temporário da outra no meio, e quem lê o arquivo acha sempre um texto inteiro.
        use std::sync::atomic::{AtomicBool, Ordering};
        use std::sync::Arc;
        let p = pasta_de_teste("paralelo");
        let destino = p.raiz().join("trabalho.apud");
        let tamanho = 400_000;
        gravar_atomico(&destino, &vec![b'a'; tamanho]).unwrap();
        let parar = Arc::new(AtomicBool::new(false));
        let leitor = {
            let (destino, parar) = (destino.clone(), parar.clone());
            std::thread::spawn(move || {
                let mut pela_metade = 0;
                while !parar.load(Ordering::Relaxed) {
                    if let Ok(lido) = fs::read(&destino) {
                        if lido.len() != tamanho || lido.iter().any(|b| *b != lido[0]) {
                            pela_metade += 1;
                        }
                    }
                }
                pela_metade
            })
        };
        let gravadores: Vec<_> = (0..4u8)
            .map(|i| {
                let destino = destino.clone();
                std::thread::spawn(move || (0..60).filter(|_| gravar_atomico(&destino, &vec![b'b' + i; tamanho]).is_err()).count())
            })
            .collect();
        let falhas: usize = gravadores.into_iter().map(|g| g.join().unwrap()).sum();
        parar.store(true, Ordering::Relaxed);
        assert_eq!(leitor.join().unwrap(), 0, "o arquivo foi lido pela metade");
        assert_eq!(falhas, 0, "uma gravação falhou porque a outra levou o temporário dela");
        // Nenhum temporário fica para trás.
        assert_eq!(fs::read_dir(p.raiz()).unwrap().count(), 1);
    }

    #[test]
    fn cada_gravacao_tem_um_temporario_com_nome_proprio() {
        let p = pasta_de_teste("temporarios");
        let destino = p.raiz().join("trabalho.apud");
        let (a, b) = (nome_do_temporario(&destino).unwrap(), nome_do_temporario(&destino).unwrap());
        assert_ne!(a, b);
        for t in [&a, &b] {
            let nome = t.file_name().unwrap().to_string_lossy().into_owned();
            // Começa com ponto e não termina em .apud: o Painel não o lista.
            assert!(nome.starts_with(".trabalho.apud.") && nome.ends_with(".salvando"), "{nome}");
            assert_eq!(t.parent(), destino.parent());
        }
    }

    #[test]
    fn a_copia_de_um_trabalho_antigo_fica_guardada_fora_da_lista_e_nao_se_repete() {
        // R0c-4 (B-M4): antes de gravar por cima de um trabalho de versão antiga, uma cópia do arquivo como estava.
        let p = pasta_de_teste("copias");
        p.criar_pasta("TCC").unwrap();
        let solto = p.criar("Relato", "versão 40").unwrap();
        let na_pasta = p.criar_em(Some("TCC"), "Relato", "outro, versão 40").unwrap();
        let copia = p.guardar_copia(&solto, 40).unwrap();
        assert_eq!(copia, Path::new(PASTA_DAS_COPIAS_ANTIGA).join("Relato (versão 40).apud").display().to_string());
        assert_eq!(fs::read_to_string(p.raiz().join(&copia)).unwrap(), "versão 40");
        // A cópia de um trabalho de uma pasta fica numa pasta com o mesmo nome, dentro da das cópias.
        let da_pasta = p.guardar_copia(&na_pasta, 40).unwrap();
        assert_eq!(da_pasta, Path::new(PASTA_DAS_COPIAS_ANTIGA).join("TCC").join("Relato (versão 40).apud").display().to_string());
        assert_eq!(fs::read_to_string(p.raiz().join(&da_pasta)).unwrap(), "outro, versão 40");
        // Uma vez por versão: com a mesma cópia já guardada, não faz outra.
        assert_eq!(p.guardar_copia(&solto, 40).unwrap(), copia);
        // Um arquivo diferente com o mesmo nome não passa por cima da cópia que já está lá.
        p.salvar(&solto, "versão 40, mexido fora do Apud").unwrap();
        let outra = p.guardar_copia(&solto, 40).unwrap();
        assert_eq!(outra, Path::new(PASTA_DAS_COPIAS_ANTIGA).join("Relato (versão 40) (2).apud").display().to_string());
        assert_eq!(fs::read_to_string(p.raiz().join(&copia)).unwrap(), "versão 40");
        // O trabalho fica como estava, e o Painel não mostra as cópias como trabalho nem como pasta.
        assert_eq!(p.ler(&solto).unwrap(), "versão 40, mexido fora do Apud");
        let nomes: Vec<_> = p.listar().unwrap().into_iter().map(|a| a.arquivo).collect();
        assert_eq!(nomes.len(), 2, "{nomes:?}");
        assert_eq!(p.pastas().unwrap(), vec!["TCC".to_string()]);
        // Sem o arquivo, não há o que copiar; nomes de fora da pasta são recusados.
        assert!(p.guardar_copia("Sumiu.apud", 40).is_err());
        assert!(p.guardar_copia("../fora.apud", 40).is_err());
    }

    #[test]
    fn a_fila_faz_um_pedido_por_vez() {
        // R0c-12 (B-D19): os comandos saem do fio da janela e o Rust pode atender dois pedidos juntos; a fila
        // continua deixando um só mexer nos arquivos de cada vez.
        use std::sync::atomic::AtomicUsize;
        use std::sync::Arc;
        let fila = Arc::new(Fila::default());
        let dentro = Arc::new(AtomicUsize::new(0));
        let maximo = Arc::new(AtomicUsize::new(0));
        let fios: Vec<_> = (0..8)
            .map(|_| {
                let (fila, dentro, maximo) = (fila.clone(), dentro.clone(), maximo.clone());
                std::thread::spawn(move || {
                    for _ in 0..20 {
                        fila.na_vez(|| {
                            let agora = dentro.fetch_add(1, Ordering::SeqCst) + 1;
                            maximo.fetch_max(agora, Ordering::SeqCst);
                            std::thread::sleep(Duration::from_micros(200));
                            dentro.fetch_sub(1, Ordering::SeqCst);
                        });
                    }
                })
            })
            .collect();
        for f in fios {
            f.join().unwrap();
        }
        assert_eq!(maximo.load(Ordering::SeqCst), 1, "dois pedidos mexeram nos arquivos ao mesmo tempo");
    }

    #[test]
    fn a_fila_continua_depois_de_um_pedido_que_parou_no_meio() {
        // Um pedido que entra em pânico não deixa a fila trancada para sempre.
        use std::sync::Arc;
        let fila = Arc::new(Fila::default());
        let f = fila.clone();
        assert!(std::thread::spawn(move || f.na_vez(|| panic!("parou"))).join().is_err());
        assert_eq!(fila.na_vez(|| 7), 7);
    }

    #[test]
    fn gravar_e_listar_ao_mesmo_tempo_nao_se_atrapalham() {
        // R0c-12 (B-D19): com os comandos fora do fio da janela, a lista do Painel pode chegar enquanto o trabalho
        // grava. Pela fila, um espera o outro: a lista acha o arquivo sempre inteiro, com o tamanho de uma das
        // gravações, e nenhum dos dois falha.
        use std::sync::atomic::AtomicBool;
        use std::sync::Arc;
        let p = Arc::new(pasta_de_teste("gravar-e-listar"));
        let fila = Arc::new(Fila::default());
        let curto = "a".repeat(100_000);
        let longo = "b".repeat(300_000);
        let arquivo = p.criar("Relato", &curto).unwrap();
        let parar = Arc::new(AtomicBool::new(false));
        let gravador = {
            let (p, fila, arquivo, curto, longo) = (p.clone(), fila.clone(), arquivo.clone(), curto.clone(), longo.clone());
            std::thread::spawn(move || {
                (0..80).filter(|i| fila.na_vez(|| p.salvar_bytes(&arquivo, if i % 2 == 0 { longo.as_bytes() } else { curto.as_bytes() })).is_err()).count()
            })
        };
        let leitores: Vec<_> = (0..3)
            .map(|_| {
                let (p, fila, parar, arquivo) = (p.clone(), fila.clone(), parar.clone(), arquivo.clone());
                std::thread::spawn(move || {
                    let mut ruins = 0;
                    while !parar.load(Ordering::Relaxed) {
                        match fila.na_vez(|| p.listar_sem_ler()) {
                            Ok(lista) if lista.len() == 1 && [100_000, 300_000].contains(&lista[0].tamanho) => {}
                            _ => ruins += 1,
                        }
                        match fila.na_vez(|| p.ler(&arquivo)) {
                            Ok(t) if t.len() == 100_000 || t.len() == 300_000 => {}
                            _ => ruins += 1,
                        }
                    }
                    ruins
                })
            })
            .collect();
        let falhas = gravador.join().unwrap();
        parar.store(true, Ordering::Relaxed);
        let ruins: usize = leitores.into_iter().map(|l| l.join().unwrap()).sum();
        assert_eq!(falhas, 0, "uma gravação falhou");
        assert_eq!(ruins, 0, "a lista ou a leitura acharam o arquivo pela metade");
    }

    #[test]
    fn a_lista_sem_ler_da_o_tamanho_e_nao_abre_os_arquivos() {
        // R0c-12 (B-M2): o Painel pede só o nome, a data e o tamanho; o texto, só dos que mudaram.
        let p = pasta_de_teste("lista-sem-ler");
        p.criar_pasta("TCC").unwrap();
        p.criar("A", "aaa").unwrap();
        p.criar_em(Some("TCC"), "B", "bbbbb").unwrap();
        fs::write(p.raiz().join(".A.apud.salvando"), "meio").unwrap();
        fs::write(p.raiz().join("anotacoes.txt"), "x").unwrap();
        let mut lista = p.listar_sem_ler().unwrap();
        lista.sort_by(|a, b| a.arquivo.cmp(&b.arquivo));
        assert_eq!(lista.iter().map(|a| (a.arquivo.as_str(), a.tamanho)).collect::<Vec<_>>(), vec![("A.apud", 3), ("TCC/B.apud", 5)]);
        assert!(lista.iter().all(|a| a.modificado > 0));
        // A lista com o texto (a dos modelos) é a mesma, na mesma ordem.
        let com_texto: Vec<_> = p.listar().unwrap().into_iter().map(|a| a.arquivo).collect();
        let sem_texto: Vec<_> = p.listar_sem_ler().unwrap().into_iter().map(|a| a.arquivo).collect();
        assert_eq!(com_texto, sem_texto);
    }

    #[test]
    fn salvar_os_bytes_grava_o_texto_e_recusa_o_que_nao_e_utf8() {
        // R0c-12: o texto chega em bytes. O que não é UTF-8 não chega ao disco: o arquivo de antes fica.
        let p = pasta_de_teste("bytes");
        let a = p.criar("Relato", "antes").unwrap();
        p.salvar_bytes(&a, "depois — ç".as_bytes()).unwrap();
        assert_eq!(p.ler(&a).unwrap(), "depois — ç");
        assert!(p.salvar_bytes(&a, &[b'{', 0xff, 0xfe]).unwrap_err().contains("não é texto"));
        assert_eq!(p.ler(&a).unwrap(), "depois — ç");
        assert!(p.salvar_bytes("../fora.apud", b"x").is_err());
    }

    #[test]
    fn so_um_trabalho_da_pasta_vai_para_a_lixeira() {
        // R0c-12 (percepção 11): apagar um trabalho o manda para a Lixeira, de onde ele volta. A Lixeira de verdade
        // é a do sistema (o programa a passa); aqui, uma de mentira que guarda o que recebeu.
        let p = pasta_de_teste("lixeira");
        p.criar_pasta("TCC").unwrap();
        let solto = p.criar("Relato", "a").unwrap();
        let na_pasta = p.criar_em(Some("TCC"), "Artigo", "b").unwrap();
        let mut recebidos = Vec::new();
        p.mandar_para_a_lixeira(&solto, |c| {
            recebidos.push(c.to_path_buf());
            fs::remove_file(c).map_err(|e| e.to_string())
        })
        .unwrap();
        p.mandar_para_a_lixeira(&na_pasta, |c| {
            recebidos.push(c.to_path_buf());
            fs::remove_file(c).map_err(|e| e.to_string())
        })
        .unwrap();
        assert_eq!(recebidos, vec![p.raiz().join("Relato.apud"), p.raiz().join("TCC").join("Artigo.apud")]);
        assert!(p.listar_sem_ler().unwrap().is_empty());
        // Nada fora da pasta, nenhum outro tipo de arquivo, nenhuma pasta, nada que já sumiu.
        fs::write(p.raiz().join("notas.txt"), "x").unwrap();
        fs::create_dir(p.raiz().join("Pasta.apud")).unwrap();
        for ruim in ["../fora.apud", "notas.txt", "Pasta.apud", "Relato.apud", "TCC/../Relato.apud", ".escondido.apud"] {
            assert!(p.mandar_para_a_lixeira(ruim, |_| panic!("{ruim} não devia chegar à Lixeira")).is_err(), "{ruim}");
        }
        // O erro da Lixeira volta para a tela, e o arquivo fica.
        let outro = p.criar("Outro", "c").unwrap();
        let erro = p.mandar_para_a_lixeira(&outro, |_| Err("a Lixeira não respondeu".into())).unwrap_err();
        assert!(erro.contains("a Lixeira não respondeu"), "{erro}");
        assert_eq!(p.ler(&outro).unwrap(), "c");
        // A Lixeira que diz que deu certo e deixa o arquivo também é um erro.
        assert!(p.mandar_para_a_lixeira(&outro, |_| Ok(())).unwrap_err().contains("continua na pasta"));
        assert_eq!(p.ler(&outro).unwrap(), "c");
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

    // R0d-4, item 76: o "Salvar como" das exportações começava sempre em Documentos\Apud, e a pessoa trocava de pasta
    // toda vez. Agora começa na pasta da última exportação.
    #[test]
    fn a_janela_de_exportar_comeca_na_pasta_da_ultima_exportacao() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-pasta-da-janela-{}", std::process::id()));
        let downloads = raiz.join("Downloads");
        let apud = raiz.join("Apud");
        fs::create_dir_all(&downloads).unwrap();
        fs::create_dir_all(&apud).unwrap();
        let ultimo = downloads.join("Relato.pdf");
        // Sem exportação anterior: Documentos\Apud, como sempre.
        assert_eq!(pasta_da_janela_de_exportar(None, Some(&apud)), Some(apud.clone()));
        // Com uma: a pasta onde ela ficou.
        assert_eq!(pasta_da_janela_de_exportar(Some(&ultimo), Some(&apud)), Some(downloads.clone()));
        // A pasta da última exportação sumiu (um pendrive tirado, a pasta apagada): volta para Documentos\Apud.
        fs::remove_dir_all(&downloads).unwrap();
        assert_eq!(pasta_da_janela_de_exportar(Some(&ultimo), Some(&apud)), Some(apud.clone()));
        // Sem a pasta dos trabalhos e sem exportação: a janela escolhe a pasta dela.
        assert_eq!(pasta_da_janela_de_exportar(None, None), None);
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn a_janela_de_exportar_comeca_na_pasta_lembrada_do_trabalho() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-pasta-lembrada-{}", std::process::id()));
        let tcc = raiz.join("TCC");
        let downloads = raiz.join("Downloads");
        let apud = raiz.join("Apud");
        for p in [&tcc, &downloads, &apud] {
            fs::create_dir_all(p).unwrap();
        }
        let ultimo = downloads.join("Outro.pdf");
        // A pasta lembrada deste trabalho vale mais que a da última exportação de qualquer trabalho.
        assert_eq!(pasta_da_exportacao(Some(&tcc), Some(&ultimo), Some(&apud)), Some(tcc.clone()));
        // Sem pasta lembrada, ou com uma que sumiu: o de antes (a última exportação; depois, a pasta dos trabalhos).
        assert_eq!(pasta_da_exportacao(None, Some(&ultimo), Some(&apud)), Some(downloads.clone()));
        fs::remove_dir_all(&tcc).unwrap();
        assert_eq!(pasta_da_exportacao(Some(&tcc), None, Some(&apud)), Some(apud.clone()));
        // Um caminho que não é absoluto não vale (o que chega do navegador do programa).
        assert_eq!(pasta_da_exportacao(Some(Path::new("TCC")), None, Some(&apud)), Some(apud.clone()));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn mostrar_um_arquivo_exportado_acha_o_arquivo_ou_a_pasta_dele() {
        let raiz = std::env::temp_dir().join(format!("apud-teste-mostrar-{}", std::process::id()));
        fs::create_dir_all(&raiz).unwrap();
        let pdf = raiz.join("Relato.pdf");
        fs::write(&pdf, b"%PDF").unwrap();
        // O arquivo está lá: o Explorador o escolhe.
        assert_eq!(onde_mostrar(&pdf), Ok((pdf.clone(), true)));
        // O arquivo foi apagado: abre a pasta dele.
        fs::remove_file(&pdf).unwrap();
        assert_eq!(onde_mostrar(&pdf), Ok((raiz.clone(), false)));
        // A pasta também sumiu: o motivo, em português.
        fs::remove_dir_all(&raiz).unwrap();
        assert!(onde_mostrar(&pdf).unwrap_err().contains("não está mais lá"));
        // Um caminho solto não é aceito.
        assert!(onde_mostrar(Path::new("Relato.pdf")).is_err());
    }

    #[test]
    fn um_arquivo_aberto_em_outro_programa_tem_mensagem_propria() {
        // 32 é o que o Windows devolve quando o Word está com o arquivo aberto (R6g).
        let e = io::Error::from_raw_os_error(32);
        assert!(traduzir_erro(&e).contains("aberto em outro programa, como o Word"));
        let negado = io::Error::from(io::ErrorKind::PermissionDenied);
        assert!(traduzir_erro(&negado).contains("aberto em outro programa"));
    }
}
